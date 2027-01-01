/* Resumo do mes (contas no servidor, terrario desenhado aqui) e diario de sonhos. */
import { $, S, api, aviso, el, esc, ic } from './nucleo.js';
import { COR_TXT, diaTxt, duracao, hora, mesTxt, principais, sequencia, somaDias } from './sono.js';
import { jardins, raridades, terrario } from './jardim.js';
import { NOMES, cara } from './caras.js';
import { folhaDia } from './calendario.js';
import { selo } from './dormir.js';

const doMes = (mes) => mesTxt(+mes.slice(0, 4), +mes.slice(5) - 1), soMes = (mes) => doMes(mes).split(' ')[0];
const mesAntes = (mes) => somaDias(mes + '-01', -1).slice(0, 7);
const relogio = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
const numero = (x) => String(x).replace('.', ',');
const barra = (volta, titulo) => `<header class="barra vidro"><a class="redondo" href="${volta}" aria-label="Voltar">${ic('volta')}</a><h1>${titulo}</h1><span></span></header>`;
export const MIN_NOITES = 3;                   // com menos que isso o mes ainda nao diz nada

/* aviso dos primeiros dias do mes: o do mes passado esta pronto e ainda nao foi aberto */
export function resumoNovo() {
  const s = S.sono, mes = mesAntes(s.hoje.slice(0, 7)); let visto = ''; try { visto = localStorage.getItem('sl-resumo') || ''; } catch { /* sem memoria no navegador */ }
  return +s.hoje.slice(8) <= 7 && visto < mes && [...principais(s.noites).keys()].filter((d) => d.startsWith(mes)).length >= 7 ? { mes, nome: soMes(mes) } : null;
}

export async function telaResumo(raiz) {
  const mes = location.hash.split('/')[2] || S.sono.hoje.slice(0, 7);
  raiz.innerHTML = `${barra('#/calendario', 'Resumo')}<div class="rolo com-barra"><div class="coluna"><p class="dica livre">Somando o mês...</p></div></div>`;
  let r; try { r = await api('GET', '/api/resumo/' + mes); } catch (e) { $('.coluna', raiz).innerHTML = `<div class="vazio"><h2>${esc(doMes(mes))}</h2><p>${esc(e.message)}</p><button type="button" class="bt">Tentar de novo</button></div>`; $('.vazio .bt', raiz).onclick = () => telaResumo(raiz); return; }
  if (!location.hash.startsWith('#/resumo')) return;
  const atual = mes === S.sono.hoje.slice(0, 7); if (!atual) try { if (mes > (localStorage.getItem('sl-resumo') || '')) localStorage.setItem('sl-resumo', mes); } catch { /* so conveniencia */ }
  const ate = S.sono.noites.filter((n) => n.day.slice(0, 7) <= mes), fimDoMes = atual ? S.sono.hoje : ate.map((n) => n.day).sort().at(-1), seq = sequencia(ate, fimDoMes);
  const cheio = jardins(ate).cheios.filter((j) => j.dia.startsWith(mes)).at(-1);      // completou um jarro no mes: e ele que aparece
  const raras = raridades(ate).filter((x) => x.dia?.startsWith(mes)), dif = r.antes === null ? 0 : r.sono - r.antes;
  const li = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`, n = principais(S.sono.noites).get(r.melhor);
  $('.coluna', raiz).innerHTML = `<h2 class="titulo mes-titulo">${doMes(mes)[0].toUpperCase() + doMes(mes).slice(1)}</h2>${atual ? '<p class="dica ate-agora">O mês ainda não acabou: estes são os números até agora.</p>' : ''}
    <div class="vidraria">${cheio ? terrario([], seq, { etiqueta: false, cheio: cheio.mudas }) : terrario(ate, seq)}</div>${cheio ? '<p class="dica centro-solto">O jarro que você completou neste mês.</p>' : ''}
    <p class="destaque"><b>${duracao(r.sono)}</b> de sono por noite, em média${r.antes === null ? '' : Math.abs(dif) < 10 ? `, igual a ${soMes(mesAntes(mes))}` : `. ${duracao(Math.abs(dif))} a ${dif > 0 ? 'mais' : 'menos'} que em ${soMes(mesAntes(mes))}`}.</p>
    <div class="cores-mes" role="img" aria-label="${r.cores.verde} verdes, ${r.cores.amarelo} amarelas, ${r.cores.vermelho} vermelhas">${['verde', 'amarelo', 'vermelho'].filter((k) => r.cores[k]).map((k) => `<span class="${k}" style="flex:${r.cores[k]}">${selo(k)}<b>${r.cores[k]}</b></span>`).join('')}</div>
    <h2>Melhor noite</h2><section class="grupo"><button type="button" class="linha melhor">${cara(n.face)}<span><b>${diaTxt(r.melhor)}</b><small>${COR_TXT[n.cor]}, ${duracao(n.wake - n.bed)} na cama. Acordou: ${NOMES[n.face].toLowerCase()}.</small></span>${ic('dir')}</button></section>
    <h2>O que mais atrapalhou</h2><section class="grupo achados"><article><h3>${r.atrapalhou ? esc(r.atrapalhou.titulo) : 'Nada se destacou'}</h3><p>${r.atrapalhou ? esc(r.atrapalhou.texto) : r.noites < 10 ? 'Com mais noites registradas dá para comparar.' : 'Nenhuma diferença foi grande o bastante para apontar.'}</p></article></section>
    <h2>Em números</h2><section class="grupo"><dl class="ficha">${li('Noites registradas', r.noites)}${li('Noites boas', r.boas)}${li('Maior sequência do mês', r.seguidas)}${li('Hora média de deitar', relogio(r.deitar))}${li('Como acordou, de 1 a 5', numero(r.nota))}${r.cochilos ? li('Cochilos', r.cochilos) : ''}${r.sonhos ? li('Sonhos anotados', r.sonhos) : ''}${raras.map((x) => li('Raridade nova', x.nome)).join('')}</dl></section>
    <button type="button" class="bt forte guardar">Guardar imagem do terrário</button><p class="dica centro-solto">A imagem leva só o mês, o terrário e o número de noites boas.</p>`;
  $('.melhor', raiz).onclick = () => folhaDia(r.melhor);
  $('.guardar', raiz).onclick = async (e) => { const b = e.currentTarget; b.disabled = true; try { await guardarImagem($('.terrario', raiz), mes, r.boas); } catch (x) { if (x.name !== 'AbortError') aviso('Não consegui montar a imagem neste navegador.'); } finally { b.disabled = false; } };
}

/* leva o desenho da pagina para uma foto: cada peca recebe a cor ja calculada, porque a foto nao enxerga o estilo do app */
const PECAS = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'filter', 'font-size', 'font-weight', 'letter-spacing', 'text-anchor', 'stop-color', 'stop-opacity'];
export async function pintar(svg, mes, boas) {
  const c = svg.cloneNode(true), a = [svg, ...svg.querySelectorAll('*')], b = [c, ...c.querySelectorAll('*')];
  a.forEach((x, i) => { const e = getComputedStyle(x); b[i].setAttribute('style', PECAS.map((p) => `${p}:${e.getPropertyValue(p)}`).join(';') + (x.tagName === 'text' ? ';font-family:system-ui,sans-serif' : '')); });
  c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', 1560); c.setAttribute('height', 1424);
  const foto = new Image(); foto.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c)); await foto.decode();
  const q = document.createElement('canvas'), g = q.getContext('2d'), cor = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim(); q.width = 1080; q.height = 1350;
  g.fillStyle = cor('--fundo'); g.fillRect(0, 0, 1080, 1350); g.drawImage(foto, 60, 90, 960, 876);
  const t = doMes(mes), fonte = getComputedStyle(document.body).fontFamily; g.textAlign = 'center';
  g.fillStyle = cor('--texto'); g.font = `740 84px ${fonte}`; g.fillText(t[0].toUpperCase() + t.slice(1), 540, 1120, 960);
  g.fillStyle = cor('--texto2'); g.font = `500 44px ${fonte}`; g.fillText(`${boas} ${boas === 1 ? 'noite boa' : 'noites boas'}`, 540, 1194); g.font = `600 32px ${fonte}`; g.fillText('Sleeptarium', 540, 1290);
  return new Promise((ok, nao) => q.toBlob((x) => (x ? ok(x) : nao(new Error('sem imagem'))), 'image/png'));
}
async function guardarImagem(svg, mes, boas) {
  const arq = new File([await pintar(svg, mes, boas)], `terrario-${mes}.png`, { type: 'image/png' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [arq] })) { await navigator.share({ files: [arq] }); return; }
  const a = el(`<a download="${arq.name}"></a>`); a.href = URL.createObjectURL(arq); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); aviso('Imagem guardada nos downloads.');
}

/* ---------------- diario de sonhos: so a propria pessoa ve */
export const sonhos = () => S.sono.noites.filter((n) => n.dream).sort((a, b) => (a.wake < b.wake ? 1 : -1));
export function telaSonhos(raiz) {
  const l = sonhos(), g = new Map(); for (const n of l) { const m = n.day.slice(0, 7); g.set(m, [...(g.get(m) || []), n]); }
  raiz.innerHTML = `${barra('#/calendario', 'Sonhos')}<div class="rolo com-barra"><div class="coluna">${l.length ? [...g].map(([m, ns]) => `<h2>${doMes(m)[0].toUpperCase() + doMes(m).slice(1)}</h2><section class="grupo">${ns.map((n) => `<button type="button" class="sonho" data-dia="${n.day}"><small>${diaTxt(n.day, S.sono.hoje)}, acordou às ${hora(n.wake)}</small><span>${esc(n.dream)}</span></button>`).join('')}</section>`).join('') : '<div class="vazio"><h2>Nenhum sonho ainda</h2><p>De manhã, ao marcar que acordou, toque em "Anotar um sonho".</p></div>'}<p class="dica livre">Só você vê os seus sonhos. Nem o administrador tem acesso pelo app.</p></div></div>`;
  $('.coluna', raiz).onclick = (e) => { const b = e.target.closest('.sonho'); if (b) folhaDia(b.dataset.dia); };
}
