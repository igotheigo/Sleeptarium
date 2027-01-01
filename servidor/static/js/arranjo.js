/* Como cada jarro e montado: aleatorio com regra. Cada noite boa sorteia a planta na hora, a partir de uma semente (dono + quantas ja nasceram)
   e do que esta de pe no jarro. O mesmo historico da sempre o mesmo jarro, em qualquer aparelho, sem gravar nada, e uma planta nunca sai do
   lugar quando nasce ou morre outra.
   1. Especie (decisao do Igor): qualquer uma das 40, com a mesma chance. So nao pode ter mais de 3 iguais no jarro, nem nascer a mesma duas
      vezes seguidas, nem ficar ao lado de uma igual: entre duas iguais ha sempre outra planta do mesmo porte, e pelo menos LONGE de distancia.
   2. Paisagem: um perfil de alturas sorteado por jarro (morro, encosta, vale, clareira, ilhas, escada), diferente do jarro anterior.
   3. Lugar: cada muda prova 30 lugares e fica no de melhor nota: longe das vizinhas do mesmo plano, na altura que a paisagem pede,
      equilibrando os dois lados, sem juntar flores da mesma cor e sem ficar atras do caracol e do sapinho. */
import { ESPECIES } from './plantas.js';

export const MAX_PLANTAS = 28, MAX_IGUAIS = 3, LONGE = 45;
const PLANO = { alta: [0, 3], media: [4, 9], flor: [6, 11], baixa: [14, 18], rasteira: [20, 23] };     // quanto desce: quem desce mais fica na frente
const TETO = { alta: 150, media: 88, flor: 96, baixa: 44, rasteira: 23 };
const BEIRA = { alta: [112, 278], media: [90, 300], flor: [94, 296], baixa: [92, 298], rasteira: [104, 286] };

export function sorte(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822519) + 1831565813 | 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }; }
export const chao = (x) => 268 - 9 * Math.sin((x - 60) / 74) - 7 * Math.cos((x - 195) / 90);
export const teto = (x) => 104 + Math.pow(Math.abs(x - 195) / 143, 2.6) * 120;     // ate onde cabe antes do vidro

const sino = (u, c, l) => Math.exp(-(((u - c) / l) ** 2));
/* altura pedida em cada ponto: u vai de -1 (esquerda) a 1; `foco` e onde fica a planta principal, sempre fora do centro */
const PAISAGENS = [
  ['morro', (u) => 0.42 + 0.58 * sino(u, 0.28, 0.55), 0.28],
  ['encosta', (u) => 0.4 + 0.6 * ((u + 1) / 2) ** 1.2, 0.56],
  ['vale', (u) => 0.45 + 0.55 * Math.min(1, Math.abs(u + 0.12) ** 1.3 * 1.5), 0.6],
  ['clareira', (u) => 1 - 0.58 * sino(u, -0.3, 0.3), 0.34],
  ['ilhas', (u) => 0.4 + 0.6 * Math.max(sino(u, 0.5, 0.3), 0.8 * sino(u, -0.52, 0.28)), 0.48],
  ['escada', (u) => (u < -0.35 ? 0.48 : u < 0.25 ? 0.72 : 1), 0.52],
];

const paisagens = new Map();
export function paisagem(dono, k) {
  const chave = `${dono}:${k}`, ja = paisagens.get(chave); if (ja) return ja;
  const r = sorte('jarro ' + chave), antes = k > 0 ? paisagem(dono, k - 1) : null;
  let p = Math.floor(r() * PAISAGENS.length); if (antes && p === antes.p) p = (p + 1 + Math.floor(r() * (PAISAGENS.length - 1))) % PAISAGENS.length;
  const lado = r() < 0.5 ? -1 : 1, [nome, perfil, foco] = PAISAGENS[p], nova = { p, nome, altura: (x) => perfil(((x - 195) / 112) * lado), centro: 195 + foco * lado * 112 };
  paisagens.set(chave, nova); return nova;
}

const baixinha = (g) => g === 'baixa' || g === 'rasteira';
/* a vizinha da esquerda ou da direita, entre as do mesmo porte, e da mesma especie? */
function aoLado(x, e, pe) {
  let esq = null, dir = null;
  for (const o of pe) { if (baixinha(o.g) !== baixinha(e.grupo)) continue; if (o.x <= x) { if (!esq || o.x > esq.x) esq = o; } else if (!dir || o.x < dir.x) dir = o; }
  return esq?.id === e.id || dir?.id === e.id || pe.some((o) => o.id === e.id && Math.abs(o.x - x) < LONGE);
}
/* o melhor lugar para a especie `e` no meio das que estao `de pe`, ou null se so sobrou lugar ao lado de uma igual */
function lugar(r, e, pe, { altura, centro }) {
  const g = e.grupo, [a, b] = BEIRA[g], [y0, y1] = PLANO[g], pende = pe.reduce((s, o) => s + (o.massa * (o.x - 195)) / 112, 0); let melhor = null;
  for (let t = 0; t < 30; t++) {
    const x = pe.length ? a + r() * (b - a) : Math.min(b, Math.max(a, centro + (r() - 0.5) * 16)), dy = y0 + r() * (y1 - y0);
    const sobe = altura(x), cabe = Math.min(TETO[g], (chao(x) + dy - teto(x)) * 0.97), h = cabe * (g === 'rasteira' ? 0.85 + r() * 0.15 : 0.5 + 0.5 * sobe) * (0.92 + r() * 0.12), meia = (h * e.larg) / 2;
    if (aoLado(x, e, pe)) continue;
    let nota = 0;
    for (const o of pe) {
      const d = Math.abs(o.x - x), junto = meia + o.meia, igual = o.g === g || (g === 'media' && o.g === 'flor') || (g === 'flor' && o.g === 'media') || (g === 'baixa' && o.g === 'rasteira') || (g === 'rasteira' && o.g === 'baixa');
      nota -= (igual ? 2.2 : 0.35) * Math.max(0, 1 - d / (junto * 0.85)) ** 1.5;
      if (e.cor && e.cor === o.cor) nota -= 0.9 * Math.max(0, 1 - d / 80);
    }
    if (g === 'alta') nota += 1.1 * sobe; else if (baixinha(g)) nota += 0.35 * (1 - sobe);
    if (baixinha(g)) for (const q of [104, 288]) nota -= 1.3 * Math.max(0, 1 - Math.abs(x - q) / 40);
    const vidro = Math.max(0, 58 - (x - meia)) + Math.max(0, x + meia - 332); nota -= vidro / 26;      // folha cortada pelo vidro
    const massa = h * Math.sqrt(meia); nota -= Math.abs(pende + (massa * (x - 195)) / 112) / 900;
    if (!melhor || nota > melhor.nota) melhor = { nota, x, dy, h, meia, massa };
  }
  return melhor;
}

/* a planta da noite boa numero `n` da pessoa: `pe` sao as que estao no jarro `k`, da mais velha para a mais nova; `ultima` e a especie que
   nasceu antes dela, mesmo que ja tenha ido embora. O uid de cada planta resume todas as anteriores, entao basta ele para guardar o resultado. */
const feitas = new Map();
export function nascer(dono, k, n, pe, ultima) {
  const chave = `${dono}:${k}:${n}:${ultima}:${pe.at(-1)?.uid || 0}`, ja = feitas.get(chave); if (ja) return ja;
  const r = sorte(`planta ${dono}:${n}`), vale = ESPECIES.filter((e) => e.id !== ultima && e.id !== pe.at(-1)?.id && pe.filter((o) => o.id === e.id).length < MAX_IGUAIS);
  let e, l = null; while (!l) { [e] = vale.splice(Math.floor(r() * vale.length), 1); l = lugar(r, e, pe, paisagem(dono, k)); }
  const nova = { ...l, uid: feitas.size + 1, n, id: e.id, g: e.grupo, cor: e.cor, vira: r() < 0.5 ? -1 : 1, deita: ((l.x - 195) / 112) * 5 + (r() - 0.5) * 5, tom: Math.floor(r() * 3) };
  feitas.set(chave, nova); return nova;
}
