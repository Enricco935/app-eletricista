// Totais para as telas: lucro do mês e do ano, gastos, média e lucro por tipo de serviço.
//
//   lucro do mês = lucro dos serviços do mês − gastos avulsos (carro e ferramenta) do mês
import {db} from './db.js';
import {calcular} from './calc.js';

const TIPOS_DE_SERVICO = ['solar', 'ar', 'outro'];

const mesVazio = () => ({
  qtd: 0, nGastos: 0, cobrado: 0, ganhoKm: 0, lucroServicos: 0, lucro: 0,
  ferramenta: 0, carro: 0, extras: 0,
  porTipo: Object.fromEntries(TIPOS_DE_SERVICO.map(tipo => [tipo, 0]))
});

function somarServico(mes, servico) {
  const {ganhoKm, outros, lucro} = calcular(servico);
  mes.qtd++;
  mes.cobrado += servico.valorCobrado || 0;
  mes.ganhoKm += ganhoKm;
  mes.extras += outros;
  mes.lucroServicos += lucro;
  mes.porTipo[servico.tipo] = (mes.porTipo[servico.tipo] || 0) + lucro;
}

function somarGasto(mes, gasto) {
  mes.nGastos++;
  mes[gasto.tipo === 'carro' ? 'carro' : 'ferramenta'] += gasto.valor || 0;
}

function somarMeses(meses) {
  const total = mesVazio();
  for (const m of meses) {
    for (const chave of ['qtd', 'nGastos', 'cobrado', 'ganhoKm', 'lucroServicos', 'lucro', 'ferramenta', 'carro', 'extras']) total[chave] += m[chave];
    for (const tipo of Object.keys(m.porTipo)) total.porTipo[tipo] = (total.porTipo[tipo] || 0) + m.porTipo[tipo];
  }
  return total;
}

const temMovimento = mes => mes.qtd > 0 || mes.nGastos > 0;

// A média conta só os meses desde o primeiro com movimento no ano até o mês atual
// (ou o último com movimento, em anos passados).
function periodoDaMedia(meses, ano) {
  const comMovimento = meses.flatMap((m, i) => temMovimento(m) ? [i] : []);
  if (!comMovimento.length) return {primeiro: 0, ultimo: 0, quantos: 0};
  const agora = new Date();
  const primeiro = comMovimento[0];
  const ultimo = ano === agora.getFullYear() ? Math.max(primeiro, agora.getMonth()) : comMovimento[comMovimento.length - 1];
  return {primeiro, ultimo, quantos: ultimo - primeiro + 1};
}

export async function resumirAno(ano) {
  const prefixo = String(ano);
  const [servicos, gastos] = await Promise.all([
    db.servicos.where('data').startsWith(prefixo).toArray(), db.gastos.where('data').startsWith(prefixo).toArray()
  ]);
  const meses = Array.from({length: 12}, mesVazio);
  for (const s of servicos) somarServico(meses[+s.data.slice(5, 7) - 1], s);
  for (const g of gastos) somarGasto(meses[+g.data.slice(5, 7) - 1], g);
  for (const m of meses) m.lucro = m.lucroServicos - m.ferramenta - m.carro;

  const total = somarMeses(meses);
  const periodo = periodoDaMedia(meses, ano);
  return {
    ano, meses, total, ...periodo,
    media: periodo.quantos ? Math.round(total.lucro / periodo.quantos) : 0,
    temDados: temMovimento(total)
  };
}

// Total de cada tipo de gasto avulso num mês ("2026-12").
export function totaisDeGastos(gastos) {
  const totais = {carro: 0, ferramenta: 0};
  for (const g of gastos) totais[g.tipo] += g.valor || 0;
  return totais;
}
