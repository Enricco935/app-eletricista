// Ponto de entrada: abre o banco, escolhe a tela pelo endereço (#/...) e deixa o app funcionar offline.
import {iniciar} from './db.js';
import {esc} from './fmt.js';
import {tela} from './ui.js';
import {desenharAbas, marcarAba} from './navegacao.js';
import {inicio} from './telas/inicio.js';
import {servicos} from './telas/servicos.js';
import {formulario} from './telas/formulario.js';
import {detalhe} from './telas/detalhe.js';
import {gastos} from './telas/gastos.js';
import {gasto} from './telas/gasto.js';
import {contratantes} from './telas/contratantes.js';
import {ajustes} from './telas/ajustes.js';
import {itens, itemForm} from './telas/itens.js';
import {relatorioAno, relatorioMes} from './telas/relatorio.js';

// Para cada endereço: qual tela abre, qual aba fica destacada e se a barra de abas aparece
// (as telas de dentro, com seta de voltar, não mostram a barra).
const ROTAS = {
  inicio:          {tela: inicio,       aba: 'inicio'},
  servicos:        {tela: servicos,     aba: 'servicos'},
  gastos:          {tela: gastos,       aba: 'gastos'},
  relatorio:       {tela: relatorioAno, aba: 'relatorio'},
  'relatorio-mes': {tela: relatorioMes, aba: 'relatorio'},
  ajustes:         {tela: ajustes,      aba: 'ajustes'},
  novo:            {tela: formulario,   aba: 'inicio',   semAbas: true},
  editar:          {tela: formulario,   aba: 'servicos', semAbas: true},
  servico:         {tela: detalhe,      aba: 'servicos', semAbas: true},
  'novo-gasto':    {tela: gasto,        aba: 'gastos',   semAbas: true},
  gasto:           {tela: gasto,        aba: 'gastos',   semAbas: true},
  contratantes:    {tela: contratantes, aba: 'ajustes',  semAbas: true},
  itens:           {tela: itens,        aba: 'ajustes',  semAbas: true},
  'novo-item':     {tela: itemForm,     aba: 'ajustes',  semAbas: true},
  'editar-item':   {tela: itemForm,     aba: 'ajustes',  semAbas: true}
};

async function mostrarTela() {
  const [, nome = 'inicio', parametro] = (location.hash || '#/inicio').split('/');
  const rota = ROTAS[nome] || ROTAS.inicio;
  marcarAba(rota.aba, rota.semAbas);
  window.scrollTo(0, 0);
  await rota.tela(parametro);
}

desenharAbas();
window.addEventListener('hashchange', mostrarTela);
iniciar().then(mostrarTela).catch(erro => {
  tela.innerHTML = `<p class="vazio">Não consegui abrir o banco de dados do celular.<br>${esc(erro.message)}</p>`;
});

// Quando uma versão nova do app assume, recarrega uma vez para já mostrar a tela atualizada.
if ('serviceWorker' in navigator) {
  const tinhaControle = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinhaControle) location.reload(); });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
