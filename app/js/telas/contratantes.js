// Contratantes: as empresas para quem ele trabalha. Tocar na empresa abre os serviços dela.
import {db} from '../db.js';
import {valorTotal} from '../calc.js';
import {abrirFolha} from '../folha.js';
import {esc, brl} from '../fmt.js';
import {icone} from '../icones.js';
import {topoComVoltar, card, lista, avatar, selo, campo, botao} from '../componentes.js';
import {folhaNovaEmpresa} from '../seletores.js';
import {tela, $, $$, estado, ir, avisar} from '../ui.js';

const soma = servicos => servicos.reduce((total, s) => total + valorTotal(s), 0);

function linhaEmpresa(c, servicosDela) {
  const deve = soma(servicosDela.filter(s => !s.pago));
  const quantos = servicosDela.length;
  return `<div class="item-lista">
    <button type="button" class="abrir" data-abrir="${c.id}">
      ${avatar(c.nome, deve ? 'pend' : 'pago', true)}
      <span class="corpo"><span class="nome-linha"><span class="titulo">${esc(c.nome)}</span>${selo(deve ? 'Deve ' + brl(deve) : 'Em dia', deve ? 'pend' : 'pago')}</span>
        <span class="sub" style="display:block">${esc(c.telefone || 'Sem telefone')}</span>
        <span class="data" style="display:block">${quantos} serviço${quantos === 1 ? '' : 's'} · ${brl(soma(servicosDela))}</span></span>
    </button>
    <button type="button" class="editar" data-editar="${c.id}" aria-label="Editar ${esc(c.nome)}">${icone('edit', 18, 2.2)}</button></div>`;
}

function folhaEditar(empresa, temServicos, depois) {
  abrirFolha({
    titulo: 'Editar empresa',
    corpo: `${campo({id: 'ee-nome', rotulo: 'Nome', valor: empresa.nome})}${campo({id: 'ee-tel', rotulo: 'Telefone (opcional)', valor: empresa.telefone || '', modo: 'tel'})}
      ${botao({texto: 'Salvar alterações', tipo: 'ambar', id: 'ee-salvar'})}${botao({texto: 'Excluir empresa', tipo: 'perigo', id: 'ee-excluir', icon: 'trash', tamanho: 'm54'})}`,
    ligar(raiz, fechar) {
      raiz.querySelector('#ee-salvar').onclick = async () => {
        const nome = raiz.querySelector('#ee-nome').value.trim();
        if (!nome) return avisar('O nome não pode ficar vazio.');
        await db.contratantes.update(empresa.id, {nome, telefone: raiz.querySelector('#ee-tel').value.trim()});
        fechar();
        depois();
      };
      raiz.querySelector('#ee-excluir').onclick = async () => {
        if (temServicos) return avisar('Essa empresa tem serviços. Não dá para excluir.');
        if (!confirm('Excluir ' + empresa.nome + '?')) return;
        await db.contratantes.delete(empresa.id);
        fechar();
        depois();
      };
    }
  });
}

export async function contratantes() {
  const [empresas, servicos] = await Promise.all([db.contratantes.orderBy('nome').toArray(), db.servicos.toArray()]);
  const dela = c => servicos.filter(s => s.contratanteId === c.id);

  const botaoNova = `<button type="button" class="btn-pequeno" id="nova">${icone('plus', 20, 2.6)}Nova</button>`;
  tela.innerHTML = `
    ${topoComVoltar('Contratantes', '#/ajustes', botaoNova)}
    <div class="busca"><label for="busca" style="position:absolute;width:1px;height:1px;overflow:hidden">Buscar empresa</label>${icone('search', 22, 2.2)}<input id="busca" type="search" placeholder="Buscar empresa" autocomplete="off"></div>
    <div id="empresas"></div>`;

  const desenhar = () => {
    const termo = $('#busca').value.trim().toLowerCase();
    const visiveis = empresas.filter(c => c.nome.toLowerCase().includes(termo));
    $('#empresas').innerHTML = visiveis.length
      ? card('', lista(visiveis.map(c => linhaEmpresa(c, dela(c)))), 'sem-espaco')
      : `<p class="vazio">${empresas.length ? 'Nenhuma empresa com esse nome.' : 'Nenhuma empresa ainda.'}</p>`;
    $$('[data-abrir]').forEach(b => b.onclick = () => {
      estado.contratanteId = +b.dataset.abrir;
      estado.filtro = 'todos';
      ir('#/servicos');
    });
    $$('[data-editar]').forEach(b => b.onclick = () => {
      const empresa = empresas.find(c => c.id === +b.dataset.editar);
      folhaEditar(empresa, dela(empresa).length > 0, contratantes);
    });
  };
  $('#busca').oninput = desenhar;
  $('#nova').onclick = () => folhaNovaEmpresa(contratantes);
  desenhar();
}
