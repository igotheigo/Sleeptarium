"""Testes do servidor (sem rede, sem navegador). Uso: python testes/test_servidor.py"""
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from apoio import A, H, RAIZ, Mundo, mi  # noqa: E402

OK = FALHA = 0


def ver(nome, cond, extra=""):
    global OK, FALHA
    if cond:
        OK += 1
    else:
        FALHA += 1
        print("FALHA:", nome, extra)


def i(k):
    return "%020x" % k


m = Mundo("2027-01-10 23:00")
adm = m.cli()
p = lambda c, u, j=None, **k: c.post(u, json={} if j is None else j, headers=H, **k)  # noqa: E731
ver("sem conta: pede configuracao", adm.get("/api/state").json == {"setup_needed": True, "user": None, "sono": None})
ver("sem X-SL recusa", adm.post("/api/setup", json={"username": "igor", "password": "segredo1"}).status_code == 403)
ver("senha curta", p(adm, "/api/setup", {"username": "igor", "password": "123"}).status_code == 400)
r = p(adm, "/api/setup", {"username": "Igor", "password": "segredo1"})
ver("primeira conta e ADM", r.status_code == 200 and r.json["user"]["username"] == "igor" and r.json["user"]["is_admin"] and r.json["sono"]["noites"] == [])
ver("segunda configuracao recusada", p(m.cli(), "/api/setup", {"username": "x12", "password": "segredo1"}).status_code == 403)
ver("sem entrar: 401 em tudo", all(m.cli().get(u, headers=H).status_code == 401 for u in ("/api/me/noites.csv", "/api/admin/users")) and all(p(m.cli(), u).status_code == 401 for u in ("/api/deitar", "/api/acordar", "/api/esquecida", "/api/ajuste")))

# ---- deitar e acordar
t = mi("2027-01-10 23:00")
r = p(adm, "/api/deitar", {"id": i(1), "em": t, "meta": 5, "tela": True, "lat": 15, "ciclo": 90})
ver("deitou", r.status_code == 200 and r.json["sono"]["aberto"] == {"id": i(1), "kind": "noite", "bed": t, "goal": 5, "cycle": 90, "lat": 15, "screen": True}, r.json)
ver("mesmo toque de novo nao duplica", p(adm, "/api/deitar", {"id": i(1), "em": t, "meta": 5}).status_code == 200)
ver("dois sonos abertos nao", p(adm, "/api/deitar", {"id": i(2), "em": t + 1, "meta": 5}).status_code == 409)
ver("acordar no futuro nao", p(adm, "/api/acordar", {"id": i(1), "em": t + 400, "cara": 4}).status_code == 400)
m.agora("2027-01-11 06:40")
a = mi("2027-01-11 06:40")
ver("sem carinha nao fecha", p(adm, "/api/acordar", {"id": i(1), "em": a}).status_code == 400 and p(adm, "/api/acordar", {"id": i(1), "em": a, "cara": 6}).status_code == 400 and p(adm, "/api/acordar", {"id": i(1), "em": a, "cara": True}).status_code == 400)
ver("acordar antes de deitar nao", p(adm, "/api/acordar", {"id": i(1), "em": t, "cara": 4}).status_code == 400)
r = p(adm, "/api/acordar", {"id": i(1), "em": a, "cara": 4, "velocidade": "demorei"})
n = r.json["sono"]["noites"][0]
ver("fechou verde, no dia em que acordou", (n["cor"], n["day"], n["ciclos"], n["fora"], n["face"], n["speed"], n["screen"], n["late"]) == ("verde", "2027-01-11", 5, False, 4, "demorei", True, False) and r.json["sono"]["aberto"] is None and r.json["sono"]["seq"]["atual"] == 1, n)

# ---- registro nao muda
r = p(adm, "/api/acordar", {"id": i(1), "em": a - 60, "cara": 1})
ver("acordar de novo nao muda nada", r.status_code == 200 and r.json["sono"]["noites"] == [n])
ver("cancelar noite fechada nao apaga", adm.delete("/api/aberto/" + i(1), json={}, headers=H).json["sono"]["noites"] == [n])
ver("preencher dia que ja tem noite: recusa", p(adm, "/api/esquecida", {"id": i(3), "deitou": t - 200, "acordou": mi("2027-01-11 00:10"), "meta": 1, "cara": 5}).status_code == 409)
rotas = {(x.rule, tuple(sorted(x.methods - {"HEAD", "OPTIONS"}))) for x in m.app.url_map.iter_rules()}
ver("nao existe rota que edite ou apague noite", {x for x in rotas if set(x[1]) & {"PUT", "PATCH", "DELETE"}} == {("/api/me/prefs", ("PATCH",)), ("/api/admin/users/<int:uid>", ("PATCH",)), ("/api/admin/users/<int:uid>", ("DELETE",)), ("/api/aberto/<i>", ("DELETE",))}, rotas)

# ---- esquecidas
es = lambda k, d, ac, **x: p(adm, "/api/esquecida", dict({"id": i(k), "deitou": mi(d), "acordou": mi(ac), "meta": 5, "cara": 3, "tela": False}, **x))  # noqa: E731
r = es(10, "2027-01-09 23:00", "2027-01-10 06:45")
ver("preenche ontem e a sequencia segue", r.status_code == 200 and r.json["sono"]["seq"]["atual"] == 2 and [x["late"] for x in r.json["sono"]["noites"]] == [True, False], r.json)
ver("repetir o envio nao duplica", es(10, "2027-01-09 23:00", "2027-01-10 06:45").status_code == 200 and len(adm.get("/api/state", headers=H).json["sono"]["noites"]) == 2)
ver("preenchida tambem nao muda", es(11, "2027-01-09 22:00", "2027-01-10 06:00").status_code == 409)
ver("cruza com outro sono: recusa", es(12, "2027-01-09 05:00", "2027-01-09 23:30", meta=1).status_code == 400 and es(12, "2027-01-09 12:00", "2027-01-09 23:30").status_code == 409)
ver("7 dias atras pode, 8 nao", es(13, "2027-01-03 23:00", "2027-01-04 06:45").status_code == 200 and es(14, "2027-01-02 23:00", "2027-01-03 06:45").status_code == 400)
ver("mais de 16 horas nao", es(15, "2027-01-06 20:00", "2027-01-07 12:01").status_code == 400)
ver("meta e id invalidos", es(16, "2027-01-06 23:00", "2027-01-07 06:00", meta=6).status_code == 400 and p(adm, "/api/esquecida", {"id": "x", "deitou": 1, "acordou": 2}).status_code == 400)

# ---- cochilo
m.agora("2027-01-11 14:00")
ver("cochilo comeca sem meta", p(adm, "/api/deitar", {"id": i(20), "tipo": "cochilo", "em": mi("2027-01-11 14:00")}).status_code == 200)
ver("noite esquecida nao cruza o sono em andamento", es(21, "2027-01-11 13:00", "2027-01-11 14:03").status_code in (400, 409))
m.agora("2027-01-11 14:40")
r = p(adm, "/api/acordar", {"id": i(20), "em": mi("2027-01-11 14:40")}).json["sono"]
ver("cochilo fica a parte", len(r["cochilos"]) == 1 and len(r["noites"]) == 3 and r["seq"]["atual"] == 2 and "face" not in r["cochilos"][0], r["cochilos"])
ver("cochilo que ja passou", p(adm, "/api/esquecida", {"id": i(22), "tipo": "cochilo", "deitou": mi("2027-01-11 10:00"), "acordou": mi("2027-01-11 10:30")}).status_code == 200)
ver("cochilo por cima de outro nao", p(adm, "/api/esquecida", {"id": i(23), "tipo": "cochilo", "deitou": mi("2027-01-11 10:20"), "acordou": mi("2027-01-11 11:00")}).status_code == 409)

# ---- desistir, sem internet, relogio
m.agora("2027-01-11 23:00")
t = mi("2027-01-11 23:00")
p(adm, "/api/deitar", {"id": i(30), "em": t, "meta": 4})
ver("desistir apaga so o aberto", adm.delete("/api/aberto/" + i(30), json={}, headers=H).json["sono"]["aberto"] is None)
m.agora("2027-01-12 09:00")
r = p(adm, "/api/deitar", {"id": i(31), "em": t, "meta": 4, "lat": 20, "ciclo": 95})
ver("toque feito sem internet chega de manha com a hora certa e o que o app mostrou", r.json["sono"]["aberto"]["bed"] == t and (r.json["sono"]["aberto"]["lat"], r.json["sono"]["aberto"]["cycle"]) == (20, 95))
r = p(adm, "/api/acordar", {"id": i(31), "em": t + 20 + 4 * 95 + 30, "cara": 3, "velocidade": None})
ver("cor pela hora mostrada", r.json["sono"]["noites"][-1]["cor"] == "verde", r.json["sono"]["noites"][-1])
ver("latencia absurda e trocada pela previsao", p(adm, "/api/deitar", {"id": i(32), "em": mi("2027-01-12 09:00"), "meta": 1, "lat": 300, "ciclo": 5}).json["sono"]["aberto"]["lat"] in (15, 20))
adm.delete("/api/aberto/" + i(32), json={}, headers=H)
ver("deitar dentro de um sono ja registrado nao", p(adm, "/api/deitar", {"id": i(33), "em": t + 60, "meta": 1}).status_code == 409)
ver("hora futura, texto e sim/nao recusados", all(p(adm, "/api/deitar", {"id": i(34), "em": v, "meta": 5}).status_code == 400 for v in (mi("2027-01-12 09:30"), "23:00", True, None, 1.5)))
h2 = dict(H, **{"X-TZ": "Asia/Tokyo"})
ver("dia pelo fuso do aparelho", adm.get("/api/state", headers=h2).json["sono"]["hoje"] == "2027-01-12" and m.agora("2027-01-12 13:00") is None and adm.get("/api/state", headers=h2).json["sono"]["hoje"] == "2027-01-13")
ver("fuso inventado nao derruba", all(adm.get("/api/state", headers=dict(H, **{"X-TZ": z})).json["sono"]["hoje"] == "2027-01-12" for z in ("../../etc/passwd", "Lua/Base", "/etc/localtime", "", "x" * 99)))

# ---- privacidade e ADM
ver("ADM cria conta", p(adm, "/api/admin/users", {"username": "ana", "password": "segredo2"}).status_code == 201 and p(adm, "/api/admin/users", {"username": "ana", "password": "segredo2"}).status_code == 409)
ana = m.cli()
p(ana, "/api/login", {"username": "ana", "password": "segredo2"})
ver("cada um so ve o seu", ana.get("/api/state", headers=H).json["sono"]["noites"] == [])
ver("id de outra pessoa nao serve", p(ana, "/api/acordar", {"id": i(1), "em": mi("2027-01-11 07:00"), "cara": 1}).status_code == 400 and p(ana, "/api/deitar", {"id": i(1), "em": mi("2027-01-12 13:00"), "meta": 5}).status_code == 400)
p(ana, "/api/deitar", {"id": i(50), "em": mi("2027-01-12 13:00"), "meta": 2})
ver("nem para cancelar", adm.delete("/api/aberto/" + i(50), json={}, headers=H).status_code == 200 and ana.get("/api/state", headers=H).json["sono"]["aberto"]["id"] == i(50))
ver("quem nao e ADM nao entra nas contas", ana.get("/api/admin/users", headers=H).status_code == 403 and p(ana, "/api/admin/users", {"username": "bia", "password": "segredo2"}).status_code == 403)
l = adm.get("/api/admin/users", headers=H).json["users"]
ver("ADM ve so a conta, nada de sono", all(set(x) == {"id", "username", "is_admin", "active", "last_seen"} for x in l) and len(l) == 2, l)
aid = [x["id"] for x in l if x["username"] == "ana"][0]
pa = lambda u, j: adm.patch("/api/admin/users/%d" % u, json=j, headers=H)  # noqa: E731
ver("desativar derruba", pa(aid, {"active": False}).status_code == 200 and ana.get("/api/state", headers=H).json["user"] is None and p(ana, "/api/login", {"username": "ana", "password": "segredo2"}).status_code == 403)
pa(aid, {"active": True, "password": "novinha1"})
ver("senha nova vale, antiga nao", p(ana, "/api/login", {"username": "ana", "password": "segredo2"}).status_code == 401 and p(ana, "/api/login", {"username": "ana", "password": "novinha1"}).status_code == 200)
ver("ADM nao se tranca para fora", pa(1, {"active": False}).status_code == 400 and pa(1, {"is_admin": False}).status_code == 400 and adm.delete("/api/admin/users/1", json={"confirm": "igor"}, headers=H).status_code == 400)
ver("apagar conta pede o nome", adm.delete("/api/admin/users/%d" % aid, json={"confirm": "x"}, headers=H).status_code == 400 and adm.delete("/api/admin/users/%d" % aid, json={"confirm": "ana"}, headers=H).status_code == 200)
c = A.sqlite3.connect(str(m.dir / "sleeptarium.db"))
ver("as noites dela vao junto e as minhas ficam", c.execute("SELECT COUNT(*) FROM sleeps WHERE user_id=?", (aid,)).fetchone()[0] == 0 and c.execute("SELECT COUNT(*) FROM sleeps WHERE user_id=1").fetchone()[0] == 6)
x = m.cli()
ver("seis erros travam a entrada", [p(x, "/api/login", {"username": "igor", "password": "nao"}).status_code for _ in range(7)] == [401] * 6 + [429])

# ---- ajuste, preferencias, planilha
ver("ajuste do ciclo", p(adm, "/api/ajuste", {"ciclo": 100}).json["sono"]["ciclo"] == 100 and p(adm, "/api/ajuste", {"ciclo": 93}).status_code == 400 and p(adm, "/api/ajuste", {"ciclo": 200}).status_code == 400)
ver("as noites antigas nao mudam de cor", adm.get("/api/state", headers=H).json["sono"]["noites"][2]["cor"] == "verde")
pf = lambda j: adm.patch("/api/me/prefs", json=j, headers=H)  # noqa: E731
ver("preferencias", pf({"theme": "preto", "reduce_motion": True}).json == {"theme": "preto", "reduce_motion": True} and pf({"theme": "roxo"}).status_code == 400)
r = adm.get("/api/me/noites.csv", headers=H)
ver("planilha das minhas noites", r.status_code == 200 and r.data.decode("utf-8-sig").count("\n") == 7 and "2027-01-11;noite;2027-01-10 23:00;2027-01-11 06:40;5;5;verde;4;demorei;sim;nao" in r.data.decode(), r.data.decode())
ver("trocar a senha derruba os outros aparelhos", p(adm, "/api/me/password", {"old": "errada", "new": "outra123"}).status_code == 400 and p(adm, "/api/me/password", {"old": "segredo1", "new": "outra123"}).status_code == 200 and adm.get("/api/state", headers=H).json["user"] is not None)

# ---- arquivos
sw = adm.get("/sw.js")
ver("casca com marca da versao", b"__VERSAO__" not in sw.data and re.search(rb"'sl-[0-9a-f]{12}'", sw.data) and sw.mimetype == "text/javascript")
arq = re.findall(r"'(/[^']*)'", re.search(r"ARQ = \[(.*?)\]", sw.data.decode())[1])
st = RAIZ / "servidor/static"
ver("casca guarda todo o codigo e so arquivos que existem", all(adm.get(u).status_code == 200 for u in arq) and {"/" + q.relative_to(st).as_posix() for q in [*st.glob("js/*.js"), *st.glob("css/*.css")]} <= set(arq), arq)
ver("nao sai da pasta", adm.get("/../app.py").status_code == 404 and adm.get("/%2e%2e/app.py").status_code == 404)
ver("healthz", adm.get("/healthz").json["app"] == "sleeptarium")
s = subprocess.run([sys.executable, str(RAIZ / "servidor/app.py"), "--nova-senha", "igor"], env={"SL_DATA": str(m.dir), "PATH": "/usr/bin"}, capture_output=True, text=True).stdout
ver("senha nova pelo terminal", p(m.cli(), "/api/login", {"username": "igor", "password": s.split()[-1]}, environ_base={"REMOTE_ADDR": "10.0.0.9"}).status_code == 200, s)
ver("erro interno nao vaza", b"Traceback" not in adm.get("/api/nada").data)
print("%d OK / %d FALHA" % (OK, FALHA))
sys.exit(1 if FALHA else 0)
