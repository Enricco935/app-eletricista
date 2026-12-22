// A barra de abas de baixo.
import {icone} from './icones.js';

const ABAS = [
  ['inicio', 'Início', 'home'],
  ['servicos', 'Serviços', 'list'],
  ['gastos', 'Gastos', 'wallet'],
  ['relatorio', 'Relatório', 'chart'],
  ['ajustes', 'Ajustes', 'sliders']
];

export function desenharAbas() {
  document.getElementById('abas').innerHTML = ABAS.map(([nome, rotulo, ic]) =>
    `<a href="#/${nome}" data-aba="${nome}"><span class="pilula">${icone(ic, 22, 2)}</span>${rotulo}</a>`).join('');
}

// Destaca a aba da tela atual e mostra ou esconde a barra.
export function marcarAba(nome, semAbas) {
  document.body.classList.toggle('sem-abas', !!semAbas);
  document.querySelectorAll('#abas a').forEach(aba => {
    if (aba.dataset.aba === nome) aba.setAttribute('aria-current', 'page');
    else aba.removeAttribute('aria-current');
  });
}
