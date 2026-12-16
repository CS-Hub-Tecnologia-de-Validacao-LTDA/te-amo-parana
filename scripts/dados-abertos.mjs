// Gerador de pacotes de dados abertos no build (Frente 07, passo 3 · Decisão D5: CC BY 4.0).
// Node puro, sem dependências externas. Respeita integralmente Regra 7 (ZERO coordenadas em modoLeitura),
// Regra 13 (ZERO parana.pr.gov.br), exclusão de fotografias e preservação de nc: true em referências.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cidadeSlug } from './bussola.mjs';
import { SITE_URL } from './seo-jsonld.mjs';
import { ehModoLeitura } from '../src/lib/modoLeitura.ts';
import { DEFINICAO_PESQUISA_REGIONAL, resumoCidadesRedeTexto } from '../src/lib/segundoNivel.ts';

export const LICENCA_DADOS_NOME = 'CC BY 4.0';
export const LICENCA_DADOS_URL = 'https://creativecommons.org/licenses/by/4.0/';

const ehLeitura = (a) => ehModoLeitura(a);
const linkSeguro = (u) => typeof u === 'string' && /^https:\/\/[^/]/.test(u) && !/parana\.pr\.gov\.br/i.test(u);

function csvCell(v) {
  const s = String(v ?? '').replace(/\r?\n/g, ' ').trim();
  return /[",]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

function escreverCsv(caminho, cabecalho, linhas) {
  const conteudo = [cabecalho.map(csvCell).join(','), ...linhas.map((l) => l.map(csvCell).join(','))].join('\n') + '\n';
  writeFileSync(caminho, conteudo, 'utf8');
  return Buffer.byteLength(conteudo, 'utf8');
}

export function gerarDadosAbertos({ ler, outDir = 'dist', versao = new Date().toISOString().slice(0, 10) }) {
  const atrativos = ler('atrativos');
  const detalhes = ler('atrativos-detalhes');
  const regioes = ler('regioes');
  const redeParana = ler('rede-parana');
  const municipios = ler('municipios');
  const eixosEscola = ler('eixos-escola');
  const edicao = ler('edicao');

  const nreMunicipios = ler('nre-municipios').municipios || {};
  const mapaTurismoSet = new Set(ler('mapa-turismo-2026').municipios || []);

  const regPorId = new Map(regioes.map((r) => [r.id, r]));
  const terrPorCidade = new Map(redeParana.cidades.map((c) => [c.nome, c.territorio]));
  const ibgePorCidade = new Map(municipios.map((m) => [m.nome, m.id]));

  const dadosDir = `${outDir}/dados`;
  mkdirSync(dadosDir, { recursive: true });

  // 1. lugares.csv (100% dos atrativos; ZERO latitude/longitude em modoLeitura — Regra 7)
  const cabLugares = [
    'id',
    'nome',
    'cidade',
    'eixo_numero',
    'eixo_nome',
    'territorio_setu',
    'categoria',
    'subtipo',
    'acesso',
    'modo_leitura',
    'latitude',
    'longitude',
    'url_ficha',
    'fonte_original',
    'conferido_em',
    'licenca_dados',
    'versao_dados',
  ];
  const linhasLugares = [];
  const featuresGeo = [];

  for (const a of atrativos) {
    const d = detalhes[a.id] || {};
    const reg = regPorId.get(a.regiao);
    const terr = terrPorCidade.get(a.cidade) || '';
    const leitura = ehLeitura(a);
    const lat = !leitura && Array.isArray(a.coords) ? Number(a.coords[1]).toFixed(6) : '';
    const lng = !leitura && Array.isArray(a.coords) ? Number(a.coords[0]).toFixed(6) : '';
    const urlFicha = `${SITE_URL}/lugar/${a.id}/`;
    const fonteOrig = linkSeguro(a.linkOficial)
      ? a.linkOficial
      : (d.fontes || []).map((f) => f.url).find(linkSeguro) || '';
    const conferido = d.conferidoEm || '';

    linhasLugares.push([
      a.id,
      a.nome,
      a.cidade,
      reg?.eixoNumero || '',
      reg?.nomeCurto || a.regiao,
      terr,
      a.categoria,
      a.subtipo || '',
      a.acesso,
      leitura ? 'sim' : 'nao',
      lat,
      lng,
      urlFicha,
      fonteOrig,
      conferido,
      LICENCA_DADOS_NOME,
      versao,
    ]);

    if (!leitura && Array.isArray(a.coords)) {
      featuresGeo.push({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [Number(a.coords[0]), Number(a.coords[1])],
        },
        properties: {
          id: a.id,
          nome: a.nome,
          cidade: a.cidade,
          eixo_numero: reg?.eixoNumero || null,
          eixo_nome: reg?.nomeCurto || a.regiao,
          territorio_setu: terr,
          categoria: a.categoria,
          subtipo: a.subtipo || '',
          acesso: a.acesso,
          url_ficha: urlFicha,
          fonte_original: fonteOrig,
          conferido_em: conferido,
          licenca_dados: LICENCA_DADOS_NOME,
          versao_dados: versao,
        },
      });
    }
  }

  const bytesLugaresCsv = escreverCsv(`${dadosDir}/lugares.csv`, cabLugares, linhasLugares);

  // 2. lugares.geojson (somente lugares visitáveis — ZERO registros modoLeitura)
  const geojsonObj = {
    type: 'FeatureCollection',
    name: 'te-amo-parana-lugares',
    generated: versao,
    license: LICENCA_DADOS_NOME,
    licenseUrl: LICENCA_DADOS_URL,
    attribution: 'Te Amo Paraná — produto Simprax cedido à Nossa Comunidade Sustentável (NCS)',
    features: featuresGeo,
  };
  const geoStr = JSON.stringify(geojsonObj, null, 2) + '\n';
  writeFileSync(`${dadosDir}/lugares.geojson`, geoStr, 'utf8');
  const bytesLugaresGeo = Buffer.byteLength(geoStr, 'utf8');

  // 3. cidades.csv (100% das cidades da rede, separando nível principal e segundo nível regional)
  const cabCidades = [
    'municipio',
    'codigo_ibge',
    'nivel',
    'eixo_numero',
    'territorio_setu',
    'nre',
    'mapa_turismo_2026',
    'no_mapa',
    'trabalhos',
    'url_cidade',
    'fonte_territorio',
    'licenca_dados',
    'versao_dados',
  ];
  const fonteTerrUrl = linkSeguro(redeParana.fonteTerritorios?.url)
    ? redeParana.fonteTerritorios.url
    : 'https://www.turismo.pr.gov.br/';
  const linhasCidades = redeParana.cidades.map((c) => {
    const nreRaw = nreMunicipios[c.nome]?.nre || '';
    const nre = String(nreRaw).replace(/^NRE\s+/i, '').trim();
    return [
      c.nome,
      ibgePorCidade.get(c.nome) || '',
      c.nivel === 'regional' ? 'regional' : 'principal',
      c.eixo,
      c.territorio,
      nre,
      mapaTurismoSet.has(c.nome) ? 'sim' : 'nao',
      c.noMapa ? 'sim' : 'nao',
      c.trabalhos || 0,
      `${SITE_URL}/cidade/${cidadeSlug(c.nome)}/`,
      fonteTerrUrl,
      LICENCA_DADOS_NOME,
      versao,
    ];
  });
  const bytesCidadesCsv = escreverCsv(`${dadosDir}/cidades.csv`, cabCidades, linhasCidades);

  // 4. referencias.csv (porCidade + porRecorte, distinguindo nivel_territorial e preservando tipo e nc: true)
  const cabRefs = [
    'cidade',
    'nivel_territorial',
    'eixo',
    'estado',
    'prioridade',
    'linha_tematica',
    'sublinha',
    'escopo',
    'tipo',
    'pertinencia',
    'grau_conferencia',
    'recorte',
    'credito',
    'url_fonte',
    'uso_nao_comercial',
    'licenca_nota',
    'url_cidade',
    'versao_dados',
  ];
  const regiaoPorNum = new Map(regioes.map((r) => [r.eixoNumero, r.id]));
  const linhasRefs = [];
  const adicionarLinhaRef = (nome, nivelTerritorial, it, urlDestino) => {
    const nc = Boolean(it.nc);
    linhasRefs.push([
      nome,
      nivelTerritorial,
      it.e || '',
      it.s || '',
      it.p || '',
      it.linha || '',
      it.sublinha || '',
      it.escopo || '',
      it.tipo || '',
      it.pertinencia || '',
      it.conf || 'agente',
      it.recorte || '',
      it.cr || '',
      linkSeguro(it.u) ? it.u : '',
      nc ? 'sim' : 'nao',
      nc
        ? 'Licença não comercial (NC) da obra original preservada — uso exclusivamente educativo'
        : 'Metadado bibliográfico aberto (CC BY 4.0); consultar licença da obra na fonte original',
      urlDestino,
      versao,
    ]);
  };
  for (const [cidade, itens] of Object.entries(eixosEscola.porCidade || {})) {
    const urlCid = `${SITE_URL}/cidade/${cidadeSlug(cidade)}/`;
    for (const it of itens) adicionarLinhaRef(cidade, 'cidade', it, urlCid);
  }
  for (const [recorte, dadosRec] of Object.entries(eixosEscola.porRecorte || {})) {
    const regId = regiaoPorNum.get(dadosRec?.eixo || 6);
    const urlRec = regId ? `${SITE_URL}/eixo/${regId}/` : `${SITE_URL}/escola/`;
    for (const it of dadosRec?.itens || []) adicionarLinhaRef(recorte, 'recorte', it, urlRec);
  }
  const bytesRefsCsv = escreverCsv(`${dadosDir}/referencias.csv`, cabRefs, linhasRefs);

  const arquivos = [
    {
      nome: 'lugares.csv',
      caminho: '/dados/lugares.csv',
      formato: 'text/csv',
      bytes: bytesLugaresCsv,
      linhas: linhasLugares.length,
      descricao: `Todos os ${linhasLugares.length} lugares do atlas com link da ficha, fonte original, eixo, território e data de conferência (sem coordenadas nos registros de modo leitura).`,
      licenca: LICENCA_DADOS_NOME,
    },
    {
      nome: 'lugares.geojson',
      caminho: '/dados/lugares.geojson',
      formato: 'application/geo+json',
      bytes: bytesLugaresGeo,
      linhas: featuresGeo.length,
      descricao: `Camada geográfica GeoJSON com os ${featuresGeo.length} lugares visitáveis prontos para QGIS, uMap e aplicativos de mapa (exclui totalmente registros de modo leitura).`,
      licenca: LICENCA_DADOS_NOME,
    },
    {
      nome: 'cidades.csv',
      caminho: '/dados/cidades.csv',
      formato: 'text/csv',
      bytes: bytesCidadesCsv,
      linhas: linhasCidades.length,
      descricao: `Rede estadual com ${linhasCidades.length} municípios (${resumoCidadesRedeTexto(redeParana.resumo)}), código IBGE, eixo, território SETU, NRE e Mapa do Turismo 2026. ${DEFINICAO_PESQUISA_REGIONAL}`,
      licenca: LICENCA_DADOS_NOME,
    },
    {
      nome: 'referencias.csv',
      caminho: '/dados/referencias.csv',
      formato: 'text/csv',
      bytes: bytesRefsCsv,
      linhas: linhasRefs.length,
      descricao: `Catálogo completo de ${eixosEscola.resumoContagens.vinculos} vínculos por cidade${eixosEscola.resumoContagens.vinculosRecorte ? ` + ${eixosEscola.resumoContagens.vinculosRecorte} vínculos em recortes regionais` : ''} (${eixosEscola.resumoContagens.obras} obras distintas, sendo ${eixosEscola.resumoContagens.porTipo?.pesquisa ?? 0} pesquisas e outras fontes públicas) com nível territorial, tipo de fonte, pertinência, grau de conferência, autoria, linha temática, escopo, URL da fonte e marcação explícita de obras de uso não comercial.`,
      licenca: 'CC BY 4.0 (metadados; obras de uso não comercial preservam essa restrição)',
    },
  ];

  // Histórico das até 3 últimas versões (Frente 07, passo 6)
  const historico = [
    {
      versao,
      nota: `Pacote aberto: ${linhasLugares.length} lugares (${featuresGeo.length} no GeoJSON), ${linhasCidades.length} cidades na rede (${resumoCidadesRedeTexto(redeParana.resumo)}) e ${eixosEscola.resumoContagens.obras} obras (${eixosEscola.resumoContagens.porTipo?.pesquisa ?? 0} pesquisas e outras fontes públicas; ${linhasRefs.length} vínculos em referencias.csv).`,
    },
  ].slice(0, 3);

  writeFileSync(
    `${dadosDir}/versoes.json`,
    JSON.stringify({ versao, edicao: edicao.edicao, edicaoInicio: edicao.inicio, doi: edicao.doi, licenca: LICENCA_DADOS_NOME, licencaUrl: LICENCA_DADOS_URL, arquivos, historico }, null, 2) + '\n',
    'utf8',
  );

  return {
    versao,
    edicao: edicao.edicao,
    edicaoInicio: edicao.inicio,
    doi: edicao.doi,
    licenca: LICENCA_DADOS_NOME,
    licencaUrl: LICENCA_DADOS_URL,
    arquivos,
    historico,
    totalLugares: linhasLugares.length,
    totalLugaresGeojson: featuresGeo.length,
    totalCidades: linhasCidades.length,
    totalObras: eixosEscola.resumoContagens.obras,
    totalReferencias: linhasRefs.length,
  };
}
