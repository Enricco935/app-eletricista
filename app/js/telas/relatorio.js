// Relatórios: lucro do ano mês a mês e o detalhe de um mês. Os números vêm de resumos.js.
import {resumirAno} from '../resumos.js';
import {brl, mudarMes, hoje} from '../fmt.js';
import {icone} from '../icones.js';
import {card, hero, duasCaixas, linha, barra, percentual, seletorMes, rotuloMes} from '../componentes.js';
import {tela, TIPOS_SERVICO} from '../ui.js';

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const ALTURA_GRAFICO = 130;
const COR = {ferramenta: '#F5B301', carro: '#14213D', extras: '#AEB6C9', solar: '#F5B301', ar: '#14213D', outro: '#AEB6C9'};
const dois = n => String(n).padStart(2, '0');
const emMil = centavos => (centavos / 100000).toFixed(1).replace('.', ',');
const temMovimento = m => m.qtd > 0 || m.nGastos > 0;

/* ---------- Peças ---------- */

const alternarAnoMes = (ativo, hrefAno, hrefMes) => `<div class="seg">
  <a href="${hrefAno}" ${ativo === 'ano' ? 'aria-current="page"' : ''}>Ano</a>
  <a href="${hrefMes}" ${ativo === 'mes' ? 'aria-current="page"' : ''}>Mês</a></div>`;

const cabecalho = (ativo, hrefAno, hrefMes, rotulo, anterior, proximo) =>
  alternarAnoMes(ativo, hrefAno, hrefMes) + seletorMes(rotulo, anterior, proximo);

function cartaoPorTipo(m, textoDica) {
  const tipos = Object.keys(TIPOS_SERVICO);
  const base = tipos.reduce((soma, tipo) => soma + Math.max(0, m.porTipo[tipo] || 0), 0);
  return card('Lucro por tipo de serviço', tipos.map(tipo => {
    const valor = m.porTipo[tipo] || 0, pct = percentual(valor, base);
    return barra(TIPOS_SERVICO[tipo], valor, pct, COR[tipo], `${pct}% ${textoDica}`);
  }).join(''), 'grande');
}

function cartaoGastos(nome, m, dicaPor = () => '') {
  const maximo = Math.max(m.ferramenta, m.carro, m.extras);
  const itens = [['Ferramenta', m.ferramenta, 'ferramenta'], ['Carro', m.carro, 'carro'], ['Ajudante e extras', m.extras, 'extras']];
  return card(nome, itens.map(([rotulo, valor, cor]) => barra(rotulo, valor, percentual(valor, maximo), COR[cor], dicaPor(valor))).join(''), 'grande');
}

// Em anos passados o mês em destaque é o último com movimento; no ano atual, o mês atual.
function mesEmDestaque(a) {
  return a.ano === new Date().getFullYear() ? new Date().getMonth() : a.ultimo;
}

function graficoDeBarras(a) {
  const maior = Math.max(1, ...a.meses.map(m => m.lucro));
  const comMovimento = a.meses.map((m, i) => ({i, lucro: m.lucro})).filter(x => temMovimento(a.meses[x.i]));
  const melhor = comMovimento.reduce((p, x) => x.lucro > p.lucro ? x : p).i;
  const pior = comMovimento.reduce((p, x) => x.lucro < p.lucro ? x : p).i;
  const destaque = mesEmDestaque(a);

  const barras = a.meses.map((m, i) => {
    const altura = m.lucro > 0 ? Math.max(3, Math.round(m.lucro / maior * ALTURA_GRAFICO)) : 0;
    const rotulo = temMovimento(m) && (i === melhor || i === pior) ? emMil(m.lucro) : '';
    return `<a class="barra ${i === destaque ? 'atual' : ''}" href="#/relatorio-mes/${a.ano}-${dois(i + 1)}" aria-label="${MESES[i]}: lucro ${brl(m.lucro)}">
      <span class="rot">${rotulo}</span><span class="b" style="height:${altura}px"></span></a>`;
  }).join('');

  const alturaMedia = Math.min(ALTURA_GRAFICO, Math.round(Math.max(0, a.media) / maior * ALTURA_GRAFICO));
  const linhaMedia = a.media > 0
    ? `<div class="media-linha" style="bottom:${alturaMedia}px"></div><div class="media-rot" style="bottom:${alturaMedia + 4}px">Média ${brl(a.media)}</div>` : '';

  return card('Lucro mês a mês', `
    <div class="dica" style="margin-top:-8px">Em R$ mil. A linha tracejada é a média mensal. Toque numa barra para ver o mês.</div>
    <div class="grafico" style="height:${ALTURA_GRAFICO + 22}px">${linhaMedia}${barras}</div>
    <div class="nomes-meses">${MESES.map(m => `<span>${m}</span>`).join('')}</div>
    <a class="btn m52" href="#/relatorio-mes/${a.ano}-${dois(destaque + 1)}" style="font-size:14px;height:46px">Ver um mês em detalhe${icone('right', 16, 2.4)}</a>`, 'grande');
}

/* ---------- Telas ---------- */

export async function relatorioAno(parametro) {
  const ano = +parametro || new Date().getFullYear();
  const a = await resumirAno(ano);
  const topo = cabecalho('ano', `#/relatorio/${ano}`, `#/relatorio-mes/${ano}-${dois(mesEmDestaque(a) + 1)}`,
    String(ano), `#/relatorio/${ano - 1}`, `#/relatorio/${ano + 1}`);
  if (!a.temDados) { tela.innerHTML = topo + `<p class="vazio">Nada registrado em ${ano}.</p>`; return; }

  const porMes = valor => brl(Math.round(valor / a.quantos)) + ' por mês';
  tela.innerHTML = topo +
    hero(`<div class="rotulo">Lucro do ano</div><div class="numero">${brl(a.total.lucro)}</div>
      ${duasCaixas(['Média por mês', brl(a.media)], ['Cobrado no ano', brl(a.total.cobrado)])}`) +
    graficoDeBarras(a) +
    cartaoPorTipo(a.total, 'do lucro dos serviços') +
    cartaoGastos('Gastos no ano', a.total, porMes);
}

export async function relatorioMes(parametro) {
  const chave = /^\d{4}-\d{2}$/.test(parametro || '') ? parametro : hoje().slice(0, 7);
  const ano = +chave.slice(0, 4);
  const a = await resumirAno(ano);
  const m = a.meses[+chave.slice(5) - 1];
  const topo = cabecalho('mes', `#/relatorio/${ano}`, `#/relatorio-mes/${chave}`,
    rotuloMes(chave), `#/relatorio-mes/${mudarMes(chave, -1)}`, `#/relatorio-mes/${mudarMes(chave, 1)}`);
  if (!temMovimento(m)) { tela.innerHTML = topo + '<p class="vazio">Nada registrado neste mês.</p>'; return; }

  const diferenca = m.lucro - a.media;
  const gastos = m.ferramenta + m.carro + m.extras;
  tela.innerHTML = topo +
    hero(`<div class="rotulo">Lucro de ${rotuloMes(chave).split(' ')[0].toLowerCase()}</div><div class="numero">${brl(m.lucro)}</div>
      ${duasCaixas(['Média do ano', brl(a.media)], [diferenca >= 0 ? 'Acima da média' : 'Abaixo da média', (diferenca >= 0 ? '+ ' : '− ') + brl(Math.abs(diferenca))], true)}`) +
    cartaoPorTipo(m, 'do lucro dos serviços') +
    cartaoGastos('Gastos do mês', m) +
    card('Resultado do mês', `
      ${linha('Valor cobrado', brl(m.cobrado))}${linha('Ganho por km', brl(m.ganhoKm))}${linha('Gastos', brl(-gastos))}
      <div class="linha separada"><span class="mudo">Lucro</span><span class="lucro">${brl(m.lucro)}</span></div>`, 'grande') +
    `<a class="btn branco m52" href="#/servicos/${chave}" style="font-size:15px">Ver os serviços do mês${icone('right', 18, 2.4)}</a>`;
}
