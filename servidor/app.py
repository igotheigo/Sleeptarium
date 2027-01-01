"""Sleeptarium - servidor.

Guarda contas e noites. As regras do sono (cor, sequencia, padroes) ficam em sono.py.
Duas promessas que o codigo precisa manter:
- o administrador cria contas, mas NUNCA ve o sono dos outros: nao existe rota para isso;
- noite registrada nao muda: nao existe rota para editar nem apagar. So da para preencher dia que ficou vazio.
"""
import csv
import hashlib
import io
import json
import os
import re
import secrets
import sqlite3
import sys
import threading
import time
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

from flask import Flask, abort, g, jsonify, request, send_from_directory, session
from werkzeug.exceptions import HTTPException
from werkzeug.security import check_password_hash, generate_password_hash

import avisos
import copias
import sono

HERE = Path(__file__).resolve().parent
USER_RE = re.compile(r"^[a-z0-9_.-]{3,32}$")
ID_RE = re.compile(r"^[0-9a-f]{20}$")
TEMAS = ("terrario", "branco", "preto")
MAX_SONO = 16 * 60                # minutos: acima disso e esquecimento, nao sono
ATRASO_FILA = 8 * 24 * 60         # quanto um registro feito sem internet pode demorar para chegar
MAX_PAUSAS = 20                   # vezes que da para acordar no meio de uma noite
MAX_SONHO = 500                   # letras no diario de sonhos
NOVA_PERGUNTA = 30                # noites novas antes de sugerir outro ciclo depois de um "nao"
SCHEMA = """
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, pw_hash TEXT NOT NULL,
  is_admin INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1,
  epoch INTEGER NOT NULL DEFAULT 1,          -- sobe quando a senha muda: derruba os aparelhos que estavam dentro
  cycle INTEGER NOT NULL DEFAULT 90,         -- duracao do ciclo desta pessoa, em minutos
  asked INTEGER NOT NULL DEFAULT 0,          -- quantas noites havia quando ela respondeu a ultima sugestao de ciclo
  prefs TEXT NOT NULL DEFAULT '{}', created_at REAL NOT NULL, last_seen REAL NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS sleeps(
  id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, kind TEXT NOT NULL,       -- noite, cochilo
  open INTEGER NOT NULL DEFAULT 1, bed INTEGER NOT NULL, wake INTEGER,     -- minutos desde 1970
  goal INTEGER NOT NULL DEFAULT 0, cycle INTEGER NOT NULL DEFAULT 90, lat INTEGER NOT NULL DEFAULT 15,
  screen INTEGER, face INTEGER, speed TEXT, late INTEGER NOT NULL DEFAULT 0,
  day TEXT, bed_local INTEGER NOT NULL, tz TEXT NOT NULL, created_at REAL NOT NULL);
CREATE TABLE IF NOT EXISTS push(               -- aparelhos que aceitaram lembretes
  endpoint TEXT PRIMARY KEY, user_id INTEGER NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, created_at REAL NOT NULL);
CREATE TABLE IF NOT EXISTS sent(               -- lembretes ja mandados
  user_id INTEGER NOT NULL, chave TEXT NOT NULL, at REAL NOT NULL, PRIMARY KEY(user_id, chave));
CREATE INDEX IF NOT EXISTS sleeps_dono ON sleeps(user_id, bed);
CREATE UNIQUE INDEX IF NOT EXISTS um_aberto ON sleeps(user_id) WHERE open=1;
"""
# colunas que nasceram depois da versao 1: quem ja tem banco ganha na primeira vez que a versao nova sobe
NOVAS = (("sleeps", "pausas", "TEXT NOT NULL DEFAULT '[]'"), ("users", "tz", "TEXT NOT NULL DEFAULT ''"), ("sleeps", "dream", "TEXT NOT NULL DEFAULT ''"),
         ("sleeps", "habits", "TEXT"))      # lista em json; nulo = nao informou. `screen` acompanha, para a versao antiga e as noites de antes


def faltam(c):
    """Colunas de NOVAS que este banco ainda nao tem."""
    return [(t, n, tipo) for t, n, tipo in NOVAS if n not in [x[1] for x in c.execute("PRAGMA table_info(%s)" % t)]]


def preparar(c):
    c.executescript(SCHEMA)
    for t, n, tipo in faltam(c):
        c.execute("ALTER TABLE %s ADD COLUMN %s %s" % (t, n, tipo))


def create_app(config=None):
    app = Flask(__name__, static_folder=None)
    app.config.update(DATA=os.environ.get("SL_DATA", "/data"), TZ=os.environ.get("SL_TZ", "America/Fortaleza"), AGORA=time.time, ENVIAR=avisos.enviar, TAREFAS=os.environ.get("SL_TAREFAS", "0") == "1")
    app.config.update(config or {})
    data = Path(app.config["DATA"])
    data.mkdir(parents=True, exist_ok=True)
    key = data / "secret.key"
    if not key.exists():
        key.write_text(secrets.token_hex(32))
        os.chmod(key, 0o600)
    app.secret_key = key.read_text().strip()
    app.config.update(SESSION_COOKIE_NAME="sl", SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE="Lax",
                      PERMANENT_SESSION_LIFETIME=365 * 86400, MAX_CONTENT_LENGTH=65536)
    fails, glock, travas = {}, threading.Lock(), {}
    falso = generate_password_hash(secrets.token_hex(8))

    # ---------------- banco ----------------
    def abrir():
        c = sqlite3.connect(str(data / "sleeptarium.db"), timeout=20)
        c.row_factory = sqlite3.Row
        return c

    def db():
        if "db" not in g:
            g.db = abrir()
        return g.db

    @app.teardown_appcontext
    def fechar(_e):
        d = g.pop("db", None)
        if d is not None:
            d.close()

    c0 = abrir()
    if c0.execute("SELECT 1 FROM sqlite_master WHERE name='sleeps'").fetchone() and faltam(c0):
        copias.do_dia(data, datetime.fromtimestamp(app.config["AGORA"](), ZoneInfo(app.config["TZ"])).date().isoformat())      # versao nova vai mexer no banco
    preparar(c0)
    c0.execute("PRAGMA journal_mode=WAL")
    c0.commit()
    c0.close()
    privada, publica = avisos.chaves(data)

    # ---------------- comum ----------------
    @app.errorhandler(HTTPException)
    def erro(e):
        return jsonify({"error": e.description, "code": e.code}), e.code

    @app.errorhandler(Exception)
    def erro_interno(e):
        app.logger.exception("erro interno")
        return jsonify({"error": "O servidor teve um problema. Tente de novo.", "code": 500}), 500

    @app.before_request
    def csrf():
        if request.method not in ("GET", "HEAD", "OPTIONS") and request.headers.get("X-SL") != "1":
            abort(403, "Pedido recusado.")

    @app.after_request
    def cabecalhos(r):
        r.headers.setdefault("X-Content-Type-Options", "nosniff")
        r.headers.setdefault("Referrer-Policy", "same-origin")
        r.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
        if request.path.startswith("/api/"):
            r.headers["Cache-Control"] = "no-store"
        return r

    def corpo():
        j = request.get_json(silent=True)
        if not isinstance(j, dict):
            abort(400, "Pedido inválido.")
        return j

    def trava(k):
        with glock:
            return travas.setdefault(k, threading.Lock())

    def agora():
        return int(app.config["AGORA"]() // 60)

    def fuso():
        """Fuso do aparelho (cabecalho X-TZ). Desconhecido = o da VM."""
        if "tz" not in g:
            nome = request.headers.get("X-TZ") or ""
            try:
                if not re.match(r"^[A-Za-z0-9_+/-]{1,64}$", nome) or nome.startswith("/"):
                    raise ValueError
                g.tz = (nome, ZoneInfo(nome))
            except Exception:
                g.tz = (app.config["TZ"], ZoneInfo(app.config["TZ"]))
        return g.tz

    def local(minuto):
        return datetime.fromtimestamp(minuto * 60, fuso()[1])

    # ---------------- contas ----------------
    def atual():
        if "eu" in g:
            return g.eu
        g.eu = None
        uid = session.get("uid")
        if uid:
            u = db().execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone()
            if u and u["active"] and u["epoch"] == session.get("ep"):
                g.eu = u
                if time.time() - u["last_seen"] > 600:
                    db().execute("UPDATE users SET last_seen=? WHERE id=?", (time.time(), uid))
                    db().commit()
            else:
                session.clear()
        return g.eu

    def preciso():
        u = atual()
        if u is None:
            abort(401, "Entre na sua conta.")
        return u

    def preciso_adm():
        u = preciso()
        if not u["is_admin"]:
            abort(403, "Só o administrador pode fazer isso.")
        return u

    def nome_ok(n):
        n = n.strip().lower() if isinstance(n, str) else ""
        if not USER_RE.match(n):
            abort(400, "Usuário: de 3 a 32 letras sem acento, números, ponto, hífen ou sublinhado.")
        return n

    def senha_ok(p):
        if not isinstance(p, str) or len(p) < 6:
            abort(400, "A senha precisa ter pelo menos 6 caracteres.")
        if len(p) > 200:
            abort(400, "Senha longa demais.")
        return p

    def criar(nome, senha, adm=False):
        nome, senha = nome_ok(nome), senha_ok(senha)
        try:
            cur = db().execute("INSERT INTO users(username,pw_hash,is_admin,created_at) VALUES(?,?,?,?)", (nome, generate_password_hash(senha), int(adm), time.time()))
        except sqlite3.IntegrityError:
            abort(409, "Esse usuário já existe.")
        db().commit()
        return cur.lastrowid

    def entrar(uid):
        ep = db().execute("SELECT epoch FROM users WHERE id=?", (uid,)).fetchone()["epoch"]
        session.clear()
        session.update(uid=uid, ep=ep)
        session.permanent = True
        g.pop("eu", None)

    def publico(u):
        return {"id": u["id"], "username": u["username"], "is_admin": bool(u["is_admin"]), "prefs": json.loads(u["prefs"] or "{}")}

    def tem_conta():
        return db().execute("SELECT 1 FROM users LIMIT 1").fetchone() is not None

    def tudo():
        u = preciso()
        if fuso()[0] != u["tz"] and request.headers.get("X-TZ"):        # os lembretes seguem o fuso do ultimo aparelho usado
            db().execute("UPDATE users SET tz=? WHERE id=?", (fuso()[0], u["id"]))
            db().commit()
        return {"user": publico(u), "sono": dados(u)}

    @app.get("/healthz")
    def healthz():
        db().execute("SELECT 1")
        return jsonify({"ok": True, "app": "sleeptarium"})

    @app.get("/api/state")
    def state():
        return jsonify({"setup_needed": not tem_conta(), **(tudo() if atual() else {"user": None, "sono": None})})

    @app.post("/api/setup")
    def setup():
        with trava("setup"):
            if tem_conta():
                abort(403, "O Sleeptarium já foi configurado.")
            j = corpo()
            entrar(criar(j.get("username"), j.get("password"), adm=True))
        return jsonify(tudo())

    @app.post("/api/login")
    def login():
        j = corpo()
        nome = str(j.get("username") or "").strip().lower()
        ip = (request.headers.get("X-Forwarded-For") or request.remote_addr or "?").split(",")[-1].strip()
        k, t = (ip, nome), time.time()
        with glock:
            for velho in [x for x, (_, ate) in fails.items() if ate < t]:
                del fails[velho]
            if fails.get(k, (0, 0))[0] >= 6:
                abort(429, "Muitas tentativas. Espere 5 minutos.")
        u = db().execute("SELECT * FROM users WHERE username=?", (nome,)).fetchone()
        certo = check_password_hash(u["pw_hash"] if u else falso, str(j.get("password") or ""))
        if not (u and certo):
            with glock:
                fails[k] = (fails.get(k, (0, 0))[0] + 1, t + 300)
            abort(401, "Usuário ou senha incorretos.")
        if not u["active"]:
            abort(403, "Conta desativada. Fale com o administrador.")
        with glock:
            fails.pop(k, None)
        entrar(u["id"])
        return jsonify(tudo())

    @app.post("/api/logout")
    def logout():
        session.clear()
        return jsonify({"ok": True})

    @app.post("/api/me/password")
    def minha_senha():
        u, j = preciso(), corpo()
        if not check_password_hash(u["pw_hash"], str(j.get("old") or "")):
            abort(400, "A senha atual não confere.")
        db().execute("UPDATE users SET pw_hash=?, epoch=epoch+1 WHERE id=?", (generate_password_hash(senha_ok(j.get("new"))), u["id"]))
        db().commit()
        entrar(u["id"])
        return jsonify({"ok": True})

    @app.patch("/api/me/prefs")
    def prefs():
        u, j = preciso(), corpo()
        p = json.loads(u["prefs"] or "{}")
        if "theme" in j:
            if j["theme"] not in TEMAS:
                abort(400, "Tema inválido.")
            p["theme"] = j["theme"]
        for k in ("reduce_motion", "reduce_transparency", "bed_reminder", "wake_reminder"):
            if k in j:
                p[k] = bool(j[k])
        if "bed_time" in j:
            if not isinstance(j["bed_time"], str) or not avisos.HORA_RE.match(j["bed_time"]):
                abort(400, "Horário inválido.")
            p["bed_time"] = j["bed_time"]
        if "favorites" in j:                     # numeros dos jarros completos que a pessoa marcou
            f = j["favorites"]
            if not isinstance(f, list) or len(f) > 500 or not all(type(x) is int and 0 < x < 10000 for x in f):
                abort(400, "Favoritos inválidos.")
            p["favorites"] = sorted(set(f))
        db().execute("UPDATE users SET prefs=? WHERE id=?", (json.dumps(p), u["id"]))
        db().commit()
        return jsonify(p)

    # ---------------- administrador: so a conta, nada de sono ----------------
    def linha_adm(u):
        return {"id": u["id"], "username": u["username"], "is_admin": bool(u["is_admin"]), "active": bool(u["active"]), "last_seen": u["last_seen"]}

    def alvo(uid):
        u = db().execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone()
        if u is None:
            abort(404, "Conta não encontrada.")
        return u

    @app.get("/api/admin/users")
    def adm_lista():
        preciso_adm()
        c = copias.lista(data)
        return jsonify({"users": [linha_adm(u) for u in db().execute("SELECT * FROM users ORDER BY is_admin DESC, username")],
                        "copia": {"dia": c[0][0] if c else None, "quantas": len(c)}})

    @app.post("/api/admin/users")
    def adm_cria():
        preciso_adm()
        j = corpo()
        return jsonify(linha_adm(alvo(criar(j.get("username"), j.get("password"), adm=j.get("is_admin") is True)))), 201

    @app.patch("/api/admin/users/<int:uid>")
    def adm_muda(uid):
        eu, _u, j = preciso_adm(), alvo(uid), corpo()
        if uid == eu["id"] and (j.get("active") is False or j.get("is_admin") is False):
            abort(400, "Você não pode desativar nem tirar o ADM da sua própria conta.")
        if "password" in j:
            db().execute("UPDATE users SET pw_hash=?, epoch=epoch+1 WHERE id=?", (generate_password_hash(senha_ok(j["password"])), uid))
        if "active" in j:
            db().execute("UPDATE users SET active=? WHERE id=?", (int(j["active"] is True), uid))
        if "is_admin" in j:
            db().execute("UPDATE users SET is_admin=? WHERE id=?", (int(j["is_admin"] is True), uid))
        db().commit()
        if uid == eu["id"] and "password" in j:
            entrar(uid)
        return jsonify(linha_adm(alvo(uid)))

    @app.delete("/api/admin/users/<int:uid>")
    def adm_apaga(uid):
        eu, u = preciso_adm(), alvo(uid)
        if uid == eu["id"]:
            abort(400, "Você não pode apagar a sua própria conta.")
        if corpo().get("confirm") != u["username"]:
            abort(400, "Digite o nome do usuário para confirmar.")
        for t in ("sleeps", "push", "sent"):
            db().execute("DELETE FROM %s WHERE user_id=?" % t, (uid,))
        db().execute("DELETE FROM users WHERE id=?", (uid,))
        db().commit()
        return jsonify({"ok": True})

    # ---------------- sono ----------------
    def marcas(x):
        return {"screen": None if x["screen"] is None else bool(x["screen"]), "habits": None if x["habits"] is None else json.loads(x["habits"])}

    def marcas_ok(j, tipo="noite"):
        """(screen, habits) para gravar. `habitos`: lista, vazia se nada aconteceu, ou nulo se a pessoa nao informou. So `tela` = app de antes da 1.8."""
        v = j.get("habitos")
        if tipo != "noite":
            return None, None
        if v is None:
            return None if "habitos" in j or j.get("tela") is None else int(j["tela"] is True), None
        if not isinstance(v, list) or len(v) > len(sono.HABITOS) or any(not isinstance(h, str) or h not in sono.HABITOS for h in v):
            abort(400, "Hábito inválido.")
        return int("tela" in v), json.dumps([h for h in sono.HABITOS if h in v])

    def linhas(uid, tipo):
        r = []
        for x in db().execute("SELECT * FROM sleeps WHERE user_id=? AND kind=? AND open=0 ORDER BY bed", (uid, tipo)):
            n = {k: x[k] for k in ("id", "bed", "wake", "goal", "cycle", "lat", "face", "speed", "day", "bed_local", "dream")}
            n.update(marcas(x))
            n["late"] = bool(x["late"])
            n["pausas"] = json.loads(x["pausas"])
            r.append(n)
        return r

    def aberto(uid):
        return db().execute("SELECT * FROM sleeps WHERE user_id=? AND open=1", (uid,)).fetchone()

    def dados(u):
        """Tudo o que o app mostra, sempre da propria pessoa."""
        noites, cochilos, a = linhas(u["id"], "noite"), linhas(u["id"], "cochilo"), aberto(u["id"])
        u = alvo(u["id"])
        hoje = local(agora()).date().isoformat()
        sug = sono.sugerir_ciclo(noites, u["cycle"]) if not u["asked"] or len(noites) >= u["asked"] + NOVA_PERGUNTA else None
        for n in noites:
            n["cor"] = sono.cor(n)
            n["ciclos"], n["fora"] = sono.dormidos(n)
        return {"hoje": hoje, "noites": noites, "cochilos": [{k: c[k] for k in ("id", "bed", "wake", "day")} for c in cochilos],
                "aberto": None if a is None else dict({k: a[k] for k in ("id", "kind", "bed", "goal", "cycle", "lat")}, **marcas(a), pausas=json.loads(a["pausas"])),
                "seq": sono.sequencia(noites, hoje), "ciclo": u["cycle"], "lat": sono.prever_latencia(noites), "sugestao": sug,
                "padroes": sono.padroes(noites, cochilos), "margem": sono.MARGEM}

    def id_ok(v):
        if not isinstance(v, str) or not ID_RE.match(v):
            abort(400, "Pedido inválido.")
        return v

    def minuto(v, nome="Horário"):
        """Hora vinda do aparelho, em minutos desde 1970: nem no futuro, nem velha demais."""
        if isinstance(v, bool) or not isinstance(v, int):
            abort(400, "%s inválido." % nome)
        if v > agora() + 5:
            abort(400, "Esse horário ainda não chegou.")
        if v < agora() - ATRASO_FILA - MAX_SONO:
            abort(400, "Esse horário já passou há tempo demais.")
        return v

    def um_de(v, opcoes, msg):
        if isinstance(v, bool) or v not in opcoes:
            abort(400, msg)
        return v

    def respostas(j, tipo):
        """Carinha (obrigatoria na noite) e tempo para dormir (pode pular)."""
        if tipo == "cochilo":
            return None, None
        return um_de(j.get("cara"), (1, 2, 3, 4, 5), "Escolha uma carinha."), um_de(j.get("velocidade"), (None, "rapido", "demorei"), "Resposta inválida.")

    def sonho_ok(v):
        """Uma anotacao curta, numa linha so. Vazio quando a pessoa pulou."""
        if v is None:
            return ""
        if not isinstance(v, str):
            abort(400, "Anotação inválida.")
        v = " ".join(v.split())
        if len(v) > MAX_SONHO:
            abort(400, "A anotação do sonho passou de %d letras." % MAX_SONHO)
        return v

    def livre(uid, a, b, menos=""):
        """O intervalo a..b nao pode cruzar um sono ja registrado."""
        if db().execute("SELECT 1 FROM sleeps WHERE user_id=? AND open=0 AND id<>? AND bed<? AND wake>? LIMIT 1", (uid, menos, b, a)).fetchone():
            abort(409, "Esse horário cruza com um sono já registrado.")

    def duracao_ok(a, b):
        if b <= a:
            abort(400, "Você precisa acordar depois de deitar.")
        if b - a > MAX_SONO:
            abort(400, "São mais de 16 horas. Confira os horários.")

    def achado(uid, i):
        x = db().execute("SELECT * FROM sleeps WHERE id=?", (i,)).fetchone()
        if x is not None and x["user_id"] != uid:
            abort(400, "Pedido inválido.")
        return x

    def ver_lat(j):
        """Previsao e ciclo que o app MOSTROU ao deitar: a cor segue o que a pessoa viu, mesmo sem internet."""
        u = preciso()
        lat, c = j.get("lat"), j.get("ciclo")
        if isinstance(lat, bool) or not isinstance(lat, int) or not 10 <= lat <= 40:
            lat = sono.prever_latencia(linhas(u["id"], "noite"))
        if isinstance(c, bool) or not isinstance(c, int) or not sono.CICLO_MIN <= c <= sono.CICLO_MAX:
            c = u["cycle"]
        return lat, c

    @app.post("/api/deitar")
    def deitar():
        u, j = preciso(), corpo()
        i, tipo, t = id_ok(j.get("id")), um_de(j.get("tipo", "noite"), ("noite", "cochilo"), "Pedido inválido."), minuto(j.get("em"))
        meta = um_de(j.get("meta"), (1, 2, 3, 4, 5), "Escolha de 1 a 5 ciclos.") if tipo == "noite" else 0
        with trava(u["id"]):
            if achado(u["id"], i) is None:                       # o mesmo toque de novo (a resposta se perdeu) nao duplica
                if aberto(u["id"]) is not None:
                    abort(409, "Já existe um sono em andamento.")
                if db().execute("SELECT 1 FROM sleeps WHERE user_id=? AND open=0 AND wake>? LIMIT 1", (u["id"], t)).fetchone():
                    abort(409, "Esse horário cruza com um sono já registrado.")
                lat, c = ver_lat(j)
                db().execute("INSERT INTO sleeps(id,user_id,kind,bed,goal,cycle,lat,screen,habits,bed_local,tz,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
                             (i, u["id"], tipo, t, meta, c, lat, *marcas_ok(j, tipo), local(t).hour * 60 + local(t).minute, fuso()[0], time.time()))
                db().commit()
        return jsonify(tudo())

    @app.post("/api/acordar")
    def acordar():
        u, j = preciso(), corpo()
        i, t = id_ok(j.get("id")), minuto(j.get("em"))
        with trava(u["id"]):
            x = achado(u["id"], i)
            if x is None:
                abort(404, "Não encontrei quando você deitou.")
            if x["open"]:                                        # ja fechada: nao muda nada, so devolve o que esta guardado
                cara, vel = respostas(j, x["kind"])
                duracao_ok(x["bed"], t)
                ps = [p for p in json.loads(x["pausas"]) if p < t]      # depois de levantar de vez nao ha o que recontar
                sonho = sonho_ok(j.get("sonho")) if x["kind"] == "noite" else ""
                db().execute("UPDATE sleeps SET open=0, wake=?, face=?, speed=?, day=?, pausas=?, dream=? WHERE id=? AND open=1", (t, cara, vel, local(t).date().isoformat(), json.dumps(ps), sonho, i))
                if x["kind"] == "noite" and "habitos" in j:       # da para completar de manha, antes de a noite ser salva
                    db().execute("UPDATE sleeps SET screen=?, habits=? WHERE id=?", (*marcas_ok(j), i))
                db().commit()
        return jsonify(tudo())

    @app.post("/api/pausa")
    def pausa():
        """Acordou no meio da noite e vai voltar a dormir: os ciclos recontam dali. Com tira=true desfaz. So no sono em andamento."""
        u, j = preciso(), corpo()
        i, t = id_ok(j.get("id")), minuto(j.get("em"))
        with trava(u["id"]):
            x = achado(u["id"], i)
            if x is None:
                abort(404, "Não encontrei quando você deitou.")
            if x["open"] and x["kind"] == "noite":
                n = dict(x, pausas=json.loads(x["pausas"]))
                if j.get("tira") is True:
                    n["pausas"] = [p for p in n["pausas"] if p != t]
                elif t not in n["pausas"]:
                    if t <= max([x["bed"], *n["pausas"]]):
                        abort(400, "Esse horário é antes do último registro da noite.")
                    if t >= sono.fim(n, n["goal"]) - sono.MARGEM:
                        abort(400, "Já está na sua hora de acordar.")
                    if len(n["pausas"]) >= MAX_PAUSAS:
                        abort(400, "São voltas demais para uma noite só.")
                    n["pausas"].append(t)
                db().execute("UPDATE sleeps SET pausas=? WHERE id=? AND open=1", (json.dumps(n["pausas"]), i))
                db().commit()
        return jsonify(tudo())

    @app.delete("/api/aberto/<i>")
    def cancela(i):
        u = preciso()
        db().execute("DELETE FROM sleeps WHERE id=? AND user_id=? AND open=1", (id_ok(i), u["id"]))
        db().commit()
        return jsonify(tudo())

    @app.post("/api/esquecida")
    def esquecida():
        """Preenche um dia que ficou sem registro. Dia que ja tem noite e recusado: registro nao se corrige."""
        u, j = preciso(), corpo()
        i, tipo = id_ok(j.get("id")), um_de(j.get("tipo", "noite"), ("noite", "cochilo"), "Pedido inválido.")
        a, b = minuto(j.get("deitou"), "Hora de deitar"), minuto(j.get("acordou"), "Hora de acordar")
        duracao_ok(a, b)
        meta = um_de(j.get("meta"), (1, 2, 3, 4, 5), "Escolha de 1 a 5 ciclos.") if tipo == "noite" else 0
        cara, vel = respostas(j, tipo)
        with trava(u["id"]):
            if achado(u["id"], i) is None:
                dia = local(b).date()
                if (local(agora()).date() - dia).days > sono.DIAS_ESQUECIDA:
                    abort(400, "Só dá para preencher os últimos %d dias." % sono.DIAS_ESQUECIDA)
                if tipo == "noite" and db().execute("SELECT 1 FROM sleeps WHERE user_id=? AND kind='noite' AND open=0 AND day=? LIMIT 1", (u["id"], dia.isoformat())).fetchone():
                    abort(409, "Esse dia já tem uma noite registrada, e registro não muda.")
                livre(u["id"], a, b)
                ab = aberto(u["id"])
                if ab is not None and b > ab["bed"]:
                    abort(409, "Esse horário cruza com o sono em andamento.")
                lat, c = ver_lat(j)
                db().execute("INSERT INTO sleeps(id,user_id,kind,open,bed,wake,goal,cycle,lat,screen,habits,face,speed,late,day,bed_local,tz,created_at) VALUES(?,?,?,0,?,?,?,?,?,?,?,?,?,1,?,?,?,?)",
                             (i, u["id"], tipo, a, b, meta, c, lat, *marcas_ok(j, tipo), cara, vel, dia.isoformat(), local(a).hour * 60 + local(a).minute, fuso()[0], time.time()))
                db().commit()
        return jsonify(tudo())

    @app.post("/api/ajuste")
    def ajuste():
        """Resposta a sugestao de ciclo, ou volta ao 1:30. Vale so para as proximas noites."""
        u, j = preciso(), corpo()
        k = len(linhas(u["id"], "noite"))
        c = j.get("ciclo")
        if c is not None:
            if isinstance(c, bool) or not isinstance(c, int) or not sono.CICLO_MIN <= c <= sono.CICLO_MAX or c % 5:
                abort(400, "Ciclo inválido.")
            db().execute("UPDATE users SET cycle=?, asked=? WHERE id=?", (c, max(1, k), u["id"]))
        else:
            db().execute("UPDATE users SET asked=? WHERE id=?", (max(1, k), u["id"]))
        db().commit()
        return jsonify(tudo())

    @app.get("/api/resumo/<mes>")
    def resumo(mes):
        """O mes da propria pessoa (AAAA-MM)."""
        u = preciso()
        if not re.match(r"^20\d\d-(0[1-9]|1[0-2])$", mes):
            abort(400, "Mês inválido.")
        r = sono.resumo(linhas(u["id"], "noite"), linhas(u["id"], "cochilo"), mes)
        if r is None:
            abort(404, "Não há noites registradas neste mês.")
        return jsonify(r)

    @app.get("/api/me/noites.csv")
    def exporta():
        u = preciso()
        s = io.StringIO()
        w = csv.writer(s, delimiter=";")
        w.writerow(["dia", "tipo", "deitou", "acordou", "meta_ciclos", "ciclos_dormidos", "cor", "carinha_1_a_5", "para_dormir", "tela_na_ultima_hora", "preenchida_depois", "acordou_no_meio", "sonho", "habitos"])
        sn = {None: "", True: "sim", False: "nao"}
        tod = sorted([("noite", n) for n in linhas(u["id"], "noite")] + [("cochilo", n) for n in linhas(u["id"], "cochilo")], key=lambda x: x[1]["bed"])
        for tipo, n in tod:
            f = [local(n[k]).strftime("%Y-%m-%d %H:%M") for k in ("bed", "wake")]
            w.writerow([n["day"], tipo, *f] + ([n["goal"], sono.dormidos(n)[0], sono.cor(n), n["face"], n["speed"] or "", sn[n["screen"]], sn[n["late"]], " ".join(local(p).strftime("%H:%M") for p in n["pausas"]), re.sub(r"^(?=[=+@-])", "'", n["dream"]), "" if n["habits"] is None else ", ".join(n["habits"]) or "nenhum"] if tipo == "noite" else [""] * 6 + [sn[n["late"]], "", "", ""]))
        return app.response_class("\ufeff" + s.getvalue(), mimetype="text/csv", headers={"Content-Disposition": "attachment; filename=sleeptarium-noites.csv"})

    # ---------------- lembretes ----------------
    @app.get("/api/push/chave")
    def push_chave():
        preciso()
        return jsonify({"chave": publica})

    def texto_ok(v, ate=1000):
        if not isinstance(v, str) or not 0 < len(v) <= ate:
            abort(400, "Este navegador mandou um endereço de aviso inválido.")
        return v

    @app.post("/api/push/inscrever")
    def push_entra():
        """Guarda este aparelho. Se outra conta usava o mesmo aparelho, ele passa a ser desta."""
        u, j = preciso(), corpo()
        k = j.get("keys") if isinstance(j.get("keys"), dict) else {}
        e = texto_ok(j.get("endpoint"))
        if not avisos.endereco_ok(e):
            abort(400, "Este navegador usa um serviço de avisos que não conheço.")
        p256, auth = texto_ok(k.get("p256dh"), 200), texto_ok(k.get("auth"), 100)
        db().execute("INSERT INTO push(endpoint,user_id,p256dh,auth,created_at) VALUES(?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET user_id=excluded.user_id, p256dh=excluded.p256dh, auth=excluded.auth",
                     (e, u["id"], p256, auth, time.time()))
        db().execute("DELETE FROM push WHERE user_id=? AND endpoint NOT IN (SELECT endpoint FROM push WHERE user_id=? ORDER BY created_at DESC LIMIT 10)", (u["id"], u["id"]))
        db().commit()
        return jsonify({"ok": True})

    @app.post("/api/push/sair")
    def push_sai():
        u, j = preciso(), corpo()
        db().execute("DELETE FROM push WHERE endpoint=? AND user_id=?", (str(j.get("endpoint") or ""), u["id"]))
        db().commit()
        return jsonify({"ok": True})

    def mandar(c, destinos, tipo):
        """Manda para os aparelhos e esquece os que nao existem mais. Devolve quantos aceitaram."""
        n = 0
        for d in destinos:
            r = app.config["ENVIAR"](dict(d), tipo, privada)
            n += r == "ok"
            if r == "morto":
                c.execute("DELETE FROM push WHERE endpoint=?", (d["endpoint"],))
                c.commit()
        return n

    @app.post("/api/push/teste")
    def push_teste():
        u, j = preciso(), corpo()
        d = db().execute("SELECT * FROM push WHERE user_id=? AND endpoint=?", (u["id"], str(j.get("endpoint") or ""))).fetchall()
        if not d:
            abort(404, "Este aparelho ainda não está nos lembretes.")
        if not mandar(db(), d, "teste"):
            abort(502, "O aviso não saiu. Confira se a VM tem internet e tente de novo.")
        return jsonify({"ok": True})

    def lembrar():
        """Uma volta do relogio: ve quem precisa de lembrete agora e manda."""
        c, t = abrir(), agora()
        try:
            for u in c.execute("SELECT * FROM users WHERE active=1 AND id IN (SELECT user_id FROM push)").fetchall():
                p = json.loads(u["prefs"] or "{}")
                if not (p.get("bed_reminder") or p.get("wake_reminder")):
                    continue
                try:
                    tz = ZoneInfo(u["tz"] or app.config["TZ"])
                except Exception:
                    tz = ZoneInfo(app.config["TZ"])
                a = c.execute("SELECT * FROM sleeps WHERE user_id=? AND open=1", (u["id"],)).fetchone()
                dias = {x["day"] for x in c.execute("SELECT day FROM sleeps WHERE user_id=? AND kind='noite' AND open=0", (u["id"],))}
                for tipo, chave in avisos.devidos(p, t, datetime.fromtimestamp(t * 60, tz), a and dict(a, pausas=json.loads(a["pausas"])), dias):
                    # marca antes de mandar: se cair no meio, falta um lembrete em vez de repetir
                    if c.execute("INSERT OR IGNORE INTO sent(user_id,chave,at) VALUES(?,?,?)", (u["id"], chave, t)).rowcount:
                        c.commit()
                        mandar(c, c.execute("SELECT * FROM push WHERE user_id=?", (u["id"],)).fetchall(), tipo)
            c.execute("DELETE FROM sent WHERE at<?", (t - 40 * 1440,))
            c.commit()
        finally:
            c.close()

    def copia_do_dia():
        return copias.do_dia(data, datetime.fromtimestamp(app.config["AGORA"](), ZoneInfo(app.config["TZ"])).date().isoformat())

    app.lembrar, app.copia_do_dia = lembrar, copia_do_dia
    if app.config["TAREFAS"]:
        def ciclo():
            volta = 0
            while True:
                for nome, tarefa in (("lembretes", lembrar), ("copia", copia_do_dia)):
                    if nome == "copia" and volta % 60:          # a cada meia hora basta
                        continue
                    try:
                        tarefa()
                    except Exception:
                        app.logger.exception(nome)
                volta += 1
                time.sleep(30)
        threading.Thread(target=ciclo, daemon=True).start()

    # ---------------- pagina ----------------
    static = HERE / "static"

    @app.get("/")
    def pagina():
        r = send_from_directory(static, "index.html")
        r.headers["Cache-Control"] = "no-cache"
        return r

    marca = hashlib.sha256()
    for a in sorted(static.rglob("*")):
        if a.is_file():
            marca.update(a.relative_to(static).as_posix().encode() + a.read_bytes())
    versao = marca.hexdigest()[:12]

    @app.get("/sw.js")
    def trabalhador():
        """O nome do cache muda sozinho quando qualquer arquivo de static muda: o celular pega a versao nova inteira."""
        r = app.response_class((static / "sw.js").read_text().replace("__VERSAO__", versao), mimetype="text/javascript")
        r.headers["Cache-Control"] = "no-cache"
        return r

    @app.get("/<path:p>")
    def estatico(p):
        r = send_from_directory(static, p)
        r.headers["Cache-Control"] = "no-cache"
        return r

    return app


def nova_senha(nome):
    """docker exec sleeptarium python app.py --nova-senha USUARIO : sorteia uma senha nova e mostra na tela."""
    c = sqlite3.connect(str(Path(os.environ.get("SL_DATA", "/data")) / "sleeptarium.db"), timeout=20)
    s = "".join(secrets.choice("abcdefghjkmnpqrstuvwxyz23456789") for _ in range(10))
    n = c.execute("UPDATE users SET pw_hash=?, epoch=epoch+1, active=1 WHERE username=?", (generate_password_hash(s), nome.strip().lower())).rowcount
    c.commit()
    print("Senha nova de %s: %s" % (nome, s) if n else "Usuario nao encontrado: %s" % nome)
    return 0 if n else 1


def copia_cli(args):
    """docker exec sleeptarium python app.py --copias            : lista as copias de seguranca
    docker exec sleeptarium python app.py --restaurar AAAA-MM-DD : volta o banco para aquele dia (o de agora fica guardado)"""
    d = os.environ.get("SL_DATA", "/data")
    if args[0] == "--restaurar":
        r = copias.restaurar(d, args[1], preparar)
        print(r)
        return 0 if r.startswith("Pronto") else 1
    l = copias.lista(d)
    print("\n".join("%s  %d KB" % (dia, a.stat().st_size // 1024) for dia, a in l) or "Ainda nao ha copias.")
    return 0


_app = None


def get_app():
    global _app
    if _app is None:
        _app = create_app()
    return _app


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--nova-senha":
        sys.exit(nova_senha(sys.argv[2]))
    if sys.argv[1:] == ["--copias"] or (len(sys.argv) == 3 and sys.argv[1] == "--restaurar"):
        sys.exit(copia_cli(sys.argv[1:]))
    get_app().run(host="0.0.0.0", port=int(os.environ.get("PORT", "8090")), threaded=True)
