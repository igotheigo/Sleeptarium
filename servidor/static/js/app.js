/* Liga as telas: entrar, as quatro abas, ajustes e a tela de quem esta deitado, que cobre tudo. */
import { $, S, api, aplicarTema, aviso, comPendentes, el, ic } from './nucleo.js';
import { doAparelho, drenar, receber } from './estado.js';
import { telaDormir, telaSono } from './dormir.js';
import { telaCalendario } from './calendario.js';
import { telaJarros } from './jarros.js';
import { telaResumo, telaSonhos } from './resumo.js';
import { telaPadroes } from './padroes.js';
import { conferir } from './lembretes.js';
import { telaAjustes, telaContas, telaEntrar } from './ajustes.js';

const t = (id) => document.getElementById(id);
const TELAS = ['entrar', 'dormir', 'calendario', 'padroes', 'jarros', 'resumo', 'sonhos', 'ajustes', 'contas'];
const ABAS = [['dormir', 'Dormir'], ['calendario', 'Calendário'], ['padroes', 'Padrões'], ['jarros', 'Jarros']];
const OUTRAS = { resumo: telaResumo, sonhos: telaSonhos, ajustes: telaAjustes, contas: telaContas };
const DESENHO = { dormir: telaDormir, calendario: telaCalendario, padroes: telaPadroes, jarros: telaJarros };
t('abas').innerHTML = ABAS.map(([id, n]) => `<a href="#/${id}">${ic(id)}<span>${n}</span></a>`).join('');
let atual = '';

function mostra(id) { for (const x of TELAS) t(x).hidden = x !== id; const aba = id in DESENHO; t('abas').hidden = !aba; for (const a of t('abas').children) { if (a.hash === '#/' + id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); } }
function rota(mudou = true) {
  if (!S.user || !S.sono) return;
  const nome = (location.hash || '#/dormir').split('/')[1], id = nome === 'contas' && !S.user.is_admin ? 'ajustes' : TELAS.includes(nome) && nome !== 'entrar' ? nome : 'dormir';
  if (mudou) document.querySelectorAll('dialog[open]').forEach((d) => { d.close(); d.remove(); });
  aplicarTema(); const rolou = atual === id ? t(id).querySelector('.rolo')?.scrollTop || 0 : 0; mostra(id);
  const deitado = telaSono(t('sono')); document.querySelector('main').inert = t('abas').inert = deitado;
  if (DESENHO[id]) DESENHO[id](t(id)); else if (atual !== id) OUTRAS[id](t(id));
  t(id).querySelector('.rolo')?.scrollTo(0, rolou); atual = id;
}
addEventListener('hashchange', () => rota());
addEventListener('sl-dados', () => { if (!document.querySelector('#entrar:not([hidden])')) rota(false); });
addEventListener('sl-saiu', () => { atual = ''; entrada(false); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.user) inicio(); });      // abriu de novo: dia e luz podem ter mudado

function entrada(primeira) {
  document.querySelectorAll('dialog[open]').forEach((d) => { d.close(); d.remove(); }); t('sono').hidden = true; document.querySelector('main').inert = false;
  aplicarTema(); mostra('entrar'); telaEntrar(t('entrar'), primeira, () => { t('entrar').hidden = true; t('entrar').replaceChildren(); rota(); });
}
let buscando = false;
async function inicio() {
  if (buscando) return; buscando = true;
  const guardado = S.sono || doAparelho(); if (guardado) { t('carregando')?.remove(); rota(false); }       // abre na hora com o que o celular ja tem
  try {
    const r = await api('GET', '/api/state'); t('carregando')?.remove();
    if (r.user) { comPendentes(r.user); const novo = atual === ''; receber(r); if (novo) { rota(); conferir(); } } else { S.user = null; entrada(r.setup_needed); }
  } catch (e) {
    if (guardado) drenar(); else if (t('carregando')) { const v = el('<div class="vazio"><h2>Sem conexão</h2><p></p><button type="button" class="bt">Tentar de novo</button></div>'); $('p', v).textContent = e.message; $('button', v).onclick = () => location.reload(); t('carregando').replaceChildren(v); } else if (S.user) aviso(e.message);
  } finally { buscando = false; }
}
document.addEventListener('pointerdown', () => {}, { passive: true });      // liga o :active no toque
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('/sw.js').catch(() => {});
aplicarTema(); inicio();
