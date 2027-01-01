/* Cenarios para a imagem de um jarro. Cada um desenha em qualquer tamanho (L x A) e deixa um apoio para o jarro na altura `b`.
   Mesmo estilo do terrario: formas chapadas, tres tons, luz de cima. Tudo desenhado por codigo; nada vem de foto.
   luz = como o vidro aparece (dia ou noite); txt e sub = cores do nome e das datas, que ficam embaixo do jarro, sobre o apoio. */
import { sorte } from './arranjo.js';
import { desenhar, lente, n1 as f } from './plantas.js';

const P = (d, c, o) => `<path d="${d}" fill="${c}"${o ? ` fill-opacity="${o}"` : ''}/>`, R = (x, y, l, a, c, q = 0) => `<rect x="${f(x)}" y="${f(y)}" width="${f(l)}" height="${f(a)}" rx="${q}" fill="${c}"/>`, C = (x, y, r, c, o) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}"${o ? ` fill-opacity="${o}"` : ''}/>`;
const ceu = (id, L, A, cores) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${cores.map(([q, c]) => `<stop offset="${q}" stop-color="${c}"/>`).join('')}</linearGradient></defs><rect width="${L}" height="${A}" fill="url(#${id})"/>`;
/* morro: uma linha de ondas somadas, fechada embaixo */
const morro = (L, A, y, alt, r, c) => { const a = r() * 6, b = r() * 6, k = 1.4 + r(), m = 3.2 + r() * 1.6; let d = `M0 ${A}`; for (let x = 0; x <= L; x += L / 54) d += `L${f(x)} ${f(y - alt * (0.6 * Math.sin((x / L) * k * 3.1 + a) + 0.3 * Math.sin((x / L) * m * 3.1 + b)))}`; return P(d + `L${L} ${A}z`, c); };
const nuvem = (x, y, t) => { let d = ''; for (const [a, b, q] of [[-1.25, 0.1, 0.5], [-0.6, -0.25, 0.72], [0.15, -0.5, 0.9], [0.85, -0.12, 0.66], [1.4, 0.14, 0.44]]) d += `M${f(x + a * t - q * t)} ${f(y + b * t)}a${f(q * t)} ${f(q * t)} 0 1 1 ${f(2 * q * t)} 0a${f(q * t)} ${f(q * t)} 0 1 1 ${f(-2 * q * t)} 0z`; return d; };
const nuvens = (l, cor, luz, oc) => P(l.map(([x, y, t]) => nuvem(x, y, t)).join(''), cor, oc) + P(l.map(([x, y, t]) => nuvem(x - t * 0.1, y - t * 0.16, t * 0.82)).join(''), luz, oc);
const estrelas = (L, a, n, r) => { let d = '', e = ''; for (let i = 0; i < n; i++) { const x = r() * L, y = r() ** 1.4 * a, q = 1.2 + r() * 2.6; if (i % 9) d += `M${f(x - q)} ${f(y)}a${f(q)} ${f(q)} 0 1 1 ${f(2 * q)} 0a${f(q)} ${f(q)} 0 1 1 ${f(-2 * q)} 0z`; else { const t = 9 + r() * 7; e += `M${f(x)} ${f(y - t)}Q${f(x)} ${f(y)} ${f(x + t)} ${f(y)}Q${f(x)} ${f(y)} ${f(x)} ${f(y + t)}Q${f(x)} ${f(y)} ${f(x - t)} ${f(y)}Q${f(x)} ${f(y)} ${f(x)} ${f(y - t)}z`; } } return P(d, '#dfe7ff', 0.85) + P(e, '#fff3cf'); };
const capim = (L, y, n, r, c, alt = 34) => { let d = ''; for (let i = 0; i < n; i++) { const x = r() * L; for (const g of [-22, 0, 20]) d += lente(x, y + r() * 16, g + r() * 14 - 7, alt * (0.6 + r() * 0.6), 3.4, 0.8); } return P(d, c); };
const tabua = (L, A, y, [a, b, c, d]) => { let v = ''; const r = sorte('tabua'); for (let i = 0; i < 15; i++) { const x = r() * L, q = y + 34 + r() * (A - y - 34), l = 120 + r() * 260; v += `M${f(x)} ${f(q)}q${f(l / 2)} ${f(-7 + r() * 14)} ${f(l)} 0q${f(-l / 2)} ${f(5 + r() * 5)} ${f(-l)} 0z`; } return R(0, y, L, A - y, a) + R(0, y, L, 12, b) + R(0, y + 12, L, 5, d) + P(v, c); };
const folhona = (x, y, g, t, [a, b, c]) => { let n = ''; for (const q of [0.24, 0.4, 0.56, 0.72]) for (const s of [-1, 1]) { const k = ((g - 90) * Math.PI) / 180; n += lente(x + Math.cos(k) * t * q, y + Math.sin(k) * t * q, g + s * 46, t * 0.3 * Math.sin(Math.PI * (0.2 + q * 0.8)), t * 0.012); } return P(lente(x, y, g, t, t * 0.42, 0.45), a) + P(lente(x, y, g - 1.5, t * 0.97, t * 0.2, 0.42), b) + P(lente(x, y, g, t * 0.95, t * 0.018, 0.4) + n, c); };
const araucaria = (x, y, t) => `M${f(x - t * 0.02)} ${f(y)}V${f(y - t * 0.9)}h${f(t * 0.04)}V${f(y)}z` + [[0.5, 0.34], [0.66, 0.42], [0.82, 0.36], [0.95, 0.2]].map(([h, l]) => `M${f(x - t * l)} ${f(y - t * h)}Q${f(x)} ${f(y - t * h + t * 0.14)} ${f(x + t * l)} ${f(y - t * h)}Q${f(x + t * l * 0.7)} ${f(y - t * h - t * 0.07)} ${f(x)} ${f(y - t * h + t * 0.02)}Q${f(x - t * l * 0.7)} ${f(y - t * h - t * 0.07)} ${f(x - t * l)} ${f(y - t * h)}z`).join('');

const CENAS = {
  liso: (L, A, b) => R(0, 0, L, A, '#dbe6d6') + C(L / 2, b - L * 0.42, L * 0.46, '#cbdbc5') + C(L / 2, b - L * 0.42, L * 0.34, '#d6e3d0') + R(0, b - 18, L, A, '#c3d4bc') + R(0, b - 18, L, 8, '#eef4ea'),
  serra(L, A, b, id, r) {
    const h = b - A * 0.02; return ceu(id, L, A, [[0, '#f6cfae'], [0.34, '#fae3c6'], [0.62, '#fdf1de']]) + C(L * 0.74, h - L * 0.62, 128, '#fff6e2', 0.5) + C(L * 0.74, h - L * 0.62, 88, '#fffaf0') +
      nuvens([[L * 0.22, h - L * 0.86, 62], [L * 0.55, h - L * 1.02, 40]], '#f3c9ae', '#fdeedd', 0.75) + morro(L, A, h - 400, 120, r, '#d9c3c0') + morro(L, A, h - 300, 110, r, '#b3b6b8') + morro(L, A, h - 195, 84, r, '#85a09c') +
      P(araucaria(L * 0.09, h - 150, 190) + araucaria(L * 0.2, h - 130, 130) + araucaria(L * 0.93, h - 140, 215) + araucaria(L * 0.83, h - 120, 140), '#527a72') + morro(L, A, h - 110, 46, r, '#527a72') + morro(L, A, b - 34, 14, r, '#3d6150') + capim(L, b - 30, 46, r, '#5f8a63') + P(`M0 ${f(b + 46)}Q${L / 2} ${f(b - 4)} ${L} ${f(b + 46)}V${A}H0z`, '#345647');
  },
  noite(L, A, b, id, r) {
    const x = L * 0.2, y = b - L * 0.92; return ceu(id, L, A, [[0, '#0b1430'], [0.5, '#1b2f5c'], [0.8, '#3d5484']]) + estrelas(L, b - 260, Math.round(A / 9), r) +
      C(x, y, 150, '#f6e9bd', 0.08) + C(x, y, 78, '#f7ecc6') + C(x - 22, y - 16, 15, '#e5d6a6') + C(x + 20, y + 22, 20, '#e5d6a6') + C(x + 24, y - 30, 9, '#e5d6a6') + C(x - 14, y + 34, 8, '#e5d6a6') +
      morro(L, A, b - 250, 110, r, '#2a3f6b') + morro(L, A, b - 150, 76, r, '#1d2f50') + P(araucaria(L * 0.08, b - 70, 230) + araucaria(L * 0.92, b - 60, 260) + araucaria(L * 0.8, b - 70, 150), '#15233c') + morro(L, A, b - 60, 30, r, '#15233c') + capim(L, b - 22, 54, r, '#22405a', 42) + P(`M0 ${f(b + 30)}Q${L / 2} ${f(b - 20)} ${L} ${f(b + 30)}V${A}H0z`, '#101b30') +
      Array.from({ length: 15 }, () => { const a = r() * L, q = b - 20 - r() * 330; return C(a, q, 17, '#ffd978', 0.16) + C(a, q, 5, '#ffe9a8'); }).join('');
  },
  poente(L, A, b, id, r) {
    const h = b - 190, x = L * 0.5, y = h - 130; let o = ''; for (const [q, c] of [[1.15, '#e2725b'], [0.92, '#ea8a5e'], [0.7, '#f2a364'], [0.5, '#f8bd73']]) o += C(x, y, L * q * 0.72, c);
    let g = '', e = ''; for (let i = 0; i < 9; i++) { const q = h + 12 + i * 19, l = 70 + i * 34; g += R(x - l / 2 + Math.sin(i * 2) * 26, q, l, 7, '#fbd28c', 4); } for (let i = 0; i < 16; i++) e += R(r() * L, h + 14 + r() * 165, 60 + r() * 110, 5, '#a65a70', 3);
    return R(0, 0, L, A, '#c95d5c') + o + C(x, y, L * 0.25, '#ffe3a3') + P(`M0 ${h}V${h - 46}Q${L * 0.1} ${h - 120} ${L * 0.24} ${h - 30}L${L * 0.3} ${h}zM${L} ${h}V${h - 90}Q${L * 0.88} ${h - 150} ${L * 0.76} ${h - 36}L${L * 0.68} ${h}z`, '#7c3f5c') + R(0, h, L, A - h, '#8c4a68') + e + g +
      P(`M0 ${f(b - 26)}Q${L * 0.3} ${f(b - 62)} ${L * 0.62} ${f(b - 34)}T${L} ${f(b - 44)}V${A}H0z`, '#f6dcb4') + P(`M0 ${f(b - 12)}Q${L * 0.3} ${f(b - 48)} ${L * 0.62} ${f(b - 20)}T${L} ${f(b - 30)}V${A}H0z`, '#e5b985') + P(Array.from({ length: 70 }, () => { const a = r() * L, q = b + 10 + r() * (A - b); return `M${f(a)} ${f(q)}h${f(4 + r() * 8)}v4h-6z`; }).join(''), '#cf9d6a');
  },
  janela(L, A, b, id, r) {
    const m = L * 0.13, t = Math.max(60, b - L * 1.06), w = L - 2 * m, h = b - 150 - t, x = m, mx = L / 2; let c = '';
    for (const s of [0, 1]) { const q = (v) => (s ? L - v : v); for (let i = 0; i < 4; i++) c += P(`M${f(q(i * 42 - 10))} ${f(t - 52)}H${f(q(i * 42 + 46))}Q${f(q(i * 34 + 62))} ${f(t + h * 0.55)} ${f(q(i * 30 + 26))} ${f(b - 60)}H${f(q(i * 30 - 22))}Q${f(q(i * 30 + 6))} ${f(t + h * 0.5)} ${f(q(i * 42 - 10))} ${f(t - 52)}z`, ['#f4e9d8', '#e6d6bf', '#f4e9d8', '#dcc9ae'][i]); }
    return R(0, 0, L, A, '#d9b99b') + P(`M0 0H${L}V${f(t * 0.3)}H0z`, '#cfab8b') + R(x - 24, t - 24, w + 48, h + 48, '#b98a63', 14) + R(x - 14, t - 14, w + 28, h + 28, '#f8f1e6', 10) +
      `<svg x="${f(x)}" y="${f(t)}" width="${f(w)}" height="${f(h)}" viewBox="0 0 ${f(w)} ${f(h)}">${ceu(id, w, h, [[0, '#9fd0e4'], [0.8, '#e3f1ea']])}${nuvens([[w * 0.24, h * 0.24, 50], [w * 0.74, h * 0.15, 62]], '#cfe6ec', '#ffffff')}${morro(w, h, h * 0.72, 60, r, '#a9cbb0')}${morro(w, h, h * 0.84, 44, r, '#7fae8a')}</svg>` +
      R(mx - 8, t, 16, h, '#f8f1e6') + R(x, t + h * 0.46, w, 14, '#f8f1e6') + R(0, t - 62, L, 18, '#8f6242', 9) + c + tabua(L, A, b - 70, ['#8f5d38', '#bd8657', '#80522f', '#704627']) +
      R(L * 0.79, b - 112, 190, 34, '#5f8a7a', 6) + R(L * 0.81, b - 142, 160, 31, '#d98b6a', 6) + R(L * 0.8, b - 104, 150, 6, '#e9dfc8') + R(L * 0.82, b - 135, 120, 5, '#f4e6d2');
  },
  mata(L, A, b, id, r) {
    const V = [['#2f6b50', '#438662', '#6aa67a'], ['#23583f', '#357350', '#5b9a6a'], ['#4c7f43', '#659a50', '#93be6d']], l = []; const k = Math.round(A / 190);
    for (let i = 0; i <= k; i++) for (const s of [0, 1]) { const y = (i / k) * (b - 40) + (s ? 40 : 0); l.push([s ? L + 50 : -50, y, (s ? -1 : 1) * (62 + r() * 44), 330 + r() * 130, V[(i + s) % 3]]); }
    return ceu(id, L, A, [[0, '#cfe6b8'], [0.45, '#8dbd8d'], [1, '#2c5f49']]) + P(`M${L * 0.3} 0L${L * 0.02} ${b}H${L * 0.26}L${L * 0.42} 0zM${L * 0.56} 0L${L * 0.46} ${b}H${L * 0.74}L${L * 0.68} 0zM${L * 0.8} 0L${L * 0.86} ${b}H${L}V${b * 0.7}L${L * 0.9} 0z`, '#f4fbd6', 0.22) +
      P([0.1, 0.24, 0.79, 0.93].map((x, i) => `M${f(L * x - 22)} 0H${f(L * x + 16 + i * 3)}Q${f(L * x + 12)} ${b * 0.6} ${f(L * x + 34)} ${b}H${f(L * x - 40)}Q${f(L * x - 16)} ${b * 0.6} ${f(L * x - 22)} 0z`).join(''), '#5f8f6c', 0.7) + morro(L, A, b - 90, 40, r, '#3f7654') +
      l.map((q) => folhona(...q)).join('') + folhona(L * 0.1, -70, 158, 330, V[2]) + folhona(L * 0.5, -120, 176, 260, V[0]) + folhona(L * 0.9, -70, 204, 340, V[1]) + P(`M0 ${f(b - 20)}Q${L / 2} ${f(b - 62)} ${L} ${f(b - 20)}V${A}H0z`, '#3d6b41') + capim(L, b - 30, 60, r, '#6d9c55', 38) + P(`M0 ${f(b + 24)}Q${L / 2} ${f(b - 24)} ${L} ${f(b + 24)}V${A}H0z`, '#284d33');
  },
  nuvens(L, A, b, id, r) {
    const l = []; for (let y = 120; y < b - 260; y += 210) l.push([r() * L, y + r() * 60, 44 + r() * 46]); const base = (y, t, n) => Array.from({ length: n }, (_, i) => [(i / (n - 1)) * L, y + Math.sin(i * 2.4) * t * 0.24, t * (0.82 + r() * 0.4)]);
    return ceu(id, L, A, [[0, '#6fa8dc'], [0.55, '#b5d8f0'], [1, '#f6e3ea']]) + nuvens(l, '#cfe4f4', '#f3f9fd', 0.85) + nuvens(base(b - 40, 128, 6), '#c3d6ec', '#dfeaf6') + nuvens(base(b + 60, 150, 5), '#d3e0f1', '#ffffff') + P(`M0 ${f(b + 24)}Q${L / 2} ${f(b - 16)} ${L} ${f(b + 24)}V${A}H0z`, '#ffffff');
  },
  estampa(L, A, b, id, r) {
    const q = ['heliconia', 'calateia', 'cattleya', 'guaimbe', 'maracuja', 'samambaiacu', 'acucena', 'capimdourado', 'caliandra', 'imperial'], t = ['#e3cfb0', '#ecdcc2', '#d8c19e']; let g = '', i = 0;
    const moldes = q.map((e) => `<g id="${id}${e}">${desenhar(e, sorte('molde ' + e), 150, t, () => t[1])}</g>`).join('');      // cada planta desenhada uma vez e repetida
    for (let y = 150; y < b + 120; y += 200, i++) for (let x = (i % 2 ? 0 : 100) - 40; x < L + 80; x += 200) { const e = q[(i * 3 + Math.round(x / 200) * 7) % q.length]; g += `<use href="#${id}${e}" transform="translate(${f(x)} ${y}) rotate(${f(r() * 16 - 8)})"/>`; }
    return R(0, 0, L, A, '#f5ead6') + `<defs>${moldes}</defs>` + g + tabua(L, A, b - 54, ['#8d5f40', '#b98560', '#7d5236', '#6b4630']);
  },
};
export const FUNDOS = [['serra', 'Serra', 'dia', '#f4f8ee', '#bcd3c2'], ['noite', 'Noite', 'noite', '#f5f1dc', '#a9b8d6'], ['poente', 'Poente', 'dia', '#4f2a35', '#6b3c34'], ['janela', 'Janela', 'dia', '#fff6ea', '#fbe6cf'], ['mata', 'Mata', 'dia', '#f2f8e6', '#b3d0a8'], ['nuvens', 'Nuvens', 'dia', '#33507a', '#557099'], ['estampa', 'Estampa', 'dia', '#fdf3e6', '#fdefdd'], ['liso', 'Liso', 'dia', '#1e2b25', '#42574c']].map(([id, nome, luz, txt, sub]) => ({ id, nome, luz, txt, sub }));
/* formato -> [nome, largura, altura, largura do jarro, altura do apoio, altura do nome] */
export const FORMATOS = { retrato: ['Retrato', 1080, 1350, 880, 1040, 1188], quadrado: ['Quadrado', 1080, 1080, 740, 830, 956], parede: ['Papel de parede', 1080, 2400, 940, 1640, 1802] };
let conta = 0;
export const fundo = (id, L, A, b) => CENAS[id](L, A, b, 'f' + ++conta, sorte('cena ' + id));
