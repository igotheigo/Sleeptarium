/* Calendario: um mes por vez, desliza com o dedo. Cada dia tem a cor da noite em que a pessoa ACORDOU naquele dia. */
import { $, Mola, Rastro, S, el, elastico, esc, folha, ic, projeta } from './nucleo.js';
import { jardins } from './jardim.js';
import { POR_ID } from './plantas.js';
import { resumoDia } from './habitos.js';
import { COR_TXT, cicloTxt, dataDe, diaDe, diaTxt, duracao, explica, hora, isoDe, mesTxt, principais, sonoMin } from './sono.js';
import { diasVazios, folhaEsquecida, selo } from './dormir.js';
import { NOMES, cara } from './caras.js';
import { MIN_NOITES, sonhos } from './resumo.js';

let mes = null;                                // [ano, mes]; null = mes de hoje
const soma = ([a, m], k) => { const d = new Date(a, m + k, 1, 12); return [d.getFullYear(), d.getMonth()]; };
const igual = (a, b) => a[0] === b[0] && a[1] === b[1];
const deIso = (iso) => { const d = dataDe(iso); return [d.getFullYear(), d.getMonth()]; };

function grade([a, m], dias, coch, vazios) {
  const hoje = S.sono.hoje, n = new Date(a, m + 1, 0).getDate(), antes = new Date(a, m, 1).getDay(); let h = '<i></i>'.repeat(antes);
  for (let d = 1; d <= n; d++) {
    const iso = isoDe(new Date(a, m, d, 12)), x = dias.get(iso), c = coch.has(iso), pode = x || c || vazios.has(iso);
    const fala = `${d}${iso === hoje ? ', hoje' : ''}: ${x ? COR_TXT[x.cor].toLowerCase() + (x.late ? ', preenchida depois' : '') : iso > hoje ? 'ainda não chegou' : 'sem registro'}${c ? ', com cochilo' : ''}`;
    h += `<button type="button" class="dia ${x ? x.cor : ''} ${x?.late ? 'depois' : ''} ${iso === hoje ? 'hoje' : ''} ${!x && vazios.has(iso) ? 'aberta' : ''}" data-dia="${iso}" aria-label="${fala}" ${pode ? '' : 'disabled'}><b>${d}</b>${x ? selo(x.cor) : ''}${c ? '<u></u>' : ''}</button>`;
  }
  return `<div class="mes"><div class="grade">${h}</div></div>`;
}
export function telaCalendario(raiz) {
  const s = S.sono, hojeM = deIso(s.hoje), dias = principais(s.noites), coch = new Set(s.cochilos.map((c) => c.day)), vazios = new Set(diasVazios()); mes ||= hojeM;
  const primeiros = [...dias.keys(), ...coch].sort()[0], ini = primeiros && primeiros < s.hoje ? deIso(primeiros) : hojeM, q = s.seq;
  const temAntes = () => mes[0] * 12 + mes[1] > ini[0] * 12 + ini[1], temDepois = () => !igual(mes, hojeM);
  raiz.innerHTML = `<div class="rolo"><div class="coluna"><h1 class="titulo">Calendário</h1>
    <dl class="contas"><div><dt>Seguidas</dt><dd>${q.atual}</dd></div><div><dt>Recorde</dt><dd>${q.recorde}</dd></div><div><dt>Noites boas</dt><dd>${q.total}</dd></div></dl>
    <section class="quadro-mes"><header><button type="button" class="redondo antes" aria-label="Mês anterior">${ic('volta')}</button><h2 aria-live="polite"></h2><button type="button" class="redondo depois-mes" aria-label="Próximo mês">${ic('dir')}</button></header>
      <div class="semana" aria-hidden="true">${['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].map((d) => `<span>${d}</span>`).join('')}</div><div class="janela"><div class="fita"></div></div></section>
    <ul class="legenda"></ul><section class="grupo mais-cal"></section></div></div>`;
  const fita = $('.fita', raiz), jan = $('.janela', raiz);
  const m = new Mola(0, (x) => { fita.style.transform = `translateX(${-jan.offsetWidth + x}px)`; });
  function monta() {
    fita.innerHTML = [-1, 0, 1].map((k) => { const q2 = soma(mes, k); return (k < 0 && !temAntes()) || (k > 0 && !temDepois()) ? '<div class="mes"></div>' : grade(q2, dias, coch, vazios); }).join('');
    [...fita.children].forEach((e, i) => { e.inert = i !== 1; });
    $('h2', raiz).textContent = mesTxt(...mes); $('.antes', raiz).disabled = !temAntes(); $('.depois-mes', raiz).disabled = !temDepois();
    const doMes = [...dias].filter(([d]) => igual(deIso(d), mes)).map(([, n]) => n.cor), c = (k) => doMes.filter((x) => x === k).length;
    $('.legenda', raiz).innerHTML = [['verde', 'acordou no ciclo escolhido'], ['amarelo', 'acordou no ciclo vizinho'], ['vermelho', 'meio de um ciclo, ou longe da meta']].map(([k, t]) => `<li><span class="amostra ${k}">${selo(k)}</span><b>${c(k)}</b><span>${t}</span></li>`).join('');
    const iso = `${mes[0]}-${String(mes[1] + 1).padStart(2, '0')}`, qs = sonhos().length;
    $('.mais-cal', raiz).innerHTML = `${doMes.length >= MIN_NOITES ? `<a class="linha" href="#/resumo/${iso}"><span>Resumo de ${mesTxt(...mes).split(' ')[0]}</span>${ic('dir')}</a>` : ''}<a class="linha" href="#/sonhos"><span>Diário de sonhos</span>${qs ? `<small>${qs}</small>` : ''}${ic('dir')}</a>`;
    fita.children[1].querySelector('.grade') && (jan.style.height = fita.children[1].offsetHeight + 'px');
    m.pular(0);
  }
  const vai = async (k, v) => { if ((k < 0 && !temAntes()) || (k > 0 && !temDepois())) { m.ir(0, { v, resposta: 0.35 }); return; } await m.ir(-k * jan.offsetWidth, { v, resposta: 0.35 }); mes = soma(mes, k); monta(); };
  monta();
  $('.antes', raiz).onclick = () => vai(-1); $('.depois-mes', raiz).onclick = () => vai(1);
  let arrastou = false;
  jan.onclick = (e) => { const b = e.target.closest('.dia'); if (b && !arrastou) (dias.has(b.dataset.dia) || coch.has(b.dataset.dia) ? folhaDia : folhaEsquecida)(b.dataset.dia); };
  jan.onpointerdown = (e) => {
    arrastou = false; const x0 = e.clientX, y0 = e.clientY, r = new Rastro(); let dx0 = null; r.poe(x0);
    jan.onpointermove = (p) => { const dx = p.clientX - x0; if (dx0 === null) { if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(p.clientY - y0)) return; dx0 = dx; arrastou = true; m.parar(); jan.setPointerCapture(e.pointerId); } r.poe(p.clientX); const d = dx - dx0, preso = (d > 0 && !temAntes()) || (d < 0 && !temDepois()); m.x = preso ? elastico(d, jan.offsetWidth) : d; m.fn(m.x); };
    jan.onpointerup = jan.onpointercancel = () => { jan.onpointermove = jan.onpointerup = jan.onpointercancel = null; if (dx0 === null) return; const v = r.vel(), alvo = m.x + projeta(v, 0.99), w = jan.offsetWidth; vai(alvo > w * 0.4 ? -1 : alvo < -w * 0.4 ? 1 : 0, v); };
  };
}

/* ---------------- uma noite */
export function folhaDia(iso) {
  const s = S.sono, n = principais(s.noites).get(iso), outras = s.noites.filter((x) => x.day === iso && x !== n), coch = s.cochilos.filter((c) => c.day === iso);
  const li = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
  const planta = POR_ID[jardins(s.noites).nasceu.get(iso)];
  const de = (x) => (diaDe(x.bed) === iso ? '' : 'véspera, ') + hora(x.bed);
  const c = el(`<div class="pilha noite">${n ? `<div class="cabeca"><span class="amostra ${n.cor}">${selo(n.cor)}</span><div><b>${COR_TXT[n.cor]}</b><p>${explica(n)}</p></div>${cara(n.face)}</div>
    <dl class="ficha">${li('Deitou', de(n))}${li('Acordou', hora(n.wake))}${li('Sono', duracao(sonoMin(n)))}${li('Meta', `${n.goal} ${n.goal === 1 ? 'ciclo' : 'ciclos'} de ${cicloTxt(n.cycle)}`)}${li('Como acordou', NOMES[n.face])}${n.speed ? li('Para dormir', n.speed === 'rapido' ? 'Rápido' : 'Demorou') : ''}${n.habits ? li('No dia', resumoDia(n.habits)) : n.screen == null ? '' : li('Tela na última hora', n.screen ? 'Muita' : 'Não')}${n.pausas?.length ? li('Acordou no meio', n.pausas.map(hora).join(', ')) : ''}${planta ? li('Planta', planta.nome) : ''}${n.late ? li('Registro', 'Preenchido depois') : ''}</dl>` : ''}${[n, ...outras].filter((x) => x?.dream).map((x) => `<div class="sonho-dia"><h3>Sonho</h3><p>${esc(x.dream)}</p></div>`).join('')}
    ${outras.length ? `<p class="dica">Outro sono no mesmo dia: ${outras.map((x) => `${hora(x.bed)} às ${hora(x.wake)}`).join(', ')}. Vale o mais longo.</p>` : ''}
    ${coch.length ? `<p class="dica">${coch.length === 1 ? 'Cochilo' : 'Cochilos'}: ${coch.map((x) => `${hora(x.bed)} às ${hora(x.wake)}, ${duracao(x.wake - x.bed)}`).join('; ')}.</p>` : ''}
    ${!n && diasVazios().includes(iso) ? '<button type="button" class="bt forte">Registrar a noite</button>' : ''}</div>`);
  const f = folha({ titulo: esc(diaTxt(iso, s.hoje)), corpo: c }), b = $('.bt', c);
  if (b) b.onclick = async () => { await f.fechar(); folhaEsquecida(iso); };
}
