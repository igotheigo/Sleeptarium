/* Aba Dormir: terrario, escolha dos ciclos e "Deitei"; tela escura de quem esta deitado; folhas de acordar, de que horas deitar, de noite esquecida e de cochilo. */
import { $, Mola, S, api, aviso, el, esc, folha, guardarPrefs, ic, novoId, reduz } from './nucleo.js';
import { COR_TXT, DIAS_ESQUECIDA, META_BOA, agoraMin, boa, cicloTxt, cor, deitarPara, diaCurto, diaDe, diaTxt, duracao, explica, fim, hora, horaAntes, horaApos, horaCampo, horaNoDia, MARGEM, principais, somaDias, sonoMin, trechos } from './sono.js';
import { atualizar, deitar, pendentes, registrar } from './estado.js';
import { campoDia, folhaDoDia, guardarDia, habitosDe, lerDia, linhaDia, marcasDoDia } from './habitos.js';
import { ligar as ligarAvisos } from './lembretes.js';
import { NOMES, cara } from './caras.js';
import { MAX_PLANTAS, jardins, raridades, retratoDe, retratoPlanta, terrario } from './jardim.js';
import { ESPECIES, POR_ID } from './plantas.js';
import { folhaRaridade } from './jarros.js';
import { folhaDia } from './calendario.js';
import { resumoNovo } from './resumo.js';

let meta = 0, relogio = 0, nova = '', perdida = null, chegou = [], guardado = null;
const nc = (n) => `${n} ${n === 1 ? 'ciclo' : 'ciclos'}`;
const plano = () => ({ bed: agoraMin(), lat: S.sono.lat, cycle: S.sono.ciclo, goal: meta });

/* ---------------- pecas usadas nas folhas */
export const grupoCaras = (nome, v, rotulo) => `<div class="caras" role="radiogroup" aria-label="${nome}">${[1, 2, 3, 4, 5].map((n) => `<button type="button" role="radio" aria-checked="${v === n}" data-v="${n}" aria-label="${esc(rotulo(n)[1])}">${cara(n)}<span>${rotulo(n)[0]}</span></button>`).join('')}</div>`;
const grupoVel = '<div class="opcoes" role="radiogroup" aria-label="Para pegar no sono"><button type="button" role="radio" aria-checked="false" data-v="rapido"><b>Rápido</b><span>até 20 min</span></button><button type="button" role="radio" aria-checked="false" data-v="demorei"><b>Demorei</b><span>de 21 a 50 min</span></button></div>';
function liga(g, solta, fn) {                  // solta: tocar de novo desmarca
  g.addEventListener('click', (e) => { const b = e.target.closest('[role=radio]'); if (!b) return; const ja = b.getAttribute('aria-checked') === 'true';
    for (const q of g.children) q.setAttribute('aria-checked', String(q === b && !(ja && solta))); fn(ja && solta ? null : b.dataset.v); });
}
const rotCara = (n) => [NOMES[n], NOMES[n]], rotCiclo = (n) => [cicloTxt(n * S.sono.ciclo), `${nc(n)}, ${duracao(n * S.sono.ciclo)}`];

/* ---------------- aba */
function recado() {
  const s = S.sono, q = s.seq, hoje = principais(s.noites).get(s.hoje);
  if (q.falta) return ['falta', `${diaTxt(q.falta, s.hoje)} ficou sem registro.`, 'Preencher'];
  if (s.sugestao) return ['ciclo', `Seu ciclo parece ser de ${cicloTxt(s.sugestao)}.`, 'Ver'];
  const rn = resumoNovo(); if (rn) return ['resumo', `O resumo de ${rn.nome} está pronto.`, 'Ver', rn.mes];
  if (hoje) return ['hoje', `Hoje: ${COR_TXT[hoje.cor].toLowerCase()}, acordou às ${hora(hoje.wake)}.`, 'Ver'];
  if (!q.total) return ['', 'Cada noite verde de 4 ou 5 ciclos planta uma muda.'];
  if (!q.atual) return ['', 'Os vaga-lumes voltam na próxima noite verde de 4 ou 5 ciclos.'];
  const vem = raridades(s.noites).find((x) => !x.dia && x.meta > q.atual && x.meta - q.atual <= 2), falta = vem && vem.meta - q.atual;
  if (vem) return ['', `Com mais ${falta === 1 ? 'uma noite seguida' : 'duas noites seguidas'} chega uma raridade.`];
  return ['', q.recorde > q.atual ? `Seu recorde é de ${q.recorde} noites.` : q.atual > 1 ? 'É o seu recorde.' : 'Durma bem hoje e chega mais um vaga-lume.'];
}
export function telaDormir(raiz) {
  const s = S.sono;
  if (!meta) meta = s.noites.length ? s.noites[s.noites.length - 1].goal : 5;
  const [tipo, txt, acao, qual] = recado();
  raiz.innerHTML = `<div class="rolo cabe"><div class="casa"><a class="redondo vidro engrenagem" href="#/ajustes" aria-label="Ajustes">${ic('ajustes')}</a>
    <div class="vidraria">${terrario(s.noites, s.seq, { indo: perdida })}</div>
    <p class="recado">${esc(txt)}${acao ? ` <button type="button">${acao}</button>` : ''}</p>
    <section class="escolha"><h1>Quantos ciclos hoje?</h1>${grupoCaras('Quantos ciclos hoje?', meta, rotCiclo).replace('class="caras"', 'class="caras ciclos"')}
    <div class="previsao" aria-live="polite"></div>
    ${linhaDia(marcasDoDia())}
    <button type="button" class="bt forte deitei">Deitei</button>
    <div class="extras"><button type="button" class="que-horas">${ic('despertador')}<span>Que horas deitar</span></button><button type="button" class="cochilo">${ic('cochilo')}<span>Cochilo</span></button><button type="button" class="esqueci">${ic('esqueci')}<span>Esqueci de registrar</span></button></div></section></div></div>`;
  prever(raiz);
  liga($('.ciclos', raiz), false, (v) => { meta = +v; prever(raiz); });
  $('.linha-dia', raiz).onclick = (e) => folhaDoDia(e.currentTarget);
  $('.deitei', raiz).onclick = () => { const h = marcasDoDia(); guardarDia(null); deitar('noite', meta, h); };
  $('.cochilo', raiz).onclick = folhaCochilo; $('.esqueci', raiz).onclick = () => folhaEsquecida(); $('.que-horas', raiz).onclick = folhaQueHoras;
  const b = $('.recado button', raiz); if (b) b.onclick = () => (tipo === 'falta' ? folhaEsquecida(s.seq.falta) : tipo === 'ciclo' ? (location.hash = '#/padroes/achados') : tipo === 'resumo' ? (location.hash = '#/resumo/' + qual) : folhaDia(s.hoje));
  $('.vidraria', raiz).onclick = (e) => { const m = e.target.closest('.muda'); if (m) folhaDia(m.dataset.dia); else { const b = e.target.closest('.bicho'); if (b) folhaRaridade(b.dataset.b); } };
  if (guardado) guardar(raiz);
  if (nova || chegou.length) brotar(raiz); if (perdida) sumir(raiz);
  clearInterval(relogio); relogio = setInterval(() => { if (!document.hidden && !raiz.hidden) prever(raiz); }, 5000);
}
function prever(raiz) {
  const c = $('.previsao', raiz); if (!c) return;
  const n = plano(), f = fim(n, meta), html = `<p><span>Deitando agora, acorde às</span><b>${hora(f)}</b></p><ul><li>${nc(meta)}, ${duracao(meta * n.cycle)} de sono</li><li>Sono por volta das ${hora(n.bed + n.lat)}</li><li><i class="pinta verde"></i>Verde das ${hora(f - MARGEM)} às ${hora(f + MARGEM)}</li></ul>${meta < META_BOA ? '<p class="nota">Pode ficar verde, mas não conta na sequência: 4 ou 5 ciclos contam.</p>' : ''}`;
  if (c.dataset.h !== html) { c.innerHTML = html; c.dataset.h = html; }
}
function brotar(raiz) {                        // a muda da noite que acabou de ser salva nasce na frente da pessoa
  const l = [`.muda[data-dia="${nova}"]`, ...chegou.map((b) => `.bicho[data-b="${b}"]`)]; nova = ''; chegou = [];
  for (const q of l) {
    const g = $(q + ' .cresce', raiz); if (!g || reduz()) continue;
    const m = new Mola(0, (v) => { g.setAttribute('transform', `scale(${Math.max(0.001, v)})`); }); m.fn(0); m.ir(1, { resposta: 0.9, amort: 0.8 });
  }
}
function guardar(raiz) {                       // o jarro cheio sai pela esquerda e o novo entra pela direita
  const v = $('.vidraria', raiz), novo = $('.terrario', v), velho = el(`<div class="saindo">${terrario([], { atual: 3, total: 1 }, { etiqueta: false, cheio: guardado.mudas })}</div>`); guardado = null;
  if (reduz()) return;
  v.append(velho);
  const m = new Mola(0, (x) => { velho.style.transform = `translateX(${-115 * x}%)`; novo.style.transform = `translateX(${115 * (1 - x)}%)`; }); m.fn(0);
  setTimeout(() => m.ir(1, { resposta: 1.1 }).then(() => { velho.remove(); novo.style.transform = ''; }), 900);      // da tempo de ver ele completo
}
function sumir(raiz) {                         // e a que se perdeu encolhe e vai embora pelo mesmo caminho
  const m = $(`.muda[data-dia="${perdida.dia}"]`, raiz), g = m && $('.cresce', m); perdida = null;
  if (!g) return; if (reduz()) { m.remove(); return; }
  const k = new Mola(1, (v) => { g.setAttribute('transform', `scale(${Math.max(0.001, v)})`); m.style.opacity = Math.min(1, v * 2); }); k.ir(0, { resposta: 1.1 }).then(() => m.remove());
}

/* ---------------- deitado: escuro em qualquer tema, sem nada se mexendo */
const abre = new Mola(0, (v) => { const e = $('#sono'); e.style.opacity = v; e.hidden = v < 0.004; });
let batida = 0;
export function telaSono(raiz) {
  const a = S.sono?.aberto; clearInterval(batida);
  if (!a) { if (!raiz.hidden) abre.ir(0, { resposta: 0.45 }).then(() => { if (!S.sono?.aberto) raiz.replaceChildren(); }); return false; }
  const noite = a.kind === 'noite', n = a, jardim = terrario(S.sono.noites, S.sono.seq, { etiqueta: false });      // um desenho so: os ids dele mudam a cada vez, e a tela seria refeita a cada batida
  const pinta = () => {
    const t = agoraMin(), ha = t - a.bed, velho = ha > 16 * 60, f = noite && fim(n, n.goal), ps = a.pausas || [], volta = noite && !velho && t < f - MARGEM, faltam = noite ? n.goal - trechos(n).at(-1)[1] : 0;
    const fins = noite ? Array.from({ length: n.goal }, (_, i) => i + 1).map((c) => { const q = fim(n, c); return `<li class="${c === n.goal ? 'meta' : ''} ${c <= n.goal - faltam || t > q + MARGEM ? 'foi' : ''}"><i></i><b>${hora(q)}</b><span>${c}º</span></li>`; }).join('') : '';
    const h = `<div class="quarto"><div class="longe">${jardim}</div>
      <p class="desde">${noite ? 'Deitou' : 'Cochilo desde as'} ${noite ? (diaDe(a.bed) === S.sono.hoje ? 'às' : diaCurto(diaDe(a.bed), S.sono.hoje).toLowerCase() + ' às') : ''} ${hora(a.bed)}</p>
      ${velho ? `<h1>Que horas você acordou?</h1><p class="faixa">Faz mais de 16 horas que você deitou. Escolha o horário certo.</p>` : noite ? `<h1><span>Acorde às</span>${hora(f)}</h1><p class="faixa"><i class="pinta verde"></i>Verde das ${hora(f - MARGEM)} às ${hora(f + MARGEM)}</p><p class="rotulo" id="r-fins">${ps.length ? `Recontado às ${hora(ps.at(-1))}. ${faltam === 1 ? 'Falta 1 ciclo' : `Faltam ${faltam} ciclos`}.` : 'Fim de cada ciclo'}</p><ol class="fins" aria-labelledby="r-fins">${fins}</ol>` : `<h1><span>Cochilando há</span>${duracao(Math.max(0, ha))}</h1><p class="faixa">Não pinta o calendário nem mexe na sequência.</p>`}
      <div class="botoes-sono">${velho ? '' : `<button type="button" class="bt forte agora" ${ha < 1 ? 'disabled' : ''}>Acordei agora</button>`}${volta ? `<button type="button" class="bt leve volta" ${t <= Math.max(a.bed + a.lat, ps.at(-1) || 0) ? 'disabled' : ''}>Acordei, mas vou voltar a dormir</button>` : ''}<button type="button" class="bt ${velho ? 'forte' : 'leve'} escolher" ${ha < 2 ? 'disabled' : ''}>Escolher horário</button><button type="button" class="desisto">${velho ? 'Descartar este registro' : noite ? 'Ainda não vou dormir' : 'Cancelar o cochilo'}</button></div></div>`;
    if (raiz.dataset.h === h) return; raiz.dataset.h = h; raiz.innerHTML = h;
    const ag = $('.agora', raiz);
    if (ag) ag.onclick = () => (noite ? folhaAcordar(false) : fimCochilo(agoraMin()));
    $('.escolher', raiz).onclick = () => folhaAcordar(true);
    const vo = $('.volta', raiz);
    if (vo) vo.onclick = () => { const em = agoraMin(); registrar('pausa', { id: a.id, em }); aviso('Ciclos recontados.', 'Desfazer', () => registrar('pausa', { id: a.id, em, tira: true })); };
    $('.desisto', raiz).onclick = () => { const c = { id: novoId(), tipo: a.kind, em: a.bed, meta: a.goal || undefined, habitos: noite ? habitosDe(a) : undefined, lat: a.lat, ciclo: a.cycle }; if (noite) guardarDia(c.habitos); registrar('desistir', { id: a.id }); aviso('Registro descartado.', 'Desfazer', () => { if (noite) guardarDia(null); registrar('deitar', c); for (const em of ps) registrar('pausa', { id: c.id, em }); }); };
  };
  raiz.dataset.h = ''; pinta(); batida = setInterval(() => { if (!document.hidden) pinta(); }, 5000);
  if (raiz.hidden || abre.alvo === 0) { raiz.hidden = false; abre.ir(1, { resposta: 0.5 }); }
  return true;
}
function fimCochilo(t) { const a = S.sono.aberto; registrar('acordar', { id: a.id, em: t }); aviso(`Cochilo de ${duracao(t - a.bed)} registrado.`); }

/* ---------------- acordar */
const campoHora = (nome, id, v) => `<label class="hora-campo"><span>${nome}</span><input type="time" id="${id}" value="${v}" required></label>`;
function folhaAcordar(escolher) {
  const a = S.sono.aberto, noite = a.kind === 'noite'; let em = agoraMin(), face = 0, vel = null, hab = noite ? habitosDe(a) : null;
  const palpite = noite ? Math.min(agoraMin(), fim(a, a.goal)) : agoraMin();
  const c = el(`<form class="pilha acordar">${escolher ? campoHora('Acordei às', 'h-acordei', horaCampo(Math.max(a.bed + 1, palpite))) : `<p class="hora-fixa"><span>Acordei às</span><b>${hora(em)}</b></p>`}
    ${noite ? `<div class="bloco"><h3>Como você acordou?</h3>${grupoCaras('Como você acordou?', 0, rotCara)}</div><div class="bloco"><h3>Para pegar no sono <small>pode pular</small></h3>${grupoVel}</div><div class="bloco"><button type="button" class="bt leve abre-sonho">Anotar um sonho</button><label class="campo sonho-campo" hidden><span>O que você sonhou? Só você vê.</span><textarea rows="3" maxlength="500"></textarea></label></div>` : ''}
    <p class="erro" role="alert"></p><button class="bt forte" ${noite ? 'disabled' : ''}>Salvar</button><p class="dica centro">Depois de salvo, o registro não muda.</p></form>`);
  if (noite) $('.abre-sonho', c).parentNode.before(campoDia(hab, (v) => { hab = v; }));
  const f = folha({ titulo: noite ? 'Bom dia' : 'Fim do cochilo', corpo: c, classe: 'de-sono' });
  if (noite) { liga($('.caras', c), false, (v) => { face = +v; $('.bt.forte', c).disabled = false; }); liga($('.opcoes', c), true, (v) => { vel = v; }); $('.abre-sonho', c).onclick = (e) => { e.currentTarget.hidden = true; $('.sonho-campo', c).hidden = false; $('textarea', c).focus(); }; }
  c.onsubmit = async (e) => {
    e.preventDefault(); const er = $('.erro', c); er.textContent = '';
    if (escolher) { em = horaApos(a.bed, $('input', c).value); if (em > agoraMin()) { er.textContent = `Entre ${hora(a.bed)}, quando você deitou, e agora não passou por esse horário.`; return; } if (em - a.bed > 960) { er.textContent = 'São mais de 16 horas de sono. Confira o horário.'; return; } }
    if (em <= a.bed) { er.textContent = 'Você acabou de deitar.'; return; }
    if (!noite) { f.fechar(); fimCochilo(em); return; }
    const antes = retrato(); registrar('acordar', { id: a.id, em, cara: face, velocidade: vel, habitos: hab, sonho: $('textarea', c).value.split(/\s+/).join(' ').trim() });
    resultado(f, c, S.sono.noites.find((n) => n.id === a.id), antes);
  };
}
export const selo = (k) => `<i class="selo ${k}">${{ verde: '<svg viewBox="0 0 24 24"><path d="M5 19C4 10 9 4.500 19.500 4.500 20 15 13 20 5 19z"/></svg>', amarelo: '<svg viewBox="0 0 24 24"><path d="M5 19C4 10 9 4.500 19.500 4.500z"/><path d="M5 19C13 20 20 15 19.500 4.500" fill="none" stroke="currentColor" stroke-width="1.800"/></svg>', vermelho: '<svg viewBox="0 0 24 24"><path d="M5 19C4 10 9 4.500 19.500 4.500 20 15 13 20 5 19z" fill="none" stroke="currentColor" stroke-width="1.800"/></svg>' }[k]}</i>`;
const retrato = () => ({ atual: S.sono.seq.atual, ...jardins(S.sono.noites), raras: raridades(S.sono.noites) });
function resultado(f, c, n, antes) {
  const q = S.sono.seq, k = cor(n), { cheios, mudas, vistas, nasceu } = jardins(S.sono.noites), veio = POR_ID[nasceu.get(n.day)], completou = cheios.length > antes.cheios.length, vieram = raridades(S.sono.noites).filter((x, i) => x.dia && !antes.raras[i].dia), fica = mudas.length, ganhou = !completou && fica > antes.mudas.length, perdeu = !completou && fica < antes.mudas.length;
  const seguidas = q.atual === 1 ? 'Começou uma sequência nova.' : `São ${q.atual} noites seguidas.`, restam = fica ? ` ${fica === 1 ? 'Resta 1 planta' : `Restam ${fica} plantas`}.` : '';
  const fecho = ganhou ? `Nasceu uma muda no jarro. ${q.atual ? seguidas : ''}` : perdeu ? `${antes.atual && !q.atual ? 'Os vaga-lumes e a última muda foram embora.' : 'A última muda foi embora.'}${restam} A próxima noite boa planta outra.`
    : completou ? `Jarro completo: as ${MAX_PLANTAS} plantas estão guardadas em Jarros, e começa um novo. ${q.atual ? seguidas : ''}` : boa(n) ? (q.atual ? seguidas : 'Noite boa registrada.') : k === 'verde' ? 'Meta cumprida. Para as plantas e a sequência contam noites de 4 ou 5 ciclos.'
      : k === 'vermelho' ? 'Não havia planta para perder. A próxima noite boa planta uma.' : antes.atual && !q.atual ? 'Os vaga-lumes foram embora, mas as plantas ficam.' : 'As plantas ficam como estavam.';
  const r = el(`<div class="pilha resultado">${selo(k)}<h3>${COR_TXT[k]}</h3><p>${explica(n)}</p><p class="numeros"><b>${duracao(sonoMin(n))}</b> de sono, das ${hora(n.bed)} às ${hora(n.wake)}</p><p class="dica">${fecho}</p>${veio && boa(n) ? `<div class="veio muda-nova">${retratoPlanta(veio)}<p><b>${veio.nome}</b>${antes.vistas.has(veio.id) ? veio.sobre : `Nova no compêndio: ${vistas.size} de ${ESPECIES.length}.`}</p></div>` : ''}${vieram.map((x) => `<div class="veio raridade">${retratoDe(x)}<p><b>${x.nome}</b>${x.meta} noites seguidas: chegou para ficar.</p></div>`).join('')}<button type="button" class="bt forte">Ver o terrário</button></div>`);
  $('h2', f.el).textContent = 'Registrado'; c.replaceWith(r); $('button', r).onclick = () => f.fechar(); $('button', r).focus({ preventScroll: true });
  f.fim.then(() => { chegou = vieram.map((x) => x.id); if (completou) guardado = cheios.at(-1); const tem = (l, m) => l.some((x) => x.dia === m.dia); if (ganhou) nova = (mudas.find((m) => !tem(antes.mudas, m)) || {}).dia || ''; if (perdeu) perdida = antes.mudas.find((m) => !tem(mudas, m)) || null; if (location.hash.startsWith('#/dormir') || !location.hash) telaDormir($('#dormir')); else location.hash = '#/dormir'; });
}

/* ---------------- noite esquecida: so dia sem registro */
export const diasVazios = () => { const t = principais(S.sono.noites), h = S.sono.hoje; return Array.from({ length: DIAS_ESQUECIDA + 1 }, (_, i) => somaDias(h, -i)).filter((d) => !t.has(d)); };
export function folhaEsquecida(dia) {
  const vazios = diasVazios();
  if (pendentes()) { aviso('Espere a conexão voltar para preencher uma noite.'); return; }
  if (!vazios.length) { folha({ titulo: 'Esqueci de registrar', corpo: el(`<p class="dica solta">Os últimos ${DIAS_ESQUECIDA} dias já têm registro, e registro não muda.</p>`) }); return; }
  let d = vazios.includes(dia) ? dia : vazios[0], alvo = meta || 5, face = 0, vel = null; const rasc = lerDia(), dela = d === S.sono.hoje && rasc && diaDe(rasc.em) < d ? rasc.itens : null; let hab = dela; const id = novoId(), ult = S.sono.noites[S.sono.noites.length - 1];
  const c = el(`<form class="pilha"><div class="bloco"><h3>Acordei em</h3><div class="dias" role="radiogroup" aria-label="Dia em que acordou">${vazios.map((x) => `<button type="button" role="radio" aria-checked="${x === d}" data-v="${x}">${diaCurto(x, S.sono.hoje)}</button>`).join('')}</div></div>
    <div class="duas">${campoHora('Deitei às', 'h-deitei', ult ? horaCampo(ult.bed) : '23:00')}${campoHora('Acordei às', 'h-acordei', ult ? horaCampo(ult.wake) : '07:00')}</div><p class="dica resumo"></p>
    <div class="bloco"><h3>Qual era a meta?</h3>${grupoCaras('Qual era a meta?', alvo, rotCiclo).replace('class="caras"', 'class="caras ciclos"')}</div>
    <div class="bloco"><h3>Como você acordou?</h3>${grupoCaras('Como você acordou?', 0, rotCara)}</div>
    <div class="bloco"><h3>Para pegar no sono <small>pode pular</small></h3>${grupoVel}</div>
    <p class="erro" role="alert"></p><button class="bt forte" disabled>Salvar</button><p class="dica centro">Depois de salvo, o registro não muda.</p></form>`);
  $('.erro', c).before(campoDia(hab, (v) => { hab = v; }));
  const f = folha({ titulo: 'Esqueci de registrar', corpo: c }), [gd, gm, gc, gv] = ['.dias', '.ciclos', '.caras:not(.ciclos)', '.opcoes'].map((q) => $(q, c));
  const conta = () => { const b = horaNoDia(d, $('#h-acordei', c).value || '07:00'); return [horaAntes(b, $('#h-deitei', c).value || '23:00'), b]; };
  const mostra = () => { const [a, b] = conta(); $('.resumo', c).textContent = `Deitou ${diaTxt(diaDe(a), S.sono.hoje).toLowerCase()} às ${hora(a)}. ${duracao(b - a)} na cama.`; };
  liga(gd, false, (v) => { d = v; mostra(); }); liga(gm, false, (v) => { alvo = +v; }); liga(gc, false, (v) => { face = +v; $('.bt.forte', c).disabled = false; }); liga(gv, true, (v) => { vel = v; });
  c.addEventListener('input', mostra); mostra();
  c.onsubmit = async (e) => {
    e.preventDefault(); const [a, b] = conta(), er = $('.erro', c), bt = $('.bt.forte', c); er.textContent = ''; bt.disabled = true;
    try { const antes = retrato(); atualizar(await api('POST', '/api/esquecida', { id, tipo: 'noite', deitou: a, acordou: b, meta: alvo, cara: face, velocidade: vel, habitos: hab, lat: S.sono.lat, ciclo: S.sono.ciclo })); if (dela) guardarDia(null); resultado(f, c, S.sono.noites.find((n) => n.id === id), antes); }
    catch (x) { er.textContent = x.message; bt.disabled = false; }
  };
}

/* ---------------- que horas deitar: a conta ao contrario. So mostra horarios; nunca manda ninguem para a cama sem sono */
function folhaQueHoras() {
  let salvo = null; try { salvo = localStorage.getItem('sl-levantar'); } catch { /* sem memoria no navegador */ }
  const ult = S.sono.noites.at(-1), c = el(`<div class="pilha">${campoHora('Preciso acordar às', 'h-levantar', salvo || (ult ? horaCampo(ult.wake) : '06:30'))}<p class="dica resumo"></p>
    <div class="tabela" role="radiogroup" aria-label="Que horas deitar"></div><p class="erro"></p><button type="button" class="bt forte usar"></button><button type="button" class="bt leve lembrar"></button><p class="dica centro">A hora já conta ${S.sono.lat} min para pegar no sono. Se o sono não vier, espere ele chegar.</p></div>`);
  const f = folha({ titulo: 'Que horas deitar', corpo: c }), tab = $('.tabela', c); let op = [], n = 0;
  const marca = () => {
    const o = op.find((x) => x.n === n);
    for (const b of tab.children) b.setAttribute('aria-checked', String(+b.dataset.v === n));
    $('.usar', c).hidden = $('.lembrar', c).hidden = !o; if (!o) return;
    $('.usar', c).textContent = `Escolher ${nc(n)}`; $('.lembrar', c).textContent = `Lembrar todo dia às ${hora(o.bed - 30)}`;
  };
  const conta = () => {
    const v = $('input', c).value; if (!v) return;
    try { localStorage.setItem('sl-levantar', v); } catch { /* so conveniencia */ }
    const t = agoraMin(), w = horaApos(t, v); op = deitarPara(w, S.sono.lat, S.sono.ciclo).reverse();
    $('.resumo', c).textContent = `${diaDe(w) === S.sono.hoje ? 'Hoje' : 'Amanhã'} às ${hora(w)}, daqui a ${duracao(w - t)}.`;
    tab.innerHTML = op.map((o) => `<button type="button" role="radio" data-v="${o.n}" ${o.bed < t ? 'disabled' : ''}>${cara(o.n)}<span><b>${nc(o.n)}</b><small>${o.bed < t ? 'já passou' : `${duracao(o.n * S.sono.ciclo)} de sono`}</small></span><strong>${hora(o.bed)}</strong></button>`).join('');
    op = op.filter((o) => o.bed >= t); n = op.some((o) => o.n === meta) ? meta : op.length ? op[0].n : 0;
    $('.erro', c).textContent = op.length ? '' : 'Não dá mais tempo de completar um ciclo até lá.'; marca();
  };
  c.addEventListener('input', conta); conta();
  tab.onclick = (e) => { const b = e.target.closest('button:not(:disabled)'); if (b) { n = +b.dataset.v; marca(); } };
  $('.usar', c).onclick = () => { meta = n; f.fechar(); telaDormir($('#dormir')); };
  $('.lembrar', c).onclick = async (e) => {
    const h = horaCampo(op.find((x) => x.n === n).bed - 30), b = e.currentTarget, er = $('.erro', c); b.disabled = true; er.textContent = '';
    try { await ligarAvisos(); guardarPrefs({ bed_reminder: true, bed_time: h }); f.fechar(); aviso(`Lembrete todo dia às ${hora(horaNoDia(S.sono.hoje, h))}. Para mudar, abra os ajustes.`); } catch (x) { er.textContent = x.message; } finally { b.disabled = false; }
  };
}

/* ---------------- cochilo */
function folhaCochilo() {
  const t = agoraMin(), id = novoId();
  const c = el(`<div class="pilha"><p class="dica">Fica guardado à parte: não pinta o calendário nem mexe na sequência.</p><button type="button" class="bt forte comecar">Começar agora</button>
    <form class="pilha ja"><h3>Já cochilei hoje</h3><div class="duas">${campoHora('De', 'c-de', horaCampo(t - 60))}${campoHora('Até', 'c-ate', horaCampo(t))}</div><p class="erro" role="alert"></p><button class="bt">Salvar cochilo</button></form></div>`);
  const f = folha({ titulo: 'Cochilo', corpo: c });
  $('.comecar', c).onclick = async () => { await f.fechar(); deitar('cochilo'); };
  $('form', c).onsubmit = async (e) => {
    e.preventDefault(); const b = horaNoDia(S.sono.hoje, $('#c-ate', c).value), a = horaAntes(b, $('#c-de', c).value), er = $('.erro', c); er.textContent = '';
    try { atualizar(await api('POST', '/api/esquecida', { id, tipo: 'cochilo', deitou: a, acordou: b })); f.fechar(); aviso(`Cochilo de ${duracao(b - a)} registrado.`); } catch (x) { er.textContent = x.message; }
  };
}
