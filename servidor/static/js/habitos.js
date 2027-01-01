/* "Como foi o dia?": o que pode mexer com o sono. Uma linha na aba Dormir; o painel com os seis abre ao toque.
   A marcacao do dia fica so neste aparelho ate a pessoa deitar; ai vai junto com a noite. Tres estados: nulo = nao informou, [] = nada disso, [ids].
   Os ids sao os mesmos de HABITOS em servidor/sono.py (testes/test_regras.py compara). */
import { S, el, folha, ic } from './nucleo.js';
import { agoraMin } from './sono.js';

export const HABITOS = [['tela', 'Tela', 'na última hora'], ['cafe', 'Café ou energético', 'à tarde ou à noite'], ['comida', 'Comida pesada', 'à noite'],
  ['alcool', 'Álcool', 'mesmo pouco'], ['treino', 'Treino', 'à noite'], ['estresse', 'Dia estressante', 'mais que o normal']];
const CURTO = { tela: 'Tela', cafe: 'Café', comida: 'Comida pesada', alcool: 'Álcool', treino: 'Treino', estresse: 'Estresse' };
const VALE = 18 * 60;                          // minutos sem mexer: depois disso o dia ja e outro
export const resumoDia = (v, vazio = 'Marcar') => (!v ? vazio : v.length ? HABITOS.filter(([h]) => v.includes(h)).map(([h], i) => (i ? CURTO[h].toLowerCase() : CURTO[h])).join(', ') : 'Nada disso');
/* de uma noite: as de antes da 1.8 so sabem da tela */
export const habitosDe = (n) => n.habits ?? (n.screen == null ? null : n.screen ? ['tela'] : []);

const chave = () => 'sl-dia-' + S.user.id; let dia = null;      // `dia` cobre o navegador sem memoria
export function lerDia() {
  let d = dia; try { d = JSON.parse(localStorage.getItem(chave())) || null; } catch { /* sem memoria no navegador */ }
  return d && agoraMin() - d.em <= VALE ? d : null;
}
export const marcasDoDia = () => lerDia()?.itens ?? null;
export function guardarDia(itens) {
  dia = itens ? { itens, em: agoraMin() } : null;
  try { if (dia) localStorage.setItem(chave(), JSON.stringify(dia)); else localStorage.removeItem(chave()); } catch { /* fica so na memoria da pagina */ }
}

/* os seis botoes e o "nada disso"; fn(valor, foiNada) a cada toque */
function painel(valor, nada, fn) {
  let v = valor;
  const p = el(`<div class="habitos" role="group" aria-label="Como foi o dia?">${HABITOS.map(([h, nome, quando]) => `<button type="button" data-h="${h}">${ic(h)}<span><b>${nome}</b><small>${quando}</small></span></button>`).join('')}<button type="button" class="nada">${nada}</button></div>`);
  const pinta = () => { for (const b of p.children) b.setAttribute('aria-pressed', String(b.dataset.h ? !!v?.includes(b.dataset.h) : v?.length === 0)); };
  p.onclick = (e) => {
    const b = e.target.closest('button'), h = b?.dataset.h; if (!b) return;
    if (h) { const s = v || []; v = s.includes(h) ? s.filter((x) => x !== h) : [...s, h]; if (!v.length) v = null; } else v = v?.length === 0 ? null : [];      // desmarcou tudo: volta a "nao informou"
    pinta(); fn(v, !h && !!v);
  };
  pinta(); return p;
}
export const linhaDia = (v, classe = '') => `<button type="button" class="linha-dia ${classe}"><span>Como foi o dia?</span><b class="${v ? '' : 'falta'}">${resumoDia(v)}</b>${ic('dir')}</button>`;
export function mostrarLinha(b, v) { const t = b.querySelector('b'); t.textContent = resumoDia(v); t.className = v ? '' : 'falta'; }

/* aba Dormir: abre numa folha, e cada toque ja fica guardado */
export function folhaDoDia(linha) {
  const c = el('<div class="pilha"><p class="dica">Marque o que aconteceu. Fica guardado até você deitar, e só você vê.</p></div>');
  c.append(painel(marcasDoDia(), 'Nada disso hoje', (v, nada) => { guardarDia(v); if (linha.isConnected) mostrarLinha(linha, v); if (nada) f.fechar(); }), el('<button type="button" class="bt forte pronto">Pronto</button>'));
  const f = folha({ titulo: 'Como foi o dia?', corpo: c }); c.lastChild.onclick = () => f.fechar();
}
/* nas folhas de registro: a mesma linha, que abre o painel ali mesmo */
export function campoDia(valor, fn) {
  const c = el(`<div class="bloco campo-dia">${linhaDia(valor)}</div>`), b = c.firstChild, p = painel(valor, 'Nada disso', (v) => { mostrarLinha(b, v); fn(v); });
  p.hidden = true; b.setAttribute('aria-expanded', 'false'); c.append(p);
  b.onclick = () => { p.hidden = !p.hidden; b.setAttribute('aria-expanded', String(!p.hidden)); };
  return c;
}
