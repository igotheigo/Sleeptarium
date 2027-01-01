/* A base do jarro: gramado de musgo, pedras de enfeite, terra com raizes, areia e pedras do fundo. E a mesma em todos os jarros e feita uma vez so.
   Quem manda na altura e `chao(x)` (arranjo.js): a borda de tras do gramado passa nela, e as plantas pisam de chao+3 a chao+26. Mudar o desenho
   aqui nao tira nenhuma planta do lugar. Formas chapadas, tres tons, luz de cima, e um caminho so por cor, para pesar pouco. */
import { chao, sorte } from './arranjo.js';
import { lente, n1 as f } from './plantas.js';

const r = sorte('solo'), so = (a, b) => a + r() * (b - a);
const juntos = {};
const poe = (cor, d) => { juntos[cor] = (juntos[cor] || '') + d; }, tira = (o) => { const h = Object.entries(o).map(([c, d]) => `<path d="${d}" fill="${c}"/>`).join(''); for (const k of Object.keys(o)) delete o[k]; return h; };
const faixa = (topo, baixo, a = 38, b = 352) => { let d = '', v = ''; for (let x = a; x <= b; x += 6) { d += `${d ? 'L' : 'M'}${x} ${f(topo(x))}`; v = `L${x} ${f(baixo(x))}` + v; } return d + v + 'z'; };
const oval = (x, y, a, b, g = 0) => { const c = Math.cos(g) * a, s = Math.sin(g) * a, q = f((g * 180) / Math.PI); return `M${f(x - c)} ${f(y - s)}a${f(a)} ${f(b)} ${q} 1 1 ${f(2 * c)} ${f(2 * s)}a${f(a)} ${f(b)} ${q} 1 1 ${f(-2 * c)} ${f(-2 * s)}z`; };
const almofada = (x, y, a, b) => `M${f(x - a)} ${f(y)}C${f(x - a)} ${f(y - b * 1.3)} ${f(x + a)} ${f(y - b * 1.3)} ${f(x + a)} ${f(y)}Q${f(x)} ${f(y + b * 0.35)} ${f(x - a)} ${f(y)}z`;
const pedra = (x, y, a, b, g, [e, m, c]) => { poe(e, oval(x, y, a, b, g)); poe(m, oval(x - a * 0.04, y - b * 0.13, a * 0.93, b * 0.84, g)); poe(c, oval(x - a * 0.2, y - b * 0.4, a * 0.5, b * 0.34, g)); };

const PEDRAS = [['#857a6c', '#a89c8a', '#c9bfad'], ['#6f6c69', '#8f8b86', '#b1ada6'], ['#96816a', '#bba488', '#d9c6aa'], ['#5f6a6b', '#7c8988', '#a0acaa']];
const MUSGO = { fundo: '#3c6440', escuro: '#456f42', meio: '#56844a', claro: '#6f9c55', luz: '#8cb566' };
const beira = (x) => chao(x) + 27 + 1.8 * Math.sin(x / 11) + 1.3 * Math.sin(x / 5.3 + 1);      // onde o gramado termina, na frente

/* ---------------- embaixo da terra */
function terra() {
  let h = `<path d="${faixa((x) => chao(x) + 12, () => 346)}" fill="#4d3527"/><path d="${faixa((x) => chao(x) + 20, (x) => beira(x) + 7 + 1.5 * Math.sin(x / 17))}" fill="#63452f"/>`;
  const areia = (x) => 306 + 3 * Math.sin(x / 33 + 0.6) + 1.2 * Math.sin(x / 12);
  h += `<path d="${faixa((x) => areia(x) - 5, () => 346)}" fill="#3a281f"/>`;
  for (let i = 0; i < 74; i++) { const x = so(56, 334), y = so(beira(x) + 6, areia(x) - 2); if (y < beira(x) + 5) continue; poe(i % 3 ? '#35241b' : '#7c5a40', oval(x, y, so(0.9, 2.3), so(0.8, 1.6), so(-0.5, 0.5))); }      // torroes
  for (const [x, y, a] of [[92, 303, 4.6], [158, 297, 3.8], [232, 295, 4.8], [283, 303, 3.6]]) pedra(x, y, a, a * 0.74, so(-0.4, 0.4), PEDRAS[Math.floor(x) % 4]);
  h += tira(juntos);
  let raiz = ''; for (const x0 of [80, 112, 139, 176, 203, 224, 257, 291, 313]) { let x = x0, y = beira(x0) - 2, d = `M${f(x)} ${f(y)}`; const q = so(-1, 1); for (let k = 0; k < 2; k++) { const a = x + q * so(2, 5) + so(-3, 3), b = y + so(5, 8); d += `Q${f(x + so(-4, 4))} ${f((y + b) / 2)} ${f(a)} ${f(b)}`; if (!k) d += `m0 0q${f(-q * 4)} 2 ${f(-q * 5)} ${f(so(4, 6))}m${f(q * 5)} ${f(-so(4, 6))}M${f(a)} ${f(b)}`; x = a; y = b; } raiz += d; }
  h += `<path d="${raiz}" stroke="#a98560" stroke-width="1" stroke-linecap="round" fill="none" opacity=".75"/>`;
  h += `<path d="${faixa(areia, (x) => areia(x) + 6.5 + Math.sin(x / 9))}" fill="#c0a06f"/><path d="${faixa(areia, (x) => areia(x) + 2.4)}" fill="#dabd8b"/>`;
  for (let i = 0; i < 46; i++) { const x = so(60, 330); poe(i % 2 ? '#9c7e53' : '#ecd6ab', oval(x, areia(x) + so(2.5, 6), 0.8, 0.7)); }
  h += tira(juntos) + `<path d="${faixa((x) => areia(x) + 6 + Math.sin(x / 9), () => 346)}" fill="#2a211c"/>`;
  /* pedras: das maiores para as menores, cada uma so onde cabe sem encostar nas outras */
  const ps = []; for (const [n, a, b] of [[260, 10.5, 13], [500, 7.5, 9.5], [900, 4.6, 6.4], [1500, 2.2, 3.4]]) for (let i = 0; i < n; i++) { const x = so(70, 320), w = so(a, b), z = w * so(0.66, 0.84), y = so(areia(x) + 7 + z * 0.9, 336); if (ps.every((p) => Math.hypot((p.x - x) / (p.w + w), (p.y - y) / (p.z + z)) > 1.02)) ps.push({ x, y, w, z }); }
  ps.forEach((p, i) => pedra(p.x, p.y, p.w, p.z, so(-0.16, 0.16), PEDRAS[Math.floor(r() * 4)]));
  return h + tira(juntos);
}
/* ---------------- o gramado */
function gramado() {
  const fila = (cor, sobe, passo, a, b, luz) => { for (let x = 42 + so(0, 6); x < 350; x += so(passo * 0.7, passo * 1.3)) { const w = so(a, a * 1.5), h = so(b, b * 1.5), y = chao(x) + sobe + so(-1, 1); poe(cor, almofada(x, y, w, h)); if (luz) poe(luz, almofada(x - w * 0.12, y - h * 0.34, w * 0.62, h * 0.52)); } };
  let h = ''; fila(MUSGO.fundo, 5, 13, 10, 6); h += tira(juntos);
  h += `<path d="${faixa((x) => chao(x) + 3, (x) => beira(x))}" fill="${MUSGO.meio}"/>`;
  fila(MUSGO.escuro, 8, 17, 9, 4.5, MUSGO.meio); h += tira(juntos);
  /* a beirada cai sobre a terra em gomos, com a sombra embaixo */
  let som = '', gomo = '', luz = ''; for (let x = 44; x < 350; x += so(7, 12)) { const w = so(6, 9.5), q = so(4, 8.5), y = beira(x) - 3; som += oval(x, y + 2.6, w, q); gomo += oval(x, y, w, q); luz += oval(x - w * 0.15, y - q * 0.3, w * 0.62, q * 0.46); }
  h = `<path d="${som}" fill="#2f2219"/><path d="${gomo}" fill="${MUSGO.escuro}"/>` + h + `<path d="${luz}" fill="${MUSGO.meio}"/>`;
  for (const [x, s, w, q] of [[74, 17, 20, 4], [128, 19, 24, 5], [192, 13, 30, 5], [246, 20, 26, 5], [306, 15, 22, 4], [162, 22, 16, 3], [222, 8, 18, 3]]) poe(MUSGO.claro, oval(x, chao(x) + s, w, q, -0.03));      // manchas de sol
  h += tira(juntos);
  for (let i = 0; i < 90; i++) { const x = so(56, 334), s = so(8, 25), t = so(2.2, 4); poe(s > 18 ? MUSGO.luz : i % 2 ? MUSGO.claro : MUSGO.escuro, lente(x, chao(x) + s, so(-28, 28), t, 0.7) + lente(x + 1.2, chao(x) + s, so(8, 46), t * 0.8, 0.6)); }
  return h + tira(juntos);
}
/* pedras de enfeite meio enterradas, longe do caracol (x 104) e do sapinho (x 288) */
function enfeite() {
  for (const [x, s, a, b, k] of [[146, 12, 12, 8.5, 1], [158, 15, 6.5, 4.6, 0], [240, 9, 9.5, 6.8, 3], [229, 12, 5, 3.6, 2], [66, 14, 8, 6, 2], [324, 13, 9, 6.5, 0], [196, 20, 4, 2.8, 2]]) { const y = chao(x) + s; poe(MUSGO.escuro, oval(x + 1, y + b * 0.62, a * 1.16, b * 0.4)); pedra(x, y, a, b, -0.08, PEDRAS[k]); }
  let h = tira(juntos);
  for (const [x, s, a, b] of [[146, 12, 12, 8.5], [240, 9, 9.5, 6.8], [66, 14, 8, 6]]) { const y = chao(x) + s - b * 0.52; poe(MUSGO.escuro, almofada(x - a * 0.1, y + 0.9, a * 0.78, b * 0.52)); poe(MUSGO.claro, almofada(x - a * 0.14, y, a * 0.7, b * 0.5)); }
  return h + tira(juntos);
}
const tufo = (x, y, l, n = 5) => Array.from({ length: n }, (_, i) => lente(x + (i - (n - 1) / 2) * 1.1, y, (i - (n - 1) / 2) * 15 + so(-6, 6), l * so(0.65, 1), 0.95)).join('');
function capim() { for (const [x, s, l] of [[58, 9, 13], [83, 6, 10], [120, 5, 9], [171, 5, 11], [212, 5, 8], [262, 5, 11], [300, 6, 9], [333, 8, 13]]) { poe(MUSGO.escuro, tufo(x, chao(x) + s, l)); poe(MUSGO.claro, tufo(x + 1.5, chao(x) + s + 1, l * 0.7, 3)); } return tira(juntos); }
function capimDaFrente() { for (const [x, l] of [[62, 9], [89, 6], [136, 8], [181, 6.5], [219, 8], [251, 6], [322, 9]]) { poe(MUSGO.meio, tufo(x, beira(x) - 1, l)); poe(MUSGO.luz, tufo(x + 1, beira(x) - 0.5, l * 0.65, 3)); } return tira(juntos); }

export const SOLO = terra(), VERDE = capim() + gramado() + enfeite(), FRENTE = capimDaFrente();
