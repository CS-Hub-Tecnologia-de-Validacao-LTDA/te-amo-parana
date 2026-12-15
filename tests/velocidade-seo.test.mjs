// Testes unitários da Frente 10: conferidoEm, sitemap particionado (> 300 cidades), JSON-LD Place e divisão de eixos.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { formatarDataBr, textoConferidoEm } from '../src/lib/conferidoEm.ts';
import { gerarSitemaps } from '../scripts/sitemap.mjs';
import { jsonLdCidade } from '../scripts/seo-jsonld.mjs';
import { dividirEixosSeGrande } from '../scripts/dividir-eixos.mjs';
import { coletarUrlsSitemap } from '../scripts/indexnow.mjs';

test('Frente 10 (passo 10): textoConferidoEm formata data real e nunca inventa data quando ausente', () => {
  assert.equal(formatarDataBr('2026-12-14'), '14/12/2026');
  assert.equal(formatarDataBr('invalida'), '');
  assert.equal(textoConferidoEm({ conferidoEm: '2026-12-14' }), 'Conferido em 14/12/2026');
  assert.equal(textoConferidoEm({ conferidoEm: '2026-12-14', conferidoRef: 'PR #31' }), 'Conferido em 14/12/2026 (PR #31)');
  assert.equal(textoConferidoEm({}), 'Data de conferência não registrada');
  assert.equal(textoConferidoEm(null), 'Data de conferência não registrada');
});

test('Frente 10 (passo 9): gerarSitemaps particiona em sitemapindex quando rede > 300 cidades', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'te-amo-sm-'));
  try {
    const rotas = [
      '/',
      '/cidade/curitiba/',
      '/cidade/londrina/',
      '/lugar/foz-cataratas-iguacu/',
      '/passeios/serra-e-litoral/',
      '/eixo/eixo-1-porto-serra/',
      '/territorio/campos-gerais/',
      '/escola/',
    ];
    const res = gerarSitemaps({
      dominio: 'https://ncs.org.br/te-amo-parana',
      indexaveis: new Set(rotas),
      lastmod: '2026-12-15',
      totalCidades: 310,
      outDir: dir,
    });
    assert.equal(res.particionado, true);
    const idx = readFileSync(path.join(dir, 'sitemap.xml'), 'utf8');
    assert.ok(idx.includes('<sitemapindex'), 'Deve gerar sitemapindex acima de 300 cidades');
    for (const arq of ['sitemap-cidades.xml', 'sitemap-lugares.xml', 'sitemap-rotas.xml', 'sitemap-eixos.xml', 'sitemap-geral.xml']) {
      assert.ok(existsSync(path.join(dir, arq)), `Sub-sitemap ausente: ${arq}`);
      assert.ok(idx.includes(`/${arq}</loc>`), `Referência ausente no índice: ${arq}`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Frente 10 (passo 7): jsonLdCidade inclui Place/City com containedInPlace Paraná', () => {
  const obj = jsonLdCidade({
    cid: { nome: 'Ponta Grossa', territorio: 'Campos Gerais' },
    reg: { id: 'eixo-2-tropas-campos', nome: 'Eixo 2 · Tropas e Campos Gerais', nomeCurto: 'Eixo 2' },
    desc: 'Ponta Grossa (PR): pesquisas, lugares e rotas.',
    url: 'https://ncs.org.br/te-amo-parana/cidade/ponta-grossa/',
    locaisCidade: [{ id: 'pg-vila-velha', nome: 'Parque Estadual de Vila Velha' }],
  });
  const place = obj['@graph'].find((n) => Array.isArray(n['@type']) && n['@type'].includes('Place'));
  assert.ok(place, 'Entidade Place ausente no JSON-LD da cidade');
  assert.equal(place.name, 'Ponta Grossa');
  assert.equal(place.containedInPlace?.name, 'Paraná');
  assert.equal(place.containedInPlace?.containedInPlace?.name, 'Brasil');
});

test('Frente 10 (passo 2c): dividirEixosSeGrande particiona eixos-escola por eixo quando forçado ou > 2 MB', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'te-amo-eixos-'));
  try {
    const ler = (n) => JSON.parse(readFileSync(`src/data/${n}.json`, 'utf8'));
    const res = dividirEixosSeGrande({ ler, outDir: dir, forcar: true });
    assert.equal(res.dividido, true);
    assert.equal(res.arquivos.length, 9, `Esperado exatamente 9 arquivos (eixo-1..9.json), obtido ${res.arquivos.join(', ')}`);
    assert.ok(!existsSync(path.join(dir, 'dados/eixos/eixo-0.json')), 'Não deve gerar eixo-0.json');
    assert.ok(existsSync(path.join(dir, 'dados/eixos/eixo-1.json')));
    let soma = 0;
    for (let i = 1; i <= 9; i++) {
      const m = JSON.parse(readFileSync(path.join(dir, `dados/eixos/eixo-${i}.json`), 'utf8'));
      for (const lista of Object.values(m)) soma += lista.length;
    }
    const orig = ler('eixos-escola');
    const totalOrig = Object.values(orig.porCidade).reduce((s, l) => s + l.length, 0);
    assert.equal(soma, totalOrig, 'Conservação 1:1 dos estudos nos 9 arquivos de eixo');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('H4: indexnow.mjs expande sitemapindex para URLs HTML canônicas e exclui arquivos .xml', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'te-amo-idxnow-'));
  try {
    gerarSitemaps({
      dominio: 'https://ncs.org.br/te-amo-parana',
      indexaveis: new Set(['/', '/cidade/curitiba/', '/lugar/foz-cataratas-iguacu/', '/passeios/serra-e-litoral/']),
      lastmod: '2026-12-15',
      totalCidades: 310,
      outDir: dir,
    });
    const urls = coletarUrlsSitemap(dir);
    assert.equal(urls.length, 4);
    assert.ok(urls.every((u) => !u.endsWith('.xml')), 'IndexNow não pode enviar arquivos .xml');
    assert.ok(urls.includes('https://ncs.org.br/te-amo-parana/cidade/curitiba/'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
