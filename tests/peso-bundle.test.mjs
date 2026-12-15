// Testes pós-build da Frente 10: peso de bundles/JSON (<= 300 KB gz), zero MapLibre em SSG, width/height em imagens e JSON-LD em 10 páginas.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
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

  // Índice de busca dist/busca.json abaixo de 300 KB gz
  const buscaGz = gzipSync(readFileSync('dist/busca.json')).length;
  assert.ok(buscaGz <= LIMITE_INICIAL_GZ, `dist/busca.json passou de 300 KB gz (${(buscaGz / 1024).toFixed(1)} KB)`);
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
