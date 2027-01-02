/* O que todas as telas usam: estado, pedidos ao servidor, molas, avisos, folhas (paineis) e icones. */
export const S = { user: null, sono: null };
export const prefs = () => (S.user && S.user.prefs) || {};
export const $ = (s, el = document) => el.querySelector(s);
export const reduz = () => !!prefs().reduce_motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));

export function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }

export class ErroApi extends Error { constructor(msg, status) { super(msg); this.status = status; } }
export async function api(metodo, url, corpo, ms = 12000) {
  let r; const corta = new AbortController(), t = setTimeout(() => corta.abort(), ms);      // Tailscale desligado nao responde nunca: desiste e guarda
  try {
    r = await fetch(url, { method: metodo, credentials: 'same-origin', signal: corta.signal, headers: { 'X-SL': '1', 'X-TZ': Intl.DateTimeFormat().resolvedOptions().timeZone || '', ...(corpo !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: corpo === undefined ? undefined : JSON.stringify(corpo) });
  } catch { throw new ErroApi('Sem conexão com o Sleeptarium. Confira a internet e o Tailscale.', 0); } finally { clearTimeout(t); }
  const d = await r.json().catch(() => null);
  if (!r.ok || !d) {
    if (r.status === 401 && S.user) { S.user = null; dispatchEvent(new Event('sl-saiu')); }
    throw new ErroApi((d && d.error) || 'O servidor não respondeu direito. Tente de novo.', r.ok ? 500 : r.status);
  }
  return d;
}

let guardaT = 0, pend = {}, indo = {};
const mandarPrefs = () => {
  clearTimeout(guardaT); if (!S.user || !Object.keys(pend).length) return;
  const q = indo = pend, eu = S.user.id; pend = {};
  api('PATCH', '/api/me/prefs', q).catch((e) => { if (e.status) aviso(e.message); else if (S.user?.id === eu) pend = { ...q, ...pend }; }).finally(() => { if (indo === q) indo = {}; });     // sem conexao: guarda e tenta quando voltar
};
for (const ev of ['online', 'pagehide']) addEventListener(ev, mandarPrefs);
addEventListener('sl-saiu', () => { pend = {}; indo = {}; });     // nada de uma conta passa para a outra
document.addEventListener('visibilitychange', mandarPrefs);
export const comPendentes = (u) => { if (u) Object.assign(u.prefs, indo, pend); return u; };     // o que ainda nao chegou ao servidor vale mais

export function guardarPrefs(p) {             // aplica na hora, grava em seguida (junta varias mudancas)
  if (!S.user) return;
  Object.assign(S.user.prefs, p); Object.assign(pend, p); aplicarTema();
  clearTimeout(guardaT); guardaT = setTimeout(mandarPrefs, 350);
}
export const TEMAS = [['terrario', 'Terrário'], ['branco', 'Branco'], ['preto', 'Preto']];
export function aplicarTema() {
  let t = prefs().theme;
  try { if (t) localStorage.setItem('sl-tema', t); else t = localStorage.getItem('sl-tema'); } catch { /* navegador sem memoria: usa o padrao */ }
  const r = document.documentElement, h = new Date().getHours();
  r.dataset.tema = t || 'terrario'; r.dataset.luz = h >= 6 && h < 18 ? 'dia' : 'noite';       // o tema Terrario escurece sozinho de noite
  r.classList.toggle('sem-movimento', !!prefs().reduce_motion); r.classList.toggle('sem-vidro', !!prefs().reduce_transparency);
  $('meta[name=theme-color]').content = S.sono?.aberto ? '#0a1311' : getComputedStyle(r).getPropertyValue('--fundo').trim();
}

/* ---------------- mola: anima do valor ATUAL, com a velocidade atual; pode ser agarrada e revertida a qualquer hora */
export class Mola {
  constructor(v, fn) { this.x = v; this.v = 0; this.alvo = v; this.fn = fn; this.raf = 0; }
  ir(alvo, { v, resposta = 0.4, amort = 1 } = {}) {
    this.alvo = alvo; if (v !== undefined) this.v = v;
    this.w = (2 * Math.PI) / resposta; this.z = amort;
    if (reduz()) { this.pular(alvo); return Promise.resolve(); }
    const p = new Promise((r) => { const antes = this.fim; if (antes) antes(); this.fim = r; });
    if (!this.raf) { this.t = performance.now(); this.raf = requestAnimationFrame((t) => this.passo(t)); }
    return p;
  }
  passo(t) {
    let dt = Math.min(0.12, Math.max(0, (t - this.t) / 1000)); this.t = t;
    while (dt > 0) { const h = Math.min(dt, 1 / 240); this.v += (-this.w * this.w * (this.x - this.alvo) - 2 * this.z * this.w * this.v) * h; this.x += this.v * h; dt -= h; }
    const escala = Math.max(1, Math.abs(this.alvo));
    if (Math.abs(this.x - this.alvo) < 0.001 * escala && Math.abs(this.v) < 0.01 * escala) { this.pular(this.alvo); return; }
    this.fn(this.x); this.raf = requestAnimationFrame((q) => this.passo(q));
  }
  parar() { cancelAnimationFrame(this.raf); this.raf = 0; const f = this.fim; this.fim = null; if (f) f(); }
  pular(v) { this.parar(); this.x = this.alvo = v; this.v = 0; this.fn(v); }
}
export const projeta = (v, d = 0.998) => ((v / 1000) * d) / (1 - d);
export const elastico = (passou, tam) => (passou * tam * 0.55) / (tam + 0.55 * Math.abs(passou));
export class Rastro {                         // velocidade do dedo nos ultimos 100 ms
  constructor() { this.p = []; }
  poe(x, t = performance.now()) { this.p.push([x, t]); while (this.p.length > 2 && t - this.p[0][1] > 100) this.p.shift(); }
  vel(t = performance.now()) { const a = this.p[0], b = this.p[this.p.length - 1]; return !a || t - b[1] > 80 || b[1] === a[1] ? 0 : ((b[0] - a[0]) / (b[1] - a[1])) * 1000; }
}

/* ---------------- avisos curtos embaixo (com acao opcional: Desfazer) */
let avisoT = 0;
export function aviso(texto, acao, fn, ms = acao ? 7000 : 4200) {
  const c = $('#avisos'); clearTimeout(avisoT);
  const a = el(`<div class="aviso vidro" role="status"><span>${esc(texto)}</span>${acao ? `<button type="button">${esc(acao)}</button>` : ''}</div>`);
  c.replaceChildren(a); requestAnimationFrame(() => a.classList.add('on'));
  const some = () => { a.classList.remove('on'); setTimeout(() => a.remove(), 260); };
  if (acao) $('button', a).onclick = () => { clearTimeout(avisoT); some(); fn(); };
  avisoT = setTimeout(some, ms);
}

/* ---------------- folha: painel que sobe da borda e desce com o dedo. veu=false deixa o fundo claro (ajustes ao vivo) */
export function folha({ titulo, corpo, veu = true, classe = '' }) {
  const d = el(`<dialog class="folha-tela ${veu ? 'com-veu' : ''} ${classe}" aria-label="${esc(titulo)}"><div class="folha vidro grosso"><div class="pega"><i></i></div>
    <header><h2>${esc(titulo)}</h2><button type="button" class="redondo fechar" aria-label="Fechar">${ic('x')}</button></header><div class="folha-corpo"></div></div></dialog>`);
  const f = $('.folha', d);
  $('.folha-corpo', d).append(...[corpo].flat());
  document.body.append(d); d.showModal(); $('.fechar', d).blur();
  const larga = () => innerWidth > 700;
  const m = new Mola(1, (y) => { f.style.transform = larga() ? `scale(${1 - 0.04 * y})` : `translateY(${y * 100}%)`; f.style.opacity = larga() ? 1 - y : 1; d.style.setProperty('--veu', Math.max(0, 1 - y)); });
  m.fn(1); m.ir(0, { resposta: 0.35 });
  let acabou; const fim = new Promise((r) => { acabou = r; });
  const fechar = async (v) => { if (d.dataset.saindo) return; d.dataset.saindo = 1; await m.ir(1, { resposta: 0.3 }); d.close(); d.remove(); acabou(v); };
  d.addEventListener('cancel', (e) => { e.preventDefault(); fechar(); });
  d.addEventListener('pointerdown', (e) => { if (e.target === d) fechar(); });
  $('.fechar', d).onclick = () => fechar();
  for (const p of [$('.pega', d), $('header', d)]) p.addEventListener('pointerdown', (e) => {
    if (larga() || e.target.closest('button')) return;
    p.setPointerCapture(e.pointerId); m.parar(); const y0 = e.clientY, x0 = m.x, h = f.offsetHeight, r = new Rastro(); r.poe(y0);
    p.onpointermove = (q) => { r.poe(q.clientY); const y = x0 + (q.clientY - y0) / h; m.x = y < 0 ? elastico(y, 0.3) : y; m.fn(m.x); };
    p.onpointerup = p.onpointercancel = () => { p.onpointermove = p.onpointerup = p.onpointercancel = null; const v = r.vel() / h; m.v = v;
      if (m.x + projeta(v, 0.995) > 0.45) { d.dataset.saindo = 1; m.ir(1, { v, resposta: 0.3 }).then(() => { d.close(); d.remove(); acabou(); }); } else m.ir(0, { v, resposta: 0.3, amort: 0.85 }); };
  });
  return { el: d, fechar, fim };
}
/* confirmacao so para o que nao tem volta */
export function confirma({ titulo, texto, acao, digitar }) {
  const c = el(`<form class="pilha"><p>${esc(texto)}</p>${digitar ? `<label class="campo"><span>Digite <b>${esc(digitar)}</b> para confirmar</span><input autocomplete="off" autocapitalize="none" spellcheck="false"></label>` : ''}
    <div class="botoes"><button type="button" class="bt nao">Cancelar</button><button class="bt perigo">${esc(acao)}</button></div></form>`);
  const f = folha({ titulo, corpo: c });
  if (digitar) { const b = $('.perigo', c), i = $('input', c); b.disabled = true; i.oninput = () => { b.disabled = i.value.trim() !== digitar; }; }
  $('.nao', c).onclick = () => f.fechar(false);
  c.onsubmit = (e) => { e.preventDefault(); f.fechar(true); };
  return f.fim.then((v) => v === true);
}

const T = {
  x: '<path d="M6 6l12 12M18 6L6 18"/>', volta: '<path d="M14.500 5L8 12l6.500 7"/>', dir: '<path d="M9.500 5l6.500 7-6.500 7"/>', mais: '<path d="M12 5v14M5 12h14"/>',
  ajustes: '<path d="M4 7.500h9M18 7.500h2M4 16.500h2M11 16.500h9"/><circle cx="15.500" cy="7.500" r="2.500"/><circle cx="8.500" cy="16.500" r="2.500"/>',
  dormir: '<path d="M19.500 14.200A8 8 0 1 1 9.800 4.500a6.300 6.300 0 0 0 9.700 9.700z"/>',
  despertador: '<circle cx="12" cy="13" r="7.200"/><path d="M12 9v4.200l2.700 1.700M4.200 6.800 7 4.300M19.800 6.800 17 4.300"/>',
  cochilo: '<path d="M4.500 11.500h7l-7 8h7M14 4.500h5.500L14 11h5.500"/>',
  esqueci: '<rect x="4" y="5.500" width="16" height="14.500" rx="3.500"/><path d="M8.500 3.500v4M15.500 3.500v4M12 10.300v6M9 13.300h6"/>',
  tela: '<rect x="7" y="3" width="10" height="18" rx="2.800"/><path d="M11 18h2"/>',
  cafe: '<path d="M5 9h11v5.500a4.500 4.500 0 0 1-4.500 4.500h-2A4.500 4.500 0 0 1 5 14.500zM16 10.500h1.200a2.300 2.300 0 0 1 0 4.600H16M8.500 3.500v2.500M12.500 3.500v2.500"/>',
  comida: '<path d="M4 12h16a8 8 0 0 1-5 7.400H9A8 8 0 0 1 4 12zM7.500 9c0-1.500 1.500-1.500 1.500-3M12 9c0-1.500 1.500-1.500 1.500-3M16.500 9c0-1 .8-1.300.8-2.300"/>',
  alcool: '<path d="M7.500 3.500h9l.5 4.500a5 5 0 0 1-10 0zM12 13v7M8.500 20.500h7M7.200 8h9.600"/>',
  treino: '<path d="M8 12h8M6.500 7v10M17.500 7v10M3.800 9.500v5M20.200 9.500v5"/>',
  estresse: '<path d="M13 3.500 6 13.500h5.500L11 20.500l7-10h-5.500z"/>',
  jarros: '<path d="M9 3.500h6M10 3.500v4C7 9 4.500 11.500 4.500 15a5.500 5.500 0 0 0 5.500 5.500h4a5.500 5.500 0 0 0 5.500-5.500C19.500 11.500 17 9 14 7.500v-4"/><path d="M12 17.500v-4M12 14.500c0-2 1.500-3 3-3M12 15.500c0-1.500-1.200-2.300-2.500-2.300"/>',
  calendario: '<rect x="4" y="5.500" width="16" height="14.500" rx="3"/><path d="M4 10h16M8.500 3.500v3.500M15.500 3.500v3.500"/>', padroes: '<path d="M5 19.500V13M12 19.500V5M19 19.500v-9.500"/>',
  estrela: '<path d="M12 3.800l2.500 5.200 5.700.8-4.100 4 1 5.700L12 16.800l-5.100 2.700 1-5.700-4.100-4 5.700-.8z"/>',
  imagem: '<rect x="4" y="4.500" width="16" height="15" rx="3"/><circle cx="9" cy="9.800" r="1.600"/><path d="M4.500 17l4.500-4 3.500 3 3-2.800 4.300 3.800"/>',
  folha: '<path d="M5 19C4 10 9 4.500 19.500 4.500 20 14 15 19.500 7.500 17.500M5 19c1.500-4.500 4.500-7.500 9-9.500"/>',
};
export const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${T[n]}</svg>`;
/* vibracao media em todo botao, link e chave (pedido do Igor). Um lugar so: no clique, e nao ao encostar o dedo, para nao tremer quando a pessoa
   comeca a rolar a tela em cima de um botao. O rotulo de uma chave repete o clique nela mesma, entao so conta a chave. */
const MEDIA = 30;
addEventListener('click', (e) => { if (!e.isTrusted || !e.target.closest?.('button, a[href], input[type=checkbox]')) return; try { navigator.vibrate?.(MEDIA); } catch { /* aparelho sem vibracao */ } }, true);
export const novoId = () => [...crypto.getRandomValues(new Uint8Array(10))].map((x) => x.toString(16).padStart(2, '0')).join('');

/* vistas dentro de uma aba (Jarros, Padroes): troca ja no toque e a pilula desliza. `est` = { vista, mola } fica com quem chama e sobrevive aos redesenhos */
export const htmlSegmento = (vistas, painel) => `<div class="segmento" role="tablist" aria-label="O que ver"><i></i>${vistas.map(([id, n]) => `<button type="button" role="tab" id="aba-${id}" aria-controls="${painel}" data-v="${id}">${n}</button>`).join('')}</div>`;
export function segmento(raiz, vistas, painel, est, desenha) {
  const s = $('.segmento', raiz), i = $('i', s), onde = () => vistas.findIndex((x) => x[0] === est.vista), antes = est.mola?.x ?? onde();
  est.mola?.parar(); est.mola = new Mola(antes, (x) => { i.style.transform = `translateX(${x * 100}%)`; }); est.mola.fn(antes);
  const mostra = (anda) => {
    for (const b of s.querySelectorAll('button')) { const sim = b.dataset.v === est.vista; b.setAttribute('aria-selected', String(sim)); b.tabIndex = sim ? 0 : -1; }
    const v = $('#' + painel, raiz); v.setAttribute('aria-labelledby', 'aba-' + est.vista); desenha(v, est.vista);
    if (anda) est.mola.ir(onde(), { resposta: 0.3 }); else est.mola.pular(onde());
  };
  const vai = (id) => { if (id && id !== est.vista) { est.vista = id; mostra(true); } };
  s.addEventListener('pointerdown', (e) => vai(e.target.dataset.v)); s.addEventListener('click', (e) => vai(e.target.dataset.v));
  s.onkeydown = (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { vai(vistas.find((x) => x[0] !== est.vista)[0]); $(`[data-v=${est.vista}]`, s).focus(); } };
  mostra(false);
}
