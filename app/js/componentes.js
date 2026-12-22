// Pedaços de HTML que várias telas usam. Cada função devolve um texto HTML.
import {esc, brl, diaMes, nomeMes} from './fmt.js';
import {icone, ICONE_GASTO} from './icones.js';

/* ---------- Estrutura ---------- */

export const card = (nome, corpo, classe = '') =>
  `<section class="card ${classe}">${nome ? `<h2>${nome}</h2>` : ''}${corpo}</section>`;

export const topoComVoltar = (titulo, destino, acao = '') =>
  `<div class="topo"><a class="btn-voltar" href="${destino}" aria-label="Voltar">${icone('left', 20, 2.2)}</a><h1>${titulo}</h1>${acao}</div>`;

export const secao = (titulo, link = null) =>
  `<div class="secao"><h2>${titulo}</h2>${link ? `<a href="${link[1]}">${link[0]}</a>` : ''}</div>`;

export const linha = (rotulo, valor, mudo = true) =>
  `<div class="linha"><span${mudo ? ' class="mudo"' : ''}>${rotulo}</span><b>${valor}</b></div>`;

// Cartão azul. Com href vira um link.
export const hero = (corpo, href = '') => href
  ? `<a class="hero" href="${href}">${corpo}</a>` : `<div class="hero">${corpo}</div>`;

export const duasCaixas = (esquerda, direita, destaqueDireita = false) =>
  `<div class="duas-caixas"><div><small>${esquerda[0]}</small><b>${esquerda[1]}</b></div>
   <div><small>${direita[0]}</small><b${destaqueDireita ? ' class="destaque"' : ''}>${direita[1]}</b></div></div>`;

/* ---------- Botões e etiquetas ---------- */

// tipo: ambar | branco | suave | perigo.  tamanho: '' | 'm58' | 'm54' | 'm52'.  enviar: botão que envia o formulário.
export function botao({texto, tipo = 'suave', href = '', id = '', icon = '', tamanho = '', enviar = false}) {
  const classe = `btn ${tipo} ${tamanho}`.trim();
  const conteudo = (icon ? icone(icon, 20, 2.2) : '') + texto;
  return href ? `<a class="${classe}" href="${href}">${conteudo}</a>`
    : `<button type="${enviar ? 'submit' : 'button'}" class="${classe}"${id ? ` id="${id}"` : ''}>${conteudo}</button>`;
}

export const selo = (texto, tipo) => `<span class="selo ${tipo}">${esc(texto)}</span>`;
export const seloPagamento = pago => selo(pago ? 'Pago' : 'Pendente', pago ? 'pago' : 'pend');
export const avatar = (texto, tipo = '', grande = false) =>
  `<div class="avatar ${tipo} ${grande ? 'grande' : ''}">${esc((texto || '?').trim()[0].toUpperCase())}</div>`;

/* ---------- Campos ---------- */

export function campo({id, rotulo, valor = '', placeholder = '', modo = '', tipo = 'text', dica = '', acao = ''}) {
  return `<div class="campo">
    ${acao ? `<div class="com-acao"><label for="${id}" class="rotulo">${rotulo}</label>${acao}</div>` : `<label for="${id}">${rotulo}</label>`}
    <input id="${id}" type="${tipo}" value="${esc(valor)}" ${placeholder ? `placeholder="${esc(placeholder)}"` : ''} ${modo ? `inputmode="${modo}"` : ''} autocomplete="off">
    ${dica ? `<div class="dica" style="margin:6px 0 0 4px">${dica}</div>` : ''}</div>`;
}

export const campoDinheiro = (id, rotulo, valor = '', dica = '') =>
  campo({id, rotulo, valor, placeholder: '0,00', modo: 'decimal', dica});

// Campo que mostra a escolha atual e abre uma folha ao tocar.
export const campoLink = ({id, rotulo, texto, acao = ''}) => `<div class="campo">
  ${acao ? `<div class="com-acao"><span class="rotulo" id="${id}-rotulo">${rotulo}</span>${acao}</div>` : `<span class="rotulo" id="${id}-rotulo">${rotulo}</span>`}
  <button type="button" id="${id}" class="campo-link" aria-labelledby="${id}-rotulo ${id}-texto"><span id="${id}-texto">${esc(texto)}</span>${icone('down', 20, 2.2)}</button></div>`;

export function campoEscolha({id, rotulo, opcoes, valor}) {
  const lista = opcoes.map(([v, nome]) => `<option value="${esc(v)}"${v === valor ? ' selected' : ''}>${esc(nome)}</option>`).join('');
  return `<div class="campo"><label for="${id}">${rotulo}</label>
    <div class="campo-select"><select id="${id}">${lista}</select>${icone('down', 20, 2.2)}</div></div>`;
}

/* ---------- Seletor de mês ---------- */

// Com setas que são botões (a tela se redesenha) ou links (ex.: relatórios).
export function seletorMes(rotulo, anterior = null, proximo = null) {
  const seta = (nome, rot, destino, delta) => destino
    ? `<a href="${destino}" aria-label="${rot}">${icone(nome, 20, 2.2)}</a>`
    : `<button type="button" data-mes="${delta}" aria-label="${rot}">${icone(nome, 20, 2.2)}</button>`;
  return `<div class="mes">${seta('left', 'Anterior', anterior, -1)}<span>${esc(rotulo)}</span>${seta('right', 'Próximo', proximo, 1)}</div>`;
}

export const rotuloMes = chave => nomeMes(chave).replace(/^./, letra => letra.toUpperCase());

export const botaoRedondo = (href, rotulo) =>
  `<a class="btn-redondo" href="${href}" aria-label="${rotulo}">${icone('plus', 24, 2.4)}</a>`;

export const fichas = (lista, atual, atributo) => `<div class="chips">${lista.map(([chave, nome, qtd]) =>
  `<button type="button" class="chip" data-${atributo}="${chave}" aria-pressed="${chave === atual}">${nome} · ${qtd}</button>`).join('')}</div>`;

/* ---------- Listas ---------- */

export const lista = linhas => `<div class="lista">${linhas.join('')}</div>`;

export function linhaServico(servico, contratantes, lucro) {
  const {dia, mes} = diaMes(servico.data);
  const itens = (servico.itens || []).map(i => `${i.nome} ×${i.qtd}`).join(', ');
  const subtitulo = [contratantes.get(servico.contratanteId), itens].filter(Boolean).join(' · ');
  return `<a class="item-lista" href="#/servico/${servico.id}">
    ${avatar(servico.nomeServico, servico.pago ? 'pago' : 'pend')}
    <div class="corpo"><div class="titulo">${esc(servico.nomeServico)}</div>
      <div class="sub">${esc(subtitulo) || '&nbsp;'}</div><div class="data">${dia} ${mes}</div></div>
    <div class="valor">${brl(lucro)}${seloPagamento(servico.pago)}</div></a>`;
}

export function linhaGasto(gasto, TIPOS) {
  const {dia, mes} = diaMes(gasto.data);
  return `<a class="item-lista" href="#/gasto/${gasto.id}">
    <div class="icone-gasto ${gasto.tipo}">${icone(ICONE_GASTO[gasto.tipo] || 'tool', 22, 2.2)}</div>
    <div class="corpo"><div class="titulo">${esc(gasto.descricao)}</div><div class="sub">${dia} ${mes} · ${TIPOS[gasto.tipo]}</div></div>
    <div class="valor">${brl(-gasto.valor)}</div></a>`;
}

/* ---------- Barras de comparação (relatórios) ---------- */

export function barra(nome, valor, largura, cor, dica = '') {
  return `<div class="barra-info"><div class="linha"><span>${nome}</span><b>${brl(valor)}</b></div>
    <div class="trilho"><div style="width:${largura}%;background:${cor}"></div></div>${dica ? `<div class="dica">${dica}</div>` : ''}</div>`;
}

export const percentual = (valor, maximo) => maximo > 0 ? Math.max(0, Math.round(valor / maximo * 100)) : 0;
