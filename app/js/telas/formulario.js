// Tela de "Novo serviço" e de "Editar serviço": é o mesmo formulário.
import {db, nomesContratantes} from '../db.js';
import {calcular, GASTOS_DO_SERVICO} from '../calc.js';
import {esc, brl, hoje, mesDe, lerDinheiro, lerNumero, centavosParaCampo, numeroParaCampo} from '../fmt.js';
import {icone} from '../icones.js';
import {topoComVoltar, card, hero, linha, campo, campoDinheiro, campoLink, botao} from '../componentes.js';
import {folhaContratante, folhaTipoServico, folhaAdicionarItem, folhaNovaEmpresa} from '../seletores.js';
import {tela, $, $$, TIPOS_SERVICO, estado, ir, avisar} from '../ui.js';

/* ---------- Cartões ---------- */

const NOVA_EMPRESA = '<button type="button" class="link-pequeno" id="nova-empresa">+ Nova empresa</button>';

const cartaoDados = (s, nomeEmpresa) => card('Dados do serviço', `
  ${campo({id: 'data', rotulo: 'Data', tipo: 'date', valor: s.data})}
  ${campo({id: 'nome', rotulo: 'Nome do serviço', valor: s.nomeServico, placeholder: 'Ex.: Carlos Almeida'})}
  ${campoLink({id: 'contratante', rotulo: 'Contratante', texto: nomeEmpresa, acao: NOVA_EMPRESA})}
  ${campoLink({id: 'tipo', rotulo: 'Tipo de serviço', texto: TIPOS_SERVICO[s.tipo]})}`);

const cartaoItens = () => card('Itens instalados', `
  <div id="itens" style="display:flex;flex-direction:column;gap:10px"></div>
  <button type="button" class="btn-tracejado" id="add-item">${icone('plus', 18, 2.4)}Adicionar outro item</button>`);

const cartaoValor = s => card('', campoDinheiro('cobrado', 'Valor cobrado', centavosParaCampo(s.valorCobrado)));

const cartaoDeslocamento = s => card('Deslocamento', `<div class="grade">
  ${campo({id: 'km', rotulo: 'Km rodado', valor: numeroParaCampo(s.km), placeholder: '0', modo: 'decimal'})}
  ${campoDinheiro('vkm', 'Recebido por km (R$)', centavosParaCampo(s.valorPorKm))}</div>`);

const cartaoGastos = s => card('Gastos do serviço',
  `<div class="grade">${GASTOS_DO_SERVICO.map(([chave, nome]) =>
    campoDinheiro('g_' + chave, nome, centavosParaCampo((s.gastos || {})[chave]))).join('')}</div>`);

const chavePagamento = pago => `<div class="chave-linha">
  <div><b id="pago-rotulo">Já recebi o pagamento</b><div class="dica">Deixe desligado se ficou pendente</div></div>
  <button type="button" class="chave" id="pago" role="switch" aria-checked="${pago}" aria-labelledby="pago-rotulo"></button></div>`;

const cartaoObservacao = obs => card('', `<div class="campo"><label for="obs">Observação</label><textarea id="obs">${esc(obs)}</textarea></div>`);

const cartaoResultado = () => hero(`<div class="rotulo">Resultado deste serviço</div><div id="res" style="display:flex;flex-direction:column;gap:14px"></div>`);

/* ---------- Leitura dos campos ---------- */

function lerValores() {
  return {
    valorCobrado: lerDinheiro($('#cobrado').value),
    km: lerNumero($('#km').value),
    valorPorKm: lerDinheiro($('#vkm').value),
    gastos: Object.fromEntries(GASTOS_DO_SERVICO.map(([chave]) => [chave, lerDinheiro($('#g_' + chave).value)]))
  };
}

/* ---------- Comportamento ---------- */

// Mostra o resultado e refaz a conta a cada tecla.
function ligarResultado() {
  const atualizar = () => {
    const valores = lerValores(), r = calcular(valores);
    $('#res').innerHTML = `
      ${linha('Valor cobrado', brl(valores.valorCobrado))}${linha('Ganho por km', brl(r.ganhoKm))}${linha('Gasto extra', brl(-r.extra))}${linha('Ajudante', brl(-r.ajudante))}
      <div class="divisor"></div>${linha('Bruto', brl(r.bruto))}
      <div class="linha"><span>Lucro</span><span class="lucro-final">${brl(r.lucro)}</span></div>`;
  };
  $$('#f input').forEach(el => el.addEventListener('input', atualizar));
  atualizar();
}

// Lista de itens com botões + e −. tipoAtual() diz o tipo de serviço escolhido, para o catálogo mostrar só os itens dele.
// Devolve a função que lê a lista.
function ligarItens(itensIniciais, tipoAtual) {
  let itens = itensIniciais;
  const desenhar = () => {
    $('#itens').innerHTML = itens.length ? itens.map((item, i) => `
      <div class="passo"><span class="nome">${esc(item.nome)}</span>
        <div class="contador">
          <button type="button" data-i="${i}" data-d="-1" aria-label="Diminuir ${esc(item.nome)}">−</button><output>${item.qtd}</output>
          <button type="button" class="mais" data-i="${i}" data-d="1" aria-label="Aumentar ${esc(item.nome)}">+</button></div>
      </div>`).join('') : '<div class="dica">Nenhum item ainda.</div>';
    $$('#itens button').forEach(b => b.onclick = () => {
      itens[+b.dataset.i].qtd += +b.dataset.d;
      itens = itens.filter(item => item.qtd > 0);
      desenhar();
    });
  };
  const adicionar = nome => {
    const existente = itens.find(item => item.nome === nome);
    if (existente) existente.qtd++; else itens.push({nome, qtd: 1});
    desenhar();
  };
  $('#add-item').onclick = () => folhaAdicionarItem({tipo: tipoAtual(), aoEscolher: adicionar});
  desenhar();
  return () => itens;
}

// Contratante e tipo ficam guardados aqui; os botões abrem as folhas de escolha.
async function ligarEscolhas(escolha) {
  const mostrar = (id, texto) => { $('#' + id + '-texto').textContent = texto; };
  const trocarEmpresa = async id => {
    escolha.contratanteId = id;
    mostrar('contratante', id ? (await nomesContratantes()).get(id) : 'Cliente direto (sem empresa)');
  };
  $('#contratante').onclick = () => folhaContratante({
    titulo: 'Escolher contratante', atual: escolha.contratanteId ?? '', incluirDireto: true,
    aoEscolher: id => trocarEmpresa(id || null), aoCriarEmpresa: trocarEmpresa
  });
  $('#nova-empresa').onclick = () => folhaNovaEmpresa(trocarEmpresa);
  $('#tipo').onclick = () => folhaTipoServico({
    atual: escolha.tipo, aoEscolher: tipo => { escolha.tipo = tipo; mostrar('tipo', TIPOS_SERVICO[tipo]); }
  });
  $('#pago').onclick = () => $('#pago').setAttribute('aria-checked', $('#pago').getAttribute('aria-checked') !== 'true');
}

function ligarSalvar({edit, escolha, obterItens}) {
  $('#f').onsubmit = async evento => {
    evento.preventDefault();
    const nome = $('#nome').value.trim();
    if (!nome) { avisar('Escreva o nome do serviço.'); return $('#nome').focus(); }
    if (!$('#data').value) { avisar('Escolha a data.'); return $('#data').focus(); }

    const dados = {
      data: $('#data').value, nomeServico: nome, contratanteId: escolha.contratanteId, tipo: escolha.tipo,
      itens: obterItens(), ...lerValores(), pago: $('#pago').getAttribute('aria-checked') === 'true' ? 1 : 0, obs: $('#obs').value.trim()
    };
    estado.mes = mesDe(dados.data);
    if (edit) {
      await db.servicos.update(edit.id, dados);
      avisar('Alterações salvas.');
      return ir('#/servico/' + edit.id);
    }
    await db.servicos.add({...dados, criadoEm: Date.now()});
    avisar('Serviço salvo.');
    ir('#/servicos');
  };
}

/* ---------- A tela ---------- */

const SERVICO_NOVO = {data: hoje(), nomeServico: '', contratanteId: null, tipo: 'solar', itens: [], gastos: {}, pago: 0, obs: ''};

export async function formulario(id) {
  const edit = id ? await db.servicos.get(+id) : null;
  if (id && !edit) return ir('#/servicos');
  const servico = edit || {...SERVICO_NOVO, data: hoje()};
  const empresas = await nomesContratantes();
  const escolha = {contratanteId: servico.contratanteId ?? null, tipo: servico.tipo};

  tela.innerHTML = `
    ${topoComVoltar(edit ? 'Editar serviço' : 'Novo serviço', edit ? '#/servico/' + edit.id : '#/inicio')}
    <form id="f" style="display:flex;flex-direction:column;gap:16px" novalidate>
      ${cartaoDados(servico, empresas.get(escolha.contratanteId) || 'Cliente direto (sem empresa)')}${cartaoItens()}${cartaoValor(servico)}
      ${cartaoDeslocamento(servico)}${cartaoGastos(servico)}${chavePagamento(!!servico.pago)}${cartaoObservacao(servico.obs || '')}
      ${cartaoResultado()}
      ${botao({texto: edit ? 'Salvar alterações' : 'Salvar serviço', tipo: 'ambar', tamanho: 'm58', enviar: true})}
    </form>`;

  ligarEscolhas(escolha);
  const obterItens = ligarItens(structuredClone(servico.itens || []), () => escolha.tipo);
  ligarResultado();
  ligarSalvar({edit, escolha, obterItens});
}
