// Os quatro gastos de um serviço: [chave no banco, nome na tela].
export const GASTOS = [['ferramenta', 'Ferramenta'], ['extra', 'Extra'], ['carro', 'Gasto com carro'], ['ajudante', 'Ajudante']];

// Tudo que é conta fica aqui. Nada disso é gravado: é calculado sempre que precisa.
export function calcular(servico, veiculo) {
  const km = servico.km || 0;
  const consumo = veiculo && veiculo.consumo > 0 ? veiculo.consumo : 0;
  const combustivel = consumo ? Math.round((km / consumo) * (servico.precoGasolina || 0)) : 0;
  const ganhoKm = Math.round((servico.valorPorKm || 0) * km);
  const g = servico.gastos || {};
  const outros = GASTOS.reduce((total, [chave]) => total + (g[chave] || 0), 0);
  const lucro = (servico.valorCobrado || 0) + ganhoKm - combustivel - outros;
  return {combustivel, ganhoKm, outros, lucro};
}

// Quanto o contratante deve pagar por este serviço (valor cobrado + o que recebe por km).
export const valorTotal = s => (s.valorCobrado || 0) + Math.round((s.valorPorKm || 0) * (s.km || 0));

export function resumoDoMes(servicos, veiculos) {
  let lucro = 0, aReceber = 0;
  for (const s of servicos) {
    lucro += calcular(s, veiculos.get(s.veiculoId)).lucro;
    if (!s.pago) aReceber += valorTotal(s);
  }
  return {lucro, aReceber};
}
