// Relatórios: lucro do ano mês a mês e o detalhe de um mês. Tudo calculado na hora a partir dos serviços.
import {db, veiculosPorId} from '../db.js';
import {calcular, valorTotal} from '../calc.js';
import {esc, brl, nomeMes, mudarMes, hoje} from '../fmt.js';
import {tela, tituloComVoltar, card, linha} from '../ui.js';

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const ALTURA_GRAFICO = 140;
const COR = {ferramenta: '#F5B301', carro: '#14213D', outros: '#B3AD9C'};
const dois = n => String(n).padStart(2, '0');
const emMil = centavos => (centavos / 100000).toFixed(1).replace('.', ',');
const somar = (a, b) => Object.fromEntries(Object.keys(a).map(chave => [chave, a[chave] + b[chave]]));

/* ---------- Contas ---------- */

const mesVazio = () => ({qtd: 0, cobrado: 0, lucro: 0, ferramenta: 0, carro: 0, outros: 0});

function somarServico(mes, servico, veiculo) {
  const {combustivel, lucro} = calcular(servico, veiculo);
  const gastos = servico.gastos || {};
  mes.qtd++;
  mes.cobrado += valorTotal(servico);
  mes.lucro += lucro;
  mes.ferramenta += gastos.ferramenta || 0;
  mes.carro += combustivel + (gastos.carro || 0);
  mes.outros += (gastos.extra || 0) + (gastos.ajudante || 0);
}

// A média conta só os meses desde o primeiro serviço do ano até o mês atual (ou o último com serviço, em anos passados).
function periodoDaMedia(meses, ano) {
  const comServico = meses.flatMap((m, i) => m.qtd ? [i] : []);
  if (!comServico.length) return {primeiro: 0, ultimo: 0, quantos: 0};
  const hojeAno = new Date();
  const primeiro = comServico[0];
  const ultimo = ano === hojeAno.getFullYear() ? Math.max(primeiro, hojeAno.getMonth()) : comServico[comServico.length - 1];
  return {primeiro, ultimo, quantos: ultimo - primeiro + 1};
}

async function resumirAno(ano) {
  const [servicos, veiculos] = await Promise.all([db.servicos.where('data').startsWith(String(ano)).toArray(), veiculosPorId()]);
  const meses = Array.from({length: 12}, mesVazio);
  for (const s of servicos) somarServico(meses[+s.data.slice(5, 7) - 1], s, veiculos.get(s.veiculoId));

  const total = meses.reduce(somar, mesVazio());
  const periodo = periodoDaMedia(meses, ano);
  return {ano, meses, total, ...periodo, media: periodo.quantos ? Math.round(total.lucro / periodo.quantos) : 0, temDados: total.qtd > 0};
}

/* ---------- Peças de tela ---------- */

const seletor = (rotulo, anterior, proximo) =>
  `<div class="mes"><a class="btn-seta" href="${anterior}" aria-label="Anterior">‹</a><span>${esc(rotulo)}</span><a class="btn-seta" href="${proximo}" aria-label="Próximo">›</a></div>`;

const alternarAnoMes = (ativo, hrefAno, hrefMes) => `<div class="seg">
  <a href="${hrefAno}" ${ativo === 'ano' ? 'aria-current="page"' : ''}>Ano</a>
  <a href="${hrefMes}" ${ativo === 'mes' ? 'aria-current="page"' : ''}>Mês</a></div>`;

const cabecalho = (ativo, hrefAno, hrefMes, rotuloSeletor, anterior, proximo) =>
  tituloComVoltar('Relatório', '#/inicio') + alternarAnoMes(ativo, hrefAno, hrefMes) + seletor(rotuloSeletor, anterior, proximo);

// O cartão azul do topo: um número grande e dois números menores embaixo.
function resumoAzul({rotulo, valor, esquerda, direita, nota = ''}) {
  const par = ([nome, numero]) => `<div><small>${nome}</small><b class="numero-medio">${numero}</b></div>`;
  return `<div class="hero hero-coluna">
    <div><small>${rotulo}</small><strong class="numero-grande">${valor}</strong></div>
    <div class="divisor"></div>
    <div class="grade">${par(esquerda)}${par(direita)}</div>
    ${nota ? `<small>${nota}</small>` : ''}</div>`;
}

function barraDeGasto(nome, valor, maximo, cor, dica = '') {
  const largura = maximo > 0 ? Math.round(valor / maximo * 100) : 0;
  return `<div><div class="linha"><span class="forte">${nome}</span><b class="valor-medio">${brl(valor)}</b></div>
    <div class="trilho"><div style="width:${largura}%;background:${cor}"></div></div>${dica ? `<div class="dica">${dica}</div>` : ''}</div>`;
}

const cartaoGastos = (nome, m, dicaPor = () => '') => {
  const maximo = Math.max(m.ferramenta, m.carro, m.outros);
  return card(nome, [
    barraDeGasto('Ferramenta', m.ferramenta, maximo, COR.ferramenta, dicaPor(m.ferramenta)),
    barraDeGasto('Carro (combustível e outros)', m.carro, maximo, COR.carro, dicaPor(m.carro)),
    barraDeGasto('Ajudante e extras', m.outros, maximo, COR.outros, dicaPor(m.outros))
  ].join(''));
};

function graficoDeBarras(a) {
  const maior = Math.max(1, ...a.meses.map(m => m.lucro));
  const comServico = a.meses.map((m, i) => ({i, lucro: m.lucro})).filter(x => a.meses[x.i].qtd);
  const melhor = comServico.reduce((p, x) => x.lucro > p.lucro ? x : p).i;
  const pior = comServico.reduce((p, x) => x.lucro < p.lucro ? x : p).i;

  const barras = a.meses.map((m, i) => {
    const altura = m.lucro > 0 ? Math.max(3, Math.round(m.lucro / maior * ALTURA_GRAFICO)) : 0;
    const rotulo = m.qtd && (i === melhor || i === pior) ? emMil(m.lucro) : '';
    return `<a class="barra" href="#/relatorio-mes/${a.ano}-${dois(i + 1)}" aria-label="${MESES[i]}: lucro ${brl(m.lucro)}">
      <span class="rot">${rotulo}</span><span class="b" style="height:${altura}px"></span></a>`;
  }).join('');

  const alturaMedia = Math.round(Math.max(0, a.media) / maior * ALTURA_GRAFICO);
  const linhaMedia = a.media > 0
    ? `<div class="media-linha" style="bottom:${alturaMedia}px"></div><div class="media-rot" style="bottom:${alturaMedia + 4}px">Média ${brl(a.media)}</div>` : '';

  return card('Lucro mês a mês', `
    <div class="dica dica-colada">Em R$ mil. A linha tracejada é a média. Toque numa barra para ver o mês.</div>
    <div class="grafico">${linhaMedia}${barras}</div>
    <div class="meses">${MESES.map(m => `<span>${m}</span>`).join('')}</div>`);
}

/* ---------- Telas ---------- */

export async function relatorioAno(parametro) {
  const ano = +parametro || new Date().getFullYear();
  const a = await resumirAno(ano);
  const mesDoDetalhe = ano === new Date().getFullYear() ? new Date().getMonth() : a.ultimo;
  const topo = cabecalho('ano', `#/relatorio/${ano}`, `#/relatorio-mes/${ano}-${dois(mesDoDetalhe + 1)}`,
    String(ano), `#/relatorio/${ano - 1}`, `#/relatorio/${ano + 1}`);
  if (!a.temDados) { tela.innerHTML = topo + `<p class="vazio">Nenhum serviço em ${ano}.</p>`; return; }

  const porMes = valor => brl(Math.round(valor / a.quantos)) + ' por mês';
  tela.innerHTML = topo +
    resumoAzul({
      rotulo: `Lucro de ${ano}`, valor: brl(a.total.lucro),
      esquerda: ['Média por mês', brl(a.media)], direita: ['Cobrado no ano', brl(a.total.cobrado)],
      nota: `Média de ${a.quantos} ${a.quantos === 1 ? 'mês' : 'meses'}, de ${MESES[a.primeiro].toLowerCase()} a ${MESES[a.ultimo].toLowerCase()}.`
    }) +
    graficoDeBarras(a) +
    cartaoGastos('Gastos no ano', a.total, porMes);
}

export async function relatorioMes(parametro) {
  const chave = /^\d{4}-\d{2}$/.test(parametro || '') ? parametro : hoje().slice(0, 7);
  const ano = +chave.slice(0, 4);
  const a = await resumirAno(ano);
  const m = a.meses[+chave.slice(5) - 1];
  const nome = nomeMes(chave);
  const topo = cabecalho('mes', `#/relatorio/${ano}`, `#/relatorio-mes/${chave}`,
    nome.replace(/^./, letra => letra.toUpperCase()), `#/relatorio-mes/${mudarMes(chave, -1)}`, `#/relatorio-mes/${mudarMes(chave, 1)}`);
  if (!m.qtd) { tela.innerHTML = topo + '<p class="vazio">Nenhum serviço neste mês.</p>'; return; }

  const diferenca = m.lucro - a.media;
  const gastos = m.ferramenta + m.carro + m.outros;
  tela.innerHTML = topo +
    resumoAzul({
      rotulo: `Lucro de ${esc(nome.split(' ')[0])}`, valor: brl(m.lucro),
      esquerda: ['Média do ano', brl(a.media)],
      direita: [diferenca >= 0 ? 'Acima da média' : 'Abaixo da média', (diferenca >= 0 ? '+ ' : '− ') + brl(Math.abs(diferenca))]
    }) +
    cartaoGastos('Gastos do mês', m) +
    card('Resultado do mês', `
      ${linha('Valor cobrado', brl(m.cobrado))}
      ${linha('Gastos', brl(-gastos))}
      <div class="linha soma"><span class="forte">Lucro</span><strong class="lucro">${brl(m.lucro)}</strong></div>`) +
    `<a class="btn" href="#/servicos/${chave}">Ver os serviços do mês ›</a>`;
}
