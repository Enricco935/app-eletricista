// Contas de um serviço. Nada disso é gravado: é calculado sempre que precisa.
//
//   ganho por km = valor recebido por km × km rodado   (o km NÃO entra em gasolina)
//   bruto        = valor cobrado + ganho por km
//   lucro        = bruto − gasto extra − ajudante
//
// Carro, ferramenta e combustível não pertencem ao serviço: são gastos avulsos (ver resumos.js).

// Os gastos que ficam dentro do serviço: [chave no banco, nome na tela].
export const GASTOS_DO_SERVICO = [['extra', 'Gasto extra'], ['ajudante', 'Ajudante']];

export function calcular(servico) {
  const ganhoKm = Math.round((servico.valorPorKm || 0) * (servico.km || 0));
  const gastos = servico.gastos || {};
  const outros = GASTOS_DO_SERVICO.reduce((total, [chave]) => total + (gastos[chave] || 0), 0);
  const bruto = (servico.valorCobrado || 0) + ganhoKm;
  return {ganhoKm, extra: gastos.extra || 0, ajudante: gastos.ajudante || 0, outros, bruto, lucro: bruto - outros};
}

// Quanto o contratante deve pagar por este serviço.
export const valorTotal = servico => calcular(servico).bruto;
