"""Regras do sono, e a mesma conta no aparelho (sono.js) e no servidor (sono.py). Uso: python testes/test_regras.py  (precisa de node)"""
import json
import random
import subprocess
import sys
from datetime import date, timedelta
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "servidor"))
import sono as R  # noqa: E402

OK = FALHA = 0


def ver(nome, cond, extra=""):
    global OK, FALHA
    if cond:
        OK += 1
    else:
        FALHA += 1
        print("FALHA:", nome, extra)


def noite(dia="2027-01-02", bed=0, goal=5, desvio=0, face=4, speed="rapido", screen=False, cycle=90, lat=15, hora=1380, wake=None):
    b = (date.fromisoformat(dia) - date(1970, 1, 1)).days * 1440 - 1440 + hora + bed
    return dict(bed=b, lat=lat, cycle=cycle, goal=goal, wake=b + lat + goal * cycle + desvio if wake is None else b + wake, face=face, speed=speed, screen=screen, late=False, day=dia, bed_local=(hora + bed) % 1440)


def dias(ini, n):
    return [(date.fromisoformat(ini) + timedelta(days=i)).isoformat() for i in range(n)]


# ---- o exemplo combinado com o Igor: deitou 23:00, meta 5; minutos contados de 23:00
EX = {"verde": [(435, 495)], "amarelo": [(345, 405), (525, 585)]}      # 6:15-7:15; 4:45-5:45 e 7:45-8:45
for m in range(1, 900):
    c = R.cor(noite(wake=m))
    esperado = next((k for k, fs in EX.items() if any(a <= m <= b for a, b in fs)), "vermelho")
    if c != esperado:
        ver("exemplo das 23:00, minuto %d" % m, False, (c, esperado))
        break
else:
    ver("exemplo das 23:00, minuto a minuto", True)
ver("meta 1: nao existe ciclo zero amarelo", R.cor(noite(goal=1, desvio=-90)) == "vermelho" and R.cor(noite(goal=1, desvio=90)) == "amarelo")
ver("dois ciclos a menos e vermelho", R.cor(noite(desvio=-180)) == "vermelho")
ver("dormidos no fim e no meio", R.dormidos(noite()) == (5, False) and R.dormidos(noite(desvio=-45))[1] is True and R.dormidos(noite(wake=20)) == (0, True))

# ---- sequencia
d = dias("2027-01-01", 10)
n = [noite(x) for x in d]
ver("dez seguidas", R.sequencia(n, d[-1]) == {"atual": 10, "recorde": 10, "total": 10, "falta": None}, R.sequencia(n, d[-1]))
ver("hoje ainda sem noite nao quebra", R.sequencia(n[:-1], d[-1])["atual"] == 9)
ver("ontem sem registro segura a sequencia e aparece como falta", R.sequencia(n[:-2], d[-1]) == {"atual": 0, "recorde": 8, "total": 8, "falta": d[-2]}, R.sequencia(n[:-2], d[-1]))
ver("buraco no meio", R.sequencia(n[:5] + n[6:], d[-1]) == {"atual": 4, "recorde": 5, "total": 9, "falta": d[5]})
ver("buraco velho demais nao cobra", R.sequencia(n[:1] + n[2:], d[-1])["falta"] is None)
ver("antes da primeira noite nao cobra", R.sequencia(n[-3:], d[-1])["falta"] is None and R.sequencia([], d[-1]) == {"atual": 0, "recorde": 0, "total": 0, "falta": None})
for nome, ruim in (("amarela", noite(d[5], desvio=-90)), ("vermelha", noite(d[5], desvio=-45)), ("verde de 3 ciclos", noite(d[5], goal=3))):
    s = R.sequencia(n[:5] + [ruim] + n[6:], d[-1])
    ver("noite %s quebra a sequencia" % nome, s["atual"] == 4 and s["falta"] is None and s["total"] == 9, s)
ver("meta 4 conta", R.sequencia([noite(x, goal=4) for x in d], d[-1])["atual"] == 10)
ver("dois sonos no dia: vale o mais longo", R.sequencia(n + [noite(d[-1], goal=2, hora=840)], d[-1])["atual"] == 10)

# ---- tempo para pegar no sono
ver("sem resposta fica em 15", R.prever_latencia([]) == 15 and R.prever_latencia([noite(speed=None)] * 9) == 15)
ver("demora sempre: vai subindo ate 35", [R.prever_latencia([noite(speed="demorei")] * k) for k in (1, 3, 8, 14)] == [20, 25, 30, 35] and R.prever_latencia([noite(speed="demorei")] * 30) <= 35, [R.prever_latencia([noite(speed="demorei")] * k) for k in (1, 3, 8, 14)])
ver("so as ultimas 14 contam", R.prever_latencia([noite(speed="demorei")] * 20 + [noite()] * 14) == 15)

# ---- ajuste do ciclo
rnd = random.Random(7)


def gente(n_, ciclo, efeito):
    import math
    r = []
    for x in dias("2026-06-01", n_):
        g = rnd.choice([3, 4, 4, 5, 5])
        s = g * 90 + int(rnd.gauss(0, 35))
        f = 3.3 + efeito * math.cos(2 * math.pi * s / ciclo) + 0.004 * (s - 400) + rnd.gauss(0, 0.7)
        r.append(noite(x, goal=g, wake=15 + s, face=max(1, min(5, round(f)))))
    return r


ver("menos de 30 noites: calado", all(R.sugerir_ciclo(gente(29, 105, 1.5), 90) is None for _ in range(20)))
s = [R.sugerir_ciclo(gente(60, 105, 1.1), 90) for _ in range(60)]
ver("quem tem ciclo de 1:45 quase sempre recebe a sugestao certa", sum(x in (100, 105, 110) for x in s) >= 48, s)
s = [R.sugerir_ciclo(gente(60, 90, 0), 90) for _ in range(120)]
ver("sem relacao nenhuma: raramente sugere", sum(x is not None for x in s) <= 12, sum(x is not None for x in s))
s = [R.sugerir_ciclo(gente(60, 90, 1.1), 90) for _ in range(60)]
ver("quem e 1:30 fica em 1:30", sum(x is not None for x in s) <= 3)
ver("todo mundo igual nao quebra a conta", R.sugerir_ciclo([noite(x) for x in dias("2026-06-01", 40)], 90) is None)

# ---- padroes
ids = lambda l: {p["id"]: p for p in l}  # noqa: E731
D = dias("2026-11-01", 28)
p = ids(R.padroes([noite(x, screen=i % 2 == 0, face=(2 if i % 2 == 0 else 4) + (i % 3 == 0), speed="demorei" if i % 2 == 0 else "rapido") for i, x in enumerate(D)]))
ver("tela: evite, com as duas medias", p["tela"]["tipo"] == "evitar" and "2,4" in p["tela"]["texto"] and "4,4" in p["tela"]["texto"] and p["tela-sono"]["noites"] == 28, p.get("tela"))
ver("demora em metade das noites: nunca manda deitar mais cedo", "demora" in p and "mais cedo" not in json.dumps(p, ensure_ascii=False) and "Deite só quando o sono bater" in p["demora"]["texto"])
p = ids(R.padroes([noite(x, screen=i % 2 == 0, face=3 + (i % 4 > 1)) for i, x in enumerate(D)]))
ver("tela sem diferenca: diz que nao mudou", p["tela"]["tipo"] == "neutro", p)
p = ids(R.padroes([noite(x, screen=i < 3, face=1 if i < 3 else 5) for i, x in enumerate(D)]))
ver("tres noites nao bastam para acusar a tela", "tela" not in p)
p = ids(R.padroes([noite(x, bed=(0 if i % 2 else 150), face=4 if i % 2 else 2 + (i % 4 == 0)) for i, x in enumerate(D)]))
ver("hora: deitar tarde atrapalha; hora muda muito", p["hora"]["tipo"] == "evitar" and p["regular"]["tipo"] == "atencao" and "23:00 e 1:30" in p["regular"]["texto"], p)
p = ids(R.padroes([noite(x) for x in D]))
ver("hora firme", p["regular"]["tipo"] == "manter" and "hora" not in p and "pouco" not in p, p)
p = ids(R.padroes([noite(x, desvio=0 if i % 2 else 45, face=4 if i % 2 else 2 + (i % 4 == 0)) for i, x in enumerate(D)]))
ver("fim do ciclo", p["ciclo"]["tipo"] == "manter", p)
p = ids(R.padroes([noite(x, goal=3) for x in D]))
ver("pouco sono", "4 h 30" in p["pouco"]["texto"] and "7 horas" in p["pouco"]["texto"], p)
p = ids(R.padroes([noite(x, goal=5 if date.fromisoformat(x).weekday() >= 5 else 4) for x in D]))
ver("fim de semana", "1 h 30 a mais" in p["semana"]["texto"], p)
p = ids(R.padroes([noite(x, speed="demorei" if i % 2 else "rapido") for i, x in enumerate(D)], [dict(day=(date.fromisoformat(x) - timedelta(days=1)).isoformat()) for i, x in enumerate(D) if i % 2]))
ver("cochilo no dia e demora a dormir", "14 de 14" in p["cochilo"]["texto"] and "0 de 14" in p["cochilo"]["texto"], p.get("cochilo"))
D3 = dias("2026-09-01", 91)
p = R.padroes([noite(x, speed="demorei" if i % 7 in (0, 2, 4) else "rapido") for i, x in enumerate(D3)])
ver("tres meses demorando: medico, e em primeiro", p[0]["id"] == "medico" and "não diagnostica" in p[0]["texto"], [x["id"] for x in p])
p = ids(R.padroes([noite(x, speed="demorei" if i % 7 in (0, 2, 4) else "rapido") for i, x in enumerate(D3[:60])]))
ver("dois meses ainda nao", "medico" not in p)
ver("sem noites, sem padroes", R.padroes([]) == [] and R.padroes([noite()]) == [])

# ---- as duas versoes da conta
casos, r = [], random.Random(3)
for _ in range(4000):
    g = r.randint(1, 5)
    casos.append(noite(r.choice(D), bed=r.randint(-200, 200), goal=g, cycle=r.choice([80, 85, 90, 95, 100, 110]), lat=r.choice([10, 15, 20, 30, 35]), wake=r.randint(1, 900), speed=r.choice(["rapido", "demorei", None])))
listas = []
for _ in range(300):
    ds = [x for x in dias("2026-12-20", 20) if r.random() < 0.8]
    listas.append([[noite(x, goal=r.choice([3, 4, 5, 5]), desvio=r.choice([0, 0, 0, 20, -45, -90])) for x in ds], "2027-01-08"])
js = """import * as S from '%s/servidor/static/js/sono.js'; import fs from 'fs';
const [c, l] = JSON.parse(fs.readFileSync(0, 'utf8'));
console.log(JSON.stringify([c.map((n) => [S.cor(n), ...S.dormidos(n), S.sonoMin(n), S.boa(n)]), l.map(([n, h]) => { const q = S.sequencia(n, h); return [q.atual, q.recorde, q.total, q.falta]; }),
  ['America/Fortaleza'].map(() => { const b = S.horaNoDia('2027-01-02', '00:30'); return [S.hora(S.horaAntes(b, '23:00')), S.diaDe(S.horaAntes(b, '23:00')), S.hora(S.horaApos(b, '00:30')), S.diaDe(S.horaApos(b, '00:30')), S.diaDe(S.horaApos(b, '06:00')), S.horaApos(b, '06:00') - b, S.diaCurto('2027-01-01', '2027-01-02'), S.duracao(60), S.duracao(95), S.duracao(5)]; })[0]]));""" % RAIZ
import os  # noqa: E402
o = subprocess.run(["node", "--input-type=module", "-e", js], input=json.dumps([casos, listas]), capture_output=True, text=True, env=dict(os.environ, TZ="America/Fortaleza"))
if o.returncode:
    print(o.stderr)
jc, jl, jh = json.loads(o.stdout)
pc = [[R.cor(n), *R.dormidos(n), R.sono_min(n), R.boa(n)] for n in casos]
pl = [[q["atual"], q["recorde"], q["total"], q["falta"]] for q in (R.sequencia(a, h) for a, h in listas)]
ver("4000 noites: aparelho e servidor dao a mesma cor", jc == pc, next(((a, b, c) for a, b, c in zip(casos, jc, pc) if b != c), ""))
ver("300 historicos: a mesma sequencia", jl == pl, next(((a, b) for a, b in zip(jl, pl) if a != b), ""))
ver("horas em volta da meia-noite", jh == ["23:00", "2027-01-01", "0:30", "2027-01-03", "2027-01-02", 330, "Ontem", "1 h", "1 h 35", "5 min"], jh)
# ---- plantas: +1 na noite boa, -1 na vermelha, o resto nao mexe
LETRA = {"b": dict(), "q": dict(goal=4), "v": dict(desvio=-45), "a": dict(desvio=-90), "t": dict(goal=3), "r": dict(goal=5, desvio=-270)}


def historia(txt):
    """Uma letra por dia: b boa, q boa de 4, v vermelha, a amarela, t verde de 3, r vermelha longe da meta, . sem registro."""
    return [noite(x, **LETRA[c]) for x, c in zip(dias("2026-10-01", len(txt)), txt) if c != "."]


H_ = {"": 0, "b": 1, "bbb": 3, "bbbv": 2, "bbbvv": 1, "bbbvvv": 0, "bbbvvvvvvb": 1, "v": 0, "bbaab": 3, "bb..b": 3, "bbtt": 2, "bqbr": 2, "bvbvbv": 0, "b" * 28: 28, "b" * 40: 28, "b" * 40 + "vvv": 25, "b" * 40 + "v" * 28: 0, "b" * 10 + "v" * 10: 0}
js = "import { plantas } from '%s/servidor/static/js/jardim.js'; import fs from 'fs'; console.log(JSON.stringify(JSON.parse(fs.readFileSync(0, 'utf8')).map((n) => plantas(n))));" % RAIZ
o = subprocess.run(["node", "--input-type=module", "-e", js], input=json.dumps([historia(t) for t in H_] + [historia("bbbvb")[::-1]]), capture_output=True, text=True)
pl = json.loads(o.stdout) if not o.returncode else print(o.stderr) or []
for (t, k), r_ in zip(H_.items(), pl):
    ver("plantas em '%s'" % t, len(r_) == k and [x["i"] for x in r_] == list(range(k)), len(r_))
ver("some a mais nova, e a proxima nasce no lugar dela; a ordem da lista nao importa", [x["dia"][-2:] for x in pl[-1]] == ["01", "02", "05"] and [x["idade"] for x in pl[-1]] == [3, 2, 0], pl[-1])
ver("as tres listas de exemplo tem as cores que dizem ter", [R.cor(x) for x in historia("bqvatr")] == ["verde", "verde", "vermelho", "amarelo", "verde", "vermelho"], [R.cor(x) for x in historia("bqvatr")])
print("%d OK / %d FALHA" % (OK, FALHA))
sys.exit(1 if FALHA else 0)
