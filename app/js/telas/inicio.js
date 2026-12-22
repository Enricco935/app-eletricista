// Tela inicial: lucro do mês, atalhos, quanto falta receber e os serviços pendentes.
import {db, nomesContratantes} from '../db.js';
import {valorTotal} from '../calc.js';
import {resumirAno} from '../resumos.js';
import {diasDesdeBackup} from '../backup.js';
import {esc, brl, hoje, nomeMes} from '../fmt.js';
import {icone} from '../icones.js';
import {hero, secao, card, lista, linhaServico, selo} from '../componentes.js';
import {tela, $, estado} from '../ui.js';

function lembreteDeBackup(dias, totalServicos) {
  if (totalServicos === 0 || (dias !== null && dias < 30)) return '';
  const frase = dias === null ? 'Você ainda não fez backup.' : `Faz ${dias} dias sem backup.`;
  return `<a class="aviso-amarelo" href="#/ajustes"><b>${frase}</b> Toque aqui para salvar agora. Se perder o celular, perde tudo.</a>`;
}

function cartaoLucro(mes, resumoAno) {
  const lucro = resumoAno.meses[+mes.slice(5) - 1].lucro;
  const diferenca = lucro - resumoAno.media;
  const comparacao = resumoAno.quantos && diferenca !== 0
    ? `<div class="comparacao ${diferenca < 0 ? 'abaixo' : ''}">${icone('up', 16, 2.6)}${brl(Math.abs(diferenca))} ${diferenca > 0 ? 'acima' : 'abaixo'} da média</div>` : '';
  return hero(`
    <div class="hero-topo"><span class="rotulo">Lucro de ${esc(nomeMes(mes).split(' ')[0])}</span><span class="ver">Relatório${icone('right', 16, 2.4)}</span></div>
    <div class="numero">${brl(lucro)}</div>${comparacao}`, '#/relatorio');
}

const ATALHOS = [
  ['plus', 'Novo serviço', '#/novo', true], ['wallet', 'Novo gasto', '#/novo-gasto'],
  ['chart', 'Relatório', '#/relatorio'], ['people', 'Contratantes', '#/contratantes']
];

const atalhos = () => `<div class="atalhos">${ATALHOS.map(([ic, nome, href, destaque]) =>
  `<a href="${href}"><span class="bolinha ${destaque ? 'ambar' : ''}">${icone(ic, 24, 2.2)}</span>${nome}</a>`).join('')}</div>`;

function cartaoAReceber(pendentes) {
  const total = pendentes.reduce((soma, s) => soma + valorTotal(s), 0);
  const etiqueta = pendentes.length ? selo(`${pendentes.length} pendente${pendentes.length === 1 ? '' : 's'}`, 'pend') : selo('Tudo pago', 'pago');
  return card('', `<div class="a-receber"><span class="bolinha">${icone('clock', 24, 2.2)}</span>
    <div class="texto"><small>A receber</small><strong>${brl(total)}</strong></div>${etiqueta}</div>`);
}

export async function inicio() {
  const mes = hoje().slice(0, 7);
  const [resumoAno, pendentes, contratantes, dias, totalServicos] = await Promise.all([
    resumirAno(+mes.slice(0, 4)), db.servicos.where('pago').equals(0).reverse().sortBy('data'),
    nomesContratantes(), diasDesdeBackup(), db.servicos.count()
  ]);

  tela.innerHTML = `
    ${lembreteDeBackup(dias, totalServicos)}
    ${cartaoLucro(mes, resumoAno)}
    ${atalhos()}
    ${cartaoAReceber(pendentes)}
    ${secao('Pendentes de pagamento', ['Ver todos', '#/servicos'])}
    ${pendentes.length
      ? card('', lista(pendentes.map(s => linhaServico(s, contratantes, valorTotal(s)))), 'sem-espaco')
      : '<p class="vazio">Nada pendente. Tudo pago!</p>'}`;

  // "Ver todos" abre a lista já filtrada nos pendentes.
  $('.secao a').onclick = () => { estado.filtro = 'pendentes'; estado.contratanteId = null; };
}
