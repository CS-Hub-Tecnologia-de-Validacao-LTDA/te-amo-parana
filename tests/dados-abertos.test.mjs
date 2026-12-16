import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { LINHAS_TEMATICAS_IDS, TIPOS_OBRA } from '../scripts/onda/integrar.mjs';

function parseCsvRows(conteudo) {
  const linhas = conteudo.trim().split(/\r?\n/);
  const parseLinha = (linha) => {
    const cols = [];
    let cur = '';
    let emAspas = false;
    for (let i = 0; i < linha.length; i++) {
      const ch = linha[i];
      if (ch === '"') {
        if (emAspas && linha[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          emAspas = !emAspas;
        }
      } else if (ch === ',' && !emAspas) {
        cols.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    cols.push(cur);
    return cols;
  };
  const header = parseLinha(linhas[0]);
  const rows = linhas.slice(1).map((l) => {
    const vals = parseLinha(l);
    const obj = {};
    header.forEach((k, idx) => {
      obj[k] = vals[idx] ?? '';
    });
    return obj;
  });
  return { header, rows };
}

test('Frente 07: arquivos abertos (/dados/) existem, batem 1:1 com os JSONs, respeitam Regra 7, nc:true e Dataset JSON-LD', () => {
  const atrativos = JSON.parse(readFileSync('src/data/atrativos.json', 'utf8'));
  const rede = JSON.parse(readFileSync('src/data/rede-parana.json', 'utf8'));
  const eixos = JSON.parse(readFileSync('src/data/eixos-escola.json', 'utf8'));

  for (const arq of ['dist/dados/index.html', 'dist/dados/lugares.csv', 'dist/dados/lugares.geojson', 'dist/dados/cidades.csv', 'dist/dados/referencias.csv', 'dist/dados/versoes.json']) {
    assert.ok(existsSync(arq), `Arquivo aberto ausente após build: ${arq}`);
  }

  // Zero parana.pr.gov.br em qualquer arquivo de dados abertos (Regra 13)
  for (const arq of ['dist/dados/lugares.csv', 'dist/dados/lugares.geojson', 'dist/dados/cidades.csv', 'dist/dados/referencias.csv']) {
    const txt = readFileSync(arq, 'utf8');
    assert.ok(!/parana\.pr\.gov\.br/i.test(txt), `URL proibida parana.pr.gov.br encontrada em ${arq}`);
  }

  // 1. lugares.csv === atrativos.length e ZERO coordenadas em modoLeitura (Regra 7)
  const ehLeitura = (a) => Boolean(a.modoLeitura) || a.id === 'salto-apucaraninha' || /restrito/i.test(a.acesso || '');
  const leituraIds = new Set(atrativos.filter(ehLeitura).map((a) => a.id));
  const { rows: rowsLugares } = parseCsvRows(readFileSync('dist/dados/lugares.csv', 'utf8'));
  assert.equal(rowsLugares.length, atrativos.length, `lugares.csv deve ter ${atrativos.length} linhas, obtido ${rowsLugares.length}`);
  for (const r of rowsLugares) {
    if (leituraIds.has(r.id)) {
      assert.equal(r.modo_leitura, 'sim', `${r.id} deveria estar marcado modo_leitura=sim`);
      assert.equal(r.latitude, '', `Regra 7 violada: latitude publicada para lugar modoLeitura ${r.id}`);
      assert.equal(r.longitude, '', `Regra 7 violada: longitude publicada para lugar modoLeitura ${r.id}`);
    } else {
      assert.ok(r.latitude && r.longitude, `Coordenadas ausentes para lugar visitável ${r.id}`);
    }
    assert.match(r.versao_dados, /^\d{4}-\d{2}-\d{2}$/, `Data de versão ausente em lugares.csv (${r.id})`);
  }

  // 2. lugares.geojson: GeoJSON válido, ZERO modoLeitura
  const geo = JSON.parse(readFileSync('dist/dados/lugares.geojson', 'utf8'));
  assert.equal(geo.type, 'FeatureCollection');
  assert.equal(geo.license, 'CC BY 4.0');
  assert.equal(geo.features.length, atrativos.length - leituraIds.size, 'Contagem de features GeoJSON divergente');
  for (const f of geo.features) {
    assert.ok(!leituraIds.has(f.properties.id), `Regra 7 violada: lugar modoLeitura ${f.properties.id} vazou no GeoJSON`);
    assert.equal(f.geometry.type, 'Point');
    assert.equal(f.geometry.coordinates.length, 2);
  }

  // 3. cidades.csv === rede-parana.cidades.length
  const { rows: rowsCidades } = parseCsvRows(readFileSync('dist/dados/cidades.csv', 'utf8'));
  assert.equal(rowsCidades.length, rede.cidades.length, `cidades.csv deve ter ${rede.cidades.length} linhas`);

  // 4. referencias.csv === eixos-escola vínculos (porCidade + porRecorte), coluna nivel_territorial e tipo válidas em 100%, preservação de nc: true
  const { header: headerRefs, rows: rowsRefs } = parseCsvRows(readFileSync('dist/dados/referencias.csv', 'utf8'));
  assert.ok(headerRefs.includes('tipo'), 'Coluna tipo ausente em referencias.csv');
  assert.ok(headerRefs.includes('pertinencia'), 'Coluna pertinencia ausente em referencias.csv');
  assert.ok(headerRefs.includes('grau_conferencia'), 'Coluna grau_conferencia ausente em referencias.csv');
  assert.ok(headerRefs.includes('nivel_territorial'), 'Coluna nivel_territorial ausente em referencias.csv');
  assert.ok(headerRefs.includes('sublinha'), 'Coluna sublinha ausente em referencias.csv');
  const totalEsperadoCsv = eixos.resumoContagens.vinculos + (eixos.resumoContagens.vinculosRecorte || 0);
  assert.equal(rowsRefs.length, totalEsperadoCsv, `referencias.csv deve ter ${totalEsperadoCsv} linhas`);
  assert.equal(rowsRefs.filter((r) => r.nivel_territorial === 'cidade').length, eixos.resumoContagens.vinculos, 'Linhas nivel_territorial=cidade devem igualar resumoContagens.vinculos');
  assert.equal(rowsRefs.filter((r) => r.nivel_territorial === 'recorte').length, eixos.resumoContagens.vinculosRecorte || 0, 'Linhas nivel_territorial=recorte devem igualar resumoContagens.vinculosRecorte');
  const todosItensEixos = [
    ...Object.values(eixos.porCidade).flat(),
    ...Object.values(eixos.porRecorte || {}).flatMap((r) => r.itens || []),
  ];
  const ncEsperadoCsv = todosItensEixos.filter((it) => Boolean(it.nc)).length;
  const ncCsv = rowsRefs.filter((r) => r.uso_nao_comercial === 'sim').length;
  assert.equal(ncCsv, ncEsperadoCsv, `Contagem nc:true em referencias.csv (${ncCsv}) diverge de eixos-escola (${ncEsperadoCsv})`);
  const semEscopoEsperado = todosItensEixos.filter((it) => !it.escopo).length;
  const semEscopoCsv = rowsRefs.filter((r) => r.escopo === '').length;
  assert.equal(semEscopoCsv, semEscopoEsperado, `referencias.csv não deve fabricar escopo="municipio" em linhas sem escopo (${semEscopoCsv} !== ${semEscopoEsperado})`);
  const tipoInvalido = rowsRefs.find((r) => !TIPOS_OBRA.has(r.tipo));
  assert.equal(tipoInvalido, undefined, `referencias.csv contém tipo inválido ou vazio: ${JSON.stringify(tipoInvalido)}`);
  const linhaInvalida = rowsRefs.find((r) => !LINHAS_TEMATICAS_IDS.has(r.linha_tematica));
  assert.equal(linhaInvalida, undefined, `referencias.csv contém linha_tematica fora das 9 canônicas: ${JSON.stringify(linhaInvalida)}`);
  const confValidos = new Set(['agente', 'claude', 'humano']);
  const confInvalido = rowsRefs.find((r) => !confValidos.has(r.grau_conferencia));
  assert.equal(confInvalido, undefined, `referencias.csv contém grau_conferencia inválido: ${JSON.stringify(confInvalido)}`);

  // 5. Página /dados/ com licença CC BY 4.0, links de download e JSON-LD Dataset
  const html = readFileSync('dist/dados/index.html', 'utf8');
  assert.ok(html.includes('CC BY 4.0'), 'Licença CC BY 4.0 ausente em /dados/');
  assert.ok(html.includes('lugares.csv') && html.includes('lugares.geojson') && html.includes('cidades.csv') && html.includes('referencias.csv'));
  assert.ok(html.includes('"@type":"Dataset"') || html.includes('"@type": "Dataset"'), 'JSON-LD Dataset ausente em /dados/');
});
