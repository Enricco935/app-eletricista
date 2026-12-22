// Folha que sobe de baixo da tela, no lugar de listas suspensas e janelinhas.
import {esc} from './fmt.js';
import {icone} from './icones.js';

// Abre a folha e devolve {raiz, fechar}. "ligar" recebe a raiz para ligar os botões do conteúdo.
export function abrirFolha({titulo, corpo, cancelar = true, ligar = () => {}}) {
  const antes = document.activeElement;
  const fundo = document.createElement('div');
  fundo.className = 'folha-fundo';
  fundo.innerHTML = `<div class="folha" role="dialog" aria-modal="true" aria-label="${esc(titulo)}">
    <div class="puxador"></div>
    <div class="folha-topo"><h2>${esc(titulo)}</h2><button type="button" data-fechar aria-label="Fechar">${icone('close', 20, 2.2)}</button></div>
    ${corpo}
    ${cancelar ? '<button type="button" class="btn m54" data-fechar>Cancelar</button>' : ''}
  </div>`;

  const fechar = () => {
    document.removeEventListener('keydown', aoTeclar);
    fundo.remove();
    if (antes && antes.focus) antes.focus();
  };
  const aoTeclar = evento => { if (evento.key === 'Escape') fechar(); };

  fundo.addEventListener('click', evento => { if (evento.target === fundo || evento.target.closest('[data-fechar]')) fechar(); });
  document.addEventListener('keydown', aoTeclar);
  document.body.append(fundo);
  ligar(fundo, fechar);
  const primeiro = fundo.querySelector('input, [aria-checked="true"], .opcao, .pilula-item');
  if (primeiro) primeiro.focus();
  return {raiz: fundo, fechar};
}

export const opcao = ({valor, texto, sub = '', marcada = false}) =>
  `<button type="button" class="opcao ${sub ? 'sub' : ''}" role="radio" aria-checked="${marcada}" data-valor="${esc(valor)}">
    <span>${esc(texto)}${sub ? `<small>${esc(sub)}</small>` : ''}</span>${marcada ? icone('check', 22, 2.6) : ''}</button>`;
