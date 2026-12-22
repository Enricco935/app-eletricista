// Backup: salvar tudo num arquivo e restaurar a partir dele.
import {db, lerConfig} from './db.js';
import {converterServicos, itensDeNomes, CONFIGS_REMOVIDAS} from './migracao.js';

const VERSAO_BACKUP = 2;

// Quantos dias faz do último backup. null = nunca fez.
export async function diasDesdeBackup() {
  const ultimo = await lerConfig('ultimoBackup', null);
  return ultimo ? Math.floor((Date.now() - new Date(ultimo)) / 864e5) : null;
}

export async function exportarTudo() {
  return {
    app: 'meus-servicos', versao: VERSAO_BACKUP, geradoEm: new Date().toISOString(),
    contratantes: await db.contratantes.toArray(),
    servicos: await db.servicos.toArray(),
    gastos: await db.gastos.toArray(),
    itens: await db.itens.toArray(),
    config: await db.config.toArray()
  };
}

// Backups feitos pelas versões antigas ainda funcionam: são convertidos antes de entrar.
function atualizarFormato(dados) {
  if (dados.versao >= 2) return dados;
  const convertido = converterServicos(dados.servicos, dados.veiculos || []);
  const nomes = (dados.config || []).find(c => c.chave === 'itens');
  return {
    ...dados, servicos: convertido.servicos, gastos: convertido.gastos,
    itens: itensDeNomes(nomes ? nomes.valor : []),
    config: (dados.config || []).filter(c => c.chave !== 'itens' && !CONFIGS_REMOVIDAS.includes(c.chave))
  };
}

export async function importarTudo(bruto) {
  if (!bruto || bruto.app !== 'meus-servicos' || !Array.isArray(bruto.servicos)) throw new Error('Esse arquivo não é um backup deste app.');
  const dados = atualizarFormato(bruto);
  const tabelas = [db.contratantes, db.servicos, db.gastos, db.itens, db.config];
  await db.transaction('rw', tabelas, async () => {
    await Promise.all(tabelas.map(tabela => tabela.clear()));
    await db.contratantes.bulkAdd(dados.contratantes || []);
    await db.servicos.bulkAdd(dados.servicos);
    await db.gastos.bulkAdd(dados.gastos || []);
    await db.itens.bulkAdd(dados.itens || []);
    await db.config.bulkAdd([...(dados.config || []).filter(c => c.chave !== 'itensIniciados'), {chave: 'itensIniciados', valor: true}]);
  });
}
