// O que todas as telas compartilham: a área da tela, atalhos do DOM, o estado entre telas e avisos.
import {hoje} from './fmt.js';

export const tela = document.getElementById('tela');
export const $ = (seletor, raiz = tela) => raiz.querySelector(seletor);
export const $$ = (seletor, raiz = tela) => [...raiz.querySelectorAll(seletor)];

export const TIPOS_SERVICO = {solar: 'Energia solar', ar: 'Ar-condicionado', outro: 'Outro'};
// Nos grupos de itens o tipo "outro" aparece no plural.
export const GRUPOS_DE_ITENS = {...TIPOS_SERVICO, outro: 'Outros'};
export const TIPOS_GASTO = {carro: 'Carro', ferramenta: 'Ferramenta', combustivel: 'Combustível'};

// O que o app lembra entre uma tela e outra: o mês e os filtros das listas.
export const estado = {mes: hoje().slice(0, 7), filtro: 'todos', contratanteId: null, tipoGasto: 'todos'};

export const ir = destino => { location.hash = destino; };

export function avisar(texto) {
  const aviso = document.getElementById('aviso');
  aviso.textContent = texto;
  aviso.classList.add('on');
  clearTimeout(avisar.relogio);
  avisar.relogio = setTimeout(() => aviso.classList.remove('on'), 2600);
}
