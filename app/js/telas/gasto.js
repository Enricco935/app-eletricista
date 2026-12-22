// Tela de "Novo gasto" e de "Editar gasto": é o mesmo formulário.
import {db} from '../db.js';
import {esc, hoje, mesDe, lerDinheiro, centavosParaCampo} from '../fmt.js';
import {icone} from '../icones.js';
import {topoComVoltar, card, campo, campoDinheiro, botao} from '../componentes.js';
import {tela, $, $$, estado, ir, avisar, TIPOS_GASTO} from '../ui.js';

const seletorDeTipo = atual => `<div class="campo"><span class="rotulo">Tipo de gasto</span>
  <div class="tipos-gasto">${Object.entries(TIPOS_GASTO).map(([tipo, nome]) =>
    `<button type="button" class="tipo-gasto" data-tipo="${tipo}" aria-pressed="${tipo === atual}">
      <span class="bolinha">${icone(tipo === 'carro' ? 'car' : 'tool', 24, 2.2)}</span>${nome}</button>`).join('')}</div></div>`;

export async function gasto(id) {
  const edit = id ? await db.gastos.get(+id) : null;
  if (id && !edit) return ir('#/gastos');
  let tipo = edit ? edit.tipo : 'carro';

  tela.innerHTML = `
    ${topoComVoltar(edit ? 'Editar gasto' : 'Novo gasto', '#/gastos')}
    <form id="f" style="display:flex;flex-direction:column;gap:16px" novalidate>
      ${card('', `${seletorDeTipo(tipo)}
        ${campo({id: 'data', rotulo: 'Data', tipo: 'date', valor: edit ? edit.data : hoje()})}
        ${campoDinheiro('valor', 'Valor', edit ? centavosParaCampo(edit.valor) : '')}
        ${campo({id: 'desc', rotulo: 'Descrição', valor: edit ? edit.descricao : '', dica: 'Ex.: gasolina, troca de óleo, furadeira.'})}`)}
      ${botao({texto: edit ? 'Salvar alterações' : 'Salvar gasto', tipo: 'ambar', enviar: true})}
      ${edit ? botao({texto: 'Excluir gasto', tipo: 'perigo', id: 'excluir', icon: 'trash'}) : ''}
    </form>`;

  $$('[data-tipo]').forEach(b => b.onclick = () => {
    tipo = b.dataset.tipo;
    $$('[data-tipo]').forEach(outro => outro.setAttribute('aria-pressed', outro === b));
  });

  $('#f').onsubmit = async evento => {
    evento.preventDefault();
    const dados = {tipo, data: $('#data').value, valor: lerDinheiro($('#valor').value), descricao: $('#desc').value.trim()};
    if (!dados.data) { avisar('Escolha a data.'); return $('#data').focus(); }
    if (!dados.valor) { avisar('Escreva o valor.'); return $('#valor').focus(); }
    if (!dados.descricao) { avisar('Escreva a descrição.'); return $('#desc').focus(); }
    if (edit) await db.gastos.update(edit.id, dados); else await db.gastos.add(dados);
    estado.mes = mesDe(dados.data);
    avisar(edit ? 'Alterações salvas.' : 'Gasto salvo.');
    ir('#/gastos');
  };

  if (edit) $('#excluir').onclick = async () => {
    if (!confirm(`Excluir o gasto "${edit.descricao}"? Não dá para desfazer.`)) return;
    await db.gastos.delete(edit.id);
    avisar('Gasto excluído.');
    ir('#/gastos');
  };
}
