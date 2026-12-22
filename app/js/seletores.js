// As folhas de escolha usadas no formulário de serviço e na lista de serviços:
// contratante, tipo de serviço e item instalado. Cada uma devolve a escolha por uma função de retorno.
import {db} from './db.js';
import {esc, brl} from './fmt.js';
import {valorTotal} from './calc.js';
import {abrirFolha, opcao} from './folha.js';
import {icone} from './icones.js';
import {botao, campo, campoEscolha} from './componentes.js';
import {TIPOS_SERVICO, GRUPOS_DE_ITENS, avisar} from './ui.js';

const DIRETO = {id: '', nome: 'Cliente direto (sem empresa)'};

// Quanto cada empresa ainda deve, para mostrar embaixo do nome.
async function dividas() {
  const pendentes = await db.servicos.where('pago').equals(0).toArray();
  const deve = new Map();
  for (const s of pendentes) deve.set(s.contratanteId, (deve.get(s.contratanteId) || 0) + valorTotal(s));
  return deve;
}

const subtituloDivida = valor => valor ? 'Deve ' + brl(valor) : 'Em dia';

// Cadastro rápido de empresa. Devolve o id novo (ou undefined se cancelou).
export function folhaNovaEmpresa(aoCriar) {
  abrirFolha({
    titulo: 'Nova empresa',
    corpo: `${campo({id: 'fe-nome', rotulo: 'Nome'})}${campo({id: 'fe-tel', rotulo: 'Telefone (opcional)', modo: 'tel'})}
      ${botao({texto: 'Adicionar', tipo: 'ambar', id: 'fe-salvar'})}`,
    ligar(raiz, fechar) {
      raiz.querySelector('#fe-salvar').onclick = async () => {
        const nome = raiz.querySelector('#fe-nome').value.trim();
        if (!nome) return avisar('Escreva o nome da empresa.');
        const id = await db.contratantes.add({nome, telefone: raiz.querySelector('#fe-tel').value.trim()});
        fechar();
        aoCriar(id);
      };
    }
  });
}

// opcoes: {incluirTodos, incluirDireto}. aoEscolher recebe o id ('' = direto, null = todos).
export async function folhaContratante({titulo, atual, incluirTodos = false, incluirDireto = false, aoEscolher, aoCriarEmpresa}) {
  const [empresas, deve] = await Promise.all([db.contratantes.orderBy('nome').toArray(), dividas()]);
  const itens = [
    ...(incluirTodos ? [{valor: '__todos', texto: 'Todos', marcada: atual === null}] : []),
    ...(incluirDireto ? [{valor: '', texto: DIRETO.nome, marcada: atual === ''}] : []),
    ...empresas.map(c => ({valor: String(c.id), texto: c.nome, sub: subtituloDivida(deve.get(c.id)), marcada: atual === c.id}))
  ];
  abrirFolha({
    titulo,
    corpo: itens.map(opcao).join('') + (aoCriarEmpresa
      ? `<button type="button" class="btn-tracejado" data-nova>${icone('plus', 18, 2.4)}Nova empresa</button>` : ''),
    ligar(raiz, fechar) {
      raiz.querySelectorAll('.opcao').forEach(b => b.onclick = () => {
        const valor = b.dataset.valor;
        fechar();
        aoEscolher(valor === '__todos' ? null : valor === '' ? '' : +valor);
      });
      const nova = raiz.querySelector('[data-nova]');
      if (nova) nova.onclick = () => { fechar(); folhaNovaEmpresa(aoCriarEmpresa); };
    }
  });
}

export function folhaTipoServico({atual, aoEscolher}) {
  abrirFolha({
    titulo: 'Tipo de serviço',
    corpo: Object.entries(TIPOS_SERVICO).map(([valor, texto]) => opcao({valor, texto, marcada: valor === atual})).join(''),
    ligar(raiz, fechar) {
      raiz.querySelectorAll('.opcao').forEach(b => b.onclick = () => { fechar(); aoEscolher(b.dataset.valor); });
    }
  });
}

// Cadastro rápido de item do catálogo. Devolve o item criado.
export function folhaNovoItem(aoCriar, tipoInicial = 'solar') {
  abrirFolha({
    titulo: 'Novo item',
    corpo: `${campo({id: 'fi-nome', rotulo: 'Nome do item', placeholder: 'Ex.: Placa solar 550W'})}
      ${campoEscolha({id: 'fi-tipo', rotulo: 'Tipo', opcoes: Object.entries(GRUPOS_DE_ITENS), valor: tipoInicial})}
      ${botao({texto: 'Salvar item', tipo: 'ambar', id: 'fi-salvar'})}`,
    ligar(raiz, fechar) {
      raiz.querySelector('#fi-salvar').onclick = async () => {
        const nome = raiz.querySelector('#fi-nome').value.trim();
        if (!nome) return avisar('Escreva o nome do item.');
        const tipo = raiz.querySelector('#fi-tipo').value;
        const existente = await db.itens.where('tipo').equals(tipo).filter(i => i.nome === nome).first();
        const id = existente ? existente.id : await db.itens.add({nome, tipo});
        fechar();
        aoCriar({id, nome, tipo});
      };
    }
  });
}

// Lista os itens do catálogo que são do tipo de serviço escolhido. aoEscolher recebe o nome do item.
export async function folhaAdicionarItem({tipo, aoEscolher}) {
  const doTipo = await db.itens.where('tipo').equals(tipo).toArray();
  const lista = doTipo.length
    ? `<div class="pilulas">${doTipo.map(i => `<button type="button" class="pilula-item" data-nome="${esc(i.nome)}">${esc(i.nome)}</button>`).join('')}</div>`
    : '<div class="dica">Nenhum item deste tipo ainda.</div>';
  abrirFolha({
    titulo: 'Adicionar item',
    corpo: `<div class="subtitulo-grupo">${GRUPOS_DE_ITENS[tipo]}</div>${lista}
      <button type="button" class="btn-tracejado" data-novo>${icone('plus', 18, 2.4)}Criar item novo</button>`,
    ligar(raiz, fechar) {
      raiz.querySelectorAll('[data-nome]').forEach(b => b.onclick = () => { fechar(); aoEscolher(b.dataset.nome); });
      raiz.querySelector('[data-novo]').onclick = () => { fechar(); folhaNovoItem(item => aoEscolher(item.nome), tipo); };
    }
  });
}
