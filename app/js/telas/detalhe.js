import {db} from '../db.js';
import {calcular, GASTOS, valorTotal} from '../calc.js';
import {esc, brl, dataBR, numeroParaCampo} from '../fmt.js';
import {tela, $, TIPOS, ir, avisar, tituloComVoltar, card, linha} from '../ui.js';

const cartaoPagamento = (s, contratante) => s.pago
  ? `<div class="card"><span class="selo pago">Pago</span><button id="pagar" class="btn">Marcar como pendente</button></div>`
  : `<div class="receber coluna">
       <div class="linha"><b>${esc(contratante ? contratante.nome : 'O cliente')} ainda não pagou</b><strong class="valor-grande">${brl(valorTotal(s))}</strong></div>
       <button id="pagar" class="btn tinta">Marcar como pago</button></div>`;

function cartaoResultado(s, resultado) {
  const gastos = s.gastos || {};
  return card('Resultado deste serviço', `
    ${linha('Valor cobrado', brl(s.valorCobrado), true)}
    ${linha(`Ganho por km (${numeroParaCampo(s.km) || 0} km)`, brl(resultado.ganhoKm), true)}
    ${linha('Gasto com combustível', brl(-resultado.combustivel), true)}
    ${GASTOS.map(([chave, nome]) => linha(nome, brl(-(gastos[chave] || 0)), true)).join('')}
    <div class="linha soma"><span>Lucro</span><strong class="lucro">${brl(resultado.lucro)}</strong></div>`);
}

export async function detalhe(id) {
  const s = await db.servicos.get(+id);
  if (!s) return ir('#/servicos');
  const [veiculo, contratante] = await Promise.all([
    db.veiculos.get(s.veiculoId), s.contratanteId ? db.contratantes.get(s.contratanteId) : null
  ]);
  const itens = s.itens || [];

  tela.innerHTML = `
    ${tituloComVoltar('Serviço', '#/servicos')}
    <div><h1>${esc(s.nomeServico)}</h1>
      <div class="mudo">${esc(contratante ? contratante.nome : 'Cliente direto')} · ${esc(TIPOS[s.tipo] || '')} · ${dataBR(s.data)}</div></div>
    ${cartaoPagamento(s, contratante)}
    ${itens.length ? card('Itens instalados', itens.map(i => linha(esc(i.nome), i.qtd)).join('')) : ''}
    ${cartaoResultado(s, calcular(s, veiculo))}
    ${s.obs ? card('Observação', `<div>${esc(s.obs)}</div>`) : ''}
    <a class="btn" href="#/editar/${s.id}">Editar serviço</a>
    <button id="excluir" class="btn perigo">Excluir serviço</button>`;

  $('#pagar').onclick = async () => { await db.servicos.update(s.id, {pago: s.pago ? 0 : 1}); detalhe(id); };
  $('#excluir').onclick = async () => {
    if (!confirm('Excluir este serviço? Não dá para desfazer.')) return;
    await db.servicos.delete(s.id);
    avisar('Serviço excluído.');
    ir('#/servicos');
  };
}
