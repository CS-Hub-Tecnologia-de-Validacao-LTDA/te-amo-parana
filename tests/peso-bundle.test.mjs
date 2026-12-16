// Testes pós-build da Frente 10: peso de bundles/JSON (<= 300 KB gz), zero MapLibre em SSG, width/height em imagens e JSON-LD em 10 páginas.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import test from 'node:test';

const LIMITE_INICIAL_GZ = 300 * 1024; // 300 KB comprimido (Frente 10, critério de pronto)

test('Frente 10 (passos 2 e 5): arquivos JS/JSON carregados na página inicial ficam abaixo de 300 KB gzip', () => {
  const htmlCapa = readFileSync('dist/index.html', 'utf8');
  const assets = readdirSync('dist/assets');

  // Scripts carregados diretamente na capa inicial
  const scriptsCapa = [...htmlCapa.matchAll(/src="[^"]*\/assets\/([^"]+\.js)"/g)].map((m) => m[1]);
  assert.ok(scriptsCapa.length >= 1, 'Nenhum script inicial encontrado em dist/index.html');
  let somaCapaGz = 0;
  for (const arq of scriptsCapa) {
    const gz = gzipSync(readFileSync(`dist/assets/${arq}`)).length;
    somaCapaGz += gz;
    assert.ok(gz <= LIMITE_INICIAL_GZ, `Script inicial ${arq} passou de 300 KB gz (${(gz / 1024).toFixed(1)} KB)`);
  }
  assert.ok(somaCapaGz <= LIMITE_INICIAL_GZ, `Total JS da capa passou de 300 KB gz (${(somaCapaGz / 1024).toFixed(1)} KB)`);

  // Chunk de dados atrativos.json (carregado ao abrir o mapa) também abaixo de 300 KB gz
  const chunkAtrativos = assets.find((a) => /^catalogo-atrativos-.*\.js$/.test(a));
  assert.ok(chunkAtrativos, 'Chunk catalogo-atrativos não encontrado em dist/assets');
  const atrGz = gzipSync(readFileSync(`dist/assets/${chunkAtrativos}`)).length;
  assert.ok(atrGz <= LIMITE_INICIAL_GZ, `catalogo-atrativos passou de 300 KB gz (${(atrGz / 1024).toFixed(1)} KB)`);

  // Índice de busca dist/busca.json particionado abaixo de 120 KB gz + busca-trabalhos.json abaixo de 300 KB gz
  const buscaGz = gzipSync(readFileSync('dist/busca.json')).length;
  assert.ok(buscaGz <= 120 * 1024, `dist/busca.json passou de 120 KB gz (${(buscaGz / 1024).toFixed(1)} KB)`);
  if (existsSync('dist/busca-trabalhos.json')) {
    const trabGz = gzipSync(readFileSync('dist/busca-trabalhos.json')).length;
    assert.ok(trabGz <= LIMITE_INICIAL_GZ, `dist/busca-trabalhos.json passou de 300 KB gz (${(trabGz / 1024).toFixed(1)} KB)`);
  }

  // PR-L7: chunks monolíticos atrativos-detalhes e ficha-estudos eliminados em favor de /dados/detalhes/eixo-{1..9}.json e /dados/eixos/eixo-{1..9}.json
  assert.ok(!assets.some((a) => /^atrativos-detalhes-.*\.js$/.test(a)), 'Chunk monolítico atrativos-detalhes ainda presente em dist/assets');
  assert.ok(!assets.some((a) => /^ficha-estudos-.*\.js$/.test(a)), 'Chunk monolítico ficha-estudos ainda presente em dist/assets');
  for (let i = 1; i <= 9; i++) {
    const detArq = `dist/dados/detalhes/eixo-${i}.json`;
    assert.ok(existsSync(detArq), `Detalhe por eixo ausente: ${detArq}`);
    const detGz = gzipSync(readFileSync(detArq)).length;
    assert.ok(detGz <= 50 * 1024, `${detArq} passou de 50 KB gz (${(detGz / 1024).toFixed(1)} KB)`);
  }
  assert.ok(existsSync('dist/sw.js'), 'Service Worker dist/sw.js ausente');
});

test('Frente 10 (passo 4): MapLibre nunca é carregado ou pré-carregado na capa nem em páginas SSG', () => {
  const paginas = [
    'dist/index.html',
    'dist/lugares/index.html',
    'dist/cidade/curitiba/index.html',
    'dist/cidade/maripa/index.html',
    'dist/lugar/foz-cataratas-iguacu/index.html',
    'dist/passeios/caminho-das-tropas/index.html',
    'dist/escola/index.html',
  ];
  for (const p of paginas) {
    const html = readFileSync(p, 'utf8');
    assert.doesNotMatch(html, /maplibre/i, `Referência ao maplibre vazou na página estática ${p}`);
  }
});

test('Frente 10 (passos 3, 6, 7, 8, 10 e 11): validação de 10 páginas (imagens com width/height, JSON-LD, links internos, conferidoEm e território)', () => {
  const amostra10 = [
    { path: 'dist/index.html', tipoEsperado: 'WebPage' },
    { path: 'dist/lugares/index.html', tipoEsperado: 'CollectionPage' },
    { path: 'dist/cidade/curitiba/index.html', tipoEsperado: 'Place' },
    { path: 'dist/cidade/maripa/index.html', tipoEsperado: 'Place' },
    { path: 'dist/lugar/foz-cataratas-iguacu/index.html', tipoEsperado: 'Park' },
    { path: 'dist/passeios/caminho-das-tropas/index.html', tipoEsperado: 'TouristTrip' },
    { path: 'dist/eixo/eixo-1-porto-serra/index.html', tipoEsperado: 'CollectionPage' },
    { path: 'dist/territorio/campos-gerais/index.html', tipoEsperado: 'CollectionPage' },
    { path: 'dist/escola/index.html', tipoEsperado: 'LearningResource' },
    { path: 'dist/aula/passeio/index.html', tipoEsperado: 'LearningResource' },
  ];

  for (const { path: arq, tipoEsperado } of amostra10) {
    const html = readFileSync(arq, 'utf8');
    const jsonLdMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(jsonLdMatch, `JSON-LD ausente em ${arq}`);
    const parsed = JSON.parse(jsonLdMatch[1]);
    assert.equal(parsed['@context'], 'https://schema.org');
    assert.ok(Array.isArray(parsed['@graph']) && parsed['@graph'].length >= 4, `@graph curto em ${arq}`);
    const temTipo = parsed['@graph'].some((n) => {
      const t = n['@type'];
      return Array.isArray(t) ? t.includes(tipoEsperado) : t === tipoEsperado;
    });
    assert.ok(temTipo, `Tipo Schema.org "${tipoEsperado}" ausente em ${arq}`);
    const temCrumb = parsed['@graph'].some((n) => n['@type'] === 'BreadcrumbList');
    assert.ok(temCrumb, `BreadcrumbList ausente em ${arq}`);

    // Imagens com width e height declarados para evitar CLS
    for (const m of html.matchAll(/<img\b([^>]*)>/gi)) {
      assert.ok(/\bwidth\s*=/i.test(m[1]) && /\bheight\s*=/i.test(m[1]), `<img> sem width/height em ${arq}: ${m[0].slice(0, 90)}`);
    }
  }

  // Também checar /olhares/agua/ que antes não tinha width/height
  const olharesHtml = readFileSync('dist/olhares/agua/index.html', 'utf8');
  for (const m of olharesHtml.matchAll(/<img\b([^>]*)>/gi)) {
    assert.ok(/\bwidth\s*=/i.test(m[1]) && /\bheight\s*=/i.test(m[1]), `<img> sem width/height em /olhares/agua/: ${m[0].slice(0, 90)}`);
  }

  // Território turístico oficial e vizinhas em /cidade/curitiba/
  const cwb = readFileSync('dist/cidade/curitiba/index.html', 'utf8');
  assert.ok(cwb.includes('data-territorio-oficial') && cwb.includes('Secretaria de Turismo do Paraná'), 'Território oficial ausente em /cidade/curitiba/');
  assert.ok(cwb.includes('Outras cidades em '), 'Ligações internas para cidades vizinhas do território ausentes');

  // ConferidoEm e rotas internas em /lugar/foz-cataratas-iguacu/
  const foz = readFileSync('dist/lugar/foz-cataratas-iguacu/index.html', 'utf8');
  assert.ok(foz.includes('data-conferido-em'), 'Bloco conferidoEm ausente em /lugar/foz-cataratas-iguacu/');
  assert.ok(foz.includes('data-rotas-lugar'), 'Ligações para rotas ausentes em /lugar/foz-cataratas-iguacu/');
});

test('Lapidação PR-L6: 100% das <img> em todo dist/**/*.html declaram width e height explícitos (zero CLS)', () => {
  const semDimensao = [];
  let totalHtml = 0;
  let totalImgs = 0;
  const visitar = (dir) => {
    for (const ent of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, ent.name);
      if (ent.isDirectory()) {
        visitar(p);
      } else if (ent.isFile() && ent.name.endsWith('.html')) {
        totalHtml++;
        const html = readFileSync(p, 'utf8');
        for (const m of html.matchAll(/<img\b([^>]*)>/gi)) {
          totalImgs++;
          if (!/\bwidth\s*=/i.test(m[1]) || !/\bheight\s*=/i.test(m[1])) {
            semDimensao.push(`${p}: ${m[0].slice(0, 100)}`);
          }
        }
      }
    }
  };
  visitar('dist');
  assert.ok(totalHtml >= 1000, `Esperadas >= 1000 páginas HTML em dist/, encontradas ${totalHtml}`);
  assert.ok(totalImgs >= 1000, `Esperadas >= 1000 tags <img> em dist/, encontradas ${totalImgs}`);
  assert.equal(semDimensao.length, 0, `Encontradas ${semDimensao.length} <img> sem width/height:\n${semDimensao.slice(0, 10).join('\n')}`);
});

test('Lapidação PR-L9: public/_headers cobre 100% dos diretórios de topo de dist/, sem X-Robots-Tag global, e respeita tetos por família de bundle', () => {
  const headers = readFileSync('public/_headers', 'utf8');
  assert.ok(!/X-Robots-Tag/i.test(headers), 'public/_headers nunca deve conter X-Robots-Tag global (isolado em functions/_middleware.js)');
  const dirsTopo = readdirSync('dist', { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
  for (const d of dirsTopo) {
    const coberto = headers.includes(`/${d}/*`) || headers.includes(`/${d}/`);
    assert.ok(coberto, `Diretório dist/${d}/ sem regra explícita de Cache-Control em public/_headers`);
  }

  // Tetos por família de chunk (prevenção de regressão de escala)
  const htmlCapa = readFileSync('dist/index.html', 'utf8');
  const cssCapa = [...htmlCapa.matchAll(/href="[^"]*\/assets\/([^"]+\.css)"/g)].map((m) => m[1]);
  let somaCssGz = 0;
  for (const arq of cssCapa) somaCssGz += gzipSync(readFileSync(`dist/assets/${arq}`)).length;
  assert.ok(somaCssGz <= 25 * 1024, `CSS inicial da capa passou de 25 KB gz (${(somaCssGz / 1024).toFixed(1)} KB)`);

  const assets = readdirSync('dist/assets');
  const maplibre = assets.find((a) => /^maplibre-.*\.js$/.test(a));
  assert.ok(maplibre, 'Chunk maplibre ausente em dist/assets');
  const mlGz = gzipSync(readFileSync(`dist/assets/${maplibre}`)).length;
  assert.ok(mlGz <= 320 * 1024, `Chunk maplibre passou de 320 KB gz (${(mlGz / 1024).toFixed(1)} KB)`);
});
