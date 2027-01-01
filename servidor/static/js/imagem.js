/* Imagens: leva um desenho da pagina para uma foto, guarda ou compartilha, e a folha que monta a imagem de um jarro completo. */
import { $, Mola, aviso, el, folha, ic, reduz } from './nucleo.js';
import { terrario } from './jardim.js';
import { FORMATOS, FUNDOS, fundo } from './fundos.js';

/* a foto nao enxerga o estilo do app: cada peca recebe a cor ja calculada. `dentro` limita isso ao que depende do estilo (os fundos ja tem cor propria) */
const PECAS = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'filter', 'font-size', 'font-weight', 'letter-spacing', 'text-anchor', 'stop-color', 'stop-opacity'];
export async function fotografar(svg, L, A, dentro) {
  const c = svg.cloneNode(true), q = (x) => (dentro ? [...x.querySelectorAll(`${dentro},${dentro} *`)] : [x, ...x.querySelectorAll('*')]), a = q(svg), b = q(c);
  a.forEach((x, i) => { const e = getComputedStyle(x); b[i].setAttribute('style', PECAS.map((p) => `${p}:${e.getPropertyValue(p)}`).join(';') + (x.tagName === 'text' ? ';font-family:system-ui,sans-serif' : '')); });
  c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', L); c.setAttribute('height', A);
  const foto = new Image(); foto.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c)); await foto.decode(); return foto;
}
export const emPng = (q) => new Promise((ok, nao) => q.toBlob((x) => (x ? ok(x) : nao(new Error('sem imagem'))), 'image/png'));
export const noCelular = (arq) => matchMedia('(pointer:coarse)').matches && !!navigator.canShare?.({ files: [arq] });
/* o link nasce no proprio documento: o de el() vem de um <template>, e clicar nele nao baixa nada */
export function baixar(arq) { const a = document.createElement('a'); a.download = arq.name; a.href = URL.createObjectURL(arq); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); aviso('Imagem guardada nos downloads.'); }
/* se o navegador achar que o toque ja passou (aparelho lento), guarda em vez de falhar */
export async function compartilhar(arq) { try { await navigator.share({ files: [arq] }); } catch (x) { if (x.name === 'NotAllowedError') baixar(arq); else if (x.name !== 'AbortError') throw x; } }

/* ---------------- imagem de um jarro completo */
const escolha = { fundo: 'serra', formato: 'retrato', texto: true };      // vale ate fechar o app
export function cartaz({ fundo: id, formato, texto }, j, nome, datas) {
  const c = FUNDOS.find((x) => x.id === id), [, L, A, larg, apoio, y] = FORMATOS[formato], k = larg / 390;
  const jarro = terrario([], { atual: 3, total: 1 }, { etiqueta: false, cheio: j.mudas }).replace(/^<svg class="terrario"/, `<g class="jarro" data-tema="terrario" data-luz="${c.luz}" transform="translate(${(L - larg) / 2} ${apoio - 341 * k}) scale(${k})"`).replace(/<\/svg>\s*$/, '</g>');
  const vidro = c.luz === 'dia' ? jarro.replace('style="', 'style="--contorno:#1e2b2544;') : jarro;      // contorno mais firme: ha fundo claro atras do vidro
  const linha = (t, dy, tam, peso, cor) => `<text x="${L / 2}" y="${y + dy}" text-anchor="middle" font-size="${tam}" font-weight="${peso}" fill="${cor}" font-family="system-ui,sans-serif">${t}</text>`;
  return `<svg class="cartaz" viewBox="0 0 ${L} ${A}" style="aspect-ratio:${L}/${A}" role="img" aria-label="${nome}, fundo ${c.nome}">${fundo(id, L, A, apoio)}${vidro}${texto ? linha(nome, 0, 76, 740, c.txt) + linha(datas, 62, 38, 500, c.sub) : ''}</svg>`;
}
export function folhaImagem(j, numero, datas) {
  const nome = `Jarro ${numero}`, radio = (on) => `type="button" role="radio" aria-checked="${on}"`;
  const c = el(`<div class="pilha imagem"><div class="previa"></div>
    <div class="fundos" role="radiogroup" aria-label="Fundo">${FUNDOS.map((x) => `<button ${radio(x.id === escolha.fundo)} data-f="${x.id}"><svg viewBox="0 0 1080 1080" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${fundo(x.id, 1080, 1080, 830)}</svg>${x.nome}</button>`).join('')}</div>
    <div class="opcoes tres" role="radiogroup" aria-label="Formato">${Object.entries(FORMATOS).map(([id, x]) => `<button ${radio(id === escolha.formato)} data-m="${id}"><b>${x[0]}</b></button>`).join('')}</div>
    <label class="chave"><span>Escrever o número e as datas</span><input type="checkbox" role="switch" ${escolha.texto ? 'checked' : ''}></label>
    <div class="botoes"><button type="button" class="bt forte guarda">Guardar</button><button type="button" class="bt manda" hidden>Compartilhar</button></div></div>`);
  const p = $('.previa', c);
  const mostra = () => {                        // a nova entra por cima da antiga; trocar depressa nao espera nada
    const s = el(cartaz(escolha, j, nome, datas)), velhas = [...p.children]; p.append(s); for (const v of velhas) v.setAttribute('aria-hidden', 'true');
    if (!velhas.length || reduz()) { velhas.forEach((v) => v.remove()); return; }
    const m = new Mola(0, (x) => { s.style.opacity = x; for (const v of velhas) v.style.opacity = 1 - x; }); m.fn(0); m.ir(1, { resposta: 0.28 }).then(() => velhas.forEach((v) => v.remove()));
  };
  const liga = (onde, chave, dado) => { $(onde, c).onclick = (e) => { const b = e.target.closest('button'); if (!b || b.dataset[dado] === escolha[chave]) return; for (const q of $(onde, c).children) q.setAttribute('aria-checked', String(q === b)); escolha[chave] = b.dataset[dado]; mostra(); }; };
  liga('.fundos', 'fundo', 'f'); liga('.opcoes', 'formato', 'm'); $('input', c).onchange = (e) => { escolha.texto = e.target.checked; mostra(); };
  const faz = (sai) => async () => {
    const bs = c.querySelectorAll('.botoes .bt'); bs.forEach((b) => { b.disabled = true; });
    try {
      const [, L, A] = FORMATOS[escolha.formato], q = document.createElement('canvas'); q.width = L; q.height = A;
      q.getContext('2d').drawImage(await fotografar(p.lastElementChild, L, A, '.jarro'), 0, 0, L, A);
      await sai(new File([await emPng(q)], `jarro-${numero}-${escolha.fundo}-${escolha.formato}.png`, { type: 'image/png' }));
    } catch { aviso('Não consegui montar a imagem neste navegador.'); } finally { bs.forEach((b) => { b.disabled = false; }); }
  };
  $('.guarda', c).onclick = faz(baixar); $('.manda', c).onclick = faz(compartilhar); $('.manda', c).hidden = !noCelular(new File([''], 'a.png', { type: 'image/png' }));
  mostra(); return folha({ titulo: `Imagem do ${nome.toLowerCase()}`, corpo: c, classe: 'alta' });
}
