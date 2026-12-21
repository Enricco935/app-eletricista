import {db, veiculosPorId} from './db.js';
import {calcular, valorTotal} from './calc.js';
import {esc, brl, nomeMes, mudarMes, hoje} from './fmt.js';

const tela = document.getElementById('tela');
const CURTOS = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
const pad = n => String(n).padStart(2, '0');
const mil = c => (c / 100000).toFixed(1).replace('.', ',');

// Junta os serviços do ano mês a mês. Tudo calculado na hora, nada gravado.
async function agregarAno(ano) {
  const [servs, veics] = await Promise.all([db.servicos.where('data').startsWith(String(ano)).toArray(), veiculosPorId()]);
  const meses = Array.from({length: 12}, () => ({qtd: 0, cobrado: 0, lucro: 0, ferramenta: 0, carro: 0, outros: 0}));
  for (const s of servs) {
    const x = meses[+s.data.slice(5, 7) - 1], r = calcular(s, veics.get(s.veiculoId)), g = s.gastos || {};
    x.qtd++; x.cobrado += valorTotal(s); x.lucro += r.lucro;
    x.ferramenta += g.ferramenta || 0; x.carro += r.combustivel + (g.carro || 0); x.outros += (g.extra || 0) + (g.ajudante || 0);
  }
  const comDados = meses.flatMap((m, i) => m.qtd ? [i] : []);
  const agora = new Date();
  const primeiro = comDados.length ? comDados[0] : 0;
  let ultimo = ano === agora.getFullYear() ? agora.getMonth() : (comDados.length ? comDados[comDados.length - 1] : 11);
  if (ultimo < primeiro) ultimo = primeiro;
  const n = comDados.length ? ultimo - primeiro + 1 : 0;
  const total = meses.reduce((t, m) => ({
    qtd: t.qtd + m.qtd, cobrado: t.cobrado + m.cobrado, lucro: t.lucro + m.lucro,
    ferramenta: t.ferramenta + m.ferramenta, carro: t.carro + m.carro, outros: t.outros + m.outros
  }), {qtd: 0, cobrado: 0, lucro: 0, ferramenta: 0, carro: 0, outros: 0});
  return {ano, meses, total, n, primeiro, ultimo, media: n ? Math.round(total.lucro / n) : 0, temDados: comDados.length > 0};
}

function seletor(rotulo, anterior, proximo) {
  return `<div class="mes"><a class="btn-seta" href="${anterior}" aria-label="Anterior">‹</a><span>${esc(rotulo)}</span><a class="btn-seta" href="${proximo}" aria-label="Próximo">›</a></div>`;
}
const alternar = (ativo, hrefAno, hrefMes) => `<div class="seg">
  <a href="${hrefAno}" ${ativo === 'ano' ? 'aria-current="page"' : ''}>Ano</a><a href="${hrefMes}" ${ativo === 'mes' ? 'aria-current="page"' : ''}>Mês</a></div>`;
const topo = `<div class="topo voltar"><a class="btn pequeno" href="#/inicio" aria-label="Voltar">‹</a><h1 style="font-size:22px;margin-left:8px">Relatório</h1></div>`;

function gastoBarra(nome, valor, max, cor, dica) {
  const w = max > 0 ? Math.round(valor / max * 100) : 0;
  return `<div><div class="linha"><span style="font-weight:600">${nome}</span><b style="font-size:16px;font-weight:700">${brl(valor)}</b></div>
    <div class="trilho"><div style="width:${w}%;background:${cor}"></div></div>${dica ? `<div class="dica">${dica}</div>` : ''}</div>`;
}

export async function relatorioAno(arg) {
  const ano = +arg || new Date().getFullYear();
  const a = await agregarAno(ano);
  const agora = new Date();
  const mesParaDetalhe = ano === agora.getFullYear() ? agora.getMonth() : a.ultimo;
  const hrefMes = `#/relatorio-mes/${ano}-${pad(mesParaDetalhe + 1)}`;
  const cabecalho = topo + alternar('ano', `#/relatorio/${ano}`, hrefMes) + seletor(String(ano), `#/relatorio/${ano - 1}`, `#/relatorio/${ano + 1}`);
  if (!a.temDados) { tela.innerHTML = cabecalho + '<p class="vazio">Nenhum serviço em ' + ano + '.</p>'; return; }

  const H = 140, max = Math.max(1, ...a.meses.map(m => m.lucro));
  const comDados = a.meses.map((m, i) => ({i, l: m.lucro, ok: m.qtd > 0})).filter(x => x.ok);
  const iMax = comDados.reduce((p, x) => x.l > p.l ? x : p).i, iMin = comDados.reduce((p, x) => x.l < p.l ? x : p).i;
  const barras = a.meses.map((m, i) => {
    const h = m.lucro > 0 ? Math.max(3, Math.round(m.lucro / max * H)) : 0;
    const rot = m.qtd && (i === iMax || i === iMin) ? mil(m.lucro) : '';
    return `<a class="barra" href="#/relatorio-mes/${ano}-${pad(i + 1)}" aria-label="${CURTOS[i]}: lucro ${brl(m.lucro)}"><span class="rot">${rot}</span><span class="b" style="height:${h}px"></span></a>`;
  }).join('');
  const mediaPos = Math.round(Math.max(0, a.media) / max * H);
  const t = a.total, maxG = Math.max(t.ferramenta, t.carro, t.outros);
  tela.innerHTML = cabecalho + `
    <div class="hero" style="flex-direction:column;align-items:stretch;gap:12px">
      <div><small>Lucro de ${ano}</small><strong style="font-size:32px">${brl(t.lucro)}</strong></div>
      <div style="height:1px;background:#2E3D63"></div>
      <div class="grade"><div><small>Média por mês</small><b style="font-size:18px">${brl(a.media)}</b></div><div><small>Cobrado no ano</small><b style="font-size:18px">${brl(t.cobrado)}</b></div></div>
      <small>Média de ${a.n} ${a.n === 1 ? 'mês' : 'meses'}, de ${CURTOS[a.primeiro].toLowerCase()} a ${CURTOS[a.ultimo].toLowerCase()}.</small>
    </div>
    <section class="card"><h2>Lucro mês a mês</h2><div class="dica" style="margin-top:-8px">Em R$ mil. A linha tracejada é a média. Toque numa barra para ver o mês.</div>
      <div class="grafico">${a.media > 0 ? `<div class="media-linha" style="bottom:${mediaPos}px"></div><div class="media-rot" style="bottom:${mediaPos + 4}px">Média ${brl(a.media)}</div>` : ''}${barras}</div>
      <div class="meses">${CURTOS.map(m => `<span>${m}</span>`).join('')}</div></section>
    <section class="card"><h2>Gastos no ano</h2>
      ${gastoBarra('Ferramenta', t.ferramenta, maxG, '#F5B301', brl(Math.round(t.ferramenta / a.n)) + ' por mês')}
      ${gastoBarra('Carro (combustível e outros)', t.carro, maxG, '#14213D', brl(Math.round(t.carro / a.n)) + ' por mês')}
      ${gastoBarra('Ajudante e extras', t.outros, maxG, '#B3AD9C', brl(Math.round(t.outros / a.n)) + ' por mês')}</section>`;
}

export async function relatorioMes(arg) {
  const chave = /^\d{4}-\d{2}$/.test(arg || '') ? arg : hoje().slice(0, 7);
  const ano = +chave.slice(0, 4), a = await agregarAno(ano), m = a.meses[+chave.slice(5) - 1];
  const hrefAno = `#/relatorio/${ano}`;
  const cabecalho = topo + alternar('mes', hrefAno, `#/relatorio-mes/${chave}`) +
    seletor(nomeMes(chave).replace(/^./, c => c.toUpperCase()), `#/relatorio-mes/${mudarMes(chave, -1)}`, `#/relatorio-mes/${mudarMes(chave, 1)}`);
  if (!m.qtd) { tela.innerHTML = cabecalho + '<p class="vazio">Nenhum serviço neste mês.</p>'; return; }
  const gastos = m.ferramenta + m.carro + m.outros, maxG = Math.max(m.ferramenta, m.carro, m.outros);
  const dif = m.lucro - a.media;
  tela.innerHTML = cabecalho + `
    <div class="hero" style="flex-direction:column;align-items:stretch;gap:12px">
      <div><small>Lucro de ${esc(nomeMes(chave).split(' ')[0])}</small><strong style="font-size:32px">${brl(m.lucro)}</strong></div>
      <div style="height:1px;background:#2E3D63"></div>
      <div class="grade"><div><small>Média do ano</small><b style="font-size:18px">${brl(a.media)}</b></div>
        <div><small>${dif >= 0 ? 'Acima da média' : 'Abaixo da média'}</small><b style="font-size:18px">${dif >= 0 ? '+ ' : '− '}${brl(Math.abs(dif)).replace('− ', '')}</b></div></div></div>
    <section class="card"><h2>Gastos do mês</h2>
      ${gastoBarra('Ferramenta', m.ferramenta, maxG, '#F5B301')}
      ${gastoBarra('Carro (combustível e outros)', m.carro, maxG, '#14213D')}
      ${gastoBarra('Ajudante e extras', m.outros, maxG, '#B3AD9C')}</section>
    <section class="card"><h2>Resultado do mês</h2>
      <div class="linha"><span>Valor cobrado</span><b>${brl(m.cobrado)}</b></div>
      <div class="linha"><span>Gastos</span><b>${brl(-gastos)}</b></div>
      <div class="linha" style="border-top:1px solid var(--borda);padding-top:10px"><span style="font-weight:700">Lucro</span><strong style="font-size:22px;color:var(--pago)">${brl(m.lucro)}</strong></div></section>
    <a class="btn" href="#/servicos/${chave}">Ver os serviços do mês ›</a>`;
}
