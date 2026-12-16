// Conferência periódica de qualidade dos dados (Frente 13, passo 1).
// Node 22 ESM puro, sem dependências externas. Leitura exclusiva de src/data/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  RAIZ_SITE_PERMITIDA,
  classificarLinkRuim,
  contarAcervo,
  detectarGeneroAdivinhado,
  ehIbge,
  itensDePorRecorte,
} from './onda/integrar.mjs';
import { ehPesquisaParaAula } from '../src/lib/tipoObra.ts';
import { medirPalavrasPorFraseTexto, montarCandidatasPiloto } from './gerar-candidatas-piloto.mjs';

export { RAIZ_SITE_PERMITIDA, classificarLinkRuim, detectarGeneroAdivinhado };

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

const RE_AREA_TECNICA_CNPQ =
  /(?:\b(?:sorologia|cisticercose|leishmaniose|dengue|covid|sa[uú]de\s+p[uú]blica|hospital|cl[ií]nic[oa]|nutri[çc][aã]o|cultivar(?:es)?|soja|milho|trigo|bovino|su[ií]no|pimenta|geleia|lima\s+[aá]cida|citros|pomar|solos?|declividade|eros[aã]o|aduba[çc][aã]o|herbicida|praga|engenharia|concreto|esgoto|res[ií]duos?|efluente|qualidade\s+da\s+[aá]gua|sensoriamento\s+remoto|geoprocessamento|ictiofauna|avifauna|mastofauna|alimentos|latic[ií]nio|eucalipto|pinus|pastagem|cana-de-a[çc][uú]car|defesa\s+civil|or[çc]amento\s+p[uú]blico|gest[aã]o\s+fiscal|assist[êe]ncia\s+social)\b|\b(?:epidemiol|zoonos|parasit|helmin|bact[eé]r|v[ií]rus|farm[aá]c|medicament|odontol|enfermag|fisioterap|veterin[aá]r|zootecn|agronom|leiteir|fertili|paviment|f[ií]sico-?qu[ií]mic|fitossociol|flor[ií]stic|entomol|silvicult))/i;
const RE_SUAS_SIGLA = /\bSUAS\b/;

export function pareceAreaTecnicaCnpq(w) {
  const texto = `${w?.cr || ''} ${w?.pt || ''} ${w?.tx || ''}`;
  return RE_AREA_TECNICA_CNPQ.test(texto) || RE_SUAS_SIGLA.test(texto);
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

const LOTE_F2_POR_NRE = {
  Maringá: 'L1',
  'Assis Chateaubriand': 'L2',
  Cascavel: 'L2',
  'Foz do Iguaçu': 'L2',
  Toledo: 'L2',
  Apucarana: 'L3',
  Ivaiporã: 'L3',
  Pitanga: 'L3',
  Cianorte: 'L4',
  Umuarama: 'L4',
  'Cornélio Procópio': 'L5',
  Ibaiti: 'L5',
  Jacarezinho: 'L5',
  'Wenceslau Braz': 'L5',
  'Francisco Beltrão': 'L6',
  Guarapuava: 'L6',
  'Laranjeiras do Sul': 'L6',
  'Pato Branco': 'L6',
  'Campo Mourão': 'L7',
  Goioerê: 'L7',
  Loanda: 'L7',
  Paranavaí: 'L7',
  Irati: 'L8',
  'Ponta Grossa': 'L8',
  'Telêmaco Borba': 'L8',
  'União da Vitória': 'L8',
  Londrina: 'L9',
  'Área Metropolitana Norte': 'L9',
  'Área Metropolitana Sul': 'L9',
};

export function analisarQualidade({ dataDir = 'src/data' } = {}) {
  const ler = (nome) => JSON.parse(fs.readFileSync(path.join(dataDir, `${nome}.json`), 'utf8'));
  const eixos = ler('eixos-escola');
  const porCidade = eixos.porCidade || {};
  const porRecorte = eixos.porRecorte || {};
  const itensRecorte = itensDePorRecorte(porRecorte);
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

  // Mapa prévio de URL -> quantidade de cidades da rede (usado em 01b e 02c)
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

  // 1. Cidades principais com apenas 1 trabalho pronto próprio não-IBGE (Lista 01) + contagem por tipo=pesquisa (13c P1) + Plano 14 T2.1 (pertinencia=lugar)
  const lista01 = [];
  const listaUmaPesquisa = [];
  const lista09 = [];
  const principaisPorPesquisasLugar = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, '5+': 0 };
  const cidadesFinasSet = new Set();
  let cidadesPrincipaisMenosDe2TrabalhosPronto = 0;
  let cidadesPrincipaisUmaPesquisa = 0;
  let principaisUmaPesquisaLugar = 0;
  let cidadesFinasSemReservaRegional = 0;
  let cidadesAulaNaoPesquisa = 0;

  for (const c of cidadesRede) {
    const ws = porCidade[c.nome] || [];
    const pub = ws.filter((w) => w.s === 'pronto' || w.s === 'restricao');
    if (pub.length && !ehPesquisaParaAula(pub[0])) cidadesAulaNaoPesquisa++;

    const prontos = ws.filter((w) => w.s === 'pronto');
    const pm = prontos.filter((w) => !ehIbge(w) && (w.escopo === 'municipio' || !w.escopo));
    const pr = prontos.filter((w) => !ehIbge(w) && w.escopo === 'regiao');
    const temIbgePronto = prontos.some((w) => ehIbge(w));
    const pesqProp = prontos.filter((w) => w.tipo === 'pesquisa' && w.pertinencia !== 'coleta' && w.escopo !== 'regiao');
    const pesqReg = prontos.filter((w) => w.tipo === 'pesquisa' && w.pertinencia !== 'coleta' && w.escopo === 'regiao');
    const pesqLugarProp = prontos.filter(
      (w) => w.tipo === 'pesquisa' && w.escopo === 'municipio' && w.pertinencia === 'lugar',
    );
    const pesqTotal = pesqProp.length + pesqReg.length;
    const temReservaReg = pr.length >= 2 || (pr.length >= 1 && temIbgePronto);

    if (nivel.get(c.nome) === 'principal') {
      const bucket = pesqLugarProp.length >= 5 ? '5+' : String(pesqLugarProp.length);
      principaisPorPesquisasLugar[bucket]++;
      if (pesqLugarProp.length <= 1) {
        principaisUmaPesquisaLugar++;
        const nreLimpo = String(nreObj[c.nome]?.nre || '').replace(/^NRE\s+/i, '').trim();
        const lote = LOTE_F2_POR_NRE[nreLimpo] || 'L9';
        const unica = pesqLugarProp[0];
        lista09.push([
          lote,
          nreLimpo,
          c.nome,
          c.eixo,
          c.territorio,
          unica?.linha || '',
          unica ? String(unica.cr || '').slice(0, 140) : '',
          unica?.u || '',
        ]);
      }
      if (prontos.length < 2) cidadesPrincipaisMenosDe2TrabalhosPronto++;
      if (pesqTotal === 1) cidadesPrincipaisUmaPesquisa++;
      if (pm.length <= 1) {
        cidadesFinasSet.add(c.nome);
        if (!temReservaReg) cidadesFinasSemReservaRegional++;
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
      if (pesqProp.length <= 1) {
        const uNorm = pesqProp[0] ? normalizarUrlBasica(pesqProp[0].u) : '';
        const compartilhada = uNorm && (cidadesPorUrl.get(uNorm) || 0) >= 2 ? 'sim' : 'não';
        listaUmaPesquisa.push([
          c.nome,
          c.eixo,
          c.territorio,
          pesqProp.length,
          pesqTotal,
          !temReservaReg ? 'sim' : 'não',
          mapaTurismo.has(c.nome) ? 'sim' : 'não',
          compartilhada,
          pesqProp[0] ? String(pesqProp[0].cr || '').slice(0, 160) : '',
        ]);
      }
    }
  }
  lista09.sort(
    (a, b) =>
      a[0].localeCompare(b[0], 'pt-BR') ||
      a[1].localeCompare(b[1], 'pt-BR') ||
      a[2].localeCompare(b[2], 'pt-BR'),
  );
  lista01.sort((a, b) => a[3] - b[3] || Number(a[6] !== 'sim') - Number(b[6] !== 'sim') || a[0].localeCompare(b[0], 'pt-BR'));
  listaUmaPesquisa.sort(
    (a, b) =>
      a[4] - b[4] ||
      Number(a[5] !== 'sim') - Number(b[5] !== 'sim') ||
      Number(a[6] !== 'sim') - Number(b[6] !== 'sim') ||
      a[0].localeCompare(b[0], 'pt-BR'),
  );

  // 2a, 2b, 2c — escopo e reaproveitamento
  const lista02a = [];
  const lista02aIbge = [];
  const lista02b = [];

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
      const motivo = classificarLinkRuim(w.u, w.us);
      if (motivo) {
        lista03.push([cid, i, w.s, motivo, String(w.cr || '').slice(0, 180), w.u || '']);
      }
    });
  }
  for (const [rec, dadosRec] of Object.entries(porRecorte)) {
    (dadosRec?.itens || []).forEach((w, i) => {
      const motivo = classificarLinkRuim(w.u, w.us);
      if (motivo) {
        lista03.push([rec, i, w.s, motivo, String(w.cr || '').slice(0, 180), w.u || '']);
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

  // 9. Campos legados, obras/tipos, linhas distintas e triagem de pertinência (13c P1/P3/P6/P8)
  const todosTrabalhos = Object.values(porCidade).flat();
  const todosComRecorte = [...todosTrabalhos, ...itensRecorte];
  const contagensAcervo = contarAcervo(porCidade, porRecorte);
  const linhasDistintasSet = new Set(todosComRecorte.map((w) => w.linha || w.l || '').filter(Boolean));
  const listaPertinencia = [];
  let pertinenciaPendentes = 0;
  for (const [cid, ws] of Object.entries(porCidade)) {
    if (!nomesRede.has(cid)) continue;
    const ehFina = cidadesFinasSet.has(cid);
    ws.forEach((w, i) => {
      if (w.s !== 'pronto' || w.tipo !== 'pesquisa') return;
      if (!w.pertinencia) pertinenciaPendentes++;
      if (!w.pertinencia || pareceAreaTecnicaCnpq(w)) {
        const unicaFina = ehFina && w.escopo !== 'regiao' ? 'sim' : 'não';
        listaPertinencia.push([
          cid,
          i,
          nivel.get(cid),
          unicaFina,
          w.escopo || '',
          w.linha || w.l || '',
          w.pertinencia || '',
          String(w.cr || '').slice(0, 180),
          w.u || '',
        ]);
      }
    });
  }
  listaPertinencia.sort(
    (a, b) => Number(a[3] !== 'sim') - Number(b[3] !== 'sim') || a[0].localeCompare(b[0], 'pt-BR') || a[1] - b[1],
  );
  const pertinenciaCandidatosFinas = new Set(listaPertinencia.filter((r) => r[3] === 'sim').map((r) => r[0])).size;

  const acervo = ler('acervo-academico');
  const regioes = ler('regioes');
  const distribuicaoLinhas = {};
  const confPorGrau = { agente: 0, claude: 0, humano: 0 };
  for (const w of todosComRecorte) {
    const id = w.linha || '(sem linha)';
    if (!distribuicaoLinhas[id]) distribuicaoLinhas[id] = { total: 0, semSublinha: 0 };
    distribuicaoLinhas[id].total++;
    if (!w.sublinha) distribuicaoLinhas[id].semSublinha++;
    const grau = w.conf === 'humano' ? 'humano' : w.conf === 'claude' ? 'claude' : 'agente';
    confPorGrau[grau]++;
  }

  // Plano 17 (P17.5) + Plano 18 (P18.3): legibilidade das leituras (candidatas ao piloto separadas do restante)
  let candidatasPilotoSet = new Set();
  try {
    const candidatas = montarCandidatasPiloto({ dataDir });
    candidatasPilotoSet = new Set((candidatas || []).map((c) => c.municipio));
  } catch {
    candidatasPilotoSet = new Set();
  }
  const resumirGrupoLegibilidade = (medias) => {
    const ord = [...medias].sort((a, b) => a - b);
    return {
      total: ord.length,
      medianaPalavrasFrase: ord.length ? ord[Math.floor(ord.length / 2)] : 0,
      mediaPalavrasFrase: ord.length ? Number((ord.reduce((s, n) => s + n, 0) / ord.length).toFixed(1)) : 0,
      ate20PalavrasFrase: ord.filter((m) => m <= 20).length,
    };
  };
  const mediasPalavrasFrase = [];
  const mediasCandidatas = [];
  const mediasRestante = [];
  let perguntasAcima25Palavras = 0;
  let leiturasComAprofundada = 0;
  for (const [cid, v] of Object.entries(leituras)) {
    const txt = typeof v === 'string' ? v : (v?.texto || '');
    const m = medirPalavrasPorFraseTexto(txt);
    if (m.frases > 0) {
      mediasPalavrasFrase.push(m.media);
      if (candidatasPilotoSet.has(cid)) mediasCandidatas.push(m.media);
      else mediasRestante.push(m.media);
    }
    if (typeof v === 'object' && v) {
      if (v.leituraAprofundada) leiturasComAprofundada++;
      const nPerg = String(v.pergunta || '').trim().split(/\s+/).filter(Boolean).length;
      if (nPerg > 25) perguntasAcima25Palavras++;
    }
  }
  const resumoGeralLeg = resumirGrupoLegibilidade(mediasPalavrasFrase);
  const legibilidadeLeituras = {
    ...resumoGeralLeg,
    perguntasAcima25Palavras,
    comLeituraAprofundada: leiturasComAprofundada,
    candidatas: resumirGrupoLegibilidade(mediasCandidatas),
    restante: resumirGrupoLegibilidade(mediasRestante),
  };
  const camposLegados = {
    trabalhosComF: todosComRecorte.filter((w) => Object.hasOwn(w, 'f')).length,
    trabalhosComL: todosComRecorte.filter((w) => Object.hasOwn(w, 'l')).length,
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
      'cidades-uma-pesquisa.csv': {
        cabecalho: ['municipio', 'eixo', 'territorio', 'pesquisas_proprias_pronto', 'pesquisas_qualquer_escopo_pronto', 'sem_reserva_regional', 'mapa_turismo_2026', 'compartilha_url_base', 'unica_pesquisa'],
        linhas: listaUmaPesquisa,
      },
      'pertinencia-candidatos.csv': {
        cabecalho: ['municipio', 'indice', 'nivel', 'unica_pesquisa_cidade_fina', 'escopo', 'linha', 'pertinencia_atual', 'credito', 'url'],
        linhas: listaPertinencia,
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
      '09-principais-uma-pesquisa-lugar.csv': {
        cabecalho: ['lote', 'nre', 'municipio', 'eixo', 'territorio', 'linha_da_unica', 'unica_pesquisa', 'url_da_unica'],
        linhas: lista09,
      },
    },
    resumo: {
      cidadesRede: cidadesRede.length,
      cidadesPrincipais: cidadesRede.filter((c) => nivel.get(c.nome) === 'principal').length,
      cidadesRegionais: lista08.length,
      obras: contagensAcervo.obras,
      porTipo: contagensAcervo.porTipo,
      vinculos: contagensAcervo.vinculos,
      vinculosRecorte: contagensAcervo.vinculosRecorte,
      cidadesPrincipaisMenosDe2TrabalhosPronto,
      cidadesPrincipaisUmaPesquisa,
      cidadesPrincipaisUmaPesquisaPropria: listaUmaPesquisa.length,
      principaisPorPesquisasLugar,
      principaisUmaPesquisaLugar,
      cidadesFinas: lista01.length,
      cidadesFinasSemReservaRegional,
      cidadesAulaNaoPesquisa,
      linhasDistintas: linhasDistintasSet.size,
      distribuicaoLinhas,
      patrimonioFeTotal: distribuicaoLinhas['patrimonio-fe']?.total || 0,
      patrimonioFeSemSublinha: distribuicaoLinhas['patrimonio-fe']?.semSublinha || 0,
      pertinenciaCandidatos: listaPertinencia.length,
      pertinenciaCandidatosFinas,
      pertinenciaPendentes,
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
      confPorGrau,
      legibilidadeLeituras,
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
      `| Referências distintas (obras) / \`tipo=pesquisa\` | **${resumo.obras}** (**${resumo.porTipo?.pesquisa ?? 0}** pesquisas) |`,
      `| Vínculos obra×cidade em \`eixos-escola.json\` | **${resumo.vinculos}** (${resumo.vinculosRecorte} em recortes regionais) |`,
      `| Municípios principais com < 2 trabalhos \`pronto\` (qualquer \`tipo\`) | **${resumo.cidadesPrincipaisMenosDe2TrabalhosPronto}** |`,
      `| Municípios principais com só 1 \`pesquisa\` \`pronto\` (qualquer escopo / sem reserva regional) | **${resumo.cidadesPrincipaisUmaPesquisa}** (**${resumo.cidadesFinasSemReservaRegional}** sem reserva) |`,
      `| Cidades da rede cuja primeira referência de aula não é \`tipo=pesquisa\` (\`cidadesAulaNaoPesquisa\`) | **${resumo.cidadesAulaNaoPesquisa}** |`,
      `| Cidades principais com ≤ 1 trabalho \`pronto\` próprio não-IBGE (Lista 01 / \`cidades-uma-pesquisa.csv\`) | **${resumo.cidadesFinas}** (**${resumo.cidadesPrincipaisUmaPesquisaPropria}** por \`tipo=pesquisa\`) |`,
      `| Principais com só 1 \`pesquisa\` própria \`pertinencia: lugar\` (\`09-principais-uma-pesquisa-lugar.csv\`; 1/2/3/4/5+) | **${resumo.principaisUmaPesquisaLugar}** (${resumo.principaisPorPesquisasLugar[1]} / ${resumo.principaisPorPesquisasLugar[2]} / ${resumo.principaisPorPesquisasLugar[3]} / ${resumo.principaisPorPesquisasLugar[4]} / ${resumo.principaisPorPesquisasLugar['5+']}) |`,
      `| Candidatos técnicos para triagem de pertinência D13 (\`pertinencia-candidatos.csv\`) | **${resumo.pertinenciaCandidatos}** vínculos (**${resumo.pertinenciaCandidatosFinas}** cidades finas; ${resumo.pertinenciaPendentes} sem \`pertinencia\`) |`,
      `| Valores distintos de linha temática no acervo (\`patrimonio-fe\` total / sem \`sublinha\`) | **${resumo.linhasDistintas}** (${resumo.patrimonioFeTotal} / ${resumo.patrimonioFeSemSublinha}) |`,
      `| Trabalhos \`pronto\` sem \`escopo\` — não-IBGE / IBGE (Lista 02a) | **${resumo.prontosSemEscopoNaoIbge}** / ${resumo.prontosSemEscopoIbge} |`,
      `| \`pronto\` com \`escopo: municipio\` sem citar município em \`cr\`/\`pt\` (Lista 02b) | **${resumo.escopoMunicipalSuspeito}** |`,
      `| Vínculos em URL usada em ≥ 3 cidades (Lista 02c) | **${resumo.mesmoLink3MaisCidades}** |`,
      `| Links a trocar ou ausentes — total / \`pronto\` (Lista 03) | **${resumo.linksATrocar}** (${resumo.linksATrocarPronto} \`pronto\`) |`,
      `| Ocorrências de gênero adivinhado em \`leituras-cidades.json\` / \`eixos-escola.json\` (Lista 04) | **${resumo.leiturasGenero}** / **${resumo.generoEixos}** |`,
      `| Leituras que abrem pelo IBGE (Lista 05) | **${resumo.aberturasIbge}** de ${resumo.cidadesRede} |`,
      `| Linhas com resumo \`tx\` repetido — total / mesma cidade (Lista 06) | **${resumo.resumosRepetidosLinhas}** (${resumo.resumosRepetidosMesmaCidade} na mesma cidade) |`,
      `| Cidades da rede sem lugar no mapa (Lista 07) | **${resumo.cidadesSemMapa}** |`,
      `| NREs distintos brutos / limpos / com prefixo \`NRE \` | **${resumo.nresDistintosBrutos}** / **${resumo.nresDistintosLimpos}** / **${resumo.nresComPrefixo}** |`,
      `| Grau de conferência por vínculo (\`agente\` / \`claude\` / \`humano\` — P17.1) | **${resumo.confPorGrau.agente}** / **${resumo.confPorGrau.claude}** / **${resumo.confPorGrau.humano}** |`,
      `| Legibilidade das leituras (mediana / média pal. por frase · ≤20 · perguntas >25 — P17.5) | **${resumo.legibilidadeLeituras.medianaPalavrasFrase}** / ${resumo.legibilidadeLeituras.mediaPalavrasFrase} (${resumo.legibilidadeLeituras.ate20PalavrasFrase} ≤ 20; ${resumo.legibilidadeLeituras.perguntasAcima25Palavras} perg. > 25; ${resumo.legibilidadeLeituras.comLeituraAprofundada} com aprofundada) |`,
      `| Legibilidade: candidatas ao piloto vs restante (média pal./frase · ≤20 — P18.3) | candidatas (${resumo.legibilidadeLeituras.candidatas.total}): **${resumo.legibilidadeLeituras.candidatas.mediaPalavrasFrase}** (${resumo.legibilidadeLeituras.candidatas.ate20PalavrasFrase} ≤ 20) · restante (${resumo.legibilidadeLeituras.restante.total}): **${resumo.legibilidadeLeituras.restante.mediaPalavrasFrase}** (${resumo.legibilidadeLeituras.restante.ate20PalavrasFrase} ≤ 20) |`,
      `| Campos legados (\`f\` / \`l\` / \`eixos.fase\` / \`papel\` / \`cidade.fase\` / \`papeis\` / \`destaques.fase\` / \`faseLabel\`) | ${leg.trabalhosComF} / ${leg.trabalhosComL} / ${leg.eixosComFase} / ${leg.cidadesComPapel} / ${leg.cidadesComFase} / ${leg.redeComPapeis} / ${leg.destaquesComFase} / ${leg.regioesComFaseLabel} |`,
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
