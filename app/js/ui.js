// Peças que várias telas usam: a área da tela, avisos e pequenos blocos de HTML.
import {db} from './db.js';
import {calcular} from './calc.js';
import {esc, brl, diaMes, hoje} from './fmt.js';

export const tela = document.getElementById('tela');
export const $ = (seletor, raiz = tela) => raiz.querySelector(seletor);
export const $$ = (seletor, raiz = tela) => [...raiz.querySelectorAll(seletor)];

export const TIPOS = {solar: 'Energia solar', ar: 'Ar-condicionado', outro: 'Outro'};

// O que o app lembra entre uma tela e outra: o mês e o filtro da lista de serviços.
export const estado = {mes: hoje().slice(0, 7), filtro: 'todos'};

export const ir = destino => { location.hash = destino; };

export function avisar(texto) {
  const aviso = document.getElementById('aviso');
  aviso.textContent = texto;
  aviso.classList.add('on');
  clearTimeout(avisar.relogio);
  avisar.relogio = setTimeout(() => aviso.classList.remove('on'), 2600);
}

export async function nomesContratantes() {
  return new Map((await db.contratantes.toArray()).map(c => [c.id, c.nome]));
}

/* ---------- Blocos de HTML ---------- */

export const titulo = (texto, acao = '') => `<div class="topo"><h1>${texto}</h1>${acao}</div>`;

export const tituloComVoltar = (texto, destino) =>
  `<div class="topo voltar"><a class="btn pequeno" href="${destino}" aria-label="Voltar">‹</a><h1 class="titulo-menor">${texto}</h1></div>`;

export const card = (nome, corpo) => `<section class="card"><h2>${nome}</h2>${corpo}</section>`;

export const linha = (rotulo, valor, mudo = false) =>
  `<div class="linha"><span${mudo ? ' class="mudo"' : ''}>${rotulo}</span><b>${valor}</b></div>`;

export function campo({id, rotulo, valor = '', placeholder = '', modo = '', dica = ''}) {
  return `<div><label for="${id}">${rotulo}</label>
    <input id="${id}" value="${esc(valor)}" ${placeholder ? `placeholder="${placeholder}"` : ''} ${modo ? `inputmode="${modo}"` : ''} autocomplete="off">
    ${dica ? `<div class="dica">${dica}</div>` : ''}</div>`;
}

export const campoDinheiro = (id, rotulo, valor = '', dica = '') =>
  campo({id, rotulo, valor, placeholder: '0,00', modo: 'decimal', dica});

export function linhaServico(servico, contratantes, veiculos) {
  const {lucro} = calcular(servico, veiculos.get(servico.veiculoId));
  const {dia, mes} = diaMes(servico.data);
  const itens = (servico.itens || []).map(i => i.qtd + ' ' + i.nome).join(', ');
  const subtitulo = [contratantes.get(servico.contratanteId), itens].filter(Boolean).join(' · ');
  return `<a class="item-lista" href="#/servico/${servico.id}">
    <div class="dia"><b>${dia}</b><span>${mes}</span></div>
    <div class="corpo"><div class="titulo">${esc(servico.nomeServico)}</div><div class="sub">${esc(subtitulo) || '&nbsp;'}</div></div>
    <div class="valor"><span>${brl(lucro)}</span><span class="selo ${servico.pago ? 'pago' : 'pend'}">${servico.pago ? 'Pago' : 'Pendente'}</span></div>
  </a>`;
}
