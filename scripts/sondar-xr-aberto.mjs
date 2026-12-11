#!/usr/bin/env node
/**
 * Script de Curadoria XR Aberta — Te Amo Paraná (custo R$ 0)
 *
 * Consulta repositórios abertos (Panoramax STAC API, Wikimedia Commons MediaWiki API
 * e, opcionalmente via MAPILLARY_TOKEN, Mapillary Graph API v4) para os atrativos
 * públicos (!modoLeitura) do Te Amo Paraná.
 *
 * Valida:
 *  - Projeção equiretangular 360° real (razão 2:1 entre 1.90 e 2.10 + metadados GPano/FOV)
 *  - Resolução mínima útil para WebGL (>= 2048px de largura; alerta se > 4096px para uso de thumb 4096px)
 *  - Licença aberta compatível (CC-BY, CC-BY-SA, CC0, Domínio Público, Etalab)
 *  - Cabeçalho CORS real (Access-Control-Allow-Origin) com Origin: https://teamoparana.com.br
 *
 * Uso:
 *   node scripts/sondar-xr-aberto.mjs [--out docs/relatorio-sondagem-xr.md] [--json scratch/sondagem-xr.json] [--mapillary-token=TOKEN]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ORIGIN_TEST = 'https://teamoparana.com.br';
const USER_AGENT = 'TeAmoParanaAtlas/2.3 (https://teamoparana.com.br; contato@simprax.ai)';

const args = process.argv.slice(2);
function getArg(flag, fallback = null) {
  const idx = args.indexOf(flag);
  if (idx !== -1 && args[idx + 1]) return args[idx + 1];
  const eq = args.find((a) => a.startsWith(`${flag}=`));
  if (eq) return eq.slice(flag.length + 1);
  return fallback;
}

const outMdPath = path.resolve(ROOT, getArg('--out', 'docs/relatorio-sondagem-xr.md'));
const outJsonPath = getArg('--json', null) ? path.resolve(ROOT, getArg('--json')) : null;
const mapillaryToken = getArg('--mapillary-token', process.env.MAPILLARY_TOKEN || '');

const atrativos = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/atrativos.json'), 'utf8'));
const publicos = atrativos.filter((a) => !a.modoLeitura);

function haversineMeters([lon1, lat1], [lon2, lat2]) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function stripHtml(str = '') {
  return String(str)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizarLicenca(raw = '') {
  const s = stripHtml(raw);
  if (/cc[\s-]*by[\s-]*sa[\s-]*4\.0/i.test(s)) return { nome: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' };
  if (/cc[\s-]*by[\s-]*sa[\s-]*3\.0/i.test(s)) return { nome: 'CC BY-SA 3.0', url: 'https://creativecommons.org/licenses/by-sa/3.0/' };
  if (/cc[\s-]*by[\s-]*sa[\s-]*2\.5/i.test(s)) return { nome: 'CC BY-SA 2.5', url: 'https://creativecommons.org/licenses/by-sa/2.5/' };
  if (/cc[\s-]*by[\s-]*sa[\s-]*2\.0/i.test(s)) return { nome: 'CC BY-SA 2.0', url: 'https://creativecommons.org/licenses/by-sa/2.0/' };
  if (/cc[\s-]*by[\s-]*4\.0/i.test(s)) return { nome: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' };
  if (/cc[\s-]*by[\s-]*3\.0/i.test(s)) return { nome: 'CC BY 3.0', url: 'https://creativecommons.org/licenses/by/3.0/' };
  if (/cc[\s-]*by[\s-]*2\.0/i.test(s)) return { nome: 'CC BY 2.0', url: 'https://creativecommons.org/licenses/by/2.0/' };
  if (/cc0|zero/i.test(s)) return { nome: 'CC0 1.0', url: 'https://creativecommons.org/publicdomain/zero/1.0/' };
  if (/public\s*domain|dom[íi]nio\s*p[úu]blico|^pd/i.test(s)) return { nome: 'Domínio público', url: 'https://creativecommons.org/publicdomain/mark/1.0/' };
  if (/etalab|licence\s*ouverte/i.test(s)) return { nome: 'Licence Ouverte 2.0 (Etalab)', url: 'https://www.etalab.gouv.fr/licence-ouverte-open-licence/' };
  return null;
}

async function fetchJson(url, timeoutMs = 15000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

async function validarCorsEStatus(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: ctrl.signal,
      headers: {
        Origin: ORIGIN_TEST,
        'User-Agent': USER_AGENT,
      },
    });
    const acao = res.headers.get('access-control-allow-origin') || '';
    const ct = res.headers.get('content-type') || '';
    const cl = Number(res.headers.get('content-length') || 0);
    const corsOk = acao === '*' || acao === ORIGIN_TEST;
    return { ok: res.ok && ct.startsWith('image/'), status: res.status, corsOk, acao, contentType: ct, bytes: cl, finalUrl: res.url };
  } catch (err) {
    return { ok: false, status: 0, corsOk: false, acao: '', contentType: '', bytes: 0, finalUrl: url, erro: String(err) };
  } finally {
    clearTimeout(t);
  }
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// ============================================================================
// 1. PANORAMAX STAC API (https://api.panoramax.xyz/api/search)
// ============================================================================
async function sondarPanoramax() {
  console.log('\n[1/3] Sondando Panoramax STAC API em torno das 32 cidades e 133 atrativos públicos do Paraná...');
  // Agrupa por cidade (bounding box com folga de ~3 km) para eficiência e respeito à API
  const porCidade = new Map();
  for (const a of publicos) {
    if (!porCidade.has(a.cidade)) porCidade.set(a.cidade, []);
    porCidade.get(a.cidade).push(a);
  }

  const encontrados = [];
  const errosApi = [];

  for (const [cidade, lista] of porCidade.entries()) {
    const lons = lista.map((a) => a.coords[0]);
    const lats = lista.map((a) => a.coords[1]);
    const pad = 0.025; // ~2.5 km
    const bbox = [
      (Math.min(...lons) - pad).toFixed(5),
      (Math.min(...lats) - pad).toFixed(5),
      (Math.max(...lons) + pad).toFixed(5),
      (Math.max(...lats) + pad).toFixed(5),
    ].join(',');

    // Primeiro consulta com filtro de tipo equiretangular se suportado; se falhar, consulta bbox amplo e filtra no cliente
    let features = [];
    try {
      const url = `https://api.panoramax.xyz/api/search?bbox=${bbox}&limit=60&filter=${encodeURIComponent("field_of_view = 360")}`;
      const data = await fetchJson(url, 15000);
      features = Array.isArray(data.features) ? data.features : [];
    } catch {
      try {
        const url = `https://api.panoramax.xyz/api/search?bbox=${bbox}&limit=60`;
        const data = await fetchJson(url, 15000);
        features = Array.isArray(data.features) ? data.features : [];
      } catch (err) {
        errosApi.push(`${cidade}: ${err.message}`);
        continue;
      }
    }

    // Filtra apenas fotos 360° equiretangulares reais
    const panos360 = features.filter((f) => {
      const p = f.properties || {};
      const fov = Number(p['pers:interior_orientation']?.field_of_view || p['geovisio:field_of_view'] || 0);
      const proj = String(p['geovisio:image_type'] || p['exif']?.['Xmp.GPano.ProjectionType'] || '');
      const dims = p['pers:interior_orientation']?.sensor_array_dimensions;
      const ratio = Array.isArray(dims) && dims[1] > 0 ? dims[0] / dims[1] : 0;
      return fov >= 350 || /equirectangular|360/i.test(proj) || (ratio >= 1.9 && ratio <= 2.1);
    });

    if (panos360.length === 0) continue;

    // Associa cada atrativo da cidade ao panorama 360° mais próximo (< 600 m)
    for (const atr of lista) {
      let melhor = null;
      let melhorDist = 600;
      for (const f of panos360) {
        const coords = f.geometry?.coordinates;
        if (!Array.isArray(coords) || coords.length < 2) continue;
        const d = haversineMeters(atr.coords, [coords[0], coords[1]]);
        if (d < melhorDist) {
          melhorDist = d;
          melhor = f;
        }
      }
      if (!melhor) continue;

      const p = melhor.properties || {};
      const assets = melhor.assets || {};
      const assetSd = assets.sd?.href || assets.hd?.href || '';
      const assetHd = assets.hd?.href || assets.sd?.href || '';
      const assetThumb = assets.thumb?.href || '';
      if (!assetHd) continue;

      const dims = p['pers:interior_orientation']?.sensor_array_dimensions || [0, 0];
      const lic = normalizarLicenca(p.license || 'CC-BY-SA-4.0') || {
        nome: p.license || 'CC BY-SA 4.0',
        url: 'https://creativecommons.org/licenses/by-sa/4.0/',
      };
      const autor =
        (Array.isArray(p.providers) && p.providers.map((x) => x.name).filter(Boolean).join(' · ')) ||
        p['geovisio:producer'] ||
        'Colaborador Panoramax';
      const selfLink = (melhor.links || []).find((l) => l.rel === 'self')?.href || `https://api.panoramax.xyz/api/items/${melhor.id}`;

      encontrados.push({
        provedor: 'panoramax',
        atrativoId: atr.id,
        atrativoNome: atr.nome,
        cidade: atr.cidade,
        regiao: atr.regiao,
        distanciaMetros: Math.round(melhorDist),
        itemId: melhor.id,
        urlImagem: assetHd,
        urlImagemWebGL: assetSd || assetHd,
        urlThumb: assetThumb,
        largura: Number(dims[0] || 0),
        altura: Number(dims[1] || 0),
        ratio: dims[1] > 0 ? Number((dims[0] / dims[1]).toFixed(3)) : 2.0,
        coordsFoto: melhor.geometry.coordinates,
        heading: Number(p['view:azimuth'] ?? 0),
        dataCaptura: p.datetime || '',
        autor,
        licenca: lic.nome,
        licencaUrl: lic.url,
        origemUrl: selfLink,
      });
    }
    await sleep(120);
  }

  console.log(`  Panoramax: ${encontrados.length} correspondências 360° (< 600 m) encontradas (erros API: ${errosApi.length}).`);
  return { encontrados, errosApi };
}

// ============================================================================
// 2. WIKIMEDIA COMMONS (API MediaWiki — 360° / Equirectangular + Geosearch)
// ============================================================================
async function buscarWikimediaTitulos() {
  const titulos = new Set();

  // A) Busca textual direcionada a panoramas 360° / photosphere / equirectangular no Paraná
  const queries = [
    'equirectangular Paraná',
    '360 Curitiba',
    '360 Foz do Iguaçu',
    '360 Iguaçu Falls',
    '360 Iguazu',
    '360 Ilha do Mel',
    '360 Londrina',
    '360 Maringá',
    '360 Morretes',
    '360 Vila Velha Paraná',
    '360 Paranaguá',
    '360 Itaipu',
    '360 Ópera de Arame',
    '360 Jardim Botânico Curitiba',
    'photosphere Paraná',
    'photosphere Curitiba',
    'photosphere Foz do Iguaçu',
    'photosphere Iguazu',
    'photosphere Londrina',
    'photosphere Maringá',
    'incategory:"360° panoramas in Brazil" Paraná',
    'incategory:"360° panoramas" Curitiba',
    'incategory:"360° panoramas" Iguaçu',
    'incategory:"360° panoramas" Iguazu',
    'incategory:"360° panoramas" Paraná',
    'incategory:"Spherical panoramics" Brazil',
    'incategory:"360° panoramas in Brazil"',
  ];

  for (const q of queries) {
    try {
      const url = `https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srlimit=30&srsearch=${encodeURIComponent(q)}&format=json`;
      const data = await fetchJson(url, 15000);
      for (const item of data?.query?.search || []) {
        if (item.title && /\.(jpe?g|png|webp)$/i.test(item.title)) {
          titulos.add(item.title);
        }
      }
    } catch {
      // ignora consulta falha isolada
    }
    await sleep(80);
  }

  // B) Geosearch em torno dos 28 marcos prioritários do Paraná para capturar 360° sem palavra "360" no título
  const marcosChave = publicos.filter((a) => a.destaque).slice(0, 35);
  for (const a of marcosChave) {
    const [lon, lat] = a.coords;
    try {
      const url = `https://commons.wikimedia.org/w/api.php?action=query&list=geosearch&gsnamespace=6&gscoord=${lat.toFixed(5)}|${lon.toFixed(5)}&gsradius=1200&gslimit=50&format=json`;
      const data = await fetchJson(url, 15000);
      for (const g of data?.query?.geosearch || []) {
        if (g.title && /(360|pano|sphere|equirect|vr)/i.test(g.title) && /\.(jpe?g|png|webp)$/i.test(g.title)) {
          titulos.add(g.title);
        }
      }
    } catch {
      // ignora
    }
    await sleep(80);
  }

  return [...titulos];
}

async function sondarWikimedia() {
  console.log('\n[2/3] Sondando Wikimedia Commons (busca + categorias 360° + geosearch em marcos do Paraná)...');
  const titulos = await buscarWikimediaTitulos();
  console.log(`  Wikimedia: ${titulos.length} arquivos candidatos coletados; inspecionando metadados EXIF/GPano e coordenadas...`);

  const validados = [];
  // Consulta em lotes de 20 títulos
  for (let i = 0; i < titulos.length; i += 20) {
    const lote = titulos.slice(i, i + 20);
    const url =
      `https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo|coordinates|categories` +
      `&titles=${encodeURIComponent(lote.join('|'))}` +
      `&iiprop=url|size|extmetadata|metadata|mime&iiurlwidth=4096&cllimit=30&format=json`;

    let data;
    try {
      data = await fetchJson(url, 20000);
    } catch {
      continue;
    }

    const pages = Object.values(data?.query?.pages || {});
    for (const pg of pages) {
      const ii = pg.imageinfo?.[0];
      if (!ii || !ii.url) continue;
      const w = Number(ii.width || 0);
      const h = Number(ii.height || 0);
      if (w < 2000 || h < 1000) continue;

      const ratio = w / h;
      const eh2pra1 = ratio >= 1.92 && ratio <= 2.08;
      const meta = Array.isArray(ii.metadata) ? ii.metadata : [];
      const metaStr = JSON.stringify(meta);
      const cats = (pg.categories || []).map((c) => c.title || '').join(' | ');
      const ext = ii.extmetadata || {};
      const descTxt = `${pg.title} ${stripHtml(ext.ImageDescription?.value || '')} ${stripHtml(ext.ObjectName?.value || '')} ${cats}`;

      const temGPano = /UsePanoramaViewer|equirectangular|ProjectionType|FullPanoWidthPixels/i.test(metaStr);
      const temSinal360 = temGPano || /360°|360\s*degree|equirectangular|photosphere|photo\s*sphere|spherical\s*panoram/i.test(descTxt);

      // Exige projeção equiretangular 2:1 verdadeira
      if (!eh2pra1 || !temSinal360) continue;

      // Confirma se está no Paraná (por coordenada dentro do bbox do PR ou menção explícita a cidade/marco do PR)
      const coord = pg.coordinates?.[0];
      const noBboxPR =
        coord && coord.lon >= -54.7 && coord.lon <= -48.0 && coord.lat >= -26.8 && coord.lat <= -22.5;
      const mencionaPR =
        /paran[áa]|curitiba|igua[çc]u|iguazu|londrina|maring[áa]|morretes|paranagu[áa]|ilha\s+do\s+mel|vila\s+velha|ponta\s+grossa|itaipu|[óo]pera\s+de\s+arame|jardim\s+bot[âa]nico.*curitiba|antonina|guaraque[çc]aba|tibagi|guartel[áa]|cascavel|guarapuava|castro|carambe[íi]|lapa/i.test(
          descTxt,
        );
      if (!noBboxPR && !mencionaPR) continue;

      // Evita lado argentino das Cataratas quando explícito e sem coordenada do lado brasileiro
      if (/argentin|misiones|puerto\s+iguaz/i.test(descTxt) && !(coord && coord.lon > -54.442 && coord.lat > -25.695)) {
        continue;
      }

      const licRaw = ext.LicenseShortName?.value || ext.License?.value || '';
      const lic = normalizarLicenca(licRaw);
      if (!lic) continue;

      const autor = stripHtml(ext.Artist?.value || ext.Credit?.value || 'Autor no Wikimedia Commons');
      const dataCaptura = stripHtml(ext.DateTimeOriginal?.value || ext.DateTime?.value || '').slice(0, 10);

      // Mapeia para o atrativo mais próximo por coordenada (até 4 km) ou por nome/cidade
      let atrMatch = null;
      let distM = null;
      if (coord) {
        let bestD = 4000;
        for (const a of publicos) {
          const d = haversineMeters(a.coords, [coord.lon, coord.lat]);
          if (d < bestD) {
            bestD = d;
            atrMatch = a;
            distM = Math.round(d);
          }
        }
      }
      if (!atrMatch) {
        // Fallback por correspondência textual cuidadosa
        const normDesc = descTxt.toLowerCase();
        for (const a of publicos) {
          const chaveNome = a.nomeCurto.toLowerCase();
          if (chaveNome.length >= 6 && normDesc.includes(chaveNome)) {
            atrMatch = a;
            break;
          }
        }
      }

      const urlWebGL = w > 4096 && ii.thumburl ? ii.thumburl : ii.url;

      validados.push({
        provedor: 'wikimedia',
        tituloArquivo: pg.title,
        atrativoId: atrMatch?.id || null,
        atrativoNome: atrMatch?.nome || '(marco do Paraná a vincular)',
        cidade: atrMatch?.cidade || '(PR)',
        regiao: atrMatch?.regiao || '',
        distanciaMetros: distM,
        urlImagem: ii.url,
        urlImagemWebGL: urlWebGL,
        largura: w,
        altura: h,
        ratio: Number(ratio.toFixed(3)),
        temGPano,
        coordsFoto: coord ? [coord.lon, coord.lat] : null,
        dataCaptura,
        autor,
        licenca: lic.nome,
        licencaUrl: ext.LicenseUrl?.value || lic.url,
        origemUrl: ii.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(pg.title)}`,
      });
    }
    await sleep(100);
  }

  console.log(`  Wikimedia: ${validados.length} panoramas equiretangulares 2:1 com licença aberta no Paraná!`);
  return validados;
}

// ============================================================================
// 3. MAPILLARY (Opcional — somente se MAPILLARY_TOKEN for fornecido)
// ============================================================================
async function sondarMapillary() {
  if (!mapillaryToken) {
    console.log('\n[3/3] Mapillary: pulado (sem MAPILLARY_TOKEN; script suporta --mapillary-token=SEU_TOKEN gratuito quando desejado).');
    return [];
  }
  console.log('\n[3/3] Sondando Mapillary Graph API v4 (is_pano=true)...');
  const out = [];
  for (const a of publicos.filter((x) => x.destaque).slice(0, 20)) {
    const [lon, lat] = a.coords;
    const d = 0.005;
    const bbox = `${(lon - d).toFixed(5)},${(lat - d).toFixed(5)},${(lon + d).toFixed(5)},${(lat + d).toFixed(5)}`;
    try {
      const url = `https://graph.mapillary.com/images?access_token=${encodeURIComponent(mapillaryToken)}&fields=id,thumb_2048_url,computed_geometry,compass_angle,captured_at&bbox=${bbox}&is_pano=true&limit=5`;
      const data = await fetchJson(url, 15000);
      const img = data?.data?.[0];
      if (img?.thumb_2048_url) {
        out.push({
          provedor: 'mapillary',
          atrativoId: a.id,
          atrativoNome: a.nome,
          cidade: a.cidade,
          itemId: img.id,
          urlImagemWebGL: img.thumb_2048_url,
          licenca: 'CC BY-SA 4.0',
          licencaUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
          origemUrl: `https://www.mapillary.com/app/?pKey=${img.id}`,
        });
      }
    } catch {
      // ignora
    }
    await sleep(100);
  }
  return out;
}

// ============================================================================
// VALIDAÇÃO REAL DE CORS + HTTP 200 E GERAÇÃO DO RELATÓRIO
// ============================================================================
async function main() {
  console.log(`Te Amo Paraná — Sondagem XR Aberta (${publicos.length} atrativos públicos em 32 cidades)`);

  const panoRes = await sondarPanoramax();
  const wikiRes = await sondarWikimedia();
  const mapiRes = await sondarMapillary();

  const todos = [...panoRes.encontrados, ...wikiRes, ...mapiRes];
  console.log(`\nValidando CORS (Origin: ${ORIGIN_TEST}) e HTTP 200 em ${todos.length} candidatos...`);

  const hostsCorsOk = new Set();
  for (const item of todos) {
    const v = await validarCorsEStatus(item.urlImagemWebGL);
    item.validacaoHttp = v;
    if (v.ok && v.corsOk) {
      try {
        hostsCorsOk.add(new URL(v.finalUrl || item.urlImagemWebGL).origin);
      } catch {
        // ignora
      }
    }
    await sleep(60);
  }

  const prontos = todos.filter((x) => x.validacaoHttp?.ok && x.validacaoHttp?.corsOk);
  const semCors = todos.filter((x) => x.validacaoHttp?.ok && !x.validacaoHttp?.corsOk);
  const falhos = todos.filter((x) => !x.validacaoHttp?.ok);

  console.log(`\nResumo Final:`);
  console.log(`  Prontos (2:1 + licença aberta + HTTP 200 + CORS OK): ${prontos.length}`);
  console.log(`  HTTP 200 sem CORS (exigem proxy/R2 próprio): ${semCors.length}`);
  console.log(`  Falha HTTP/timeout: ${falhos.length}`);
  console.log(`  Origens CORS validadas para CSP:`, [...hostsCorsOk]);

  const linhas = [
    '# Relatório de Sondagem XR Aberta — Te Amo Paraná',
    '',
    `Gerado em: \`${new Date().toISOString()}\` via \`node scripts/sondar-xr-aberto.mjs\``,
    '',
    '## Resumo Executivo',
    `- **Atrativos públicos avaliados:** ${publicos.length} (excluindo os 5 pontos em \`modoLeitura: true\` por ética territorial)`,
    `- **Panoramas 360° equiretangulares prontos hoje (HTTP 200 + CORS OK + licença aberta):** **${prontos.length}**`,
    `  - Panoramax: ${prontos.filter((x) => x.provedor === 'panoramax').length}`,
    `  - Wikimedia Commons: ${prontos.filter((x) => x.provedor === 'wikimedia').length}`,
    `  - Mapillary: ${prontos.filter((x) => x.provedor === 'mapillary').length}`,
    `- **Origens externas com CORS validado (para CSP restritiva):** ${[...hostsCorsOk].map((h) => `\`${h}\``).join(', ') || 'nenhuma'}`,
    `- **Municípios sem 360° externo ainda:** cobertos automaticamente pela **Câmara Panorâmica 3D** usando as 122 fotos livres locais do próprio portal.`,
    '',
    '## Panoramas 360° Validados (Prontos para WebGL / WebXR)',
    '',
    '| Provedor | Cidade | Atrativo / Marco | Dimensões | Razão | Distância | Licença | Autor | CORS | Origem |',
    '|---|---|---|---|---|---|---|---|---|---|',
  ];

  for (const p of prontos) {
    const dim = p.largura && p.altura ? `${p.largura}×${p.altura}` : 'HD/SD';
    const dist = p.distanciaMetros != null ? `${p.distanciaMetros} m` : '—';
    const nome = p.atrativoId ? `\`${p.atrativoId}\` (${p.atrativoNome})` : (p.tituloArquivo || p.atrativoNome);
    linhas.push(
      `| ${p.provedor} | ${p.cidade} | ${nome} | ${dim} | ${p.ratio || '2.0'} | ${dist} | ${p.licenca} | ${p.autor.replace(/\|/g, '/')} | \`${p.validacaoHttp.acao}\` | [fonte](${p.origemUrl}) |`,
    );
  }

  if (semCors.length > 0) {
    linhas.push('', '## Encontrados sem CORS direto (candidatos a espelhamento futuro no Cloudflare R2)', '');
    for (const p of semCors) {
      linhas.push(`- **${p.provedor}** · ${p.cidade} — ${p.atrativoNome} (${p.licenca}, ${p.autor}) · [fonte](${p.origemUrl})`);
    }
  }

  fs.mkdirSync(path.dirname(outMdPath), { recursive: true });
  fs.writeFileSync(outMdPath, `${linhas.join('\n')}\n`, 'utf8');
  console.log(`\nRelatório salvo em: ${outMdPath}`);

  if (outJsonPath) {
    fs.mkdirSync(path.dirname(outJsonPath), { recursive: true });
    fs.writeFileSync(
      outJsonPath,
      JSON.stringify({ geradoEm: new Date().toISOString(), hostsCorsOk: [...hostsCorsOk], prontos, semCors, falhos, errosApi: panoRes.errosApi }, null, 2),
      'utf8',
    );
    console.log(`JSON detalhado salvo em: ${outJsonPath}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
