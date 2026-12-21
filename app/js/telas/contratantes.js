import {db} from '../db.js';
import {valorTotal} from '../calc.js';
import {esc, brl} from '../fmt.js';
import {tela, $, $$, titulo, avisar, campo} from '../ui.js';

const soma = servicos => servicos.reduce((total, s) => total + valorTotal(s), 0);

function cartaoContratante(c, servicosDele) {
  const deve = soma(servicosDele.filter(s => !s.pago));
  const quantos = servicosDele.length;
  return `<div class="card card-compacto">
    <div class="linha"><b class="nome-grande">${esc(c.nome)}</b><span class="selo ${deve ? 'pend' : 'pago'}">${deve ? 'Deve ' + brl(deve) : 'Em dia'}</span></div>
    <div class="linha mudo"><span>${esc(c.telefone || '')}</span><span>${quantos} serviço${quantos === 1 ? '' : 's'} · ${brl(soma(servicosDele))}</span></div>
    <div class="acoes"><button class="btn pequeno largo" data-editar="${c.id}">Editar</button><button class="btn pequeno largo perigo" data-excluir="${c.id}">Excluir</button></div>
  </div>`;
}

const formularioNova = () => `<form id="nova" class="card"><h2>Nova empresa</h2>
  ${campo({id: 'cn', rotulo: 'Nome'})}${campo({id: 'ct', rotulo: 'Telefone (opcional)', modo: 'tel'})}
  <button class="btn ambar" type="submit">Adicionar</button></form>`;

function ligarAcoes(lista, todosServicos) {
  const empresaDoBotao = botao => lista.find(c => c.id === +(botao.dataset.editar || botao.dataset.excluir));

  $$('[data-editar]').forEach(b => b.onclick = async () => {
    const c = empresaDoBotao(b);
    const nome = prompt('Nome da empresa:', c.nome);
    if (nome === null) return;
    if (!nome.trim()) return avisar('O nome não pode ficar vazio.');
    const telefone = prompt('Telefone (pode deixar vazio):', c.telefone || '');
    if (telefone === null) return;
    await db.contratantes.update(c.id, {nome: nome.trim(), telefone: telefone.trim()});
    contratantes();
  });

  $$('[data-excluir]').forEach(b => b.onclick = async () => {
    const c = empresaDoBotao(b);
    if (todosServicos.some(s => s.contratanteId === c.id)) return avisar('Essa empresa tem serviços. Não dá para excluir.');
    if (!confirm('Excluir ' + c.nome + '?')) return;
    await db.contratantes.delete(c.id);
    contratantes();
  });
}

function ligarNova() {
  $('#nova').onsubmit = async evento => {
    evento.preventDefault();
    const nome = $('#cn').value.trim();
    if (!nome) return avisar('Escreva o nome da empresa.');
    await db.contratantes.add({nome, telefone: $('#ct').value.trim()});
    contratantes();
  };
}

export async function contratantes() {
  const [lista, todosServicos] = await Promise.all([db.contratantes.orderBy('nome').toArray(), db.servicos.toArray()]);
  const cartoes = lista.map(c => cartaoContratante(c, todosServicos.filter(s => s.contratanteId === c.id))).join('');

  tela.innerHTML = `
    ${titulo('Contratantes')}
    ${formularioNova()}
    ${cartoes || '<p class="vazio">Nenhuma empresa ainda.</p>'}`;
  ligarNova();
  ligarAcoes(lista, todosServicos);
}
