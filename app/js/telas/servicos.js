import {db, veiculosPorId} from '../db.js';
import {esc, nomeMes, mudarMes} from '../fmt.js';
import {tela, $$, estado, titulo, nomesContratantes, linhaServico} from '../ui.js';

const FILTROS = [
  ['todos', 'Todos', () => true],
  ['pendentes', 'Pendentes', s => !s.pago],
  ['pagos', 'Pagos', s => s.pago]
];

export async function servicos(mesDaRota) {
  if (/^\d{4}-\d{2}$/.test(mesDaRota || '')) estado.mes = mesDaRota;

  const [doMes, veiculos, contratantes] = await Promise.all([
    db.servicos.where('data').startsWith(estado.mes).reverse().sortBy('data'),
    veiculosPorId(), nomesContratantes()
  ]);
  const filtroAtual = FILTROS.find(([chave]) => chave === estado.filtro) || FILTROS[0];
  const visiveis = doMes.filter(filtroAtual[2]);

  const chips = FILTROS.map(([chave, nome, passa]) =>
    `<button class="chip" data-filtro="${chave}" aria-pressed="${chave === filtroAtual[0]}">${nome} · ${doMes.filter(passa).length}</button>`
  ).join('');

  tela.innerHTML = `
    ${titulo('Serviços', '<a class="btn ambar pequeno" href="#/novo">+ Novo</a>')}
    <div class="mes">
      <button data-mes="-1" aria-label="Mês anterior">‹</button>
      <span>${esc(nomeMes(estado.mes))}</span>
      <button data-mes="1" aria-label="Próximo mês">›</button>
    </div>
    <div class="chips">${chips}</div>
    ${visiveis.length
      ? visiveis.map(s => linhaServico(s, contratantes, veiculos)).join('')
      : '<p class="vazio">Nenhum serviço neste mês.</p>'}`;

  $$('[data-mes]').forEach(b => b.onclick = () => { estado.mes = mudarMes(estado.mes, +b.dataset.mes); servicos(); });
  $$('[data-filtro]').forEach(b => b.onclick = () => { estado.filtro = b.dataset.filtro; servicos(); });
}
