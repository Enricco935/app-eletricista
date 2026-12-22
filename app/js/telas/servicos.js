// Lista de serviços do mês, com filtro por pagamento e por contratante.
import {db, nomesContratantes} from '../db.js';
import {calcular} from '../calc.js';
import {mudarMes} from '../fmt.js';
import {icone} from '../icones.js';
import {botaoRedondo, seletorMes, rotuloMes, fichas, card, lista, linhaServico} from '../componentes.js';
import {folhaContratante} from '../seletores.js';
import {tela, $, $$, estado} from '../ui.js';

const FILTROS = [
  ['todos', 'Todos', () => true],
  ['pendentes', 'Pendentes', s => !s.pago],
  ['pagos', 'Pagos', s => s.pago]
];

const botaoFiltroContratante = nome => `<button type="button" class="filtro-contratante" id="filtro-contratante">
  <span>${icone('filter', 20, 2.2)}Contratante: <strong>${nome}</strong></span>${icone('down', 20, 2.2)}</button>`;

export async function servicos(mesDaRota) {
  if (/^\d{4}-\d{2}$/.test(mesDaRota || '')) estado.mes = mesDaRota;

  const [doMes, contratantes] = await Promise.all([
    db.servicos.where('data').startsWith(estado.mes).reverse().sortBy('data'), nomesContratantes()
  ]);
  if (estado.contratanteId !== null && !contratantes.has(estado.contratanteId)) estado.contratanteId = null;
  const daEmpresa = estado.contratanteId === null ? doMes : doMes.filter(s => s.contratanteId === estado.contratanteId);
  const filtroAtual = FILTROS.find(([chave]) => chave === estado.filtro) || FILTROS[0];
  const visiveis = daEmpresa.filter(filtroAtual[2]);

  tela.innerHTML = `
    <div class="barra-mes">${seletorMes(rotuloMes(estado.mes))}${botaoRedondo('#/novo', 'Novo serviço')}</div>
    ${fichas(FILTROS.map(([chave, nome, passa]) => [chave, nome, daEmpresa.filter(passa).length]), filtroAtual[0], 'filtro')}
    ${botaoFiltroContratante(estado.contratanteId === null ? 'Todos' : contratantes.get(estado.contratanteId))}
    ${visiveis.length
      ? card('', lista(visiveis.map(s => linhaServico(s, contratantes, calcular(s).lucro))), 'sem-espaco')
      : '<p class="vazio">Nenhum serviço neste mês.</p>'}`;

  $$('[data-mes]').forEach(b => b.onclick = () => { estado.mes = mudarMes(estado.mes, +b.dataset.mes); servicos(); });
  $$('[data-filtro]').forEach(b => b.onclick = () => { estado.filtro = b.dataset.filtro; servicos(); });
  $('#filtro-contratante').onclick = () => folhaContratante({
    titulo: 'Filtrar por contratante', atual: estado.contratanteId, incluirTodos: true,
    aoEscolher: id => { estado.contratanteId = id; servicos(); }
  });
}
