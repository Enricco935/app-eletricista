// Detalhe de um serviço: quanto vale, itens, resultado, observação, editar e excluir.
import {db} from '../db.js';
import {calcular, valorTotal} from '../calc.js';
import {esc, brl, dataBR} from '../fmt.js';
import {topoComVoltar, card, hero, linha, botao, selo} from '../componentes.js';
import {tela, $, TIPOS_SERVICO, ir, avisar} from '../ui.js';

function cartaoPagamento(s, contratante) {
  const quem = esc(contratante ? contratante.nome : 'O cliente');
  return hero(`
    <div class="hero-topo"><div><b style="font-size:15px">${esc(s.nomeServico)}</b>
      <div class="rotulo" style="font-size:12px;margin-top:2px">${dataBR(s.data)} · ${esc(TIPOS_SERVICO[s.tipo] || '')}</div></div>
      <span class="selo ${s.pago ? 'pago' : 'pend'}">${s.pago ? 'Pago' : 'Pendente'}</span></div>
    <div><div class="rotulo" style="font-size:13px">${quem} ${s.pago ? 'já pagou' : 'ainda não pagou'}</div>
      <div class="numero" style="margin-top:4px">${brl(valorTotal(s))}</div></div>
    ${botao({texto: s.pago ? 'Marcar como pendente' : 'Marcar como pago', tipo: s.pago ? 'branco' : 'ambar', id: 'pagar', icon: s.pago ? '' : 'check', tamanho: 'm52'})}`);
}

const cartaoItens = itens => card('Itens instalados',
  `<div style="display:flex;flex-direction:column;gap:10px">${itens.map(i => `<div class="item-instalado"><span>${esc(i.nome)}</span><output>${i.qtd}</output></div>`).join('')}</div>`);

function cartaoResultado(s) {
  const r = calcular(s);
  return card('Resultado deste serviço', `
    ${linha('Valor cobrado', brl(s.valorCobrado))}${linha('Ganho por km', brl(r.ganhoKm))}${linha('Gasto extra', brl(-r.extra))}${linha('Ajudante', brl(-r.ajudante))}
    <div class="linha separada">${'<span class="mudo">Bruto</span>'}<b>${brl(r.bruto)}</b></div>
    <div class="linha"><span class="mudo">Lucro</span><span class="lucro">${brl(r.lucro)}</span></div>`, 'grande');
}

export async function detalhe(id) {
  const s = await db.servicos.get(+id);
  if (!s) return ir('#/servicos');
  const contratante = s.contratanteId ? await db.contratantes.get(s.contratanteId) : null;

  tela.innerHTML = `
    ${topoComVoltar('Serviço', '#/servicos')}
    ${cartaoPagamento(s, contratante)}
    ${(s.itens || []).length ? cartaoItens(s.itens) : ''}
    ${cartaoResultado(s)}
    ${s.obs ? card('Observação', `<div class="aviso-amarelo">${esc(s.obs)}</div>`) : ''}
    <div class="dupla-botoes">${botao({texto: 'Editar', tipo: 'branco', href: '#/editar/' + s.id, icon: 'edit', tamanho: 'm54'})}
      ${botao({texto: 'Excluir', tipo: 'perigo', id: 'excluir', icon: 'trash', tamanho: 'm54'})}</div>`;

  $('#pagar').onclick = async () => { await db.servicos.update(s.id, {pago: s.pago ? 0 : 1}); detalhe(id); };
  $('#excluir').onclick = async () => {
    if (!confirm('Excluir este serviço? Não dá para desfazer.')) return;
    await db.servicos.delete(s.id);
    avisar('Serviço excluído.');
    ir('#/servicos');
  };
}
