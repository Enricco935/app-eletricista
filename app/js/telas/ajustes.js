import {db, lerConfig, gravarConfig, exportarTudo, importarTudo, diasDesdeBackup} from '../db.js';
import {esc, hoje, lerDinheiro, lerNumero, centavosParaCampo, numeroParaCampo} from '../fmt.js';
import {tela, $, $$, titulo, avisar, card, campo} from '../ui.js';

// Cada seção devolve o seu HTML e uma função que liga os botões dela depois que o HTML entra na tela.

function secaoCarro({veiculo, recarregar}) {
  return {
    html: card('Carro', `
      ${campo({id: 'vn', rotulo: 'Nome do carro', valor: veiculo.nome})}
      ${campo({id: 'vc', rotulo: 'Consumo (km por litro)', valor: numeroParaCampo(veiculo.consumo), modo: 'decimal'})}
      <button id="salvaCarro" class="btn tinta">Salvar carro</button>
      <button id="novoCarro" class="btn">Trocar ou adicionar carro</button>
      <div class="dica">Os serviços antigos continuam com o carro que foi usado neles.</div>`),
    ligar() {
      $('#salvaCarro').onclick = async () => {
        const consumo = lerNumero($('#vc').value);
        if (!consumo) return avisar('Informe o consumo em km/l.');
        await db.veiculos.update(veiculo.id, {nome: $('#vn').value.trim() || 'Meu carro', consumo});
        avisar('Carro salvo.');
      };
      $('#novoCarro').onclick = async () => {
        const nome = (prompt('Nome do novo carro:') || '').trim();
        if (!nome) return;
        const consumo = lerNumero(prompt('Consumo (km por litro):') || '');
        if (!consumo) return avisar('Consumo inválido.');
        await gravarConfig('veiculoAtivo', await db.veiculos.add({nome, consumo}));
        avisar('Carro novo em uso.');
        recarregar();
      };
    }
  };
}

function secaoGasolina({gasolina}) {
  return {
    html: card('Preço da gasolina', `
      ${campo({id: 'gp', rotulo: 'Reais por litro', valor: centavosParaCampo(gasolina), modo: 'decimal'})}
      <button id="salvaGas" class="btn tinta">Salvar preço</button>
      <div class="dica">Já vem preenchido em cada serviço novo. Dá para mudar dentro do serviço.</div>`),
    ligar() {
      $('#salvaGas').onclick = async () => {
        await gravarConfig('precoGasolina', lerDinheiro($('#gp').value));
        avisar('Preço salvo.');
      };
    }
  };
}

function secaoItens({catalogo, recarregar}) {
  const chips = catalogo.map((nome, i) =>
    `<button class="chip" data-remover="${i}" aria-label="Remover ${esc(nome)}">${esc(nome)} ✕</button>`).join('');
  return {
    html: card('Itens dos serviços', `
      <div class="chips">${chips}</div>
      <div class="grade grade-botao"><input id="ni" placeholder="Novo item" aria-label="Novo item"><button id="addI" class="btn pequeno">+ Item</button></div>`),
    ligar() {
      $('#addI').onclick = async () => {
        const nome = $('#ni').value.trim();
        if (!nome || catalogo.includes(nome)) return;
        await gravarConfig('itens', [...catalogo, nome]);
        recarregar();
      };
      $$('[data-remover]').forEach(b => b.onclick = async () => {
        await gravarConfig('itens', catalogo.filter((_, i) => i !== +b.dataset.remover));
        recarregar();
      });
    }
  };
}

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

function secaoBackup({dias, recarregar}) {
  const situacao = dias === null ? 'Você ainda não fez backup.' : `Último backup: ${frasePrazo(dias)}.`;
  return {
    html: card('Backup dos dados', `
      <div class="aviso-backup"><b>${situacao}</b> Os dados ficam só neste celular. Se perder o aparelho, sem backup perde tudo.</div>
      <button id="bk" class="btn ambar">Salvar backup agora</button>
      <button id="rs" class="btn">Restaurar de um backup</button>
      <input id="arq" type="file" accept="application/json,.json" hidden>
      <div class="dica">O backup é um arquivo. Mande para o WhatsApp ou guarde no Google Drive.</div>`),
    ligar() {
      $('#bk').onclick = async () => {
        const texto = JSON.stringify(await exportarTudo(), null, 2);
        if (!await entregarBackup('backup-servicos-' + hoje() + '.json', texto)) return;
        await gravarConfig('ultimoBackup', new Date().toISOString());
        avisar('Backup salvo.');
        recarregar();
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
          recarregar();
        } catch (erro) {
          avisar(erro.message.startsWith('Esse arquivo') ? erro.message : 'Não consegui ler esse arquivo.');
        }
      };
    }
  };
}

/* ---------- A tela ---------- */

export async function ajustes() {
  const [veiculo, gasolina, catalogo, dias] = await Promise.all([
    lerConfig('veiculoAtivo').then(id => db.veiculos.get(id)),
    lerConfig('precoGasolina', 600), lerConfig('itens', []), diasDesdeBackup()
  ]);
  const contexto = {veiculo, gasolina, catalogo, dias, recarregar: ajustes};
  const secoes = [secaoCarro, secaoGasolina, secaoItens, secaoBackup].map(criar => criar(contexto));

  tela.innerHTML = titulo('Ajustes') + secoes.map(s => s.html).join('');
  secoes.forEach(s => s.ligar());
}
