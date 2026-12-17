// Testes unitários da Frente 10: conferidoEm, sitemap particionado (> 300 cidades), JSON-LD Place e divisão de eixos.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { formatarDataBr, textoConferidoEm } from '../src/lib/conferidoEm.ts';
import { gerarSitemaps } from '../scripts/sitemap.mjs';
import { jsonLdCidade } from '../scripts/seo-jsonld.mjs';
import { dividirDetalhesPorEixo, dividirEixosSeGrande } from '../scripts/dividir-eixos.mjs';
import { coletarUrlsSitemap } from '../scripts/indexnow.mjs';
import { carregarFalhasAnteriores, coletarLinks, csvCell, intercalarPorHost, parseCsvLine, testarUrl } from '../scripts/conferir-links.mjs';
import {
  analisarQualidade,
  classificarLinkRuim,
  detectarGeneroAdivinhado,
  executarConferenciaQualidade,
  pareceAreaTecnicaCnpq,
} from '../scripts/conferir-qualidade.mjs';

test('Frente 10 (passo 10): textoConferidoEm formata data real e nunca inventa data quando ausente', () => {
  assert.equal(formatarDataBr('2026-12-14'), '14/12/2026');
  assert.equal(formatarDataBr('invalida'), '');
  assert.equal(textoConferidoEm({ conferidoEm: '2026-12-14' }), 'Revisado por agente em 14/12/2026');
  assert.equal(textoConferidoEm({ conferidoEm: '2026-12-14', conferidoRef: 'PR #31' }), 'Revisado por agente em 14/12/2026 (PR #31)');
  assert.equal(textoConferidoEm({}), 'Revisado por agente, sem data registrada');
  assert.equal(textoConferidoEm(null), 'Revisado por agente, sem data registrada');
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
    const totalOrig =
      Object.values(orig.porCidade).reduce((s, l) => s + l.length, 0) +
      Object.values(orig.porRecorte || {}).reduce((s, r) => s + (r.itens || []).length, 0);
    assert.equal(soma, totalOrig, 'Conservação 1:1 dos estudos nos 9 arquivos de eixo');

    const resDet = dividirDetalhesPorEixo({ ler, outDir: dir });
    assert.equal(resDet.arquivos.length, 9, 'Esperados 9 arquivos de detalhes por eixo');
    let somaDet = 0;
    for (let i = 1; i <= 9; i++) {
      const m = JSON.parse(readFileSync(path.join(dir, `dados/detalhes/eixo-${i}.json`), 'utf8'));
      somaDet += Object.keys(m).length;
    }
    assert.equal(somaDet, ler('atrativos').length, 'Conservação 1:1 dos detalhes nos 9 arquivos de eixo');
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

test('H7: conferir-links.mjs exporta helpers testáveis offline (CSV com vírgula na URL, campos XR/festas e fallback HTTP 405/416)', async () => {
  // 1. Round-trip RFC 4180 com vírgula e aspas dentro da URL (ex.: fotos.json:32)
  const urlComVirgula = 'https://commons.wikimedia.org/wiki/File:Curitiba,_Parana_"Centro".jpg';
  const linha = [urlComVirgula, 404, 'Not Found', 'nao', 'fotos.json:$.fotos[32].origem'].map(csvCell).join(',');
  assert.deepEqual(parseCsvLine(linha), [urlComVirgula, '404', 'Not Found', 'nao', 'fotos.json:$.fotos[32].origem']);

  // 2. carregarFalhasAnteriores preserva integralmente URLs contendo vírgula
  const dir = mkdtempSync(path.join(tmpdir(), 'te-amo-links-'));
  try {
    writeFileSync(path.join(dir, '2026-12-10.csv'), `url,status,erro,reincidente_2x,origens\n${linha}\n`, 'utf8');
    const prev = carregarFalhasAnteriores(dir, '2026-12-15.csv');
    assert.ok(prev.has(urlComVirgula), 'carregarFalhasAnteriores deve recuperar URL com vírgula via parser RFC 4180');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }

  // 3. coletarLinks inclui campos XR (panoramaUrl*, origemUrl), linkTeAmoLondrina e edicao.fonte
  const encontrados = coletarLinks('src/data');
  const origensFlat = [...encontrados.values()].flat();
  assert.ok(origensFlat.some((o) => o.includes('pontos-xr.json') && o.endsWith('.panoramaUrl')), 'coletarLinks deve incluir panoramaUrl');
  assert.ok(origensFlat.some((o) => o.includes('pontos-xr.json') && o.endsWith('.panoramaUrlMobile')), 'coletarLinks deve incluir panoramaUrlMobile');
  assert.ok(origensFlat.some((o) => o.includes('pontos-xr.json') && o.endsWith('.origemUrl')), 'coletarLinks deve incluir origemUrl');
  assert.ok(origensFlat.some((o) => o.includes('atrativos.json') && o.endsWith('.linkTeAmoLondrina')), 'coletarLinks deve incluir linkTeAmoLondrina');

  // 4. testarUrl faz fallback HEAD 405 -> GET Range 416 -> GET completo 200
  const chamadas = [];
  const fakeFetch = async (_url, opts) => {
    chamadas.push({ method: opts.method, range: opts.headers?.Range || '' });
    if (opts.method === 'HEAD') return { status: 405, body: { cancel: async () => {} } };
    if (opts.headers?.Range) return { status: 416, body: { cancel: async () => {} } };
    return { status: 200, body: { cancel: async () => {} } };
  };
  const r = await testarUrl('https://ncs.org.br/te-amo-parana/', fakeFetch);
  assert.equal(r.ok, true);
  assert.equal(r.status, 200);
  assert.equal(chamadas.length, 3);
  assert.equal(chamadas[0].method, 'HEAD');
  assert.equal(chamadas[1].range, 'bytes=0-0');
  assert.equal(chamadas[2].range, '');
});

test('Frente 13 (passo 1): conferir-qualidade.mjs gera 10 CSVs e resumo offline sem falsos positivos em /Busca/Download e VuFind', () => {
  assert.equal(classificarLinkRuim('https://biblioteca.sophia.com.br/terminalri/9566/Busca/Download?codigoArquivo=1505&tipoMidia=0'), null);
  assert.equal(classificarLinkRuim('https://sidalc.net/search/Record/cat-unco-ar-30536/Holdings'), null);
  assert.equal(classificarLinkRuim('https://dostracos.wordpress.com/'), null);
  assert.match(classificarLinkRuim('https://www3.unicentro.br/ppgh/dissertacoes/') || '', /lista/);
  assert.match(classificarLinkRuim('https://museu.sjp.pr.gov.br/publicacoes/') || '', /lista/);
  assert.match(classificarLinkRuim('https://exemplo.org/') || '', /raiz/);
  assert.equal(classificarLinkRuim(''), 'sem link');
  assert.deepEqual(detectarGeneroAdivinhado('Como a autora aponta e as autoras reforçam'), ['a autora', 'as autoras']);

  const { resumo } = analisarQualidade({ dataDir: 'src/data' });
  assert.equal(resumo.cidadesRede, 328);
  assert.equal(resumo.nresDistintosLimpos, 32);
  assert.equal(resumo.cidadesPrincipaisUmaPesquisa, 0);
  assert.equal(resumo.cidadesPrincipaisUmaPesquisaPropria, 0);
  assert.equal(resumo.cidadesFinasSemReservaRegional, 0);
  assert.equal(resumo.cidadesAulaNaoPesquisa, 0, 'P18.2: toda cidade da rede abre a aula com pesquisa pertinente (não IBGE/coleta)');
  assert.equal(resumo.obras, 1862);

  const dir = mkdtempSync(path.join(tmpdir(), 'te-amo-qual-'));
  try {
    const outCsvDir = path.join(dir, 'csvs');
    const outMed = path.join(dir, 'qualidade.md');
    executarConferenciaQualidade({ dataDir: 'src/data', dataIso: '2026-12-15', outCsvDir, outMedicaoPath: outMed });
    assert.ok(existsSync(path.join(outCsvDir, '01-cidades-principais-finas.csv')));
    assert.ok(existsSync(path.join(outCsvDir, 'cidades-uma-pesquisa.csv')));
    assert.ok(existsSync(path.join(outCsvDir, 'pertinencia-candidatos.csv')));
    assert.ok(existsSync(path.join(outCsvDir, '08-cidades-regionais.csv')));
    assert.ok(existsSync(path.join(outCsvDir, '09-principais-uma-pesquisa-lugar.csv')));
    const md = readFileSync(outMed, 'utf8');
    assert.ok(md.includes('Medição de Qualidade dos Dados · 2026-12-15'));
    assert.ok(md.includes('cidades-uma-pesquisa.csv'));
    assert.ok(md.includes('pertinencia-candidatos.csv'));
    assert.ok(md.includes('cidadesAulaNaoPesquisa'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Lapidação PR-L9: pareceAreaTecnicaCnpq sem falso positivo em "suas" + radicais completos e intercalarPorHost round-robin', () => {
  // "suas" em minúsculo (pronome possessivo) nunca deve disparar; sigla SUAS (maiúscula) dispara
  assert.equal(pareceAreaTecnicaCnpq({ cr: 'História de Curitiba e suas memórias urbanas (2019). UFPR.' }), false);
  assert.equal(pareceAreaTecnicaCnpq({ cr: 'Gestão do SUAS no município (2022). UEL.' }), true);
  // Radicais sem \b truncando palavras reais em português
  assert.equal(pareceAreaTecnicaCnpq({ cr: 'Composição florística de fragmento florestal (2018). UEPG.' }), true);
  assert.equal(pareceAreaTecnicaCnpq({ cr: 'Descarte de medicamentos na farmácia básica (2021). UNIOESTE.' }), true);
  assert.equal(pareceAreaTecnicaCnpq({ cr: 'Estudo epidemiológico local (2020). UEM.' }), true);

  // Round-robin por hostname evita rajadas consecutivas no mesmo domínio universitário
  const intercalados = intercalarPorHost([
    ['https://a.edu.br/1', ['x']],
    ['https://a.edu.br/2', ['x']],
    ['https://a.edu.br/3', ['x']],
    ['https://b.edu.br/1', ['x']],
    ['https://b.edu.br/2', ['x']],
    ['https://c.edu.br/1', ['x']],
  ]);
  const hosts = intercalados.map(([u]) => new URL(u).hostname);
  assert.deepEqual(hosts.slice(0, 3), ['a.edu.br', 'b.edu.br', 'c.edu.br']);
  assert.equal(intercalados.length, 6);
});
