/* Padroes: o que se repete no sono da pessoa. As contas vem do servidor (sono.py); aqui so se desenha. */
import { $, S, api, aviso, el, esc, folha, htmlSegmento, ic, segmento } from './nucleo.js';
import { COR_TXT, cicloTxt, dataDe, diaTxt, fim, hora, principais } from './sono.js';
import { atualizar } from './estado.js';
import { cara } from './caras.js';
import { folhaDia } from './calendario.js';

const GRUPOS = [['evitar', 'Evite'], ['atencao', 'Fique de olho'], ['manter', 'Continue assim'], ['neutro', 'Sem efeito até agora']];
export async function ajustarCiclo(ciclo) { try { atualizar(await api('POST', '/api/ajuste', ciclo ? { ciclo } : {})); if (ciclo) aviso(`Ciclo de ${cicloTxt(ciclo)} a partir da próxima noite.`); } catch (e) { aviso(e.message); } }

/* barras que flutuam: de quando deitou a quando acordou, na cor do dia; o risco e a hora ideal */
function janelas(noites, W, H) {
  const v = noites.slice(-14), E = 34, B = 20, pos = (m, n) => m - meia(n), meia = (n) => Math.floor(dataDe(n.day).setHours(0, 0, 0, 0) / 60000);
  const a = Math.floor((Math.min(...v.map((n) => pos(n.bed, n))) - 20) / 120) * 120, b = Math.ceil((Math.max(...v.map((n) => Math.max(pos(n.wake, n), pos(fim(n, n.goal), n)))) + 20) / 120) * 120;
  const y = (m) => 8 + ((m - a) / (b - a)) * (H - B - 8), passo = (b - a) > 960 ? 240 : 120, cw = (W - E) / 14, lw = Math.min(16, cw - 6); let g = '';
  for (let m = a; m <= b; m += passo) g += `<line x1="${E}" x2="${W}" y1="${y(m)}" y2="${y(m)}" class="g-linha"/><text x="${E - 7}" y="${y(m) + 4}" class="g-hora">${((m % 1440) + 1440) % 1440 / 60}h</text>`;
  v.forEach((n, i) => { const x = E + cw * (i + 14 - v.length) + cw / 2, y1 = y(pos(n.bed, n)), y2 = y(pos(n.wake, n)), yi = y(pos(fim(n, n.goal), n));
    g += `<g class="g-noite" role="button" tabindex="0" data-dia="${n.day}" aria-label="${esc(`${diaTxt(n.day, S.sono.hoje)}: ${COR_TXT[n.cor].toLowerCase()}, das ${hora(n.bed)} às ${hora(n.wake)}`)}"><rect x="${x - cw / 2}" y="0" width="${cw}" height="${H}" fill="transparent"/><rect x="${x - lw / 2}" y="${y1}" width="${lw}" height="${Math.max(4, y2 - y1)}" rx="4" class="f-${n.cor}"/>${(n.pausas || []).map((p) => `<line x1="${x - lw / 2}" x2="${x + lw / 2}" y1="${y(pos(p, n))}" y2="${y(pos(p, n))}" class="g-pausa"/>`).join('')}<line x1="${x - lw / 2 - 2.5}" x2="${x + lw / 2 + 2.5}" y1="${yi}" y2="${yi}" class="g-ideal"/><text x="${x}" y="${H - 3}" class="g-dia">${dataDe(n.day).getDate()}</text></g>`; });
  return `<svg class="grafico" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="group" aria-label="Horário de sono das últimas ${v.length} noites">${g}</svg>`;
}
/* nota media por ciclos dormidos: um ponto na escala das carinhas */
function notas(noites) {
  const g = new Map(); for (const n of noites) { const k = Math.min(6, n.ciclos); if (k) g.set(k, [...(g.get(k) || []), n.face]); }
  const l = [...g].sort((a, b) => a[0] - b[0]); if (l.length < 2) return '';
  return `<section class="grupo"><h3>Como acorda, por ciclos dormidos</h3><div class="pontos"><div class="escala" aria-hidden="true"><span></span><div>${[1, 2, 3, 4, 5].map((n) => cara(n)).join('')}</div><span></span></div>${l.map(([k, f]) => { const m = f.reduce((a, b) => a + b) / f.length; return `<div class="linha-ponto"><span>${k === 6 ? '6+' : k}</span><div><i style="left:${((m - 1) / 4) * 100}%"></i></div><span><b>${m.toFixed(1).replace('.', ',')}</b><small>${f.length} ${f.length === 1 ? 'noite' : 'noites'}</small></span></div>`; }).join('')}</div></section>`;
}
const VISTAS = [['achados', 'Achados'], ['historico', 'Histórico']], est = { vista: 'achados', mola: null };
const historico = (noites) => `<section class="grupo quadro-noites"><h3>${noites.length === 1 ? 'Sua primeira noite' : `Últimas ${Math.min(14, noites.length)} noites`}</h3><div class="area"></div><p class="dica"><i class="risco"></i>Hora ideal. Toque numa noite para ver.</p></section>${notas(noites)}`;
/* o grafico e desenhado do tamanho que sobrou na tela, e de novo se a tela mudar (girar o celular) */
function desenhar(raiz, noites) {
  const a = $('.area', raiz); if (!a) return; let L = 0, A = 0;
  const faz = () => { const l = Math.round(a.clientWidth), h = Math.round(a.clientHeight); if (!l || !h || (l === L && h === A)) return; L = l; A = h; a.innerHTML = janelas(noites, l, h); };
  faz(); new ResizeObserver(faz).observe(a);
  const abre = (e) => { const n = e.target.closest('.g-noite'); if (n) folhaDia(n.dataset.dia); };
  a.onclick = abre; a.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abre(e); } };
}
/* achados: com o texto inteiro; se nao couberem na tela, viram uma lista so de titulos e o toque abre o texto */
function achados(v, grupos, sugestao) {
  const rodape = '<p class="dica rodape">Coincidências do seu histórico, não prova de causa.</p>', rolo = v.closest('.rolo');
  v.innerHTML = sugestao + (grupos.length ? grupos.map(([nome, t, l]) => `<h2>${nome}</h2><section class="grupo achados ${t}">${l.map((p) => `<article><h3>${esc(p.titulo)}</h3><p>${esc(p.texto)}</p></article>`).join('')}</section>`).join('') + rodape
    : '<section class="grupo comeco"><h3>Nada forte o bastante ainda</h3><p>O app só mostra um padrão quando a diferença é grande demais para ser acaso. Continue registrando.</p></section>');
  if (!grupos.length || rolo.scrollHeight <= rolo.clientHeight + 1) return;
  const todos = grupos.flatMap(([nome, , l]) => l.map((p) => [nome, p]));
  v.innerHTML = `${sugestao}<section class="grupo curtos">${todos.map(([nome, p], i) => `<button type="button" class="linha" data-p="${i}"><b>${esc(p.titulo)}</b><small>${nome}</small>${ic('dir')}</button>`).join('')}</section>${rodape}`;
  $('.curtos', v).onclick = (e) => { const b = e.target.closest('[data-p]'); if (!b) return; const [nome, p] = todos[+b.dataset.p]; folha({ titulo: esc(p.titulo), corpo: el(`<div class="pilha"><p>${esc(p.texto)}</p><p class="dica">${nome}. ${p.noites ? `Visto em ${p.noites} noites. ` : ''}É coincidência do seu histórico, não prova de causa.</p></div>`) }); };
}
export function telaPadroes(raiz) {
  if (location.hash === '#/padroes/achados') { est.vista = 'achados'; est.mola = null; history.replaceState(null, '', '#/padroes'); }      // veio do aviso da sugestao de ciclo
  const s = S.sono, noites = [...principais(s.noites).values()].sort((a, b) => a.bed - b.bed), k = noites.length, falta = 7 - k;
  const grupos = GRUPOS.map(([t, nome]) => [nome, t, s.padroes.filter((p) => p.tipo === t)]).filter((g) => g[2].length);
  const sugestao = s.sugestao ? `<section class="grupo sugestao"><h3>Seu ciclo parece ser de ${cicloTxt(s.sugestao)}</h3><p>Hoje o app usa ${cicloTxt(s.ciclo)}. Pelas carinhas, você acorda melhor em múltiplos de ${cicloTxt(s.sugestao)}. As noites já registradas não mudam.</p><div class="botoes"><button type="button" class="bt nao">Manter ${cicloTxt(s.ciclo)}</button><button type="button" class="bt forte sim">Usar ${cicloTxt(s.sugestao)}</button></div></section>` : '';
  raiz.innerHTML = `<div class="rolo cabe"><div class="coluna"><h1 class="titulo">Padrões</h1>
    ${falta > 0 ? `<section class="grupo comeco"><h3>${k ? `${falta === 1 ? 'Falta 1 noite' : `Faltam ${falta} noites`} para os primeiros padrões` : 'Os padrões aparecem com o uso'}</h3><p>${k ? 'Com 7 noites o app já olha seus horários. As comparações, como noite com e sem café, pedem mais: umas 20 ou 30, com e sem.' : 'Depois de 7 noites o app começa a mostrar o que faz você acordar bem e o que atrapalha.'}</p><div class="passos" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<i class="${i < k ? 'sim' : ''}"></i>`).join('')}</div></section>${k ? historico(noites) : ''}`
      : htmlSegmento(VISTAS, 'vista-padroes') + '<div id="vista-padroes" role="tabpanel"></div>'}</div></div>`;
  if (falta > 0) desenhar(raiz, noites);
  else segmento(raiz, VISTAS, 'vista-padroes', est, (v, qual) => { v.onclick = null; v.className = qual; if (qual === 'achados') achados(v, grupos, sugestao); else { v.innerHTML = historico(noites); desenhar(v, noites); } });
  raiz.onclick = (e) => { if (e.target.closest('.sugestao .sim')) ajustarCiclo(s.sugestao); else if (e.target.closest('.sugestao .nao')) ajustarCiclo(0); };
}
