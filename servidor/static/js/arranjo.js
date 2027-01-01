/* Como cada jarro e montado: aleatorio com regra. Tudo vem de uma semente (dono + numero do jarro), entao o mesmo historico da sempre o
   mesmo jarro, em qualquer aparelho, sem gravar nada. O jarro inteiro e decidido de uma vez; as noites boas so vao ocupando os lugares,
   e por isso uma planta nunca sai do lugar quando nasce outra.
   1. Baralho: 28 das 40 especies, com cota por grupo. As 12 que sobram abrem o jarro seguinte: todas nascem nas 13 primeiras noites boas.
   2. Paisagem: um perfil de alturas sorteado (morro, encosta, vale, clareira, ilhas, escada), diferente do jarro anterior.
   3. Lugar: cada muda prova 30 lugares e fica no de melhor nota: longe das vizinhas do mesmo plano, na altura que a paisagem pede,
      equilibrando os dois lados, sem juntar flores da mesma cor e sem ficar atras do caracol e do sapinho. */
import { ESPECIES, POR_ID } from './plantas.js';

export const MAX_PLANTAS = 28;
const COTA = { alta: 5, media: 8, flor: 6, baixa: 6, rasteira: 3 };
/* ordem em que os grupos nascem: as cinco primeiras ja formam um conjunto */
const VEZ = 'AMFBMBFMARMFBMFABMRFBMAFBMRA', NOME = { A: 'alta', M: 'media', F: 'flor', B: 'baixa', R: 'rasteira' };
const PLANO = { alta: [0, 3], media: [4, 9], flor: [6, 11], baixa: [14, 18], rasteira: [20, 23] };     // quanto desce: quem desce mais fica na frente
const TETO = { alta: 150, media: 88, flor: 96, baixa: 44, rasteira: 23 };
const BEIRA = { alta: [112, 278], media: [90, 300], flor: [94, 296], baixa: [92, 298], rasteira: [104, 286] };

export function sorte(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822519) + 1831565813 | 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }; }
const embaralha = (r, l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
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

const feitos = new Map();
export function jarro(dono, k) {
  const chave = `${dono}:${k}`, ja = feitos.get(chave); if (ja) return ja;
  const r = sorte('jarro ' + chave), antes = k > 0 ? jarro(dono, k - 1) : null, dentro = new Set(antes?.lugares.map((l) => l.id));
  const mao = {};
  for (const [g, q] of Object.entries(COTA)) {
    const todas = embaralha(r, ESPECIES.filter((e) => e.grupo === g)), novas = antes ? todas.filter((e) => !dentro.has(e.id)) : [];
    mao[g] = [...novas, ...todas.filter((e) => !novas.includes(e))].slice(0, q);      // as que faltaram no jarro anterior nascem primeiro
  }
  let p = Math.floor(r() * PAISAGENS.length); if (antes && p === antes.p) p = (p + 1 + Math.floor(r() * (PAISAGENS.length - 1))) % PAISAGENS.length;
  const lado = r() < 0.5 ? -1 : 1, [nome, perfil, foco] = PAISAGENS[p], altura = (x) => perfil(((x - 195) / 112) * lado);
  const lugares = []; let pende = 0;
  for (let i = 0; i < MAX_PLANTAS; i++) {
    const g = NOME[VEZ[i]], e = mao[g].shift(), [a, b] = BEIRA[g], [y0, y1] = PLANO[g]; let melhor = null;
    for (let t = 0; t < 30; t++) {
      const x = i === 0 ? 195 + foco * lado * 112 * (0.85 + r() * 0.25) : a + r() * (b - a), dy = y0 + r() * (y1 - y0);
      const sobe = altura(x), cabe = Math.min(TETO[g], (chao(x) + dy - teto(x)) * 0.97), h = cabe * (g === 'rasteira' ? 0.85 + r() * 0.15 : 0.5 + 0.5 * sobe) * (0.92 + r() * 0.12), meia = (h * e.larg) / 2;
      let nota = 0;
      for (const o of lugares) {
        const d = Math.abs(o.x - x), junto = meia + o.meia, igual = o.g === g || (g === 'media' && o.g === 'flor') || (g === 'flor' && o.g === 'media') || (g === 'baixa' && o.g === 'rasteira') || (g === 'rasteira' && o.g === 'baixa');
        nota -= (igual ? 2.2 : 0.35) * Math.max(0, 1 - d / (junto * 0.85)) ** 1.5;
        if (e.cor && e.cor === o.cor) nota -= 0.9 * Math.max(0, 1 - d / 80);
      }
      if (g === 'alta') nota += 1.1 * sobe; else if (g === 'baixa' || g === 'rasteira') nota += 0.35 * (1 - sobe);
      if (g === 'baixa' || g === 'rasteira') for (const q of [104, 288]) nota -= 1.3 * Math.max(0, 1 - Math.abs(x - q) / 40);
      const vidro = Math.max(0, 58 - (x - meia)) + Math.max(0, x + meia - 332); nota -= vidro / 26;      // folha cortada pelo vidro
      const massa = h * Math.sqrt(meia); nota -= Math.abs(pende + (massa * (x - 195)) / 112) / 900;
      if (!melhor || nota > melhor.nota) melhor = { nota, x, dy, h, meia, massa };
    }
    pende += (melhor.massa * (melhor.x - 195)) / 112;
    lugares.push({ id: e.id, g, cor: e.cor, x: melhor.x, dy: melhor.dy, h: melhor.h, meia: melhor.meia, vira: r() < 0.5 ? -1 : 1, deita: ((melhor.x - 195) / 112) * 5 + (r() - 0.5) * 5, tom: Math.floor(r() * 3) });
  }
  const pronto = { p, nome, lado, lugares }; feitos.set(chave, pronto); return pronto;
}
export const especie = (dono, k, i) => POR_ID[jarro(dono, k).lugares[i].id];
