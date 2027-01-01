/* O terrario: um garrafao fechado. Noite boa (verde com 4 ou 5 ciclos) planta uma muda; noite vermelha leva embora a ultima que nasceu.
   Amarela, verde de 1 a 3 ciclos e dia sem registro nao dao nem tiram. Com 28 o garrafao vai para a estante e comeca outro. Os vaga-lumes sao a sequencia: um por noite seguida. */
import { boa, cor, principais, somaDias } from './sono.js';
const LUGARES = [195, 140, 250, 168, 222, 112, 278, 181, 209, 126, 264, 154, 236, 96, 294, 188, 146, 244, 120, 270, 202, 174, 228, 104, 286, 160, 216, 134];
export const MAX_PLANTAS = LUGARES.length;
const VAGA = [[150, 150], [236, 128], [196, 102], [272, 178], [112, 186], [214, 172], [172, 196], [250, 214], [134, 226]];
const chao = (x) => 268 - 9 * Math.sin((x - 60) / 74) - 7 * Math.cos((x - 195) / 90);
const teto = (x) => 104 + Math.pow(Math.abs(x - 195) / 143, 2.6) * 120;     // ate onde cabe antes do vidro

function sorte(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822519) + 1831565813 | 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }; }
const f = (x) => Math.round(x * 10) / 10;
const lente = (x, y, g, l, w) => {             // folha: base em x,y, apontando para o angulo g (0 = para cima)
  const a = (g - 90) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), tx = x + c * l, ty = y + s * l, mx = x + c * l * 0.45, my = y + s * l * 0.45;
  return `M${f(x)} ${f(y)}Q${f(mx - s * w)} ${f(my + c * w)} ${f(tx)} ${f(ty)}Q${f(mx + s * w)} ${f(my - c * w)} ${f(x)} ${f(y)}z`;
};
const ponto = (p, t) => [0, 1].map((i) => (1 - t) * (1 - t) * p[0][i] + 2 * t * (1 - t) * p[1][i] + t * t * p[2][i]);
const haste = (p, w, c) => `<path d="M${p[0].map(f)}Q${p[1].map(f)} ${p[2].map(f)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
const V = [['#3f7d58', '#5b9a66'], ['#5d9356', '#7cb069'], ['#7ba457', '#9bc070'], ['#34705a', '#4b8f72']];
const P = [['#ee9fb2', '#f4c65f'], ['#c3a6e2', '#f6dd96'], ['#f6e6c8', '#eeb04f'], ['#f0b27c', '#8a4b2e']];

const ESPECIES = {
  samambaia(r, h, [a, b]) { let s = ''; const k = 5; for (let i = 0; i < k; i++) { const g = (i / (k - 1) - 0.5) * 2, al = h * (1 - Math.abs(g) * 0.35) * (0.9 + r() * 0.15), p = [[0, 0], [g * h * 0.16, -al * 0.75], [g * h * 0.62, -al * 0.82 + Math.abs(g) * h * 0.16]]; let d = ''; for (let j = 2; j < 11; j++) { const t = j / 11, q = ponto(p, t), v = ponto(p, t + 0.02), ang = Math.atan2(v[1] - q[1], v[0] - q[0]) * 180 / Math.PI + 90, l = h * 0.17 * Math.sin(Math.PI * (0.18 + t * 0.8)); d += lente(q[0], q[1], ang - 62, l, l * 0.3) + lente(q[0], q[1], ang + 62, l, l * 0.3); } s += haste(p, 1.6, a) + `<path d="${d}" fill="${i % 2 ? a : b}"/>`; } return s; },
  capim(r, h, [a, b]) { let s = ''; for (let i = 0; i < 7; i++) { const g = (i - 3) * 9 + (r() - 0.5) * 8, l = h * (0.95 - Math.abs(i - 3) * 0.12) * (0.85 + r() * 0.2); s += `<path d="${lente((i - 3) * 1.6, 0, g, l, h * 0.055 + 1)}" fill="${i % 2 ? a : b}"/>`; } return s; },
  cogumelo(r, h) { const c = r() < 0.5 ? ['#e9a673', '#c98050'] : ['#d9c2e8', '#b094c6']; let s = ''; for (const [x, k] of [[-h * 0.2, 0.6], [h * 0.24, 0.44], [0, 0.9]]) { const l = h * 0.62 * k, w = h * 0.34 * k; s += `<path d="M${f(x - w * 0.24)} 0Q${f(x - w * 0.1)} ${f(-l * 0.6)} ${f(x - w * 0.16)} ${f(-l)}H${f(x + w * 0.16)}Q${f(x + w * 0.1)} ${f(-l * 0.6)} ${f(x + w * 0.24)} 0z" fill="#efe3cf"/><path d="M${f(x - w)} ${f(-l)}C${f(x - w * 0.95)} ${f(-l - w * 1.25)} ${f(x + w * 0.95)} ${f(-l - w * 1.25)} ${f(x + w)} ${f(-l)}Q${f(x)} ${f(-l + w * 0.34)} ${f(x - w)} ${f(-l)}z" fill="${c[0]}"/><path d="M${f(x + w * 0.1)} ${f(-l - w * 0.93)}C${f(x + w * 0.8)} ${f(-l - w * 0.85)} ${f(x + w)} ${f(-l - w * 0.4)} ${f(x + w)} ${f(-l)}Q${f(x + w * 0.6)} ${f(-l + w * 0.14)} ${f(x + w * 0.3)} ${f(-l + w * 0.16)}Q${f(x + w * 0.5)} ${f(-l - w * 0.5)} ${f(x + w * 0.1)} ${f(-l - w * 0.93)}z" fill="${c[1]}"/>`; } return s; },
  larga(r, h, [a, b]) { let s = ''; for (const [g, k] of [[-58, 0.72], [60, 0.68], [-28, 0.92], [32, 0.88], [2, 1]]) { const l = h * k * 0.95, a2 = (g - 90) * Math.PI / 180; s += `<path d="${lente(0, 0, g, l, l * 0.36)}" fill="${Math.abs(g) > 40 ? a : b}"/>` + `<path d="M0 0L${f(Math.cos(a2) * l * 0.86)} ${f(Math.sin(a2) * l * 0.86)}" stroke="#e9b7bd" stroke-width="1.300" stroke-linecap="round"/>`; } return s; },
  flor(r, h, [a, b], [p, m]) { let s = `<path d="${lente(0, 0, -52, h * 0.4, h * 0.09)}${lente(0, 0, 50, h * 0.42, h * 0.09)}" fill="${a}"/>`; for (const [x, k] of [[-0.3, 0.68], [0.3, 0.78], [0, 1]]) { const pt = [[0, 0], [x * h * 0.2, -h * k * 0.6], [x * h, -h * k * 0.88]], [tx, ty] = pt[2], z = Math.min(8.5, h * 0.115 * (0.8 + k * 0.3)); s += haste(pt, 1.8, b); let pe = ''; for (let i = 0; i < 5; i++) pe += `<ellipse cx="0" cy="${f(-z * 1.05)}" rx="${f(z * 0.68)}" ry="${f(z)}" transform="rotate(${i * 72})"/>`; s += `<g transform="translate(${f(tx)} ${f(ty)}) rotate(${f(r() * 60)})"><g fill="${p}">${pe}</g><circle r="${f(z * 0.55)}" fill="${m}"/></g>`; } return s; },
  suculenta(r, h, [a, b]) { let s = ''; const q = h * 0.62; for (const [n, k, c] of [[7, 1, a], [5, 0.74, b], [3, 0.46, '#c9dca0']]) for (let i = 0; i < n; i++) s += `<path d="${lente(0, -1, (i / (n - 1) - 0.5) * 156, q * k, q * k * 0.3)}" fill="${c}"/>`; return s; },
  coracao(r, h, [a, b]) { let s = ''; for (const [g, k] of [[-0.55, 0.62], [0.5, 0.74], [-0.2, 0.9], [0.14, 1]]) { const pt = [[0, 0], [g * h * 0.1, -h * k * 0.55], [g * h * 0.8, -h * k * 0.8]], z = h * 0.2 * (0.75 + k * 0.3), [x, y] = pt[2]; s += haste(pt, 1.5, a) + `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(g * 50 + 180)}) scale(${f(z) / 10})"><path d="M0-10C6-4 10 0 8.500 4.500 7.300 8 2.500 8 0 4.500-2.500 8-7.300 8-8.500 4.500-10 0-6-4 0-10z" fill="${b}"/><path d="M0-10C6-4 10 0 8.500 4.500 7.300 8 2.500 8 0 4.500z" fill="${a}"/></g>`; } return s; },
};
const ORDEM = ['samambaia', 'flor', 'larga', 'cogumelo', 'coracao', 'capim', 'suculenta'];
const ALTO = { samambaia: 1, flor: 0.95, larga: 0.72, cogumelo: 0.5, coracao: 0.9, capim: 0.8, suculenta: 0.55 };

/* percorre as noites e devolve os garrafoes completos (guardados na estante, ninguem tira mais nada deles) e as mudas do atual.
   Muda: da mais velha para a mais nova. idade = noites boas desde que nasceu (cresce com elas) */
export function jardins(noites) {
  const cheios = []; let mudas = [];
  for (const n of [...principais(noites).values()].sort((a, b) => (a.day < b.day ? -1 : 1))) {
    if (boa(n)) {
      for (const p of mudas) p.idade++; mudas.push({ dia: n.day, i: mudas.length, idade: 0 });
      if (mudas.length === MAX_PLANTAS) { cheios.push({ dia: n.day, mudas: mudas.map((p) => ({ ...p, idade: 7 })) }); mudas = []; }
    } else if (cor(n) === 'vermelho') mudas.pop();
  }
  return { cheios, mudas };
}
export const plantas = (noites) => jardins(noites).mudas;
function muda({ dia, i, idade }) {
  const r = sorte(dia + i), x = LUGARES[i] + (r() - 0.5) * 7, y = chao(x), esp = ORDEM[i % ORDEM.length], cabe = Math.min(150, y - teto(x));
  const fila = i % 3, cresce = 0.62 + 0.38 * Math.min(1, idade / 7), h = cabe * ALTO[esp] * [0.98, 0.74, 0.56][fila] * cresce;
  return { y: y + fila * 7, html: `<g class="muda" data-dia="${dia}" transform="translate(${f(x)} ${f(y + 3 + fila * 7)})"><g class="cresce">${ESPECIES[esp](r, h, V[Math.floor(r() * V.length)], P[Math.floor(i / ORDEM.length) % P.length])}</g></g>` };
}
const VIDRO = 'M163 40V64C163 86 149 94 128 106 79 134 52 170 52 218 52 288 92 334 146 338H244C298 334 338 288 338 218 338 170 311 134 262 106 241 94 227 86 227 64V40z';
const seixos = (() => { const r = sorte('seixos'); let s = ''; for (let i = 0; i < 46; i++) s += `<ellipse cx="${f(78 + r() * 234)}" cy="${f(318 + r() * 17)}" rx="${f(6 + r() * 6)}" ry="${f(4 + r() * 3)}" fill="${['#9a9182', '#b5ab99', '#7f786c', '#c9bfab'][Math.floor(r() * 4)]}"/>`; return s; })();
const musgo = (() => { let s = ''; for (const [x, l] of [[86, 20], [118, 26], [160, 18], [206, 24], [250, 20], [286, 26], [316, 16]]) s += `<ellipse cx="${x}" cy="${f(chao(x) + 8)}" rx="${l}" ry="9"/>`; return s; })();

/* ---------------- raridades: chegam na primeira vez que a sequencia alcanca a meta, e ficam para sempre no garrafao atual */
const FICHAS = [
  { id: 'caracol', nome: 'Caracol', meta: 7, lugar: [104, 283], sobre: 'Anda pelo musgo sem pressa nenhuma.' },
  { id: 'sapinho', nome: 'Sapinho pingo-de-ouro', meta: 14, lugar: [288, 284], sobre: 'Na Mata Atlântica, cabe na ponta de um dedo.' },
  { id: 'flor', nome: 'Flor-da-lua', meta: 30, lugar: [197, 74], sobre: 'Um cacto da Amazônia que floresce à noite.' },
];
const pet = (k, l, w, g0 = 0) => Array.from({ length: k }, (_, i) => lente(0, 0, g0 + (i * 360) / k, l, w)).join('');
const BICHOS = {
  caracol: () => `<path d="M-23-2C-25-9-22-13-18-13-14-13-13-9-9-7H16Q23-5 26 0H-19Q-22 0-23-2z" fill="#e3bd8c"/><path d="M-23-2C-19-4 10-4 26 0H-19Q-22 0-23-2z" fill="#c99c69"/><path d="M-21-12L-25-21M-16-13L-15-22" stroke="#e3bd8c" stroke-width="2" stroke-linecap="round"/><circle cx="-25" cy="-21.500" r="2" fill="#2b2118"/><circle cx="-15" cy="-22.500" r="2" fill="#2b2118"/><circle cx="5" cy="-15" r="13.500" fill="#c9705a"/><path d="M5-28.500A13.500 13.500 0 0 1 5-1.500C14-6 16-20 5-28.500z" fill="#a95545"/><path d="M5-15A3.500 3.500 0 0 1 8.500-18.500 6.500 6.500 0 0 1 5-8.500 8.500 8.500 0 0 1-3-17 9 9 0 0 1 6-24.500" stroke="#f0b79b" stroke-width="2.400" stroke-linecap="round" fill="none"/>`,
  sapinho: () => `<path d="M-15-9C-23-9-24-1-19 0H-7L-9-7zM15-9C23-9 24-1 19 0H7L9-7z" fill="#d9842b"/><path d="M0-25C11-25 16-17 16-10 16-3 10 0 0 0S-16-3-16-10C-16-17-11-25 0-25z" fill="#f2a63a"/><path d="M-10-3C-7-9 7-9 10-3 7-1 4 0 0 0S-7-1-10-3z" fill="#f8cf7d"/><circle cx="-8.500" cy="-23" r="5.500" fill="#f2a63a"/><circle cx="8.500" cy="-23" r="5.500" fill="#f2a63a"/><circle cx="-8.500" cy="-23" r="3.400" fill="#2b2118"/><circle cx="8.500" cy="-23" r="3.400" fill="#2b2118"/><circle cx="-7.500" cy="-24.200" r="1" fill="#fff"/><circle cx="9.500" cy="-24.200" r="1" fill="#fff"/><path d="M-5-14Q0-10.500 5-14" stroke="#8a4b16" stroke-width="1.800" stroke-linecap="round" fill="none"/><path d="M-12-3L-10 1M-7-2L-6 1.500M12-3L10 1M7-2L6 1.500" stroke="#d9842b" stroke-width="3" stroke-linecap="round"/>`,
  flor: (l) => `<path d="M-6-14C-10 2 2 8-2 24" stroke="#4b8f72" stroke-width="4" stroke-linecap="round" fill="none"/><path d="${lente(-7, 0, -130, 17, 3.5)}${lente(0, 12, 118, 15, 3.5)}" fill="#5b9a66"/><g transform="translate(-3 38)"><circle r="34" fill="url(#${l})"/><path d="${pet(10, 23, 4.5, 18)}" fill="#cfc3e6"/><path d="${pet(8, 19, 5.5)}" fill="#fbf7ee"/><circle r="5.500" fill="#f4c65f"/><circle r="2.500" fill="#fbe9b0"/></g>`,
};
export function raridades(noites) {            // com o dia em que cada uma chegou, ou null
  const boas = [...principais(noites).values()].filter(boa).map((n) => n.day).sort(), dia = {}; let k = 0, antes = '';
  for (const d of boas) { k = antes && somaDias(antes, 1) === d ? k + 1 : 1; antes = d; for (const x of FICHAS) if (k === x.meta) dia[x.id] ||= d; }
  return FICHAS.map((x) => ({ ...x, dia: dia[x.id] || null }));
}
const bicho = (x, l) => `<g class="bicho" data-b="${x.id}" transform="translate(${x.lugar.join(' ')})"><g class="cresce"><g transform="scale(1.12)">${BICHOS[x.id](l)}</g></g></g>`;
/* retrato solto, para a estante; antes de chegar, so a sombra dela */
export function retratoDe(x) { const id = 'r' + ++conta, cai = x.id === 'flor'; return `<svg class="raro ${x.dia ? '' : 'sombra'}" viewBox="${cai ? '-38 -16 76 92' : '-32 -40 64 52'}" aria-hidden="true"><defs><radialGradient id="${id}"><stop offset="0" stop-color="var(--lume)" stop-opacity="${x.dia ? 0.7 : 0}"/><stop offset="1" stop-color="var(--lume)" stop-opacity="0"/></radialGradient></defs>${BICHOS[x.id](id)}</svg>`; }

/* vico: 1 = cheio; menos que isso, plantas mais palidas e curvadas */
let conta = 0;
export const vicoDe = (seq) => (!seq.total ? 1 : seq.atual >= 3 ? 1 : [0.4, 0.7, 0.85][seq.atual]);
/* cheio: mudas de um garrafao da estante, no lugar do atual. indo: muda que acabou de ser perdida, ainda desenhada para a pessoa ver ela ir embora */
export function terrario(noites, seq, { etiqueta = true, indo = null, cheio = null } = {}) {
  const ps = [...(cheio || plantas(noites)), ...(indo ? [indo] : [])].map(muda).sort((a, b) => a.y - b.y), v = vicoDe(seq), vl = cheio ? [] : VAGA.slice(0, Math.min(seq.atual, VAGA.length)), rs = cheio ? [] : raridades(noites).filter((x) => x.dia);
  const id = 't' + ++conta, txt = seq.atual === 1 ? 'noite boa' : 'noites seguidas';
  return `<svg class="terrario" viewBox="0 0 390 356" role="img" aria-label="Terrário com ${ps.length} ${ps.length === 1 ? 'planta' : 'plantas'}${cheio ? '' : ` e ${seq.atual} ${txt}`}${rs.map((x) => `, ${x.nome.toLowerCase()}`).join('')}" style="--vico:${v}">
  <defs><clipPath id="${id}d"><path d="${VIDRO}"/></clipPath><radialGradient id="${id}l"><stop offset="0" stop-color="var(--lume)" stop-opacity=".75"/><stop offset="1" stop-color="var(--lume)" stop-opacity="0"/></radialGradient></defs>
  <ellipse cx="195" cy="341" rx="132" ry="9" class="t-sombra"/>
  <path d="${VIDRO}" class="t-ar"/>
  <g clip-path="url(#${id}d)">
    <path d="M40 ${f(chao(50) + 4)}${[90, 130, 170, 210, 250, 290, 345].map((x) => `L${x} ${f(chao(x) + 4)}`).join('')}V345H40z" fill="#5a4030"/><path d="M40 296Q130 286 200 295T350 290V345H40z" fill="#3d2c23"/><path d="M40 313Q120 306 200 312T350 309V345H40z" fill="#2c2420"/>${seixos}
    <g class="t-musgo">${musgo}</g><g class="t-plantas">${ps.map((p) => p.html).join('')}</g>
    ${ps.length ? '' : '<g class="t-semente"><ellipse cx="195" cy="262" rx="9" ry="6.500" fill="#b98b5c"/><path d="M195 258C194 250 198 246 203 246" stroke="#7cb069" stroke-width="2.400" stroke-linecap="round" fill="none"/></g>'}
    ${rs.map((x) => bicho(x, id + 'l')).join('')}
    <g class="t-vaga">${vl.map(([x, y], i) => `<g style="--i:${i}"><circle cx="${x}" cy="${y}" r="15" fill="url(#${id}l)"/><circle cx="${x}" cy="${y}" r="2.600" class="t-luz"/></g>`).join('')}</g>
  </g>
  <path d="M80 172C66 200 62 232 72 262 76 232 82 204 100 176 108 160 92 152 80 172z" class="t-brilho"/><path d="M308 156C322 178 327 200 326 226 320 204 312 186 300 170 292 158 300 146 308 156z" class="t-brilho fraco"/><path d="M171 46V66C171 74 168 80 164 85" class="t-fio"/>
  <path d="M158 34H232V46Q195 52 158 46z" class="t-boca"/><path d="M168 14H222L219 38H171z" fill="#c69a6a"/><path d="M168 14H222L221 21H168.900z" fill="#dcb384"/><path d="M205 21H221L219 38H203z" fill="#a97f52"/>
  ${etiqueta ? `<g class="t-etiqueta" transform="rotate(7 232 62)"><path d="M163 62Q195 74 236 60" class="t-barbante"/><path d="M236 52H318a8 8 0 0 1 8 8v40a8 8 0 0 1-8 8H246a8 8 0 0 1-8-8V62z" class="t-papel"/><circle cx="248" cy="64" r="3.200" class="t-furo"/><text x="283" y="86" class="t-num">${seq.atual}</text><text x="283" y="100" class="t-leg">${txt}</text></g>` : ''}
  </svg>`;
}
