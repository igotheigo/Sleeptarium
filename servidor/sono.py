"""Regras do sono: ciclos, cor do dia, sequencia, tempo para pegar no sono, ajuste do ciclo e padroes.

Aqui nao ha banco nem rede: so contas, para dar para testar. Todos os horarios sao MINUTOS desde 1970 (inteiros).
Uma noite e um dicionario: bed, wake, goal, cycle, lat, face, speed ('rapido'|'demorei'|None), screen (bool|None),
habits (lista do que a pessoa marcou no dia; [] = nada disso; None = nao informou),
late (preenchida depois), day ('AAAA-MM-DD' em que a pessoa acordou), bed_local (minuto do dia em que deitou, 0 a 1439) e
pausas (horas em que acordou no meio da noite e voltou a dormir).
A mesma conta da cor existe em static/js/sono.js (o app precisa dela sem internet); testes/test_regras.py compara as duas.
"""
import math
from datetime import date, timedelta

MARGEM = 30                       # minutos para mais ou para menos, a mesma em todos os fins de ciclo
CICLO = 90                        # duracao de partida; cada pessoa pode aceitar outra
CICLO_MIN, CICLO_MAX = 80, 110    # fora disso as margens de ciclos vizinhos se encostam
LAT = 15                          # minutos para pegar no sono enquanto nao se sabe nada da pessoa
LAT_DE = {"rapido": 15, "demorei": 35}   # valor usado para "ate 20 min" e "de 21 a 50 min"
META_BOA = 4                      # a sequencia so conta metas de 4 ou 5 ciclos
DIAS_ESQUECIDA = 7                # ate quantos dias atras da para preencher uma noite sem registro
# o que pode mexer com o sono, na ordem da tela (os mesmos de static/js/habitos.js): id -> (titulo do achado, "com ...", "sem ...", rende achado de "nao mudou"?)
HABITOS = {"tela": ("Tela na última hora", "Com tela", "sem tela", "Tela não mudou seu despertar"),
           "cafe": ("Café ou energético à tarde ou à noite", "Com café ou energético", "sem", "Café não mudou seu despertar"),
           "comida": ("Comida pesada à noite", "Com comida pesada", "sem", "Comida pesada não mudou seu despertar"),
           "alcool": ("Álcool", "Com álcool", "sem", None),               # nunca diz que nao atrapalha
           "treino": ("Treino à noite", "Com treino à noite", "sem", "Treino não mudou seu despertar"),
           "estresse": ("Dias estressantes", "Depois de um dia estressante", "nos outros dias", None)}
RIGOR, MIN_HABITO = 2.7, 6       # com seis habitos olhados de uma vez, a folga exigida e maior que nas outras comparacoes (1,7 e 5)


def trechos(n):
    """[(quando o sono comecou, ciclos ja feitos ate ali)]: um trecho, mais um para cada vez que acordou no meio e voltou a dormir.
    O trecho interrompido vale pelos ciclos inteiros mais proximos, mas sempre sobra pelo menos um para a meta."""
    r = [(n["bed"] + n["lat"], 0)]
    for p in n.get("pausas") or ():
        ini, feitos = r[-1]
        mais = max(0, math.floor((p - ini) / n["cycle"] + 0.5))
        r.append((p + n["lat"], max(feitos, min(n["goal"] - 1, feitos + mais))))
    return r


def fim(n, ciclos):
    """Hora em que termina o ciclo numero `ciclos`, pelo ultimo horario mostrado a pessoa."""
    ini, feitos = next(t for t in reversed(trechos(n)) if t[1] < ciclos)
    return ini + (ciclos - feitos) * n["cycle"]


def cor(n):
    """verde: acordou no fim do ciclo escolhido. amarelo: no fim do ciclo vizinho (um a menos ou um a mais).
    vermelho: no meio de um ciclo, ou a dois ciclos ou mais da meta. Uma margem so para tudo."""
    if abs(n["wake"] - fim(n, n["goal"])) <= MARGEM:
        return "verde"
    for v in (n["goal"] - 1, n["goal"] + 1):
        if v >= 1 and abs(n["wake"] - fim(n, v)) <= MARGEM:
            return "amarelo"
    return "vermelho"


def dormidos(n):
    """(ciclos completos mais proximos, acordou fora do fim de ciclo?)"""
    ini, feitos = trechos(n)[-1]
    c = feitos + max(0, math.floor((n["wake"] - ini) / n["cycle"] + 0.5))
    return c, c < 1 or abs(n["wake"] - fim(n, c)) > MARGEM


def boa(n):
    return cor(n) == "verde" and n["goal"] >= META_BOA


def latencia(n):
    """Quanto a pessoa levou para dormir: o que ela disse de manha ou, se pulou, a previsao."""
    return LAT_DE.get(n["speed"], n["lat"])


def sono_min(n):
    """Minutos de sono. Cada volta a dormir desconta o tempo previsto para pegar no sono."""
    ps = list(n.get("pausas") or ())
    total = max(0, (ps + [n["wake"]])[0] - n["bed"] - latencia(n))
    return total + sum(max(0, b - a - n["lat"]) for a, b in zip(ps, ps[1:] + [n["wake"]]))


def principais(noites):
    """Uma noite por dia: se houver mais de um sono no mesmo dia, vale o mais longo."""
    r = {}
    for n in noites:
        a = r.get(n["day"])
        if a is None or n["wake"] - n["bed"] > a["wake"] - a["bed"]:
            r[n["day"]] = n
    return r


def sequencia(noites, hoje):
    """Noites boas seguidas, recorde, total e o dia sem registro que esta segurando a sequencia (se houver)."""
    dias = principais(noites)
    boas = {d for d, n in dias.items() if boa(n)}
    dia, um = date.fromisoformat(hoje), timedelta(days=1)
    if hoje not in dias:
        dia -= um                                   # a noite de hoje ainda pode estar por vir
    atual = 0
    while dia.isoformat() in boas:
        atual, dia = atual + 1, dia - um
    buraco = dia.isoformat()
    falta = None
    if buraco not in dias and dias and buraco > min(dias) and (date.fromisoformat(hoje) - dia).days <= DIAS_ESQUECIDA:
        falta = buraco
    recorde = corrida = 0
    antes = None
    for d in sorted(boas):
        q = date.fromisoformat(d)
        corrida = corrida + 1 if antes and q - antes == um else 1
        recorde, antes = max(recorde, corrida), q
    return {"atual": atual, "recorde": recorde, "total": len(boas), "falta": falta}


def prever_latencia(noites):
    """Media das ultimas 14 respostas, puxada para 15 min enquanto sao poucas. Arredonda de 5 em 5."""
    r = [LAT_DE[n["speed"]] for n in noites if n["speed"] in LAT_DE][-14:]
    return int(5 * math.floor((2 * LAT + sum(r)) / (2 + len(r)) / 5 + 0.5))


# ---------------- ajuste do ciclo
def _encaixe(noites, c):
    """Forca da relacao entre acordar no fim de um ciclo de `c` minutos e acordar bem, descontado o tamanho do sono (t de Student)."""
    d = [float(sono_min(n)) for n in noites]
    x = [math.cos(2 * math.pi * s / c) for s in d]
    y = [float(n["face"]) for n in noites]
    k = len(y)
    md, mx, my = sum(d) / k, sum(x) / k, sum(y) / k
    d, x, y = [v - md for v in d], [v - mx for v in x], [v - my for v in y]
    dd, xx, dx = sum(v * v for v in d), sum(v * v for v in x), sum(a * b for a, b in zip(d, x))
    dy, xy = sum(a * b for a, b in zip(d, y)), sum(a * b for a, b in zip(x, y))
    det = dd * xx - dx * dx
    if det <= 1e-6 * max(1.0, dd) * max(1e-3, xx) or k < 5:
        return 0.0
    bd, bx = (dy * xx - xy * dx) / det, (dd * xy - dx * dy) / det
    resto = sum((c_ - bd * a - bx * b) ** 2 for a, b, c_ in zip(d, x, y)) / (k - 3)
    return bx / math.sqrt(max(1e-9, resto) * dd / det)


def sugerir_ciclo(noites, atual):
    """Outro tamanho de ciclo que explica melhor como a pessoa acorda, ou None. Exigente de proposito (30 noites, folga clara)."""
    b = [n for n in noites if n["face"] and not n.get("pausas") and sono_min(n) >= 60][-90:]    # interrompida nao mostra o tamanho do ciclo
    if len(b) < 30:
        return None
    notas = {c: _encaixe(b, c) for c in range(CICLO_MIN, CICLO_MAX + 1, 5)}
    melhor = max(notas, key=notas.get)
    agora = notas.get(atual, _encaixe(b, atual))
    if melhor == atual or notas[melhor] < 2.7 or notas[melhor] - agora < 1.2:
        return None
    return melhor


# ---------------- padroes
def teve(n, h):
    """O habito `h` aconteceu antes desta noite? None = nao informado. Noites anteriores a 1.8 so sabem da tela."""
    if n.get("habits") is not None:
        return h in n["habits"]
    return n["screen"] if h == "tela" else None


def _media(v):
    return sum(v) / len(v)


def _difere(a, b, minimo=5, passo=0.5, rigor=1.7):
    """Diferenca de medias (a - b) se ela for grande o bastante para nao ser so acaso; senao None."""
    if len(a) < minimo or len(b) < minimo:
        return None
    ma, mb = _media(a), _media(b)
    va, vb = sum((x - ma) ** 2 for x in a) / (len(a) - 1), sum((x - mb) ** 2 for x in b) / (len(b) - 1)
    erro = math.sqrt(va / len(a) + vb / len(b)) or 1e-9
    return ma - mb if abs(ma - mb) >= passo and abs(ma - mb) / erro >= rigor else None


def _n(x):
    return ("%.1f" % x).replace(".", ",")


def _h(m):
    m = int(round(m)) % 1440
    return "%d:%02d" % (m // 60, m % 60)


def _dur(m):
    m = int(round(m))
    return "%d min" % m if m < 60 else "%d h %02d" % (m // 60, m % 60) if m % 60 else "%d h" % (m // 60)


def _plural(k, um, varios):
    return "%d %s" % (k, um if k == 1 else varios)


def padroes(todas, cochilos=()):
    """O que se repete no sono da pessoa. Cada achado: tipo (evitar, manter, atencao, neutro), titulo, texto e quantas noites usa."""
    noites = sorted(principais(todas).values(), key=lambda n: n["bed"])
    r = []

    def por(id_, tipo, titulo, texto, k):
        r.append({"id": id_, "tipo": tipo, "titulo": titulo, "texto": texto, "noites": k})
    ult = noites[-14:]
    # o que a pessoa marcou no dia
    for h, (titulo, com_, sem_h, igual) in HABITOS.items():
        com, sem = [n for n in noites if teve(n, h) is True], [n for n in noites if teve(n, h) is False]
        fc, fs = [n["face"] for n in com], [n["face"] for n in sem]
        d = _difere(fs, fc, minimo=MIN_HABITO, rigor=RIGOR)
        if d is not None and d > 0:
            por(h, "atencao" if h == "estresse" else "evitar", titulo, "%s você acorda com nota %s em média; %s, %s." % (com_, _n(_media(fc)), sem_h, _n(_media(fs))), len(com) + len(sem))
        elif d is not None and h == "treino":                       # o unico que pode fazer bem; dos outros, o app nunca diz "continue"
            por(h, "manter", titulo, "Você acorda melhor assim: nota %s, contra %s sem treino." % (_n(_media(fc)), _n(_media(fs))), len(com) + len(sem))
        elif d is None and igual and len(com) >= 10 and len(sem) >= 10 and abs(_media(fc) - _media(fs)) < 0.5:
            por(h, "neutro", igual, "Nota %s com e %s sem: perto demais para dizer que atrapalha." % (_n(_media(fc)), _n(_media(fs))), len(com) + len(sem))
        dc, ds = [n["speed"] == "demorei" for n in com if n["speed"]], [n["speed"] == "demorei" for n in sem if n["speed"]]
        if len(dc) >= 6 and len(ds) >= 6 and _media(dc) - _media(ds) >= 0.3:
            m = _media(dc + ds)
            if _media(dc) - _media(ds) >= RIGOR * math.sqrt(m * (1 - m) * (1 / len(dc) + 1 / len(ds))):
                por(h + "-sono", "atencao" if h == "estresse" else "evitar", "%s, o sono demora" % com_, "Você demorou a dormir em %d de %d noites assim, e em %d de %d das outras." % (sum(dc), len(dc), sum(ds), len(ds)), len(dc) + len(ds))
    # fim de ciclo x meio de ciclo
    dentro, fora = [n["face"] for n in noites if not dormidos(n)[1]], [n["face"] for n in noites if dormidos(n)[1]]
    d = _difere(dentro, fora)
    if d is not None and d > 0:
        por("ciclo", "manter", "Acordar no fim do ciclo", "No fim do ciclo sua nota média é %s; no meio dele, %s." % (_n(_media(dentro)), _n(_media(fora))), len(noites))
    # noites interrompidas
    inteira, partida = [n["face"] for n in noites if not n.get("pausas")], [n["face"] for n in noites if n.get("pausas")]
    d = _difere(inteira, partida)
    if d is not None and d > 0:
        por("partida", "atencao", "Noites interrompidas", "Quando acorda no meio da noite, sua nota média é %s; nas outras, %s." % (_n(_media(partida)), _n(_media(inteira))), len(noites))
    # quantidade
    muito, pouco = [n["face"] for n in noites if dormidos(n)[0] >= 4], [n["face"] for n in noites if dormidos(n)[0] < 4]
    d = _difere(muito, pouco)
    if d is not None and d > 0:
        por("quantidade", "evitar", "Noites com menos de 4 ciclos", "Nelas sua nota média é %s. Com 4 ciclos ou mais, sobe para %s." % (_n(_media(pouco)), _n(_media(muito))), len(noites))
    # hora de deitar (conta a partir do meio-dia, para a meia-noite nao partir a lista em duas)
    if len(noites) >= 10:
        hora = sorted((n["bed_local"] - 720) % 1440 for n in noites)
        meio = hora[len(hora) // 2]
        meio = int(15 * round(meio / 15))
        cedo = [n["face"] for n in noites if (n["bed_local"] - 720) % 1440 < meio]
        tarde = [n["face"] for n in noites if (n["bed_local"] - 720) % 1440 >= meio]
        d = _difere(cedo, tarde)
        if d is not None and d > 0:
            por("hora", "evitar", "Deitar depois das %s" % _h(meio + 720), "Antes disso sua nota média é %s; depois, %s." % (_n(_media(cedo)), _n(_media(tarde))), len(noites))
        elif d is not None:
            por("hora", "manter", "Deitar depois das %s" % _h(meio + 720), "Você acorda melhor assim: nota %s, contra %s quando deita antes." % (_n(_media(tarde)), _n(_media(cedo))), len(noites))
    # regularidade
    if len(ult) >= 7:
        h = [(n["bed_local"] - 720) % 1440 for n in ult]
        dp = math.sqrt(sum((x - _media(h)) ** 2 for x in h) / (len(h) - 1))
        if dp >= 60:
            por("regular", "atencao", "Hora de deitar muda muito", "Nas últimas %d noites você deitou entre %s e %s." % (len(ult), _h(min(h) + 720), _h(max(h) + 720)), len(ult))
        elif dp <= 30:
            por("regular", "manter", "Hora de deitar firme", "Nas últimas %d noites você deitou entre %s e %s." % (len(ult), _h(min(h) + 720), _h(max(h) + 720)), len(ult))
        md = _media([sono_min(n) for n in ult])
        if md < 360:
            por("pouco", "atencao", "Pouco sono", "Média de %s nas últimas %d noites. Adultos costumam precisar de 7 horas ou mais." % (_dur(md), len(ult)), len(ult))
    # fim de semana
    fds = [sono_min(n) for n in noites[-56:] if date.fromisoformat(n["day"]).weekday() >= 5]
    sem_ = [sono_min(n) for n in noites[-56:] if date.fromisoformat(n["day"]).weekday() < 5]
    if len(fds) >= 4 and len(sem_) >= 8 and _media(fds) - _media(sem_) >= 75:
        por("semana", "atencao", "Sono acumulado para o fim de semana", "No fim de semana você dorme %s a mais. Dormir um pouco mais nos outros dias evita essa conta." % _dur(_media(fds) - _media(sem_)), len(fds) + len(sem_))
    # cochilo no dia
    dias_c = {c["day"] for c in cochilos}
    if dias_c:
        def vespera(n):
            return (date.fromisoformat(n["day"]) - timedelta(days=1)).isoformat() if n["bed_local"] >= 720 else n["day"]
        c1 = [n["speed"] == "demorei" for n in noites if n["speed"] and vespera(n) in dias_c]
        c0 = [n["speed"] == "demorei" for n in noites if n["speed"] and vespera(n) not in dias_c]
        if len(c1) >= 5 and len(c0) >= 5 and _media(c1) - _media(c0) >= 0.3:
            por("cochilo", "evitar", "Cochilo antes da noite", "Em dias com cochilo você demorou a dormir em %d de %d noites; sem cochilo, em %d de %d." % (sum(c1), len(c1), sum(c0), len(c0)), len(c1) + len(c0))
    # demora para dormir: nunca manda deitar mais cedo
    resp = [n for n in noites if n["speed"]]
    dem = [n["speed"] == "demorei" for n in resp[-14:]]
    if len(dem) >= 8 and sum(dem) * 2 >= len(dem):
        por("demora", "atencao", "Demorando para pegar no sono", "Aconteceu em %d das últimas %d noites. Deite só quando o sono bater e largue a tela antes. Se ele não vier em uns 20 minutos, levante e volte com sono." % (sum(dem), len(dem)), len(dem))
    if noites:
        ultimo = date.fromisoformat(noites[-1]["day"])
        semanas = [0] * 13
        for n in resp:
            k = (ultimo - date.fromisoformat(n["day"])).days // 7
            if k < 13 and n["speed"] == "demorei":
                semanas[k] += 1
        if sum(s >= 3 for s in semanas) >= 11:
            por("medico", "atencao", "Vale conversar com um médico", "Faz uns três meses que você demora a dormir em três ou mais noites por semana. O Sleeptarium não diagnostica nada, mas um médico pode ajudar.", len(resp))
    ordem = {"medico": 0}
    peso = {"evitar": 1, "atencao": 2, "manter": 3, "neutro": 4}
    r.sort(key=lambda a: (ordem.get(a["id"], 1), peso[a["tipo"]]))
    return r


# ---------------- resumo do mes
DO_MES = (*HABITOS, *(h + "-sono" for h in HABITOS), "hora", "quantidade", "cochilo", "partida")      # achados que comparam noites do mes inteiro


def resumo(todas, cochilos, mes):
    """Numeros de um mes (AAAA-MM), pelo dia em que a pessoa acordou. None se nao houver noite."""
    tod = principais(todas)
    l = [tod[d] for d in sorted(tod) if d.startswith(mes)]
    if not l:
        return None
    um = timedelta(days=1)
    antes_ = (date.fromisoformat(mes + "-01") - um).isoformat()[:7]
    ant = [sono_min(n) for d, n in tod.items() if d.startswith(antes_)]
    maior = corrida = 0
    ultimo = None
    for n in l:
        if boa(n):
            d = date.fromisoformat(n["day"])
            corrida = corrida + 1 if ultimo and d - ultimo == um else 1
            maior, ultimo = max(maior, corrida), d
    nota = {"verde": 2, "amarelo": 1, "vermelho": 0}
    melhor = max(l, key=lambda n: (n["face"] or 0, nota[cor(n)], sono_min(n), n["day"]))
    coch = [c for c in cochilos if c["day"].startswith(mes)]
    ruins = [p for p in padroes(l, coch) if p["id"] in DO_MES and p["tipo"] in ("evitar", "atencao")]
    return {"mes": mes, "noites": len(l), "sono": round(_media([sono_min(n) for n in l])), "antes": round(_media(ant)) if len(ant) >= 7 else None,
            "cores": {c: sum(cor(n) == c for n in l) for c in nota}, "boas": sum(boa(n) for n in l), "seguidas": maior,
            "nota": round(_media([n["face"] for n in l]), 1), "deitar": round((_media([(n["bed_local"] - 720) % 1440 for n in l]) + 720) % 1440),
            "melhor": melhor["day"], "atrapalhou": {k: ruins[0][k] for k in ("titulo", "texto")} if ruins else None,
            "sonhos": sum(bool(n.get("dream")) for n in todas if n["day"].startswith(mes)), "cochilos": len(coch)}
