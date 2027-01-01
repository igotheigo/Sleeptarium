"""Regras do sono, e a mesma conta no aparelho (sono.js) e no servidor (sono.py). Uso: python testes/test_regras.py  (precisa de node)"""
import json
import random
import re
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


def noite(dia="2027-01-02", bed=0, goal=5, desvio=0, face=4, speed="rapido", screen=False, cycle=90, lat=15, hora=1380, wake=None, pausas=(), habits=None):
    b = (date.fromisoformat(dia) - date(1970, 1, 1)).days * 1440 - 1440 + hora + bed
    return dict(bed=b, lat=lat, cycle=cycle, goal=goal, wake=b + lat + goal * cycle + desvio if wake is None else b + wake, face=face, speed=speed, screen=screen, habits=habits, late=False, day=dia, bed_local=(hora + bed) % 1440, pausas=[b + p for p in pausas])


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
# os outros habitos
hab = lambda h, com, sem, n=D, **x: ids(R.padroes([noite(d, screen=None, habits=[h] if i % 2 else [], face=(com if i % 2 else sem) + (i % 4 > 1), **x) for i, d in enumerate(n)]))  # noqa: E731
ver("cada habito que atrapalha aparece com as medias", all(hab(h, 2, 4)[h]["tipo"] == ("atencao" if h == "estresse" else "evitar") and "2,5" in hab(h, 2, 4)[h]["texto"] and "4,5" in hab(h, 2, 4)[h]["texto"] for h in R.HABITOS), hab("cafe", 2, 4))
ver("so o treino pode virar 'continue assim'", [h for h in R.HABITOS if h in hab(h, 4, 2)] == ["treino"] and hab("treino", 4, 2)["treino"]["tipo"] == "manter")
ver("alcool e estresse nunca aparecem como sem efeito", [h for h in R.HABITOS if h not in hab(h, 3, 3)] == ["alcool", "estresse"])
ver("quem nao informou fica fora da conta", not {"cafe", "tela"} & set(ids(R.padroes([noite(d, screen=None, habits=["cafe", "tela"] if i % 2 else None, face=2 if i % 2 else 5) for i, d in enumerate(D)]))))
ver("noite de antes da 1.8 so fala da tela", R.teve(noite(screen=True), "tela") is True and R.teve(noite(screen=False), "tela") is False and R.teve(noite(screen=True), "cafe") is None and R.teve(noite(screen=None, habits=[]), "cafe") is False)
ver("cinco noites com o habito nao bastam", "cafe" not in ids(R.padroes([noite(d, habits=["cafe"] if i < 5 else [], face=1 if i < 5 else 5) for i, d in enumerate(D)])))
p = ids(R.padroes([noite(d, screen=None, habits=["cafe"] if i % 2 else [], speed="demorei" if i % 2 else "rapido") for i, d in enumerate(D)]))
ver("habito que atrasa o sono", p["cafe-sono"]["texto"] == "Você demorou a dormir em 14 de 14 noites assim, e em 0 de 14 das outras." and p["cafe-sono"]["titulo"] == "Com café ou energético, o sono demora", p.get("cafe-sono"))
sorte_, toa = random.Random(5), 0
for _ in range(400):
    l = [noite(d, habits=[h for h in R.HABITOS if sorte_.random() < 0.35], face=max(1, min(5, round(sorte_.gauss(3.6, 0.9)))), speed=sorte_.choice(["rapido", "rapido", "demorei"])) for d in dias("2026-09-01", 40)]
    toa += any(x["tipo"] != "neutro" and x["id"].split("-")[0] in R.HABITOS for x in R.padroes(l))
ver("habitos sem efeito nenhum: acusa a toa menos de 1 pessoa em 10", toa / 400 < 0.1, toa / 400)
ver("os ids dos habitos sao os mesmos no app e no servidor", re.findall(r"\['(\w+)', '[^']+', '[^']+'\]", (RAIZ / "servidor/static/js/habitos.js").read_text()) == list(R.HABITOS))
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
    w = r.randint(1, 900)
    casos.append(noite(r.choice(D), bed=r.randint(-200, 200), goal=g, cycle=r.choice([80, 85, 90, 95, 100, 110]), lat=r.choice([10, 15, 20, 30, 35]), wake=w, speed=r.choice(["rapido", "demorei", None]), pausas=sorted(r.sample(range(1, w + 1), min(w, r.choice([0, 0, 1, 2, 4]))))))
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


H_ = {"": 0, "b": 1, "bbb": 3, "bbbv": 2, "bbbvv": 1, "bbbvvv": 0, "bbbvvvvvvb": 1, "v": 0, "bbaab": 3, "bb..b": 3, "bbtt": 2, "bqbr": 2, "bvbvbv": 0, "b" * 27: 27, "b" * 28: 0, "b" * 40: 12, "b" * 40 + "vvv": 9, "b" * 40 + "v" * 28: 0, "b" * 27 + "v" + "b": 27, "b" * 10 + "v" * 10: 0}
js = "import { plantas } from '%s/servidor/static/js/jardim.js'; import fs from 'fs'; console.log(JSON.stringify(JSON.parse(fs.readFileSync(0, 'utf8')).map((n) => plantas(n))));" % RAIZ
o = subprocess.run(["node", "--input-type=module", "-e", js], input=json.dumps([historia(t) for t in H_] + [historia("bbbvb")[::-1]]), capture_output=True, text=True)
pl = json.loads(o.stdout) if not o.returncode else print(o.stderr) or []
for (t, k), r_ in zip(H_.items(), pl):
    ver("plantas em '%s'" % t, len(r_) == k and [x["i"] for x in r_] == list(range(k)), len(r_))
ver("some a mais nova, e a proxima nasce no lugar dela; a ordem da lista nao importa", [x["dia"][-2:] for x in pl[-1]] == ["01", "02", "05"] and [x["idade"] for x in pl[-1]] == [3, 2, 0], pl[-1])
ver("as tres listas de exemplo tem as cores que dizem ter", [R.cor(x) for x in historia("bqvatr")] == ["verde", "verde", "vermelho", "amarelo", "verde", "vermelho"], [R.cor(x) for x in historia("bqvatr")])
# ---- jarros e raridades
js = "import { jardins, raridades } from '%s/servidor/static/js/jardim.js'; import fs from 'fs'; console.log(JSON.stringify(JSON.parse(fs.readFileSync(0, 'utf8')).map((n) => [jardins(n), raridades(n).map((x) => x.dia)])));" % RAIZ
HS = ["b" * 27, "b" * 28, "b" * 28 + "v" * 5, "b" * 57, "b" * 6 + "." + "b" * 6, "b" * 7 + "v", "bbbabbb", "b" * 7 + "v" + "b" * 14, "b" * 30 + "v" * 9, ""]
e_ = dict(zip(HS, json.loads(subprocess.run(["node", "--input-type=module", "-e", js], input=json.dumps([historia(t) for t in HS]), capture_output=True, text=True).stdout)))
ver("27 ainda nao completa, 28 completa e comeca outro", [len(e_[t][0]["cheios"]) for t in HS[:4]] == [0, 1, 1, 2] and len(e_["b" * 57][0]["mudas"]) == 1)
ver("vermelha nao tira nada dos jarros guardados", len(e_[HS[2]][0]["cheios"][0]["mudas"]) == 28 and e_[HS[2]][0]["mudas"] == [])
ver("jarro guardado: do dia 1 ao 28, tudo crescido", (lambda j: j["dia"] == "2026-10-28" and j["mudas"][0]["dia"] == "2026-10-01" and all(x["idade"] == 7 for x in j["mudas"]))(e_["b" * 28][0]["cheios"][0]))
ver("raridades so com noites seguidas", [e_[t][1] for t in (HS[4], HS[6], "")] == [[None] * 3] * 3, [e_[t][1] for t in HS])
ver("ficam depois de quebrar, com o dia da primeira vez", e_[HS[5]][1] == ["2026-10-07", None, None] and e_[HS[7]][1] == ["2026-10-07", "2026-10-22", None] and e_[HS[8]][1] == ["2026-10-07", "2026-10-14", "2026-10-30"], e_[HS[7]][1])

# ---- plantas: regra do sorteio (arranjo.js)
js = r"""
import { nascer, paisagem, chao, teto, LONGE } from 'RAIZ/servidor/static/js/arranjo.js'; import { ESPECIES, desenhar } from 'RAIZ/servidor/static/js/plantas.js'; import { deQuem, jardins, terrario } from 'RAIZ/servidor/static/js/jardim.js'; import { FRENTE, SOLO, VERDE } from 'RAIZ/servidor/static/js/solo.js'; import fs from 'fs';
const o = { grupos: {}, ids: new Set(ESPECIES.map((e) => e.id)).size, inventadas: ESPECIES.filter((e) => e.inventada).length, frases: ESPECIES.every((e) => e.nome && e.sobre.endsWith('.')), sujo: 0, iguais: 0, tres: 0, seguidas: 0, lado: 0, perto: 999, paisagem: 0, vidro: 0, corte: 0, peso: 0, colados: 0, n: 0 };
for (const e of ESPECIES) { o.grupos[e.grupo] = (o.grupos[e.grupo] || 0) + 1; if (/NaN|undefined|Infinity/.test(desenhar(e.id, () => 0.5, 100, ['#111111', '#222222', '#333333'], (c) => c))) o.sujo++; }
const t0 = performance.now(), conta = {}, desenhos = new Set(), baixa = (l) => l.g === 'baixa' || l.g === 'rasteira';
let acaso = 1; const moeda = () => { acaso = (acaso * 16807) % 2147483647; return acaso / 2147483647; };
for (let d = 1; d <= 400; d++) { let k = 0, n = 0, u = '', pe = [];
  while (k < 4) {                                                     // com noites vermelhas no meio, para quem morre e renasce
    if (pe.length && d % 2 && moeda() < 0.15) { pe = pe.slice(0, -1); continue; }
    const l = nascer(d, k, n++, pe, u); if (l.id === u) o.seguidas++; u = l.id; pe = [...pe, l]; conta[l.id] = (conta[l.id] || 0) + 1;
    for (const grupo of [pe.filter(baixa), pe.filter((x) => !baixa(x))]) { const L = grupo.sort((a, b) => a.x - b.x); for (let i = 1; i < L.length; i++) if (L[i].id === L[i - 1].id) o.lado++; }
    if (pe.length < 28) continue;
    const q = {}; let e = 0, t = 0; for (const x of pe) { q[x.id] = (q[x.id] || 0) + 1; t += x.h * x.meia; if (x.x < 195) e += x.h * x.meia; if (chao(x.x) + 3 + x.dy - x.h < teto(x.x)) o.vidro++; o.corte = Math.max(o.corte, Math.max(0, 54 - x.x + x.meia, x.x + x.meia - 336) / (2 * x.meia)); }
    o.iguais = Math.max(o.iguais, ...Object.values(q)); if (Object.values(q).includes(3)) o.tres++; o.peso = Math.max(o.peso, e / t, 1 - e / t);
    for (let i = 0; i < 28; i++) for (let m = 0; m < i; m++) { const D = Math.abs(pe[i].x - pe[m].x); if (pe[i].id === pe[m].id) o.perto = Math.min(o.perto, D); if (pe[i].g === pe[m].g && D < 4) o.colados++; }
    desenhos.add(pe.map((x) => x.id + Math.round(x.x)).join()); o.n++; if (k && paisagem(d, k).p === paisagem(d, k - 1).p) o.paisagem++; k++; pe = []; } }
o.ms = (performance.now() - t0) / o.n; o.diferentes = desenhos.size; o.colados /= o.n; const v = Object.values(conta), media = v.reduce((a, b) => a + b) / 40; o.chance = [v.length, Math.min(...v) / media, Math.max(...v) / media]; o.longe = LONGE;
const [um, dois, perde, volta, ano] = JSON.parse(fs.readFileSync(0, 'utf8')), lim = (s) => s.replace(/id="t\d+|#t\d+/g, ''), lugares = (s) => [...s.matchAll(/data-dia="([^"]+)" transform="([^"]+)"/g)].map((x) => x[1] + x[2]).sort();
deQuem(7); const q = { atual: 3, total: 1 }, A = terrario(um, q), B = terrario(dois, q); o.igual = lim(A) === lim(terrario([...um].reverse(), q)); o.parado = lugares(A).every((x) => lugares(B).includes(x)) && lugares(B).length === lugares(A).length + 1;
deQuem(8); o.outraPessoa = lim(terrario(um, q)) !== lim(A); deQuem(7); const J = jardins(perde); o.fica = [J.mudas.length, [...J.vistas.values()].flat().length, J.nasceu.size];
o.renasce = 0; for (let d = 1; d <= 300; d++) { deQuem(d); const a = [...jardins(volta).nasceu.values()]; if (a[3] === a[2] || a[3] === a[1]) o.renasce++; }      // bbb, vermelha, boa: nem a que morreu, nem a que ficou do lado
const t1 = performance.now(); deQuem(99); jardins(ano); o.ano = performance.now() - t1;
const base = SOLO + VERDE + FRENTE; o.solo = [/NaN|undefined|Infinity/.test(base), base.length, base.split('<path').length - 1]; o.chao = [60, 104, 195, 288, 330].map((x) => Math.round(chao(x) * 10) / 10);
console.log(JSON.stringify(o));
""".replace("RAIZ", str(RAIZ))
r_ = subprocess.run(["node", "--input-type=module", "-e", js], input=json.dumps([historia(t) for t in ("b" * 20, "b" * 21, "bbbvv", "bbbvb", "b" * 365)]), capture_output=True, text=True)
j_ = json.loads(r_.stdout) if not r_.returncode else print(r_.stderr) or {}
ver("40 especies com nome e frase, 7 inventadas, desenho sem numero quebrado", j_["ids"] == 40 and j_["inventadas"] == 7 and j_["frases"] and j_["sujo"] == 0 and j_["grupos"] == dict(alta=7, media=11, flor=9, baixa=9, rasteira=4), j_)
ver("repetem, mas no maximo 3 iguais por jarro", j_["iguais"] == 3 and j_["tres"] > 0, j_)
ver("nunca a mesma duas vezes seguidas, nem com noite vermelha no meio", j_["seguidas"] == 0 and j_["renasce"] == 0, j_)
ver("nunca duas iguais lado a lado: ha outra do mesmo porte entre elas, e distancia", j_["lado"] == 0 and j_["perto"] >= j_["longe"] == 45, j_)
ver("qualquer planta: as 40 com a mesma chance", j_["chance"][0] == 40 and j_["chance"][1] > 0.9 and j_["chance"][2] < 1.1, j_["chance"])
ver("paisagem nunca repete em seguida, e os jarros sao diferentes entre si", j_["paisagem"] == 0 and j_["diferentes"] == j_["n"] == 1600, j_)
ver("nada passa do vidro em cima, e no maximo um quinto de uma planta some do lado", j_["vidro"] == 0 and j_["corte"] < 0.2, j_)
ver("equilibrio: nenhum lado com mais de 72% do verde", j_["peso"] < 0.72, j_["peso"])
ver("raro ter duas do mesmo grupo no mesmo ponto", j_["colados"] < 1.5, j_["colados"])
ver("rapido: um jarro, e um ano inteiro de noites", j_["ms"] < 20 and j_["ano"] < 150, (j_["ms"], j_["ano"]))
ver("mesmo historico, mesmo jarro; planta nova nao mexe nas outras; outra pessoa, outro jarro", j_["igual"] and j_["parado"] and j_["outraPessoa"], j_)
ver("base do jarro: sem numero quebrado e leve", not j_["solo"][0] and j_["solo"][1] < 70000 and j_["solo"][2] < 90, j_["solo"])
ver("linha do chao: se mudar, todas as plantas saem do lugar", j_["chao"] == [267.5, 259.2, 252.3, 263.9, 271.9], j_["chao"])
ver("compendio guarda quem ja foi embora", j_["fica"] == [1, 3, 3], j_["fica"])

# ---- acordar no meio da noite: deitou 23:00 (0), dorme 23:15, meta 5 (ideal 6:45 = 465)
q = lambda ps, w=465, **k: noite(wake=w, pausas=ps, **k)  # noqa: E731
b0 = q([])["bed"]
ideal = lambda ps, g=5, c=None: R.fim(q(ps, goal=g), c or g) - b0  # noqa: E731
ver("sem pausa nada muda", ideal([]) == 465 and [ideal([], c=c) for c in (1, 2, 3, 4)] == [105, 195, 285, 375])
ver("3:20, com 2,7 ciclos: contam 3, faltam 2, novo ideal 6:35", ideal([260]) == 260 + 15 + 180, ideal([260]))
ver("os ciclos ja feitos guardam a hora em que terminaram", [ideal([260], c=c) for c in (1, 2, 3, 4)] == [105, 195, 285, 365])
ver("ainda acordado e tocou de novo: so empurra", ideal([260, 290]) == 290 + 15 + 180)
ver("logo depois de deitar: recomeca inteiro", ideal([20]) == 35 + 450 and ideal([5]) == 20 + 450)
ver("perto do fim ainda falta um", ideal([430]) == 430 + 15 + 90 and ideal([900]) == 900 + 105)
ver("o novo ideal fica a menos de 45 min do sono pedido (60 no ultimo ciclo)", all(abs((p - 15) + (ideal([p]) - p - 15) - 450) <= (45 if p <= 420 else 60) for p in range(15, 434)))
ver("amarelo no ciclo vizinho, antes (4o: 5:05) e depois (6o: 8:05)", all((R.cor(q([260], w)) == "amarelo") == (335 <= w <= 395 or 515 <= w <= 575) for w in range(261, 800)))
ver("cor recontada: verde 6:05-7:05", all((R.cor(q([260], w)) == "verde") == (425 <= w <= 485) for w in range(261, 800)))
ver("ciclos dormidos", R.dormidos(q([260], 455)) == (5, False) and R.dormidos(q([260], 410))[1] is True and R.dormidos(q([260], 262))[0] == 3)
ver("sono sem o tempo acordado: 245 + 180", R.sono_min(q([260], 455)) == 245 + 180 and R.sono_min(q([260, 290], 485)) == 245 + 15 + 180)
ver("interrompidas nao ajustam o ciclo", R.sugerir_ciclo([dict(x, pausas=[x["bed"] + 100]) for x in gente(80, 105, 1.5)], 90) is None)
p = ids(R.padroes([noite(x, pausas=[200] if i % 2 else [], face=2 + (i % 4 == 1) if i % 2 else 4) for i, x in enumerate(D)]))
ver("padrao de noites interrompidas", p["partida"]["tipo"] == "atencao" and "2,5" in p["partida"]["texto"], p.get("partida"))
js = "import { deitarPara } from '%s/servidor/static/js/sono.js'; console.log(JSON.stringify(deitarPara(1000, 15, 90).map((x) => x.bed)));" % RAIZ
ver("que horas deitar e o contrario de acorde as", json.loads(subprocess.run(["node", "--input-type=module", "-e", js], capture_output=True, text=True).stdout) == [1000 - 15 - 90 * k for k in range(1, 6)])

# ---- resumo do mes
jan = [noite(x, goal=5, desvio=0, face=3, screen=i % 2 == 0) for i, x in enumerate(dias("2027-01-01", 20))]
jan[4] = noite("2027-01-05", desvio=-45, face=1)
jan[9] = noite("2027-01-10", desvio=-90, face=5)
jan[14] = noite("2027-01-15", face=5)
dez = [noite(x, goal=4) for x in dias("2026-12-20", 12)]
q_ = R.resumo(dez + jan + [noite("2027-01-03", goal=1, hora=840, face=5)], [dict(day="2027-01-02"), dict(day="2026-12-02")], "2027-01")
ver("resumo: conta so o mes e uma noite por dia", q_["noites"] == 20 and q_["cores"] == {"verde": 18, "amarelo": 1, "vermelho": 1} and q_["boas"] == 18 and q_["cochilos"] == 1, q_)
ver("resumo: media, mes anterior, sequencia e hora", q_["sono"] == round((18 * 450 + 405 + 360) / 20) and q_["antes"] == 360 and q_["seguidas"] == 10 and q_["deitar"] == 1380, q_)
ver("melhor noite: a carinha manda, depois a cor", q_["melhor"] == "2027-01-15", q_["melhor"])
ver("mes anterior com poucas noites nao compara; mes vazio nao existe", R.resumo(jan + dez[:6], [], "2027-01")["antes"] is None and R.resumo(jan, [], "2026-11") is None)
ruim = R.resumo([noite(x, screen=i % 2 == 0, face=2 if i % 2 == 0 else 4) for i, x in enumerate(dias("2027-01-01", 20))], [], "2027-01")["atrapalhou"]
ver("o que atrapalhou sai do proprio mes", ruim["titulo"] == "Tela na última hora" and q_["atrapalhou"] is None, (ruim, q_["atrapalhou"]))

# ---- quando lembrar
import avisos as V  # noqa: E402
from datetime import datetime  # noqa: E402
L = lambda t: datetime.fromisoformat("2027-01-10 " + t)  # noqa: E731
pr = {"bed_reminder": True, "bed_time": "22:30", "wake_reminder": True}
ver("hora de deitar: na janela de 20 min, uma chave por dia", [V.devidos(pr, 0, L(t), None, set()) for t in ("22:29", "22:30", "22:49", "22:50")] == [[], [("deitar", "deitar:2027-01-10")], [("deitar", "deitar:2027-01-10")], []])
ver("perto da meia-noite a chave continua a do dia", V.devidos({"bed_reminder": True, "bed_time": "23:55"}, 0, L("00:10"), None, set()) == [("deitar", "deitar:2027-01-09")])
ab = dict(noite(), id="x", kind="noite")
f_ = R.fim(ab, 5)
ver("quem ja deitou nao recebe o de deitar", V.devidos(pr, f_ - 400, L("22:31"), ab, set()) == [])
ver("esqueci de marcar: 1 h depois da meta, por ate 6 h", [bool(V.devidos(pr, f_ + k, L("08:00"), ab, set())) for k in (0, 59, 60, 419, 420)] == [False, False, True, True, False])
ver("recontou, o aviso espera o horario novo", V.devidos(pr, f_ + 60, L("08:00"), dict(ab, pausas=[ab["bed"] + 430]), set()) == [])
ver("cochilo aberto nao incomoda", V.devidos(pr, f_ + 90, L("15:00"), dict(ab, kind="cochilo", goal=1), set()) == [])
ver("meio-dia sem noite: uma vez; com noite, ou sem nunca ter usado, nada", V.devidos(pr, 0, L("12:05"), None, {"2027-01-09"}) == [("falta", "falta:2027-01-10")] and not V.devidos(pr, 0, L("12:05"), None, {"2027-01-10"}) and not V.devidos(pr, 0, L("12:05"), None, set()) and not V.devidos(pr, 0, L("12:20"), None, {"2027-01-09"}))
ver("desligado, nada", not V.devidos({"bed_time": "22:30"}, 0, L("22:31"), None, {"2027-01-09"}))
ver("so enderecos de aviso de navegador", all(V.endereco_ok(u) for u in ("https://fcm.googleapis.com/fcm/send/abc", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://web.push.apple.com/x")) and not any(V.endereco_ok(u) for u in ("http://fcm.googleapis.com/x", "https://100.80.17.50/x", "https://fcm.googleapis.com.mau.com/x", "https://fcm.googleapis.com@10.0.0.1/", "https://fcm.googleapis.com:8443/x", "https://maufcm.googleapis.com/", "", None, 3)))
ver("nenhum aviso leva horario ou dado de sono", not any(c.isdigit() for t in V.TEXTO.values() for c in t["title"] + t["body"]))
print("%d OK / %d FALHA" % (OK, FALHA))
sys.exit(1 if FALHA else 0)
