import Dexie from '../vendor/dexie.mjs';

export const db = new Dexie('eletricista');
db.version(1).stores({
  contratantes: '++id, nome',
  veiculos: '++id',
  servicos: '++id, data, contratanteId, pago',
  config: 'chave'
});

export async function lerConfig(chave, padrao) {
  const r = await db.config.get(chave);
  return r ? r.valor : padrao;
}
export const gravarConfig = (chave, valor) => db.config.put({chave, valor});

// Primeira vez que o app abre: cria o mínimo para já poder usar.
export async function iniciar() {
  if (await db.veiculos.count() === 0) {
    const id = await db.veiculos.add({nome: 'Meu carro', consumo: 10});
    await gravarConfig('veiculoAtivo', id);
  }
  if (await lerConfig('precoGasolina') === undefined) await gravarConfig('precoGasolina', 600);
  if (await lerConfig('itens') === undefined) {
    await gravarConfig('itens', ['Placa solar', 'Inversor', 'Split 12.000 BTU', 'Limpeza']);
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
}

export async function veiculosPorId() {
  return new Map((await db.veiculos.toArray()).map(v => [v.id, v]));
}

// Quantos dias faz do último backup. null = nunca fez.
export async function diasDesdeBackup() {
  const ultimo = await lerConfig('ultimoBackup', null);
  return ultimo ? Math.floor((Date.now() - new Date(ultimo)) / 864e5) : null;
}

export async function exportarTudo() {
  return {
    app: 'meus-servicos', versao: 1, geradoEm: new Date().toISOString(),
    contratantes: await db.contratantes.toArray(),
    veiculos: await db.veiculos.toArray(),
    servicos: await db.servicos.toArray(),
    config: await db.config.toArray()
  };
}

export async function importarTudo(dados) {
  if (!dados || dados.app !== 'meus-servicos' || !Array.isArray(dados.servicos)) throw new Error('Esse arquivo não é um backup deste app.');
  await db.transaction('rw', db.contratantes, db.veiculos, db.servicos, db.config, async () => {
    await Promise.all([db.contratantes.clear(), db.veiculos.clear(), db.servicos.clear(), db.config.clear()]);
    await db.contratantes.bulkAdd(dados.contratantes || []);
    await db.veiculos.bulkAdd(dados.veiculos || []);
    await db.servicos.bulkAdd(dados.servicos || []);
    await db.config.bulkAdd(dados.config || []);
  });
}
