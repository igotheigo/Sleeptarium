/* Lembretes: pede permissao, inscreve este aparelho no servico de avisos do navegador e conta ao servidor. */
import { S, api, prefs } from './nucleo.js';

export const tem = () => isSecureContext && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const ligados = () => !!(prefs().bed_reminder || prefs().wake_reminder);
const bytes = (b64) => Uint8Array.from(atob(b64.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
const registro = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, n) => setTimeout(() => n(new Error('O app ainda está se instalando. Feche, abra de novo e tente outra vez.')), 8000))]);

async function inscrever() {
  const r = await registro(), chave = bytes((await api('GET', '/api/push/chave')).chave);
  let i = await r.pushManager.getSubscription();
  const velha = i && new Uint8Array(i.options?.applicationServerKey || []);
  if (i && (velha.length !== chave.length || velha.some((x, k) => x !== chave[k]))) { await i.unsubscribe(); i = null; }     // inscricao de outra instalacao do servidor
  if (!i) {
    try { i = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave }); }
    catch { throw new Error('O navegador não conseguiu ligar os avisos. No celular, use o app instalado pelo Chrome.'); }
  }
  await api('POST', '/api/push/inscrever', i.toJSON());
  return i;
}
/* chamado no toque da chave, que e quando o navegador deixa perguntar */
export async function ligar() {
  if (!tem()) throw new Error('Este navegador não recebe avisos. Abra pelo Chrome, no endereço https, e instale o app.');
  const p = await Notification.requestPermission();
  if (p !== 'granted') throw new Error(p === 'denied' ? 'Os avisos estão bloqueados para este site. Libere nas permissões dele, no navegador.' : 'Sem a sua permissão o lembrete não chega.');
  return inscrever();
}
export async function testar() { const i = await ligar(); await api('POST', '/api/push/teste', { endpoint: i.endpoint }); }
/* o navegador pode trocar a inscricao sozinho: confere ao abrir, sem incomodar */
export async function conferir() { if (S.user && tem() && ligados() && Notification.permission === 'granted') await inscrever().catch(() => {}); }
/* ao sair, este aparelho deixa de receber os avisos desta conta */
export async function desligarAparelho() {
  if (!tem()) return;
  try { const i = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription(); if (i) { await api('POST', '/api/push/sair', { endpoint: i.endpoint }); await i.unsubscribe(); } } catch { /* sai mesmo assim */ }
}
