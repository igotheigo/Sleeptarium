/* Estante: o garrafao atual, as raridades e os garrafoes completos. Tudo sai das noites guardadas; nada daqui e gravado. */
import { $, S, el, folha, ic } from './nucleo.js';
import { dataDe } from './sono.js';
import { MAX_PLANTAS, jardins, raridades, retratoDe, terrario } from './jardim.js';
import { folhaDia } from './calendario.js';

const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const curta = (iso, ano) => { const d = dataDe(iso); return `${d.getDate()} ${MES[d.getMonth()]}${ano ? ` ${d.getFullYear()}` : ''}`; };
const periodo = (j) => `${curta(j.mudas[0].dia, j.mudas[0].dia.slice(0, 4) !== j.dia.slice(0, 4))} a ${curta(j.dia, true)}`;
const CHEIO = { atual: 3, total: 1 };          // guardado fica sempre vicoso

export function telaEstante(raiz) {
  const s = S.sono, { cheios, mudas } = jardins(s.noites), raros = raridades(s.noites), n = mudas.length, vazio = 3 - ((cheios.length - 1) % 3) - 1;
  raiz.innerHTML = `<header class="barra vidro"><a class="redondo" href="#/dormir" aria-label="Voltar">${ic('volta')}</a><h1>Estante</h1><span></span></header><div class="rolo com-barra"><div class="coluna">
    <section class="grupo atual"><h3>${n ? `${n} de ${MAX_PLANTAS} plantas` : 'Garrafão novo'}</h3><div class="medida" role="img" aria-label="${n} de ${MAX_PLANTAS}"><i style="width:${(n / MAX_PLANTAS) * 100}%"></i></div><p>Com ${MAX_PLANTAS}, este garrafão vem para a estante e começa outro.</p></section>
    <h2>Raridades</h2><section class="grupo raros">${raros.map((x) => `<article>${retratoDe(x)}<div><h3>${x.nome}</h3><p>${x.dia ? `Chegou em ${curta(x.dia, true)}. ${x.sobre}` : `Chega com ${x.meta} noites seguidas. Seu recorde é ${s.seq.recorde}.`}</p></div></article>`).join('')}</section><p class="dica livre">Depois que chegam, ficam para sempre, mesmo se a sequência quebrar.</p>
    <h2>Garrafões completos</h2>${cheios.length ? `<div class="prateleiras">${cheios.map((j, i) => `<button type="button" data-i="${i}" aria-label="Garrafão ${i + 1}, de ${periodo(j)}">${terrario([], CHEIO, { etiqueta: false, cheio: j.mudas })}<span>${periodo(j)}</span></button>`).reverse().join('')}${'<i></i>'.repeat(vazio)}</div><p class="dica livre">Noite vermelha não tira planta daqui.</p>` : '<div class="prateleiras vazia"><p>O primeiro garrafão cheio vem para cá.</p></div>'}</div></div>`;
  const p = $('.prateleiras', raiz);
  p.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return; const j = cheios[+b.dataset.i];
    const c = el(`<div class="pilha"><div class="vidraria">${terrario([], CHEIO, { etiqueta: false, cheio: j.mudas })}</div><p class="dica centro">${periodo(j)}. Toque numa planta para ver a noite dela.</p></div>`), f = folha({ titulo: `Garrafão ${+b.dataset.i + 1}`, corpo: c });
    c.onclick = async (q) => { const m = q.target.closest('.muda'); if (m) { await f.fechar(); folhaDia(m.dataset.dia); } };
  };
}
