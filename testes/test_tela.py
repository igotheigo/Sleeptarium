"""Uso de verdade no navegador. Uso: python testes/test_tela.py [pasta-das-fotos]   (pip install playwright, com chromium)"""
import logging
import sys
import tempfile
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from apoio import H, Mundo, mi  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

logging.getLogger("werkzeug").setLevel(40)
SAIDA = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(tempfile.mkdtemp())
SAIDA.mkdir(parents=True, exist_ok=True)
OK = FALHA = 0
erros = []


def ver(nome, cond, extra=""):
    global OK, FALHA
    if cond:
        OK += 1
    else:
        FALHA += 1
        print("FALHA:", nome, extra)


PORTA = 8812
U = "http://localhost:%d" % PORTA
m = Mundo("2027-01-14 22:40")
m.servir(PORTA)


def quando(pg, txt):
    """Anda o relogio do servidor e o do celular."""
    m.agora(txt)
    pg.clock.pause_at(datetime.fromisoformat(txt.replace(" ", "T") + ":05-03:00"))
    pg.clock.resume()
    pg.clock.run_for(5200)


def anda(pg, ms=1000):
    pg.clock.run_for(ms)
    pg.wait_for_timeout(60)


def foto(pg, n):
    pg.wait_for_timeout(450)
    pg.screenshot(path=str(SAIDA / (n + ".png")))


with sync_playwright() as pw:
    b = pw.chromium.launch()

    def celular(w=412, h=820, sw="block", t="2027-01-14T22:40:05-03:00", **k):
        cx = b.new_context(viewport={"width": w, "height": h}, locale="pt-BR", timezone_id="America/Fortaleza", has_touch=w < 900, is_mobile=w < 900, service_workers=sw, **k)
        pg = cx.new_page()
        pg.clock.install(time=datetime.fromisoformat(t))
        pg.on("pageerror", lambda e: erros.append(str(e)))
        return pg
    estado = lambda pg: pg.evaluate("fetch('/api/state',{headers:{'X-TZ':'America/Fortaleza'}}).then(r=>r.json()).then(r=>r.sono)")  # noqa: E731

    # ---- primeira vez
    pg = celular()
    pg.goto(U)
    pg.wait_for_selector("#entrar form")
    pg.fill("#username", "igor")
    pg.fill("#password", "segredo1")
    pg.fill("#de-novo", "segredo2")
    pg.click(".porta .bt")
    ver("senhas diferentes", "diferentes" in pg.inner_text(".porta .erro"))
    pg.fill("#de-novo", "segredo1")
    pg.click(".porta .bt")
    pg.wait_for_selector(".deitei")
    anda(pg)
    ver("comeca com semente e meta de 5", pg.locator(".t-semente").count() == 1 and pg.locator(".ciclos [aria-checked=true]").get_attribute("data-v") == "5" and "planta uma muda" in pg.inner_text(".recado"))
    ver("hora de acordar: 22:40 + 15 + 7:30", pg.inner_text(".previsao b") == "6:25" and "Verde das 5:55 às 6:55" in pg.inner_text(".previsao"), pg.inner_text(".previsao"))
    pg.click(".ciclos button >> nth=2")
    ver("3 ciclos: muda a hora e avisa da sequencia", pg.inner_text(".previsao b") == "3:25" and "não conta na sequência" in pg.inner_text(".previsao"))
    quando(pg, "2027-01-14 22:50")
    ver("a previsao anda com o relogio", pg.inner_text(".previsao b") == "3:35")
    pg.click(".ciclos button >> nth=4")
    foto(pg, "01-dormir-vazio")

    # ---- deitar, desistir, deitar
    pg.click(".tela-uso")
    pg.click(".deitei")
    anda(pg)
    ver("tela escura com a hora", pg.is_visible(".quarto") and "6:35" in pg.inner_text(".quarto h1") and pg.locator(".fins li").count() == 5 and pg.evaluate("document.querySelector('main').inert"))
    ver("no primeiro minuto nao da para acordar", pg.is_disabled(".agora"))
    pg.click(".desisto")
    anda(pg, 1500)
    ver("desistiu", not pg.is_visible(".quarto") and estado(pg)["aberto"] is None)
    pg.click(".aviso button")
    anda(pg)
    ver("desfazer volta com a mesma hora", pg.is_visible(".quarto") and estado(pg)["aberto"]["bed"] == mi("2027-01-14 22:50"))
    foto(pg, "02-deitado")

    # ---- acordou no meio da noite e de manha
    quando(pg, "2027-01-15 03:00")
    ver("ciclos que ja passaram ficam apagados", pg.locator(".fins .foi").count() == 2, pg.locator(".fins .foi").count())
    quando(pg, "2027-01-15 06:30")
    pg.click(".agora")
    anda(pg)
    ver("hora do toque", pg.inner_text(".hora-fixa b") == "6:30" and pg.is_disabled(".acordar .bt.forte"))
    pg.click(".acordar .caras button >> nth=3")
    pg.click(".opcoes button >> nth=1")
    pg.click(".opcoes button >> nth=1")
    ver("tocar de novo desmarca o tempo para dormir", pg.locator(".opcoes [aria-checked=true]").count() == 0)
    pg.click(".opcoes button >> nth=0")
    foto(pg, "03-bom-dia")
    pg.click(".acordar .bt.forte")
    anda(pg)
    txt = pg.inner_text(".resultado")
    ver("resultado verde", "Noite verde" in txt and "5 min antes do fim do 5º ciclo" in txt and "Nasceu uma muda" in txt, txt)
    foto(pg, "04-resultado")
    pg.click(".resultado .bt")
    anda(pg, 2500)
    n = estado(pg)["noites"][0]
    ver("salvo no servidor", (n["cor"], n["face"], n["speed"], n["screen"], n["day"]) == ("verde", 4, "rapido", True, "2027-01-15"), n)
    ver("a muda e o vaga-lume aparecem", pg.locator(".muda").count() == 1 and pg.locator(".t-vaga g").count() == 1 and pg.text_content(".t-num") == "1" and pg.locator(".cresce").get_attribute("transform") == "scale(1)")

    # ---- acordar com horario escolhido
    quando(pg, "2027-01-15 23:00")
    pg.click(".deitei")
    anda(pg)
    quando(pg, "2027-01-16 12:00")
    pg.click(".escolher")
    anda(pg)
    ver("sugere a hora ideal", pg.input_value("#h-acordei") == "06:45")
    pg.click(".acordar .caras button >> nth=1")
    pg.fill("#h-acordei", "13:30")
    pg.click(".acordar .bt.forte")
    ver("hora que ainda nao passou: explica", "não passou por esse horário" in pg.inner_text(".acordar .erro"), pg.inner_text(".acordar .erro"))
    pg.fill("#h-acordei", "05:20")
    pg.click(".acordar .bt.forte")
    anda(pg)
    txt = pg.inner_text(".resultado")
    ver("amarelo, no fim do 4o", "Noite amarela" in txt and "fim do 4º" in txt and "vaga-lumes foram embora" in txt, txt)
    pg.click(".fechar")
    anda(pg, 1500)
    ver("quebrou: planta fica, vaga-lume vai, vico cai", pg.locator(".muda").count() == 1 and pg.locator(".t-vaga g").count() == 0 and pg.evaluate("document.querySelector('#dormir .terrario').style.getPropertyValue('--vico')") == "0.4")

    # ---- passou mais de 16 horas
    quando(pg, "2027-01-16 22:00")
    pg.click(".deitei")
    anda(pg)
    quando(pg, "2027-01-18 09:00")
    ver("esqueceu de marcar: so escolher horario", "Que horas você acordou?" in pg.inner_text(".quarto") and pg.locator(".agora").count() == 0)
    pg.click(".escolher")
    anda(pg)
    pg.fill("#h-acordei", "05:45")
    pg.click(".acordar .caras button >> nth=4")
    pg.click(".acordar .bt.forte")
    anda(pg)
    pg.click(".resultado .bt")
    anda(pg, 1500)
    ver("vale o dia certo", estado(pg)["noites"][-1]["day"] == "2027-01-17")

    # ---- esquecida
    ver("hoje de manha sem registro nao cobra", "ficou sem registro" not in pg.inner_text(".recado"), pg.inner_text(".recado"))
    pg.click(".esqueci")
    anda(pg)
    chips = pg.locator(".dias button").all_inner_texts()
    ver("so dias sem registro", chips[0] == "Hoje" and "Ontem" not in chips and "sáb 16" not in chips and "sex 15" not in chips and "qui 14" in chips, chips)
    pg.fill("#h-deitei", "23:30")
    pg.fill("#h-acordei", "07:10")
    ver("mostra em que dia deitou", "Deitou ontem às 23:30. 7 h 40 na cama." in pg.inner_text(".resumo"), pg.inner_text(".resumo"))
    pg.click(".caras:not(.ciclos) button >> nth=2")
    foto(pg, "05-esquecida")
    pg.click("dialog .bt.forte")
    pg.wait_for_selector(".resultado")
    pg.click(".fechar")
    anda(pg, 1500)
    n = estado(pg)["noites"][-1]
    ver("preenchida depois", n["late"] and n["day"] == "2027-01-18" and n["cor"] == "verde", n)

    # ---- cochilo
    pg.click(".cochilo")
    anda(pg)
    pg.fill("#c-de", "08:00")
    pg.fill("#c-ate", "08:30")
    pg.click(".ja .bt")
    pg.wait_for_selector("dialog .erro:not(:empty), .aviso")
    anda(pg, 1500)
    ver("cochilo passado salvo a parte", len(estado(pg)["cochilos"]) == 1 and len(estado(pg)["noites"]) == 4)
    quando(pg, "2027-01-18 14:00")
    pg.click(".cochilo")
    anda(pg)
    pg.click(".comecar")
    anda(pg, 1500)
    quando(pg, "2027-01-18 14:25")
    ver("cochilando", "25 min" in pg.inner_text(".quarto h1"), pg.inner_text(".quarto"))
    pg.click(".agora")
    anda(pg, 1500)
    ver("acordou do cochilo sem perguntas", not pg.is_visible(".quarto") and "Cochilo de 25 min" in pg.inner_text("#avisos") and len(estado(pg)["cochilos"]) == 2)

    # ---- calendario com historico
    pg2 = celular(t="2027-01-20T21:00:05-03:00")
    m.agora("2027-01-20 21:00")
    m.cli().post("/api/login", json={"username": "igor", "password": "segredo1"}, headers=H)
    adm = m.cli()
    adm.post("/api/login", json={"username": "igor", "password": "segredo1"}, headers=H)
    adm.post("/api/admin/users", json={"username": "ana", "password": "segredo2"}, headers=H)
    m.semear(2, dias=45, fim="2027-01-20", sorte=5)
    pg2.context.request.post(U + "/api/login", data={"username": "ana", "password": "segredo2"}, headers=H)
    pg2.goto(U + "/#/calendario")
    pg2.wait_for_selector("#calendario .dia")
    anda(pg2)
    so = estado(pg2)
    cores = {}
    for x in so["noites"]:
        cores[x["day"]] = x["cor"]
    na_tela = pg2.evaluate("[...document.querySelectorAll('.mes:not([inert]) .dia')].map(b=>[b.dataset.dia,b.className])")
    ver("cada dia com a cor do servidor", all((cores.get(d) or "sem") in c or (d not in cores and not any(k in c for k in ("verde", "amarelo", "vermelho"))) for d, c in na_tela) and len(na_tela) == 31, na_tela)
    ver("tem as tres cores no historico", set(cores.values()) == {"verde", "amarelo", "vermelho"}, set(cores.values()))
    foto(pg2, "06-calendario")
    ver("nao passa do mes de hoje", pg2.is_disabled(".depois-mes") and pg2.inner_text(".quadro-mes h2") == "janeiro de 2027")
    cx = pg2.locator(".janela").bounding_box()
    y = cx["y"] + 60
    pg2.mouse.move(cx["x"] + 80, y)
    pg2.mouse.down()
    for k in range(1, 9):
        pg2.mouse.move(cx["x"] + 80 + 30 * k, y)
        pg2.clock.run_for(16)
    pg2.mouse.up()
    anda(pg2, 1500)
    ver("deslizar volta um mes, sem abrir dia", pg2.inner_text(".quadro-mes h2") == "dezembro de 2026" and pg2.locator("dialog").count() == 0, pg2.inner_text(".quadro-mes h2"))
    pg2.click(".depois-mes")
    anda(pg2, 1500)
    pg2.click(".mes:not([inert]) .dia.aberta >> nth=0")
    anda(pg2)
    ver("dia vazio abre o preenchimento", "Esqueci de registrar" in pg2.inner_text("dialog h2"))
    pg2.click(".fechar")
    anda(pg2)
    pg2.click(".mes:not([inert]) .dia.vermelho >> nth=0")
    anda(pg2)
    ver("dia explica a cor e nao tem editar nem apagar", "Noite vermelha" in pg2.inner_text("dialog") and pg2.locator("dialog button").count() == 1, pg2.inner_text("dialog"))
    foto(pg2, "07-dia")
    pg2.click(".fechar")
    anda(pg2)

    # ---- padroes
    pg2.click("#abas a >> nth=2")
    anda(pg2)
    txt = pg2.inner_text("#padroes")
    ver("padroes", "Tela na última hora" in txt and "não prova de causa" in txt and pg2.locator(".g-noite").count() == 14 and pg2.locator(".linha-ponto").count() >= 2, txt)
    foto(pg2, "08-padroes")
    pg2.click(".g-noite >> nth=3")
    anda(pg2)
    ver("toque na barra abre a noite", pg2.is_visible("dialog .ficha"))
    pg2.click(".fechar")
    anda(pg2)
    ver("sem conta de ADM nao ve contas", pg2.evaluate("location.hash='#/contas'") and (anda(pg2) or pg2.is_visible("#ajustes")) and "Contas de quem usa" not in pg2.inner_text("#ajustes"))

    # ---- nada vaza da tela, letra legivel, toque grande
    for w, h in ((412, 820), (360, 640), (1280, 800), (844, 390)):
        pz = celular(w, h, t="2027-01-20T21:00:05-03:00")
        pz.context.request.post(U + "/api/login", data={"username": "ana", "password": "segredo2"}, headers=H)
        pz.goto(U)
        pz.wait_for_selector(".deitei")
        for aba in ("dormir", "calendario", "padroes", "ajustes"):
            pz.evaluate("h=>location.hash='#/'+h", aba)
            anda(pz)
            r = pz.evaluate("""id=>{const R=document.querySelector('#'+id+' .rolo'),s=[];if(R.scrollWidth>R.clientWidth+1)s.push('rola de lado '+R.scrollWidth);
              for(const e of document.querySelectorAll('#'+id+' :is(button,a,label,input)')){const b=e.getBoundingClientRect();if(!b.width||e.closest('[inert],.fita'))continue;if(b.height<43.5&&!e.closest('.chave,.recado'))s.push('baixo '+e.className+' '+b.height);if(b.right>innerWidth+1||b.left<-1)s.push('fora '+e.className)}
              for(const e of document.querySelectorAll('#'+id+' :is(b,span,p,h1,h2,h3,dd,dt,small,li)')){if(e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline'&&e.clientWidth&&!e.closest('.fita'))s.push('cortado '+e.textContent.slice(0,30))}return s}""", aba)
            ver("%dx%d %s" % (w, h, aba), not r, r)
        pz.context.close()

    # ---- contraste das letras (WCAG AA) nos tres temas, de dia e de noite
    for tema, hora_ in (("terrario", "12:00"), ("terrario", "22:00"), ("branco", "12:00"), ("preto", "12:00")):
        pz = celular(t="2027-01-20T%s:05-03:00" % hora_)
        pz.goto(U)
        pz.evaluate("t=>localStorage.setItem('sl-tema',t)", tema)
        pz.reload()
        pz.wait_for_selector("#entrar form")
        r = pz.evaluate("""()=>{const v=n=>{const c=document.createElement('canvas').getContext('2d');c.fillStyle=getComputedStyle(document.documentElement).getPropertyValue(n).trim();c.fillRect(0,0,1,1);return [...c.getImageData(0,0,1,1).data].slice(0,3)},
          L=c=>{const[a,b,d]=c.map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*a+.7152*b+.0722*d},k=(a,b)=>{const[x,y]=[L(v(a)),L(v(b))].sort((p,q)=>q-p);return (x+.05)/(y+.05)};
          return [['--texto','--fundo'],['--texto2','--fundo'],['--texto2','--papel'],['--no-forte','--forte'],['--perigo','--papel'],['--na-cor','--verde'],['--na-cor','--amarelo'],['--na-cor','--vermelho']].map(p=>[...p,+k(...p).toFixed(2)]).filter(p=>p[2]<4.5)}""")
        ver("contraste %s %s" % (tema, hora_), not r, r)
        ver("luz %s" % hora_, pz.evaluate("document.documentElement.dataset.luz") == ("dia" if hora_ == "12:00" else "noite"))
        pz.context.close()

    # ---- sem internet (com o service worker de verdade)
    m.agora("2027-01-20 22:00")
    po = celular(sw="allow", t="2027-01-20T22:00:05-03:00")
    po.context.request.post(U + "/api/login", data={"username": "ana", "password": "segredo2"}, headers=H)
    po.goto(U)
    po.wait_for_selector(".deitei")
    po.evaluate("navigator.serviceWorker.ready.then(()=>1)")
    po.wait_for_function("caches.keys().then(async k=>k.length===1&&(await (await caches.open(k[0])).keys()).length>=15)")
    po.reload()
    po.wait_for_selector(".deitei")
    antes = len(so["noites"])
    po.context.set_offline(True)
    po.reload()
    po.wait_for_selector(".deitei")
    anda(po)
    ver("abre sem internet com o terrario", po.locator(".muda").count() > 5)
    po.click(".deitei")
    anda(po, 1500)
    ver("deita sem internet", po.is_visible(".quarto") and "esperando conexão" in po.inner_text("#espera"), po.inner_text("#espera"))
    po.reload()
    po.wait_for_selector(".quarto")
    quando(po, "2027-01-21 05:50")
    po.click(".agora")
    anda(po)
    po.click(".acordar .caras button >> nth=4")
    po.click(".acordar .bt.forte")
    anda(po)
    ver("acorda sem internet, com cor e sequencia na hora", "Noite verde" in po.inner_text(".resultado"), po.inner_text(".resultado"))
    foto(po, "09-sem-internet")
    seq = po.evaluate("document.querySelector('#dormir .t-num').textContent")
    ver("o servidor ainda nao sabe", len(adm.get("/api/state", headers=H).json["sono"]["noites"]) == 4)
    po.context.set_offline(False)
    po.evaluate("dispatchEvent(new Event('online'))")
    po.wait_for_function("document.querySelector('#espera').textContent===''")
    po.wait_for_function("!Object.keys(localStorage).some(k=>k.startsWith('sl-fila'))")
    s2 = estado(po)
    ver("quando volta, chega tudo na ordem e com a hora certa", len(s2["noites"]) == antes + 1 and s2["noites"][-1]["bed"] == mi("2027-01-20 22:00") and s2["noites"][-1]["wake"] == mi("2027-01-21 05:50") and str(s2["seq"]["atual"]) == seq and s2["aberto"] is None, (s2["noites"][-1], seq, s2["seq"]))

    # ---- senha trocada em outro aparelho: pede para entrar e a fila nao se perde
    po.click(".resultado .bt")
    anda(po, 1500)
    po.context.set_offline(True)
    quando(po, "2027-01-21 23:00")
    po.click(".deitei")
    anda(po)
    aid = [x["id"] for x in adm.get("/api/admin/users", headers=H).json["users"] if x["username"] == "ana"][0]
    adm.patch("/api/admin/users/%d" % aid, json={"password": "segredo3"}, headers=H)
    po.context.set_offline(False)
    po.evaluate("dispatchEvent(new Event('online'))")
    po.wait_for_selector("#entrar form")
    po.fill("#username", "ana")
    po.fill("#password", "segredo3")
    po.click(".porta .bt")
    po.wait_for_selector(".quarto")
    po.wait_for_function("!Object.keys(localStorage).some(k=>k.startsWith('sl-fila'))")
    ver("entrou de novo e o Deitei guardado chegou", (estado(po)["aberto"] or {}).get("bed") == mi("2027-01-21 23:00"))

    # ---- contas
    pg.evaluate("location.hash='#/contas'")
    pg.wait_for_selector(".pessoa")
    pg.click(".nova")
    anda(pg)
    pg.fill("dialog [name=username]", "bia")
    pg.click(".sorteia")
    pg.click("dialog .bt.forte")
    pg.wait_for_selector(".pessoa >> nth=2")
    anda(pg)
    ver("ADM cria conta pela tela e nao ve sono", "Conta bia criada. Senha: " in pg.inner_text("#avisos") and "só ela vê" in pg.inner_text(".livre") and "noite" not in pg.inner_text(".lista"), pg.inner_text("#contas"))
    foto(pg, "10-contas")
    # ---- noite vermelha leva a ultima muda
    adm.post("/api/admin/users", json={"username": "caio", "password": "segredo4"}, headers=H)
    m.agora("2027-01-25 23:00")
    pv = celular(t="2027-01-25T23:00:05-03:00")
    pv.context.request.post(U + "/api/login", data={"username": "caio", "password": "segredo4"}, headers=H)
    for k in (23, 24, 25):
        r = pv.context.request.post(U + "/api/esquecida", data={"id": "%020x" % (9000 + k), "deitou": mi("2027-01-%d 23:00" % (k - 1)), "acordou": mi("2027-01-%d 06:45" % k), "meta": 5, "cara": 4}, headers=H)
        ver("noite boa %d" % k, r.status == 200, r.text())
    pv.goto(U)
    pv.wait_for_selector(".deitei")
    ver("tres plantas", pv.locator("#dormir .muda").count() == 3)

    def noite(pg, acorda, hora_):
        pg.click(".deitei")
        anda(pg)
        quando(pg, acorda + " " + hora_)
        pg.click(".agora")
        anda(pg)
        pg.click(".acordar .caras button >> nth=1")
        pg.click(".acordar .bt.forte")
        anda(pg)
        return pg.inner_text(".resultado")
    txt = noite(pv, "2027-01-26", "06:00")
    ver("vermelha: diz o que foi embora e quantas restam", "Noite vermelha" in txt and "Os vaga-lumes e a última muda foram embora. Restam 2 plantas." in txt, txt)
    pv.click(".resultado .bt")
    anda(pv, 500)
    ver("a muda perdida aparece indo embora", pv.locator("#dormir .muda").count() == 3, pv.locator("#dormir .muda").count())
    foto(pv, "11-perdeu")
    anda(pv, 4000)
    ver("e some", pv.locator("#dormir .muda").count() == 2 and pv.locator("#dormir .muda[data-dia='2027-01-25']").count() == 0)
    for dia, sobra, frase in (("2027-01-27", 1, "A última muda foi embora. Resta 1 planta."), ("2027-01-28", 0, "A última muda foi embora. A próxima noite boa planta outra."), ("2027-01-29", 0, "Não havia planta para perder")):
        quando(pv, "2027-01-%d 23:00" % (int(dia[-2:]) - 1))
        txt = noite(pv, dia, "06:00")
        pv.click(".resultado .bt")
        anda(pv, 5000)
        ver("vermelha em %s: sobra %d" % (dia, sobra), frase in txt and pv.locator("#dormir .muda").count() == sobra, (txt, pv.locator("#dormir .muda").count()))
    ver("sem plantas volta a semente", pv.locator("#dormir .t-semente").count() == 1)
    pv.evaluate("location.hash='#/ajustes'")
    pv.click(".cores")
    anda(pv)
    ver("a regra esta escrita nos ajustes", "Noite vermelha leva embora a última muda" in pv.inner_text("dialog"))
    # ---- reduzir movimento
    pr = celular(reduced_motion="reduce", t="2027-01-21T12:00:05-03:00")
    pr.context.request.post(U + "/api/login", data={"username": "bia", "password": "x"}, headers=H)
    pr.context.request.post(U + "/api/login", data={"username": "igor", "password": "segredo1"}, headers=H)
    pr.goto(U)
    pr.wait_for_selector(".deitei")
    pr.click(".cochilo")
    ver("sem movimento a folha ja abre no lugar", pr.evaluate("document.querySelector('.folha').style.transform") == "translateY(0%)")
    b.close()
m.parar()
ver("nenhum erro de codigo", not erros, erros)
print("%d OK / %d FALHA" % (OK, FALHA))
sys.exit(1 if FALHA else 0)
