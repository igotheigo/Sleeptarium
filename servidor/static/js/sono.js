/* Regras do sono no aparelho: o app precisa delas sem internet e para mostrar a hora antes de deitar.
   Sao as mesmas de servidor/sono.py (testes/test_regras.py compara as duas). Horarios em MINUTOS desde 1970. */
export const MARGEM = 30, META_BOA = 4, DIAS_ESQUECIDA = 7;
/* trechos de sono: [comeco, ciclos ja feitos], mais um para cada vez que acordou no meio e voltou a dormir */
export function trechos(n) {
  const r = [[n.bed + n.lat, 0]];
  for (const p of n.pausas || []) { const [ini, feitos] = r[r.length - 1]; r.push([p + n.lat, Math.max(feitos, Math.min(n.goal - 1, feitos + Math.max(0, Math.floor((p - ini) / n.cycle + 0.5))))]); }
  return r;
}
export const fim = (n, c) => { const [ini, feitos] = trechos(n).findLast((t) => t[1] < c); return ini + (c - feitos) * n.cycle; };
export function cor(n) {
  if (Math.abs(n.wake - fim(n, n.goal)) <= MARGEM) return 'verde';
  for (const v of [n.goal - 1, n.goal + 1]) if (v >= 1 && Math.abs(n.wake - fim(n, v)) <= MARGEM) return 'amarelo';
  return 'vermelho';
}
export function dormidos(n) { const [ini, feitos] = trechos(n).at(-1), c = feitos + Math.max(0, Math.floor((n.wake - ini) / n.cycle + 0.5)); return [c, c < 1 || Math.abs(n.wake - fim(n, c)) > MARGEM]; }
export const boa = (n) => n.goal >= META_BOA && cor(n) === 'verde';
const LAT_DE = { rapido: 15, demorei: 35 };
export function sonoMin(n) { const p = [...(n.pausas || []), n.wake]; let t = Math.max(0, p[0] - n.bed - (LAT_DE[n.speed] || n.lat)); for (let i = 1; i < p.length; i++) t += Math.max(0, p[i] - p[i - 1] - n.lat); return t; }
export function principais(noites) { const r = new Map(); for (const n of noites) { const a = r.get(n.day); if (!a || n.wake - n.bed > a.wake - a.bed) r.set(n.day, n); } return r; }

const dois = (x) => String(x).padStart(2, '0');
export const isoDe = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
export const dataDe = (iso) => { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d, 12); };
export const somaDias = (iso, k) => { const d = dataDe(iso); d.setDate(d.getDate() + k); return isoDe(d); };
export const diasEntre = (a, b) => Math.round((dataDe(b) - dataDe(a)) / 86400000);

export function sequencia(noites, hoje) {
  const dias = principais(noites), boas = new Set([...dias].filter(([, n]) => boa(n)).map(([d]) => d));
  let dia = dias.has(hoje) ? hoje : somaDias(hoje, -1), atual = 0;
  while (boas.has(dia)) { atual++; dia = somaDias(dia, -1); }
  const primeiro = [...dias.keys()].sort()[0];
  const falta = !dias.has(dia) && primeiro && dia > primeiro && diasEntre(dia, hoje) <= DIAS_ESQUECIDA ? dia : null;
  let recorde = 0, corrida = 0, antes = '';
  for (const d of [...boas].sort()) { corrida = antes && somaDias(antes, 1) === d ? corrida + 1 : 1; recorde = Math.max(recorde, corrida); antes = d; }
  return { atual, recorde, total: boas.size, falta };
}

/* ---------------- horas */
export const agoraMin = () => Math.floor(Date.now() / 60000);
const D = (m) => new Date(m * 60000);
export const hora = (m) => `${D(m).getHours()}:${dois(D(m).getMinutes())}`;
export const horaCampo = (m) => `${dois(D(m).getHours())}:${dois(D(m).getMinutes())}`;       // formato do <input type=time>
export const diaDe = (m) => isoDe(D(m));
export const duracao = (m) => { m = Math.round(m); return m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${dois(m % 60)}` : `${m / 60} h`; };
export const cicloTxt = (m) => `${Math.floor(m / 60)}:${dois(m % 60)}`;
const naHora = (base, hhmm, k) => { const [h, m] = hhmm.split(':').map(Number), d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + k, h, m); return Math.floor(d / 60000); };
/* primeira vez que o relogio marca hhmm depois de `m`, e a ultima antes de `m` */
export const horaApos = (m, hhmm) => { const x = naHora(D(m), hhmm, 0); return x > m ? x : naHora(D(m), hhmm, 1); };
export const horaAntes = (m, hhmm) => { const x = naHora(D(m), hhmm, 0); return x < m ? x : naHora(D(m), hhmm, -1); };
export const horaNoDia = (iso, hhmm) => naHora(dataDe(iso), hhmm, 0);
const SEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const mesTxt = (a, m) => `${MES[m]} de ${a}`;
export function diaTxt(iso, hoje) { const k = hoje ? diasEntre(iso, hoje) : 9, d = dataDe(iso); return k === 0 ? 'Hoje' : k === 1 ? 'Ontem' : `${SEM[d.getDay()][0].toUpperCase() + SEM[d.getDay()].slice(1)}, ${d.getDate()} de ${MES[d.getMonth()]}`; }
export const diaCurto = (iso, hoje) => { const k = diasEntre(iso, hoje), d = dataDe(iso); return k === 0 ? 'Hoje' : k === 1 ? 'Ontem' : `${SEM[d.getDay()].slice(0, 3)} ${d.getDate()}`; };

/* que horas deitar para acordar em `wake`, para cada quantidade de ciclos */
export const deitarPara = (wake, lat, ciclo) => [1, 2, 3, 4, 5].map((n) => ({ n, bed: wake - lat - n * ciclo }));

/* ---------------- frases sobre uma noite */
export const COR_TXT = { verde: 'Noite verde', amarelo: 'Noite amarela', vermelho: 'Noite vermelha' };
export function explica(n) {
  const [c, fora] = dormidos(n), d = n.wake - fim(n, n.goal), k = cor(n), nc = (x) => `${x} ${x === 1 ? 'ciclo' : 'ciclos'}`;
  if (k === 'verde') return d === 0 ? `Acordou na hora exata do ${n.goal}º ciclo.` : `Acordou ${duracao(Math.abs(d))} ${d < 0 ? 'antes' : 'depois'} do fim do ${n.goal}º ciclo, dentro da margem.`;
  if (k === 'amarelo') return `A meta era ${nc(n.goal)}, mas você acordou no fim do ${d < 0 ? n.goal - 1 : n.goal + 1}º.`;
  if (c < 1) return `A meta era ${nc(n.goal)}, e não deu tempo de completar nenhum.`;
  const [ini, feitos] = trechos(n).at(-1);
  if (fora) return `Acordou no meio do ${feitos + Math.max(0, Math.floor((n.wake - ini) / n.cycle)) + 1}º ciclo. A meta era ${nc(n.goal)}.`;
  return `A meta era ${nc(n.goal)}, e você dormiu ${nc(c)}.`;
}
