// Conferência periódica de qualidade dos dados (Frente 13, passo 1).
// Node 22 ESM puro, sem dependências externas. Leitura exclusiva de src/data/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ehIbge } from './onda/integrar.mjs';

export const RAIZ_SITE_PERMITIDA = new Set([
  'https://dostracos.wordpress.com',
]);

const RE_GENERO_ADIVINHADO =
  /\b(a\s+mesma\s+autora|o\s+mesmo\s+autor|da\s+mesma\s+autora|do\s+mesmo\s+autor|a\s+autora|o\s+autor|da\s+autora|do\s+autor|pela\s+autora|pelo\s+autor|à\s+autora|ao\s+autor|a\s+pesquisadora|o\s+pesquisador|da\s+pesquisadora|do\s+pesquisador|pela\s+pesquisadora|pelo\s+pesquisador|as\s+autoras|das\s+autoras|pelas\s+autoras|às\s+autoras)\b/gi;

const RE_ABERTURA_IBGE =
  /^\s*(?:(?:conforme|segundo|de\s+acordo\s+com)\s+[^,]{0,45}\bibge\b|(?:o\s+hist[oó]rico|a\s+ficha\s+hist[oó]rica|os\s+registros|o\s+levantamento\s+hist[oó]rico|os\s+dados\s+hist[oó]ricos)\s+do\s+ibge\b|(?:em\s+[^,]{2,45},\s+|no\s+plano\s+municipal,\s+|para\s+o\s+munic[ií]pio\s+especificamente,\s+)(?:o\s+hist[oó]rico\s+do\s+|o\s+)?ibge\b|a\s+forma[çc][ãa]o\s+hist[oó]rica\s+de\s+[^,]{2,45},\s+(?:registrada|documentada)\s+pelo\s+ibge\b)/i;

export function normalizarComparacao(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`´-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function normalizarUrlBasica(u) {
  const s = String(u || '').trim();
  if (!s) return '';
  return s.replace(/#.*$/, '').replace(/\/+$/, '').toLowerCase();
}

export function classificarLinkRuim(u) {
  const raw = String(u || '').trim();
  if (!raw) return 'sem link';
  const semHash = raw.replace(/#.*$/, '');
  const semBarra = semHash.replace(/\/+$/, '');
  if (/unicentro\.br\/ppgh\/dissertacoes(?:\/|$)/i.test(semHash)) {
    return 'lista de dissertações, não o trabalho';
  }
  if (/museu\.sjp\.pr\.gov\.br\/publicacoes\/?$/i.test(semHash)) {
    return 'lista de publicações, não o trabalho';
  }
  if (/pge\.uem\.br\/(?:dissertacoes|teses)\/\d{4}(?:-\d+)?\/?$/i.test(semHash)) {
    return 'lista do programa, não o trabalho';
  }
  if (/escavador\.com\/sobre\//i.test(semHash)) {
    return 'perfil de pesquisador, não o trabalho';
  }
  if (/books\.google\./i.test(semHash)) {
    return 'Google Livros';
  }
  if (
    (/\/(?:search|busca)(?!\/(?:download|record)\b)\b/i.test(semHash) || /[?&](?:q|query|lookfor)=/i.test(semHash)) &&
    !/\/search\/record\//i.test(semHash)
  ) {
    return 'página de busca';
  }
  if (/^https?:\/\/[^/]+$/i.test(semBarra) && !RAIZ_SITE_PERMITIDA.has(semBarra.toLowerCase())) {
    return 'raiz do site, não o trabalho';
  }
  return null;
}

export function detectarGeneroAdivinhado(texto) {
  const txt = String(texto || '');
  const achados = [];
  for (const m of txt.matchAll(RE_GENERO_ADIVINHADO)) {
    achados.push(m[0]);
  }
  return achados;
}

export function abreComIbge(texto) {
  return RE_ABERTURA_IBGE.test(String(texto || ''));
}

export function csvCell(v) {
  const s = String(v ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

function gravarCsv(caminho, cabecalho, linhas) {
  const corpo = [
    cabecalho.map(csvCell).join(','),
    ...linhas.map((r) => r.map(csvCell).join(',')),
  ].join('\n');
  fs.writeFileSync(caminho, corpo + '\n', 'utf8');
}

export function analisarQualidade({ dataDir = 'src/data' } = {}) {
  const ler = (nome) => JSON.parse(fs.readFileSync(path.join(dataDir, `${nome}.json`), 'utf8'));
  const eixos = ler('eixos-escola');
  const porCidade = eixos.porCidade || {};
  const rede = ler('rede-parana');
  const cidadesRede = rede.cidades || [];
  const leituras = ler('leituras-cidades');
  const mapaTurismo = new Set(ler('mapa-turismo-2026').municipios || []);
  const nreObj = ler('nre-municipios').municipios || {};

  const nivel = new Map(cidadesRede.map((c) => [c.nome, c.nivel || 'principal']));
  const nomesRede = new Set(cidadesRede.map((c) => c.nome));

  const nreBrutos = new Set();
  const nreLimpos = new Set();
  let nresComPrefixo = 0;
  for (const v of Object.values(nreObj)) {
    if (!v?.nre) continue;
    nreBrutos.add(v.nre);
    if (/^NRE\s+/i.test(v.nre)) nresComPrefixo++;
    nreLimpos.add(v.nre.replace(/^NRE\s+/i, '').trim());
  }
  const sedesNre = new Set(nreLimpos);

  // 1. Cidades principais com apenas 1 trabalho pronto próprio não-IBGE
  const lista01 = [];
  for (const c of cidadesRede) {
    const ws = porCidade[c.nome] || [];
    const pm = ws.filter((w) => w.s === 'pronto' && !ehIbge(w) && (w.escopo === 'municipio' || !w.escopo));
    const pr = ws.filter((w) => w.s === 'pronto' && !ehIbge(w) && w.escopo === 'regiao');
    if (nivel.get(c.nome) === 'principal' && pm.length <= 1) {
      lista01.push([
        c.nome,
        c.eixo,
        c.territorio,
        pm.length,
        pr.length,
        c.noMapa ? 'sim' : 'não',
        mapaTurismo.has(c.nome) ? 'sim' : 'não',
        sedesNre.has(c.nome) ? 'sim' : 'não',
        pm[0] ? String(pm[0].cr || '').slice(0, 160) : '',
      ]);
    }
  }
  lista01.sort((a, b) => a[3] - b[3] || Number(a[6] !== 'sim') - Number(b[6] !== 'sim') || a[0].localeCompare(b[0], 'pt-BR'));

  // 2a, 2b, 2c — escopo e reaproveitamento
  const lista02a = [];
  const lista02aIbge = [];
  const lista02b = [];
  const cidadesPorUrl = new Map();
  for (const [cid, ws] of Object.entries(porCidade)) {
    const vistas = new Set();
    for (const w of ws) {
      const uNorm = normalizarUrlBasica(w.u);
      if (uNorm && !ehIbge(w)) vistas.add(uNorm);
    }
    for (const uNorm of vistas) {
      cidadesPorUrl.set(uNorm, (cidadesPorUrl.get(uNorm) || 0) + 1);
    }
  }

  for (const [cid, ws] of Object.entries(porCidade)) {
    ws.forEach((w, i) => {
      if (w.s !== 'pronto') return;
      if (!w.escopo) {
        const linha = [cid, i, ehIbge(w) ? 'sim' : 'nao', String(w.cr || '').slice(0, 200), w.u || ''];
        if (ehIbge(w)) lista02aIbge.push(linha);
        else if (nomesRede.has(cid)) lista02a.push(linha);
      }
      if (!ehIbge(w) && w.escopo === 'municipio' && nomesRede.has(cid)) {
        const texto = normalizarComparacao(`${w.cr || ''} ${w.pt || ''}`);
        if (!texto.includes(normalizarComparacao(cid))) {
          lista02b.push([cid, i, String(w.cr || '').slice(0, 200), String(w.tx || '').slice(0, 160), w.u || '']);
        }
      }
    });
  }

  const lista02c = [];
  for (const [cid, ws] of Object.entries(porCidade)) {
    ws.forEach((w, i) => {
      const uNorm = normalizarUrlBasica(w.u);
      if (uNorm && !ehIbge(w) && (cidadesPorUrl.get(uNorm) || 0) >= 3) {
        lista02c.push([cid, i, w.s, w.escopo || '', cidadesPorUrl.get(uNorm), String(w.cr || '').slice(0, 180), w.u || '']);
      }
    });
  }
  lista02c.sort((a, b) => a[6].localeCompare(b[6]) || a[0].localeCompare(b[0], 'pt-BR'));

  // 3. Links que não levam ao trabalho ou sem link
  const lista03 = [];
  for (const [cid, ws] of Object.entries(porCidade)) {
    ws.forEach((w, i) => {
      const motivo = classificarLinkRuim(w.u);
      if (motivo) {
        lista03.push([cid, i, w.s, motivo, String(w.cr || '').slice(0, 180), w.u || '']);
      }
    });
  }

  // 4. Gênero adivinhado (leituras-cidades.json + eixos-escola.json)
  const lista04 = [];
  for (const [cid, v] of Object.entries(leituras)) {
    const achados = detectarGeneroAdivinhado(v?.texto || '');
    for (const termo of achados) {
      lista04.push([cid, 'leituras-cidades', termo, String(v.texto || '').slice(0, 240)]);
    }
  }
  let generoEixosCount = 0;
  for (const [cid, ws] of Object.entries(porCidade)) {
    ws.forEach((w) => {
      const achados = detectarGeneroAdivinhado(`${w.tx || ''} ${w.cu || ''}`);
      if (achados.length) generoEixosCount += achados.length;
    });
  }

  // 5. Leituras que abrem com o IBGE
  const lista05 = [];
  for (const [cid, v] of Object.entries(leituras)) {
    if (abreComIbge(v?.texto || '')) {
      lista05.push([cid, String(v.texto || '').slice(0, 140)]);
    }
  }

  // 6. Resumos repetidos (cidades diferentes OU mesma cidade)
  const porTx = new Map();
  for (const [cid, ws] of Object.entries(porCidade)) {
    ws.forEach((w, i) => {
      const tx = String(w.tx || '').trim();
      if (!tx) return;
      if (!porTx.has(tx)) porTx.set(tx, []);
      porTx.get(tx).push([cid, i]);
    });
  }
  const lista06 = [];
  let resumosRepetidosMesmaCidade = 0;
  for (const [tx, ocorrencias] of porTx.entries()) {
    if (ocorrencias.length <= 1) continue;
    const cidsUnicos = new Set(ocorrencias.map((x) => x[0]));
    if (cidsUnicos.size === 1) resumosRepetidosMesmaCidade++;
    for (const [cid, i] of ocorrencias) {
      lista06.push([cid, i, cidsUnicos.size, ocorrencias.length, tx.slice(0, 200)]);
    }
  }

  // 7. Cidades sem mapa
  const lista07 = cidadesRede
    .filter((c) => !c.noMapa)
    .map((c) => [
      c.nome,
      nivel.get(c.nome),
      c.eixo,
      c.territorio,
      c.trabalhos,
      mapaTurismo.has(c.nome) ? 'sim' : 'não',
      sedesNre.has(c.nome) ? 'sim' : 'não',
    ])
    .sort((a, b) => Number(a[5] !== 'sim') - Number(b[5] !== 'sim') || Number(a[6] !== 'sim') - Number(b[6] !== 'sim') || b[4] - a[4]);

  // 8. Cidades regionais
  const lista08 = cidadesRede
    .filter((c) => nivel.get(c.nome) === 'regional')
    .map((c) => {
      const ws = porCidade[c.nome] || [];
      const pm = ws.filter((w) => w.s === 'pronto' && !ehIbge(w) && w.escopo === 'municipio');
      return [c.nome, c.eixo, c.territorio, pm.length, mapaTurismo.has(c.nome) ? 'sim' : 'não'];
    });

  // 9. Campos legados (fase, papel, papeis, f, faseLabel)
  const todosTrabalhos = Object.values(porCidade).flat();
  const acervo = ler('acervo-academico');
  const regioes = ler('regioes');
  const camposLegados = {
    trabalhosComF: todosTrabalhos.filter((w) => Object.hasOwn(w, 'f')).length,
    eixosComFase: (eixos.eixos || []).filter((e) => Object.hasOwn(e, 'fase')).length,
    cidadesComPapel: cidadesRede.filter((c) => Object.hasOwn(c, 'papel')).length,
    cidadesComFase: cidadesRede.filter((c) => Object.hasOwn(c, 'fase')).length,
    redeComPapeis: Object.hasOwn(rede, 'papeis') ? 1 : 0,
    destaquesComFase: (acervo.destaques || []).filter((d) => Object.hasOwn(d, 'fase')).length,
    regioesComFaseLabel: regioes.filter((r) => Object.hasOwn(r, 'faseLabel')).length,
  };

  return {
    listas: {
      '01-cidades-principais-finas.csv': {
        cabecalho: ['municipio', 'eixo', 'territorio', 'prontos_municipais_sem_ibge', 'prontos_regionais_sem_ibge', 'no_mapa', 'mapa_turismo_2026', 'sede_nre', 'unico_trabalho_municipal'],
        linhas: lista01,
      },
      '02a-prontos-sem-escopo.csv': {
        cabecalho: ['municipio', 'indice', 'ibge', 'credito', 'url'],
        linhas: [...lista02a, ...lista02aIbge],
      },
      '02b-escopo-municipal-suspeito.csv': {
        cabecalho: ['municipio', 'indice', 'credito', 'resumo', 'url'],
        linhas: lista02b,
      },
      '02c-mesmo-trabalho-em-varias-cidades.csv': {
        cabecalho: ['municipio', 'indice', 'status', 'escopo', 'cidades_com_o_mesmo_link', 'credito', 'url'],
        linhas: lista02c,
      },
      '03-links-a-trocar.csv': {
        cabecalho: ['municipio', 'indice', 'status', 'problema', 'credito', 'url'],
        linhas: lista03,
      },
      '04-leituras-genero.csv': {
        cabecalho: ['municipio', 'origem', 'termo', 'trecho'],
        linhas: lista04,
      },
      '05-leituras-abertura-ibge.csv': {
        cabecalho: ['municipio', 'inicio'],
        linhas: lista05,
      },
      '06-resumos-repetidos.csv': {
        cabecalho: ['municipio', 'indice', 'cidades_distintas', 'ocorrencias_totais', 'resumo'],
        linhas: lista06,
      },
      '07-cidades-sem-mapa.csv': {
        cabecalho: ['municipio', 'nivel', 'eixo', 'territorio', 'trabalhos', 'mapa_turismo_2026', 'sede_nre'],
        linhas: lista07,
      },
      '08-cidades-regionais.csv': {
        cabecalho: ['municipio', 'eixo', 'territorio', 'prontos_municipais_sem_ibge', 'mapa_turismo_2026'],
        linhas: lista08,
      },
    },
    resumo: {
      cidadesRede: cidadesRede.length,
      cidadesPrincipais: cidadesRede.filter((c) => nivel.get(c.nome) === 'principal').length,
      cidadesRegionais: lista08.length,
      vinculos: todosTrabalhos.length,
      cidadesFinas: lista01.length,
      prontosSemEscopoNaoIbge: lista02a.length,
      prontosSemEscopoIbge: lista02aIbge.length,
      escopoMunicipalSuspeito: lista02b.length,
      mesmoLink3MaisCidades: lista02c.length,
      linksATrocar: lista03.length,
      linksATrocarPronto: lista03.filter((r) => r[2] === 'pronto').length,
      leiturasGenero: lista04.length,
      generoEixos: generoEixosCount,
      aberturasIbge: lista05.length,
      resumosRepetidosLinhas: lista06.length,
      resumosRepetidosMesmaCidade,
      cidadesSemMapa: lista07.length,
      nresDistintosBrutos: nreBrutos.size,
      nresDistintosLimpos: nreLimpos.size,
      nresComPrefixo,
      camposLegados,
    },
  };
}

export function executarConferenciaQualidade({
  dataDir = 'src/data',
  dataIso = new Date().toISOString().slice(0, 10),
  outCsvDir = path.join('trabalho', 'qualidade', dataIso),
  outMedicaoPath = path.join('docs', 'planejamento', 'medicoes', `qualidade-${dataIso}.md`),
  gravarMedicao = true,
} = {}) {
  const { listas, resumo } = analisarQualidade({ dataDir });
  fs.mkdirSync(outCsvDir, { recursive: true });
  for (const [arq, { cabecalho, linhas }] of Object.entries(listas)) {
    gravarCsv(path.join(outCsvDir, arq), cabecalho, linhas);
  }
  if (gravarMedicao && outMedicaoPath) {
    fs.mkdirSync(path.dirname(outMedicaoPath), { recursive: true });
    const leg = resumo.camposLegados;
    const md = [
      `# Medição de Qualidade dos Dados · ${dataIso}`,
      '',
      `Gerado por \`node scripts/conferir-qualidade.mjs\` sobre \`${dataDir}/\`. Listas detalhadas em \`${outCsvDir.replaceAll('\\', '/')}/\`.`,
      '',
      '| Indicador | Valor |',
      '|---|---:|',
      `| Cidades na rede (principais + regionais) | **${resumo.cidadesRede}** (${resumo.cidadesPrincipais} + ${resumo.cidadesRegionais}) |`,
      `| Vínculos obra×cidade em \`eixos-escola.json\` | **${resumo.vinculos}** |`,
      `| Cidades principais com ≤ 1 trabalho \`pronto\` próprio não-IBGE (Lista 01) | **${resumo.cidadesFinas}** |`,
      `| Trabalhos \`pronto\` sem \`escopo\` — não-IBGE / IBGE (Lista 02a) | **${resumo.prontosSemEscopoNaoIbge}** / ${resumo.prontosSemEscopoIbge} |`,
      `| \`pronto\` com \`escopo: municipio\` sem citar município em \`cr\`/\`pt\` (Lista 02b) | **${resumo.escopoMunicipalSuspeito}** |`,
      `| Vínculos em URL usada em ≥ 3 cidades (Lista 02c) | **${resumo.mesmoLink3MaisCidades}** |`,
      `| Links a trocar ou ausentes — total / \`pronto\` (Lista 03) | **${resumo.linksATrocar}** (${resumo.linksATrocarPronto} \`pronto\`) |`,
      `| Ocorrências de gênero adivinhado em \`leituras-cidades.json\` / \`eixos-escola.json\` (Lista 04) | **${resumo.leiturasGenero}** / **${resumo.generoEixos}** |`,
      `| Leituras que abrem pelo IBGE (Lista 05) | **${resumo.aberturasIbge}** de ${resumo.cidadesRede} |`,
      `| Linhas com resumo \`tx\` repetido — total / mesma cidade (Lista 06) | **${resumo.resumosRepetidosLinhas}** (${resumo.resumosRepetidosMesmaCidade} na mesma cidade) |`,
      `| Cidades da rede sem lugar no mapa (Lista 07) | **${resumo.cidadesSemMapa}** |`,
      `| NREs distintos brutos / limpos / com prefixo \`NRE \` | **${resumo.nresDistintosBrutos}** / **${resumo.nresDistintosLimpos}** / **${resumo.nresComPrefixo}** |`,
      `| Campos legados (\`f\` / \`eixos.fase\` / \`papel\` / \`cidade.fase\` / \`papeis\` / \`destaques.fase\` / \`faseLabel\`) | ${leg.trabalhosComF} / ${leg.eixosComFase} / ${leg.cidadesComPapel} / ${leg.cidadesComFase} / ${leg.redeComPapeis} / ${leg.destaquesComFase} / ${leg.regioesComFaseLabel} |`,
      '',
    ].join('\n');
    fs.writeFileSync(outMedicaoPath, md, 'utf8');
  }
  return { listas, resumo, outCsvDir, outMedicaoPath };
}

function main() {
  const args = process.argv.slice(2);
  const idxData = args.indexOf('--data');
  const dataIso = idxData >= 0 && args[idxData + 1] ? args[idxData + 1] : new Date().toISOString().slice(0, 10);
  const semMedicao = args.includes('--sem-medicao');
  const { resumo, outCsvDir, outMedicaoPath } = executarConferenciaQualidade({
    dataIso,
    gravarMedicao: !semMedicao,
  });
  console.log(
    `Qualidade conferida (${dataIso}): ${resumo.cidadesRede} cidades, ${resumo.vinculos} vínculos, ` +
      `finas=${resumo.cidadesFinas}, semEscopo=${resumo.prontosSemEscopoNaoIbge}+${resumo.prontosSemEscopoIbge}, ` +
      `linksRuins=${resumo.linksATrocar}, genero=${resumo.leiturasGenero}+${resumo.generoEixos}, ` +
      `nresPrefixo=${resumo.nresComPrefixo}. CSVs em ${outCsvDir}` +
      (semMedicao ? '' : `, resumo em ${outMedicaoPath}`),
  );
}

const ehEntrypoint = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (ehEntrypoint) main();
