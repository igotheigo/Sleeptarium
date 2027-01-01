/* Aba Jarros: os jarros (o atual e os completos) e o compendio (as 40 plantas e as 3 raridades). Tudo sai das noites; so os favoritos sao gravados,
   pelo numero do jarro, nas preferencias da pessoa. */
import { $, Mola, S, el, folha, guardarPrefs, ic, prefs } from './nucleo.js';
import { dataDe } from './sono.js';
import { ESPECIES, POR_ID } from './plantas.js';
import { MAX_PLANTAS, jardins, raridades, retratoDe, retratoPlanta, terrario } from './jardim.js';
import { folhaDia } from './calendario.js';
import { folhaImagem } from './imagem.js';

const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const curta = (iso, ano) => { const d = dataDe(iso); return `${d.getDate()} ${MES[d.getMonth()]}${ano ? ` ${d.getFullYear()}` : ''}`; };
const periodo = (j) => `${curta(j.mudas[0].dia, j.mudas[0].dia.slice(0, 4) !== j.dia.slice(0, 4))} a ${curta(j.dia, true)}`;
const CHEIO = { atual: 3, total: 1 };          // guardado fica sempre vicoso
const GRUPOS = [['alta', 'Altas'], ['media', 'Folhagens'], ['flor', 'Flores'], ['baixa', 'Baixas'], ['rasteira', 'Rasteiras']];
const VISTAS = [['jarros', 'Jarros'], ['compendio', 'Compêndio']];
let vista = 'jarros', polegar = null, soFav = false;
const favoritos = () => prefs().favorites || [];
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
  const c = el(`<div><button type="button" class="bt so-fav" aria-pressed="false">${ic('estrela')}<span></span></button><div class="prateleiras">${todos.map((j, i) => `<button type="button" data-i="${i}" aria-label="Jarro ${i + 1}, ${i === atual ? `o atual, ${de28(mudas.length)} plantas` : `completo, de ${periodo(j)}`}">${i > atual - 4 ? desenho(i) : '<svg class="terrario" viewBox="0 0 390 356"></svg>'}<span><b>${ic('estrela')}Jarro ${i + 1}</b>${i === atual ? de28(mudas.length) : periodo(j)}</span></button>`).reverse().join('')}<i></i></div>
    <p class="dica livre">Com ${MAX_PLANTAS} plantas, o jarro fica guardado aqui e começa outro. Noite vermelha só tira planta do jarro atual.</p></div>`);
  const chega = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { chega.unobserve(x.target); $('svg', x.target).outerHTML = desenho(+x.target.dataset.i); } }, { rootMargin: '500px' });      // um ano sao 13 jarros: os de baixo so sao desenhados quando estao chegando
  const botoes = [...c.querySelectorAll('[data-i]')], filtro = $('.so-fav', c);
  const arruma = () => {                       // marca os favoritos e, com o filtro ligado, esconde os outros
    const f = botoes.map((b) => { const sim = +b.dataset.i < atual && favoritos().includes(+b.dataset.i + 1); b.classList.toggle('fav', sim); return sim; }), n = f.filter(Boolean).length;
    if (!n) soFav = false; filtro.hidden = !n; filtro.setAttribute('aria-pressed', String(soFav)); $('span', filtro).textContent = `Só favoritos (${n})`;
    botoes.forEach((b, i) => { b.hidden = soFav && !f[i]; }); $('.prateleiras>i', c).hidden = (soFav ? n : todos.length) % 2 === 0;
  };
  filtro.onclick = () => { soFav = !soFav; arruma(); }; arruma();
  for (const b of botoes) if (+b.dataset.i <= atual - 4) chega.observe(b);
  $('.prateleiras', c).onclick = (e) => { const b = e.target.closest('button'); if (b) folhaJarro(todos[+b.dataset.i], +b.dataset.i, +b.dataset.i === atual, arruma); };
  return c;
}
function folhaJarro(j, i, atual, mudou) {
  const txt = atual ? `${de28(j.mudas.length)} plantas.` : `${periodo(j)}.`;
  const c = el(`<div class="pilha"><div class="vidraria">${terrario([], atual ? S.sono.seq : CHEIO, { etiqueta: false, cheio: j.mudas })}</div><p class="dica centro">${txt}${j.mudas.length ? ' Toque numa planta para saber qual é.' : ' A próxima noite boa planta a primeira.'}</p>${atual ? '' : `<div class="botoes"><button type="button" class="bt favorito">${ic('estrela')}<span></span></button><button type="button" class="bt foto">${ic('imagem')}<span>Criar imagem</span></button></div>`}</div>`);
  const f = folha({ titulo: `Jarro ${i + 1}`, corpo: c });
  if (!atual) {
    const b = $('.favorito', c), pinta = () => { const sim = favoritos().includes(i + 1); b.setAttribute('aria-pressed', String(sim)); $('span', b).textContent = sim ? 'Favorito' : 'Favoritar'; }; pinta();
    b.onclick = () => { const l = favoritos(); guardarPrefs({ favorites: l.includes(i + 1) ? l.filter((x) => x !== i + 1) : [...l, i + 1].sort((x, y) => x - y) }); pinta(); mudou(); };
    $('.foto', c).onclick = async () => { await f.fechar(); folhaImagem(j, i + 1, periodo(j)); };
  }
  c.onclick = async (q) => { const m = q.target.closest('.muda'), p = m && j.mudas.find((x) => x.dia === m.dataset.dia); if (p) { await f.fechar(); folhaPlanta(p.id, p.dia); } };
}

/* ---------------- compendio */
function verCompendio() {
  const { vistas } = jardins(S.sono.noites), n = vistas.size, T = ESPECIES.length, raros = raridades(S.sono.noites);
  const placa = (e) => (vistas.has(e.id) ? `<button type="button" data-p="${e.id}">${retratoPlanta(e)}<span>${e.nome}</span></button>` : `<div role="img" aria-label="Ainda não nasceu">${retratoPlanta(e, true)}<span aria-hidden="true">?</span></div>`);
  const c = el(`<div><section class="grupo atual"><h3>${n === T ? `As ${T} plantas já nasceram` : `${n} de ${T} plantas`}</h3><div class="medida" role="img" aria-label="${n} de ${T}"><i style="width:${(n / T) * 100}%"></i></div><p>${n === T ? 'O compêndio está completo.' : `Cada noite boa traz uma das ${T}, ao acaso.`} Quem já nasceu continua aqui, mesmo se for embora do jarro.</p></section>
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
