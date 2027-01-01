/* O que a pessoa registrou, com ou sem internet. Deitar, acordar e desistir valem na hora: ficam numa fila no aparelho
   e vao para o servidor assim que ele responder, na mesma ordem. O servidor reconhece repeticao pelo id. */
import { $, S, api, aviso, novoId } from './nucleo.js';
import { agoraMin, cor, diaDe, dormidos, sequencia } from './sono.js';
import { deQuem } from './jardim.js';

let srv = null, fila = [], ocupado = false, tentar = 0;
const le = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const grava = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem memoria no navegador: segue so com a tela */ } };
const chaveFila = () => 'sl-fila-' + S.user.id;

function aplica(s, op) {
  const c = op.corpo;
  if (op.faz === 'deitar' && !s.aberto && ![...s.noites, ...s.cochilos].some((n) => n.id === c.id)) s.aberto = { id: c.id, kind: c.tipo, bed: c.em, goal: c.meta || 0, cycle: c.ciclo, lat: c.lat, habits: c.habitos ?? null, screen: c.habitos ? c.habitos.includes('tela') : c.tela ?? null, pausas: [] };
  if (op.faz === 'pausa' && s.aberto?.id === c.id) s.aberto.pausas = [...(s.aberto.pausas || []).filter((p) => p !== c.em), ...(c.tira ? [] : [c.em])];
  if (op.faz === 'desistir' && s.aberto?.id === c.id) s.aberto = null;
  if (op.faz === 'acordar' && s.aberto?.id === c.id) {
    const n = { ...s.aberto, wake: c.em, day: diaDe(c.em), face: c.cara, speed: c.velocidade, dream: (c.sonho || '').trim(), ...('habitos' in c ? { habits: c.habitos, screen: c.habitos && c.habitos.includes('tela') } : {}), late: false, pausas: (s.aberto.pausas || []).filter((p) => p < c.em) }; s.aberto = null;
    if (n.kind === 'cochilo') s.cochilos.push(n); else { n.cor = cor(n); [n.ciclos, n.fora] = dormidos(n); s.noites.push(n); }
  }
  return s;
}
function recompor() {
  if (!srv || !S.user) return; deQuem(S.user.id);
  const s = fila.reduce(aplica, structuredClone(srv)); s.hoje = diaDe(agoraMin());
  if (fila.length || s.hoje !== srv.hoje) s.seq = sequencia(s.noites, s.hoje);
  S.sono = s; grava('sl-estado', { user: S.user, sono: srv }); grava(chaveFila(), fila.length ? fila : null);
  $('#espera').innerHTML = fila.length && tentar ? '<span class="vidro">Guardado, esperando conexão</span>' : '';
  dispatchEvent(new Event('sl-dados'));
}
export function receber(r) { S.user = r.user; srv = r.sono; if (S.user) { fila = le(chaveFila()) || []; recompor(); drenar(); } }
export const atualizar = (r) => { srv = r.sono; recompor(); };
export function doAparelho() { const g = le('sl-estado'); if (!g?.user || !g.sono) return false; S.user = g.user; srv = g.sono; fila = le(chaveFila()) || []; recompor(); return true; }
export function esquecer() { grava('sl-estado', null); if (S.user) grava('sl-dia-' + S.user.id, null); srv = null; S.sono = null; S.user = null; }
export const pendentes = () => fila.length;

const ROTA = { deitar: ['POST', () => '/api/deitar'], acordar: ['POST', () => '/api/acordar'], pausa: ['POST', () => '/api/pausa'], desistir: ['DELETE', (c) => '/api/aberto/' + c.id] };
export function registrar(faz, corpo) { fila.push({ faz, corpo }); recompor(); return drenar(); }
export async function drenar() {
  if (ocupado || !S.user) return; ocupado = true; clearTimeout(tentar); tentar = 0;
  try {
    while (fila.length && S.user) {
      const op = fila[0], [m, u] = ROTA[op.faz];
      try { const r = await api(m, u(op.corpo), m === 'DELETE' ? {} : op.corpo); fila.shift(); srv = r.sono; recompor(); }
      catch (e) {
        if (e.status === 401) return;                                // pediu para entrar de novo: a fila fica guardada para esta conta
        if (!e.status || e.status >= 500) { tentar = setTimeout(drenar, 20000); recompor(); return; }
        fila.shift(); aviso(e.message);                              // o servidor recusou: mostra por que e volta ao que ele tem
        try { srv = (await api('GET', '/api/state')).sono || srv; } catch { /* fica com o ultimo que veio */ }
        recompor();
      }
    }
    recompor();
  } finally { ocupado = false; }
}
export const deitar = (tipo, meta, habitos) => registrar('deitar', { id: novoId(), tipo, em: agoraMin(), ...(tipo === 'noite' ? { meta, habitos } : {}), lat: S.sono.lat, ciclo: S.sono.ciclo });
addEventListener('online', drenar);
document.addEventListener('visibilitychange', () => { if (!document.hidden) drenar(); });
