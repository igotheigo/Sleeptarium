/* Entrar, ajustes da conta e contas (so o ADM). */
import { $, S, TEMAS, api, aplicarTema, aviso, confirma, el, esc, folha, guardarPrefs, ic, prefs } from './nucleo.js';
import { MARGEM, cicloTxt, dataDe } from './sono.js';
import { esquecer, pendentes, receber } from './estado.js';
import { terrario } from './jardim.js';
import { ajustarCiclo } from './padroes.js';
import { selo } from './dormir.js';
import { desligarAparelho, ligados, ligar, tem, testar } from './lembretes.js';

const campo = (nome, id, extra = '') => `<label class="campo"><span>${nome}</span><input id="${id}" name="${id}" autocapitalize="none" spellcheck="false" required ${extra}></label>`;
async function enviarForm(f, fn) {             // erro aparece junto do formulario, e o botao trava enquanto envia
  const b = f.querySelector('button:not([type=button])'), e = $('.erro', f); e.textContent = ''; b.disabled = true;
  try { await fn(); } catch (x) { e.textContent = x.message; } finally { b.disabled = false; }
}

export function telaEntrar(raiz, primeira, pronto) {
  raiz.innerHTML = `<div class="porta"><div class="vidraria">${terrario([], { atual: 0, total: 0 }, { etiqueta: false })}</div>
    <form class="pilha"><h1>Sleeptarium</h1><p>${primeira ? 'Primeiro acesso: crie a conta de administrador. As outras contas você cria depois, nos ajustes.' : 'Entre para cuidar do seu sono.'}</p>
    ${campo('Usuário', 'username', 'autocomplete="username" maxlength="32"')}${campo('Senha', 'password', `type="password" autocomplete="${primeira ? 'new-password' : 'current-password'}" ${primeira ? 'minlength="6"' : ''}`)}
    ${primeira ? campo('Repita a senha', 'de-novo', 'type="password" autocomplete="new-password"') : ''}<p class="erro" role="alert"></p><button class="bt forte">${primeira ? 'Criar conta' : 'Entrar'}</button></form></div>`;
  const f = $('form', raiz);
  f.onsubmit = (e) => { e.preventDefault(); enviarForm(f, async () => {
    if (primeira && f.password.value !== f['de-novo'].value) throw new Error('As duas senhas estão diferentes.');
    receber(await api('POST', primeira ? '/api/setup' : '/api/login', { username: f.username.value, password: f.password.value })); aplicarTema(); pronto();
  }); };
}

const COMO = () => `<div class="pilha como"><p>O app soma ao horário em que você deitou o tempo para pegar no sono e os ciclos que você escolheu. A margem é de ${MARGEM} minutos para mais ou para menos.</p>
  <ul class="legenda"><li><span class="amostra verde">${selo('verde')}</span><span><b>Verde</b> Acordou no fim do ciclo escolhido.</span></li><li><span class="amostra amarelo">${selo('amarelo')}</span><span><b>Amarelo</b> Acordou no fim do ciclo vizinho: um a menos ou um a mais.</span></li><li><span class="amostra vermelho">${selo('vermelho')}</span><span><b>Vermelho</b> Acordou no meio de um ciclo, ou a dois ciclos ou mais da meta.</span></li></ul>
  <p>Exemplo: deitou às 23:00 com meta de 5 ciclos. Verde das 6:15 às 7:15. Amarelo das 4:45 às 5:45 ou das 7:45 às 8:45. O resto é vermelho.</p>
  <p>Acordou no meio da noite? Toque em "Acordei, mas vou voltar a dormir": os ciclos recontam dali, e a cor segue o horário novo.</p>
  <p>Noite verde de 4 ou 5 ciclos planta uma muda e conta na sequência. Noite vermelha leva embora a última muda. Amarela, verde de 1 a 3 ciclos e dia sem registro não dão nem tiram plantas, mas quebram a sequência. Com 28 plantas, o jarro fica guardado na aba Jarros e começa outro. Com 7, 14 e 30 noites seguidas chega uma raridade, que fica para sempre.</p><p>1:30 é a média do ciclo; o seu pode ser diferente, e o app avisa se notar.</p><p class="dica">O Sleeptarium não é um aparelho médico e não diagnostica nada.</p></div>`;

export function telaAjustes(raiz) {
  const u = S.user, p = prefs(), c = S.sono.ciclo;
  const chave = (k, nome, on) => `<label class="chave"><span>${nome}</span><input type="checkbox" role="switch" data-k="${k}" ${on ? 'checked' : ''}></label>`;
  raiz.innerHTML = `<header class="barra vidro"><a class="redondo" href="#/dormir" aria-label="Voltar">${ic('volta')}</a><h1>Ajustes</h1><span></span></header><div class="rolo com-barra"><div class="coluna">
    <section class="grupo conta-eu"><div class="quem"><b>${esc(u.username)}</b><span>${u.is_admin ? 'Administrador' : 'Conta'}</span></div></section>
    <h2>Sono</h2><section class="grupo"><div class="linha"><span>Duração do ciclo</span><b>${cicloTxt(c)}</b></div>${c === 90 ? '' : '<button type="button" class="linha padrao"><span>Voltar para 1:30</span></button>'}<button type="button" class="linha cores"><span>Como as cores funcionam</span>${ic('dir')}</button><a class="linha" href="/api/me/noites.csv" download="sleeptarium-noites.csv"><span>Baixar minhas noites</span>${ic('dir')}</a></section>
    <h2>Lembretes</h2><section class="grupo lembretes"><label class="chave"><span>Hora de deitar<small>Todo dia, se você ainda não deitou</small></span><input type="checkbox" role="switch" data-l="bed_reminder" ${p.bed_reminder ? 'checked' : ''}></label>
      <label class="linha hora-lembrete" ${p.bed_reminder ? '' : 'hidden'}><span>Avisar às</span><input type="time" value="${p.bed_time || '22:30'}" required></label>
      <label class="chave"><span>Esqueci de marcar<small>Sem som, 1 hora depois da hora de acordar, ou ao meio-dia se não houver noite</small></span><input type="checkbox" role="switch" data-l="wake_reminder" ${p.wake_reminder ? 'checked' : ''}></label>
      <button type="button" class="linha testar" ${ligados() ? '' : 'hidden'}><span>Mandar um aviso de teste</span>${ic('dir')}</button></section><p class="dica livre">${tem() ? 'Podem atrasar alguns minutos. Não servem de despertador.' : 'Este navegador não recebe avisos. Abra pelo Chrome, no endereço https, e instale o app.'}</p>
    <h2>Aparência</h2><section class="grupo"><div class="temas" role="radiogroup" aria-label="Tema">${TEMAS.map(([id, n]) => `<button type="button" role="radio" data-t="${id}" aria-checked="${(p.theme || 'terrario') === id}"><i class="am-${id}"></i>${n}</button>`).join('')}</div><p class="dica sob">O tema Terrário escurece sozinho das 18h às 6h.</p>
      ${chave('reduce_motion', 'Reduzir movimento', p.reduce_motion)}${chave('reduce_transparency', 'Reduzir transparência', p.reduce_transparency)}</section>
    <h2>Conta</h2><section class="grupo">${u.is_admin ? `<a class="linha" href="#/contas"><span>Contas de quem usa</span>${ic('dir')}</a>` : ''}<button type="button" class="linha senha"><span>Trocar minha senha</span>${ic('dir')}</button><button type="button" class="linha perigo sair"><span>Sair</span></button></section></div></div>`;
  $('.temas', raiz).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; raiz.querySelectorAll('.temas button').forEach((q) => q.setAttribute('aria-checked', q === b)); guardarPrefs({ theme: b.dataset.t }); };
  raiz.querySelectorAll('[data-k]').forEach((i) => { i.onchange = () => guardarPrefs({ [i.dataset.k]: i.checked }); });
  const campoT = $('.hora-lembrete input', raiz);
  campoT.onchange = () => { if (campoT.value) guardarPrefs({ bed_time: campoT.value }); };
  raiz.querySelectorAll('[data-l]').forEach((i) => { i.onchange = async () => {
    if (i.checked) { i.disabled = true; try { await ligar(); } catch (e) { i.checked = false; aviso(e.message, '', null, 7000); } finally { i.disabled = false; } }
    guardarPrefs({ [i.dataset.l]: i.checked, ...(i.dataset.l === 'bed_reminder' && i.checked ? { bed_time: campoT.value || '22:30' } : {}) });
    $('.hora-lembrete', raiz).hidden = !prefs().bed_reminder; $('.testar', raiz).hidden = !ligados();
  }; });
  $('.testar', raiz).onclick = async (e) => { const b = e.currentTarget; b.disabled = true; try { await testar(); aviso('Aviso enviado. Ele chega em alguns segundos.'); } catch (x) { aviso(x.message, '', null, 7000); } finally { b.disabled = false; } };
  $('.cores', raiz).onclick = () => folha({ titulo: 'Como as cores funcionam', corpo: el(COMO()) });
  const v = $('.padrao', raiz); if (v) v.onclick = async () => { await ajustarCiclo(90); telaAjustes(raiz); };
  $('.senha', raiz).onclick = () => {
    const f = el(`<form class="pilha"><input hidden autocomplete="username" value="${esc(u.username)}">${campo('Senha atual', 'old', 'type="password" autocomplete="current-password"')}${campo('Senha nova', 'new', 'type="password" autocomplete="new-password" minlength="6"')}<p class="erro" role="alert"></p><button class="bt forte">Trocar senha</button></form>`), x = folha({ titulo: 'Trocar minha senha', corpo: f });
    f.onsubmit = (e) => { e.preventDefault(); enviarForm(f, async () => { await api('POST', '/api/me/password', { old: f.old.value, new: f.new.value }); x.fechar(); aviso('Senha trocada. Os outros aparelhos vão pedir a senha nova.'); }); };
  };
  $('.sair', raiz).onclick = async () => {
    if (pendentes()) { aviso('Há registro esperando conexão. Conecte antes de sair, para não perder.'); return; }
    await desligarAparelho();
    try { await api('POST', '/api/logout'); } catch (e) { aviso(e.message); return; }
    esquecer(); location.hash = ''; location.reload();
  };
}

const visto = (t) => { if (!t) return 'Nunca entrou'; const d = Math.floor((Date.now() / 1000 - t) / 86400); return d < 1 ? 'Usou hoje' : d === 1 ? 'Usou ontem' : `Usou há ${d} dias`; };
const situa = (u) => (u.active ? visto(u.last_seen) : 'Desativada');
const senhaBoa = () => [...crypto.getRandomValues(new Uint8Array(10))].map((x) => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('');

export async function telaContas(raiz) {
  raiz.innerHTML = `<header class="barra vidro"><a class="redondo" href="#/ajustes" aria-label="Voltar para os ajustes">${ic('volta')}</a><h1>Contas</h1><button type="button" class="redondo nova" aria-label="Criar conta">${ic('mais')}</button></header><div class="rolo com-barra"><div class="coluna"><section class="grupo lista"></section><p class="dica livre"></p></div></div>`;
  const lista = $('.lista', raiz);
  async function ver() {
    let r; try { r = await api('GET', '/api/admin/users'); } catch (e) { lista.innerHTML = `<p class="dica">${esc(e.message)}</p>`; return; }
    lista.replaceChildren(...r.users.map((u) => { const l = el(`<button type="button" class="linha pessoa ${u.active ? '' : 'parada'}"><i class="letra">${esc(u.username[0].toUpperCase())}</i><span><b>${esc(u.username)}</b><small>${u.is_admin ? `Administrador, ${situa(u).toLowerCase()}` : situa(u)}</small></span>${ic('dir')}</button>`); l.onclick = () => editar(u); return l; }));
    const k = r.copia, atras = k.dia ? Math.round((new Date().setHours(12, 0, 0, 0) - dataDe(k.dia)) / 86400000) : 0;
    $('.livre', raiz).textContent = `Você cria e cuida das contas. As noites de cada pessoa só ela vê. ${!k.dia ? 'Ainda não há cópia de segurança; a primeira sai em até meia hora.' : atras > 1 ? `Atenção: a última cópia de segurança tem ${atras} dias.` : `Cópia de segurança em dia: ${k.quantas} ${k.quantas === 1 ? 'guardada' : 'guardadas'} na VM.`}`;
  }
  $('.nova', raiz).onclick = () => {
    const f = el(`<form class="pilha">${campo('Usuário', 'username', 'autocomplete="off" maxlength="32"')}<label class="campo"><span>Senha</span><span class="junto"><input name="password" autocomplete="off" autocapitalize="none" spellcheck="false" required minlength="6"><button type="button" class="bt leve sorteia">Sortear</button></span></label>
      <label class="chave"><span>Administrador<small>Também cria e apaga contas</small></span><input type="checkbox" role="switch" name="adm"></label><p class="erro" role="alert"></p><button class="bt forte">Criar conta</button></form>`), x = folha({ titulo: 'Nova conta', corpo: f });
    $('.sorteia', f).onclick = () => { f.password.value = senhaBoa(); };
    f.onsubmit = (e) => { e.preventDefault(); enviarForm(f, async () => { const s = f.password.value, u = await api('POST', '/api/admin/users', { username: f.username.value, password: s, is_admin: f.adm.checked }); x.fechar(); ver(); aviso(`Conta ${u.username} criada. Senha: ${s}`, 'Copiar', () => navigator.clipboard?.writeText(`${location.origin}\nUsuário: ${u.username}\nSenha: ${s}`), 20000); }); };
  };
  function editar(u) {
    if (u.id === S.user.id) { aviso('Esta é a sua conta. A senha você troca nos ajustes.'); return; }
    const f = el(`<div class="pilha"><form class="pilha sen"><label class="campo"><span>Senha nova</span><span class="junto"><input name="password" autocomplete="off" autocapitalize="none" spellcheck="false" required minlength="6"><button type="button" class="bt leve sorteia">Sortear</button></span></label><p class="erro" role="alert"></p><button class="bt">Trocar senha</button></form>
      <label class="chave"><span>Conta ativa<small>Desativada não entra, mas as noites ficam</small></span><input type="checkbox" role="switch" name="ativa" ${u.active ? 'checked' : ''}></label>
      <label class="chave"><span>Administrador<small>Também cria e apaga contas</small></span><input type="checkbox" role="switch" name="adm" ${u.is_admin ? 'checked' : ''}></label><button type="button" class="bt perigo apagar">Apagar conta e noites</button></div>`);
    const x = folha({ titulo: u.username, corpo: f }), muda = (d) => api('PATCH', '/api/admin/users/' + u.id, d).then((r) => { ver(); return r; });
    const sen = $('.sen', f);
    $('.sorteia', f).onclick = () => { sen.password.value = senhaBoa(); };
    sen.onsubmit = (e) => { e.preventDefault(); enviarForm(sen, async () => { const s = sen.password.value; await muda({ password: s }); x.fechar(); aviso(`Senha nova de ${u.username}: ${s}`, 'Copiar', () => navigator.clipboard?.writeText(s), 20000); }); };
    for (const [n, k] of [['ativa', 'active'], ['adm', 'is_admin']]) $(`[name=${n}]`, f).onchange = async (e) => { try { await muda({ [k]: e.target.checked }); } catch (q) { e.target.checked = !e.target.checked; aviso(q.message); } };
    $('.apagar', f).onclick = async () => {
      await x.fechar();
      if (!await confirma({ titulo: `Apagar ${u.username}?`, texto: `Somem a conta e todas as noites dela. Não tem como desfazer pelo app. As cópias de segurança guardam por mais 30 dias.`, acao: 'Apagar tudo', digitar: u.username })) return;
      try { await api('DELETE', '/api/admin/users/' + u.id, { confirm: u.username }); aviso(`Conta ${u.username} apagada.`); ver(); } catch (e) { aviso(e.message); }
    };
  }
  await ver();
}
