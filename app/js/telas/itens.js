// Itens dos serviços (placa solar, inversor, split...): a lista, o cadastro e a edição.
import {db} from '../db.js';
import {esc} from '../fmt.js';
import {icone} from '../icones.js';
import {topoComVoltar, card, campo, campoEscolha, botao} from '../componentes.js';
import {tela, $, GRUPOS_DE_ITENS, ir, avisar} from '../ui.js';

function grupo(nome, itens) {
  if (!itens.length) return '';
  return `<div class="grupo-itens"><h3>${nome}</h3><div class="pilulas">${itens.map(i =>
    `<a class="pilula-item" href="#/editar-item/${i.id}">${esc(i.nome)}${icone('edit', 16, 2.2)}</a>`).join('')}</div></div>`;
}

export async function itens() {
  const catalogo = await db.itens.toArray();
  tela.innerHTML = `
    ${topoComVoltar('Itens dos serviços', '#/ajustes')}
    ${card('', `<div class="dica" style="font-size:14px">Toque num item para editar ou excluir.</div>
      ${Object.entries(GRUPOS_DE_ITENS).map(([tipo, nome]) => grupo(nome, catalogo.filter(i => i.tipo === tipo))).join('')}`)}
    ${botao({texto: 'Novo item', tipo: 'ambar', href: '#/novo-item', icon: 'plus'})}`;
}

// Cadastro de item novo (sem id) ou edição de um item que já existe.
export async function itemForm(id) {
  const edit = id ? await db.itens.get(+id) : null;
  if (id && !edit) return ir('#/itens');

  tela.innerHTML = `
    ${topoComVoltar(edit ? 'Editar item' : 'Novo item', '#/itens')}
    <form id="f" style="display:flex;flex-direction:column;gap:14px" novalidate>
      ${card('', `${campo({id: 'nome', rotulo: 'Nome do item', valor: edit ? edit.nome : '', placeholder: 'Ex.: Placa solar 550W'})}
        ${campoEscolha({id: 'tipo', rotulo: 'Tipo', opcoes: Object.entries(GRUPOS_DE_ITENS), valor: edit ? edit.tipo : 'solar'})}`)}
      ${botao({texto: edit ? 'Salvar alterações' : 'Salvar item', tipo: 'ambar', enviar: true})}
      ${edit ? botao({texto: 'Excluir item', tipo: 'perigo', id: 'excluir', icon: 'trash'}) : botao({texto: 'Cancelar', tipo: 'branco', href: '#/itens'})}
    </form>`;

  $('#f').onsubmit = async evento => {
    evento.preventDefault();
    const dados = {nome: $('#nome').value.trim(), tipo: $('#tipo').value};
    if (!dados.nome) { avisar('Escreva o nome do item.'); return $('#nome').focus(); }
    if (edit) await db.itens.update(edit.id, dados); else await db.itens.add(dados);
    avisar(edit ? 'Alterações salvas.' : 'Item salvo.');
    ir('#/itens');
  };

  if (edit) $('#excluir').onclick = async () => {
    if (!confirm(`Excluir "${edit.nome}" da lista? Os serviços antigos continuam com ele.`)) return;
    await db.itens.delete(edit.id);
    avisar('Item excluído.');
    ir('#/itens');
  };
}
