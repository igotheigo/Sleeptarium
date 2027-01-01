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
ver("deitou", r.status_code == 200 and r.json["sono"]["aberto"] == {"id": i(1), "kind": "noite", "bed": t, "goal": 5, "cycle": 90, "lat": 15, "screen": True, "habits": None, "pausas": []}, r.json)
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
ver("jarros favoritos: guarda sem repetir, em ordem, e so de quem marcou", pf({"favorites": [3, 1, 3]}).json["favorites"] == [1, 3] and adm.get("/api/state", headers=H).json["user"]["prefs"]["favorites"] == [1, 3] and pf({"theme": "preto"}).json["favorites"] == [1, 3])
ver("favoritos errados: recusa", [pf({"favorites": x}).status_code for x in ("1", [0], [-1], ["1"], [True], [1.5], [10000], [[1]], None, list(range(1, 502)))] == [400] * 10 and pf({"favorites": []}).json["favorites"] == [])
r = adm.get("/api/me/noites.csv", headers=H)
ver("planilha das minhas noites", r.status_code == 200 and r.data.decode("utf-8-sig").count("\n") == 7 and "2027-01-11;noite;2027-01-10 23:00;2027-01-11 06:40;5;5;verde;4;demorei;sim;nao" in r.data.decode(), r.data.decode())
ver("trocar a senha derruba os outros aparelhos", p(adm, "/api/me/password", {"old": "errada", "new": "outra123"}).status_code == 400 and p(adm, "/api/me/password", {"old": "segredo1", "new": "outra123"}).status_code == 200 and adm.get("/api/state", headers=H).json["user"] is not None)

# ---- acordou no meio da noite
m.agora("2027-01-12 23:00")
t = mi("2027-01-12 23:00")
p(adm, "/api/ajuste", {"ciclo": 90})
p(adm, "/api/deitar", {"id": i(60), "em": t, "meta": 5, "lat": 15, "ciclo": 90})
m.agora("2027-01-13 03:20")
pz = lambda em, k=60, **x: p(adm, "/api/pausa", dict({"id": i(k), "em": mi(em)}, **x))  # noqa: E731
r = pz("2027-01-13 03:20")
ver("recontou, e repetir nao duplica", r.json["sono"]["aberto"]["pausas"] == [mi("2027-01-13 03:20")] and pz("2027-01-13 03:20").json["sono"]["aberto"]["pausas"] == [mi("2027-01-13 03:20")], r.json)
ver("fora de ordem, no futuro e de outra pessoa: recusa", pz("2027-01-13 02:00").status_code == 400 and pz("2027-01-13 04:00").status_code == 400 and p(m.cli(), "/api/pausa", {"id": i(60), "em": t + 9}).status_code == 401 and pz("2027-01-13 03:20", 61).status_code == 404)
ver("desfazer", pz("2027-01-13 03:20", tira=True).json["sono"]["aberto"]["pausas"] == [] and pz("2027-01-13 03:20").status_code == 200)
m.agora("2027-01-13 06:10")
ver("na hora de acordar nao reconta mais", pz("2027-01-13 06:10").status_code == 400)
r = p(adm, "/api/acordar", {"id": i(60), "em": mi("2027-01-13 06:10"), "cara": 4}).json["sono"]["noites"][-1]
ver("fechou verde pelo horario novo", (r["cor"], r["ciclos"], r["pausas"]) == ("verde", 5, [mi("2027-01-13 03:20")]), r)
ver("noite fechada nao ganha nem perde pausa", pz("2027-01-13 03:20", tira=True).json["sono"]["noites"][-1] == r and pz("2027-01-13 05:00").json["sono"]["noites"][-1] == r)
ver("a planilha mostra", ";03:20" in adm.get("/api/me/noites.csv", headers=H).data.decode())
m.agora("2027-01-13 23:00")
p(adm, "/api/deitar", {"id": i(62), "em": mi("2027-01-13 23:00"), "meta": 5})
m.agora("2027-01-14 05:00")
pz("2027-01-14 02:00", 62)
pz("2027-01-14 04:00", 62)
r = p(adm, "/api/acordar", {"id": i(62), "em": mi("2027-01-14 03:00"), "cara": 2}).json["sono"]["noites"][-1]
ver("levantou antes da ultima volta: ela cai", r["pausas"] == [mi("2027-01-14 02:00")], r)

# ---- sonhos e resumo
m.agora("2027-01-14 05:10")
p(adm, "/api/deitar", {"id": i(64), "em": mi("2027-01-14 05:10"), "meta": 1, "lat": 15, "ciclo": 90})
m.agora("2027-01-14 07:00")
s_ = lambda v: p(adm, "/api/acordar", {"id": i(64), "em": mi("2027-01-14 07:00"), "cara": 3, "sonho": v})  # noqa: E731
ver("sonho grande ou torto: recusa sem fechar a noite", s_("x" * 501).status_code == 400 and s_(5).status_code == 400 and adm.get("/api/state", headers=H).json["sono"]["aberto"] is not None)
r = s_("  =voei   sobre\no <b>mar</b> ")
ver("sonho guardado numa linha", r.json["sono"]["noites"][-1]["dream"] == "=voei sobre o <b>mar</b>", r.json["sono"]["noites"][-1])
ver("sonho tambem nao muda depois", s_("outro").json["sono"]["noites"][-1]["dream"] == "=voei sobre o <b>mar</b>")
ver("na planilha o sonho nao vira formula", ";'=voei sobre" in adm.get("/api/me/noites.csv", headers=H).data.decode())
r = adm.get("/api/resumo/2027-01")
ver("resumo do mes", r.status_code == 200 and r.json["sonhos"] == 1 and r.json["noites"] == 6, r.json)
ver("resumo: mes torto, vazio e sem entrar", [c_.get("/api/resumo/" + x).status_code for c_, x in ((adm, "2027-13"), (adm, "2020-01"), (m.cli(), "2027-01"))] == [400, 404, 401])

# ---- lembretes
saiu = []
m.app.config["ENVIAR"] = lambda d, tipo, chave: saiu.append((d["endpoint"][-2:], tipo)) or ("morto" if d["endpoint"].endswith("zz") else "ok")
F = "https://fcm.googleapis.com/fcm/send/"
ins = lambda c, fim_, **x: p(c, "/api/push/inscrever", dict({"endpoint": F + fim_, "keys": {"p256dh": "a", "auth": "b"}}, **x))  # noqa: E731
ver("chave publica so para quem entrou", len(adm.get("/api/push/chave").json["chave"]) == 87 and m.cli().get("/api/push/chave").status_code == 401)
ver("inscreve dois aparelhos", ins(adm, "aa").status_code == 200 and ins(adm, "zz").status_code == 200)
ver("endereco de fora ou torto: recusa", ins(adm, "x", endpoint="https://100.80.17.50:8083/").status_code == 400 and ins(adm, "x", keys=None).status_code == 400 and ins(adm, "x", endpoint=None).status_code == 400)
ver("hora invalida", pf({"bed_time": "25:00"}).status_code == 400 and pf({"bed_time": 5}).status_code == 400 and pf({"bed_time": "22:30", "bed_reminder": True, "wake_reminder": True}).status_code == 200)
adm.get("/api/state", headers=H)
for hh in ("22:29", "22:30", "22:31", "22:45", "23:30"):
    m.agora("2027-01-14 " + hh)
    m.app.lembrar()
ver("um lembrete de deitar por dia, em cada aparelho, e o aparelho morto sai", saiu == [("aa", "deitar"), ("zz", "deitar")], saiu)
m.agora("2027-01-14 23:30")
p(adm, "/api/deitar", {"id": i(70), "em": mi("2027-01-14 23:30"), "meta": 5, "lat": 15, "ciclo": 90})
saiu.clear()
for hh in ("2027-01-15 07:15", "2027-01-15 08:14", "2027-01-15 08:15", "2027-01-15 08:16", "2027-01-15 12:05"):
    m.agora(hh)
    m.app.lembrar()
ver("esqueci de marcar: um aviso so", saiu == [("aa", "acordar")], saiu)
adm.delete("/api/aberto/" + i(70), json={}, headers=H)
m.app.lembrar()
ver("meio-dia sem noite", saiu == [("aa", "acordar"), ("aa", "falta")], saiu)
saiu.clear()
adm.get("/api/state", headers=h2)
m.agora("2027-01-16 10:35")
m.app.lembrar()
ver("segue o fuso do aparelho: 22:35 em Toquio", saiu == [("aa", "deitar")], saiu)
ver("fuso guardado", A.sqlite3.connect(str(m.dir / "sleeptarium.db")).execute("SELECT tz FROM users WHERE id=1").fetchone()[0] == "Asia/Tokyo" and adm.get("/api/state", headers=H).status_code == 200)
saiu.clear()
ver("teste so no proprio aparelho", p(adm, "/api/push/teste", {"endpoint": F + "aa"}).status_code == 200 and saiu == [("aa", "teste")] and p(adm, "/api/push/teste", {"endpoint": F + "qq"}).status_code == 404)
p(adm, "/api/admin/users", {"username": "bia", "password": "segredo5"})
bia = m.cli()
p(bia, "/api/login", {"username": "bia", "password": "segredo5"})
ver("nao tira o aparelho dos outros", p(bia, "/api/push/sair", {"endpoint": F + "aa"}).status_code == 200 and p(adm, "/api/push/teste", {"endpoint": F + "aa"}).status_code == 200 and p(bia, "/api/push/teste", {"endpoint": F + "aa"}).status_code == 404)
ins(bia, "aa")
ver("outra conta entrou no mesmo aparelho: os avisos passam a ser dela", p(adm, "/api/push/teste", {"endpoint": F + "aa"}).status_code == 404 and p(bia, "/api/push/teste", {"endpoint": F + "aa"}).status_code == 200)
bid = [x["id"] for x in adm.get("/api/admin/users", headers=H).json["users"] if x["username"] == "bia"][0]
adm.delete("/api/admin/users/%d" % bid, json={"confirm": "bia"}, headers=H)
ver("apagou a conta, some o aparelho", A.sqlite3.connect(str(m.dir / "sleeptarium.db")).execute("SELECT COUNT(*) FROM push").fetchone()[0] == 0)

# ---- o aviso de verdade: cifra, assinatura e leitura do outro lado
import base64  # noqa: E402
import json  # noqa: E402
import os  # noqa: E402
import stat  # noqa: E402
import threading  # noqa: E402
from http.server import BaseHTTPRequestHandler, HTTPServer  # noqa: E402

import http_ece  # noqa: E402
from cryptography.hazmat.primitives import serialization as ser  # noqa: E402
from cryptography.hazmat.primitives.asymmetric import ec  # noqa: E402

import avisos  # noqa: E402
chegou, codigo = [], [201]


class Correio(BaseHTTPRequestHandler):
    def do_POST(self):
        chegou.append((dict(self.headers), self.rfile.read(int(self.headers["Content-Length"]))))
        self.send_response(codigo[0])
        self.send_header("Content-Length", "0")
        self.end_headers()

    def log_message(self, *a):
        pass


sv = HTTPServer(("127.0.0.1", 0), Correio)
threading.Thread(target=sv.serve_forever, daemon=True).start()
ap, seg = ec.generate_private_key(ec.SECP256R1()), os.urandom(16)
b64 = lambda x: base64.urlsafe_b64encode(x).decode().rstrip("=")  # noqa: E731
dest = {"endpoint": "http://127.0.0.1:%d/x" % sv.server_port, "p256dh": b64(ap.public_key().public_bytes(ser.Encoding.X962, ser.PublicFormat.UncompressedPoint)), "auth": b64(seg)}
pem, pub = avisos.chaves(m.dir)
ver("chave fica fora do alcance dos outros e nao muda", stat.S_IMODE((m.dir / "avisos.pem").stat().st_mode) == 0o600 and avisos.chaves(m.dir) == (pem, pub) and adm.get("/api/push/chave").json["chave"] == pub)
ver("envio aceito", avisos.enviar(dest, "deitar", pem) == "ok")
cab, cru = chegou[0]
ver("so o aparelho le o texto", json.loads(http_ece.decrypt(cru, private_key=ap, auth_secret=seg, version="aes128gcm"))["title"] == avisos.TEXTO["deitar"]["title"] and "deitar".encode() not in cru)
cab = {k.lower(): v for k, v in cab.items()}
ver("assinado, com validade curta", cab["authorization"].startswith("vapid t=") and pub in cab["authorization"] and cab["ttl"] == "1200" and cab["urgency"] == "high", cab)
codigo[0] = 410
ver("aparelho que cancelou", avisos.enviar(dest, "acordar", pem) == "morto")
codigo[0] = 500
ver("correio com problema nao apaga o aparelho", avisos.enviar(dest, "acordar", pem) == "falhou" and avisos.enviar(dict(dest, endpoint="http://127.0.0.1:1/"), "acordar", pem) == "falhou")
sv.shutdown()

# ---- copia de seguranca
import copias  # noqa: E402
mc = Mundo("2027-03-01 10:00")
cc = mc.cli()
p(cc, "/api/setup", {"username": "igor", "password": "segredo1"})
mc.historia(1, "bbb", "2027-03-01")
ver("uma por dia", mc.app.copia_do_dia() is True and mc.app.copia_do_dia() is False and [d for d, _ in copias.lista(mc.dir)] == ["2027-03-01"])
ver("so o dono le", stat.S_IMODE(copias.lista(mc.dir)[0][1].stat().st_mode) == 0o600 and stat.S_IMODE((mc.dir / "copias").stat().st_mode) == 0o700)
ver("o ADM ve se esta em dia, e nenhum caminho leva a ela", cc.get("/api/admin/users").json["copia"] == {"dia": "2027-03-01", "quantas": 1} and cc.get("/copias/sleeptarium-2027-03-01.db").status_code == 404)
for k in range(40):
    mc.t += 86400
    mc.app.copia_do_dia()
l_ = copias.lista(mc.dir)
ver("guarda 30", len(l_) == 30 and l_[0][0] == "2027-04-10" and l_[-1][0] == "2027-03-12" and not list((mc.dir / "copias").glob("*-wal")), l_[:2])
con = A.sqlite3.connect(str(mc.dir / "sleeptarium.db"))
con.execute("DELETE FROM sleeps")
con.commit()
con.close()
cli_ = lambda *a: subprocess.run([sys.executable, str(RAIZ / "servidor/app.py"), *a], env={"SL_DATA": str(mc.dir), "PATH": "/usr/bin"}, capture_output=True, text=True)  # noqa: E731
ver("lista no terminal", cli_("--copias").stdout.count("\n") == 30)
ver("dia sem copia: nao mexe", cli_("--restaurar", "2020-01-01").returncode == 1 and cc.get("/api/state", headers=H).json["sono"]["noites"] == [])
r = cli_("--restaurar", "2027-04-01")
ver("restaura com o servico no ar", r.returncode == 0 and "Pronto" in r.stdout and len(cc.get("/api/state", headers=H).json["sono"]["noites"]) == 3, r.stdout + r.stderr)
ver("e guarda o que havia antes", (mc.dir / "copias/sleeptarium-2027-04-01-antes.db").exists() and len(copias.lista(mc.dir)) == 30)
l_[0][1].write_bytes(b"lixo" * 500)
ver("copia estragada: recusa", "Nada foi alterado" in cli_("--restaurar", l_[0][0]).stdout and len(cc.get("/api/state", headers=H).json["sono"]["noites"]) == 3)

# ---- quem ja tem a versao 1 instalada
import tempfile  # noqa: E402
velha = Path(tempfile.mkdtemp())
cod = subprocess.run(["git", "-C", str(RAIZ), "show", "f739c62:servidor/app.py"], capture_output=True, text=True).stdout
esq = re.search(r'SCHEMA = """(.*?)"""', cod, re.S)[1]
c = A.sqlite3.connect(str(velha / "sleeptarium.db"))
c.executescript(esq)
c.execute("INSERT INTO users(username,pw_hash,created_at) VALUES('igor',?,0)", (A.generate_password_hash("segredo1"),))
c.execute("INSERT INTO sleeps(id,user_id,kind,open,bed,wake,goal,face,day,bed_local,tz,created_at) VALUES(?,1,'noite',0,?,?,5,4,'2027-01-10',1380,'America/Fortaleza',0)", (i(1), mi("2027-01-09 23:00"), mi("2027-01-10 06:45")))
c.execute("INSERT INTO sleeps(id,user_id,kind,open,bed,goal,bed_local,tz,created_at) VALUES(?,1,'noite',1,?,5,1380,'America/Fortaleza',0)", (i(2), mi("2027-01-10 23:00")))
c.commit()
c.close()
for volta in range(2):
    va = A.create_app({"DATA": str(velha), "AGORA": lambda: mi("2027-01-11 06:40") * 60.0}).test_client()
r = p(va, "/api/login", {"username": "igor", "password": "segredo1"}).json["sono"]
ver("banco da versao 1 segue inteiro, com a noite em andamento", r["noites"][0]["cor"] == "verde" and r["noites"][0]["pausas"] == [] and len(copias.lista(velha)) == 1 and "pausas" not in [x[1] for x in A.sqlite3.connect(str(copias.lista(velha)[0][1])).execute("PRAGMA table_info(sleeps)")] and r["aberto"]["id"] == i(2) and p(va, "/api/acordar", {"id": i(2), "em": mi("2027-01-11 06:40"), "cara": 5}).json["sono"]["seq"]["atual"] == 2, r)
ver("restaurar copia de versao antiga poe as colunas novas", copias.restaurar(velha, "2027-01-11", A.preparar).startswith("Pronto") and va.get("/api/state", headers=H).json["sono"]["noites"][0]["dream"] == "" and va.get("/api/state", headers=H).json["sono"]["noites"][0]["habits"] is None)
c = A.sqlite3.connect(str(velha / "sleeptarium.db"))
c.execute("INSERT INTO sleeps(id,user_id,kind,open,bed,wake,goal,face,day,bed_local,tz,created_at) VALUES('z',1,'noite',0,1,2,5,4,'2027-01-01',1,'x',0)")
ver("e a versao 1 ainda grava nele, se precisar voltar", c.execute("SELECT pausas FROM sleeps WHERE id='z'").fetchone()[0] == "[]")

# ---- habitos do dia (num servidor novo, para nao mexer nas contas de cima)
mh = Mundo("2027-02-01 23:00")
h1 = mh.cli()
p(h1, "/api/setup", {"username": "igor", "password": "segredo1"})
d_ = lambda k, **x: p(h1, "/api/deitar", dict({"id": i(k), "em": mi("2027-02-01 23:00"), "meta": 5}, **x))  # noqa: E731
ver("habito torto: recusa", [d_(1, habitos=x).status_code for x in ("cafe", ["vinho"], [1], ["cafe"] * 7, {"cafe": 1}, True, [["cafe"]])] == [400] * 7 and h1.get("/api/state", headers=H).json["sono"]["aberto"] is None)
r = d_(1, habitos=["cafe", "tela", "cafe"]).json["sono"]["aberto"]
ver("deitou com habitos, na ordem e sem repetir", (r["habits"], r["screen"]) == (["tela", "cafe"], True), r)
mh.agora("2027-02-02 06:45")
ac = lambda k, t, **x: p(h1, "/api/acordar", dict({"id": i(k), "em": mi(t), "cara": 4}, **x))  # noqa: E731
ver("habito torto ao acordar: recusa e a noite segue aberta", ac(1, "2027-02-02 06:45", habitos=["x"]).status_code == 400 and h1.get("/api/state", headers=H).json["sono"]["aberto"] is not None)
r = ac(1, "2027-02-02 06:45", habitos=["cafe", "estresse"]).json["sono"]["noites"][-1]
ver("da para completar ao acordar", (r["habits"], r["screen"]) == (["cafe", "estresse"], False), r)
ver("depois de salva nao muda mais", ac(1, "2027-02-02 06:45", habitos=[]).json["sono"]["noites"][-1] == r)
mh.agora("2027-02-02 23:00")
d_(2, em=mi("2027-02-02 23:00"), habitos=None)
mh.agora("2027-02-03 06:45")
r = ac(2, "2027-02-03 06:45").json["sono"]["noites"][-1]
ver("nao informou e diferente de nada disso", (r["habits"], r["screen"]) == (None, None), r)
mh.agora("2027-02-03 23:00")
d_(3, em=mi("2027-02-03 23:00"), habitos=[])
mh.agora("2027-02-04 06:45")
r = ac(3, "2027-02-04 06:45").json["sono"]["noites"][-1]
ver("nada disso", (r["habits"], r["screen"]) == ([], False), r)
mh.agora("2027-02-04 23:00")
r = d_(4, em=mi("2027-02-04 23:00"), tela=True).json["sono"]["aberto"]
ver("app antigo, que so manda a tela, continua valendo", (r["habits"], r["screen"]) == (None, True), r)
mh.agora("2027-02-05 06:45")
ac(4, "2027-02-05 06:45")
mh.agora("2027-02-06 12:00")
r = p(h1, "/api/esquecida", {"id": i(5), "deitou": mi("2027-02-05 23:00"), "acordou": mi("2027-02-06 06:45"), "meta": 5, "cara": 3, "habitos": ["alcool"]}).json["sono"]["noites"][-1]
ver("noite esquecida com habito", (r["habits"], r["screen"], r["late"]) == (["alcool"], False, True), r)
l_h = [x.split(";")[-1] for x in h1.get("/api/me/noites.csv", headers=H).data.decode().split("\r\n")]
ver("na planilha", l_h == ["habitos", "cafe, estresse", "", "nenhum", "", "alcool", ""], l_h)
p(h1, "/api/admin/users", {"username": "bia", "password": "segredo2"})
ver("o ADM nao recebe habito de ninguem", not any(x in json.dumps([h1.get(u, headers=H).json for u in ("/api/admin/users",)]) for x in ("habit", "alcool", "screen")))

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
