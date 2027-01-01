/* O terrario: um jarro fechado. Noite boa (verde com 4 ou 5 ciclos) planta uma muda; noite vermelha leva embora a ultima que nasceu.
   Amarela, verde de 1 a 3 ciclos e dia sem registro nao dao nem tiram. Com 28 o jarro e guardado e comeca outro. Quais plantas e onde: arranjo.js; os desenhos: plantas.js. Os vaga-lumes sao a sequencia: um por noite seguida. */
import { boa, cor, principais, somaDias } from './sono.js';
import { MAX_PLANTAS, chao, nascer, sorte } from './arranjo.js';
import { desenhar, lente, n1 as f } from './plantas.js';
export { MAX_PLANTAS };
/* de quem e o jardim: entra na semente, para cada pessoa ter jarros diferentes. estado.js avisa quando alguem entra */
let dono = 0;
export const deQuem = (id) => { dono = id; };
const VAGA = [[150, 150], [236, 128], [196, 102], [272, 178], [112, 186], [214, 172], [172, 196], [250, 214], [134, 226]];
/* tres familias de verde; quem esta no fundo escurece e esfria um pouco, para dar distancia */
const V = [['#3f7d58', '#5b9a66', '#8dbf77'], ['#34705a', '#4b8f72', '#79b58f'], ['#5d8a45', '#7ca657', '#a9c973']];
const FUNDO = { alta: 0.24, media: 0.1, flor: 0.03, baixa: 0, rasteira: 0 };
const mistura = (c, k) => { if (!k) return c; const a = parseInt(c.slice(1), 16), b = 0x24504a, m = (d) => Math.round(((a >> d) & 255) * (1 - k) + ((b >> d) & 255) * k); return '#' + ((1 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)).toString(16).slice(1); };
/* retrato solto, para o compendio e as folhas; oculta = so a sombra de quem ainda nao nasceu */
export function retratoPlanta(e, oculta) { const l = Math.max(112, 100 * e.larg + 12), a = 50 + l / 2; return `<svg class="raro ${oculta ? 'sombra' : ''}" viewBox="${f(-l / 2)} ${f(-a)} ${f(l)} ${f(l)}" aria-hidden="true">${desenhar(e.id, sorte('retrato ' + e.id), 100, V[0], (c) => c)}</svg>`; }

/* percorre as noites e devolve os jarros completos (guardados, ninguem tira mais nada deles), as mudas do atual e o que ja nasceu.
   Muda: da mais velha para a mais nova; l = lugar e desenho dela (arranjo.js). idade = noites boas desde que nasceu (cresce com elas).
   vistas = compendio: especie -> dias em que nasceu, mesmo que tenha ido embora. nasceu = dia -> especie */
export function jardins(noites) {
  const cheios = [], vistas = new Map(), nasceu = new Map(); let mudas = [], pe = [], ultima = '';
  for (const n of [...principais(noites).values()].sort((a, b) => (a.day < b.day ? -1 : 1))) {
    if (boa(n)) {
      const k = cheios.length, i = mudas.length, l = nascer(dono, k, nasceu.size, pe, ultima), { id } = l; ultima = id; pe = [...pe, l];
      if (!vistas.has(id)) vistas.set(id, []); vistas.get(id).push(n.day); nasceu.set(n.day, id);
      for (const p of mudas) p.idade++; mudas.push({ dia: n.day, i, idade: 0, id, l });
      if (mudas.length === MAX_PLANTAS) { cheios.push({ dia: n.day, mudas: mudas.map((p) => ({ ...p, idade: 7 })) }); mudas = []; pe = []; }
    } else if (cor(n) === 'vermelho') { mudas.pop(); pe = pe.slice(0, -1); }
  }
  return { cheios, mudas, vistas, nasceu };
}
export const plantas = (noites) => jardins(noites).mudas;
function muda({ dia, l, idade }) {
  const y = chao(l.x) + 3 + l.dy, h = l.h * (0.62 + 0.38 * Math.min(1, idade / 7)), q = FUNDO[l.g];
  return { y, html: `<g class="muda" data-dia="${dia}" transform="translate(${f(l.x)} ${f(y)})"><g class="cresce"><g transform="rotate(${f(l.deita)}) scale(${l.vira} 1)">${desenhar(l.id, sorte(`${dono}:${l.n}`), h, V[l.tom].map((c) => mistura(c, q)), (c) => mistura(c, q * 0.7))}</g></g></g>` };
}
const VIDRO = 'M163 40V64C163 86 149 94 128 106 79 134 52 170 52 218 52 288 92 334 146 338H244C298 334 338 288 338 218 338 170 311 134 262 106 241 94 227 86 227 64V40z';
const seixos = (() => { const r = sorte('seixos'); let s = ''; for (let i = 0; i < 46; i++) s += `<ellipse cx="${f(78 + r() * 234)}" cy="${f(318 + r() * 17)}" rx="${f(6 + r() * 6)}" ry="${f(4 + r() * 3)}" fill="${['#9a9182', '#b5ab99', '#7f786c', '#c9bfab'][Math.floor(r() * 4)]}"/>`; return s; })();
const musgo = (() => { let s = ''; for (const [x, l] of [[86, 20], [118, 26], [160, 18], [206, 24], [250, 20], [286, 26], [316, 16]]) s += `<ellipse cx="${x}" cy="${f(chao(x) + 8)}" rx="${l}" ry="9"/>`; return s; })();

/* ---------------- raridades: chegam na primeira vez que a sequencia alcanca a meta, e ficam para sempre no jarro atual */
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
/* retrato solto, para o compendio; antes de chegar, so a sombra dela */
export function retratoDe(x) { const id = 'r' + ++conta, cai = x.id === 'flor'; return `<svg class="raro ${x.dia ? '' : 'sombra'}" viewBox="${cai ? '-38 -16 76 92' : '-32 -40 64 52'}" aria-hidden="true"><defs><radialGradient id="${id}"><stop offset="0" stop-color="var(--lume)" stop-opacity="${x.dia ? 0.7 : 0}"/><stop offset="1" stop-color="var(--lume)" stop-opacity="0"/></radialGradient></defs>${BICHOS[x.id](id)}</svg>`; }

/* vico: 1 = cheio; menos que isso, plantas mais palidas e curvadas */
let conta = 0;
export const vicoDe = (seq) => (!seq.total ? 1 : seq.atual >= 3 ? 1 : [0.4, 0.7, 0.85][seq.atual]);
/* cheio: mudas de outro jarro, no lugar do atual. indo: muda que acabou de ser perdida, ainda desenhada para a pessoa ver ela ir embora */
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
