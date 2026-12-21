import {db, lerConfig, veiculosPorId, diasDesdeBackup} from '../db.js';
import {resumoDoMes, valorTotal} from '../calc.js';
import {esc, brl, hoje, nomeMes} from '../fmt.js';
import {tela, nomesContratantes, linhaServico} from '../ui.js';

function lembreteDeBackup(dias, totalServicos) {
  if (totalServicos === 0 || (dias !== null && dias < 30)) return '';
  const frase = dias === null ? 'Você ainda não fez backup.' : `Faz ${dias} dias sem backup.`;
  return `<a class="aviso-backup" href="#/ajustes"><b>${frase}</b> Toque aqui para salvar agora. Se perder o celular, perde tudo.</a>`;
}

export async function inicio() {
  const mes = hoje().slice(0, 7);
  const [doMes, pendentes, veiculos, contratantes, dias, totalServicos] = await Promise.all([
    db.servicos.where('data').startsWith(mes).toArray(),
    db.servicos.where('pago').equals(0).reverse().sortBy('data'),
    veiculosPorId(), nomesContratantes(), diasDesdeBackup(), db.servicos.count()
  ]);
  const {lucro} = resumoDoMes(doMes, veiculos);
  const aReceber = pendentes.reduce((total, s) => total + valorTotal(s), 0);

  tela.innerHTML = `
    ${lembreteDeBackup(dias, totalServicos)}
    <a class="hero" href="#/relatorio">
      <div><small>Lucro de ${esc(nomeMes(mes).split(' ')[0])}</small><strong>${brl(lucro)}</strong></div>
      <span class="ver">Relatório ›</span>
    </a>
    <div class="receber"><small>A receber</small><strong>${brl(aReceber)}</strong></div>
    <h2 class="espaco-acima">Pendentes de pagamento</h2>
    ${pendentes.length
      ? pendentes.map(s => linhaServico(s, contratantes, veiculos)).join('')
      : '<p class="vazio">Nada pendente. Tudo pago!</p>'}
    <a class="btn ambar fixo-baixo" href="#/novo">+ Novo serviço</a>`;
}
