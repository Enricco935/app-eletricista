// Gastos avulsos (carro, ferramenta e combustível): não pertencem a nenhum serviço e descontam do lucro do mês.
import {db} from '../db.js';
import {totaisDeGastos} from '../resumos.js';
import {brl, mudarMes} from '../fmt.js';
import {icone, ICONE_GASTO} from '../icones.js';
import {botaoRedondo, seletorMes, rotuloMes, fichas, card, lista, linhaGasto} from '../componentes.js';
import {tela, $$, estado, TIPOS_GASTO} from '../ui.js';

// Ordem de exibição nesta tela (no formulário a ordem é a de TIPOS_GASTO).
const ORDEM = ['carro', 'combustivel', 'ferramenta'];

const ficha = (tipo, total) => `<div class="total-ficha">
  <span class="icone-gasto ${tipo}">${icone(ICONE_GASTO[tipo], 20, 2.2)}</span>
  <div><small>${TIPOS_GASTO[tipo]}</small><b>${brl(total)}</b></div></div>`;

export async function gastos(mesDaRota) {
  if (/^\d{4}-\d{2}$/.test(mesDaRota || '')) estado.mes = mesDaRota;

  const doMes = (await db.gastos.where('data').startsWith(estado.mes).toArray()).sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
  const totais = totaisDeGastos(doMes);
  const filtro = estado.tipoGasto in TIPOS_GASTO ? estado.tipoGasto : 'todos';
  const visiveis = filtro === 'todos' ? doMes : doMes.filter(g => g.tipo === filtro);

  tela.innerHTML = `
    <div class="barra-mes">${seletorMes(rotuloMes(estado.mes))}${botaoRedondo('#/novo-gasto', 'Novo gasto')}</div>
    <div class="totais">${ORDEM.map(tipo => ficha(tipo, totais[tipo])).join('')}</div>
    ${fichas([['todos', 'Todos', doMes.length], ...ORDEM.map(tipo => [tipo, TIPOS_GASTO[tipo], doMes.filter(g => g.tipo === tipo).length])], filtro, 'tipo')}
    ${visiveis.length
      ? card('', lista(visiveis.map(g => linhaGasto(g, TIPOS_GASTO))), 'sem-espaco')
      : '<p class="vazio">Nenhum gasto neste mês.</p>'}`;

  $$('[data-mes]').forEach(b => b.onclick = () => { estado.mes = mudarMes(estado.mes, +b.dataset.mes); gastos(); });
  $$('[data-tipo]').forEach(b => b.onclick = () => { estado.tipoGasto = b.dataset.tipo; gastos(); });
}
