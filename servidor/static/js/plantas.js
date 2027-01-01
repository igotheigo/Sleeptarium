/* As 40 especies do terrario: 33 brasileiras e 7 inventadas. Cada uma e uma funcao que desenha a muda com a base em (0,0), crescendo
   para cima ate `h`. Padrao de arte: formas chapadas, sem contorno, tres tons, luz de cima.
   r = sorteio repetivel, v = [verde escuro, medio, claro] ja no tom do plano, c = poe qualquer cor no tom do plano.
   grupo: alta (fundo), media, flor, baixa (frente), rasteira. larg = largura em relacao a altura. cor = familia da flor. */
export const n1 = (x) => Math.round(x * 10) / 10;
const rad = (g) => (g - 90) * Math.PI / 180, pol = (x, y, g, l) => [x + Math.cos(rad(g)) * l, y + Math.sin(rad(g)) * l];
/* folha: base em x,y, apontando para o angulo g (0 = para cima), comprimento l, meia largura w, com a barriga em b */
export const lente = (x, y, g, l, w, b = 0.45) => {
  const a = rad(g), c = Math.cos(a), s = Math.sin(a), tx = x + c * l, ty = y + s * l, mx = x + c * l * b, my = y + s * l * b;
  return `M${n1(x)} ${n1(y)}Q${n1(mx - s * w)} ${n1(my + c * w)} ${n1(tx)} ${n1(ty)}Q${n1(mx + s * w)} ${n1(my - c * w)} ${n1(x)} ${n1(y)}z`;
};
const bola = (x, y, q, k = 1) => `M${n1(x - q)} ${n1(y)}a${n1(q)} ${n1(q * k)} 0 1 0 ${n1(2 * q)} 0a${n1(q)} ${n1(q * k)} 0 1 0 ${n1(-2 * q)} 0z`;
const P = (d, cor) => `<path d="${d}" fill="${cor}"/>`;
const L = (d, cor, w) => `<path d="${d}" stroke="${cor}" stroke-width="${n1(w)}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
const curva = (a, b, c) => `M${n1(a[0])} ${n1(a[1])}Q${n1(b[0])} ${n1(b[1])} ${n1(c[0])} ${n1(c[1])}`;
const em = (a, b, c, t) => [0, 1].map((i) => (1 - t) * (1 - t) * a[i] + 2 * t * (1 - t) * b[i] + t * t * c[i]);
const rumo = (a, b, c, t) => { const p = em(a, b, c, t), q = em(a, b, c, t + 0.03); return Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI + 90; };
const volta = (x, y, k, l, w, g0 = 0, b = 0.6) => Array.from({ length: k }, (_, i) => lente(x, y, g0 + (i * 360) / k, l, w, b)).join('');
/* folha de palmeira ou tira que sobe e cai: da base (x,y) ate (x+dx,y+dy), subindo `s`, com largura w */
const arco = (x, y, dx, dy, s, w) => `M${n1(x)} ${n1(y)}Q${n1(x + dx * 0.45)} ${n1(y + Math.min(0, dy) - s)} ${n1(x + dx)} ${n1(y + dy)}Q${n1(x + dx * 0.5)} ${n1(y + Math.min(0, dy) - s + w * 2)} ${n1(x)} ${n1(y + w * 0.5)}z`;
/* coracao com a ponta no rumo g e o cabo em x,y */
const coracao = (x, y, g, z) => { const a = (g * Math.PI) / 180, R = (u, w) => { const X = u * z, Y = w * z; return `${n1(x + X * Math.cos(a) - Y * Math.sin(a))} ${n1(y + X * Math.sin(a) + Y * Math.cos(a))}`; }; return `M${R(0, -1.5)}C${R(0.55, -1)} ${R(1, -0.45)} ${R(0.86, 0.08)}C${R(0.75, 0.5)} ${R(0.2, 0.5)} ${R(0, 0.12)}C${R(-0.2, 0.5)} ${R(-0.75, 0.5)} ${R(-0.86, 0.08)}C${R(-1, -0.45)} ${R(-0.55, -1)} ${R(0, -1.5)}z`; };
/* folhinhas dos dois lados de uma haste curva */
const penas = (a, b, c, k, l, w, t0 = 0.15, g = 62) => { let d = ''; for (let j = 0; j < k; j++) { const t = t0 + ((1 - t0) * j) / k, p = em(a, b, c, t), q = rumo(a, b, c, t), z = l * Math.sin(Math.PI * (0.22 + 0.74 * ((j + 0.5) / k))); d += lente(p[0], p[1], q - g, z, z * w) + lente(p[0], p[1], q + g, z, z * w); } return d; };
const lados = (k) => Array.from({ length: k }, (_, i) => (k === 1 ? 0 : (i / (k - 1)) * 2 - 1));
const so = (r, a, b) => a + r() * (b - a);

const D = {
  /* ---------------- altas: fundo */
  samambaiacu(r, h, v, c) {
    const y = -h * 0.52, w = h * 0.045; let t = '', a = '', b = '';
    for (let i = 1; i < 7; i++) t += `M${n1(-w * 0.8)} ${n1(y * i / 7)}l${n1(w * 1.5)} ${n1(-w * 0.5)}`;
    lados(7).forEach((g, i) => { const q = [[0, y], [g * h * 0.24, y - h * (0.5 - Math.abs(g) * 0.12)], [g * h * 0.5, y - h * (0.42 - Math.abs(g) * 0.5) + so(r, -2, 2)]], d = penas(...q, 9, h * 0.13, 0.42, 0.06) + `M${q[0].map(n1)}Q${q[1].map(n1)} ${q[2].map(n1)}Q${n1(q[1][0])} ${n1(q[1][1] + h * 0.03)} ${q[0].map(n1)}z`; if (i % 2) a += d; else b += d; });
    b += bola(0, y, h * 0.05);
    return P(`M${n1(-w)} 0Q${n1(-w * 0.6)} ${n1(y / 2)} ${n1(-w * 0.8)} ${n1(y)}H${n1(w * 0.8)}Q${n1(w * 0.7)} ${n1(y / 2)} ${n1(w * 1.2)} 0z`, c('#7d5a41')) + L(t, c('#5f432f'), 1.2) + P(a, v[0]) + P(b, v[1]);
  },
  acaizeiro(r, h, v, c) {
    let s = '', a = '', b = '', f = '';
    for (const [x0, x1, k] of [[-2, -h * 0.17, 0.7], [2, h * 0.2, 0.62], [0, h * 0.03, 0.86]]) {
      const y = -h * k; s += curva([x0, 0], [x0 + (x1 - x0) * 0.2, y * 0.6], [x1, y]); f += bola(x1 - 3, y + h * 0.055, h * 0.018) + bola(x1 + 2, y + h * 0.07, h * 0.02) + bola(x1 + 5, y + h * 0.05, h * 0.017);
      lados(7).forEach((g, i) => { const d = arco(x1, y, g * h * 0.27, h * (0.2 * Math.abs(g) - 0.1) + so(r, -2, 2), h * 0.12 * (1.2 - Math.abs(g) * 0.4), h * 0.045); if (i % 2) a += d; else b += d; });
    }
    return L(s, c('#b3a58c'), h * 0.026) + P(f, c('#5a3160')) + P(a, v[0]) + P(b, v[1]);
  },
  heliconia(r, h, v, c) {
    let f = '', n = '', b = '', y = '';
    for (const [g, k] of [[-24, 0.82], [20, 0.9], [-8, 1]]) { const l = h * k * 0.95, p = pol(0, 0, g, l * 0.34); f += `M0 0L${p.map(n1)}` ; n += lente(p[0], p[1], g, l * 0.66, l * 0.19, 0.5); y += `M${p.map(n1)}L${pol(0, 0, g, l * 0.93).map(n1)}`; }
    const a = [[0, 0], [h * 0.12, -h * 0.85], [h * 0.36, -h * 0.56]];
    let am = ''; for (let i = 0; i < 5; i++) { const q = [a[2][0] - h * 0.015 + i * h * 0.004, a[2][1] + i * h * 0.075 - h * 0.05], l = i % 2 ? 1 : -1; b += lente(q[0], q[1], l * 62 + (l > 0 ? 20 : -20), h * (0.14 - i * 0.012), h * 0.05); am += lente(...pol(q[0], q[1], l * 82, h * (0.085 - i * 0.006)), l * 82, h * 0.05, h * 0.018); }
    return L(f, v[0], h * 0.025) + P(n, v[1]) + L(y, v[2], h * 0.012) + L(curva(...a) + `l${n1(h * 0.02)} ${n1(h * 0.3)}`, v[0], h * 0.022) + P(b, c('#dd5548')) + P(am, c('#f3c650'));
  },
  embauba(r, h, v, c) {
    let t = curva([0, 0], [h * 0.02, -h * 0.5], [-h * 0.02, -h * 0.74]), a = '', b = '', an = '', pe = '';
    for (let i = 1; i < 8; i++) an += `M${n1(-h * 0.018)} ${n1(-h * 0.09 * i)}h${n1(h * 0.045)}`;
    [[-0.3, 0.74, 0.17], [0.3, 0.78, 0.18], [-0.13, 0.94, 0.17], [0.13, 0.92, 0.16], [0, 0.72, 0.13]].forEach(([x, y, z], i) => { const X = x * h + so(r, -2, 2), Y = -y * h; pe += curva([-h * 0.02, -h * 0.7], [X * 0.6, Y - h * 0.02], [X, Y]); const d = Array.from({ length: 9 }, (_, j) => lente(X, Y, j * 40 + 20, z * h * (j === 4 ? 0.6 : 1), z * h * 0.24, 0.62)).join(''); if (i % 2) a += d; else b += d; });
    return L(t, c('#cdc1a8'), h * 0.036) + L(an, c('#a99b7f'), 1) + L(pe, v[0], h * 0.014) + P(a, v[1]) + P(b, v[2]);
  },
  taquara(r, h, v, c) {
    let s = '', n = '', a = '', b = '';
    [[-0.13, 0.84, -0.05], [-0.04, 1, 0.02], [0.05, 0.9, 0.05], [0.13, 0.7, 0.09]].forEach(([x, k, t], i) => {
      const X = x * h, l = h * k; s += `M${n1(X)} 0L${n1(X + t * h)} ${n1(-l)}`;
      for (let j = 1; j < 6; j++) { const f = j / 6, px = X + t * h * f, py = -l * f; n += `M${n1(px - h * 0.018)} ${n1(py)}h${n1(h * 0.036)}`; if (j > 1) { const q = (j + i) % 2 ? 1 : -1, d = lente(px, py, q * so(r, 48, 62), h * 0.17, h * 0.022) + lente(px, py, q * so(r, 84, 100), h * 0.15, h * 0.02); if (j % 2) a += d; else b += d; } }
      a += lente(X + t * h, -l, -28, h * 0.13, h * 0.018) + lente(X + t * h, -l, 30, h * 0.14, h * 0.018);
    });
    return L(s, c('#9fb765'), h * 0.03) + L(n, c('#6f8a45'), 1.5) + P(a, v[1]) + P(b, v[2]);
  },
  araucaria(r, h, v, c) {
    let g = '', a = '', b = '';
    [[0.56, 0.3, 0.1], [0.7, 0.36, 0.09], [0.84, 0.33, 0.06]].forEach(([y, x, s], i) => { for (const q of [-1, 1]) { const f = [q * x * h + so(r, -2, 2), -h * (y + s)]; g += curva([0, -h * (y - 0.06)], [q * x * h * 0.75, -h * (y - 0.05)], f); const d = bola(f[0], f[1], h * 0.1, 0.5) + bola(f[0] - q * h * 0.1, f[1] + h * 0.025, h * 0.075, 0.5); if (i % 2) a += d; else b += d; } });
    a += bola(0, -h * 0.94, h * 0.12, 0.5); b += bola(h * 0.01, -h * 0.965, h * 0.07, 0.45);
    return P(`M${n1(-h * 0.03)} 0L${n1(-h * 0.014)} ${n1(-h * 0.93)}H${n1(h * 0.014)}L${n1(h * 0.032)} 0z`, c('#85604a')) + L(g, c('#6b4b38'), h * 0.016) + P(a, v[0]) + P(b, v[1]);
  },
  ipe(r, h, v, c) {
    let a = '', b = '', d = '', k = '';
    for (const [x, y, z] of [[-0.24, 0.66, 0.15], [0.25, 0.68, 0.15], [-0.1, 0.8, 0.16], [0.12, 0.82, 0.16], [0, 0.66, 0.15]]) { a += bola(x * h, -y * h, z * h, 0.86); b += bola(x * h - h * 0.02, -y * h - h * 0.035, z * h * 0.72, 0.8); for (let i = 0; i < 4; i++) d += bola(x * h + so(r, -0.1, 0.1) * h, -y * h - h * 0.02 + so(r, -0.08, 0.05) * h, h * 0.02); }
    for (const [x, y] of [[-0.18, 1], [0.15, 2], [0.28, -1]]) k += bola(x * h, y, h * 0.022, 0.6);
    return L(`M0 0Q${n1(h * 0.03)} ${n1(-h * 0.25)} 0 ${n1(-h * 0.42)}M0 ${n1(-h * 0.36)}Q${n1(-h * 0.06)} ${n1(-h * 0.5)} ${n1(-h * 0.2)} ${n1(-h * 0.6)}M0 ${n1(-h * 0.38)}Q${n1(h * 0.08)} ${n1(-h * 0.5)} ${n1(h * 0.2)} ${n1(-h * 0.62)}`, c('#7a5641'), h * 0.042) + P(a, c('#dca52c')) + P(b, c('#f3c744')) + P(d, c('#fce08a')) + P(k, c('#f3c744'));
  },
  /* ---------------- medias: folhagem */
  guaimbe(r, h, v) {
    let s = '', a = '', b = '';
    [[-0.5, 0.62, -50], [0.5, 0.66, 48], [-0.2, 0.9, -18], [0.22, 0.86, 22]].forEach(([x, y, g], i) => { const X = x * h * 0.8, Y = -y * h * 0.72, z = h * 0.32; s += curva([0, 0], [X * 0.25, Y * 0.8], [X, Y]); let d = lente(X, Y, g, z * 1.15, z * 0.2); for (const q of [26, 54, 84, 118]) for (const l of [-1, 1]) d += lente(X, Y, g + l * q, z * (1.02 - q / 210), z * 0.15, 0.62); if (i % 2) a += d; else b += d; });
    return L(s, v[0], h * 0.028) + P(a, v[1]) + P(b, v[2]);
  },
  tinhorao(r, h, v, c) {
    let s = '', a = '', b = '', n = ''; const k = r() < 0.5 ? ['#e58ba0', '#f3b9c3'] : ['#d9536a', '#ef9aa8'];
    [[-0.5, 0.5, -38], [0.52, 0.56, 40], [-0.22, 0.82, -12], [0.2, 0.78, 16]].forEach(([x, y, g]) => { const X = x * h * 0.72, Y = -y * h * 0.84, z = h * 0.2; s += curva([0, 0], [X * 0.2, Y * 0.7], [X, Y]); a += coracao(X, Y, g, z); b += coracao(X, Y, g, z * 0.7); n += `M${[X, Y].map(n1)}L${pol(X, Y, g, z * 0.95).map(n1)}`; });
    return L(s, v[0], h * 0.022) + P(a, v[1]) + P(b, c(k[0])) + L(n, c(k[1]), h * 0.016);
  },
  calateia(r, h, v) {
    let a = '', n = '', s = '';
    for (const [g, k] of [[-56, 0.7], [54, 0.74], [-26, 0.92], [28, 0.9], [0, 1]]) { const l = h * k * 0.9, p = pol(0, 0, g, l * 0.3), z = l * 0.7; s += `M0 0L${p.map(n1)}`; a += lente(p[0], p[1], g, z, z * 0.42, 0.5); for (let j = 1; j < 6; j++) { const q = pol(p[0], p[1], g, z * (0.1 + j * 0.14)), w = z * 0.17 * Math.sin(Math.PI * (0.12 + j * 0.14)); for (const t of [-1, 1]) n += `M${q.map(n1)}L${pol(q[0], q[1], g + t * 52, w * 1.15).map(n1)}`; } }
    return L(s, v[0], h * 0.024) + P(a, v[0]) + L(n, v[2], h * 0.024);
  },
  imperial(r, h, v, c) {
    let a = '', b = '', f = ''; const w = h * 0.05;
    for (const g of [-1, 1, -0.72, 0.72]) a += arco(0, 0, g * h * 0.62, -h * (0.34 - Math.abs(g) * 0.14), h * 0.34, w);
    for (const g of [-0.5, 0.5, -0.24, 0.24]) b += arco(0, 0, g * h * 0.66, -h * (0.52 - Math.abs(g) * 0.1), h * 0.2, w);
    for (let i = 0; i < 6; i++) { const q = i % 2 ? 1 : -1; f += lente(0, -h * (0.5 + i * 0.075), q * 48, h * 0.1, h * 0.025); }
    return L(`M0 0V${n1(-h * 0.97)}`, c('#b5524a'), h * 0.03) + P(f + lente(0, -h * 0.92, 0, h * 0.1, h * 0.025), c('#f0c653')) + P(a, v[0]) + P(b, v[1]) + P(lente(0, 0, -7, h * 0.3, w) + lente(0, 0, 8, h * 0.28, w), c('#c9705a'));
  },
  capimdourado(r, h, v, c) {
    let s = '', a = '', b = '', f = '';
    lados(9).forEach((g, i) => { const k = (i % 3 === 1 ? 1 : i % 3 ? 0.84 : 0.7) * so(r, 0.94, 1.02), p = [g * h * 0.42, -h * k]; s += curva([g * 3, 0], [g * h * 0.1, -h * k * 0.6], p); a += bola(p[0], p[1], h * 0.046); b += bola(p[0] - h * 0.008, p[1] - h * 0.012, h * 0.026); });
    for (const g of [-70, -42, -14, 16, 44, 72]) f += lente(0, 0, g, h * 0.24, h * 0.025);
    return L(s, c('#d9a840'), h * 0.018) + P(f, v[1]) + P(a, c('#f4e3b2')) + P(b, c('#fffaf0'));
  },
  cavalinha(r, h, v, c) {
    let s = '', n = '', p = '';
    lados(7).forEach((g, i) => { const k = [0.6, 0.86, 0.72, 1, 0.8, 0.92, 0.56][i], x = g * h * 0.2, X = x + g * h * 0.09; s += `M${n1(x)} 0L${n1(X)} ${n1(-h * k)}`; for (let j = 1; j < 6; j++) { const t = j / 6; n += `M${n1(x + (X - x) * t - h * 0.02)} ${n1(-h * k * t)}h${n1(h * 0.04)}`; } p += bola(X, -h * k, h * 0.026, 1.7); });
    return L(s, v[1], h * 0.04) + L(n, v[0], h * 0.018) + P(p, c('#c9a06a'));
  },
  avenca(r, h, v, c) {
    let s = '', a = '', b = '';
    for (const [x, k] of [[-0.52, 0.66], [0.54, 0.7], [-0.27, 0.9], [0.26, 0.86], [0, 1]]) { const q = [[0, 0], [x * h * 0.3, -h * k * 0.8], [x * h, -h * k * 0.86]]; s += curva(...q); for (let j = 0; j < 6; j++) { const t = 0.34 + j * 0.125, p = em(...q, t), g = rumo(...q, t); for (const l of [-1, 1]) { const d = lente(p[0], p[1], g + l * 62, h * 0.135 * (1.15 - t * 0.4), h * 0.075 * (1.15 - t * 0.4), 0.7); if ((j + (l > 0)) % 2) a += d; else b += d; } } }
    return L(s, c('#3a2c2a'), h * 0.012) + P(a, v[1]) + P(b, v[2]);
  },
  mandacaru(r, h, v, c) {
    const q = r() < 0.5 ? 1 : -1, w = h * 0.13, br = (x, y, a) => `M0 ${n1(y)}Q${n1(x * q)} ${n1(y)} ${n1(x * q)} ${n1(a)}`, hs = `M0 0V${n1(-h * 0.88)}${br(h * 0.24, -h * 0.3, -h * 0.7)}${br(-h * 0.22, -h * 0.42, -h * 0.66)}`;
    let e = ''; for (let i = 1; i < 8; i++) e += `M${n1(-w * 0.18)} ${n1(-h * 0.1 * i)}l-2-1.500M${n1(w * 0.18)} ${n1(-h * 0.1 * i - 3)}l2-1.500`;
    return L(hs, v[0], w) + L(hs.replace(/^M0 0/, `M0 ${n1(-2)}`), v[1], w * 0.52) + L(e, c('#e9dfbf'), 0.9) + P(volta(0, -h * 0.95, 8, h * 0.085, h * 0.022, 0), c('#fbf7ee')) + P(bola(0, -h * 0.95, h * 0.022), c('#f4c65f')) + P(bola(h * 0.24 * q, -h * 0.79, h * 0.036), c('#d9536a'));
  },
  guarana(r, h, v, c) {
    let a = '', b = '', s = '', f = '', w = '', o = '';
    for (const [x, y] of [[-0.3, 0.62], [0.32, 0.68], [0, 0.86], [-0.1, 0.48], [0.14, 0.44]]) { const X = x * h, Y = -y * h; s += curva([0, 0], [X * 0.2, Y * 0.6], [X, Y]); [-96, -48, 0, 50, 98].forEach((g, i) => { const d = lente(X, Y, g + x * 40, h * 0.24, h * 0.062); if (i % 2) a += d; else b += d; }); }
    for (const [x, y] of [[-0.24, 0.4], [-0.14, 0.34], [-0.22, 0.28], [0.24, 0.46], [0.33, 0.39], [0.23, 0.34]]) { f += bola(x * h, -y * h, h * 0.056); w += bola(x * h, -y * h + h * 0.006, h * 0.036); o += bola(x * h, -y * h + h * 0.01, h * 0.021); }
    return L(s, c('#7a5641'), h * 0.022) + P(a, v[0]) + P(b, v[1]) + P(f, c('#d8472f')) + P(w, c('#fff6e6')) + P(o, '#2b2118');
  },
  lanterneira(r, h, v, c) {
    let s = '', f = '', a = '', b = '', l = '';
    for (const [x, k] of [[-0.46, 0.74], [0.48, 0.8], [0.06, 1]]) { const q = [[0, 0], [x * h * 0.15, -h * k * 1.08], [x * h, -h * k * 0.8]]; s += curva(...q); for (const t of [0.35, 0.55, 0.75]) { const p = em(...q, t); f += lente(p[0], p[1], rumo(...q, t) + (t * 20 % 2 > 1 ? 62 : -62), h * 0.17, h * 0.042); } const [X, Y] = q[2], z = h * 0.085; a += `M${n1(X)} ${n1(Y)}C${n1(X + z * 1.5)} ${n1(Y + z * 0.6)} ${n1(X + z * 1.1)} ${n1(Y + z * 2.3)} ${n1(X)} ${n1(Y + z * 2.7)}C${n1(X - z * 1.1)} ${n1(Y + z * 2.3)} ${n1(X - z * 1.5)} ${n1(Y + z * 0.6)} ${n1(X)} ${n1(Y)}z`; b += lente(X, Y + z * 0.25, 180, z * 2.2, z * 0.62); l += lente(X, Y - 1, 128, z, z * 0.3) + lente(X, Y - 1, -128, z, z * 0.3); }
    return L(s, v[0], h * 0.02) + P(f, v[1]) + P(a, c('#e8913f')) + P(b, '#ffd978') + P(l, v[1]);
  },
  espiral(r, h, v, c) {
    let s = '', f = '', o = ''; const k = ['#7fa9c9', '#9a8fd0'];
    const rol = (x, y, z, q) => `M${n1(x)} ${n1(y)}c${n1(0)} ${n1(-z * 1.5)} ${n1(q * z * 2)} ${n1(-z * 1.5)} ${n1(q * z * 2)} ${n1(0)}c0 ${n1(z * 1.05)} ${n1(-q * z * 1.35)} ${n1(z * 1.05)} ${n1(-q * z * 1.35)} ${n1(z * 0.05)}c0 ${n1(-z * 0.55)} ${n1(q * z * 0.7)} ${n1(-z * 0.5)} ${n1(q * z * 0.68)} ${n1(z * 0.02)}`;
    for (const [x, e, q] of [[-0.3, 0.58, -1], [0.34, 0.66, 1], [-0.1, 0.84, -1], [0.14, 0.94, 1]]) { const X = x * h * 0.55, Y = -h * e * 0.86; s += `${curva([0, 0], [X * 0.2, Y * 0.5], [X, Y])}${rol(X, Y, h * 0.1, q)}`; o += bola(X + q * h * 0.1, Y + h * 0.006, h * 0.024); }
    for (const g of [-78, -46, 48, 80]) f += lente(0, 0, g, h * 0.3, h * 0.05);
    return L(s, c(k[0]), h * 0.034) + P(f, c('#5a7f9f')) + P(o, c('#f3e3a8'));
  },
  /* ---------------- flores de destaque */
  cattleya(r, h, v, c) {
    let s = '', a = '', b = '', l = '', y = '', f = '';
    for (const [g, k] of [[-34, 0.62], [32, 0.58], [-10, 0.7]]) f += lente(0, 0, g, h * k, h * 0.08, 0.55);
    for (const [x, e] of [[-0.24, 0.76], [0.24, 0.84], [0.02, 0.62]]) { const X = x * h, Y = -e * h, z = h * 0.17; s += curva([0, 0], [X * 0.2, Y * 0.7], [X, Y]); a += lente(X, Y, 0, z, z * 0.26) + lente(X, Y, 128, z, z * 0.25) + lente(X, Y, -128, z, z * 0.25); b += lente(X, Y, 62, z * 1.05, z * 0.62, 0.6) + lente(X, Y, -62, z * 1.05, z * 0.62, 0.6); l += bola(X, Y + z * 0.42, z * 0.38, 1.05); y += bola(X, Y + z * 0.16, z * 0.17); }
    return P(f, v[1]) + L(s, v[0], h * 0.022) + P(a, c('#d79ad0')) + P(b, c('#e7b4df')) + P(l, c('#b23f8f')) + P(y, c('#f5cf62'));
  },
  manaca(r, h, v, c) {
    let a = '', b = '', s = ''; const fl = { '#fbf3f4': '', '#e79bbd': '', '#9c5fb5': '' }, k = Object.keys(fl); let m = '';
    for (const [x, y, z] of [[-0.26, 0.56, 0.2], [0.27, 0.6, 0.2], [0, 0.76, 0.22], [0.02, 0.5, 0.2]]) { s += curva([0, 0], [x * h * 0.3, -y * h * 0.6], [x * h, -y * h]); a += bola(x * h, -y * h, z * h, 0.88); b += bola(x * h - h * 0.02, -y * h - h * 0.04, z * h * 0.7, 0.8); }
    [[-0.34, 0.62], [-0.16, 0.5], [0.16, 0.56], [0.36, 0.66], [-0.14, 0.8], [0.1, 0.9], [0.22, 0.76], [-0.02, 0.66], [-0.28, 0.44], [0.34, 0.48]].forEach(([x, y], i) => { const X = x * h + so(r, -2, 2), Y = -y * h; fl[k[(i + Math.floor(r() * 2)) % 3]] += volta(X, Y, 5, h * 0.078, h * 0.045, so(r, 0, 70), 0.66); m += bola(X, Y, h * 0.014); });
    return L(s, c('#7a5641'), h * 0.03) + P(a, v[0]) + P(b, v[1]) + k.map((q) => P(fl[q], c(q))).join('') + P(m, c('#f5cf62'));
  },
  maracuja(r, h, v, c) {
    let f = '', g = '', s = curva([0, 0], [-h * 0.3, -h * 0.5], [0, -h * 0.72]) + curva([0, -h * 0.72], [h * 0.3, -h * 0.95], [h * 0.36, -h * 0.66]) + curva([-h * 0.14, -h * 0.44], [-h * 0.44, -h * 0.5], [-h * 0.4, -h * 0.72]);
    for (const [x, y, q] of [[-0.13, 0.28, -70], [-0.1, 0.5, 62], [0.2, 0.84, -10], [0.36, 0.6, 130], [-0.26, 0.5, -130], [0.02, 0.08, 74]]) for (const t of [-44, 0, 44]) { const d = lente(x * h, -y * h, q + t, h * (t ? 0.14 : 0.19), h * 0.045); if (t) f += d; else g += d; }
    let p = '', a = '', w = '', o = '', e = '';
    for (const [x, y, z] of [[-0.38, 0.78, 0.17], [0.1, 0.7, 0.2]]) { const X = x * h, Y = -y * h, Z = z * h; p += volta(X, Y, 10, Z, Z * 0.24, 0, 0.6); for (let i = 0; i < 24; i++) { const d = [pol(X, Y, i * 15, Z * 0.26), pol(X, Y, i * 15, Z * 0.74), pol(X, Y, i * 15, Z * 0.88)]; a += `M${d[0].map(n1)}L${d[1].map(n1)}`; w += `M${d[1].map(n1)}L${d[2].map(n1)}`; } o += bola(X, Y, Z * 0.25); e += volta(X, Y, 5, Z * 0.34, Z * 0.09, 36, 0.7); }
    return L(s, v[0], h * 0.022) + P(f, v[1]) + P(g, v[2]) + P(p, c('#efe3f4')) + L(a, c('#6b3c94'), h * 0.01) + L(w, c('#c9a9e2'), h * 0.01) + P(o, c('#e9e59a')) + P(e, c('#8fae4f'));
  },
  brinco(r, h, v, c) {
    let s = '', f = '', a = '', b = '', l = '', f2 = '';
    for (const [x, k] of [[-0.5, 0.72], [0.52, 0.8], [-0.2, 0.98], [0.24, 1]]) { const q = [[0, 0], [x * h * 0.12, -h * k * 1.05], [x * h, -h * k * 0.74]]; s += curva(...q); [0.3, 0.46, 0.62, 0.78].forEach((t, i) => { const p = em(...q, t), d = lente(p[0], p[1], rumo(...q, t) + (i % 2 ? 66 : -66), h * 0.15, h * 0.04); if (i % 2) f += d; else f2 += d; }); const [X, Y] = q[2], z = h * 0.125; s += `M${n1(X)} ${n1(Y)}v${n1(z * 0.5)}`; const y = Y + z * 0.5; b += bola(X, y + z * 1.15, z * 0.5, 1.1); a += lente(X, y - 1, 180, z * 1.1, z * 0.34) + lente(X, y + z * 0.5, 118, z * 1.05, z * 0.26) + lente(X, y + z * 0.5, -118, z * 1.05, z * 0.26) + lente(X, y + z * 0.4, 152, z * 1.2, z * 0.24) + lente(X, y + z * 0.4, -152, z * 1.2, z * 0.24); for (const o of [-2, 0, 2]) l += `M${n1(X + o * 0.6)} ${n1(y + z * 1.5)}L${n1(X + o)} ${n1(y + z * 2.4)}`; }
    return L(s, v[0], h * 0.016) + P(f, v[1]) + P(f2, v[2]) + L(l, c('#f3b9c3'), 1) + P(b, c('#7c4bb0')) + P(a, c('#e14d6d'));
  },
  acucena(r, h, v, c) {
    let f = '', g = '', a = '', b = '', w = '', o = '';
    for (const q of [-0.95, 0.95, -0.55]) f += arco(0, 0, q * h * 0.5, -h * 0.26, h * 0.26, h * 0.03); for (const q of [0.5, -0.2]) g += arco(0, 0, q * h * 0.56, -h * 0.42, h * 0.2, h * 0.03);
    for (const [x, y, t] of [[-0.19, 0.82, -32], [0.19, 0.86, 30]]) { const X = x * h, Y = -y * h, z = h * 0.2; a += lente(X, Y, t - 56, z, z * 0.34, 0.62) + lente(X, Y, t + 56, z, z * 0.34, 0.62) + lente(X, Y, t + 180, z * 0.9, z * 0.34, 0.62); b += lente(X, Y, t, z, z * 0.36, 0.62) + lente(X, Y, t - 118, z * 0.95, z * 0.34, 0.62) + lente(X, Y, t + 118, z * 0.95, z * 0.34, 0.62); w += volta(X, Y, 6, z * 0.52, z * 0.07, t, 0.5); o += bola(X, Y, z * 0.1); }
    return P(f, v[0]) + P(g, v[1]) + L(`M0 0V${n1(-h * 0.72)}L${n1(-h * 0.19)} ${n1(-h * 0.82)}M0 ${n1(-h * 0.72)}L${n1(h * 0.19)} ${n1(-h * 0.86)}`, v[2], h * 0.032) + P(a, c('#b8352f')) + P(b, c('#dd4b3c')) + P(w, c('#fbe9dd')) + P(o, c('#cfe08a'));
  },
  alamanda(r, h, v, c) {
    let s = '', f = '', g = '', p = '', q2 = '', o = '';
    for (const [x, k] of [[-0.42, 0.72], [0.44, 0.78], [0, 0.96]]) { const q = [[0, 0], [x * h * 0.2, -h * k * 0.75], [x * h, -h * k * 0.88]]; s += curva(...q); [0.2, 0.36, 0.52, 0.68, 0.84].forEach((t, i) => { const e = em(...q, t), R = rumo(...q, t), d = lente(e[0], e[1], R - 58, h * 0.19, h * 0.048) + lente(e[0], e[1], R + 58, h * 0.19, h * 0.048); if (i % 2) f += d; else g += d; }); const [X, Y] = q[2], z = h * 0.13; for (let i = 0; i < 5; i++) { const e = pol(X, Y, i * 72 + x * 40, z * 0.62); p += bola(e[0], e[1], z * 0.5); const u = pol(X, Y, i * 72 + x * 40, z * 0.7); q2 += bola(u[0], u[1] - z * 0.06, z * 0.32); } o += bola(X, Y, z * 0.3); }
    return L(s, v[0], h * 0.022) + P(f, v[0]) + P(g, v[1]) + P(p, c('#eab52f')) + P(q2, c('#f9d85f')) + P(o, c('#d0872a'));
  },
  caliandra(r, h, v, c) {
    let s = '', f = '', g = '', a = '', o = '', m = '';
    for (const [x, k] of [[-0.42, 0.66], [0.42, 0.74], [0.02, 0.9]]) { const q = [[0, 0], [x * h * 0.25, -h * k * 0.7], [x * h, -h * k * 0.9]]; s += curva(...q); for (const t of [0.34, 0.6]) for (const l of [-1, 1]) { const e = em(...q, t), R = rumo(...q, t) + l * 58, z = h * 0.25, u = pol(e[0], e[1], R, z), d = penas(e, pol(e[0], e[1], R - 8, z * 0.5), u, 6, h * 0.085, 0.36, 0.1, 66); if (l > 0) f += d; else g += d; } const [X, Y] = q[2], z = h * 0.17; for (let i = 0; i < 19; i++) { const R = -118 + i * 13.1, e = pol(X, Y, R, z * so(r, 0.86, 1.02)); a += `M${n1(X)} ${n1(Y)}L${e.map(n1)}`; o += bola(e[0], e[1], h * 0.011); } m += bola(X, Y, h * 0.032); }
    return L(s, c('#7a5641'), h * 0.022) + P(f, v[0]) + P(g, v[1]) + L(a, c('#d8394a'), h * 0.012) + P(o, c('#ffd27a')) + P(m, c('#9c2a3c'));
  },
  dorminhoca(r, h, v, c) {
    const X = h * 0.06, Y = -h * 0.74, z = h * 0.25, k = r() < 0.5 ? ['#8fb4de', '#b5d0ec'] : ['#b6a2e0', '#d2c5ee'];
    return L(curva([0, 0], [-h * 0.1, -h * 0.4], [X, Y]), v[0], h * 0.034) + P(lente(-h * 0.04, -h * 0.2, -62, h * 0.3, h * 0.08) + lente(-h * 0.04, -h * 0.3, 66, h * 0.28, h * 0.075), v[1]) + P(volta(X, Y, 10, z, z * 0.3, 18, 0.66), c(k[0])) + P(volta(X, Y, 10, z * 0.86, z * 0.28, 0, 0.66), c(k[1])) + P(bola(X, Y, z * 0.5), c('#fbeccb')) +
      L(`M${n1(X - z * 0.3)} ${n1(Y - z * 0.04)}q${n1(z * 0.1)} ${n1(z * 0.11)} ${n1(z * 0.2)} 0M${n1(X + z * 0.1)} ${n1(Y - z * 0.04)}q${n1(z * 0.1)} ${n1(z * 0.11)} ${n1(z * 0.2)} 0M${n1(X - z * 0.08)} ${n1(Y + z * 0.2)}q${n1(z * 0.08)} ${n1(z * 0.07)} ${n1(z * 0.16)} 0`, '#4a3a2c', h * 0.014) + P(bola(X - z * 0.33, Y + z * 0.14, z * 0.07) + bola(X + z * 0.33, Y + z * 0.14, z * 0.07), c('#f0a9a9'));
  },
  nuvem(r, h, v, c) {
    let s = '', a = '', b = '', f = '';
    for (const [x, y, z] of [[-0.34, 0.62, 0.11], [0.32, 0.7, 0.12], [0, 0.9, 0.14]]) { const X = x * h, Y = -y * h, Z = z * h; s += curva([0, 0], [X * 0.15, Y * 0.6], [X, Y + Z * 0.5]); a += bola(X - Z, Y + Z * 0.15, Z * 0.66) + bola(X + Z, Y + Z * 0.12, Z * 0.7) + bola(X, Y + Z * 0.2, Z * 0.8) + bola(X, Y - Z * 0.35, Z * 0.86); b += bola(X - Z * 0.95, Y + Z * 0.02, Z * 0.5) + bola(X + Z * 0.9, Y - Z * 0.04, Z * 0.52) + bola(X - Z * 0.08, Y - Z * 0.5, Z * 0.66) + bola(X, Y, Z * 0.6); }
    for (const g of [-64, -30, 34, 66]) f += lente(0, 0, g, h * 0.3, h * 0.045);
    return L(s, v[0], h * 0.02) + P(f, v[1]) + P(a, c('#c6cfe8')) + P(b, c('#f5f7fd'));
  },
  /* ---------------- baixas: frente */
  flordecoco(r, h, v, c) {
    let s = '', a = '', b = '', l = '';
    for (const [x, k] of [[-0.62, 0.5], [0.66, 0.58], [-0.26, 0.8], [0.3, 0.9], [0.02, 0.56]]) { const X = x * h * 0.8, y = -h * k * 0.72, w = h * 0.26 * (0.6 + k * 0.5); s += `M${n1(X * 0.7)} 0L${n1(X)} ${n1(y)}`; a += `M${n1(X - w)} ${n1(y)}C${n1(X - w)} ${n1(y - w * 1.25)} ${n1(X + w)} ${n1(y - w * 1.25)} ${n1(X + w)} ${n1(y)}Q${n1(X)} ${n1(y + w * 0.34)} ${n1(X - w)} ${n1(y)}z`; b += bola(X - w * 0.18, y - w * 0.46, w * 0.52, 0.55); l += `M${n1(X - w * 0.7)} ${n1(y + 1)}h${n1(w * 1.4)}`; }
    return L(s, c('#e3edc0'), h * 0.085) + P(a, c('#b7dd84')) + P(b, '#e6fbc0') + L(l, c('#8fbf62'), h * 0.03);
  },
  onzehoras(r, h, v, c) {
    let a = '', b = ''; const k = ['#ec6f9a', '#f4a13f', '#f6d155', '#e85a5a'], fl = {};
    lados(11).forEach((g, i) => { const x = g * h * 0.7, d = lente(x * 0.8, 0, g * 62 + so(r, -12, 12), h * 0.5, h * 0.085) + lente(x * 0.6, 0, g * 30 + so(r, -12, 12), h * 0.56, h * 0.08); if (i % 2) a += d; else b += d; });
    let m = ''; [[-0.62, 0.48], [-0.2, 0.7], [0.24, 0.6], [0.64, 0.5], [0.02, 0.36]].forEach(([x, y], i) => { const q = k[(i + Math.floor(r() * 2)) % 4], X = x * h, Y = -y * h; fl[q] = (fl[q] || '') + volta(X, Y, 5, h * 0.23, h * 0.16, so(r, 0, 70), 0.66); m += bola(X, Y, h * 0.05); });
    return P(a, v[1]) + P(b, v[2]) + Object.keys(fl).map((q) => P(fl[q], c(q))).join('') + P(m, c('#fff0b5'));
  },
  coroadefrade(r, h, v, c) {
    const R = h * 0.42, y = -R * 0.86; let n = '', e = '', p = '';
    for (const g of [-0.66, -0.34, 0, 0.34, 0.66]) { n += curva([g * R * 0.5, y - R * 0.84], [g * R * 1.75, y], [g * R * 0.62, y + R * 0.86]); for (const t of [0.25, 0.5, 0.75]) { const q = em([g * R * 0.5, y - R * 0.84], [g * R * 1.75, y], [g * R * 0.62, y + R * 0.86], t); e += `M${n1(q[0] - 1.6)} ${n1(q[1] - 1)}l3.200 2M${n1(q[0] + 1.6)} ${n1(q[1] - 1)}l-3.200 2`; } }
    for (const [x, q] of [[-0.16, 0.05], [0.12, 0.12], [0, -0.05], [0.2, -0.02]]) p += bola(x * R, y - R * (1.22 + q), R * 0.07);
    return P(bola(0, y, R, 0.94), v[1]) + L(n, v[0], h * 0.03) + L(e, c('#efe2bd'), 0.8) + P(`M${n1(-R * 0.4)} ${n1(y - R * 0.84)}V${n1(y - R * 1.15)}Q0 ${n1(y - R * 1.62)} ${n1(R * 0.4)} ${n1(y - R * 1.15)}V${n1(y - R * 0.84)}Q0 ${n1(y - R * 0.7)} ${n1(-R * 0.4)} ${n1(y - R * 0.84)}z`, c('#c2503f')) + P(p, c('#f19ab4'));
  },
  dormideira(r, h, v, c) {
    let s = '', a = '', b = '', f = '', o = '', g = '';
    for (const [x, k] of [[-0.9, 0.5], [0.92, 0.56], [-0.42, 0.82], [0.46, 0.76]]) { const q = [[0, 0], [x * h * 0.4, -h * k * 0.9], [x * h * 0.9, -h * k * 0.8]]; s += curva(...q); for (const t of [-34, 0, 34]) { const u = pol(...q[2], rumo(...q, 0.95) + t, h * 0.42), d = penas(q[2], pol(...q[2], rumo(...q, 0.95) + t, h * 0.2), u, 5, h * 0.17, 0.4, 0.06, 66); if (t) a += d; else b += d; } }
    for (const [x, y] of [[-0.12, 0.84], [0.24, 1]]) { const X = x * h, Y = -y * h * 0.92; s += `M0 0L${n1(X)} ${n1(Y)}`; for (let i = 0; i < 20; i++) g += `M${n1(X)} ${n1(Y)}L${pol(X, Y, i * 18, h * 0.16).map(n1)}`; f += bola(X, Y, h * 0.105); o += bola(X - h * 0.02, Y - h * 0.03, h * 0.055); }
    return L(s, c('#8f6a5a'), h * 0.03) + P(a, v[1]) + P(b, v[2]) + L(g, c('#eda0c8'), h * 0.02) + P(f, c('#dd78ae')) + P(o, c('#f6c3dd'));
  },
  neorregelia(r, h, v, c) {
    let a = '', b = '', d = ''; const q = r() < 0.5 ? ['#c8344c', '#e8687a'] : ['#b53a86', '#dd74b4'];
    for (const g of [-88, -62, 64, 88]) a += lente(0, -1, g, h * 1.02, h * 0.13, 0.6); for (const g of [-40, -18, 20, 42]) b += lente(0, -1, g, h * 0.98, h * 0.13, 0.6);
    for (const g of [-70, -38, -8, 24, 56, 78]) d += lente(0, -1, g, h * 0.58, h * 0.12, 0.6);
    return P(a, v[0]) + P(b, v[1]) + P(d, c(q[0])) + P([-44, -12, 18, 50].map((g) => lente(0, -1, g, h * 0.38, h * 0.09, 0.6)).join(''), c(q[1])) + P(bola(0, -h * 0.13, h * 0.1, 0.7), c('#6b5bb5'));
  },
  abacaxi(r, h, v, c) {
    const y = -h * 0.58, w = h * 0.15, k = h * 0.2; let a = '', b = '', n = '';
    for (const g of [-80, -52, 54, 82]) a += lente(0, 0, g, h * 0.62, h * 0.06, 0.4); for (const g of [-28, 30]) b += lente(0, 0, g, h * 0.52, h * 0.06, 0.4);
    for (let i = -2; i < 3; i++) n += `M${n1(-w * 0.9)} ${n1(y + i * k * 0.36 - k * 0.14)}L${n1(w * 0.9)} ${n1(y + i * k * 0.36 + k * 0.3)}M${n1(w * 0.9)} ${n1(y + i * k * 0.36 - k * 0.14)}L${n1(-w * 0.9)} ${n1(y + i * k * 0.36 + k * 0.3)}`;
    return P(a, v[0]) + L(`M0 0V${n1(y)}`, v[1], h * 0.06) + P(b, v[1]) + P([-46, -24, 0, 24, 46].map((g) => lente(0, y - k * 0.8, g, h * 0.27, h * 0.045)).join(''), v[2]) + P(bola(0, y, w, k / w), c('#e0913f')) + P(bola(-w * 0.16, y - k * 0.16, w * 0.68, k / w), c('#f2b655')) + L(n, c('#b96a2c'), 0.9);
  },
  drosera(r, h, v, c) {
    let s = '', a = '', o = '', p = '';
    for (const [g, k] of [[-84, 0.7], [82, 0.74], [-58, 0.86], [56, 0.84], [-28, 0.96], [28, 0.94], [0, 1]]) { const e = pol(0, 0, g, h * k * 0.72); s += `M0 0L${e.map(n1)}`; const z = h * 0.13, m = pol(e[0], e[1], g, z * 0.8); a += bola(m[0], m[1], z * 0.82); for (let i = 0; i < 9; i++) { const q = pol(m[0], m[1], i * 40, z * 1.45); p += `M${m.map(n1)}L${q.map(n1)}`; o += bola(q[0], q[1], h * 0.026); } }
    return L(s, v[2], h * 0.045) + L(p, c('#d8394a'), h * 0.018) + P(a, c('#b9c65a')) + P(o, c('#ff8f9c'));
  },
  trevo(r, h, v, c) {
    let s = '', a = '', b = '', o = '';
    for (const [x, k] of [[-0.74, 0.5], [0.76, 0.56], [-0.32, 0.86], [0.36, 0.94], [0.02, 0.6]]) { const X = x * h * 0.9, Y = -h * k * 0.86, z = h * 0.17; s += curva([0, 0], [X * 0.4, Y * 0.5], [X, Y]); for (let i = 0; i < 7; i++) { const e = pol(X, Y, i * 51.4 + so(r, 0, 20), z); a += bola(e[0], e[1], z * 0.56, 0.9); const u = pol(X, Y, i * 51.4 + 8, z * 0.78); b += bola(u[0], u[1], z * 0.24); } o += bola(X, Y, z * 0.24); }
    return L(s, v[0], h * 0.036) + P(a, v[1]) + P(b, v[2]) + P(o, c('#f4d774'));
  },
  botaodelua(r, h, v, c) {
    let s = '', a = '', b = '', l = '', f = '';
    for (const [x, k] of [[-0.6, 0.56], [0.62, 0.62], [-0.2, 0.92], [0.24, 0.8]]) { const X = x * h * 0.9, Y = -h * k * 0.8, z = h * 0.17; s += curva([0, 0], [X * 0.3, Y * 0.5], [X, Y]); a += bola(X, Y, z); b += bola(X + z * 0.2, Y - z * 0.14, z * 0.74); l += bola(X - z * 0.3, Y + z * 0.1, z * 0.14) + bola(X - z * 0.02, Y + z * 0.5, z * 0.1); }
    for (const q of [-78, -50, -20, 24, 52, 80]) f += lente(0, 0, q, h * 0.42, h * 0.07);
    return L(s, c('#7f93ad'), h * 0.036) + P(f, c('#5d8391')) + P(a, c('#b9c3e0')) + P(b, '#f4f5ff') + P(l, c('#98a5cb'));
  },
  /* ---------------- rasteiras: beirada */
  peperomia(r, h, v, c) {
    let s = '', a = '', n = '';
    [[-1.3, 0.34], [-0.7, 0.66], [0, 0.82], [0.72, 0.62], [1.32, 0.38], [-0.34, 0.3], [0.38, 0.28]].forEach(([x, y]) => { const X = x * h, Y = -y * h, z = h * 0.34; s += curva([x * h * 0.3, 0], [X * 0.6, Y * 0.6], [X, Y]); a += bola(X, Y, z, 0.88); for (const g of [-58, -28, 0, 28, 58]) n += `M${n1(X)} ${n1(Y + z * 0.5)}Q${n1(X + g * z * 0.014)} ${n1(Y)} ${n1(X + g * z * 0.009)} ${n1(Y - z * 0.66)}`; });
    return L(s, c('#a8503f'), h * 0.07) + P(a, v[0]) + L(n, v[2], h * 0.055);
  },
  fitonia(r, h, v, c) {
    let a = '', b = '', n = ''; const k = r() < 0.5 ? '#f09db4' : '#f4ece0';
    [[-1.3, -76, 0.9], [1.3, 76, 0.9], [-0.8, -46, 1], [0.84, 48, 1], [-0.34, -20, 1.06], [0.38, 22, 1.04], [0, 0, 1.1]].forEach(([x, g, q], i) => { const X = x * h * 0.5, l = h * 0.86 * q, d = lente(X, 0, g, l, l * 0.42, 0.52); if (i % 2) a += d; else b += d; n += `M${n1(X)} 0L${pol(X, 0, g, l * 0.86).map(n1)}`; for (const t of [0.34, 0.58]) { const p = pol(X, 0, g, l * t); for (const u of [-46, 46]) n += `M${p.map(n1)}L${pol(p[0], p[1], g + u, l * 0.2).map(n1)}`; } });
    return P(a, v[0]) + P(b, v[1]) + L(n, c(k), h * 0.05);
  },
  amendoim(r, h, v, c) {
    let a = '', b = '', f = '', o = '';
    for (let i = 0; i < 9; i++) { const X = (i / 8 - 0.5) * h * 2.8, Y = -h * (0.28 + 0.4 * (i % 2) + so(r, 0, 0.12)), z = h * 0.22; for (const g of [-118, -42, 42, 118]) { const e = pol(X, Y, g, z * 0.8), d = bola(e[0], e[1], z * 0.66, 0.8); if (i % 2) a += d; else b += d; } }
    for (const [x, y] of [[-0.95, 0.72], [0.1, 0.94], [0.98, 0.7]]) { const X = x * h, Y = -y * h; f += bola(X - h * 0.1, Y, h * 0.15) + bola(X + h * 0.1, Y, h * 0.15) + bola(X, Y - h * 0.08, h * 0.14); o += bola(X, Y + h * 0.05, h * 0.06); }
    return P(b, v[1]) + P(a, v[2]) + P(f, c('#f4cb3f')) + P(o, c('#d98e2c'));
  },
  cobrinha(r, h, v, c) {
    const A = [[-h * 1.5, 0], [-h * 0.9, -h * 1.5], [-h * 0.1, -h * 0.35]], B = [A[2], [h * 0.6, h * 0.25], [h * 1.5, -h * 0.72]]; let a = '', b = '', o = '';
    for (const q of [A, B]) [0.16, 0.5, 0.86].forEach((t, i) => { const p = em(...q, t), e = pol(p[0], p[1], rumo(...q, t) + (i % 2 ? 84 : -84), h * 0.16), d = volta(e[0], e[1], 5, h * 0.3, h * 0.11, so(r, 0, 70), 0.5); if (i % 2) a += d; else b += d; o += bola(e[0], e[1], h * 0.07); });
    return L(curva(...A) + curva(...B), c('#7d6aa8'), h * 0.09) + P(a, c('#b9a4e0')) + P(b, c('#f0cf74')) + P(o, c('#fff6dc'));
  },
};
/* id, nome, grupo, largura, cor da flor, uma frase. `*` no nome = inventada */
const LISTA = [
  ['samambaiacu', 'Samambaiaçu', 'alta', 0.95, '', 'Samambaia que vira árvore. Cresce poucos centímetros por ano.'],
  ['acaizeiro', 'Açaizeiro', 'alta', 0.75, '', 'Palmeira que nasce em touceira na beira dos rios da Amazônia.'],
  ['heliconia', 'Helicônia', 'alta', 0.75, 'vermelho', 'As partes vermelhas são folhas modificadas; a flor fica escondida dentro.'],
  ['embauba', 'Embaúba', 'alta', 0.85, '', 'O tronco é oco e costuma ser casa de formigas.'],
  ['taquara', 'Taquara', 'alta', 0.55, '', 'Bambu nativo, bom de fazer cesto e pipa.'],
  ['araucaria', 'Araucária', 'alta', 0.85, '', 'O pinheiro do Sul, que dá o pinhão.'],
  ['ipe', 'Ipê-amarelo', 'alta', 0.85, 'amarelo', 'Perde as folhas antes de se cobrir de flor.'],
  ['guaimbe', 'Guaimbê', 'media', 1.1, '', 'Folha grande toda recortada, comum na Mata Atlântica.'],
  ['tinhorao', 'Tinhorão', 'media', 0.95, 'rosa', 'Some no tempo frio e rebrota do bulbo.'],
  ['calateia', 'Calateia-zebra', 'media', 1.1, '', 'Levanta as folhas à noite, como quem vai dormir.'],
  ['imperial', 'Bromélia-imperial', 'media', 1.15, 'amarelo', 'Guarda água no meio das folhas, e muito bicho bebe ali.'],
  ['capimdourado', 'Capim-dourado', 'media', 0.9, 'branco', 'Do Jalapão. Brilha como ouro depois de seco.'],
  ['cavalinha', 'Cavalinha', 'media', 0.6, '', 'Parente de plantas mais antigas que os dinossauros.'],
  ['avenca', 'Avenca', 'media', 1.1, '', 'A água escorre pela folha sem molhar.'],
  ['mandacaru', 'Mandacaru', 'media', 0.65, 'branco', 'A flor abre de noite e murcha de manhã.'],
  ['guarana', 'Guaraná', 'media', 0.85, 'vermelho', 'O fruto aberto parece um olho.'],
  ['lanterneira', 'Lanterneira*', 'media', 1, 'laranja', 'Acende as lanternas quando você apaga a luz.'],
  ['espiral', 'Espiral-do-sono*', 'media', 0.7, 'azul', 'Enrola uma volta a cada ciclo bem dormido.'],
  ['cattleya', 'Catleia', 'flor', 0.8, 'lilas', 'A orquídea chamada de rainha do Nordeste.'],
  ['manaca', 'Manacá-da-serra', 'flor', 0.9, 'rosa', 'A mesma flor nasce branca, fica rosa e termina roxa.'],
  ['maracuja', 'Flor-de-maracujá', 'flor', 1, 'lilas', 'Cada flor dura só um dia.'],
  ['brinco', 'Brinco-de-princesa', 'flor', 1.1, 'vermelho', 'Pendurada assim para o beija-flor alcançar.'],
  ['acucena', 'Açucena', 'flor', 0.95, 'vermelho', 'Passa meses só no bulbo e floresce de repente.'],
  ['alamanda', 'Alamanda', 'flor', 1, 'amarelo', 'Trepadeira que floresce quase o ano todo no calor.'],
  ['caliandra', 'Caliandra', 'flor', 1, 'vermelho', 'A esponjinha vermelha do Cerrado.'],
  ['dorminhoca', 'Dorminhoca*', 'flor', 0.65, 'azul', 'Fecha os olhos às dez e não atende ninguém.'],
  ['nuvem', 'Flor-de-nuvem*', 'flor', 0.95, 'branco', 'Chove bem fininho embaixo dela.'],
  ['flordecoco', 'Flor-de-coco', 'baixa', 1.5, '', 'É um cogumelo, e brilha verde no escuro de verdade.'],
  ['onzehoras', 'Onze-horas', 'baixa', 1.7, 'rosa', 'Abre com o sol alto e fecha à tarde.'],
  ['coroadefrade', 'Coroa-de-frade', 'baixa', 0.95, 'vermelho', 'O cacto redondo da Caatinga ganha o chapéu quando fica adulto.'],
  ['dormideira', 'Dormideira', 'baixa', 1.9, 'rosa', 'Fecha as folhas ao toque e também para passar a noite.'],
  ['neorregelia', 'Neorregélia', 'baixa', 1.8, 'vermelho', 'O miolo fica vermelho quando ela vai florir.'],
  ['abacaxi', 'Abacaxi-do-mato', 'baixa', 1.1, 'laranja', 'O abacaxi é uma bromélia, e nasceu por aqui.'],
  ['drosera', 'Drósera', 'baixa', 1.5, 'vermelho', 'As gotas parecem orvalho, mas são cola para pegar inseto.'],
  ['trevo', 'Trevo-de-sete-folhas*', 'baixa', 1.5, 'amarelo', 'Dá sorte por uma semana inteira.'],
  ['botaodelua', 'Botão-de-lua*', 'baixa', 1.3, 'branco', 'Míngua e enche junto com a lua.'],
  ['peperomia', 'Peperômia-melancia', 'rasteira', 3, '', 'A folha tem as listras da casca da melancia.'],
  ['fitonia', 'Fitônia', 'rasteira', 2.4, '', 'Desmaia quando falta água e levanta quando molham.'],
  ['amendoim', 'Grama-amendoim', 'rasteira', 2.9, 'amarelo', 'Parente do amendoim, forra o chão de amarelo.'],
  ['cobrinha', 'Cobrinha-de-estrelas*', 'rasteira', 3, 'lilas', 'Procura o lugar mais escuro para brilhar.'],
];
export const ESPECIES = LISTA.map(([id, nome, grupo, larg, cor, sobre]) => ({ id, nome: nome.replace('*', ''), inventada: nome.endsWith('*'), grupo, larg, cor, sobre }));
export const POR_ID = Object.fromEntries(ESPECIES.map((e) => [e.id, e]));
export const desenhar = (id, r, h, v, c) => D[id](r, h, v, c);
