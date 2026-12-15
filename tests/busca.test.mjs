// Testes de busca global e filtros (Frente 08, passo 7).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { gerarIndiceBusca, montarIndiceBusca } from '../scripts/indice-busca.mjs';
import { buscarNoIndice, sugerirMunicipiosProximos } from '../src/lib/buscaMotor.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const ler = (n) => JSON.parse(fs.readFileSync(path.join(root, 'src/data', `${n}.json`), 'utf8'));

test('Frente 08: índice cobre 100% das cidades da rede, lugares e rotas, abaixo de 400 KB gzip', () => {
  const rede = ler('rede-parana');
  const atrativos = ler('atrativos');
  const roteiros = ler('roteiros');

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'te-amo-busca-'));
  try {
    const info = gerarIndiceBusca({ ler, outDir: tmp });
    assert.ok(info.gzipBytes <= 400 * 1024, `busca.json comprimido passou de 400 KB: ${info.gzipBytes}`);

    const payload = JSON.parse(fs.readFileSync(path.join(tmp, 'busca.json'), 'utf8'));
    const itens = payload.particionado
      ? [...payload.itens, ...JSON.parse(fs.readFileSync(path.join(tmp, 'busca-trabalhos.json'), 'utf8')).itens]
      : payload.itens;

    assert.equal(itens.filter((i) => i.tipo === 'cidade').length, rede.cidades.length);
    assert.equal(itens.filter((i) => i.tipo === 'lugar').length, atrativos.length);
    assert.equal(itens.filter((i) => i.tipo === 'rota').length, roteiros.length);
    assert.equal(payload.municipios.length, 399);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('Frente 08: busca tolerante a acento ("sao jose" e "foz") e sugestões úteis para consulta vazia', () => {
  const { core, trabalhos, municipios } = montarIndiceBusca({ ler });
  const todos = [...core, ...trabalhos];

  const rSaoJose = buscarNoIndice(todos, 'sao jose', 10);
  assert.ok(rSaoJose.total > 0, 'Busca "sao jose" deve retornar resultados');
  assert.ok(
    rSaoJose.grupos.some((g) => g.tipo === 'cidade' && g.itens.some((i) => i.cidade === 'São José dos Pinhais')),
    '"sao jose" deve encontrar São José dos Pinhais',
  );

  const rFoz = buscarNoIndice(todos, 'foz', 10);
  assert.ok(rFoz.total > 0, 'Busca "foz" deve retornar resultados');
  assert.ok(
    rFoz.grupos.some((g) => g.tipo === 'cidade' && g.itens.some((i) => i.cidade === 'Foz do Iguaçu')),
    '"foz" deve encontrar Foz do Iguaçu',
  );
  assert.ok(
    rFoz.grupos.some((g) => g.tipo === 'lugar' && g.itens.some((i) => /Cataratas/i.test(i.titulo))),
    '"foz" deve encontrar Cataratas do Iguaçu',
  );

  const rInexistente = buscarNoIndice(todos, 'curitibba', 5);
  assert.equal(rInexistente.total, 0);
  const sug = sugerirMunicipiosProximos(municipios, 'curitibba', 3);
  assert.ok(sug.some((s) => s.nome === 'Curitiba'), 'Sugestão de busca vazia deve apontar Curitiba');
});
