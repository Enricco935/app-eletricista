// Ponto de entrada: abre o banco, escolhe a tela pelo endereço (#/...) e deixa o app funcionar offline.
import {iniciar} from './db.js';
import {esc} from './fmt.js';
import {tela} from './ui.js';
import {inicio} from './telas/inicio.js';
import {servicos} from './telas/servicos.js';
import {formulario} from './telas/formulario.js';
import {detalhe} from './telas/detalhe.js';
import {contratantes} from './telas/contratantes.js';
import {ajustes} from './telas/ajustes.js';
import {relatorioAno, relatorioMes} from './telas/relatorio.js';

// Para cada endereço: qual tela abre, qual aba fica destacada e se a barra de abas aparece.
const ROTAS = {
  inicio:          {tela: inicio,       aba: 'inicio'},
  servicos:        {tela: servicos,     aba: 'servicos'},
  novo:            {tela: formulario,   aba: 'inicio',       semAbas: true},
  editar:          {tela: formulario,   aba: 'servicos',     semAbas: true},
  servico:         {tela: detalhe,      aba: 'servicos',     semAbas: true},
  contratantes:    {tela: contratantes, aba: 'contratantes'},
  relatorio:       {tela: relatorioAno, aba: 'relatorio'},
  'relatorio-mes': {tela: relatorioMes, aba: 'relatorio'},
  ajustes:         {tela: ajustes,      aba: 'ajustes'}
};

async function mostrarTela() {
  const [, nome = 'inicio', parametro] = (location.hash || '#/inicio').split('/');
  const rota = ROTAS[nome] || ROTAS.inicio;

  document.body.classList.toggle('sem-abas', !!rota.semAbas);
  document.querySelectorAll('#abas a').forEach(aba => {
    if (aba.dataset.aba === rota.aba) aba.setAttribute('aria-current', 'page');
    else aba.removeAttribute('aria-current');
  });
  window.scrollTo(0, 0);
  await rota.tela(parametro);
}

window.addEventListener('hashchange', mostrarTela);
iniciar().then(mostrarTela).catch(erro => {
  tela.innerHTML = `<p class="vazio">Não consegui abrir o banco de dados do celular.<br>${esc(erro.message)}</p>`;
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
