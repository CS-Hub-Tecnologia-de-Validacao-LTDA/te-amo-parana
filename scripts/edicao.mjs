// Pré-renderização dos links. Executar depois do Vite, sem servidor, API ou fetch externo.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { quartoAno } from './quarto-ano.mjs';
import { lugaresDaEdicao, preparar } from './lugares.mjs';
import { atlas } from './atlas.mjs';
import { passeios } from './passeios.mjs';
import { gerarHubs } from './hubs.mjs';
import { gerarDadosAbertos } from './dados-abertos.mjs';
import { carregarTraducoes, gerarPaginasIdiomas, injetarTraducaoNaPaginaPt } from './idiomas.mjs';
import { gerarIndiceBusca } from './indice-busca.mjs';
import { gerarSitemaps } from './sitemap.mjs';
import { dividirDetalhesPorEixo, dividirEixosSeGrande } from './dividir-eixos.mjs';
import { imprimir } from './gravura.mjs';
import {
  BASE,
  IRMA_URL,
  L2D_URL,
  NCS_URL,
  SITE_URL,
  altFoto,
  jsonLdHome,
  normalizarDescricao,
  normalizarTitulo,
  scriptJsonLd,
} from './seo-jsonld.mjs';
import { cidadeSlug } from './bussola.mjs';
import {
  DEFINICAO_PESQUISA_REGIONAL,
  ehCidadeRegional,
  resumoCidadesRedeTexto,
} from '../src/lib/segundoNivel.ts';
import { avisoRevisaoHtml } from '../src/lib/revisao.ts';
import { textoFotosPorTipo } from '../src/lib/resumoFotos.ts';
import assert from 'node:assert/strict';

// Link para quem navega pelo teclado ou leitor de tela pular direto ao conteúdo + barra de acessibilidade.
const PULAR = `<a class="pular-conteudo" href="#edicao">Pular para o conteúdo</a>
<nav class="barra-a11y" aria-label="Recursos de acessibilidade">
  <div class="barra-a11y-grupo" role="group" aria-label="Tamanho da fonte">
    <button type="button" data-a11y-fonte="0" aria-label="Fonte tamanho padrão" aria-pressed="true">A</button>
    <button type="button" data-a11y-fonte="1" aria-label="Aumentar fonte (nível 1)" aria-pressed="false">A+</button>
    <button type="button" data-a11y-fonte="2" aria-label="Aumentar fonte (nível 2)" aria-pressed="false">A++</button>
  </div>
  <button type="button" data-a11y-contraste aria-pressed="false">Alto contraste</button>
  <button type="button" data-a11y-libras aria-pressed="false" title="Carregar tradutor oficial VLibras sob demanda">Libras</button>
  <a href="${BASE}/acessibilidade/">Acessibilidade</a>
  <span class="barra-a11y-status" role="status" aria-live="polite"></span>
</nav>
${avisoRevisaoHtml('pt')}`;

const cacheJson = new Map();
const ler = n => {
  if (!cacheJson.has(n)) {
    cacheJson.set(n, JSON.parse(readFileSync('src/data/' + n + '.json', 'utf8')));
  }
  return cacheJson.get(n);
};
const h = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const xmlEsc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
const pagina = readFileSync('dist/index.html', 'utf8');
const ld = pagina.includes('data-atlas="londrina"');
const local = ld ? 'Londrina' : 'Paraná';
const dominio = SITE_URL;
const fotos = new Map(ler('fotos').fotos.map(f => [f.id, f]));
const lugares = new Map(ler('atrativos').map(a => [a.id, a]));
const links = new Set(['/', '/aplicativo/', '/aplicativo/privacidade/']);
const indexaveis = new Set(['/', '/aplicativo/', '/aplicativo/privacidade/']);
const traducoes = ld ? null : carregarTraducoes();
const caminhosTraduzidos = traducoes ? traducoes.caminhosTraduzidos : new Set();
const modelo = pagina.replace(/<main id="edicao">[\s\S]*?<\/main>/, '')
  .replace(/\s*<link rel="preload" as="image" href="\/te-amo-parana\/fotos\/pg-buraco-padre-cach-960\.webp"[^>]*\/>/, '')
  .replace(/\s*<link rel="preload" href="\/te-amo-parana\/fontes\/caveat(?:-latin)?\.woff2?"[^>]*\/>/, '')
  .replace('<head>', `<head>\n    <base href="${BASE}/" />`);
const raiz = 'dist/previas';
mkdirSync(raiz, { recursive: true });

// Injeta JSON-LD estruturado e hreflang/seletor de idiomas na capa (dist/index.html)
let capaComJsonLd = pagina.replace('</head>', () => `    ${scriptJsonLd(jsonLdHome())}\n  </head>`);
if (caminhosTraduzidos.has('/')) {
  capaComJsonLd = injetarTraducaoNaPaginaPt(capaComJsonLd, '/', dominio, BASE);
}
writeFileSync('dist/index.html', capaComJsonLd);

const CONCORRENCIA_PUBLICAR = 4;
const emVoo = new Set();
let erroPublicacao = null;

async function drenarPublicacoes() {
  while (emVoo.size > 0) {
    await Promise.all([...emVoo]);
  }
  if (erroPublicacao) throw erroPublicacao;
}

async function publicar(
  tipo,
  slug,
  serie,
  titulo,
  descricao,
  etiqueta,
  foto,
  { verso = false, html = '', estilo = '', chamada = titulo, jsonLd = null, noindex = false, canonicalUrl = null, ogCompartilhada = false } = {},
) {
  if (erroPublicacao) throw erroPublicacao;
  const indice = ['passeios', 'atlas', 'lugares', 'bussola', 'escola', 'festas', 'agenda-2030', 'sobre', 'acessibilidade', 'quem-ajuda', 'dados', 'como-citar', 'errata', 'cidades-em-pesquisa'].includes(tipo) && slug === '';
  if (!indice) assert.match(slug, /^[a-z0-9_-]+$/);
  assert(titulo && descricao && etiqueta, [tipo, slug, titulo, descricao, etiqueta].join(' '));
  const path = indice ? '/' + tipo + '/' : '/' + tipo + '/' + slug + (verso ? '/verso/' : '/');
  assert(!links.has(path), path);
  links.add(path);
  if (!noindex) indexaveis.add(path);
  while (emVoo.size >= CONCORRENCIA_PUBLICAR) {
    await Promise.race(emVoo);
    if (erroPublicacao) throw erroPublicacao;
  }
  const tarefa = (async () => {
    const destino = tipo + '=' + slug + (verso ? '&verso=1' : '');
    const url = dominio + path;
    const canon = canonicalUrl || url;
    let arte;
    let tipoOgImagem = 'image/jpeg';
    if (ogCompartilhada) {
      arte = `${dominio}/og-te-amo-parana.png?v=20261213`;
      tipoOgImagem = 'image/png';
    } else {
      const imagem = await imprimir({ local, foto, serie, etiqueta, titulo: chamada });
      assert(imagem[0] === 255 && imagem[1] === 216 && imagem.length < 1024 * 1024, path);
      const hash = createHash('sha256').update(imagem).digest('hex').slice(0, 14);
      const destOg = raiz + '/' + hash + '.jpg';
      if (!existsSync(destOg)) writeFileSync(destOg, imagem);
      arte = dominio + '/previas/' + hash + '.jpg';
    }
    const alt = foto ? foto.legenda + ' · ' + foto.autor + ' · ' + foto.licenca + ' · recorte' : 'Carimbo ilustrado do Te Amo ' + local + ' · ' + titulo;
    const nome = normalizarTitulo(titulo, 'Te Amo ' + local);
    const resumo = normalizarDescricao(descricao);
    const campos = {
      description: resumo, 'og:description': resumo, 'twitter:description': resumo,
      'og:title': nome, 'twitter:title': nome, 'og:type': 'article', 'og:url': canon,
      'og:image': arte, 'og:image:secure_url': arte, 'twitter:image': arte, 'og:image:type': tipoOgImagem,
      'og:image:alt': alt, 'twitter:image:alt': alt,
    };
    let doc = modelo.replace(/<title>.*?<\/title>/, () => '<title>' + h(nome) + '</title>')
      .replace(/<link rel="canonical" href="[^"]*"/, () => '<link rel="canonical" href="' + h(canon) + '"')
      .replace(/<link rel="alternate" hreflang="pt-BR" href="[^"]*"/, () => '<link rel="alternate" hreflang="pt-BR" href="' + h(canon) + '"')
      .replace(/<link rel="alternate" hreflang="x-default" href="[^"]*"/, () => '<link rel="alternate" hreflang="x-default" href="' + h(canon) + '"')
      .replace(/(<meta (?:property|name)="([^"]+)" content=")[^"]*"/g,
        (tag, antes, k) => Object.hasOwn(campos, k) ? antes + h(campos[k]) + '"' : tag);
    if (noindex) {
      doc = doc.replace('</head>', () => `    <meta name="robots" content="noindex, follow" />\n  </head>`);
    }
    if (foto) doc = doc.replace('</head>', () => `    <link rel="license" href="${h(foto.licencaUrl)}" />
    <meta name="credit" content="${h(foto.autor + ' · ' + foto.origem)}" />
  </head>`);
    // Em todas as páginas SSG completas, removemos <base> para preservar fragmentos SVG locais (#id).
    if (html) {
      doc = doc.replace(`<base href="${BASE}/" />`, '').replaceAll('href="./', `href="${BASE}/`).replaceAll('src="./', `src="${BASE}/`);
      assert(!doc.includes('<base '), 'A página SSG não deve usar <base> para preservar fragmentos SVG');
    }
    if (estilo) doc = doc.replace('</head>', () => `    <link rel="stylesheet" href="${h(estilo)}" />\n  </head>`);
    if (jsonLd) doc = doc.replace('</head>', () => `    ${scriptJsonLd(jsonLd)}\n  </head>`);
    if (html) {
      doc = doc.replace(/<body>[\s\S]*?<\/body>/, () => '<body>' + (html.includes('id="edicao"') ? PULAR : '') + html + '</body>');
      assert(!doc.includes('id="app"'));
    } else {
      const altFallback = foto?.largura ? Math.round(310 * (foto.altura / foto.largura)) : 207;
      doc = doc.replace('</head>', `    <meta name="destino" content="${h(destino)}" />\n  </head>`)
        .replace('<body>', () => `<body><noscript><h1>${h(titulo)}</h1><p>${h(descricao)}</p>
        ${foto ? `<p><img src="${BASE}/${h(foto.arquivo)}" width="310" height="${altFallback}" alt="${h(foto.legenda)}"><br><a href="${h(foto.origem)}">${h(foto.autor)}</a> · <a href="${h(foto.licencaUrl)}">${h(foto.licenca)}</a></p>` : ''}
        <p>Ative o JavaScript para abrir o mapa. <a href="${BASE}/">Voltar à capa</a></p></noscript>`);
    }
    if (caminhosTraduzidos.has(path)) {
      doc = injetarTraducaoNaPaginaPt(doc, path, dominio, BASE);
    }
    assert(doc.includes('property="og:image" content="' + arte + '"') && doc.includes('href="' + canon + '"') && !doc.includes('class="frontispicio"'), path);
    mkdirSync('dist' + path, { recursive: true });
    writeFileSync('dist' + path + 'index.html', doc);
  })();
  const rastreada = tarefa.catch((err) => {
    erroPublicacao ??= err;
  }).finally(() => {
    emVoo.delete(rastreada);
  });
  emVoo.add(rastreada);
}

const preparados = preparar({ ler, lugares, fotos, ld });
await lugaresDaEdicao({ ler, h, fotos, lugares, publicar, ld, dominio, local, preparados });

// /foto/<id>/ preservado para compartilhamento social/QR, com noindex + canonical para /lugar/<espaco>/ (fora do sitemap.xml)
for (const f of fotos.values()) {
  const a = lugares.get(f.espaco);
  await publicar(
    'foto',
    f.id,
    'Fotografias  /  ' + (a.cidade || local),
    f.legenda,
    f.legenda + ' · ' + f.autor + ' · ' + f.dataTexto,
    f.dataTexto,
    f,
    { chamada: a.nomeCurto || a.nome, noindex: true, canonicalUrl: `${dominio}/lugar/${a.id}/`, ogCompartilhada: true },
  );
}

const lastmod = new Date().toISOString().slice(0, 10);
if (!ld) await quartoAno({ ler, h, fotos, lugares, publicar });
await atlas({ ler, h, fotos, lugares, publicar, ld, dominio, local });
await passeios({ ler, h, fotos, lugares, publicar, ld, dominio, local, preparados, lastmod });
const dadosAbertos = ld ? null : gerarDadosAbertos({ ler, outDir: 'dist' });
await gerarHubs({ ler, h, fotos, lugares, publicar, dadosAbertos, lastmod });
await drenarPublicacoes();

// Frente 05: páginas traduzidas (/en/ e /es/) — hreflang e seletor já injetados nas páginas PT durante publicar()
let idiomasInfo = { totalGeradas: 0, caminhosTraduzidos };
if (!ld) {
  idiomasInfo = await gerarPaginasIdiomas({ ler, h, fotos, lugares, dominio, modelo, indexaveis, links, traducoes });
}

// Verifica links internos da capa
const regexCapa = new RegExp(`href="${BASE}(\\/[a-z0-9-]+\\/[^"]*)"`, 'g');
for (const m of pagina.matchAll(regexCapa)) {
  const path = m[1].split('?')[0].split('#')[0];
  assert(links.has(path) || existsSync('dist' + path), 'Link ausente na capa ' + path);
}

const redeParana = ler('rede-parana');

// 1. sitemap.xml — simples até 300 cidades; sitemapindex por tipo acima de 300 cidades (Frente 10, passo 9)
const sitemapInfo = gerarSitemaps({
  dominio,
  indexaveis,
  lastmod,
  totalCidades: redeParana.cidades.length,
  outDir: 'dist',
});

// 2. sitemap-imagens.xml — todas as fotografias do cadastro (licença aberta ou cedidas) ligadas às fichas canônicas /lugar/<id>/
const fotosPorLugar = new Map();
for (const f of fotos.values()) {
  if (!fotosPorLugar.has(f.espaco)) fotosPorLugar.set(f.espaco, []);
  fotosPorLugar.get(f.espaco).push(f);
}
const blocosImagem = [...fotosPorLugar.entries()].map(([espaco, listaFotos]) => {
  const a = lugares.get(espaco);
  const imgs = listaFotos.map(f => `    <image:image>
      <image:loc>${xmlEsc(dominio + '/' + f.arquivo)}</image:loc>
      <image:title>${xmlEsc(a.nome)} (${xmlEsc(a.cidade)})</image:title>
      <image:caption>${xmlEsc(altFoto(f, a))} (${xmlEsc(f.autor)} · ${xmlEsc(f.licenca)})</image:caption>
      <image:license>${xmlEsc(f.licencaUrl)}</image:license>
    </image:image>`).join('\n');
  return `  <url>\n    <loc>${dominio}/lugar/${espaco}/</loc>\n${imgs}\n  </url>`;
});
writeFileSync(
  'dist/sitemap-imagens.xml',
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' +
    blocosImagem.join('\n') +
    '\n</urlset>\n',
);

// 3. robots.txt
writeFileSync(
  'dist/robots.txt',
  `User-agent: *\nAllow: /\nSitemap: ${dominio}/sitemap.xml\nSitemap: ${dominio}/sitemap-imagens.xml\n`,
);

// 4. llms.txt e llms-full.txt (descoberta semântica para motores de IA)
const atrativos = ler('atrativos');
const roteiros = ler('roteiros');
const regioes = ler('regioes');
const ods = ler('ods');

const eixosCont = ler('eixos-escola').resumoContagens;
const cidadesMapaAtrativos = new Set(atrativos.map(a => a.cidade)).size;
writeFileSync(
  'dist/llms.txt',
  `# Te Amo Paraná

> Atlas cultural, histórico e turístico gratuito do Paraná com ${atrativos.length} lugares em ${cidadesMapaAtrativos} cidades no mapa, dentro de uma rede estadual de ${resumoCidadesRedeTexto(redeParana.resumo)} (${redeParana.resumo.cidadesNoMapa} na rede com lugares no mapa), ${regioes.length} eixos territoriais, ${redeParana.resumo.territorios} territórios turísticos oficiais (SETU, Decreto Estadual nº 10.256/2025), ${roteiros.length} roteiros, ${textoFotosPorTipo(fotos.values())} e ${eixosCont.obras.toLocaleString('pt-BR')} obras distintas (${(eixosCont.porTipo?.pesquisa ?? 0).toLocaleString('pt-BR')} pesquisas e outras fontes públicas; ${eixosCont.vinculos.toLocaleString('pt-BR')} vínculos por cidade) para a escola. ${DEFINICAO_PESQUISA_REGIONAL} Produto da Simprax cedido gratuitamente à Nossa Comunidade Sustentável (NCS, CNPJ 57.498.583/0001-40).

## Endereços principais
- Capa e mapa interativo: ${dominio}/
- Todos os ${atrativos.length} lugares: ${dominio}/lugares/
- ${roteiros.length} passeios e roteiros imprimíveis: ${dominio}/passeios/
- Bússola de viagem (399 municípios do Paraná): ${dominio}/bussola/
- Atlas fotográfico (${fotos.size} imagens abertas): ${dominio}/atlas/
- Para a escola (9 eixos, 10 aulas com fotos, 4º ano, ${eixosCont.obras.toLocaleString('pt-BR')} obras / ${eixosCont.vinculos.toLocaleString('pt-BR')} vínculos): ${dominio}/escola/
- Cidades ainda sem pesquisa suficiente: ${dominio}/cidades-em-pesquisa/
- Calendário anual de festas fixas por cidade: ${dominio}/festas/
- Quem ajuda (órgãos e espaços que confirmaram informações): ${dominio}/quem-ajuda/
- Dados abertos (CSV e GeoJSON sob licença CC BY 4.0): ${dominio}/dados/
- Versões internacionais (${atrativos.length} lugares e ${roteiros.length} rotas — mesmo atlas do português, com indicação de tradução pendente onde aplicável): ${dominio}/en/ e ${dominio}/es/
- Agenda 2030 no Paraná (ODS 4, 8, 10, 11, 12, 15 e 17): ${dominio}/agenda-2030/
- Sobre o atlas, ética territorial e governança NCS: ${dominio}/sobre/

## Os 9 Eixos Territoriais
${regioes.map(r => `- [${r.nome}](${dominio}/eixo/${r.id}/): ${r.resumo}`).join('\n')}

## Os 18 Territórios Turísticos Oficiais (SETU)
${redeParana.territorios.map(t => `- [${t.nome}](${dominio}/territorio/${cidadeSlug(t.nome)}/): ${t.municipiosNaPagina} municípios na fonte estadual`).join('\n')}

## Ecossistema Nossa Comunidade Sustentável (NCS)
- Portal institucional NCS: ${NCS_URL}
- Relato público de impacto: ${NCS_URL}relato-de-impacto
- Te Amo Londrina (guia municipal com 121 lugares): ${IRMA_URL}/
- Londrina 2D (passeio histórico em 3 épocas): ${L2D_URL}
`,
);

writeFileSync(
  'dist/llms-full.txt',
  `# Te Amo Paraná — Catálogo Completo

Produto da Simprax cedido gratuitamente à Nossa Comunidade Sustentável (NCS — CNPJ 57.498.583/0001-40).
URL canônica: ${dominio}/
Contato institucional: contato@ncs.org.br

## Agenda 2030 (ODS)
${ods.map(o => `- ODS ${o.numero} — ${o.titulo}: ${o.descricaoCurta}`).join('\n')}

## Cidades da Rede (${resumoCidadesRedeTexto(redeParana.resumo)}; ${redeParana.resumo.cidadesNoMapa} cidades no mapa)
${DEFINICAO_PESQUISA_REGIONAL}

${redeParana.cidades.map(c => `- ${c.nome}${ehCidadeRegional(c) ? ' [pesquisa regional]' : ''} (Eixo ${c.eixo} · ${c.territorio}): ${dominio}/cidade/${cidadeSlug(c.nome)}/`).join('\n')}

## ${roteiros.length} Roteiros
${roteiros.map(r => `- ${r.nome} (${r.duracao}, ${r.paradas.length} paradas): ${r.subtitulo} — ${dominio}/passeios/${r.id}/`).join('\n')}

## ${atrativos.length} Lugares Mapeados
${atrativos.map(a => `- ${a.nome} (${a.cidade} · ${a.categoria} · ${a.modoLeitura ? 'Somente leitura' : a.acesso}): ${a.resumo} — ${dominio}/lugar/${a.id}/`).join('\n')}
`,
);

const buscaInfo = gerarIndiceBusca({ ler, outDir: 'dist' });
const eixosSplit = dividirEixosSeGrande({ ler, outDir: 'dist', forcar: true });
const detalhesSplit = dividirDetalhesPorEixo({ ler, outDir: 'dist' });
console.log(`${indexaveis.size} páginas indexáveis (${links.size} totais, ${idiomasInfo.totalGeradas} EN/ES), ${fotos.size} fotos, sitemap ${sitemapInfo.particionado ? `índice (${sitemapInfo.arquivos.length} partes)` : 'único'}, índice de busca (${buscaInfo.itens} itens, ${(buscaInfo.gzipBytes / 1024).toFixed(1)} KB gz${buscaInfo.particionado ? ', particionado' : ''})${eixosSplit.dividido ? `, eixos divididos (${eixosSplit.arquivos.length})` : ''}, detalhes divididos (${detalhesSplit.arquivos.length}) em ${local}`);
