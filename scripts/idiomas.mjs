// Gerador de páginas em Inglês (/en/) e Espanhol (/es/) — Frente 05 (Decisão D4) e P17.10.
// Sem dependências externas; gerado dos mesmos dados do português (todos os lugares e todas as rotas),
// sinalizando "translation pending" / "traducción pendiente" nas fichas e rotas ainda em português.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { ehModoLeitura } from '../src/lib/modoLeitura.ts';
import { formatarAcessibilidadeTexto } from '../src/lib/acessibilidadeLocal.ts';
import { DEFINICAO_PESQUISA_REGIONAL_EN, DEFINICAO_PESQUISA_REGIONAL_ES } from '../src/lib/segundoNivel.ts';
import { ehPesquisaParaAula, rotuloTipoObra } from '../src/lib/tipoObra.ts';
import { renderSecaoLeituraAprofundada } from '../src/lib/leituraAprofundada.ts';
import { avisoRevisaoHtml } from '../src/lib/revisao.ts';
import {
  BASE,
  NCS_ID,
  NCS_URL,
  SITE_URL,
  WEBSITE_ID,
  altFoto,
  breadcrumb,
  entidadesBase,
  imageObject,
  normalizarDescricao,
  normalizarTitulo,
  scriptJsonLd,
  tipoLugarSchema,
} from './seo-jsonld.mjs';

const UI = {
  en: {
    langTag: 'en',
    nomeSite: 'Te Amo Paraná',
    pular: 'Skip to content',
    barraLabel: 'Accessibility and language',
    seletorLabel: 'Language',
    avisoIa: 'Machine-assisted translation reviewed by AI; confirm opening hours and practical details on the official site.',
    voltarHome: '← Te Amo Paraná (EN)',
    navLugaresLabel: 'Places',
    navRotasLabel: 'Routes',
    navSobre: 'About',
    navPt: 'Versão completa em português',
    homeSelo: 'Free Cultural & Nature Atlas · Paraná, Brazil',
    homeTitulo: 'Te Amo Paraná — English Guide',
    homeCtaMapa: 'Open interactive map (Portuguese)',
    homeCtaSobre: 'About the atlas',
    homeSecRotasSufixo: 'Routes in Paraná',
    homeSecLugaresSufixo: 'Places in Paraná',
    homeSecLugaresTraduzidos: 'Translated place guides',
    homeSecLugaresPendentes: 'More places in the atlas (translation pending)',
    traducaoPendente: 'translation pending',
    avisoRotaPendente: 'Translation pending: this route keeps its original Portuguese text below until translated.',
    verFicha: 'Read place guide →',
    verRota: 'Open route →',
    sobreSelo: 'Digital Public Good · Open Source · Zero Tracking',
    sobreTitulo: 'About Te Amo Paraná',
    sobreLead: 'Te Amo Paraná is a free cultural, historical, and educational atlas of the State of Paraná (Brazil), built by Simprax and donated at no cost to Nossa Comunidade Sustentável (NCS, CNPJ 57.498.583/0001-40). Methodology born in Te Amo Londrina, with Prof. Eliane Aparecida Candoti.',
    sobreTexto2: 'Territorial ethics: Indigenous lands, quilombola and faxinalense communities, vulnerable archaeological sites, and restricted private areas are published in reading-only mode, without GPS coordinates or open-visitation pins.',
    sobreVoltar: 'Back to English guide',
    lugarPorQue: 'Why visit',
    lugarPorQueLeitura: 'Why study this place',
    lugarMemoria: 'From the memory of this place',
    lugarAntes: 'Before you go',
    lugarAprofundar: 'Further reading',
    lugarHorarios: 'Opening hours',
    lugarConfirmar: 'Confirm opening hours and access conditions on the official site before visiting.',
    lugarEndereco: 'Location',
    lugarAcesso: 'Access',
    lugarDuracao: 'Suggested visit',
    lugarAlerta: 'Current access notice',
    lugarAcessibilidade: 'Accessibility',
    lugarConfirmarAcesso: 'Confirm physical accessibility conditions on site before visiting.',
    lugarUsoNaoComercial: 'Non-commercial use',
    lugarSiteOficial: 'Official website ↗',
    lugarComoChegar: 'Directions (Google Maps) ↗',
    lugarModoLeitura: 'Reading & research only. This entry does not indicate open visitation and publishes no GPS route.',
    lugarEstudosTitulo: 'References & research (original Portuguese titles)',
    lugarEstudosNota: 'Titles and author names below remain in their original Portuguese source form (free translation note: research studies and public references about this municipality and region cataloged for non-commercial educational use).',
    lugarFonte: 'Open source ↗',
    lugarCorrigir: 'Suggest a correction by email',
    lugarVersaoPt: 'Read full Portuguese entry →',
    rotaParadas: 'Stops along this route',
    rotaLeituras: 'Readings along this route',
    rotaModoLeitura: 'Reading & research route. This sequence does not indicate open visitation or publish GPS navigation.',
    rotaPergunta: 'Guiding question',
    rotaEmPt: 'Full guide in Portuguese',
    rotaVersaoPt: 'Open printable Portuguese sheet →',
    fonteGrupoLabel: 'Font size',
    fontePadrao: 'Default text size',
    fonteMaior1: 'Larger text (level 1)',
    fonteMaior2: 'Larger text (level 2)',
    altoContraste: 'High contrast',
    ogLocale: 'en_US',
    ogAltPadrao: 'Te Amo Paraná — Free cultural and nature atlas of Paraná, Brazil',
    assuntoCorrecao: 'Correction (EN)',
    rodapeTexto: 'Te Amo Paraná — product by Simprax donated free of charge to Nossa Comunidade Sustentável (NCS, CNPJ 57.498.583/0001-40). Free public access, no ads, no registration.',
    acessoMap: {
      'Gratuito': 'Free admission',
      'Fachada / área externa': 'Facade / exterior area',
      'Somente em eventos/jogos': 'Events and match days only',
      'Consumo local': 'Local consumption',
      'Ingressos / agendamento': 'Tickets / booking required',
      'Visitação agendada pelo Museu do Milênio: R$ 20 por pessoa': 'Guided visit booked via Museu do Milênio: R$ 20 per person',
    },
  },
  es: {
    langTag: 'es',
    nomeSite: 'Te Amo Paraná',
    pular: 'Saltar al contenido',
    barraLabel: 'Accesibilidad e idioma',
    seletorLabel: 'Idioma',
    avisoIa: 'Traducción automática revisada por IA; confirme horarios y datos prácticos en el sitio oficial del lugar.',
    voltarHome: '← Te Amo Paraná (ES)',
    navLugaresLabel: 'Lugares',
    navRotasLabel: 'Rutas',
    navSobre: 'Acerca de',
    navPt: 'Versión completa en portugués',
    homeSelo: 'Atlas Cultural y Natural Gratuito · Paraná, Brasil',
    homeTitulo: 'Te Amo Paraná — Guía en Español',
    homeCtaMapa: 'Abrir mapa interactivo (portugués)',
    homeCtaSobre: 'Acerca del atlas',
    homeSecRotasSufixo: 'Rutas en Paraná',
    homeSecLugaresSufixo: 'Lugares en Paraná',
    homeSecLugaresTraduzidos: 'Fichas traducidas',
    homeSecLugaresPendentes: 'Más lugares del atlas (traducción pendiente)',
    traducaoPendente: 'traducción pendiente',
    avisoRotaPendente: 'Traducción pendiente: esta ruta conserva su texto original en portugués mientras se prepara la traducción.',
    verFicha: 'Abrir ficha del lugar →',
    verRota: 'Abrir ruta →',
    sobreSelo: 'Bien Público Digital · Código Abierto · Sin Rastreo',
    sobreTitulo: 'Acerca de Te Amo Paraná',
    sobreLead: 'Te Amo Paraná es un atlas cultural, histórico y educativo gratuito del estado de Paraná (Brasil), creado por Simprax y cedido sin costo a Nossa Comunidade Sustentável (NCS, CNPJ 57.498.583/0001-40). Metodología nacida en Te Amo Londrina, con la Prof.ª Eliane Aparecida Candoti.',
    sobreTexto2: 'Ética territorial: tierras indígenas, comunidades quilombolas y faxinalenses, sitios arqueológicos vulnerables y áreas privadas restringidas se publican en modo lectura, sin coordenadas GPS ni invitación a visita libre.',
    sobreVoltar: 'Volver a la guía en español',
    lugarPorQue: 'Por qué visitar',
    lugarPorQueLeitura: 'Por qué estudiar este lugar',
    lugarMemoria: 'De la memoria del lugar',
    lugarAntes: 'Antes de ir',
    lugarAprofundar: 'Para profundizar',
    lugarHorarios: 'Horarios',
    lugarConfirmar: 'Confirme los horarios y las condiciones de acceso en el sitio oficial antes de salir.',
    lugarEndereco: 'Ubicación',
    lugarAcesso: 'Acceso',
    lugarDuracao: 'Visita sugerida',
    lugarAlerta: 'Aviso de acceso y condiciones',
    lugarAcessibilidade: 'Accesibilidad',
    lugarConfirmarAcesso: 'Confirme las condiciones de accesibilidad física en el lugar antes de visitar.',
    lugarUsoNaoComercial: 'Uso no comercial',
    lugarSiteOficial: 'Sitio oficial ↗',
    lugarComoChegar: 'Cómo llegar (Google Maps) ↗',
    lugarModoLeitura: 'Solo lectura e investigación. Esta ficha no indica acceso libre ni publica ruta GPS.',
    lugarEstudosTitulo: 'Referencias e investigaciones (títulos originales en portugués)',
    lugarEstudosNota: 'Los títulos y nombres de autores se mantienen en portugués tal como en la fuente original (nota de traducción libre: investigaciones y fuentes públicas sobre el municipio y la región catalogadas para uso educativo no comercial).',
    lugarFonte: 'Consultar fuente ↗',
    lugarCorrigir: 'Sugerir corrección por correo',
    lugarVersaoPt: 'Leer ficha completa en portugués →',
    rotaParadas: 'Paradas de esta ruta',
    rotaLeituras: 'Lecturas de esta ruta',
    rotaModoLeitura: 'Ruta solo de lectura e investigación. Esta secuencia no indica visita libre ni publica navegación GPS.',
    rotaPergunta: 'Pregunta guía',
    rotaEmPt: 'Ficha completa en portugués',
    rotaVersaoPt: 'Abrir hoja imprimible en portugués →',
    fonteGrupoLabel: 'Tamaño de fuente',
    fontePadrao: 'Tamaño de fuente estándar',
    fonteMaior1: 'Aumentar fuente (nivel 1)',
    fonteMaior2: 'Aumentar fuente (nivel 2)',
    altoContraste: 'Alto contraste',
    ogLocale: 'es_ES',
    ogAltPadrao: 'Te Amo Paraná — Atlas cultural y natural gratuito de Paraná, Brasil',
    assuntoCorrecao: 'Sugerencia de corrección (ES)',
    rodapeTexto: 'Te Amo Paraná — producto de Simprax cedido gratuitamente a Nossa Comunidade Sustentável (NCS, CNPJ 57.498.583/0001-40). Acceso público gratuito, sin anuncios y sin registro.',
    acessoMap: {
      'Gratuito': 'Entrada gratuita',
      'Fachada / área externa': 'Fachada / área externa',
      'Somente em eventos/jogos': 'Solo en eventos o partidos',
      'Consumo local': 'Consumo local',
      'Ingressos / agendamento': 'Entradas / reserva previa',
      'Visitação agendada pelo Museu do Milênio: R$ 20 por pessoa': 'Visita agendada por el Museu do Milênio: R$ 20 por persona',
    },
  },
};

const ALERTAS_SITUACAO = {
  en: {
    'mrt-estrada-graciosa': 'Mountain highway subject to dense fog and preventive closures during heavy rain: check DER/PR road conditions before driving.',
    'pgu-ilha-do-mel': 'Protected conservation unit with daily visitor limits: confirm ferry schedules and IAT environmental rules before visiting.',
    'clb-gruta-bacaetava': 'Confirm opening calendar, advance booking and any ongoing accessibility works at turismo.colombo.pr.gov.br before visiting.',
    'grq-superagui-salto-morato': 'Federal conservation unit (ICMBio): access depends on sea conditions and road PR-405; respect local caiçara communities.',
    'tbg-canion-guartela': 'State conservation unit (IAT): trails may close during heavy rain; rock art sites are reading-only, without public coordinates.',
    'cwb-largo-da-ordem': 'Restoration and expansion of Solar do Barão authorized by Curitiba City Hall — confirm ongoing works and relocated collections on the official portal before visiting.',
  },
  es: {
    'mrt-estrada-graciosa': 'Carretera de sierra sujeta a niebla y cierres preventivos en caso de lluvia fuerte: consulte DER/PR antes de viajar.',
    'pgu-ilha-do-mel': 'Unidad de conservación con límite diario de visitantes: confirme los embarques y reglas ambientales del IAT antes de ir.',
    'clb-gruta-bacaetava': 'Confirme el calendario de apertura, la reserva previa y el avance de obras de accesibilidad en turismo.colombo.pr.gov.br antes de ir.',
    'grq-superagui-salto-morato': 'Unidad de conservación federal (ICMBio): el acceso depende de las condiciones marítimas y de la carretera PR-405; respete a las comunidades caiçaras locales.',
    'tbg-canion-guartela': 'Unidad de conservación estatal (IAT): los senderos pueden cerrar con lluvias fuertes; las pinturas rupestres son solo de lectura, sin coordenadas.',
    'cwb-largo-da-ordem': 'Restauración y ampliación del Solar do Barão autorizadas por la Alcaldía de Curitiba — confirme el avance de las obras y las colecciones reubicadas en el portal oficial antes de ir.',
  },
};

function traduzirTempoVisita(tempo, lang) {
  if (!tempo) return '';
  let s = String(tempo);
  if (lang === 'en') {
    s = s
      .replace(/\(com paradas nos recantos\)/gi, '(with scenic stops)')
      .replace(/Meio dia a 1 dia/gi, 'Half day to 1 day')
      .replace(/Dia inteiro/gi, 'Full day')
      .replace(/\b(\d+)\s+a\s+(\d+)\s+dias\b/gi, '$1 to $2 days')
      .replace(/\ba\b/g, 'to');
  } else {
    s = s
      .replace(/\(com paradas nos recantos\)/gi, '(con paradas en los miradores)')
      .replace(/Meio dia a 1 dia/gi, 'Medio día a 1 día')
      .replace(/Dia inteiro/gi, 'Día completo')
      .replace(/\bdias\b/gi, 'días');
  }
  return s;
}

function traduzirMetaFoto(valor, lang) {
  const s = String(valor || '');
  if (lang === 'en') {
    return s.replace(/^Dom[ií]nio p[uú]blico$/i, 'Public domain').replace(/^s\.d\.$/i, 'n.d.');
  }
  return s.replace(/^Dom[ií]nio p[uú]blico$/i, 'Dominio público').replace(/^s\.d\.$/i, 's.f.');
}

export function hashCamposTexto(obj) {
  return createHash('sha256').update(JSON.stringify(obj)).digest('hex').slice(0, 16);
}

export function carregarTraducoes() {
  const atrativosEn = JSON.parse(readFileSync('src/data/i18n/atrativos.en.json', 'utf8'));
  const atrativosEs = JSON.parse(readFileSync('src/data/i18n/atrativos.es.json', 'utf8'));
  const roteirosEn = JSON.parse(readFileSync('src/data/i18n/roteiros.en.json', 'utf8'));
  const roteirosEs = JSON.parse(readFileSync('src/data/i18n/roteiros.es.json', 'utf8'));
  const paradasEn = JSON.parse(readFileSync('src/data/i18n/paradas.en.json', 'utf8'));
  const paradasEs = JSON.parse(readFileSync('src/data/i18n/paradas.es.json', 'utf8'));

  const roteirosLista = JSON.parse(readFileSync('src/data/roteiros.json', 'utf8'));

  const caminhosTraduzidos = new Set(['/', '/sobre/']);
  for (const id of Object.keys(atrativosEn)) caminhosTraduzidos.add(`/lugar/${id}/`);
  for (const r of roteirosLista) caminhosTraduzidos.add(`/passeios/${r.id}/`);

  return { atrativosEn, atrativosEs, roteirosEn, roteirosEs, paradasEn, paradasEs, caminhosTraduzidos };
}

export function caminhoNoIdioma(ptPath, lang) {
  if (lang === 'pt') return ptPath;
  return ptPath === '/' ? `/${lang}/` : `/${lang}${ptPath}`;
}

export function linksHreflangHtml(ptPath, dominio = SITE_URL) {
  const uPt = dominio + caminhoNoIdioma(ptPath, 'pt');
  const uEn = dominio + caminhoNoIdioma(ptPath, 'en');
  const uEs = dominio + caminhoNoIdioma(ptPath, 'es');
  return [
    `<link rel="alternate" hreflang="pt-BR" href="${uPt}" />`,
    `<link rel="alternate" hreflang="en" href="${uEn}" />`,
    `<link rel="alternate" hreflang="es" href="${uEs}" />`,
    `<link rel="alternate" hreflang="x-default" href="${uPt}" />`,
  ].join('\n    ');
}

export function seletorIdiomaHtml(ptPath, langAtual, base = BASE) {
  const itens = [
    ['pt', 'PT', 'Português'],
    ['en', 'EN', 'English'],
    ['es', 'ES', 'Español'],
  ];
  const links = itens
    .map(([cod, sig, nome]) => {
      const href = base + caminhoNoIdioma(ptPath, cod);
      const ativo = cod === langAtual ? ' aria-current="page"' : '';
      return `<a href="${href}" lang="${cod === 'pt' ? 'pt-BR' : cod}" hreflang="${cod === 'pt' ? 'pt-BR' : cod}" aria-label="${nome}"${ativo}>${sig}</a>`;
    })
    .join('');
  return `<div class="barra-a11y-grupo barra-a11y-idiomas" data-seletor-idioma role="group" aria-label="Idioma / Language">${links}</div>`;
}

export function injetarTraducaoNaPaginaPt(htmlDoc, ptPath, dominio = SITE_URL, base = BASE) {
  let out = htmlDoc;
  const uEn = dominio + caminhoNoIdioma(ptPath, 'en');
  const uEs = dominio + caminhoNoIdioma(ptPath, 'es');
  if (!out.includes('hreflang="en"')) {
    out = out.replace(
      /(<link rel="alternate" hreflang="pt-BR" href="[^"]*"\s*\/?>)/,
      `$1\n    <link rel="alternate" hreflang="en" href="${uEn}" />\n    <link rel="alternate" hreflang="es" href="${uEs}" />`,
    );
  }
  if (!out.includes('data-seletor-idioma')) {
    const seletor = seletorIdiomaHtml(ptPath, 'pt', base);
    out = out.replace('<span class="barra-a11y-status"', `${seletor}\n  <span class="barra-a11y-status"`);
  }
  return out;
}

function barraIdioma(lang, ptPath) {
  const ui = UI[lang];
  return `<a class="pular-conteudo" href="#edicao">${ui.pular}</a>
<nav class="barra-a11y" aria-label="${ui.barraLabel}">
  <div class="barra-a11y-grupo" role="group" aria-label="${ui.fonteGrupoLabel}">
    <button type="button" data-a11y-fonte="0" aria-label="${ui.fontePadrao}" aria-pressed="true">A</button>
    <button type="button" data-a11y-fonte="1" aria-label="${ui.fonteMaior1}" aria-pressed="false">A+</button>
    <button type="button" data-a11y-fonte="2" aria-label="${ui.fonteMaior2}" aria-pressed="false">A++</button>
  </div>
  <button type="button" data-a11y-contraste aria-pressed="false">${ui.altoContraste}</button>
  ${seletorIdiomaHtml(ptPath, lang, BASE)}
  <span class="barra-a11y-status" role="status" aria-live="polite"></span>
</nav>`;
}

function topoIdioma(lang, { totalLugares, totalRotas }) {
  const ui = UI[lang];
  return `<nav class="hub-topo" aria-label="${ui.nomeSite}">
    <a href="${BASE}/${lang}/">${ui.voltarHome}</a>
    <div class="hub-topo-links">
      <a href="${BASE}/${lang}/#places">${totalLugares} ${ui.navLugaresLabel}</a>
      <a href="${BASE}/${lang}/#routes">${totalRotas} ${ui.navRotasLabel}</a>
      <a href="${BASE}/${lang}/sobre/">${ui.navSobre}</a>
      <a href="${BASE}/" hreflang="pt-BR">${ui.navPt}</a>
    </div>
  </nav>`;
}

function rodapeIdioma(lang) {
  const ui = UI[lang];
  return `<footer class="hub-rodape">
    <p>${ui.rodapeTexto}</p>
    <div class="hub-rodape-links">
      <a href="${BASE}/${lang}/">${lang === 'en' ? 'English Home' : 'Inicio en Español'}</a>
      <a href="${BASE}/${lang}/sobre/">${ui.navSobre}</a>
      <a href="${BASE}/" hreflang="pt-BR">Te Amo Paraná (PT-BR)</a>
      <a href="${NCS_URL}">NCS ↗</a>
    </div>
  </footer>`;
}

function normalizarComparacao(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function formatarEnderecoIdioma(endereco, cidade, h) {
  const end = String(endereco || '').trim();
  if (!end) return `${h(cidade)}, Paraná`;
  if (cidade && normalizarComparacao(end).includes(normalizarComparacao(cidade))) {
    return `<span lang="pt-BR">${h(end)}</span>`;
  }
  return `<span lang="pt-BR">${h(end)}</span> — ${h(cidade)}, Paraná`;
}

function montarDocumento({ modelo, lang, ptPath, titulo, descricao, estilo, htmlMain, jsonLd, h, dominio, ogType = 'article', ogImageAlt = '' }) {
  const ui = UI[lang];
  const pathFinal = caminhoNoIdioma(ptPath, lang);
  const canon = dominio + pathFinal;
  const nome = normalizarTitulo(titulo, 'Te Amo Paraná');
  const resumo = normalizarDescricao(
    descricao,
    lang === 'en'
      ? 'Free cultural and nature atlas of Paraná, Brazil (Simprax / NCS).'
      : 'Atlas cultural y natural gratuito de Paraná, Brasil (Simprax / NCS).',
  );
  const altOg = ogImageAlt || ui.ogAltPadrao;
  const campos = {
    description: resumo,
    'og:description': resumo,
    'twitter:description': resumo,
    'og:title': nome,
    'twitter:title': nome,
    'og:type': ogType,
    'og:locale': ui.ogLocale,
    'og:url': canon,
    'og:image:alt': altOg,
    'twitter:image:alt': altOg,
  };

  let doc = modelo
    .replace(/<html lang="[^"]*"/, `<html lang="${lang}"`)
    .replace(`<base href="${BASE}/" />`, '')
    .replace(/<title>.*?<\/title>/, () => `<title>${h(nome)}</title>`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, () => `<link rel="canonical" href="${canon}" />`)
    .replace(/\s*<link rel="alternate" hreflang="(?:pt-BR|en|es|x-default)" href="[^"]*"\s*\/?>/g, '')
    .replace(/(<link rel="canonical" href="[^"]*"\s*\/>)/, (_m, tag) => `${tag}\n    ${linksHreflangHtml(ptPath, dominio)}`)
    .replace(/(<meta (?:property|name)="([^"]+)" content=")[^"]*"/g, (tag, antes, k) =>
      Object.hasOwn(campos, k) ? `${antes}${h(campos[k])}"` : tag,
    )
    .replace('</head>', () => `    <link rel="stylesheet" href="${h(estilo)}" />\n    ${scriptJsonLd(jsonLd)}\n  </head>`)
    .replace(/<body>[\s\S]*?<\/body>/, () => `<body>${barraIdioma(lang, ptPath)}${avisoRevisaoHtml(lang)}${htmlMain}</body>`);

  assert(!doc.includes('<base '), `Página ${pathFinal} não deve conter <base>`);
  assert(!doc.includes('id="app"'), `Página ${pathFinal} não deve conter #app`);
  assert(doc.includes(`<html lang="${lang}"`), `Atributo lang ausente em ${pathFinal}`);
  return { pathFinal, doc };
}

export async function gerarPaginasIdiomas({
  ler,
  h,
  fotos,
  lugares,
  dominio = SITE_URL,
  modelo,
  indexaveis,
  links,
  traducoes = null,
  outDir = 'dist',
}) {
  const { atrativosEn, atrativosEs, roteirosEn, roteirosEs, paradasEn = {}, paradasEs = {}, caminhosTraduzidos } =
    traducoes || carregarTraducoes();
  const hubCssConteudo = readFileSync('src/styles/hub.css', 'utf8');
  const estilo = `${BASE}/assets/hub-${createHash('sha256').update(hubCssConteudo).digest('hex').slice(0, 12)}.css`;
  const detalhes = ler('atrativos-detalhes');
  const atrativosLista = ler('atrativos');
  const roteirosLista = ler('roteiros');
  const roteiros = new Map(roteirosLista.map((r) => [r.id, r]));
  const passeios = new Map(ler('passeios').map((p) => [p.id, p]));
  const fichaEstudos = ler('ficha-estudos');
  const redeParana = ler('rede-parana');
  const eixosEscola = ler('eixos-escola');
  let leiturasCidades = {};
  try { leiturasCidades = ler('leituras-cidades') || {}; } catch { leiturasCidades = {}; }
  const linkSeguro = (u) =>
    typeof u === 'string' &&
    /^https:\/\/[^/]/.test(u) &&
    !/^https:\/\/(?:[^/]+\.)?parana\.pr\.gov\.br(?:\/|$)/i.test(u);
  const leitura = (a) => ehModoLeitura(a);

  const idsFichas = Object.keys(atrativosEn);
  const idsRotas = Object.keys(roteirosEn);
  const totalCidadesRede = redeParana.cidades.length;
  const cidadesPrincipais = redeParana.resumo.cidades;
  const cidadesRegionais = redeParana.resumo.cidadesRegionais || 0;
  const cidadesMapa = new Set(atrativosLista.map((a) => a.cidade)).size;
  const cidadesMapaRede = redeParana.resumo.cidadesNoMapa;
  const totalEixos = redeParana.resumo.eixos;
  const totalLugaresMapa = lugares.size;
  const totalRotasAtlas = roteiros.size;
  const totalFotosAbertas = fotos.size;
  const fichasComFoto = new Set([...fotos.values()].map((f) => f.espaco)).size;
  const totalObras = eixosEscola.resumoContagens.obras;
  const totalVinculos = eixosEscola.resumoContagens.vinculos;
  const totalPesquisas = eixosEscola.resumoContagens.porTipo?.pesquisa ?? 0;
  const totaisNav = { totalLugares: totalLugaresMapa, totalRotas: totalRotasAtlas };
  let totalGeradas = 0;

  for (const lang of ['en', 'es']) {
    const ui = UI[lang];
    const fmt = (n) => Number(n).toLocaleString(lang === 'en' ? 'en-US' : 'es-ES');
    const mapaAtr = lang === 'en' ? atrativosEn : atrativosEs;
    const mapaRot = lang === 'en' ? roteirosEn : roteirosEs;
    const mapaParadas = lang === 'en' ? paradasEn : paradasEs;
    const homeSecRotas = `${totalRotasAtlas} ${ui.homeSecRotasSufixo}`;
    const homeSecLugares = `${totalLugaresMapa} ${ui.homeSecLugaresSufixo}`;
    const homeLead =
      lang === 'en'
        ? `A free, ad-free public atlas of Paraná (Southern Brazil), donated by Simprax to Nossa Comunidade Sustentável (NCS): ${fmt(totalCidadesRede)} municipalities (${fmt(cidadesPrincipais)} with dedicated research and ${fmt(cidadesRegionais)} through regional research; ${fmt(cidadesMapaRede)} with mapped places), ${fmt(totalLugaresMapa)} places in ${fmt(cidadesMapa)} cities, ${fmt(totalEixos)} axes, ${fmt(totalRotasAtlas)} routes, ${fmt(totalFotosAbertas)} open-license photos (${fmt(fichasComFoto)} illustrated places), and ${fmt(totalObras)} references (${fmt(totalPesquisas)} research studies).`
        : `Atlas público gratuito y sin anuncios del estado de Paraná (sur de Brasil), cedido por Simprax a Nossa Comunidade Sustentável (NCS): ${fmt(totalCidadesRede)} municipios (${fmt(cidadesPrincipais)} con investigación propia y ${fmt(cidadesRegionais)} mediante investigación regional; ${fmt(cidadesMapaRede)} con lugares en el mapa), ${fmt(totalLugaresMapa)} lugares en ${fmt(cidadesMapa)} ciudades, ${fmt(totalEixos)} ejes, ${fmt(totalRotasAtlas)} rutas, ${fmt(totalFotosAbertas)} fotografías con licencia abierta (${fmt(fichasComFoto)} lugares con foto) y ${fmt(totalObras)} referencias (${fmt(totalPesquisas)} investigaciones).`;
    const homeMetaDesc =
      lang === 'en'
        ? `Paraná Atlas: ${fmt(cidadesPrincipais)} cities (+${fmt(cidadesRegionais)} reg.), ${fmt(totalLugaresMapa)} places in ${fmt(cidadesMapa)} cities (${fmt(totalFotosAbertas)} photos), ${fmt(totalEixos)} axes, ${fmt(totalRotasAtlas)} routes, ${fmt(totalObras)} references.`
        : `Atlas de Paraná: ${fmt(cidadesPrincipais)} ciudades (+${fmt(cidadesRegionais)} reg.), ${fmt(totalLugaresMapa)} lugares en ${fmt(cidadesMapa)} ciudades (${fmt(totalFotosAbertas)} fotos), ${fmt(totalEixos)} ejes, ${fmt(totalRotasAtlas)} rutas, ${fmt(totalObras)} referencias.`;
    const lugaresPendentes = atrativosLista.filter((a) => !mapaAtr[a.id]);

    // 1. Home /{lang}/
    {
      const ptPath = '/';
      const url = `${dominio}/${lang}/`;
      const htmlMain = `<main id="edicao" class="hub-ncs" data-i18n-page="${lang}">
        ${topoIdioma(lang, totaisNav)}
        <header class="hub-cabeca">
          <span class="hub-selo">${h(ui.homeSelo)}</span>
          <h1>${h(ui.homeTitulo)}</h1>
          <p class="hub-lead" data-totais-atlas data-total-cidades="${totalCidadesRede}" data-total-principais="${cidadesPrincipais}" data-total-regionais="${cidadesRegionais}" data-total-cidades-mapa="${cidadesMapa}" data-total-lugares="${totalLugaresMapa}" data-total-rotas="${totalRotasAtlas}" data-total-fotos="${totalFotosAbertas}" data-total-eixos="${totalEixos}" data-total-obras="${totalObras}" data-total-pesquisas="${totalPesquisas}">${h(homeLead)}</p>
          <p class="hub-aviso" role="note" data-aviso-traducao>${h(ui.avisoIa)}</p>
          <div class="hub-acoes">
            <a class="hub-btn" href="${BASE}/?mapa=1" hreflang="pt-BR">${h(ui.homeCtaMapa)}</a>
            <a class="hub-btn-sec" href="${BASE}/${lang}/sobre/">${h(ui.homeCtaSobre)}</a>
          </div>
        </header>
        <section id="routes" aria-label="${h(homeSecRotas)}">
          <h2>${h(homeSecRotas)}</h2>
          <ul class="hub-lista" data-lista-rotas>
            ${roteirosLista
              .map((r) => {
                const rid = r.id;
                const tr = mapaRot[rid];
                const pas = passeios.get(rid);
                const rotaLeitura = Boolean(r.somenteLeitura || r.paradas.some((pid) => leitura(lugares.get(pid))));
                const unid = rotaLeitura ? (lang === 'en' ? 'readings' : 'lecturas') : (lang === 'en' ? 'stops' : 'paradas');
                if (tr) {
                  return `<li><a href="${BASE}/${lang}/passeios/${h(rid)}/">${h(tr.tituloPasseio)} — ${h(tr.nome)}</a><span>${h(tr.subtitulo)} · ${r.paradas.length} ${unid}</span></li>`;
                }
                const titPt = pas?.titulo || r.nome;
                return `<li data-traducao-pendente><a href="${BASE}/${lang}/passeios/${h(rid)}/"><span lang="pt-BR">${h(titPt)} — ${h(r.nome)}</span> <em>(${h(ui.traducaoPendente)})</em></a><span><span lang="pt-BR">${h(r.subtitulo)}</span> · ${r.paradas.length} ${unid}</span></li>`;
              })
              .join('')}
          </ul>
        </section>
        <section id="places" aria-label="${h(homeSecLugares)}">
          <h2>${h(homeSecLugares)}</h2>
          <p>${h(ui.homeSecLugaresTraduzidos)} (${idsFichas.length})</p>
          <div class="hub-grid">
            ${idsFichas
              .map((fid) => {
                const a = lugares.get(fid);
                const tr = mapaAtr[fid];
                const f = a.fotoPrincipal ? fotos.get(a.fotoPrincipal) : null;
                return `<article class="hub-card">
                  ${f ? `<img loading="lazy" decoding="async" src="${BASE}/${h(f.arquivo)}" alt="${h(tr.nome)} — ${h(a.cidade)}, Paraná" width="${f.largura}" height="${f.altura}" />` : ''}
                  <small>${h(a.cidade)}${leitura(a) ? ` · ${lang === 'en' ? 'Reading only' : 'Solo lectura'}` : ''}</small>
                  <h3>${h(tr.nome)}</h3>
                  <p>${h(tr.resumo)}</p>
                  <a class="hub-card-link" href="${BASE}/${lang}/lugar/${h(fid)}/">${h(ui.verFicha)}</a>
                </article>`;
              })
              .join('')}
          </div>
          ${lugaresPendentes.length ? `<h3>${h(ui.homeSecLugaresPendentes)} (${lugaresPendentes.length})</h3>
          <ul class="hub-lista" data-lugares-pendentes>
            ${lugaresPendentes
              .map(
                (a) =>
                  `<li data-traducao-pendente><a href="${BASE}/lugar/${h(a.id)}/" hreflang="pt-BR" lang="pt-BR">${h(a.nome)} (${h(a.cidade)})</a><span>${h(ui.traducaoPendente)}${leitura(a) ? ` · ${lang === 'en' ? 'Reading only' : 'Solo lectura'}` : ''}</span></li>`,
              )
              .join('')}
          </ul>` : ''}
        </section>
        ${rodapeIdioma(lang)}
      </main>`;

      const jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
          ...entidadesBase({ lang }),
          {
            '@type': 'CollectionPage',
            '@id': `${url}#webpage`,
            url,
            name: normalizarTitulo(ui.homeTitulo),
            description: normalizarDescricao(homeMetaDesc),
            inLanguage: lang,
            isPartOf: { '@id': WEBSITE_ID },
            publisher: { '@id': NCS_ID },
          },
          breadcrumb([
            ['NCS', NCS_URL],
            ['Te Amo Paraná', `${dominio}/`],
            [lang.toUpperCase(), url],
          ]),
        ],
      };

      const { pathFinal, doc } = montarDocumento({
        modelo,
        lang,
        ptPath,
        titulo: ui.homeTitulo,
        descricao: homeMetaDesc,
        estilo,
        htmlMain,
        jsonLd,
        h,
        dominio,
        ogType: 'website',
      });
      mkdirSync(`${outDir}${pathFinal}`, { recursive: true });
      writeFileSync(`${outDir}${pathFinal}index.html`, doc);
      indexaveis.add(pathFinal);
      links.add(pathFinal);
      totalGeradas++;
    }

    // 2. Sobre /{lang}/sobre/
    {
      const ptPath = '/sobre/';
      const url = `${dominio}/${lang}/sobre/`;
      const textoSobre1Dinamico =
        lang === 'en'
          ? `The atlas covers ${fmt(totalCidadesRede)} municipalities (${fmt(cidadesPrincipais)} with dedicated research and ${fmt(cidadesRegionais)} through regional research; ${fmt(cidadesMapaRede)} with mapped places), ${fmt(totalLugaresMapa)} mapped places in ${fmt(cidadesMapa)} cities, ${fmt(totalRotasAtlas)} routes, ${fmt(totalFotosAbertas)} open-license photographs, and ${fmt(totalObras)} distinct references (${fmt(totalPesquisas)} research studies and other public sources; ${fmt(totalVinculos)} city links) for public schools — with zero ads, zero paid rankings, zero user accounts, and strict privacy protection (LGPD). ${DEFINICAO_PESQUISA_REGIONAL_EN}`
          : `El atlas reúne ${fmt(totalCidadesRede)} municipios (${fmt(cidadesPrincipais)} con investigación propia y ${fmt(cidadesRegionais)} mediante investigación regional; ${fmt(cidadesMapaRede)} con lugares en el mapa), ${fmt(totalLugaresMapa)} lugares en el mapa en ${fmt(cidadesMapa)} ciudades, ${fmt(totalRotasAtlas)} rutas, ${fmt(totalFotosAbertas)} fotografías con licencia abierta y ${fmt(totalObras)} referencias distintas (${fmt(totalPesquisas)} investigaciones y otras fuentes públicas; ${fmt(totalVinculos)} vínculos por ciudad) para escuelas públicas — sin anuncios, sin rankings pagos, sin registro y con protección de privacidad (LGPD). ${DEFINICAO_PESQUISA_REGIONAL_ES}`;
      const textoSobre3Dinamico =
        lang === 'en'
          ? `This English edition reflects the same ${fmt(totalLugaresMapa)} places and ${fmt(totalRotasAtlas)} routes as the Portuguese edition: ${idsFichas.length} place guides and ${idsRotas.length} routes have full translations, while the remaining entries show their original Portuguese titles marked "${ui.traducaoPendente}". Original Portuguese research titles, author names, and official citations are preserved as in the source.`
          : `Esta edición en español refleja los mismos ${fmt(totalLugaresMapa)} lugares y ${fmt(totalRotasAtlas)} rutas de la edición en portugués: ${idsFichas.length} fichas de lugares y ${idsRotas.length} rutas cuentan con traducción completa, mientras que las demás entradas muestran su título original en portugués con la marca "${ui.traducaoPendente}". Los títulos de investigaciones, nombres de autores y citas oficiales se conservan tal como figuran en la fuente original.`;
      const htmlMain = `<main id="edicao" class="hub-ncs" data-i18n-page="${lang}">
        ${topoIdioma(lang, totaisNav)}
        <header class="hub-cabeca">
          <span class="hub-selo">${h(ui.sobreSelo)}</span>
          <h1>${h(ui.sobreTitulo)}</h1>
          <p class="hub-lead">${h(ui.sobreLead)}</p>
          <p class="hub-aviso" role="note" data-aviso-traducao>${h(ui.avisoIa)}</p>
          <div class="hub-acoes">
            <a class="hub-btn" href="${BASE}/${lang}/">${h(ui.sobreVoltar)}</a>
            <a class="hub-btn-sec" href="${BASE}/sobre/" hreflang="pt-BR">${h(ui.navPt)}</a>
            <a class="hub-btn-sec" href="mailto:contato@ncs.org.br">contato@ncs.org.br</a>
          </div>
        </header>
        <section aria-label="${h(ui.sobreTitulo)}">
          <p>${h(textoSobre1Dinamico)}</p>
          <p>${h(ui.sobreTexto2)}</p>
          <p>${h(textoSobre3Dinamico)}</p>
        </section>
        ${rodapeIdioma(lang)}
      </main>`;

      const jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
          ...entidadesBase({ lang }),
          {
            '@type': 'AboutPage',
            '@id': `${url}#webpage`,
            url,
            name: normalizarTitulo(ui.sobreTitulo),
            description: normalizarDescricao(ui.sobreLead),
            inLanguage: lang,
            isPartOf: { '@id': WEBSITE_ID },
            publisher: { '@id': NCS_ID },
          },
          breadcrumb([
            ['NCS', NCS_URL],
            [lang.toUpperCase(), `${dominio}/${lang}/`],
            [ui.navSobre, url],
          ]),
        ],
      };

      const { pathFinal, doc } = montarDocumento({
        modelo,
        lang,
        ptPath,
        titulo: ui.sobreTitulo,
        descricao: ui.sobreLead,
        estilo,
        htmlMain,
        jsonLd,
        h,
        dominio,
      });
      mkdirSync(`${outDir}${pathFinal}`, { recursive: true });
      writeFileSync(`${outDir}${pathFinal}index.html`, doc);
      indexaveis.add(pathFinal);
      links.add(pathFinal);
      totalGeradas++;
    }

    // 3. 40 fichas /{lang}/lugar/<id>/
    for (const id of idsFichas) {
      const a = lugares.get(id);
      const d = detalhes[id] || {};
      const tr = mapaAtr[id];
      const estudo = leitura(a);
      const f = a.fotoPrincipal ? fotos.get(a.fotoPrincipal) : null;
      const ptPath = `/lugar/${id}/`;
      const url = `${dominio}/${lang}${ptPath}`;
      const urlGps = !estudo && Array.isArray(a.coords)
        ? `https://www.google.com/maps/dir/?api=1&destination=${a.coords[1]},${a.coords[0]}`
        : '';
      const acervoCidade = eixosEscola.porCidade?.[a.cidade] || [];
      const tipoPorUrl = new Map(acervoCidade.filter((x) => x.u).map((x) => [x.u, x]));
      const tipoPorCr = new Map(acervoCidade.filter((x) => x.cr).map((x) => [x.cr, x]));
      const estudos = (fichaEstudos[a.cidade] || [])
        .map((st) => {
          const ref = (st.u && tipoPorUrl.get(st.u)) || tipoPorCr.get(st.cr);
          return {
            ...st,
            nc: Boolean(ref?.nc || st.nc),
            tipo: ref?.tipo || st.tipo,
            pertinencia: ref?.pertinencia || st.pertinencia,
          };
        })
        .filter((st) => !a.comercial || !st.nc)
        .sort((x, y) => Number(ehPesquisaParaAula(y)) - Number(ehPesquisaParaAula(x)))
        .slice(0, 4);
      const acessoTrad = ui.acessoMap[a.acesso] || a.acesso;
      const tempoTrad = traduzirTempoVisita(a.tempoVisita, lang);
      const alertaTrad = ALERTAS_SITUACAO[lang]?.[id] || '';
      const acFmt = formatarAcessibilidadeTexto(d);
      const leituraAprofCid = leiturasCidades[a.cidade]?.leituraAprofundada || '';
      const mailCorr = `mailto:contato@ncs.org.br?subject=${encodeURIComponent(`${ui.assuntoCorrecao}: ${a.nome} (${id}) — Te Amo Paraná`)}`;

      const htmlMain = `<main id="edicao" class="hub-ncs" data-i18n-page="${lang}" data-i18n-lugar="${h(id)}">
        ${topoIdioma(lang, totaisNav)}
        <header class="hub-cabeca">
          <span class="hub-selo">${h(a.cidade)}, Paraná · ${estudo ? (lang === 'en' ? 'Reading & research only' : 'Solo lectura') : h(acessoTrad)}</span>
          <h1>${h(tr.nome)}</h1>
          <p class="hub-lead">${h(tr.resumo)}</p>
          <p class="hub-aviso" role="note" data-aviso-traducao>${h(ui.avisoIa)}</p>
          ${alertaTrad ? `<p class="hub-aviso" role="note" data-situacao-lugar><strong>${h(ui.lugarAlerta)}:</strong> ${h(alertaTrad)}</p>` : ''}
          <div class="hub-acoes">
            ${urlGps ? `<a class="hub-btn" data-gps-cta href="${h(urlGps)}" target="_blank" rel="noopener noreferrer">${h(ui.lugarComoChegar)}</a>` : ''}
            ${linkSeguro(a.linkOficial) ? `<a class="hub-btn-sec" href="${h(a.linkOficial)}" target="_blank" rel="noopener noreferrer">${h(ui.lugarSiteOficial)}</a>` : ''}
            <a class="hub-btn-sec" href="${BASE}/lugar/${h(id)}/" hreflang="pt-BR">${h(ui.lugarVersaoPt)}</a>
          </div>
        </header>
        ${f ? `<figure class="hub-foto-grande">
          <img fetchpriority="high" src="${BASE}/${h(f.arquivo)}" alt="${h(tr.nome)} — ${h(a.cidade)}, Paraná" width="${f.largura}" height="${f.altura}" />
          <figcaption><strong>${h(traduzirMetaFoto(f.dataTexto, lang))}</strong> · <span lang="pt-BR">${h(f.legenda)}</span> · <a href="${h(f.origem)}" target="_blank" rel="noopener noreferrer">${h(f.autor)}</a> · <a href="${h(f.licencaUrl)}" target="_blank" rel="noopener noreferrer">${h(traduzirMetaFoto(f.licenca, lang))}</a></figcaption>
        </figure>` : ''}
        ${estudo ? `<p class="hub-aviso" role="note"><strong>${h(ui.lugarModoLeitura)}</strong></p>` : ''}
        <section aria-label="${h(estudo ? ui.lugarPorQueLeitura : ui.lugarPorQue)}">
          <h2>${h(estudo ? ui.lugarPorQueLeitura : ui.lugarPorQue)}</h2>
          <p>${h(tr.porQueVisitar)}</p>
        </section>
        <section aria-label="${h(ui.lugarMemoria)}">
          <h2>${h(ui.lugarMemoria)}</h2>
          <p>${h(tr.voceSabia)}</p>
        </section>
        <section aria-label="${h(estudo ? ui.lugarAprofundar : ui.lugarAntes)}">
          <h2>${h(estudo ? ui.lugarAprofundar : ui.lugarAntes)}</h2>
          <p>${h(tr.dicaPratica)}</p>
          ${estudo ? '' : `<ul class="hub-lista">
            <li><strong>${h(ui.lugarHorarios)}</strong><span>${h(tr.horarios)}. ${h(ui.lugarConfirmar)}</span></li>
            <li><strong>${h(ui.lugarEndereco)}</strong><span>${formatarEnderecoIdioma(a.endereco, a.cidade, h)}</span></li>
            <li><strong>${h(ui.lugarAcesso)}</strong><span>${h(acessoTrad)}${tempoTrad ? ` · ${h(ui.lugarDuracao)}: ${h(tempoTrad)}` : ''}</span></li>
            <li data-acessibilidade-lugar><strong>${h(ui.lugarAcessibilidade)}</strong><span>${acFmt.temFonte ? `<span lang="pt-BR">${h(acFmt.partes.join(' '))}</span> <em>(${h(acFmt.fonte)}${acFmt.data ? `, ${h(acFmt.data)}` : ''})</em>` : h(ui.lugarConfirmarAcesso)}</span></li>
          </ul>`}
          <p><a data-sugerir-correcao href="${h(mailCorr)}">${h(ui.lugarCorrigir)} ↗</a></p>
        </section>
        ${estudos.length ? `<section aria-label="${h(ui.lugarEstudosTitulo)}">
          <h2>${h(ui.lugarEstudosTitulo)}</h2>
          <p>${h(ui.lugarEstudosNota)}</p>
          <ul class="hub-lista">
            ${estudos.map((st) => `<li><strong lang="pt-BR">${h(st.cr)}</strong><span>${st.tipo ? `${h(rotuloTipoObra(st.tipo, lang))}` : ''}${st.nc ? `${st.tipo ? ' · ' : ''}${h(ui.lugarUsoNaoComercial)}` : ''}${linkSeguro(st.u) ? `${st.tipo || st.nc ? ' · ' : ''}<a href="${h(st.u)}" target="_blank" rel="noopener noreferrer">${h(ui.lugarFonte)}</a>` : ''}</span></li>`).join('')}
          </ul>
          ${renderSecaoLeituraAprofundada(leituraAprofCid, lang, h)}
        </section>` : renderSecaoLeituraAprofundada(leituraAprofCid, lang, h) ? `<section aria-label="${h(ui.lugarEstudosTitulo)}">${renderSecaoLeituraAprofundada(leituraAprofCid, lang, h)}</section>` : ''}
        ${rodapeIdioma(lang)}
      </main>`;

      const lugarLd = {
        '@type': tipoLugarSchema(a),
        '@id': `${url}#place`,
        name: tr.nome,
        description: tr.resumo,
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
      if (!estudo && Array.isArray(a.coords)) {
        lugarLd.geo = { '@type': 'GeoCoordinates', latitude: a.coords[1], longitude: a.coords[0] };
      }
      if (f) lugarLd.image = imageObject(f, a);

      const jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
          ...entidadesBase({ lang }),
          lugarLd,
          {
            '@type': 'WebPage',
            '@id': `${url}#webpage`,
            url,
            name: normalizarTitulo(tr.nome),
            description: normalizarDescricao(tr.resumo),
            inLanguage: lang,
            isPartOf: { '@id': WEBSITE_ID },
            mainEntity: { '@id': `${url}#place` },
          },
          breadcrumb([
            ['NCS', NCS_URL],
            [lang.toUpperCase(), `${dominio}/${lang}/`],
            [tr.nome, url],
          ]),
        ],
      };

      const { pathFinal, doc } = montarDocumento({
        modelo,
        lang,
        ptPath,
        titulo: `${tr.nome} (${a.cidade})`,
        descricao: tr.resumo,
        estilo,
        htmlMain,
        jsonLd,
        h,
        dominio,
        ogImageAlt: `${tr.nome} — ${a.cidade}, Paraná · Te Amo Paraná`,
      });
      mkdirSync(`${outDir}${pathFinal}`, { recursive: true });
      writeFileSync(`${outDir}${pathFinal}index.html`, doc);
      indexaveis.add(pathFinal);
      links.add(pathFinal);
      totalGeradas++;
    }

    // 4. Todas as rotas /{lang}/passeios/<id>/ (traduzidas + pendentes de tradução)
    for (const r of roteirosLista) {
      const rid = r.id;
      const tr = mapaRot[rid] || null;
      const pas = passeios.get(rid) || {};
      const traduzida = Boolean(tr);
      const nomeRota = traduzida ? tr.nome : r.nome;
      const tituloPasseio = traduzida ? tr.tituloPasseio : pas.titulo || r.nome;
      const subtituloRota = traduzida ? tr.subtitulo : r.subtitulo;
      const conviteRota = traduzida ? tr.convite : pas.convite || r.descricao;
      const descricaoRota = traduzida ? tr.descricao : r.descricao;
      const perguntaRota = traduzida ? tr.pergunta : pas.pergunta || '';
      const ptPath = `/passeios/${rid}/`;
      const url = `${dominio}/${lang}${ptPath}`;
      const paradas = r.paradas.map((pid) => lugares.get(pid)).filter(Boolean);
      const rotaLeitura = Boolean(r.somenteLeitura || paradas.some(leitura));
      const langPtAttr = traduzida ? '' : ' lang="pt-BR"';

      const htmlMain = `<main id="edicao" class="hub-ncs" data-i18n-page="${lang}" data-i18n-rota="${h(rid)}"${traduzida ? '' : ' data-traducao-pendente'}>
        ${topoIdioma(lang, totaisNav)}
        <header class="hub-cabeca">
          <span class="hub-selo"><span${langPtAttr}>${h(nomeRota)}</span> · ${paradas.length} ${rotaLeitura ? (lang === 'en' ? 'readings' : 'lecturas') : (lang === 'en' ? 'stops' : 'paradas')}${traduzida ? '' : ` · ${h(ui.traducaoPendente)}`}</span>
          <h1${langPtAttr}>${h(tituloPasseio)}</h1>
          <p class="hub-lead"${langPtAttr}>${h(subtituloRota)}</p>
          <p class="hub-aviso" role="note" data-aviso-traducao${traduzida ? '' : ' data-traducao-pendente'}>${h(traduzida ? ui.avisoIa : ui.avisoRotaPendente)}</p>
          <div class="hub-acoes">
            <a class="hub-btn" href="${BASE}/passeios/${h(rid)}/" hreflang="pt-BR">${h(ui.rotaVersaoPt)}</a>
            <a class="hub-btn-sec" href="${BASE}/${lang}/">${h(ui.voltarHome)}</a>
          </div>
        </header>
        ${rotaLeitura ? `<p class="hub-aviso" role="note"><strong>${h(ui.rotaModoLeitura)}</strong></p>` : ''}
        <section aria-label="${h(nomeRota)}">
          <p${langPtAttr}>${h(conviteRota)}</p>
          <p${langPtAttr}>${h(descricaoRota)}</p>
          ${perguntaRota ? `<p class="hub-aviso"><strong>${h(ui.rotaPergunta)}:</strong> <span${langPtAttr}>${h(perguntaRota)}</span></p>` : ''}
        </section>
        <section aria-label="${h(rotaLeitura ? ui.rotaLeituras : ui.rotaParadas)}">
          <h2>${h(rotaLeitura ? ui.rotaLeituras : ui.rotaParadas)} (${paradas.length})</h2>
          <ol class="hub-lista">
            ${paradas
              .map((p, idx) => {
                const trStop = mapaAtr[p.id];
                const trParada = mapaParadas[p.id];
                const href = trStop ? `${BASE}/${lang}/lugar/${h(p.id)}/` : `${BASE}/lugar/${h(p.id)}/`;
                const nomeStop = trStop ? trStop.nome : trParada ? trParada.nome : p.nome;
                const resStop = trStop ? trStop.resumo : trParada ? trParada.resumo : p.resumo;
                const temTextoTraduzido = Boolean(trStop || trParada);
                const notaPendente = trStop ? '' : ` <em>(${h(temTextoTraduzido ? ui.rotaEmPt : ui.traducaoPendente)})</em>`;
                return `<li>
                  <a href="${href}"${trStop ? '' : ' hreflang="pt-BR"'}${temTextoTraduzido ? '' : ' lang="pt-BR"'}>${String(idx + 1).padStart(2, '0')} · ${h(nomeStop)} (${h(p.cidade)})</a>
                  <span${temTextoTraduzido ? '' : ' lang="pt-BR"'}>${h(resStop)}${notaPendente}</span>
                </li>`;
              })
              .join('')}
          </ol>
        </section>
        ${rodapeIdioma(lang)}
      </main>`;

      const jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
          ...entidadesBase({ lang }),
          {
            '@type': 'TouristTrip',
            '@id': `${url}#trip`,
            name: tituloPasseio,
            description: descricaoRota,
            url,
            inLanguage: lang,
            provider: { '@id': NCS_ID },
          },
          breadcrumb([
            ['NCS', NCS_URL],
            [lang.toUpperCase(), `${dominio}/${lang}/`],
            [tituloPasseio, url],
          ]),
        ],
      };

      const { pathFinal, doc } = montarDocumento({
        modelo,
        lang,
        ptPath,
        titulo: traduzida ? `${tituloPasseio} — ${nomeRota}` : `${tituloPasseio} (${ui.traducaoPendente})`,
        descricao: traduzida
          ? `${subtituloRota}. ${conviteRota}`
          : `${lang === 'en' ? 'Translation pending.' : 'Traducción pendiente.'} ${nomeRota}: ${subtituloRota}. ${conviteRota}`,
        estilo,
        htmlMain,
        jsonLd,
        h,
        dominio,
        ogImageAlt: `${tituloPasseio} — ${nomeRota} · Te Amo Paraná`,
      });
      mkdirSync(`${outDir}${pathFinal}`, { recursive: true });
      writeFileSync(`${outDir}${pathFinal}index.html`, doc);
      indexaveis.add(pathFinal);
      links.add(pathFinal);
      totalGeradas++;
    }
  }

  return { totalGeradas, caminhosTraduzidos };
}
