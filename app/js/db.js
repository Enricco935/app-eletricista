// Banco de dados do celular (IndexedDB, pela biblioteca Dexie).
import Dexie from '../vendor/dexie.mjs';
import {converterServicos, itensDeNomes, ITENS_PADRAO, CONFIGS_REMOVIDAS} from './migracao.js';

export const db = new Dexie('eletricista');

db.version(1).stores({
  contratantes: '++id, nome',
  veiculos: '++id',
  servicos: '++id, data, contratanteId, pago',
  config: 'chave'
});

// Versão 2: gastos avulsos (carro, ferramenta e combustível) e catálogo de itens com tipo.
db.version(2).stores({
  gastos: '++id, data, tipo',
  itens: '++id, tipo'
}).upgrade(async tx => {
  const [servicos, veiculos, nomes] = await Promise.all([
    tx.table('servicos').toArray(), tx.table('veiculos').toArray(), tx.table('config').get('itens')
  ]);
  const convertido = converterServicos(servicos, veiculos);
  await tx.table('servicos').bulkPut(convertido.servicos);
  await tx.table('gastos').bulkAdd(convertido.gastos);
  await tx.table('itens').bulkAdd(itensDeNomes((nomes && nomes.valor) || ITENS_PADRAO.map(i => i.nome)));
  await tx.table('config').bulkDelete(['itens', ...CONFIGS_REMOVIDAS]);
  await tx.table('config').put({chave: 'itensIniciados', valor: true});
});

// Versão 3: o carro e o consumo não são mais usados.
db.version(3).stores({veiculos: null});

export async function lerConfig(chave, padrao) {
  const registro = await db.config.get(chave);
  return registro ? registro.valor : padrao;
}
export const gravarConfig = (chave, valor) => db.config.put({chave, valor});

// Primeira vez que o app abre: cria o catálogo de itens para já poder usar.
export async function iniciar() {
  if (!await lerConfig('itensIniciados', false)) {
    if (await db.itens.count() === 0) await db.itens.bulkAdd(ITENS_PADRAO);
    await gravarConfig('itensIniciados', true);
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
}

export async function nomesContratantes() {
  return new Map((await db.contratantes.toArray()).map(c => [c.id, c.nome]));
}
