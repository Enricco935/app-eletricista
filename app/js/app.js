import {db, iniciar, lerConfig, gravarConfig, veiculosPorId, exportarTudo, importarTudo} from './db.js';
import {calcular, resumoDoMes, valorTotal} from './calc.js';
import {relatorioAno, relatorioMes} from './relatorio.js';
import {esc, brl, lerDinheiro, lerNumero, centavosParaCampo, nomeMes, hoje, mesDe, dataBR, mudarMes} from './fmt.js';

const tela = document.getElementById('tela');
const $ = (sel, raiz = tela) => raiz.querySelector(sel);
const $$ = (sel, raiz = tela) => [...raiz.querySelectorAll(sel)];
const TIPOS = {solar: 'Energia solar', ar: 'Ar-condicionado', outro: 'Outro'};
let mesLista = hoje().slice(0, 7);
let filtro = 'todos';

function avisar(texto) {
  const el = document.getElementById('aviso');
  el.textContent = texto; el.classList.add('on');
  clearTimeout(avisar.t); avisar.t = setTimeout(() => el.classList.remove('on'), 2600);
}

const resumoItens = itens => (itens || []).map(i => i.qtd + ' ' + i.nome).join(', ');
const diaMes = data => ({dia: data.slice(8, 10), mes: ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'][+data.slice(5, 7) - 1]});

async function nomesContratantes() {
  return new Map((await db.contratantes.toArray()).map(c => [c.id, c.nome]));
}

function linhaServico(s, contrs, veics) {
  const {lucro} = calcular(s, veics.get(s.veiculoId));
  const d = diaMes(s.data);
  const sub = [contrs.get(s.contratanteId), resumoItens(s.itens)].filter(Boolean).join(' · ');
  return `<a class="item-lista" href="#/servico/${s.id}">
    <div class="dia"><b>${d.dia}</b><span>${d.mes}</span></div>
    <div class="corpo"><div class="titulo">${esc(s.nomeServico)}</div><div class="sub">${esc(sub) || '&nbsp;'}</div></div>
    <div class="valor"><span>${brl(lucro)}</span><span class="selo ${s.pago ? 'pago' : 'pend'}">${s.pago ? 'Pago' : 'Pendente'}</span></div>
  </a>`;
}

/* ---------- Início ---------- */
async function inicio() {
  const mes = hoje().slice(0, 7);
  const [doMes, pendentes, veics, contrs, ultimo, total] = await Promise.all([
    db.servicos.where('data').startsWith(mes).toArray(),
    db.servicos.where('pago').equals(0).reverse().sortBy('data'),
    veiculosPorId(), nomesContratantes(), lerConfig('ultimoBackup', null), db.servicos.count()
  ]);
  const dias = ultimo ? Math.floor((Date.now() - new Date(ultimo)) / 864e5) : null;
  const lembrete = total > 0 && (dias === null || dias >= 30)
    ? `<a class="aviso-backup" href="#/ajustes"><b>${dias === null ? 'Você ainda não fez backup.' : 'Faz ' + dias + ' dias sem backup.'}</b> Toque aqui para salvar agora. Se perder o celular, perde tudo.</a>` : '';
  const {lucro} = resumoDoMes(doMes, veics);
  const aReceber = pendentes.reduce((t, s) => t + valorTotal(s), 0);
  tela.innerHTML = `
    ${lembrete}
    <a class="hero" href="#/relatorio"><div><small>Lucro de ${esc(nomeMes(mes).split(' ')[0])}</small><strong>${brl(lucro)}</strong></div><span class="ver">Relatório ›</span></a>
    <div class="receber"><small>A receber</small><strong>${brl(aReceber)}</strong></div>
    <h2 style="margin-top:8px">Pendentes de pagamento</h2>
    ${pendentes.length ? pendentes.map(s => linhaServico(s, contrs, veics)).join('') : '<p class="vazio">Nada pendente. Tudo pago!</p>'}
    <a class="btn ambar fixo-baixo" href="#/novo">+ Novo serviço</a>`;
}

/* ---------- Lista de serviços ---------- */
async function servicos(arg) {
  if (/^\d{4}-\d{2}$/.test(arg || '')) mesLista = arg;
  const [lista, veics, contrs] = await Promise.all([
    db.servicos.where('data').startsWith(mesLista).reverse().sortBy('data'), veiculosPorId(), nomesContratantes()
  ]);
  const pend = lista.filter(s => !s.pago).length;
  const vis = lista.filter(s => filtro === 'todos' || (filtro === 'pendentes' ? !s.pago : s.pago));
  tela.innerHTML = `
    <div class="topo"><h1>Serviços</h1><a class="btn ambar pequeno" href="#/novo">+ Novo</a></div>
    <div class="mes"><button data-m="-1" aria-label="Mês anterior">‹</button><span>${esc(nomeMes(mesLista))}</span><button data-m="1" aria-label="Próximo mês">›</button></div>
    <div class="chips">
      <button class="chip" data-f="todos" aria-pressed="${filtro === 'todos'}">Todos · ${lista.length}</button>
      <button class="chip" data-f="pendentes" aria-pressed="${filtro === 'pendentes'}">Pendentes · ${pend}</button>
      <button class="chip" data-f="pagos" aria-pressed="${filtro === 'pagos'}">Pagos · ${lista.length - pend}</button>
    </div>
    ${vis.length ? vis.map(s => linhaServico(s, contrs, veics)).join('') : '<p class="vazio">Nenhum serviço neste mês.</p>'}`;
  $$('[data-m]').forEach(b => b.onclick = () => { mesLista = mudarMes(mesLista, +b.dataset.m); servicos(); });
  $$('[data-f]').forEach(b => b.onclick = () => { filtro = b.dataset.f; servicos(); });
}

/* ---------- Novo serviço ---------- */
async function novo(id) {
  const edit = id ? await db.servicos.get(+id) : null;
  if (id && !edit) { location.hash = '#/servicos'; return; }
  const [contrs, veiculoAtivo, gasolina, catalogo] = await Promise.all([
    db.contratantes.orderBy('nome').toArray(),
    lerConfig('veiculoAtivo').then(id => db.veiculos.get(id)),
    lerConfig('precoGasolina', 600), lerConfig('itens', [])
  ]);
  const veiculo = (edit && await db.veiculos.get(edit.veiculoId)) || veiculoAtivo;
  let itens = edit ? structuredClone(edit.itens || []) : [];
  tela.innerHTML = `
    <div class="topo voltar"><a class="btn pequeno" href="${edit ? '#/servico/' + edit.id : '#/inicio'}" aria-label="Voltar">‹</a><h1 style="font-size:22px;margin-left:8px">${edit ? 'Editar serviço' : 'Novo serviço'}</h1></div>
    <form id="f" class="grade" style="grid-template-columns:1fr" novalidate>
    <section class="card">
      <h2>Dados do serviço</h2>
      <div><label for="data">Data</label><input id="data" type="date" value="${hoje()}"></div>
      <div><label for="nome">Nome do serviço</label><input id="nome" autocomplete="off" placeholder="Ex.: Carlos Almeida"><div class="dica">Em geral é o nome do cliente ou da casa onde você foi.</div></div>
      <div><label for="contr">Contratante</label>
        <select id="contr"><option value="">Cliente direto (sem empresa)</option>${contrs.map(c => `<option value="${c.id}">${esc(c.nome)}</option>`).join('')}<option value="__nova">+ Nova empresa…</option></select>
        <input id="contrNova" placeholder="Nome da empresa" hidden style="margin-top:8px"></div>
      <div><label for="tipo">Tipo de serviço</label><select id="tipo">${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
    </section>
    <section class="card"><h2>Itens instalados</h2><div id="itens" style="display:flex;flex-direction:column;gap:8px"></div>
      <select id="addItem" aria-label="Adicionar item"><option value="">+ Adicionar item</option>${catalogo.map(n => `<option>${esc(n)}</option>`).join('')}<option value="__outro">Outro (digitar)…</option></select></section>
    <section class="card"><h2>Valor cobrado</h2>
      <div><label for="cobrado">Valor cobrado (R$)</label><input id="cobrado" inputmode="decimal" placeholder="0,00"></div></section>
    <section class="card"><h2>Deslocamento</h2>
      <div class="mudo" style="font-size:14px">Carro: ${esc(veiculo.nome)} · ${String(veiculo.consumo).replace('.', ',')} km/l</div>
      <div class="grade"><div><label for="km">Km rodado</label><input id="km" inputmode="decimal" placeholder="0"></div>
      <div><label for="gas">Gasolina (R$/l)</label><input id="gas" inputmode="decimal" value="${centavosParaCampo(gasolina)}"></div></div>
      <div><label for="vkm">Valor recebido por km rodado (R$/km)</label><input id="vkm" inputmode="decimal" placeholder="0,00"><div class="dica">Deixe vazio se não recebeu nada por km.</div></div></section>
    <section class="card"><h2>Gastos do serviço</h2>
      <div class="grade"><div><label for="g_ferramenta">Ferramenta</label><input id="g_ferramenta" inputmode="decimal" placeholder="0,00"></div>
      <div><label for="g_extra">Extra</label><input id="g_extra" inputmode="decimal" placeholder="0,00"></div>
      <div><label for="g_carro">Gasto com carro</label><input id="g_carro" inputmode="decimal" placeholder="0,00"></div>
      <div><label for="g_ajudante">Ajudante</label><input id="g_ajudante" inputmode="decimal" placeholder="0,00"></div></div></section>
    <section class="card"><label class="liga" for="pago" style="margin:0;color:inherit"><span><b style="font-size:16px">Já recebi o pagamento</b><span class="dica" style="display:block">Desligado = fica pendente.</span></span><input id="pago" type="checkbox"></label>
      <div><label for="obs">Observação</label><textarea id="obs"></textarea></div></section>
    <section class="resultado" aria-live="polite"><h2 style="color:#fff">Resultado deste serviço</h2><div id="res"></div></section>
    <button class="btn ambar" type="submit">${edit ? 'Salvar alterações' : 'Salvar serviço'}</button>
    </form>`;
  const campo = id => $('#' + id);
  const montar = () => ({
    valorCobrado: lerDinheiro(campo('cobrado').value), km: lerNumero(campo('km').value),
    precoGasolina: lerDinheiro(campo('gas').value), valorPorKm: lerDinheiro(campo('vkm').value),
    gastos: {ferramenta: lerDinheiro(campo('g_ferramenta').value), extra: lerDinheiro(campo('g_extra').value),
             carro: lerDinheiro(campo('g_carro').value), ajudante: lerDinheiro(campo('g_ajudante').value)}
  });
  const atualizar = () => {
    const r = calcular(montar(), veiculo), s = montar();
    $('#res').innerHTML = `<div style="display:flex;flex-direction:column;gap:8px">
      <div class="linha"><span>Valor cobrado</span><b>${brl(s.valorCobrado)}</b></div>
      <div class="linha"><span>Ganho por km</span><b>${brl(r.ganhoKm)}</b></div>
      <div class="linha"><span>Gasto com combustível</span><b>${brl(-r.combustivel)}</b></div>
      <div class="linha"><span>Outros gastos</span><b>${brl(-r.outros)}</b></div>
      <div class="linha total"><span style="color:#fff">Lucro</span><strong>${brl(r.lucro)}</strong></div></div>`;
  };
  const desenharItens = () => {
    $('#itens').innerHTML = itens.length ? itens.map((it, i) => `<div class="passo"><span class="nome">${esc(it.nome)}</span>
      <button type="button" data-i="${i}" data-d="-1" aria-label="Diminuir ${esc(it.nome)}">−</button><output>${it.qtd}</output>
      <button type="button" class="mais" data-i="${i}" data-d="1" aria-label="Aumentar ${esc(it.nome)}">+</button></div>`).join('')
      : '<div class="dica">Nenhum item ainda.</div>';
    $$('#itens button').forEach(b => b.onclick = () => {
      itens[+b.dataset.i].qtd += +b.dataset.d;
      itens = itens.filter(x => x.qtd > 0); desenharItens();
    });
  };
  campo('addItem').onchange = e => {
    let nome = e.target.value; e.target.value = '';
    if (nome === '__outro') nome = (prompt('Nome do item:') || '').trim();
    if (!nome) return;
    const ja = itens.find(x => x.nome === nome);
    if (ja) ja.qtd++; else itens.push({nome, qtd: 1});
    desenharItens();
  };
  campo('contr').onchange = e => { const n = campo('contrNova'); n.hidden = e.target.value !== '__nova'; if (!n.hidden) n.focus(); };
  $$('#f input, #f select').forEach(el => el.addEventListener('input', atualizar));
  $('#f').onsubmit = async ev => {
    ev.preventDefault();
    const nome = campo('nome').value.trim();
    if (!nome) { avisar('Escreva o nome do serviço.'); campo('nome').focus(); return; }
    if (!campo('data').value) { avisar('Escolha a data.'); campo('data').focus(); return; }
    let contratanteId = campo('contr').value;
    if (contratanteId === '__nova') {
      const n = campo('contrNova').value.trim();
      if (!n) { avisar('Escreva o nome da empresa.'); campo('contrNova').focus(); return; }
      contratanteId = await db.contratantes.add({nome: n, telefone: ''});
    } else contratanteId = contratanteId ? +contratanteId : null;
    const dados = {
      data: campo('data').value, nomeServico: nome, contratanteId, tipo: campo('tipo').value,
      itens, ...montar(), pago: campo('pago').checked ? 1 : 0, obs: campo('obs').value.trim()
    };
    mesLista = mesDe(dados.data);
    if (edit) { await db.servicos.update(edit.id, dados); avisar('Alterações salvas.'); location.hash = '#/servico/' + edit.id; return; }
    await db.servicos.add({...dados, veiculoId: veiculo.id, criadoEm: Date.now()});
    avisar('Serviço salvo.');
    location.hash = '#/servicos';
  };
  if (edit) {
    const g = edit.gastos || {}, num = n => n ? String(n).replace('.', ',') : '';
    campo('data').value = edit.data; campo('nome').value = edit.nomeServico; campo('contr').value = edit.contratanteId ?? '';
    campo('tipo').value = edit.tipo; campo('cobrado').value = centavosParaCampo(edit.valorCobrado); campo('km').value = num(edit.km);
    campo('gas').value = centavosParaCampo(edit.precoGasolina); campo('vkm').value = centavosParaCampo(edit.valorPorKm);
    campo('g_ferramenta').value = centavosParaCampo(g.ferramenta); campo('g_extra').value = centavosParaCampo(g.extra);
    campo('g_carro').value = centavosParaCampo(g.carro); campo('g_ajudante').value = centavosParaCampo(g.ajudante);
    campo('pago').checked = !!edit.pago; campo('obs').value = edit.obs || '';
  }
  desenharItens(); atualizar();
}

/* ---------- Detalhe ---------- */
async function detalhe(id) {
  const s = await db.servicos.get(+id);
  if (!s) { location.hash = '#/servicos'; return; }
  const [veic, contr] = await Promise.all([db.veiculos.get(s.veiculoId), s.contratanteId ? db.contratantes.get(s.contratanteId) : null]);
  const r = calcular(s, veic), g = s.gastos || {};
  tela.innerHTML = `
    <div class="topo voltar"><a class="btn pequeno" href="#/servicos" aria-label="Voltar">‹</a><h1 style="font-size:22px;margin-left:8px">Serviço</h1></div>
    <div><h1>${esc(s.nomeServico)}</h1><div class="mudo">${esc(contr ? contr.nome : 'Cliente direto')} · ${esc(TIPOS[s.tipo] || '')} · ${dataBR(s.data)}</div></div>
    <div class="${s.pago ? 'card' : 'receber'}" style="${s.pago ? '' : 'display:flex;flex-direction:column;gap:10px'}">
      ${s.pago ? `<span class="selo pago" style="align-self:flex-start">Pago</span>` : `<div style="display:flex;justify-content:space-between;align-items:baseline"><b>${esc(contr ? contr.nome : 'O cliente')} ainda não pagou</b><strong style="font-size:22px">${brl(valorTotal(s))}</strong></div>`}
      <button id="pagar" class="btn ${s.pago ? '' : 'tinta'}">${s.pago ? 'Marcar como pendente' : 'Marcar como pago'}</button></div>
    ${(s.itens || []).length ? `<section class="card"><h2>Itens instalados</h2>${s.itens.map(i => `<div class="linha"><span>${esc(i.nome)}</span><b>${i.qtd}</b></div>`).join('')}</section>` : ''}
    <section class="card"><h2>Resultado deste serviço</h2>
      <div class="linha"><span class="mudo">Valor cobrado</span><b>${brl(s.valorCobrado)}</b></div>
      <div class="linha"><span class="mudo">Ganho por km (${String(s.km || 0).replace('.', ',')} km)</span><b>${brl(r.ganhoKm)}</b></div>
      <div class="linha"><span class="mudo">Gasto com combustível</span><b>${brl(-r.combustivel)}</b></div>
      <div class="linha"><span class="mudo">Ferramenta</span><b>${brl(-(g.ferramenta || 0))}</b></div>
      <div class="linha"><span class="mudo">Extra</span><b>${brl(-(g.extra || 0))}</b></div>
      <div class="linha"><span class="mudo">Ajudante</span><b>${brl(-(g.ajudante || 0))}</b></div>
      <div class="linha"><span class="mudo">Gasto com carro</span><b>${brl(-(g.carro || 0))}</b></div>
      <div class="linha" style="border-top:1px solid var(--borda);padding-top:10px"><span>Lucro</span><strong style="font-size:24px;color:var(--pago)">${brl(r.lucro)}</strong></div></section>
    ${s.obs ? `<section class="card"><h2>Observação</h2><div>${esc(s.obs)}</div></section>` : ''}
    <a class="btn" href="#/editar/${s.id}">Editar serviço</a>
    <button id="excluir" class="btn perigo">Excluir serviço</button>`;
  $('#pagar').onclick = async () => { await db.servicos.update(s.id, {pago: s.pago ? 0 : 1}); detalhe(id); };
  $('#excluir').onclick = async () => {
    if (!confirm('Excluir este serviço? Não dá para desfazer.')) return;
    await db.servicos.delete(s.id); avisar('Serviço excluído.'); location.hash = '#/servicos';
  };
}

/* ---------- Contratantes ---------- */
async function contratantes() {
  const [lista, todos] = await Promise.all([db.contratantes.orderBy('nome').toArray(), db.servicos.toArray()]);
  const cards = lista.map(c => {
    const meus = todos.filter(s => s.contratanteId === c.id);
    const deve = meus.filter(s => !s.pago).reduce((t, s) => t + valorTotal(s), 0);
    const total = meus.reduce((t, s) => t + valorTotal(s), 0);
    return `<div class="card" style="gap:6px"><div class="linha"><b style="font-size:17px;font-weight:700">${esc(c.nome)}</b>
      <span class="selo ${deve ? 'pend' : 'pago'}">${deve ? 'Deve ' + brl(deve) : 'Em dia'}</span></div>
      <div class="linha mudo"><span>${esc(c.telefone || '')}</span><span>${meus.length} serviço${meus.length === 1 ? '' : 's'} · ${brl(total)}</span></div>
      <div class="acoes"><button class="btn pequeno largo" data-ed="${c.id}">Editar</button><button class="btn pequeno largo perigo" data-ex="${c.id}">Excluir</button></div></div>`;
  }).join('');
  tela.innerHTML = `
    <div class="topo"><h1>Contratantes</h1></div>
    <form id="nova" class="card"><h2>Nova empresa</h2>
      <div><label for="cn">Nome</label><input id="cn" autocomplete="off"></div>
      <div><label for="ct">Telefone (opcional)</label><input id="ct" inputmode="tel"></div>
      <button class="btn ambar" type="submit">Adicionar</button></form>
    ${cards || '<p class="vazio">Nenhuma empresa ainda.</p>'}`;
  $$('[data-ed]').forEach(b => b.onclick = async () => {
    const c = lista.find(x => x.id === +b.dataset.ed);
    const nome = prompt('Nome da empresa:', c.nome); if (nome === null) return;
    if (!nome.trim()) { avisar('O nome não pode ficar vazio.'); return; }
    const tel = prompt('Telefone (pode deixar vazio):', c.telefone || ''); if (tel === null) return;
    await db.contratantes.update(c.id, {nome: nome.trim(), telefone: tel.trim()}); contratantes();
  });
  $$('[data-ex]').forEach(b => b.onclick = async () => {
    const c = lista.find(x => x.id === +b.dataset.ex);
    if (todos.some(s => s.contratanteId === c.id)) { avisar('Essa empresa tem serviços. Não dá para excluir.'); return; }
    if (!confirm('Excluir ' + c.nome + '?')) return;
    await db.contratantes.delete(c.id); contratantes();
  });
  $('#nova').onsubmit = async e => {
    e.preventDefault();
    const nome = $('#cn').value.trim();
    if (!nome) { avisar('Escreva o nome da empresa.'); return; }
    await db.contratantes.add({nome, telefone: $('#ct').value.trim()});
    contratantes();
  };
}

/* ---------- Ajustes ---------- */
function baixarArquivo(nome, texto) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([texto], {type: 'application/json'}));
  a.download = nome; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

async function ajustes() {
  const [veiculo, gasolina, catalogo, ultimo] = await Promise.all([
    lerConfig('veiculoAtivo').then(id => db.veiculos.get(id)), lerConfig('precoGasolina', 600), lerConfig('itens', []), lerConfig('ultimoBackup', null)
  ]);
  const dias = ultimo ? Math.floor((Date.now() - new Date(ultimo)) / 864e5) : null;
  tela.innerHTML = `
    <div class="topo"><h1>Ajustes</h1></div>
    <section class="card"><h2>Carro</h2>
      <div><label for="vn">Nome do carro</label><input id="vn" value="${esc(veiculo.nome)}"></div>
      <div><label for="vc">Consumo (km por litro)</label><input id="vc" inputmode="decimal" value="${String(veiculo.consumo).replace('.', ',')}"></div>
      <button id="salvaCarro" class="btn tinta">Salvar carro</button>
      <button id="novoCarro" class="btn">Trocar ou adicionar carro</button>
      <div class="dica">Os serviços antigos continuam com o carro que foi usado neles.</div></section>
    <section class="card"><h2>Preço da gasolina</h2>
      <div><label for="gp">Reais por litro</label><input id="gp" inputmode="decimal" value="${centavosParaCampo(gasolina)}"></div>
      <button id="salvaGas" class="btn tinta">Salvar preço</button>
      <div class="dica">Já vem preenchido em cada serviço novo. Dá para mudar dentro do serviço.</div></section>
    <section class="card"><h2>Itens dos serviços</h2>
      <div class="chips" id="chips">${catalogo.map((n, i) => `<button class="chip" data-del="${i}" aria-label="Remover ${esc(n)}">${esc(n)} ✕</button>`).join('')}</div>
      <div class="grade" style="grid-template-columns:1fr auto"><input id="ni" placeholder="Novo item" aria-label="Novo item"><button id="addI" class="btn pequeno">+ Item</button></div></section>
    <section class="card"><h2>Backup dos dados</h2>
      <div class="aviso-backup"><b>${ultimo ? 'Último backup: ' + (dias === 0 ? 'hoje' : 'há ' + dias + (dias === 1 ? ' dia' : ' dias')) + '.' : 'Você ainda não fez backup.'}</b> Os dados ficam só neste celular. Se perder o aparelho, sem backup perde tudo.</div>
      <button id="bk" class="btn ambar">Salvar backup agora</button>
      <button id="rs" class="btn">Restaurar de um backup</button>
      <input id="arq" type="file" accept="application/json,.json" hidden>
      <div class="dica">O backup é um arquivo. Mande para o WhatsApp ou guarde no Google Drive.</div></section>`;
  $('#salvaCarro').onclick = async () => {
    const consumo = lerNumero($('#vc').value);
    if (!consumo) { avisar('Informe o consumo em km/l.'); return; }
    await db.veiculos.update(veiculo.id, {nome: $('#vn').value.trim() || 'Meu carro', consumo}); avisar('Carro salvo.');
  };
  $('#novoCarro').onclick = async () => {
    const nome = (prompt('Nome do novo carro:') || '').trim(); if (!nome) return;
    const consumo = lerNumero(prompt('Consumo (km por litro):') || ''); if (!consumo) { avisar('Consumo inválido.'); return; }
    await gravarConfig('veiculoAtivo', await db.veiculos.add({nome, consumo})); avisar('Carro novo em uso.'); ajustes();
  };
  $('#salvaGas').onclick = async () => { await gravarConfig('precoGasolina', lerDinheiro($('#gp').value)); avisar('Preço salvo.'); };
  $('#addI').onclick = async () => {
    const n = $('#ni').value.trim(); if (!n || catalogo.includes(n)) return;
    await gravarConfig('itens', [...catalogo, n]); ajustes();
  };
  $$('[data-del]').forEach(b => b.onclick = async () => {
    await gravarConfig('itens', catalogo.filter((_, i) => i !== +b.dataset.del)); ajustes();
  });
  $('#bk').onclick = async () => {
    const texto = JSON.stringify(await exportarTudo(), null, 2);
    const nome = 'backup-servicos-' + hoje() + '.json';
    const arquivo = new File([texto], nome, {type: 'application/json'});
    try {
      if (navigator.canShare && navigator.canShare({files: [arquivo]})) await navigator.share({files: [arquivo], title: 'Backup dos serviços'});
      else baixarArquivo(nome, texto);
    } catch (e) { if (e.name === 'AbortError') return; baixarArquivo(nome, texto); }
    await gravarConfig('ultimoBackup', new Date().toISOString()); avisar('Backup salvo.'); ajustes();
  };
  $('#rs').onclick = () => $('#arq').click();
  $('#arq').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const dados = JSON.parse(await f.text());
      if (!confirm('Restaurar vai APAGAR o que está no app agora e trocar pelo backup. Continuar?')) return;
      await importarTudo(dados); avisar('Backup restaurado.'); ajustes();
    } catch (err) { avisar(err.message.startsWith('Esse arquivo') ? err.message : 'Não consegui ler esse arquivo.'); }
  };
}

/* ---------- Rotas ---------- */
const rotas = {inicio, servicos, novo, editar: novo, servico: detalhe, contratantes, ajustes, relatorio: relatorioAno, 'relatorio-mes': relatorioMes};
async function rotear() {
  const [, nome = 'inicio', arg] = (location.hash || '#/inicio').split('/');
  const rota = rotas[nome] ? nome : 'inicio';
  document.body.classList.toggle('sem-abas', ['novo', 'editar', 'servico'].includes(rota));
  const aba = rota === 'servico' || rota === 'editar' ? 'servicos' : rota === 'novo' ? 'inicio' : rota.startsWith('relatorio') ? 'relatorio' : rota;
  document.querySelectorAll('#abas a').forEach(a => a.dataset.aba === aba ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  window.scrollTo(0, 0);
  await rotas[rota](arg);
}
window.addEventListener('hashchange', rotear);
iniciar().then(rotear).catch(e => { tela.innerHTML = '<p class="vazio">Não consegui abrir o banco de dados do celular.<br>' + esc(e.message) + '</p>'; });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
