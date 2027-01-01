/* Aba Jarros: os jarros (o atual e os completos) e o compendio (as 40 plantas e as 3 raridades). Tudo sai das noites; nada daqui e gravado. */
import { $, Mola, S, el, folha } from './nucleo.js';
import { dataDe } from './sono.js';
import { ESPECIES, POR_ID } from './plantas.js';
import { MAX_PLANTAS, jardins, raridades, retratoDe, retratoPlanta, terrario } from './jardim.js';
import { folhaDia } from './calendario.js';

const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const curta = (iso, ano) => { const d = dataDe(iso); return `${d.getDate()} ${MES[d.getMonth()]}${ano ? ` ${d.getFullYear()}` : ''}`; };
const periodo = (j) => `${curta(j.mudas[0].dia, j.mudas[0].dia.slice(0, 4) !== j.dia.slice(0, 4))} a ${curta(j.dia, true)}`;
const CHEIO = { atual: 3, total: 1 };          // guardado fica sempre vicoso
const GRUPOS = [['alta', 'Altas'], ['media', 'Folhagens'], ['flor', 'Flores'], ['baixa', 'Baixas'], ['rasteira', 'Rasteiras']];
const VISTAS = [['jarros', 'Jarros'], ['compendio', 'Compêndio']];
let vista = 'jarros', polegar = null;
const de28 = (n) => `${n} de ${MAX_PLANTAS}`;

export function telaJarros(raiz) {
  raiz.innerHTML = `<div class="rolo"><div class="coluna"><h1 class="titulo">Jarros</h1><div class="segmento" role="tablist" aria-label="O que ver"><i></i>${VISTAS.map(([id, n]) => `<button type="button" role="tab" id="aba-${id}" aria-controls="vista" data-v="${id}">${n}</button>`).join('')}</div><div id="vista" role="tabpanel"></div></div></div>`;
  const s = $('.segmento', raiz), i = $('i', s), antes = polegar?.x ?? VISTAS.findIndex((x) => x[0] === vista);
  polegar?.parar(); polegar = new Mola(antes, (x) => { i.style.transform = `translateX(${x * 100}%)`; }); polegar.fn(antes);
  const mostra = (anda) => {
    for (const b of s.querySelectorAll('button')) { const sim = b.dataset.v === vista; b.setAttribute('aria-selected', String(sim)); b.tabIndex = sim ? 0 : -1; }
    const v = $('#vista', raiz); v.setAttribute('aria-labelledby', 'aba-' + vista); v.replaceChildren(vista === 'jarros' ? verJarros() : verCompendio());
    const k = VISTAS.findIndex((x) => x[0] === vista); if (anda) polegar.ir(k, { resposta: 0.3 }); else polegar.pular(k);
  };
  const vai = (id) => { if (id && id !== vista) { vista = id; mostra(true); } };
  s.addEventListener('pointerdown', (e) => vai(e.target.dataset.v)); s.addEventListener('click', (e) => vai(e.target.dataset.v));      // ja troca no toque
  s.onkeydown = (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { vai(VISTAS.find((x) => x[0] !== vista)[0]); $(`[data-v=${vista}]`, s).focus(); } };
  mostra(false);
}

/* ---------------- jarros */
function verJarros() {
  const { cheios, mudas } = jardins(S.sono.noites), atual = cheios.length, todos = [...cheios, { mudas, dia: '' }];
  const desenho = (i) => terrario([], i === atual ? S.sono.seq : CHEIO, { etiqueta: false, cheio: todos[i].mudas });
  const c = el(`<div><div class="prateleiras">${todos.map((j, i) => `<button type="button" data-i="${i}" aria-label="Jarro ${i + 1}, ${i === atual ? `o atual, ${de28(mudas.length)} plantas` : `completo, de ${periodo(j)}`}">${i > atual - 4 ? desenho(i) : '<svg class="terrario" viewBox="0 0 390 356"></svg>'}<span><b>Jarro ${i + 1}</b>${i === atual ? de28(mudas.length) : periodo(j)}</span></button>`).reverse().join('')}${todos.length % 2 ? '<i></i>' : ''}</div>
    <p class="dica livre">Com ${MAX_PLANTAS} plantas, o jarro fica guardado aqui e começa outro. Noite vermelha só tira planta do jarro atual.</p></div>`);
  const chega = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { chega.unobserve(x.target); $('svg', x.target).outerHTML = desenho(+x.target.dataset.i); } }, { rootMargin: '500px' });      // um ano sao 13 jarros: os de baixo so sao desenhados quando estao chegando
  for (const b of c.querySelectorAll('button')) if (+b.dataset.i <= atual - 4) chega.observe(b);
  $('.prateleiras', c).onclick = (e) => { const b = e.target.closest('button'); if (b) folhaJarro(todos[+b.dataset.i], +b.dataset.i, +b.dataset.i === atual); };
  return c;
}
function folhaJarro(j, i, atual) {
  const txt = atual ? `${de28(j.mudas.length)} plantas.` : `${periodo(j)}.`;
  const c = el(`<div class="pilha"><div class="vidraria">${terrario([], atual ? S.sono.seq : CHEIO, { etiqueta: false, cheio: j.mudas })}</div><p class="dica centro">${txt}${j.mudas.length ? ' Toque numa planta para saber qual é.' : ' A próxima noite boa planta a primeira.'}</p></div>`);
  const f = folha({ titulo: `Jarro ${i + 1}`, corpo: c });
  c.onclick = async (q) => { const m = q.target.closest('.muda'), p = m && j.mudas.find((x) => x.dia === m.dataset.dia); if (p) { await f.fechar(); folhaPlanta(p.id, p.dia); } };
}

/* ---------------- compendio */
function verCompendio() {
  const { vistas } = jardins(S.sono.noites), n = vistas.size, T = ESPECIES.length, raros = raridades(S.sono.noites);
  const placa = (e) => (vistas.has(e.id) ? `<button type="button" data-p="${e.id}">${retratoPlanta(e)}<span>${e.nome}</span></button>` : `<div role="img" aria-label="Ainda não nasceu">${retratoPlanta(e, true)}<span aria-hidden="true">?</span></div>`);
  const c = el(`<div><section class="grupo atual"><h3>${n === T ? `As ${T} plantas já nasceram` : `${n} de ${T} plantas`}</h3><div class="medida" role="img" aria-label="${n} de ${T}"><i style="width:${(n / T) * 100}%"></i></div><p>${n === T ? 'O compêndio está completo.' : `Cada jarro traz ${MAX_PLANTAS} das ${T}. As que faltam vêm no seguinte.`} Quem já nasceu continua aqui, mesmo se for embora do jarro.</p></section>
    ${GRUPOS.map(([g, nome]) => { const l = ESPECIES.filter((e) => e.grupo === g); return `<h2>${nome} <small>${l.filter((e) => vistas.has(e.id)).length} de ${l.length}</small></h2><div class="placas">${l.map(placa).join('')}</div>`; }).join('')}
    <h2>Raridades <small>${raros.filter((x) => x.dia).length} de ${raros.length}</small></h2><div class="placas">${raros.map((x) => `<button type="button" data-r="${x.id}" aria-label="${x.nome}${x.dia ? '' : ', ainda não chegou'}">${retratoDe(x)}<span>${x.nome}</span></button>`).join('')}</div><p class="dica livre">Chegam com 7, 14 e 30 noites seguidas, e ficam para sempre.</p></div>`);
  c.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.p) folhaPlanta(b.dataset.p); else folhaRaridade(b.dataset.r); };
  return c;
}
/* sem `dia`, mostra a primeira vez; com ele, a muda em que a pessoa tocou */
export function folhaPlanta(id, dia) {
  const e = POR_ID[id], v = jardins(S.sono.noites).vistas.get(id); if (!v) return; const d = dia || v[0], k = v.indexOf(d) + 1;
  const c = el(`<div class="pilha planta"><div class="retrato">${retratoPlanta(e)}</div><p class="tipo">${e.inventada ? 'Inventada para o Sleeptarium' : 'Nativa do Brasil'}</p><p class="sobre">${e.sobre}</p><dl class="ficha"><div><dt>${dia ? 'Nasceu em' : 'Primeira vez'}</dt><dd>${curta(d, true)}</dd></div>${v.length > 1 ? `<div><dt>${dia ? 'Esta é' : 'Já nasceu'}</dt><dd>${dia ? `a ${k}ª de ${v.length}` : `${v.length} vezes`}</dd></div>` : ''}</dl><button type="button" class="bt">Ver a noite em que nasceu</button></div>`);
  const f = folha({ titulo: e.nome, corpo: c }); $('.bt', c).onclick = async () => { await f.fechar(); folhaDia(d); };
}
export function folhaRaridade(id) {
  const x = raridades(S.sono.noites).find((q) => q.id === id);
  const c = el(`<div class="pilha planta"><div class="retrato">${retratoDe(x)}</div><p class="tipo">Raridade de ${x.meta} noites seguidas</p>${x.dia ? `<p class="sobre">${x.sobre}</p><dl class="ficha"><div><dt>Chegou em</dt><dd>${curta(x.dia, true)}</dd></div></dl>` : `<p class="sobre">Chega quando você fizer ${x.meta} noites seguidas. Seu recorde é ${S.sono.seq.recorde}.</p>`}</div>`);
  folha({ titulo: x.nome, corpo: c });
}
