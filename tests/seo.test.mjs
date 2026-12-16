import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import {
  DEFINICAO_PESQUISA_REGIONAL,
  DEFINICAO_PESQUISA_REGIONAL_EN,
  DEFINICAO_PESQUISA_REGIONAL_ES,
  avisoSegundoNivelTexto,
} from '../src/lib/segundoNivel.ts';
import { descricaoCapaCurta } from '../scripts/seo-jsonld.mjs';
import { onRequest as middlewareOnRequest } from '../functions/_middleware.js';
import { CIDADES_EM_PESQUISA_SLUGS } from '../functions/cidades-em-pesquisa-slugs.js';
import { cidadeSlug } from '../scripts/bussola.mjs';
import { parseCsvLine } from '../scripts/conferir-links.mjs';
import { normalizarUrlConf } from '../scripts/sincronizar-conf.mjs';

const SITE = 'https://ncs.org.br/te-amo-parana';
const fotos = JSON.parse(readFileSync('src/data/fotos.json', 'utf8')).fotos;
const atrativos = JSON.parse(readFileSync('src/data/atrativos.json', 'utf8'));
const redeParana = JSON.parse(readFileSync('src/data/rede-parana.json', 'utf8'));

test('sitemap.xml contém apenas páginas SSG ricas e canônicas sob ncs.org.br/te-amo-parana/', () => {
  assert.ok(existsSync('dist/sitemap.xml'), 'dist/sitemap.xml ausente (execute pnpm build antes)');
  const xml = readFileSync('dist/sitemap.xml', 'utf8');
  let locs = [];
  if (xml.includes('<sitemapindex')) {
    const subs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
    assert.ok(subs.length >= 4, 'sitemapindex deve apontar para os sub-sitemaps por tipo');
    for (const sub of subs) {
      assert.ok(sub.startsWith(SITE + '/'), `Sub-sitemap fora do domínio: ${sub}`);
      const subArq = `dist${sub.slice(SITE.length)}`;
      assert.ok(existsSync(subArq), `Sub-sitemap ausente em disco: ${subArq}`);
      const subXml = readFileSync(subArq, 'utf8');
      locs.push(...[...subXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]));
    }
  } else {
    locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  }
  // Teto dinâmico acompanha o crescimento de cidades da rede + lugares mapeados + rotas/hubs/EN/ES
  const tetoUrls = redeParana.cidades.length + atrativos.length + 550;
  assert.ok(locs.length >= 430, `Esperado >= 430 URLs indexáveis, obtido ${locs.length}`);
  assert.ok(locs.length <= tetoUrls, `Cidades vazias da bússola podem estar vazando no sitemap (${locs.length} > teto ${tetoUrls})`);
  assert.equal(new Set(locs).size, locs.length, 'URLs duplicadas no sitemap.xml');

  const unesc = s => s.replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>');

  for (const loc of locs) {
    assert.ok(loc.startsWith(SITE + '/'), `URL fora do domínio canônico: ${loc}`);
    assert.ok(!loc.includes('/foto/'), `Stub /foto/ não deve estar no sitemap.xml: ${loc}`);
    assert.ok(!loc.includes('/roteiro/'), `Rota 301 /roteiro/ não deve estar no sitemap.xml: ${loc}`);
    const rel = loc.slice(SITE.length);
    const arquivo = rel === '/' ? 'dist/index.html' : `dist${rel}index.html`;
    assert.ok(existsSync(arquivo), `Arquivo HTML ausente para ${loc}: ${arquivo}`);
    const html = readFileSync(arquivo, 'utf8');

    assert.ok(html.includes(`<link rel="canonical" href="${loc}"`), `Canonical ausente ou divergente em ${loc}`);
    if (rel.startsWith('/en/')) {
      assert.ok(html.includes('<html lang="en"'), `lang="en" ausente em ${loc}`);
      assert.ok(html.includes(`<link rel="alternate" hreflang="en" href="${loc}"`), `hreflang="en" ausente em ${loc}`);
      assert.ok(html.includes('hreflang="pt-BR"'), `hreflang="pt-BR" recíproco ausente em ${loc}`);
    } else if (rel.startsWith('/es/')) {
      assert.ok(html.includes('<html lang="es"'), `lang="es" ausente em ${loc}`);
      assert.ok(html.includes(`<link rel="alternate" hreflang="es" href="${loc}"`), `hreflang="es" ausente em ${loc}`);
      assert.ok(html.includes('hreflang="pt-BR"'), `hreflang="pt-BR" recíproco ausente em ${loc}`);
    } else {
      assert.ok(html.includes(`<link rel="alternate" hreflang="pt-BR" href="${loc}"`), `hreflang ausente em ${loc}`);
    }
    assert.ok(!html.includes('name="robots" content="noindex'), `Página indexável com noindex: ${loc}`);
    assert.ok(!html.includes('teamoparana.com.br'), `Domínio antigo vazando em ${loc}`);
    assert.ok(!html.includes('teamolondrina.com.br'), `Domínio antigo de Londrina vazando em ${loc}`);

    // /aplicativo/ e /aplicativo/privacidade/ são páginas institucionais estáticas: validar skip link e x-default
    if (rel.startsWith('/aplicativo/')) {
      assert.ok(html.includes('pular-conteudo'), `Link pular para o conteúdo ausente em ${loc}`);
      assert.ok(html.includes('hreflang="x-default"'), `hreflang="x-default" ausente em ${loc}`);
      continue;
    }

    const title = unesc(html.match(/<title>([^<]+)<\/title>/)?.[1] || '');
    assert.ok(title.length >= 10 && title.length <= 60, `Title fora de 10..60 chars (${title.length}) em ${loc}: "${title}"`);

    const desc = unesc(html.match(/<meta name="description" content="([^"]+)"/)?.[1] || '');
    assert.ok(desc.length >= 80 && desc.length <= 165, `Description fora de 80..165 chars (${desc.length}) em ${loc}: "${desc}"`);

    const h1s = html.match(/<h1\b/g) || [];
    assert.equal(h1s.length, 1, `Esperado exatamente 1 <h1> em ${loc}, encontrado ${h1s.length}`);

    const mains = html.match(/<main\b/g) || [];
    assert.equal(mains.length, 1, `Esperado exatamente 1 <main> em ${loc}, encontrado ${mains.length}`);

    assert.ok(html.includes('pular-conteudo'), `Link pular para o conteúdo ausente em ${loc}`);
    assert.ok(html.includes('barra-a11y'), `Barra de acessibilidade ausente em ${loc}`);

    for (const imgTag of html.matchAll(/<img\b([^>]*)>/gi)) {
      assert.ok(/\balt\s*=/i.test(imgTag[1]), `Imagem sem alt em ${loc}: ${imgTag[0].slice(0, 80)}`);
    }

    const jsonLdMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(jsonLdMatch, `JSON-LD ausente em ${loc}`);
    const parsed = JSON.parse(jsonLdMatch[1]);
    assert.equal(parsed['@context'], 'https://schema.org');
    assert.ok(Array.isArray(parsed['@graph']) && parsed['@graph'].length >= 3, `JSON-LD @graph incompleto em ${loc}`);

    assert.ok(
      html.includes('Nossa Comunidade Sustentável') && html.includes('https://ncs.org.br/'),
      `Atribuição institucional à NCS ausente em ${loc}`,
    );
  }
});

test('sitemap-imagens.xml cobre 100% das 171 fotos abertas com licença e URL canônica', () => {
  const xml = readFileSync('dist/sitemap-imagens.xml', 'utf8');
  const locs = [...xml.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map(m => m[1]);
  assert.equal(locs.length, fotos.length, `Esperado ${fotos.length} fotos no sitemap-imagens.xml, encontrado ${locs.length}`);
  for (const f of fotos) {
    assert.ok(xml.includes(`<image:loc>${SITE}/${f.arquivo}</image:loc>`), `Foto ausente no sitemap-imagens.xml: ${f.id}`);
  }
});

test('ética modoLeitura: ZERO GeoCoordinates e ZERO CTA de GPS em todos os lugares de leitura (PT, EN e ES)', () => {
  const reservados = atrativos.filter(a => a.modoLeitura || /restrito/i.test(a.acesso));
  assert.ok(reservados.length >= 20, `Esperados >= 20 registros modoLeitura, encontrados ${reservados.length}`);
  for (const a of reservados) {
    const html = readFileSync(`dist/lugar/${a.id}/index.html`, 'utf8');
    assert.ok(!html.includes('"GeoCoordinates"'), `GeoCoordinates vazou em registro modoLeitura: ${a.id}`);
    assert.ok(!html.includes('data-gps-cta'), `CTA de GPS vazou em registro modoLeitura: ${a.id}`);
    for (const lang of ['en', 'es']) {
      const arqLang = `dist/${lang}/lugar/${a.id}/index.html`;
      if (existsSync(arqLang)) {
        const htmlLang = readFileSync(arqLang, 'utf8');
        assert.ok(!htmlLang.includes('"GeoCoordinates"'), `GeoCoordinates vazou em /${lang}/lugar/${a.id}/`);
        assert.ok(!htmlLang.includes('data-gps-cta'), `CTA de GPS vazou em /${lang}/lugar/${a.id}/`);
      }
    }
  }
});

test('proteção anti-doorway na bússola, /foto/ com noindex+canonical e /roteiro/ via 301', () => {
  // Município sem lugar visitável na rede (Abatiá) existe na UI mas recebe noindex
  const abatia = readFileSync('dist/bussola/abatia/index.html', 'utf8');
  assert.ok(abatia.includes('name="robots" content="noindex, follow"'), 'Município sem visitas deve ter noindex');

  const amostraFoto = fotos[0];
  const htmlFoto = readFileSync(`dist/foto/${amostraFoto.id}/index.html`, 'utf8');
  assert.ok(htmlFoto.includes('name="robots" content="noindex, follow"'));
  assert.ok(htmlFoto.includes(`rel="canonical" href="${SITE}/lugar/${amostraFoto.espaco}/"`));

  assert.ok(!existsSync('dist/roteiro'), 'dist/roteiro não deve existir para permitir 301 em _redirects');
  const redirects = readFileSync('dist/_redirects', 'utf8');
  assert.ok(redirects.includes('/roteiro/:id /te-amo-parana/passeios/:id/ 301'));
});

test('hubs estaduais (328 cidades sob D21 + P18.2, 9 eixos, 18 territórios, escola, agenda-2030, sobre), robots.txt e llms.txt presentes', () => {
  assert.equal(redeParana.cidades.length, 328);
  assert.equal(redeParana.territorios.length, 18);
  for (const p of ['/cidade/curitiba/', '/cidade/foz-do-iguacu/', '/cidade/londrina/', '/cidades-em-pesquisa/', '/eixo/eixo-1-porto-serra/', '/territorio/campos-gerais/', '/escola/', '/festas/', '/agenda-2030/', '/sobre/', '/acessibilidade/', '/como-citar/', '/errata/', '/aula/passeio/']) {
    assert.ok(existsSync(`dist${p}index.html`), `Hub ausente: ${p}`);
  }
  const festasHtml = readFileSync('dist/festas/index.html', 'utf8');
  assert.ok(festasHtml.includes('data-festas') && festasHtml.includes('data-festas-mes') && festasHtml.includes('data-festas-territorio'), 'Filtros ausentes em /festas/');
  const colomboHtml = readFileSync('dist/cidade/colombo/index.html', 'utf8');
  assert.ok(colomboHtml.includes('data-festas-cidade'), 'Bloco Festas da cidade ausente em /cidade/colombo/');

  const robots = readFileSync('dist/robots.txt', 'utf8');
  assert.ok(robots.includes(`Sitemap: ${SITE}/sitemap.xml`));
  assert.ok(robots.includes(`Sitemap: ${SITE}/sitemap-imagens.xml`));

  const llms = readFileSync('dist/llms.txt', 'utf8');
  assert.ok(llms.includes('Nossa Comunidade Sustentável (NCS)') && llms.includes(`${SITE}/escola/`));
  const cidadesMapaAtr = new Set(atrativos.map((a) => a.cidade)).size;
  assert.ok(llms.includes(`${cidadesMapaAtr} cidades no mapa`), 'llms.txt deve qualificar cidades no mapa');
  assert.ok(llms.includes(`${redeParana.resumo.cidadesNoMapa} na rede com lugares no mapa`), 'llms.txt deve qualificar cidades na rede com lugares no mapa');
  assert.ok(llms.includes(DEFINICAO_PESQUISA_REGIONAL), 'llms.txt deve incluir DEFINICAO_PESQUISA_REGIONAL');
  const llmsFull = readFileSync('dist/llms-full.txt', 'utf8');
  assert.ok(llmsFull.includes('57.498.583/0001-40') && llmsFull.includes(`${SITE}/cidade/curitiba/`));
  assert.ok(llmsFull.includes(DEFINICAO_PESQUISA_REGIONAL), 'llms-full.txt deve incluir DEFINICAO_PESQUISA_REGIONAL');

  // Frase única de pesquisa regional em /sobre/, /escola/, /dados/, /en/sobre/ e /es/sobre/
  for (const pag of ['dist/sobre/index.html', 'dist/escola/index.html', 'dist/dados/index.html']) {
    const html = readFileSync(pag, 'utf8');
    assert.ok(html.includes(DEFINICAO_PESQUISA_REGIONAL), `DEFINICAO_PESQUISA_REGIONAL ausente em ${pag}`);
  }
  assert.ok(readFileSync('dist/en/sobre/index.html', 'utf8').includes(DEFINICAO_PESQUISA_REGIONAL_EN), 'DEFINICAO_PESQUISA_REGIONAL_EN ausente em /en/sobre/');
  assert.ok(readFileSync('dist/es/sobre/index.html', 'utf8').includes(DEFINICAO_PESQUISA_REGIONAL_ES), 'DEFINICAO_PESQUISA_REGIONAL_ES ausente em /es/sobre/');

  const headers = readFileSync('dist/_headers', 'utf8');
  assert.ok(!headers.includes('X-Robots-Tag: noindex'), 'public/_headers não deve ter X-Robots-Tag global (movido para functions/_middleware.js em *.pages.dev)');
  assert.ok(!headers.includes('no-store'), 'public/_headers não deve usar no-store em / (bloqueia bfcache)');
  for (const rotaHeader of ['/como-citar/*', '/errata/*', '/dados/versoes.json', '/llms.txt', '/llms-full.txt']) {
    assert.ok(headers.includes(rotaHeader), `Cache-Control ausente em public/_headers para ${rotaHeader}`);
  }
  assert.ok(existsSync('dist/busca.json'), 'Índice dist/busca.json deve ser gerado no build');

  // Cidades no segundo nível (pesquisa regional) exibem aviso único, factual (0 vs 1 própria) e sem duplicação da definição fixa (13c P7)
  const eixos = JSON.parse(readFileSync('src/data/eixos-escola.json', 'utf8'));
  for (const c of redeParana.cidades.filter((x) => x.nivel === 'regional')) {
    const slug = c.nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
    const html = readFileSync(`dist/cidade/${slug}/index.html`, 'utf8');
    const qtdProprias = (eixos.porCidade[c.nome] || []).filter(
      (it) => (it.s === 'pronto' || it.s === 'restricao') && it.tipo === 'pesquisa' && it.escopo === 'municipio' && it.pertinencia !== 'coleta',
    ).length;
    const avisoEsperado = avisoSegundoNivelTexto(c.nome, qtdProprias);
    const htmlDecod = html.replaceAll('&#39;', "'");
    assert.ok(htmlDecod.includes('a região nas pesquisas'), `Título regional ausente em ${c.nome}`);
    assert.ok(htmlDecod.includes(avisoEsperado), `Aviso regional factual ausente em ${c.nome} (qtdProprias=${qtdProprias})`);
    assert.equal(htmlDecod.split(avisoEsperado).length - 1, 1, `Aviso regional duplicado em ${c.nome}`);
    assert.ok(!html.includes(DEFINICAO_PESQUISA_REGIONAL), `Definição fixa repetida junto ao aviso da cidade em ${c.nome} (P7)`);
  }

  // Frente 09: toda rota tem SVG de mapa estático + QR e toda cidade tem botão de impressão + QR
  const roteiros = JSON.parse(readFileSync('src/data/roteiros.json', 'utf8'));
  for (const r of roteiros) {
    const html = readFileSync(`dist/passeios/${r.id}/index.html`, 'utf8');
    assert.ok(html.includes('data-mapa-impressao') && html.includes('mapa-estatico-svg'), `Mapa SVG estático ausente na rota ${r.id}`);
    assert.ok(html.includes('bil-papel') && html.includes('<svg'), `QR SVG ausente na rota ${r.id}`);
    assert.ok(html.includes('bil-ficha-print'), `Bloco de ficha para impressão ausente na rota ${r.id}`);
  }
  for (const slugCidade of ['curitiba', 'foz-do-iguacu', 'londrina']) {
    const html = readFileSync(`dist/cidade/${slugCidade}/index.html`, 'utf8');
    assert.ok(html.includes('data-imprimir-cidade'), `Botão de impressão ausente em /cidade/${slugCidade}/`);
    assert.ok(html.includes('data-qr-cidade') && html.includes('hub-qr-svg'), `QR SVG ausente em /cidade/${slugCidade}/`);
    assert.ok(html.includes('data-mapa-turismo'), `Selo Mapa do Turismo 2026 ausente em /cidade/${slugCidade}/`);
  }

  // Frente 02 + 13c P6: linhas temáticas canônicas (zero parênteses/compostos livres), bloco "Para levar a turma" e sequência de leitura do eixo
  const maripa = readFileSync('dist/cidade/maripa/index.html', 'utf8');
  assert.ok(maripa.includes('data-linhas-tematicas'), 'Linhas temáticas ausentes em /cidade/maripa/');
  assert.ok(maripa.includes('data-para-levar-turma'), 'Bloco Para levar a turma ausente em /cidade/maripa/');
  for (const cid of redeParana.cidades) {
    const slug = cid.nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const htmlCid = readFileSync(`dist/cidade/${slug}/index.html`, 'utf8');
    const secLinhas = /<section data-linhas-tematicas[\s\S]*?<\/section>/.exec(htmlCid)?.[0] || '';
    for (const m of secLinhas.matchAll(/<a[^>]*>([^<]+)<\/a>/g)) {
      const rotuloSemContagem = m[1].replace(/\s*\(\d+\)\s*$/, '').trim();
      assert.ok(
        !/[();+]/.test(rotuloSemContagem),
        `Linha temática suja em /cidade/${slug}/ (13c P6): "${m[1]}"`,
      );
    }
  }
  const eixo6 = readFileSync('dist/eixo/eixo-6-oeste-fronteira/index.html', 'utf8');
  assert.ok(eixo6.includes('data-sequencia-leitura'), 'Sequência de leitura ausente em /eixo/eixo-6-oeste-fronteira/');
  assert.ok(eixo6.includes('data-recorte-regional'), 'Recorte regional Oeste do Paraná ausente em /eixo/eixo-6-oeste-fronteira/');

  // Frente 03: /quem-ajuda/, NRE em cidades, "Sugerir correção", crédito confirmadoPor e Turismo na Escola em /escola/
  assert.ok(existsSync('dist/quem-ajuda/index.html'), 'Página /quem-ajuda/ ausente');
  const quemAjuda = readFileSync('dist/quem-ajuda/index.html', 'utf8');
  assert.ok(quemAjuda.includes('Museu do Milênio'), 'Confirmação real ausente em /quem-ajuda/');
  assert.ok(!/\bparceria\b/i.test(quemAjuda), 'Página /quem-ajuda/ não pode usar a palavra parceria (Regra 12)');
  const milenio = readFileSync('dist/lugar/pru-museu-do-milenio/index.html', 'utf8');
  assert.ok(milenio.includes('data-confirmado-por') && milenio.includes('Informação confirmada por'), 'Crédito confirmadoPor ausente em pru-museu-do-milenio');
  assert.ok(milenio.includes('data-sugerir-correcao') && milenio.includes('mailto:contato@ncs.org.br'), 'Link Sugerir correção ausente em pru-museu-do-milenio');
  const londrinaHub = readFileSync('dist/cidade/londrina/index.html', 'utf8');
  assert.ok(londrinaHub.includes('data-nre-cidade') && londrinaHub.includes('NRE Londrina'), 'NRE ausente em /cidade/londrina/');
  assert.ok(londrinaHub.includes('data-sugerir-correcao'), 'Link Sugerir correção ausente em /cidade/londrina/');
  const escolaHub = readFileSync('dist/escola/index.html', 'utf8');
  assert.ok(escolaHub.includes('data-turismo-na-escola') && escolaHub.includes('12.550/2026'), 'Bloco complementar Turismo na Escola ausente em /escola/');

  // Frente 05: /en/ e /es/ com hreflang recíproco, aviso transparente e seletor condicional só nas traduzidas
  const enHome = readFileSync('dist/en/index.html', 'utf8');
  const esHome = readFileSync('dist/es/index.html', 'utf8');
  assert.ok(enHome.includes('<html lang="en"') && enHome.includes('data-aviso-traducao') && enHome.includes('data-seletor-idioma'));
  assert.ok(esHome.includes('<html lang="es"') && esHome.includes('data-aviso-traducao') && esHome.includes('data-seletor-idioma'));
  const enFoz = readFileSync('dist/en/lugar/foz-cataratas-iguacu/index.html', 'utf8');
  const ptFoz = readFileSync('dist/lugar/foz-cataratas-iguacu/index.html', 'utf8');
  assert.ok(enFoz.includes(`hreflang="pt-BR" href="${SITE}/lugar/foz-cataratas-iguacu/"`));
  assert.ok(ptFoz.includes(`hreflang="en" href="${SITE}/en/lugar/foz-cataratas-iguacu/"`));
  assert.ok(ptFoz.includes(`hreflang="es" href="${SITE}/es/lugar/foz-cataratas-iguacu/"`));
  assert.ok(ptFoz.includes('data-seletor-idioma'), 'Seletor de idioma ausente em ficha traduzida PT');
  assert.ok(!escolaHub.includes('data-seletor-idioma'), 'Seletor de idioma não deve aparecer em página sem tradução (/escola/)');

  // H1: zero handlers inline on*= em /festas/ e zero coords/mapaUrl de modoLeitura no bundle cliente e busca.json
  const festasCspHtml = readFileSync('dist/festas/index.html', 'utf8');
  assert.ok(!/\son[a-z]+\s*=/i.test(festasCspHtml), 'dist/festas/index.html não pode conter handler inline on*= (CSP)');
  const buscaJson = JSON.parse(readFileSync('dist/busca.json', 'utf8'));
  const idsLeitura = new Set(atrativos.filter((a) => Boolean(a.modoLeitura) || /restrito/i.test(a.acesso || '')).map((a) => a.id));
  for (const it of buscaJson.itens || []) {
    if (it.tipo === 'lugar' && it.mapaUrl) {
      const m = /\?lugar=([^&]+)/.exec(it.mapaUrl);
      if (m) assert.ok(!idsLeitura.has(m[1]), `Regra 7: busca.json expôs mapaUrl para modoLeitura ${m[1]}`);
    }
  }
  const chunkCatalogo = readdirSync('dist/assets').find((f) => /^catalogo-atrativos-.*\.js$/.test(f));
  assert.ok(chunkCatalogo, 'Chunk catalogo-atrativos não encontrado em dist/assets');
  const txtCatalogo = readFileSync(`dist/assets/${chunkCatalogo}`, 'utf8');
  assert.ok(!txtCatalogo.includes('Rua Rio Palmital, s/n'), 'Regra 7: endereço restrito vazou em catalogo-atrativos');

  // H5: paridade /en/ e /es/, og:locale, título sem marca duplicada, sem <div> dentro de <span>
  assert.ok(enHome.includes('property="og:locale" content="en_US"') && enHome.includes('property="og:type" content="website"'), 'og:locale/og:type de /en/ ausentes');
  assert.ok(esHome.includes('property="og:locale" content="es_ES"') && esHome.includes('property="og:type" content="website"'), 'og:locale/og:type de /es/ ausentes');
  assert.ok(esHome.includes('aria-label="Tamaño de fuente"'), 'Rótulo de acessibilidade em /es/ deve estar em espanhol');
  const enTitle = enHome.match(/<title>([^<]+)<\/title>/)?.[1] || '';
  assert.equal((enTitle.match(/Te Amo Paraná/g) || []).length, 1, `Marca duplicada no <title> de /en/: ${enTitle}`);
  assert.ok(!enFoz.includes('Foz do Iguaçu — Foz do Iguaçu'), 'Cidade duplicada no endereço em /en/lugar/foz-cataratas-iguacu/');
  assert.ok(!festasCspHtml.includes('<div class="hub-festa-aviso">'), 'Aviso de festa deve usar <span> em vez de <div> dentro de <span>');

  // PR-L2: zero vazamento de obras nc:true em páginas EN/ES de lugares comerciais + alertas situacaoConferencia e acessibilidade
  const urlsNc = new Set();
  for (const lista of Object.values(eixos.porCidade || {})) {
    for (const it of lista) if (it.nc && it.u) urlsNc.add(it.u);
  }
  for (const a of atrativos.filter((x) => x.comercial)) {
    for (const lang of ['en', 'es']) {
      const arq = `dist/${lang}/lugar/${a.id}/index.html`;
      if (!existsSync(arq)) continue;
      const htmlCom = readFileSync(arq, 'utf8');
      for (const u of urlsNc) {
        assert.ok(!htmlCom.includes(`href="${u}"`), `Vazamento nc:true em página comercial /${lang}/lugar/${a.id}/: ${u}`);
      }
    }
  }
  assert.ok(readFileSync('dist/en/lugar/mrt-estrada-graciosa/index.html', 'utf8').includes('data-situacao-lugar'), 'Alerta situacaoConferencia ausente em EN');
  assert.ok(readFileSync('dist/es/lugar/mrt-estrada-graciosa/index.html', 'utf8').includes('data-situacao-lugar'), 'Alerta situacaoConferencia ausente em ES');
  assert.ok(enFoz.includes('data-acessibilidade-lugar'), 'Bloco de acessibilidade ausente em EN');
});

test('PR-L2: functions/_middleware.js protege *.pages.dev com X-Robots-Tag e libera ncs.org.br', async () => {
  const mkCtx = (url) => ({
    request: { url },
    next: async () => new Response('ok', { status: 200, headers: { 'Content-Type': 'text/html' } }),
  });
  const resPages = await middlewareOnRequest(mkCtx('https://te-amo-parana.pages.dev/cidade/curitiba/'));
  assert.equal(resPages.headers.get('X-Robots-Tag'), 'noindex, nofollow');
  const resProd = await middlewareOnRequest(mkCtx('https://ncs.org.br/te-amo-parana/cidade/curitiba/'));
  assert.equal(resProd.headers.get('X-Robots-Tag'), null);
  const resOld = await middlewareOnRequest(mkCtx('https://teamoparana.com.br/cidade/curitiba/'));
  assert.equal(resOld.status, 301);
  assert.equal(resOld.headers.get('Location'), 'https://ncs.org.br/te-amo-parana/cidade/curitiba/');
});

test('H7: 100% de dist/**/*.html sem handlers inline on*=, sem <script> inline (fora JSON-LD), sem Regra 8 trilíngue e 100% de links internos válidos em busca.json e /dados/*.csv', () => {
  const PROIBIDAS_3_IDIOMAS =
    /\b(auditoria|auditad[oa]s?|certifica[çc][ãa]o\s+de\s+conformidade|assegura[çc][ãa]o\s+independente|verificad[oa]s?|cidade-dormit[óo]rio|audit|audited|auditing|compliance\s+certification|independent\s+assurance|verified|dormitory\s+town|bedroom\s+community|auditor[íi]a|certificaci[óo]n\s+de\s+conformidad|aseguramiento\s+independiente|ciudad\s+dormitorio)\b/i;

  let totalHtml = 0;
  const walkHtml = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const full = `${dir}/${e.name}`;
      if (e.isDirectory()) walkHtml(full);
      else if (e.name.endsWith('.html')) {
        totalHtml++;
        const html = readFileSync(full, 'utf8');
        const semLd = html.replace(/<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/gi, '');
        const onMatch = semLd.match(/<[a-z][^>]*\son[a-z]+\s*=/i);
        assert.equal(onMatch, null, `Handler inline on*= proibido pela CSP em ${full}: ${onMatch?.[0]?.slice(0, 80)}`);
        for (const m of semLd.matchAll(/<script\b([^>]*)>/gi)) {
          assert.ok(/\bsrc\s*=/i.test(m[1]), `Script inline não-JSON-LD proibido pela CSP em ${full}: ${m[0]}`);
        }
        assert.doesNotMatch(semLd, PROIBIDAS_3_IDIOMAS, `Palavra proibida (Regra 8 trilíngue) encontrada em ${full}`);
      }
    }
  };
  walkHtml('dist');
  assert.ok(totalHtml >= 1000, `Esperadas >= 1000 páginas HTML em dist/, encontradas ${totalHtml}`);

  // Resolve 100% dos caminhos internos /te-amo-parana/... em busca.json (+ busca-trabalhos.json) e /dados/*.csv
  const BASE = '/te-amo-parana';
  const resolverDist = (urlInterna) => {
    let rel = urlInterna;
    if (rel.startsWith(SITE)) rel = rel.slice(SITE.length);
    else if (rel.startsWith(BASE)) rel = rel.slice(BASE.length);
    else return null;
    const semHash = rel.split('#')[0];
    const semQuery = semHash.split('?')[0];
    if (semQuery === '' || semQuery === '/') return 'dist/index.html';
    if (semQuery.endsWith('/')) return `dist${semQuery}index.html`;
    return `dist${semQuery}`;
  };

  const busca = JSON.parse(readFileSync('dist/busca.json', 'utf8'));
  const itensBusca = [...(busca.itens || [])];
  if (busca.particionado && existsSync('dist/busca-trabalhos.json')) {
    const extra = JSON.parse(readFileSync('dist/busca-trabalhos.json', 'utf8'));
    itensBusca.push(...(extra.itens || []));
  }
  assert.ok(itensBusca.length >= 2000, 'busca.json deve conter o acervo indexado');
  for (const it of itensBusca) {
    for (const campo of [it.url, it.mapaUrl].filter(Boolean)) {
      const alvo = resolverDist(campo);
      assert.ok(alvo && existsSync(alvo), `Link interno quebrado em busca.json (${it.titulo}): ${campo} -> ${alvo}`);
    }
  }

  for (const csvArq of ['dist/dados/lugares.csv', 'dist/dados/cidades.csv', 'dist/dados/referencias.csv']) {
    const txt = readFileSync(csvArq, 'utf8');
    const urls = [...txt.matchAll(/https:\/\/ncs\.org\.br\/te-amo-parana\/[^\s,"]*/g)].map((m) => m[0]);
    assert.ok(urls.length >= 100, `Esperados links internos canônicos em ${csvArq}`);
    for (const u of new Set(urls)) {
      const alvo = resolverDist(u);
      assert.ok(alvo && existsSync(alvo), `Link interno quebrado em ${csvArq}: ${u} -> ${alvo}`);
    }
  }

  // Sem colisões de Cache-Control em public/_headers (Cloudflare Pages concatena headers de blocos coincidentes)
  const headersRaw = readFileSync('dist/_headers', 'utf8');
  const blocos = [];
  let atual = null;
  for (const l of headersRaw.split(/\r?\n/)) {
    const t = l.trim();
    if (!t || t.startsWith('#')) continue;
    if (!/^\s/.test(l)) {
      atual = { padrao: t, headers: new Map() };
      blocos.push(atual);
    } else if (atual) {
      const idx = t.indexOf(':');
      if (idx > 0) {
        const k = t.slice(0, idx).trim().toLowerCase();
        atual.headers.set(k, (atual.headers.get(k) || 0) + 1);
      }
    }
  }
  const blocoGlobal = blocos.find((b) => b.padrao === '/*');
  assert.ok(blocoGlobal && !blocoGlobal.headers.has('cache-control'), '/* não pode definir Cache-Control (causaria cabeçalho duplicado no Cloudflare Pages)');
  const padroesCache = blocos.filter((b) => b.headers.has('cache-control')).map((b) => b.padrao);
  assert.equal(new Set(padroesCache).size, padroesCache.length, 'Blocos duplicados de Cache-Control em _headers');

  // PDFs públicos (ex.: public/quarto-ano.pdf e public/aulas-com-fotos.pdf) sem domínio antigo nem localhost
  const decodificarPdfOctal = (s) => s.replace(/\\([0-7]{3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)));
  for (const dirPdf of ['public', 'dist']) {
    for (const nome of readdirSync(dirPdf).filter((n) => n.endsWith('.pdf'))) {
      const latin = decodificarPdfOctal(readFileSync(`${dirPdf}/${nome}`).toString('latin1'));
      assert.ok(!/teamoparana\.com\.br/i.test(latin), `Domínio antigo teamoparana.com.br encontrado em ${dirPdf}/${nome}`);
      assert.ok(!/teamolondrina\.com\.br/i.test(latin), `Domínio antigo teamolondrina.com.br encontrado em ${dirPdf}/${nome}`);
      assert.ok(!/127\.0\.0\.1|localhost:\d+/i.test(latin), `URL local vazando em ${dirPdf}/${nome}`);
      if (nome === 'quarto-ano.pdf') {
        assert.ok(latin.includes('ncs.org.br/te-amo-parana/'), `URL canônica ncs.org.br/te-amo-parana/ ausente em ${dirPdf}/${nome}`);
      }
    }
  }
});

test('P2: bloco "Pesquisa para preparar a aula" e "Pesquisa relacionada" só apontam para pesquisa pertinente', () => {
  const redeParana = JSON.parse(readFileSync('src/data/rede-parana.json', 'utf8'));
  const eixos = JSON.parse(readFileSync('src/data/eixos-escola.json', 'utf8'));
  const roteiros = JSON.parse(readFileSync('src/data/roteiros.json', 'utf8'));

  const porUrl = new Map();
  for (const lista of Object.values(eixos.porCidade || {})) {
    for (const it of lista) {
      if (it.u) {
        if (!porUrl.has(it.u)) porUrl.set(it.u, []);
        porUrl.get(it.u).push(it);
      }
    }
  }

  let totalCidadesComBloco = 0;
  for (const cid of redeParana.cidades) {
    const slug = cid.nome
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const html = readFileSync(`dist/cidade/${slug}/index.html`, 'utf8');
    const m = /<li data-estudo-turma data-estudo-turma-tipo="([^"]*)"(?:\s+data-estudo-turma-url="([^"]*)")?><strong>([^<]+)<\/strong>/.exec(html);
    if (!m) continue;
    totalCidadesComBloco++;
    const [, tipo, urlEsc, rotulo] = m;
    const url = (urlEsc || '').replace(/&amp;/g, '&');
    if (rotulo === 'Pesquisa para preparar a aula') {
      assert.equal(tipo, 'pesquisa', `${cid.nome}: rótulo "Pesquisa para preparar a aula" sobre tipo="${tipo}"`);
      if (url) {
        const itens = (eixos.porCidade[cid.nome] || []).filter((it) => it.u === url);
        assert.ok(
          itens.some((it) => it.tipo === 'pesquisa' && it.pertinencia !== 'coleta'),
          `${cid.nome}: URL ${url} no bloco de aula não é pesquisa pertinente`,
        );
      }
    }
  }
  assert.equal(totalCidadesComBloco, redeParana.cidades.length, 'Todas as cidades da rede devem ter bloco de referência para aula');

  // Conferir também as 26 rotas imprimíveis (/passeios/*/)
  let paradasConferidas = 0;
  for (const r of roteiros) {
    const html = readFileSync(`dist/passeios/${r.id}/index.html`, 'utf8');
    for (const m of html.matchAll(/<p data-pesquisa-parada data-pesquisa-parada-tipo="([^"]*)"(?:\s+data-pesquisa-parada-url="([^"]*)")?><strong>Pesquisa relacionada:<\/strong>/g)) {
      paradasConferidas++;
      const [, tipo, urlEsc] = m;
      const url = (urlEsc || '').replace(/&amp;/g, '&');
      assert.equal(tipo, 'pesquisa', `Rota ${r.id}: "Pesquisa relacionada" sobre tipo="${tipo}"`);
      if (url && porUrl.has(url)) {
        assert.ok(
          porUrl.get(url).some((it) => it.tipo === 'pesquisa' && it.pertinencia !== 'coleta'),
          `Rota ${r.id}: URL ${url} não é pesquisa pertinente`,
        );
      }
    }
  }
  assert.ok(paradasConferidas >= 100, `Esperadas >=100 paradas com pesquisa relacionada, obtidas ${paradasConferidas}`);
});

test('P11: dist/index.html injeta metas dinâmicas com separador de milhar e números iguais aos dados', () => {
  const html = readFileSync('dist/index.html', 'utf8');
  const meta = (attr, nome) => {
    const m = new RegExp(`<meta\\s+${attr}="${nome}"\\s+content="([^"]*)"`).exec(html);
    return m ? m[1] : '';
  };
  const esperada = descricaoCapaCurta();
  const desc = meta('name', 'description');
  const og = meta('property', 'og:description');
  const tw = meta('name', 'twitter:description');
  assert.equal(desc, esperada, 'dist/index.html meta description deve bater com descricaoCapaCurta()');
  assert.equal(og, esperada, 'dist/index.html og:description deve bater com descricaoCapaCurta()');
  assert.equal(tw, esperada, 'dist/index.html twitter:description deve bater com descricaoCapaCurta()');
  assert.ok(desc.length >= 80 && desc.length <= 165, `Meta description fora de 80..165: ${desc.length}`);
  assert.ok(!/\b\d{4}\b/.test(desc), `Meta description em dist/index.html não pode conter número de 4 dígitos sem ponto: ${desc}`);
});

test('PR-L8: sequência 4+4 em /eixo/, ligação mútua Cidade ↔ Bússola em cidades sem pino, BNCC estadual no 4º ano e paradas EN/ES traduzidas', () => {
  const eixo5 = readFileSync('dist/eixo/eixo-5-norte-cafe/index.html', 'utf8');
  assert.ok(eixo5.includes('data-sequencia-didatica'), 'Sequência didática ausente em /eixo/eixo-5-norte-cafe/');
  assert.ok(eixo5.includes('Ensino Fundamental') && eixo5.includes('Ensino Médio'), 'Passos 4+4 ausentes em /eixo/eixo-5-norte-cafe/');

  const maripaCid = readFileSync('dist/cidade/maripa/index.html', 'utf8');
  const maripaBus = readFileSync('dist/bussola/maripa/index.html', 'utf8');
  assert.ok(maripaCid.includes('/bussola/maripa/'), 'Cidade sem pino deve ligar para sua Bússola');
  assert.ok(maripaBus.includes('/cidade/maripa/'), 'Bússola de cidade da rede sem pino deve ligar de volta para /cidade/');

  const mudanca = readFileSync('dist/quarto-ano/mudanca/index.html', 'utf8');
  assert.ok(mudanca.includes('EF04GE02'), 'Código BNCC estadual ausente em /quarto-ano/mudanca/');

  const rotaEn = readFileSync('dist/en/passeios/conhecendo-o-parana/index.html', 'utf8');
  const rotaEs = readFileSync('dist/es/passeios/conhecendo-o-parana/index.html', 'utf8');
  assert.ok(rotaEn.includes('steamship Pery') && !rotaEn.includes('O vapor Pery foi lançado'), 'Parada EN deve estar traduzida');
  assert.ok(rotaEs.includes('El vapor Pery fue botado') && !rotaEs.includes('O vapor Pery foi lançado'), 'Parada ES deve estar traduzida');
});

test('P17.10: totais da capa PT batem com EN e ES, 26 rotas em 3 idiomas, fotos com total único, Agenda 2030 sem "com a NCS" e Peabiru 97 (AEN 23/06/2025)', () => {
  const roteiros = JSON.parse(readFileSync('src/data/roteiros.json', 'utf8'));
  const eixos = JSON.parse(readFileSync('src/data/eixos-escola.json', 'utf8'));
  const ptCapa = readFileSync('dist/index.html', 'utf8');
  const ptMetaDesc = /<meta\s+name="description"\s+content="([^"]*)"/.exec(ptCapa)?.[1] || '';

  const principais = redeParana.resumo.cidades;
  const regionais = redeParana.resumo.cidadesRegionais || 0;
  const totalCidades = redeParana.cidades.length;
  const cidadesMapa = new Set(atrativos.map((a) => a.cidade)).size;
  const totalLugares = atrativos.length;
  const totalRotas = roteiros.length;
  const totalFotos = fotos.length;
  const totalObras = eixos.resumoContagens.obras;
  const totalPesquisas = eixos.resumoContagens.porTipo?.pesquisa ?? 0;

  // 1. Extrai números da capa PT e exige paridade exata nas capas e /sobre/ em EN e ES
  const extrairNumero = (txt, re, rotulo) => {
    const m = re.exec(txt);
    assert.ok(m, `Número ${rotulo} não encontrado em: ${txt}`);
    return Number(m[1].replace(/[.,]/g, ''));
  };
  const ptTotais = {
    principais: extrairNumero(ptMetaDesc, /(\d[\d.,]*)\s+cidades\s+\(\+/, 'principais PT'),
    regionais: extrairNumero(ptMetaDesc, /\+(\d[\d.,]*)\s+reg\./, 'regionais PT'),
    lugares: extrairNumero(ptMetaDesc, /(\d[\d.,]*)\s+lugares\s+em/, 'lugares PT'),
    cidadesMapa: extrairNumero(ptMetaDesc, /lugares\s+em\s+(\d[\d.,]*)\s+cidades/, 'cidadesMapa PT'),
    fotos: extrairNumero(ptMetaDesc, /\((\d[\d.,]*)\s+fotos/, 'fotos PT'),
    rotas: extrairNumero(ptMetaDesc, /(\d[\d.,]*)\s+rotas/, 'rotas PT'),
    obras: extrairNumero(ptMetaDesc, /(\d[\d.,]*)\s+refer[êe]ncias/, 'obras PT'),
  };
  assert.deepEqual(ptTotais, {
    principais,
    regionais,
    lugares: totalLugares,
    cidadesMapa,
    fotos: totalFotos,
    rotas: totalRotas,
    obras: totalObras,
  });

  for (const [lang, marcadorPendente, loc] of [
    ['en', 'translation pending', 'en-US'],
    ['es', 'traducción pendiente', 'es-ES'],
  ]) {
    const capaLang = readFileSync(`dist/${lang}/index.html`, 'utf8');
    const sobreLang = readFileSync(`dist/${lang}/sobre/index.html`, 'utf8');
    const metaLang = /<meta\s+name="description"\s+content="([^"]*)"/.exec(capaLang)?.[1] || '';

    const langTotais = {
      principais: extrairNumero(metaLang, /(\d[\d.,]*)\s+(?:cities|ciudades)\s+\(\+/, `principais ${lang}`),
      regionais: extrairNumero(metaLang, /\+(\d[\d.,]*)\s+reg\./, `regionais ${lang}`),
      lugares: extrairNumero(metaLang, /(\d[\d.,]*)\s+(?:places|lugares)\s+(?:in|en)/, `lugares ${lang}`),
      cidadesMapa: extrairNumero(metaLang, /(?:places|lugares)\s+(?:in|en)\s+(\d[\d.,]*)\s+(?:cities|ciudades)/, `cidadesMapa ${lang}`),
      fotos: extrairNumero(metaLang, /\((\d[\d.,]*)\s+(?:photos|fotos)/, `fotos ${lang}`),
      rotas: extrairNumero(metaLang, /(\d[\d.,]*)\s+(?:routes|rutas)/, `rotas ${lang}`),
      obras: extrairNumero(metaLang, /(\d[\d.,]*)\s+(?:references|referencias)/, `obras ${lang}`),
    };
    assert.deepEqual(langTotais, ptTotais, `Totais da capa /${lang}/ divergem da capa PT`);

    // Verifica todos os números também nos textos visíveis de /{lang}/ e /{lang}/sobre/
    for (const [nome, val] of [
      ['totalCidades', totalCidades],
      ['lugares', totalLugares],
      ['rotas', totalRotas],
      ['fotos', totalFotos],
      ['obras', totalObras],
      ['pesquisas', totalPesquisas],
    ]) {
      const fmtVal = Number(val).toLocaleString(loc);
      assert.ok(capaLang.includes(fmtVal), `/${lang}/ não exibe ${nome}=${fmtVal}`);
      assert.ok(sobreLang.includes(fmtVal), `/${lang}/sobre/ não exibe ${nome}=${fmtVal}`);
    }

    // Todas as 26 rotas listadas e geradas em /{lang}/passeios/<id>/
    assert.ok(capaLang.includes(marcadorPendente), `/${lang}/ deve exibir "${marcadorPendente}" para itens ainda em português`);
    for (const r of roteiros) {
      assert.ok(capaLang.includes(`/${lang}/passeios/${r.id}/`), `Rota ${r.id} ausente na capa /${lang}/`);
      assert.ok(existsSync(`dist/${lang}/passeios/${r.id}/index.html`), `Página /${lang}/passeios/${r.id}/ ausente`);
    }
    // Todos os 335 lugares presentes na capa /{lang}/ (traduzidos ou pendentes)
    for (const a of atrativos) {
      assert.ok(
        capaLang.includes(`/${lang}/lugar/${a.id}/`) || capaLang.includes(`/lugar/${a.id}/`),
        `Lugar ${a.id} ausente na capa /${lang}/`,
      );
    }
  }

  // 2. Agenda 2030 (Regra 12): zero "com a NCS", selo "Relato de impacto da NCS"
  const agenda = readFileSync('dist/agenda-2030/index.html', 'utf8');
  assert.ok(agenda.includes('Relato de impacto da NCS'), 'Selo de /agenda-2030/ deve dizer "Relato de impacto da NCS"');
  assert.ok(
    agenda.includes(`${principais} cidades com pesquisa própria e ${regionais} cobertas por estudos regionais no acervo`),
    'Descrição de /agenda-2030/ deve usar a formulação neutra sem "com a NCS"',
  );

  // 3. Fotos em /sobre/: um só total + origem + licenças
  const sobrePt = readFileSync('dist/sobre/index.html', 'utf8');
  assert.ok(sobrePt.includes(`data-acervo-fotos`), 'Bloco dinâmico de acervo fotográfico ausente em /sobre/');
  assert.ok(sobrePt.includes(`${totalFotos} fotografias WebP`), 'Total dinâmico de fotos ausente no item de fontes de /sobre/');
  assert.ok(sobrePt.includes('do Wikimedia Commons') && sobrePt.includes('de outra origem'), 'Discriminação de origem das fotos ausente em /sobre/');

  // 4. Peabiru 97 (AEN, 23/06/2025) preservando "84 municípios no Decreto 8.025/2024"
  const pbrHtml = readFileSync('dist/lugar/pbr-marco-peabiru/index.html', 'utf8');
  assert.ok(pbrHtml.includes('84') && pbrHtml.includes('97') && pbrHtml.includes('23/06/2025'), 'Ficha pbr-marco-peabiru deve citar 84 (Decreto) e 97 (AEN, 23/06/2025)');
  assert.ok(sobrePt.includes('97') && sobrePt.includes('23/06/2025'), '/sobre/ deve citar adesão de 97 municípios (AEN, 23/06/2025)');

  // 5. Varredura global em dist/**/*.html e dist/llms*.txt (aceite P17.10)
  const PROIBIDOS_P17_10 = [
    ['com a NCS', /\bcom\s+a\s+NCS\b/i],
    ['Impacto Estadual NCS', /Impacto\s+Estadual\s+NCS/i],
    ['40 priority', /\b40\s+priority\b/i],
    ['14 statewide', /\b14\s+statewide\b/i],
    ['40 lugares priorit', /\b40\s+lugares\s+priorit/i],
    ['14 rutas estat', /\b14\s+rutas\s+estat/i],
    ['159 fotografias', /\b159\s+fotografias\b/i],
    ['Peabiru 92', /peabiru[^\n<]{0,220}\b92\b|\b92\b[^\n<]{0,220}peabiru|8\.025\/2024[^\n<]{0,140}\b92\b/i],
  ];
  const checarConteudo = (caminho, txt) => {
    for (const [nome, re] of PROIBIDOS_P17_10) {
      assert.doesNotMatch(txt, re, `P17.10 violado (${nome}) em ${caminho}`);
    }
  };
  const walkDist = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const full = `${dir}/${e.name}`;
      if (e.isDirectory()) walkDist(full);
      else if (e.name.endsWith('.html')) checarConteudo(full, readFileSync(full, 'utf8'));
    }
  };
  walkDist('dist');
  checarConteudo('dist/llms.txt', readFileSync('dist/llms.txt', 'utf8'));
  checarConteudo('dist/llms-full.txt', readFileSync('dist/llms-full.txt', 'utf8'));
});

test('P18.3: leituraAprofundada aparece como "Para professores e ensino médio" em PT/EN/ES apenas onde o campo existe', () => {
  // PT: candidata reescrita mostra a seção; cidade sem leituraAprofundada não muda
  const tamarana = readFileSync('dist/cidade/tamarana/index.html', 'utf8');
  assert.ok(tamarana.includes('data-leitura-aprofundada') && tamarana.includes('Para professores e ensino médio'), 'Seção aprofundada PT ausente em /cidade/tamarana/');
  const londrina = readFileSync('dist/cidade/londrina/index.html', 'utf8');
  assert.ok(londrina.includes('data-leitura-aprofundada') && londrina.includes('Para professores e ensino médio'), 'Seção aprofundada PT ausente em /cidade/londrina/');
  const curitiba = readFileSync('dist/cidade/curitiba/index.html', 'utf8');
  assert.ok(!curitiba.includes('data-leitura-aprofundada'), '/cidade/curitiba/ sem leituraAprofundada não deve renderizar seção aprofundada');

  // EN e ES: lugares de cidades reescritas (Londrina, Rolândia) mostram seção localizada; Curitiba sem campo não muda
  for (const idCand of ['lnd-museu-historico', 'rld-estacao-museu']) {
    const enHtml = readFileSync(`dist/en/lugar/${idCand}/index.html`, 'utf8');
    assert.ok(enHtml.includes('data-leitura-aprofundada') && enHtml.includes('For teachers and high school'), `Seção aprofundada EN ausente em /en/lugar/${idCand}/`);
    const esHtml = readFileSync(`dist/es/lugar/${idCand}/index.html`, 'utf8');
    assert.ok(esHtml.includes('data-leitura-aprofundada') && esHtml.includes('Para docentes y enseñanza media'), `Seção aprofundada ES ausente em /es/lugar/${idCand}/`);
  }
  const cwbEn = readFileSync('dist/en/lugar/cwb-jardim-botanico/index.html', 'utf8');
  assert.ok(!cwbEn.includes('data-leitura-aprofundada'), '/en/lugar/cwb-jardim-botanico/ sem leituraAprofundada não deve renderizar seção aprofundada');
  const cwbEs = readFileSync('dist/es/lugar/cwb-jardim-botanico/index.html', 'utf8');
  assert.ok(!cwbEs.includes('data-leitura-aprofundada'), '/es/lugar/cwb-jardim-botanico/ sem leituraAprofundada não deve renderizar seção aprofundada');
});

test('P18.2: /cidades-em-pesquisa/ sem jargão de processo, 301 em dist/_redirects (<= 100 linhas) + middleware para 100% das cidades fora e 0 vínculo sem decisão', async () => {
  assert.ok(existsSync('dist/cidades-em-pesquisa/index.html'), 'Página /cidades-em-pesquisa/ ausente em dist/');
  const html = readFileSync('dist/cidades-em-pesquisa/index.html', 'utf8');
  const redirects = readFileSync('dist/_redirects', 'utf8');
  const linhasRedirects = redirects.replace(/\r/g, '').split('\n').filter((l) => l.trim() && !l.trim().startsWith('#'));
  assert.ok(
    linhasRedirects.length <= 100,
    `Cloudflare Pages _redirects ignora regras acima da linha 100 (atual: ${linhasRedirects.length})`,
  );

  // Regra 9 e sem promessa de data na página pública
  for (const [rotulo, re] of [
    ['código interno D12/D13/D21', /\bD(?:12|13|21)\b/],
    ['código interno P17/P18/02b/02c', /\b(?:P1[78]\.\d+|02[abc])\b/i],
    ['jargão integrador/lote', /\b(?:integrador|src\/data\/|Regra\s+\d+|nc:\s*true)\b/i],
    ['palavra proibida Regra 8', /\b(?:auditori\w*|auditad\w*|verificad\w*|cidade-dormit[oó]rio)\b/i],
  ]) {
    assert.doesNotMatch(html, re, `P18.2 /cidades-em-pesquisa/ contém ${rotulo}`);
  }

  const semPesqLinhas = readFileSync('docs/planejamento/dados/sem-pesquisa-suficiente.csv', 'utf8')
    .replace(/\r/g, '')
    .split('\n')
    .filter((l) => l.trim())
    .slice(1);
  assert.equal(semPesqLinhas.length, 399 - redeParana.cidades.length, 'sem-pesquisa-suficiente.csv + rede-parana.json devem somar 399 municípios');

  const naRedeSlugs = new Set(redeParana.cidades.map((c) => cidadeSlug(c.nome)));
  for (const linha of semPesqLinhas) {
    const mun = (parseCsvLine(linha)[0] || '').trim();
    const slug = cidadeSlug(mun);
    assert.ok(!naRedeSlugs.has(slug), `Município em sem-pesquisa-suficiente.csv não pode estar na rede: ${mun}`);
    assert.ok(html.includes(`id="${slug}"`), `Município ausente em /cidades-em-pesquisa/: ${mun} (#${slug})`);
    assert.ok(CIDADES_EM_PESQUISA_SLUGS.has(slug), `Slug ausente em functions/cidades-em-pesquisa-slugs.js: ${slug}`);
    assert.ok(
      redirects.includes(`/cidade/${slug}/ /te-amo-parana/cidades-em-pesquisa/#${slug} 301`),
      `Redirecionamento 301 ausente em dist/_redirects para /cidade/${slug}/`,
    );
  }

  // Middleware responde 301 com e sem barra final para cidades fora da rede e preserva cidades válidas (Curitiba)
  for (const caminho of ['/cidade/sulina', '/cidade/sulina/', '/cidade/terra-rica', '/cidade/terra-rica/']) {
    const slugEsp = caminho.includes('sulina') ? 'sulina' : 'terra-rica';
    const resp = await middlewareOnRequest({
      request: new Request(`https://ncs.org.br${caminho}`),
      next: async () => new Response('ok', { status: 200 }),
    });
    assert.equal(resp.status, 301, `Middleware deve retornar 301 para ${caminho}`);
    assert.equal(resp.headers.get('location'), `/te-amo-parana/cidades-em-pesquisa/#${slugEsp}`);
  }
  const respCuritiba = await middlewareOnRequest({
    request: new Request('https://ncs.org.br/cidade/curitiba/'),
    next: async () => new Response('ok', { status: 200 }),
  });
  assert.equal(respCuritiba.status, 200, 'Middleware não pode redirecionar cidade ativa da rede');

  // Cidades com lugares no mapa que saíram da rede ligam direto a /cidades-em-pesquisa/#<slug>
  const lugaresForaRede = atrativos.filter((a) => !naRedeSlugs.has(cidadeSlug(a.cidade)));
  assert.ok(lugaresForaRede.length > 0, 'Esperados lugares mapeados em cidades atualmente fora da rede');
  for (const lug of lugaresForaRede) {
    const slug = cidadeSlug(lug.cidade);
    const htmlLug = readFileSync(`dist/lugar/${lug.id}/index.html`, 'utf8');
    assert.ok(
      htmlLug.includes(`/cidades-em-pesquisa/#${slug}`),
      `Ficha ${lug.id} (${lug.cidade}) deve ligar para /cidades-em-pesquisa/#${slug}`,
    );
  }

  // 0 vínculo sem decisão nas três listas atuais (D13 + 02b + 02c)
  const lerCsv = (arq) => {
    const linhas = readFileSync(arq, 'utf8').replace(/\r/g, '').split('\n').filter((l) => l.trim());
    const cab = parseCsvLine(linhas[0]);
    return linhas.slice(1).map((l) => {
      const cols = parseCsvLine(l);
      const o = {};
      cab.forEach((k, i) => { o[k] = (cols[i] || '').trim(); });
      return o;
    });
  };
  const triagem = lerCsv('trabalho/qualidade/2026-12-16/triagem-p18-2.csv');
  const decididos = new Set(triagem.map((r) => `${r.municipio}||${normalizarUrlConf(r.url)}`));
  for (const arq of [
    'trabalho/qualidade/2026-12-16/pertinencia-candidatos.csv',
    'trabalho/qualidade/2026-12-16/02b-escopo-municipal-suspeito.csv',
    'trabalho/qualidade/2026-12-16/02c-mesmo-trabalho-em-varias-cidades.csv',
  ]) {
    const rows = lerCsv(arq);
    for (const r of rows) {
      const mun = r.municipio || r.cidade;
      const u = r.url || r.u;
      assert.ok(decididos.has(`${mun}||${normalizarUrlConf(u)}`), `Vínculo sem decisão em triagem-p18-2.csv (${arq}): ${mun} | ${u}`);
    }
  }
});
