// Traz para o formato atual os dados guardados pelas versões antigas do app.
//
// Antes: carro, ferramenta e combustível eram gastos de dentro de cada serviço.
// Agora: carro, ferramenta e combustível são gastos avulsos (tabela "gastos"). Para o lucro de cada mês
// continuar o mesmo, o que estava dentro dos serviços antigos vira um gasto avulso na data do serviço.

export const ITENS_PADRAO = [
  {nome: 'Placa solar', tipo: 'solar'},
  {nome: 'Inversor', tipo: 'solar'},
  {nome: 'Split 12.000 BTU', tipo: 'ar'},
  {nome: 'Limpeza', tipo: 'outro'}
];

// O app antigo guardava só os nomes dos itens. O tipo é deduzido pelo nome (dá para corrigir em Ajustes).
function tipoDoItem(nome) {
  const n = nome.toLowerCase();
  if (/placa|painel|inversor|solar|fotovolt/.test(n)) return 'solar';
  if (/split|btu|ar[- ]cond|condensador|evaporador/.test(n)) return 'ar';
  return 'outro';
}

export const itensDeNomes = nomes => nomes.map(nome => ({nome, tipo: tipoDoItem(nome)}));

export function converterServicos(servicos, veiculos) {
  const consumoPorVeiculo = new Map(veiculos.map(v => [v.id, v.consumo > 0 ? v.consumo : 0]));
  const gastos = [];
  const convertidos = servicos.map(servico => {
    const {precoGasolina, veiculoId, gastos: antigos = {}, ...resto} = servico;
    const consumo = consumoPorVeiculo.get(veiculoId) || 0;
    const combustivel = consumo ? Math.round(((servico.km || 0) / consumo) * (precoGasolina || 0)) : 0;
    const descricao = `${servico.nomeServico} (migrado)`;
    const ferramenta = antigos.ferramenta || 0;
    const carro = antigos.carro || 0;
    if (ferramenta > 0) gastos.push({data: servico.data, tipo: 'ferramenta', valor: ferramenta, descricao});
    if (carro > 0) gastos.push({data: servico.data, tipo: 'carro', valor: carro, descricao});
    if (combustivel > 0) gastos.push({data: servico.data, tipo: 'combustivel', valor: combustivel, descricao});
    return {...resto, gastos: {extra: antigos.extra || 0, ajudante: antigos.ajudante || 0}};
  });
  return {servicos: convertidos, gastos};
}

// Configurações que não existem mais (preço da gasolina e carro em uso).
export const CONFIGS_REMOVIDAS = ['precoGasolina', 'veiculoAtivo'];
