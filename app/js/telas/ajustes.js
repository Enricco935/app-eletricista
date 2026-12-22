// Ajustes: atalhos para contratantes e itens, e o backup dos dados.
import {gravarConfig} from '../db.js';
import {exportarTudo, importarTudo, diasDesdeBackup} from '../backup.js';
import {hoje} from '../fmt.js';
import {icone} from '../icones.js';
import {card, lista, botao} from '../componentes.js';
import {tela, $, avisar} from '../ui.js';

const linhaMenu = (ic, titulo, sub, destino) => `<a class="menu-linha" href="${destino}">
  <span class="icone-gasto">${icone(ic, 22, 2.2)}</span><span class="texto"><b>${titulo}</b><small>${sub}</small></span>${icone('right', 20, 2.2)}</a>`;

const menu = () => card('', lista([
  linhaMenu('people', 'Contratantes', 'Empresas para quem você trabalha', '#/contratantes'),
  linhaMenu('box', 'Itens dos serviços', 'Placa solar, inversor, split e outros', '#/itens')
]), 'sem-espaco');

/* ---------- Backup ---------- */

function baixarArquivo(nome, texto) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([texto], {type: 'application/json'}));
  link.download = nome;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 4000);
}

// No celular abre o "compartilhar" (WhatsApp, Drive...). Onde não existe, baixa o arquivo. false = a pessoa cancelou.
async function entregarBackup(nome, texto) {
  const arquivo = new File([texto], nome, {type: 'application/json'});
  try {
    if (navigator.canShare && navigator.canShare({files: [arquivo]})) await navigator.share({files: [arquivo], title: 'Backup dos serviços'});
    else baixarArquivo(nome, texto);
  } catch (erro) {
    if (erro.name === 'AbortError') return false;
    baixarArquivo(nome, texto);
  }
  return true;
}

const frasePrazo = dias => dias === 0 ? 'hoje' : `há ${dias} ${dias === 1 ? 'dia' : 'dias'}`;

function cartaoBackup(dias) {
  const situacao = dias === null ? 'Você ainda não fez backup.' : `Último backup: ${frasePrazo(dias)}.`;
  return card('', `
    <div style="display:flex;align-items:center;gap:12px"><span class="icone-gasto ferramenta">${icone('clock', 22, 2.2)}</span><h2 style="font-size:17px">Backup dos dados</h2></div>
    <div class="aviso-amarelo"><b>${situacao}</b> Os dados ficam só neste celular. Se perder o aparelho, sem backup perde tudo.</div>
    ${botao({texto: 'Salvar backup agora', tipo: 'ambar', id: 'bk', icon: 'download'})}
    ${botao({texto: 'Restaurar de um backup', id: 'rs'})}
    <input id="arq" type="file" accept="application/json,.json" hidden>
    <div class="dica" style="text-align:center;font-size:13px">O backup é um arquivo. Mande para o WhatsApp ou guarde no Google Drive.</div>`);
}

function ligarBackup() {
  $('#bk').onclick = async () => {
    const texto = JSON.stringify(await exportarTudo(), null, 2);
    if (!await entregarBackup('backup-servicos-' + hoje() + '.json', texto)) return;
    await gravarConfig('ultimoBackup', new Date().toISOString());
    avisar('Backup salvo.');
    ajustes();
  };
  $('#rs').onclick = () => $('#arq').click();
  $('#arq').onchange = async evento => {
    const arquivo = evento.target.files[0];
    if (!arquivo) return;
    try {
      const dados = JSON.parse(await arquivo.text());
      if (!confirm('Restaurar vai APAGAR o que está no app agora e trocar pelo backup. Continuar?')) return;
      await importarTudo(dados);
      avisar('Backup restaurado.');
      ajustes();
    } catch (erro) {
      avisar(erro.message.startsWith('Esse arquivo') ? erro.message : 'Não consegui ler esse arquivo.');
    }
  };
}

/* ---------- A tela ---------- */

export async function ajustes() {
  tela.innerHTML = menu() + cartaoBackup(await diasDesdeBackup());
  ligarBackup();
}
