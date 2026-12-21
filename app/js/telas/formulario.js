// Tela de "Novo serviço" e de "Editar serviço": é o mesmo formulário.
import {db, lerConfig} from '../db.js';
import {calcular, GASTOS} from '../calc.js';
import {esc, brl, hoje, mesDe, lerDinheiro, lerNumero, centavosParaCampo, numeroParaCampo} from '../fmt.js';
import {tela, $, $$, TIPOS, estado, ir, avisar, tituloComVoltar, card, linha, campo, campoDinheiro} from '../ui.js';

/* ---------- Cartões do formulário ---------- */

const opcoes = (lista, rotulo = x => x) => lista.map(x => `<option value="${esc(x.valor ?? x)}">${esc(rotulo(x))}</option>`).join('');

function cartaoDados(contratantes) {
  const empresas = contratantes.map(c => ({valor: c.id, nome: c.nome}));
  return card('Dados do serviço', `
    <div><label for="data">Data</label><input id="data" type="date" value="${hoje()}"></div>
    ${campo({id: 'nome', rotulo: 'Nome do serviço', placeholder: 'Ex.: Carlos Almeida', dica: 'Em geral é o nome do cliente ou da casa onde você foi.'})}
    <div><label for="contr">Contratante</label>
      <select id="contr">
        <option value="">Cliente direto (sem empresa)</option>${opcoes(empresas, e => e.nome)}<option value="__nova">+ Nova empresa…</option>
      </select>
      <input id="contrNova" placeholder="Nome da empresa" hidden class="espaco-acima"></div>
    <div><label for="tipo">Tipo de serviço</label>
      <select id="tipo">${opcoes(Object.entries(TIPOS).map(([valor, nome]) => ({valor, nome})), t => t.nome)}</select></div>`);
}

const cartaoItens = catalogo => card('Itens instalados', `
  <div id="itens" class="coluna"></div>
  <select id="addItem" aria-label="Adicionar item">
    <option value="">+ Adicionar item</option>${opcoes(catalogo)}<option value="__outro">Outro (digitar)…</option>
  </select>`);

const cartaoValor = () => card('Valor cobrado', campoDinheiro('cobrado', 'Valor cobrado (R$)'));

const cartaoDeslocamento = (veiculo, gasolina) => card('Deslocamento', `
  <div class="mudo texto-pequeno">Carro: ${esc(veiculo.nome)} · ${numeroParaCampo(veiculo.consumo)} km/l</div>
  <div class="grade">
    ${campo({id: 'km', rotulo: 'Km rodado', placeholder: '0', modo: 'decimal'})}
    ${campo({id: 'gas', rotulo: 'Gasolina (R$/l)', valor: centavosParaCampo(gasolina), modo: 'decimal'})}
  </div>
  ${campoDinheiro('vkm', 'Valor recebido por km rodado (R$/km)', '', 'Deixe vazio se não recebeu nada por km.')}`);

const cartaoGastos = () => card('Gastos do serviço',
  `<div class="grade">${GASTOS.map(([chave, nome]) => campoDinheiro('g_' + chave, nome)).join('')}</div>`);

const cartaoPagamento = () => `<section class="card">
  <label class="liga" for="pago"><span><b>Já recebi o pagamento</b><span class="dica bloco">Desligado = fica pendente.</span></span><input id="pago" type="checkbox"></label>
  <div><label for="obs">Observação</label><textarea id="obs"></textarea></div></section>`;

const cartaoResultado = () => `<section class="resultado" aria-live="polite"><h2>Resultado deste serviço</h2><div id="res" class="coluna"></div></section>`;

/* ---------- Ler e preencher os campos ---------- */

const campoPorId = id => $('#' + id);

function lerValores() {
  const gastos = Object.fromEntries(GASTOS.map(([chave]) => [chave, lerDinheiro(campoPorId('g_' + chave).value)]));
  return {
    valorCobrado: lerDinheiro(campoPorId('cobrado').value),
    km: lerNumero(campoPorId('km').value),
    precoGasolina: lerDinheiro(campoPorId('gas').value),
    valorPorKm: lerDinheiro(campoPorId('vkm').value),
    gastos
  };
}

function preencher(s) {
  const valores = {
    data: s.data, nome: s.nomeServico, contr: s.contratanteId ?? '', tipo: s.tipo, obs: s.obs || '',
    cobrado: centavosParaCampo(s.valorCobrado), km: numeroParaCampo(s.km),
    gas: centavosParaCampo(s.precoGasolina), vkm: centavosParaCampo(s.valorPorKm)
  };
  for (const [chave] of GASTOS) valores['g_' + chave] = centavosParaCampo((s.gastos || {})[chave]);
  for (const [id, valor] of Object.entries(valores)) campoPorId(id).value = valor;
  campoPorId('pago').checked = !!s.pago;
}

/* ---------- Comportamento ---------- */

// Mostra o resultado e refaz a conta a cada tecla.
function ligarResultado(veiculo) {
  const atualizar = () => {
    const valores = lerValores(), r = calcular(valores, veiculo);
    $('#res').innerHTML = `
      ${linha('Valor cobrado', brl(valores.valorCobrado))}
      ${linha('Ganho por km', brl(r.ganhoKm))}
      ${linha('Gasto com combustível', brl(-r.combustivel))}
      ${linha('Outros gastos', brl(-r.outros))}
      <div class="linha total"><span>Lucro</span><strong>${brl(r.lucro)}</strong></div>`;
  };
  $$('#f input, #f select').forEach(el => el.addEventListener('input', atualizar));
  atualizar();
  return atualizar;
}

// Lista de itens com botões + e −. Devolve uma função que entrega a lista atual.
function ligarItens(itensIniciais) {
  let itens = itensIniciais;
  const desenhar = () => {
    $('#itens').innerHTML = itens.length ? itens.map((item, i) => `
      <div class="passo"><span class="nome">${esc(item.nome)}</span>
        <button type="button" data-i="${i}" data-d="-1" aria-label="Diminuir ${esc(item.nome)}">−</button><output>${item.qtd}</output>
        <button type="button" class="mais" data-i="${i}" data-d="1" aria-label="Aumentar ${esc(item.nome)}">+</button>
      </div>`).join('') : '<div class="dica">Nenhum item ainda.</div>';
    $$('#itens button').forEach(b => b.onclick = () => {
      itens[+b.dataset.i].qtd += +b.dataset.d;
      itens = itens.filter(item => item.qtd > 0);
      desenhar();
    });
  };
  campoPorId('addItem').onchange = e => {
    let nome = e.target.value;
    e.target.value = '';
    if (nome === '__outro') nome = (prompt('Nome do item:') || '').trim();
    if (!nome) return;
    const existente = itens.find(item => item.nome === nome);
    if (existente) existente.qtd++; else itens.push({nome, qtd: 1});
    desenhar();
  };
  desenhar();
  return () => itens;
}

function ligarContratanteNovo() {
  campoPorId('contr').onchange = e => {
    const nova = campoPorId('contrNova');
    nova.hidden = e.target.value !== '__nova';
    if (!nova.hidden) nova.focus();
  };
}

// Devolve o id do contratante escolhido (criando a empresa nova, se for o caso). undefined = faltou o nome.
async function resolverContratante() {
  const escolhido = campoPorId('contr').value;
  if (escolhido !== '__nova') return escolhido ? +escolhido : null;
  const nome = campoPorId('contrNova').value.trim();
  if (!nome) { avisar('Escreva o nome da empresa.'); campoPorId('contrNova').focus(); return undefined; }
  return db.contratantes.add({nome, telefone: ''});
}

function ligarSalvar({edit, veiculo, obterItens}) {
  $('#f').onsubmit = async evento => {
    evento.preventDefault();
    const nome = campoPorId('nome').value.trim();
    if (!nome) { avisar('Escreva o nome do serviço.'); campoPorId('nome').focus(); return; }
    if (!campoPorId('data').value) { avisar('Escolha a data.'); campoPorId('data').focus(); return; }
    const contratanteId = await resolverContratante();
    if (contratanteId === undefined) return;

    const dados = {
      data: campoPorId('data').value, nomeServico: nome, contratanteId, tipo: campoPorId('tipo').value,
      itens: obterItens(), ...lerValores(), pago: campoPorId('pago').checked ? 1 : 0, obs: campoPorId('obs').value.trim()
    };
    estado.mes = mesDe(dados.data);
    if (edit) {
      await db.servicos.update(edit.id, dados);
      avisar('Alterações salvas.');
      return ir('#/servico/' + edit.id);
    }
    await db.servicos.add({...dados, veiculoId: veiculo.id, criadoEm: Date.now()});
    avisar('Serviço salvo.');
    ir('#/servicos');
  };
}

/* ---------- A tela ---------- */

export async function formulario(id) {
  const edit = id ? await db.servicos.get(+id) : null;
  if (id && !edit) return ir('#/servicos');

  const [contratantes, veiculoAtivo, gasolina, catalogo] = await Promise.all([
    db.contratantes.orderBy('nome').toArray(),
    lerConfig('veiculoAtivo').then(idVeiculo => db.veiculos.get(idVeiculo)),
    lerConfig('precoGasolina', 600), lerConfig('itens', [])
  ]);
  const veiculo = (edit && await db.veiculos.get(edit.veiculoId)) || veiculoAtivo;

  tela.innerHTML = `
    ${tituloComVoltar(edit ? 'Editar serviço' : 'Novo serviço', edit ? '#/servico/' + edit.id : '#/inicio')}
    <form id="f" class="coluna" novalidate>
      ${cartaoDados(contratantes)}${cartaoItens(catalogo)}${cartaoValor()}${cartaoDeslocamento(veiculo, gasolina)}
      ${cartaoGastos()}${cartaoPagamento()}${cartaoResultado()}
      <button class="btn ambar" type="submit">${edit ? 'Salvar alterações' : 'Salvar serviço'}</button>
    </form>`;

  if (edit) preencher(edit);
  ligarContratanteNovo();
  const obterItens = ligarItens(edit ? structuredClone(edit.itens || []) : []);
  ligarResultado(veiculo);
  ligarSalvar({edit, veiculo, obterItens});
}
