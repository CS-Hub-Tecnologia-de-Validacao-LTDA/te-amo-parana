import { readFileSync } from 'node:fs';
import { BASE, IRMA_URL, L2D_URL, NCS_URL, ORIGEM, SITE_URL } from '../src/lib/rotas.ts';

const _descricaoSiteCache = new Map();

function lerResumoCapa() {
  const atr = JSON.parse(readFileSync('src/data/atrativos.json', 'utf8'));
  const rot = JSON.parse(readFileSync('src/data/roteiros.json', 'utf8'));
  const fot = JSON.parse(readFileSync('src/data/fotos.json', 'utf8')).fotos;
  const rede = JSON.parse(readFileSync('src/data/rede-parana.json', 'utf8'));
  const eixos = JSON.parse(readFileSync('src/data/eixos-escola.json', 'utf8'));
  const cidadesMapa = new Set(atr.map((a) => a.cidade)).size;
  const fichasComFoto = new Set(fot.map((f) => f.espaco)).size;
  const principais = rede.resumo.cidades;
  const regionais = rede.resumo.cidadesRegionais || 0;
  const totalObras = eixos.resumoContagens.obras;
  const totalPesquisas = eixos.resumoContagens.porTipo?.pesquisa ?? 0;
  return {
    totalCidades: rede.cidades.length,
    principais,
    regionais,
    totalLugares: atr.length,
    cidadesMapa,
    eixos: rede.resumo.eixos,
    rotas: rot.length,
    fotos: fot.length,
    fichasComFoto,
    totalObras,
    totalPesquisas,
  };
}

export function descricaoCapaCurta() {
  const r = lerResumoCapa();
  const fmt = (n) => Number(n).toLocaleString('pt-BR');
  return `Guia do Paraná: ${fmt(r.principais)} cidades (+${fmt(r.regionais)} reg.), ${fmt(r.totalLugares)} lugares em ${fmt(r.cidadesMapa)} cidades (${fmt(r.fotos)} fotos em ${fmt(r.fichasComFoto)} lugares), ${fmt(r.eixos)} eixos, ${fmt(r.rotas)} rotas e ${fmt(r.totalObras)} referências (${fmt(r.totalPesquisas)} pesquisas).`;
}

function descricaoSiteDinamica(lang = 'pt-BR') {
  if (_descricaoSiteCache.has(lang)) return _descricaoSiteCache.get(lang);
  let txt;
  try {
    const r = lerResumoCapa();
    const fmtPt = (n) => Number(n).toLocaleString('pt-BR');
    const fmtEn = (n) => Number(n).toLocaleString('en-US');
    const fmtEs = (n) => Number(n).toLocaleString('es-ES');
    if (lang === 'en') {
      txt = `Free cultural and nature atlas of Paraná (Brazil): ${fmtEn(r.totalCidades)} cities (${fmtEn(r.principais)} with dedicated research and ${fmtEn(r.regionais)} via regional research), ${fmtEn(r.totalLugares)} places in ${fmtEn(r.cidadesMapa)} mapped cities, ${fmtEn(r.eixos)} axes, ${fmtEn(r.rotas)} routes, ${fmtEn(r.fotos)} open-license photos (${fmtEn(r.fichasComFoto)} illustrated places), and ${fmtEn(r.totalObras)} references (${fmtEn(r.totalPesquisas)} research studies and other public sources). Built by Simprax, donated to NCS.`;
    } else if (lang === 'es') {
      txt = `Atlas cultural y natural gratuito de Paraná (Brasil): ${fmtEs(r.totalCidades)} ciudades (${fmtEs(r.principais)} con investigación propia y ${fmtEs(r.regionais)} mediante investigación regional), ${fmtEs(r.totalLugares)} lugares en ${fmtEs(r.cidadesMapa)} ciudades en el mapa, ${fmtEs(r.eixos)} ejes, ${fmtEs(r.rotas)} rutas, ${fmtEs(r.fotos)} fotos con licencia abierta (${fmtEs(r.fichasComFoto)} lugares ilustrados) y ${fmtEs(r.totalObras)} referencias (${fmtEs(r.totalPesquisas)} investigaciones y otras fuentes públicas). Producto Simprax cedido a NCS.`;
    } else {
      txt = `Guia gratuito do Paraná: ${fmtPt(r.totalCidades)} cidades (${fmtPt(r.principais)} com pesquisa própria e ${fmtPt(r.regionais)} pela pesquisa regional), ${fmtPt(r.totalLugares)} lugares em ${fmtPt(r.cidadesMapa)} cidades no mapa, ${fmtPt(r.eixos)} eixos, ${fmtPt(r.rotas)} rotas, ${fmtPt(r.fotos)} fotos abertas (${fmtPt(r.fichasComFoto)} lugares com foto) e ${fmtPt(r.totalObras)} referências (${fmtPt(r.totalPesquisas)} pesquisas e outras fontes públicas). Produto Simprax cedido à NCS.`;
    }
  } catch {
    if (lang === 'en') {
      txt = 'Free cultural and nature atlas of Paraná, Brazil (Simprax / NCS).';
    } else if (lang === 'es') {
      txt = 'Atlas cultural y natural gratuito de Paraná, Brasil (Simprax / NCS).';
    } else {
      txt = 'Guia gratuito do Paraná com cidades, lugares, eixos territoriais, rotas, fotos abertas e referências para a escola. Produto Simprax cedido à NCS.';
    }
  }
  _descricaoSiteCache.set(lang, txt);
  return txt;
}

export const NCS_ID = 'https://ncs.org.br/#ncs';
export const SIMPRAX_ID = 'https://www.simprax.ai/#organization';
export const WEBSITE_ID = SITE_URL + '/#website';

export function normalizarTitulo(titulo, sufixo = 'Te Amo Paraná') {
  const limpo = String(titulo).replace(/\s+/g, ' ').trim();
  if (sufixo && limpo.toLowerCase().includes(String(sufixo).toLowerCase())) {
    if (limpo.length <= 60) return limpo;
    return limpo.slice(0, 59).replace(/\s+\S*$/, '') + '…';
  }
  const completo = `${limpo} — ${sufixo}`;
  if (completo.length <= 60) return completo;
  const curto = `${limpo} | ${sufixo}`;
  if (curto.length <= 60) return curto;
  const mini = `${limpo} — Paraná`;
  if (mini.length <= 60) return mini;
  if (limpo.length <= 60) return limpo;
  return limpo.slice(0, 59).replace(/\s+\S*$/, '') + '…';
}

export function normalizarDescricao(desc, complemento = 'Atlas gratuito Te Amo Paraná, produto da Simprax cedido à NCS.') {
  let texto = String(desc || '').replace(/\s+/g, ' ').trim();
  if (texto.length < 90) {
    const sep = /[.!?]$/.test(texto) ? ' ' : '. ';
    texto = `${texto}${sep}${complemento}`;
  }
  if (texto.length > 160) {
    texto = texto.slice(0, 156).replace(/\s+\S*$/, '') + '…';
  }
  return texto;
}

export function altFoto(f, a) {
  if (!f) return '';
  const base = String(f.legenda || '').trim();
  if (base.length >= 25) return base;
  const nome = a ? (a.nome || a.nomeCurto) : 'Paraná';
  const cidade = a?.cidade ? `, ${a.cidade} (PR)` : ' (PR)';
  return `${base} — ${nome}${cidade}`;
}

export function tipoLugarSchema(a) {
  const txt = `${a.id} ${a.nome} ${a.subtipo || ''}`.toLowerCase();
  if (/\b(museu|memorial|acervo|casa da mem[oó]ria|casa de cultura|ecomuseu)\b/.test(txt)) return 'Museum';
  if (/\b(catedral|igreja|capela|santu[aá]rio|mesquita|templo|par[oó]quia|mosteiro|bas[ií]lica)\b/.test(txt)) return 'PlaceOfWorship';
  if (/\b(parque|bosque|jardim bot[aâ]nico|mata|lago|cataratas|salto|cachoeira|c[aâ]nion|furna|ilha|serra|pico|morro|gruta|reserva|esta[çc][aã]o ecol[oó]gica|rio)\b/.test(txt)) return 'Park';
  if (/\b(caf[eé]|cafeteria|confeitaria|torta)\b/.test(txt)) return 'CafeOrCoffeeShop';
  if (a.categoria === 'sabores' || /\b(restaurante|mercado|mercad[aã]o|feira|vin[ií]cola|cervejaria|bierweg|malte|cacha[çc]a|erva-mate)\b/.test(txt)) return 'Restaurant';
  if (/\b(teatro|cine|[oó]pera|concha|audit[oó]rio)\b/.test(txt)) return 'PerformingArtsTheater';
  if (/\b(campus|uel|ufpr|uem|uepg|unioeste|unicentro|universidade)\b/.test(txt)) return 'CollegeOrUniversity';
  if (a.categoria === 'patrimonio') return 'LandmarksOrHistoricalBuildings';
  return 'TouristAttraction';
}

export function entidadesBase({ lang = 'pt-BR' } = {}) {
  return [
    {
      '@type': ['NGO', 'Organization'],
      '@id': NCS_ID,
      name: 'Nossa Comunidade Sustentável (NCS)',
      alternateName: 'NCS',
      url: NCS_URL,
      email: 'contato@ncs.org.br',
      taxID: '57.498.583/0001-40',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Londrina',
        addressRegion: 'PR',
        addressCountry: 'BR',
      },
      sameAs: ['https://ncs.org.br/sobre', 'https://ncs.org.br/transparencia'],
    },
    {
      '@type': 'Organization',
      '@id': SIMPRAX_ID,
      name: 'Simprax',
      url: 'https://www.simprax.ai/',
    },
    {
      '@type': 'WebSite',
      '@id': WEBSITE_ID,
      name: 'Te Amo Paraná',
      url: SITE_URL + '/',
      inLanguage: lang,
      description: descricaoSiteDinamica(lang),
      publisher: { '@id': NCS_ID },
      creator: { '@id': SIMPRAX_ID },
      isPartOf: { '@type': 'WebSite', url: NCS_URL, name: 'Nossa Comunidade Sustentável (NCS)' },
    },
  ];
}

export function breadcrumb(itens) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: itens.map(([name, item], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item,
    })),
  };
}

export function imageObject(f, a, baseUrl = SITE_URL) {
  if (!f) return null;
  const contentUrl = `${baseUrl}/${f.arquivo}`;
  return {
    '@type': 'ImageObject',
    contentUrl,
    url: contentUrl,
    width: f.largura,
    height: f.altura,
    caption: altFoto(f, a),
    creditText: `${f.autor} · ${f.acervo} · ${f.licenca}`,
    creator: { '@type': 'Person', name: f.autor },
    license: f.licencaUrl,
    acquireLicensePage: f.origem,
  };
}

export function jsonLdHome() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      ...entidadesBase(),
      {
        '@type': 'WebPage',
        '@id': SITE_URL + '/#webpage',
        url: SITE_URL + '/',
        name: 'Te Amo Paraná — Atlas Cultural e Turístico',
        description: descricaoSiteDinamica(),
        inLanguage: 'pt-BR',
        isPartOf: { '@id': WEBSITE_ID },
        about: { '@type': 'State', name: 'Paraná', containedInPlace: { '@type': 'Country', name: 'Brasil' } },
        primaryImageOfPage: {
          '@type': 'ImageObject',
          url: SITE_URL + '/og-te-amo-parana.png?v=20261213',
          width: 1200,
          height: 630,
        },
        relatedLink: [NCS_URL, IRMA_URL + '/', L2D_URL],
      },
      breadcrumb([
        ['NCS', NCS_URL],
        ['Te Amo Paraná', SITE_URL + '/'],
      ]),
    ],
  };
}

export function jsonLdLugar({ a, estudo, fotosAqui, url, regiao, categoria, cidadeUrl }) {
  const imagens = fotosAqui.map(f => imageObject(f, a)).filter(Boolean);
  const lugar = {
    '@type': tipoLugarSchema(a),
    '@id': url + '#place',
    name: a.nome,
    description: a.resumo,
    url,
    address: {
      '@type': 'PostalAddress',
      ...(estudo ? {} : { streetAddress: a.endereco }),
      addressLocality: a.cidade || 'Paraná',
      addressRegion: 'PR',
      addressCountry: 'BR',
    },
    isAccessibleForFree: a.acesso === 'Gratuito',
    publicAccess: !estudo,
  };
  // Regra ética: fichas em modoLeitura (terras indígenas, quilombos, sítios sensíveis ou áreas privadas)
  // NUNCA publicam GeoCoordinates no JSON-LD.
  if (!estudo && Array.isArray(a.coords)) {
    lugar.geo = { '@type': 'GeoCoordinates', latitude: a.coords[1], longitude: a.coords[0] };
  }
  if (imagens.length) lugar.image = imagens.length === 1 ? imagens[0] : imagens;
  if (a.linkOficial && /^https:\/\//.test(a.linkOficial)) lugar.sameAs = [a.linkOficial];
  if (a.faixaPreco && a.faixaPreco !== 'Gratuito') lugar.priceRange = a.faixaPreco;

  const crumbs = [
    ['NCS', NCS_URL],
    ['Te Amo Paraná', SITE_URL + '/'],
    ['Lugares', SITE_URL + '/lugares/'],
  ];
  if (cidadeUrl && a.cidade) crumbs.push([a.cidade, cidadeUrl]);
  crumbs.push([a.nomeCurto, url]);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      ...entidadesBase(),
      lugar,
      {
        '@type': 'WebPage',
        '@id': url + '#webpage',
        url,
        name: normalizarTitulo(a.nome),
        description: normalizarDescricao(a.resumo),
        inLanguage: 'pt-BR',
        isPartOf: { '@id': WEBSITE_ID },
        mainEntity: { '@id': url + '#place' },
        about: [a.cidade, regiao, categoria].filter(Boolean),
      },
      breadcrumb(crumbs),
    ],
  };
}

export function jsonLdPasseio({ r, x, pontos, foto, url }) {
  const trip = {
    '@type': 'TouristTrip',
    '@id': url + '#trip',
    name: x.titulo,
    description: x.convite,
    url,
    touristType: r.perfil,
    itinerary: {
      '@type': 'ItemList',
      numberOfItems: pontos.length,
      itemListElement: pontos.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: p.nome,
        url: `${SITE_URL}/lugar/${p.id}/`,
      })),
    },
    provider: { '@id': NCS_ID },
  };
  if (foto) trip.image = imageObject(foto, pontos[0]);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      ...entidadesBase(),
      trip,
      breadcrumb([
        ['NCS', NCS_URL],
        ['Te Amo Paraná', SITE_URL + '/'],
        ['Passeios', SITE_URL + '/passeios/'],
        [x.titulo, url],
      ]),
    ],
  };
}

export function jsonLdArtigo({ titulo, descricao, url, secaoNome, secaoUrl, foto, lugar, tipo = 'Article' }) {
  const art = {
    '@type': tipo,
    '@id': url + '#article',
    headline: titulo,
    name: titulo,
    description: normalizarDescricao(descricao),
    url,
    inLanguage: 'pt-BR',
    author: { '@id': NCS_ID },
    publisher: { '@id': NCS_ID },
    isPartOf: { '@id': WEBSITE_ID },
  };
  if (foto) art.image = imageObject(foto, lugar);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      ...entidadesBase(),
      art,
      breadcrumb([
        ['NCS', NCS_URL],
        ['Te Amo Paraná', SITE_URL + '/'],
        [secaoNome, secaoUrl],
        [titulo, url],
      ]),
    ],
  };
}

export function jsonLdColecao({ titulo, descricao, url, itens, secaoPai, tipoPagina = 'CollectionPage' }) {
  const crumbs = [
    ['NCS', NCS_URL],
    ['Te Amo Paraná', SITE_URL + '/'],
  ];
  if (secaoPai) crumbs.push(secaoPai);
  crumbs.push([titulo, url]);

  const page = {
    '@type': tipoPagina,
    '@id': url + '#webpage',
    url,
    name: normalizarTitulo(titulo),
    description: normalizarDescricao(descricao),
    inLanguage: 'pt-BR',
    isPartOf: { '@id': WEBSITE_ID },
    publisher: { '@id': NCS_ID },
  };
  if (itens?.length) {
    page.mainEntity = {
      '@type': 'ItemList',
      numberOfItems: itens.length,
      itemListElement: itens.slice(0, 80).map((it, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: it.nome,
        url: it.url,
      })),
    };
  }
  return {
    '@context': 'https://schema.org',
    '@graph': [...entidadesBase(), page, breadcrumb(crumbs)],
  };
}

export function jsonLdCidade({ cid, reg, desc, url, locaisCidade }) {
  const place = {
    '@type': ['City', 'Place'],
    '@id': url + '#place',
    name: cid.nome,
    url,
    containedInPlace: {
      '@type': 'State',
      name: 'Paraná',
      containedInPlace: { '@type': 'Country', name: 'Brasil' },
    },
    additionalProperty: [
      {
        '@type': 'PropertyValue',
        name: 'Território turístico oficial (SETU-PR)',
        value: cid.territorio,
      },
      {
        '@type': 'PropertyValue',
        name: 'Eixo territorial',
        value: reg.nome,
      },
    ],
  };

  const page = {
    '@type': 'CollectionPage',
    '@id': url + '#webpage',
    url,
    name: normalizarTitulo(`${cid.nome}, Paraná`),
    description: normalizarDescricao(desc),
    inLanguage: 'pt-BR',
    isPartOf: { '@id': WEBSITE_ID },
    publisher: { '@id': NCS_ID },
    about: { '@id': url + '#place' },
  };
  if (locaisCidade?.length) {
    page.mainEntity = {
      '@type': 'ItemList',
      numberOfItems: locaisCidade.length,
      itemListElement: locaisCidade.slice(0, 80).map((a, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: a.nome,
        url: `${SITE_URL}/lugar/${a.id}/`,
      })),
    };
  }
  return {
    '@context': 'https://schema.org',
    '@graph': [
      ...entidadesBase(),
      place,
      page,
      breadcrumb([
        ['NCS', NCS_URL],
        ['Te Amo Paraná', SITE_URL + '/'],
        [reg.nomeCurto, `${SITE_URL}/eixo/${reg.id}/`],
        [`${cid.nome}, Paraná`, url],
      ]),
    ],
  };
}

export function jsonLdPaginaSimples({ titulo, descricao, url, tipo = 'WebPage', secaoPai }) {
  const crumbs = [
    ['NCS', NCS_URL],
    ['Te Amo Paraná', SITE_URL + '/'],
  ];
  if (secaoPai) crumbs.push(secaoPai);
  crumbs.push([titulo, url]);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      ...entidadesBase(),
      {
        '@type': tipo,
        '@id': url + '#webpage',
        url,
        name: normalizarTitulo(titulo),
        description: normalizarDescricao(descricao),
        inLanguage: 'pt-BR',
        isPartOf: { '@id': WEBSITE_ID },
        publisher: { '@id': NCS_ID },
      },
      breadcrumb(crumbs),
    ],
  };
}

export function jsonLdDataset({ titulo, descricao, url, versao, edicao = null, licencaUrl, arquivos }) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      ...entidadesBase(),
      {
        '@type': 'Dataset',
        '@id': `${url}#dataset`,
        name: titulo,
        description: normalizarDescricao(descricao),
        url,
        version: edicao ? `${edicao} (${versao})` : versao,
        dateModified: versao,
        citation: `${SITE_URL}/como-citar/`,
        inLanguage: 'pt-BR',
        license: licencaUrl,
        isAccessibleForFree: true,
        creator: { '@id': SIMPRAX_ID },
        publisher: { '@id': NCS_ID },
        spatialCoverage: {
          '@type': 'Place',
          name: 'Paraná, Brasil',
        },
        distribution: (arquivos || []).map((arq) => ({
          '@type': 'DataDownload',
          name: arq.nome,
          encodingFormat: arq.formato,
          contentUrl: `${SITE_URL}${arq.caminho}`,
          contentSize: `${(arq.bytes / 1024).toFixed(1)} KB`,
        })),
      },
      breadcrumb([
        ['NCS', NCS_URL],
        ['Te Amo Paraná', SITE_URL + '/'],
        ['Dados abertos', url],
      ]),
    ],
  };
}

export function rodapeInstitucionalHtml(escuro = false) {
  const tag = escuro ? 'div' : 'footer';
  const cls = escuro ? 'rt-ncs-rodape' : 'hub-rodape';
  return `<${tag} class="${cls}">
    <p><strong>Te Amo Paraná</strong> — produto da <a href="https://www.simprax.ai/" target="_blank" rel="noopener noreferrer">Simprax</a> cedido gratuitamente à <a href="${NCS_URL}">Nossa Comunidade Sustentável (NCS)</a> (CNPJ 57.498.583/0001-40). Metodologia nascida no Te Amo Londrina, com a Prof.ª Eliane Aparecida Candoti. Acesso público, sem cadastro e sem anúncios.</p>
    <div class="hub-rodape-links">
      <a href="${BASE}/sobre/">Sobre o Atlas</a>
      <a href="${BASE}/dados/">Dados abertos</a>
      <a href="${BASE}/como-citar/">Como citar</a>
      <a href="${BASE}/errata/">Erratas</a>
      <a href="${BASE}/quem-ajuda/">Quem ajuda</a>
      <a href="${BASE}/acessibilidade/">Acessibilidade</a>
      <a href="${BASE}/agenda-2030/">Agenda 2030 (ODS)</a>
      <a href="${BASE}/escola/">Para a Escola</a>
      <a href="${BASE}/festas/">Festas</a>
      <a href="${BASE}/quarto-ano/rotulo/">4º Ano</a>
      <a href="${IRMA_URL}/">Te Amo Londrina ↗</a>
      <a href="${L2D_URL}">Londrina 2D ↗</a>
      <a href="${NCS_URL}relato-de-impacto">Relato de Impacto NCS ↗</a>
    </div>
  </${tag}>`;
}

export function scriptJsonLd(obj) {
  return `<script type="application/ld+json">${JSON.stringify(obj).replaceAll('<', '\\u003c')}</script>`;
}

export { BASE, IRMA_URL, L2D_URL, NCS_URL, ORIGEM, SITE_URL };
