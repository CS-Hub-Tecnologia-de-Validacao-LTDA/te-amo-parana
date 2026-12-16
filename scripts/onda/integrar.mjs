// Integrador oficial de ondas de pesquisa (Frente 01, passo 1 / Frente 12, passo 4).
// Node puro, sem dependências externas. Cumpre docs/planejamento/modelos/integrar-onda.md.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TIPOS_OBRA } from '../../src/lib/tipoObra.ts';
import { LINHAS_TEMATICAS_IDS } from '../../src/lib/linhasTematicas.ts';

export { TIPOS_OBRA, LINHAS_TEMATICAS_IDS };

export const PALAVRAS_PROIBIDAS = [
  /\bauditori[ao]s?\b/i,
  /\bauditad[ao]s?\b/i,
  /certifica[çc][ãa]o\s+de\s+conformidade/i,
  /assegura[çc][ãa]o\s+independente/i,
  /\bverificad[oa]s?\b/i,
  /cidade-dormit[óo]rio/i,
];

const ESTADOS_VALIDOS = new Set(['pronto', 'complementar', 'restricao', 'conferir']);
const PRIORIDADES_VALIDAS = new Set(['A', 'B', 'C']);
const ORDEM_ESTADO = { pronto: 0, restricao: 1, complementar: 2, conferir: 3 };
const ORDEM_PRIO = { A: 0, B: 1, C: 2 };

const PARAMS_RUIDO_URL = new Set([
  'show', 'inline', 'sequence', 'mode', 'lang', 'version', 'popup',
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid',
]);

const URLS_COLETANEA_OU_INDICE = [
  /^museu\.sjp\.pr\.gov\.br\/publicacoes$/i,
  /^revistas\.ufpr\.br\/clio\/article\/view\/50126$/i,
  /\/A-cidade-e-os-problemas-socioambientais_digital\.pdf$/i,
  /\/04prudentopolis-\(1\)\.pdf$/i,
  /\/E-book-Conflitos-e-Resistencias-/i,
];

function normalizarTextoChave(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function chaveObraUnica(item) {
  const uBruta = String(item?.u || '').trim();
  if (!uBruta) {
    return `cr:${normalizarTextoChave(item?.cr || '')}`;
  }
  let baseUrl = '';
  let urlNorm = '';
  try {
    const parsed = new URL(uBruta);
    const host = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname.replace(/\/+$/, '');
    baseUrl = `${host}${pathname}`;
    const kept = [];
    for (const [k, v] of parsed.searchParams.entries()) {
      if (!PARAMS_RUIDO_URL.has(k.toLowerCase())) {
        kept.push([k, v]);
      }
    }
    kept.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
    const qs = kept.map(([k, v]) => `${k}=${v}`).join('&');
    urlNorm = qs ? `${baseUrl}?${qs}` : baseUrl;
  } catch {
    const semHash = uBruta.replace(/^https?:\/\//i, '').split('#')[0].replace(/\/+$/, '');
    baseUrl = semHash.split('?')[0];
    urlNorm = semHash;
  }
  if (URLS_COLETANEA_OU_INDICE.some((re) => re.test(baseUrl))) {
    const crBruto = String(item?.cr || '');
    const ateAno = crBruto.replace(/(\(\d{4}\))[\s\S]*$/, '$1');
    const crNorm = normalizarTextoChave(ateAno);
    return `u:${urlNorm}|cr:${crNorm}`;
  }
  return `u:${urlNorm}`;
}

export function itensDePorRecorte(porRecorte) {
  if (!porRecorte || typeof porRecorte !== 'object') return [];
  const out = [];
  for (const val of Object.values(porRecorte)) {
    if (Array.isArray(val)) out.push(...val);
    else if (val && Array.isArray(val.itens)) out.push(...val.itens);
  }
  return out;
}

export function contarAcervo(porCidade, porRecorte = {}) {
  const todosCidade = Object.values(porCidade || {}).flat();
  const todosRecorte = itensDePorRecorte(porRecorte);
  const todosObras = [...todosCidade, ...todosRecorte];
  const porObra = new Map();
  for (const it of todosObras) {
    const chave = chaveObraUnica(it);
    if (!porObra.has(chave)) porObra.set(chave, []);
    porObra.get(chave).push(it);
  }
  const obrasPorSituacao = { pronto: 0, restricao: 0, complementar: 0, conferir: 0 };
  const temAlgumTipo = todosObras.some((i) => typeof i.tipo === 'string' && i.tipo.length > 0);
  const porTipo = temAlgumTipo
    ? {
        pesquisa: 0,
        dado_oficial: 0,
        poder_publico: 0,
        norma: 0,
        registro_inpi: 0,
        noticia: 0,
        editorial_institucional: 0,
      }
    : null;
  let obrasPriA = 0;
  let obrasNc = 0;
  for (const lista of porObra.values()) {
    let melhor = 'conferir';
    for (const it of lista) {
      if ((ORDEM_ESTADO[it.s] ?? 9) < (ORDEM_ESTADO[melhor] ?? 9)) {
        melhor = it.s;
      }
    }
    if (melhor in obrasPorSituacao) obrasPorSituacao[melhor]++;
    if (lista.some((it) => it.p === 'A')) obrasPriA++;
    if (lista.some((it) => Boolean(it.nc))) obrasNc++;
    if (porTipo) {
      const tObra = lista.find((it) => it.tipo)?.tipo;
      if (tObra && tObra in porTipo) porTipo[tObra]++;
    }
  }
  const resultado = {
    vinculos: todosCidade.length,
    vinculosRecorte: todosRecorte.length,
    obras: porObra.size,
    pronto: todosCidade.filter((i) => i.s === 'pronto').length,
    restricao: todosCidade.filter((i) => i.s === 'restricao').length,
    complementar: todosCidade.filter((i) => i.s === 'complementar').length,
    conferir: todosCidade.filter((i) => i.s === 'conferir').length,
    priA: todosCidade.filter((i) => i.p === 'A').length,
    nc: todosCidade.filter((i) => Boolean(i.nc)).length,
    obrasPorSituacao,
    obrasPriA,
    obrasNc,
  };
  if (porTipo) resultado.porTipo = porTipo;
  return resultado;
}

export function normalizarTextoUrl(url) {
  if (typeof url !== 'string') return '';
  return url.trim().replace(/\s+/g, '%20');
}

export function validarUrlFonte(url) {
  const limpa = normalizarTextoUrl(url);
  if (!limpa) return { ok: true, url: '' };
  if (!/^https:\/\/[^\s]+$/.test(limpa)) {
    return { ok: false, motivo: `URL inválida (precisa começar com https:// sem espaços): ${url}` };
  }
  if (/parana\.pr\.gov\.br/i.test(limpa)) {
    return { ok: false, motivo: `URL proibida (contém parana.pr.gov.br): ${limpa}` };
  }
  if (limpa.includes('...')) {
    return { ok: false, motivo: `URL truncada: ${limpa}` };
  }
  return { ok: true, url: limpa };
}

export function contemPalavraProibida(texto) {
  if (!texto || typeof texto !== 'string') return null;
  for (const re of PALAVRAS_PROIBIDAS) {
    const m = texto.match(re);
    if (m) return m[0];
  }
  return null;
}

export const RAIZ_SITE_PERMITIDA = new Set([
  'https://dostracos.wordpress.com',
]);

const RE_GENERO_ADIVINHADO =
  /\b(a\s+mesma\s+autora|o\s+mesmo\s+autor|da\s+mesma\s+autora|do\s+mesmo\s+autor|a\s+autora|o\s+autor|da\s+autora|do\s+autor|pela\s+autora|pelo\s+autor|à\s+autora|ao\s+autor|a\s+pesquisadora|o\s+pesquisador|da\s+pesquisadora|do\s+pesquisador|pela\s+pesquisadora|pelo\s+pesquisador|as\s+autoras|das\s+autoras|pelas\s+autoras|às\s+autoras)\b/gi;

export function classificarLinkRuim(u, us = '') {
  const raw = String(u || '').trim();
  if (!raw) {
    if (/livro impresso,\s*sem vers[ãa]o aberta/i.test(String(us || ''))) return null;
    return 'sem link';
  }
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

export function ehIbge(trabalho) {
  const cr = String(trabalho.cr || '');
  const u = String(trabalho.u || '');
  return /\bibge\b/i.test(cr) || /ibge\.gov\.br/i.test(u);
}

export function ehPesquisaPertinente(trabalho) {
  return Boolean(trabalho && trabalho.s === 'pronto' && trabalho.tipo === 'pesquisa' && trabalho.pertinencia === 'lugar');
}

export function ehIbgeMunicipalPronto(trabalho) {
  return Boolean(
    trabalho &&
      trabalho.s === 'pronto' &&
      trabalho.tipo === 'dado_oficial' &&
      ehIbge(trabalho) &&
      trabalho.escopo !== 'regiao',
  );
}

export function classificarNivelCidade(
  lista,
  { exigirProvaRegional = false, provasPorIndex = null, pendencias = null, permitirRegional = true } = {},
) {
  const itens = Array.isArray(lista) ? lista : [];
  let munPesqLugar = 0;
  let munIbge = 0;
  let regPesqLugar = 0;
  let munPesqColeta = 0;
  let munPesqSemPert = 0;

  itens.forEach((t, idx) => {
    if (!t || t.s !== 'pronto') return;
    if (ehIbgeMunicipalPronto(t)) {
      munIbge++;
      return;
    }
    if (t.tipo !== 'pesquisa') return;
    if (t.escopo === 'regiao') {
      if (t.pertinencia !== 'lugar') return;
      if (exigirProvaRegional && !temProvaRegional(t, provasPorIndex?.get(idx), pendencias)) return;
      regPesqLugar++;
      return;
    }
    if (t.pertinencia === 'lugar') munPesqLugar++;
    else if (t.pertinencia === 'coleta') munPesqColeta++;
    else munPesqSemPert++;
  });

  // Decisão D21 (Plano 17, P17.2) + D12 + D13:
  // Principal: >= 2 pesquisas pronto com escopo: "municipio" e pertinencia: "lugar" (IBGE, dado_oficial, regional e coleta não contam).
  // Regional: não fecha principal, mas tem >= 1 pesquisa pronto regiao/lugar + (>= 2 somando pesquisa regiao/lugar, pesquisa municipio/lugar e IBGE municipal).
  let nivel = 'fora';
  if (munPesqLugar >= 2) {
    nivel = 'principal';
  } else if (permitirRegional && regPesqLugar >= 1 && regPesqLugar + munPesqLugar + munIbge >= 2) {
    nivel = 'regional';
  }

  return { nivel, munPesqLugar, munIbge, regPesqLugar, munPesqColeta, munPesqSemPert };
}

export function truncarResumoFicha(tx, limite = 195) {
  const limpo = String(tx || '').replace(/\s+/g, ' ').trim();
  if (limpo.length <= limite) return limpo;
  return limpo.slice(0, limite - 1).replace(/\s+\S*$/, '') + '…';
}

export function normalizarTrabalho(raw, eixoNumero, { exigirEscopo = false } = {}) {
  const erros = [];
  if (!raw || typeof raw !== 'object') return { ok: false, erros: ['item não é objeto'] };
  if (raw.excluir) {
    return { ok: false, excluido: true, erros: [raw.motivoExclusao || 'marcado para exclusão escolar'] };
  }

  let s = String(raw.s || '').trim();
  const p = String(raw.p || '').trim();
  const linha = String(raw.linha || '').trim();
  const sublinha = typeof raw.sublinha === 'string' && raw.sublinha.trim() ? raw.sublinha.trim() : undefined;
  const cr = String(raw.cr || '').trim();
  const pt = String(raw.pt || 'leitura de contexto (sem ponto no mapa)').trim();
  const escopo = raw.escopo === 'regiao' ? 'regiao' : raw.escopo === 'municipio' ? 'municipio' : undefined;
  const recorte = typeof raw.recorte === 'string' && raw.recorte.trim() ? raw.recorte.trim() : undefined;
  const tipo = typeof raw.tipo === 'string' && raw.tipo.trim() ? raw.tipo.trim() : undefined;
  const pertinencia =
    raw.pertinencia === 'lugar' ? 'lugar' : raw.pertinencia === 'coleta' ? 'coleta' : undefined;
  const conf =
    raw.conf === 'agente' || raw.conf === 'claude' || raw.conf === 'humano' ? raw.conf : undefined;
  if (raw.conf !== undefined && raw.conf !== '' && !conf) {
    erros.push(`conf inválido: ${raw.conf}`);
  }
  if (raw.pertinencia !== undefined && raw.pertinencia !== '' && !pertinencia) {
    erros.push(`pertinencia inválida: ${raw.pertinencia}`);
  }

  if (!ESTADOS_VALIDOS.has(s)) erros.push(`estado inválido: ${s}`);
  if (!PRIORIDADES_VALIDAS.has(p)) erros.push(`prioridade inválida: ${p}`);
  if (!tipo || !TIPOS_OBRA.has(tipo)) erros.push(`tipo inválido ou ausente: ${tipo || '(vazio)'}`);
  if (!linha || !LINHAS_TEMATICAS_IDS.has(linha)) {
    erros.push(`linha temática (linha) inválida ou ausente: ${linha || '(vazia)'}`);
  }
  if (!cr) erros.push('crédito (cr) obrigatório');

  const urlRes = validarUrlFonte(raw.u || '');
  if (!urlRes.ok) erros.push(urlRes.motivo);

  // 13c P3 passo 5: vínculo novo de pesquisa sem pertinencia entra só como conferir, nunca como pronto
  let rebaixadoSemPertinencia = false;
  if (s === 'pronto' && tipo === 'pesquisa' && !pertinencia) {
    s = 'conferir';
    rebaixadoSemPertinencia = true;
  }

  if (s === 'pronto') {
    const linkRuim = classificarLinkRuim(urlRes.url, raw.us);
    if (linkRuim) erros.push(`link inválido em trabalho pronto (${linkRuim}): ${urlRes.url || '(vazio)'}`);
    if (exigirEscopo && !escopo) {
      erros.push('trabalho pronto exige campo escopo (municipio ou regiao)');
    }
  }

  let tx = typeof raw.tx === 'string' ? raw.tx.trim() : '';
  if (s === 'pronto' && !tx) erros.push('trabalho pronto sem texto-base (tx)');
  if (s === 'conferir') tx = '';

  const cu = typeof raw.cu === 'string' && raw.cu.trim() ? raw.cu.trim() : '';
  if (s === 'restricao' && (!tx || !/diverg/i.test(cu))) {
    erros.push('trabalho restricao precisa de tx e aviso de divergência em cu');
  }
  if (escopo === 'regiao' && !recorte) {
    erros.push('trabalho com escopo regiao exige campo recorte');
  }

  for (const [campo, valor] of [
    ['cr', cr],
    ['tx', tx],
    ['cu', cu],
    ['pt', pt],
    ['recorte', recorte || ''],
    ['linha', linha],
    ['sublinha', sublinha || ''],
  ]) {
    const proibida = contemPalavraProibida(valor);
    if (proibida) erros.push(`palavra proibida "${proibida}" em ${campo}`);
  }
  if (tx) {
    const gen = detectarGeneroAdivinhado(tx);
    if (gen.length > 0) erros.push(`gênero adivinhado (Regra 11) em tx: ${gen.join(', ')}`);
  }

  if (erros.length > 0) return { ok: false, erros };

  const item = {
    e: `Eixo ${eixoNumero}`,
    p,
    linha,
    pt,
    s,
    cr,
    u: urlRes.url,
    nc: Boolean(raw.nc),
  };
  if (sublinha) item.sublinha = sublinha;
  if (tx) item.tx = tx;
  if (cu) item.cu = cu;
  if (escopo) item.escopo = escopo;
  if (recorte) item.recorte = recorte;
  if (tipo) item.tipo = tipo;
  if (pertinencia) item.pertinencia = pertinencia;
  if (conf && conf !== 'agente') item.conf = conf;

  return { ok: true, item, rebaixadoSemPertinencia, prova: typeof raw.prova === 'string' ? raw.prova.trim() : '' };
}

export function ordenarTrabalhos(lista) {
  const ehPesquisaValida = (t) => t?.tipo === 'pesquisa' && t?.pertinencia !== 'coleta';
  return [...lista].sort((a, b) => {
    const ds = (ORDEM_ESTADO[a.s] ?? 9) - (ORDEM_ESTADO[b.s] ?? 9);
    if (ds !== 0) return ds;
    // P18.2 (Ordem das aulas): pesquisa pertinente (lugar) vem sempre antes de IBGE, poder_publico, registro_inpi ou coleta
    const dpesq = (ehPesquisaValida(a) ? 0 : 1) - (ehPesquisaValida(b) ? 0 : 1);
    if (dpesq !== 0) return dpesq;
    // Dentro do mesmo grupo, trabalhos do próprio município vêm antes dos regionais
    const de = (a.escopo === 'regiao' ? 1 : 0) - (b.escopo === 'regiao' ? 1 : 0);
    if (de !== 0) return de;
    const dp = (ORDEM_PRIO[a.p] ?? 9) - (ORDEM_PRIO[b.p] ?? 9);
    if (dp !== 0) return dp;
    // Entre trabalhos de mesma prioridade e escopo, pesquisa pertinente (lugar) vem antes de coleta
    const dpert = (a.pertinencia === 'coleta' ? 1 : 0) - (b.pertinencia === 'coleta' ? 1 : 0);
    if (dpert !== 0) return dpert;
    return 0;
  });
}

function temProvaRegional(trabalhoNorm, provaDireta, pendenciasCidade) {
  if (provaDireta && provaDireta.length >= 15) return true;
  if (Array.isArray(pendenciasCidade)) {
    const temTrecho = pendenciasCidade.some((p) => typeof p === 'string' && p.trim().length >= 25);
    if (temTrecho) return true;
  }
  return false;
}

function extrairLeitura(entrada, formatoObjeto) {
  const texto = typeof entrada.leitura_cidade === 'string'
    ? entrada.leitura_cidade.trim()
    : typeof entrada.leitura_cidade?.texto === 'string'
      ? entrada.leitura_cidade.texto.trim()
      : '';
  const pergunta = typeof entrada.pergunta_estudo === 'string'
    ? entrada.pergunta_estudo.trim()
    : typeof entrada.leitura_cidade?.pergunta === 'string'
      ? entrada.leitura_cidade.pergunta.trim()
      : '';
  return { texto, pergunta, formatoObjeto };
}

function detectarFormatoLeituras(leiturasAtual) {
  const primeiro = Object.values(leiturasAtual)[0];
  return Boolean(primeiro && typeof primeiro === 'object' && 'texto' in primeiro);
}

function formatarDataBr(dataIso) {
  if (dataIso && /^\d{2}\/\d{2}\/\d{4}$/.test(dataIso)) return dataIso;
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function integrarOnda({
  dataDir = 'src/data',
  entradas = [],
  saidasAgentes = [],
  territoriosOficiais = null,
  dataReferencia = '',
  dryRun = false,
  saidaGeradosPath = null,
}) {
  const ler = (nome) => JSON.parse(fs.readFileSync(path.join(dataDir, nome), 'utf8'));
  const salvar = (nome, obj) => {
    if (!dryRun) {
      fs.writeFileSync(path.join(dataDir, nome), JSON.stringify(obj, null, 2) + '\n', 'utf8');
    }
  };

  const eixosEscola = ler('eixos-escola.json');
  const redeParana = ler('rede-parana.json');
  const leiturasCidades = ler('leituras-cidades.json');
  const acervoAcademico = ler('acervo-academico.json');
  const fichaEstudos = ler('ficha-estudos.json');
  const municipios = ler('municipios.json');

  const formatoLeituraObjeto = detectarFormatoLeituras(leiturasCidades);
  const municipiosSet = new Set(municipios.map((m) => m.nome));
  const entradaPorCidade = new Map();
  for (const e of entradas) {
    if (e && e.cidade) entradaPorCidade.set(e.cidade, e);
    else if (e && e.municipio) entradaPorCidade.set(e.municipio, e);
  }

  const territorioPorCidade = new Map();
  if (territoriosOficiais) {
    if (territoriosOficiais.municipios && typeof territoriosOficiais.municipios === 'object') {
      for (const [mun, terr] of Object.entries(territoriosOficiais.municipios)) {
        territorioPorCidade.set(mun, typeof terr === 'string' ? terr : terr.territorio);
      }
    } else if (Array.isArray(territoriosOficiais)) {
      for (const row of territoriosOficiais) {
        if (row.municipio && row.territorio) territorioPorCidade.set(row.municipio, row.territorio);
      }
    }
  }

  const territoriosValidos = new Set(redeParana.territorios.map((t) => t.nome));
  const redePorCidade = new Map(redeParana.cidades.map((c) => [c.nome, c]));

  const relatorio = {
    data: formatarDataBr(dataReferencia),
    dryRun: Boolean(dryRun),
    entradasPrincipais: [],
    entradasRegionais: [],
    promovidas: [],
    recusadas: [],
    trabalhosExcluidos: [],
  };

  for (const registro of saidasAgentes) {
    const cidade = String(registro?.cidade || '').trim();
    if (!cidade) {
      relatorio.recusadas.push({ cidade: '(vazio)', motivo: 'registro sem nome de cidade' });
      continue;
    }

    if (!municipiosSet.has(cidade)) {
      relatorio.recusadas.push({ cidade, motivo: 'município inexistente em src/data/municipios.json' });
      continue;
    }

    const existenteRede = redePorCidade.get(cidade);
    const podePromover = Boolean(existenteRede && existenteRede.nivel === 'regional');
    if ((existenteRede || eixosEscola.porCidade[cidade]) && !podePromover) {
      relatorio.recusadas.push({ cidade, motivo: 'já existe em rede-parana.json ou eixos-escola.json (nível principal)' });
      continue;
    }

    const metaEntrada = entradaPorCidade.get(cidade) || {};
    const eixoNum = Number(metaEntrada.eixo || existenteRede?.eixo || registro.eixo);
    if (!Number.isInteger(eixoNum) || eixoNum < 1 || eixoNum > 9) {
      relatorio.recusadas.push({ cidade, motivo: `eixo inválido ou ausente: ${eixoNum}` });
      continue;
    }

    const territorio =
      territorioPorCidade.get(cidade) ||
      metaEntrada.territorio ||
      existenteRede?.territorio ||
      registro.territorio_conferido ||
      '';
    if (!territorio || !territoriosValidos.has(territorio)) {
      relatorio.recusadas.push({ cidade, motivo: `território oficial ausente ou desconhecido: "${territorio}"` });
      continue;
    }

    const { texto: leituraTexto, pergunta: leituraPergunta } = extrairLeitura(registro, formatoLeituraObjeto);
    if (!leituraTexto) {
      relatorio.recusadas.push({ cidade, motivo: 'leitura_cidade vazia' });
      continue;
    }
    const proibidaLeitura = contemPalavraProibida(leituraTexto);
    if (proibidaLeitura) {
      relatorio.recusadas.push({ cidade, motivo: `palavra proibida "${proibidaLeitura}" em leitura_cidade` });
      continue;
    }
    const genLeitura = detectarGeneroAdivinhado(leituraTexto);
    if (genLeitura.length > 0) {
      relatorio.recusadas.push({ cidade, motivo: `gênero adivinhado (Regra 11) em leitura_cidade: ${genLeitura.join(', ')}` });
      continue;
    }
    if (/\b(NÃO|TODO|TBD|RASCUNHO|PREENCHER)\b/.test(leituraTexto)) {
      relatorio.recusadas.push({ cidade, motivo: 'marca de rascunho encontrada em leitura_cidade' });
      continue;
    }

    const brutos = Array.isArray(registro.trabalhos) ? registro.trabalhos : [];
    const trabalhosAceitos = [];
    const provasPorIndex = new Map();
    const motivosRejeicaoTrabalhos = [];
    const urlsLoteVistas = new Map();
    const normUrlLote = (u) => String(u || '').trim().toLowerCase().replace(/\/+$/, '');

    for (const raw of brutos) {
      const res = normalizarTrabalho(raw, eixoNum, { exigirEscopo: true });
      if (res.excluido) {
        relatorio.trabalhosExcluidos.push({ cidade, cr: raw.cr || '(sem crédito)', motivo: res.erros.join('; ') });
        continue;
      }
      if (!res.ok) {
        motivosRejeicaoTrabalhos.push(`${raw?.cr || '(sem crédito)'}: ${res.erros.join('; ')}`);
        continue;
      }
      const uNorm = normUrlLote(res.item.u);
      if (uNorm && urlsLoteVistas.has(uNorm)) {
        const idxExist = urlsLoteVistas.get(uNorm);
        const exist = trabalhosAceitos[idxExist];
        if (!exist.cu && res.item.cu) exist.cu = res.item.cu;
        if (res.item.nc) exist.nc = true;
        continue;
      }
      const idx = trabalhosAceitos.length;
      if (uNorm) urlsLoteVistas.set(uNorm, idx);
      trabalhosAceitos.push(res.item);
      provasPorIndex.set(idx, res.prova);
    }

    const aval = classificarNivelCidade(trabalhosAceitos, {
      exigirProvaRegional: true,
      provasPorIndex,
      pendencias: registro.pendencias,
      permitirRegional: !podePromover,
    });
    const nivelEscolhido = aval.nivel === 'fora' ? null : aval.nivel;
    if (!nivelEscolhido) {
      const detalhes = [
        `pesquisa_mun_lugar=${aval.munPesqLugar}`,
        `ibge_mun=${aval.munIbge}`,
        `pesquisa_reg_lugar_c_prova=${aval.regPesqLugar}`,
      ];
      if (motivosRejeicaoTrabalhos.length) detalhes.push(`rejeitados: ${motivosRejeicaoTrabalhos.join(' | ')}`);
      relatorio.recusadas.push({ cidade, motivo: `não fechou critério de entrada (${detalhes.join('; ')})` });
      continue;
    }

    // Se promoção regional -> principal, preserva trabalhos regionais antigos como contexto abaixo
    let listaFinal = trabalhosAceitos;
    if (podePromover && Array.isArray(eixosEscola.porCidade[cidade])) {
      const chavesNovas = new Set(trabalhosAceitos.map((t) => `${t.cr}||${t.u}`));
      const anteriores = eixosEscola.porCidade[cidade].filter((t) => !chavesNovas.has(`${t.cr}||${t.u}`));
      listaFinal = [...trabalhosAceitos, ...anteriores];
    }
    const ordenados = ordenarTrabalhos(listaFinal);

    eixosEscola.porCidade[cidade] = ordenados;

    if (podePromover) {
      existenteRede.nivel = 'principal';
      existenteRede.trabalhos = ordenados.length;
      relatorio.promovidas.push({ cidade, eixo: eixoNum, territorio, trabalhos: ordenados.length });
    } else {
      const novaCidade = {
        nome: cidade,
        eixo: eixoNum,
        territorio,
        noMapa: false,
        trabalhos: ordenados.length,
        ...(nivelEscolhido === 'regional' ? { nivel: 'regional' } : {}),
      };
      redeParana.cidades.push(novaCidade);
      redePorCidade.set(cidade, novaCidade);

      const terrObj = redeParana.territorios.find((t) => t.nome === territorio);
      if (terrObj && !terrObj.cidadesDaRede.includes(cidade)) {
        terrObj.cidadesDaRede.push(cidade);
      }

      const eixoObj = eixosEscola.eixos.find((e) => e.numero === eixoNum);
      if (eixoObj) {
        if (!Array.isArray(eixoObj.cidadesRede)) eixoObj.cidadesRede = [];
        if (!eixoObj.cidades.includes(cidade) && !eixoObj.cidadesRede.includes(cidade)) {
          eixoObj.cidadesRede.push(cidade);
        }
      }

      if (nivelEscolhido === 'regional') {
        relatorio.entradasRegionais.push({ cidade, eixo: eixoNum, territorio, trabalhos: ordenados.length });
      } else {
        relatorio.entradasPrincipais.push({ cidade, eixo: eixoNum, territorio, trabalhos: ordenados.length });
      }
    }

    const perguntaPadrao =
      leituraPergunta ||
      `O que as pesquisas sobre ${cidade} e sua região revelam sobre a formação histórica, cultural e ambiental do município?`;
    leiturasCidades[cidade] = formatoLeituraObjeto
      ? { texto: leituraTexto, pergunta: perguntaPadrao }
      : leituraTexto;

    fichaEstudos[cidade] = ordenados
      .filter((t) => t.s === 'pronto' || t.s === 'restricao')
      .map((t) => {
        const resumo = {
          pt: t.pt,
          cr: t.cr,
          u: t.u,
          nc: t.nc,
          tx: truncarResumoFicha(t.tx),
        };
        if (t.tipo) resumo.tipo = t.tipo;
        if (t.escopo) resumo.escopo = t.escopo;
        if (t.pertinencia) resumo.pertinencia = t.pertinencia;
        if (t.conf && t.conf !== 'agente') resumo.conf = t.conf;
        if (t.cu) resumo.cu = t.cu;
        return resumo;
      });
  }

  // Recontar resumoContagens (obras distintas + vínculos obra×cidade + vínculos de recorte)
  const contagens = contarAcervo(eixosEscola.porCidade, eixosEscola.porRecorte);
  eixosEscola.resumoContagens = contagens;

  // Reordenar rede.cidades por eixo, território e nome
  redeParana.cidades.sort((a, b) => {
    if (a.eixo !== b.eixo) return a.eixo - b.eixo;
    const dt = String(a.territorio || '').localeCompare(String(b.territorio || ''), 'pt-BR');
    if (dt !== 0) return dt;
    return a.nome.localeCompare(b.nome, 'pt-BR');
  });

  const cidadesPrincipais = redeParana.cidades.filter((c) => c.nivel !== 'regional').length;
  const cidadesRegionais = redeParana.cidades.filter((c) => c.nivel === 'regional').length;
  const cidadesNoMapa = redeParana.cidades.filter((c) => c.noMapa).length;

  redeParana.resumo.cidades = cidadesPrincipais;
  if (cidadesRegionais > 0 || Object.hasOwn(redeParana.resumo, 'cidadesRegionais')) {
    redeParana.resumo.cidadesRegionais = cidadesRegionais;
  }
  redeParana.resumo.cidadesNoMapa = cidadesNoMapa;

  const dataStr = relatorio.data;
  const totalRede = redeParana.cidades.length;
  redeParana.versao = `Rede de ${totalRede} cidades · atualização de ${dataStr}`;
  const sufixoRecorte = contagens.vinculosRecorte ? ` + ${contagens.vinculosRecorte} em recortes` : '';
  eixosEscola.versao = `Acervo de ${contagens.obras} obras (${contagens.vinculos} vínculos${sufixoRecorte}) em ${totalRede} cidades · atualização de ${dataStr}`;

  // Ordenar chaves de leiturasCidades alfabeticamente para diffs limpos
  const leiturasOrdenadas = {};
  for (const k of Object.keys(leiturasCidades).sort((a, b) => a.localeCompare(b, 'pt-BR'))) {
    leiturasOrdenadas[k] = leiturasCidades[k];
  }

  // Atualizar acervo-academico.json
  acervoAcademico.totalObras = contagens.obras;
  acervoAcademico.totalVinculos = contagens.vinculos;
  acervoAcademico.totalVinculosRecorte = contagens.vinculosRecorte;
  acervoAcademico.totalCatalogado = contagens.vinculos;
  delete acervoAcademico.totalPronto;
  acervoAcademico.obrasPorSituacao = contagens.obrasPorSituacao;
  if (contagens.porTipo) acervoAcademico.obrasPorTipo = contagens.porTipo;
  acervoAcademico.obrasPrioridadeA = contagens.obrasPriA;
  acervoAcademico.obrasUsoNaoComercial = contagens.obrasNc;
  acervoAcademico.totalProntoTextoBase = contagens.pronto;
  acervoAcademico.totalComplementar = contagens.complementar;
  acervoAcademico.totalProntoComRestricao = contagens.restricao;
  acervoAcademico.totalConferirAntes = contagens.conferir;
  acervoAcademico.totalPrioridadeA = contagens.priA;
  acervoAcademico.totalUsoNaoComercial = contagens.nc;
  acervoAcademico.cidadesCatalogadas = totalRede;

  salvar('eixos-escola.json', eixosEscola);
  salvar('rede-parana.json', redeParana);
  salvar('leituras-cidades.json', leiturasOrdenadas);
  salvar('acervo-academico.json', acervoAcademico);
  salvar('ficha-estudos.json', fichaEstudos);

  relatorio.totaisFinais = {
    cidadesPrincipais,
    cidadesRegionais,
    cidadesNoMapa,
    totalRede,
    ...contagens,
  };

  if (saidaGeradosPath && !dryRun) {
    fs.mkdirSync(path.dirname(saidaGeradosPath), { recursive: true });
    fs.writeFileSync(saidaGeradosPath, JSON.stringify(relatorio, null, 2) + '\n', 'utf8');
  }

  return relatorio;
}

function csvCellD12(v) {
  const s = String(v ?? '').replace(/\r?\n/g, ' ').trim();
  return /[",]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

// Decisão D12 / Frente 13 passo 7: reavalia todas as cidades da rede sob a Opção A + D13.
export function reavaliarNiveisD12({
  dataDir = 'src/data',
  aplicar = false,
  outCsvPath = null,
  dataReferencia = '',
} = {}) {
  const ler = (nome) => JSON.parse(fs.readFileSync(path.join(dataDir, nome), 'utf8'));
  const salvar = (nome, obj) => {
    fs.writeFileSync(path.join(dataDir, nome), JSON.stringify(obj, null, 2) + '\n', 'utf8');
  };

  const eixosEscola = ler('eixos-escola.json');
  const redeParana = ler('rede-parana.json');
  const leiturasCidades = ler('leituras-cidades.json');
  const acervoAcademico = ler('acervo-academico.json');
  const fichaEstudos = ler('ficha-estudos.json');

  const linhasCsv = [];
  const resumo = {
    mantidasPrincipais: [],
    mantidasRegionais: [],
    promovidasPrincipal: [],
    rebaixadasRegional: [],
    removidasRede: [],
  };

  const novasCidades = [];
  const removidasSet = new Set();

  for (const cid of redeParana.cidades) {
    const nivelAtual = cid.nivel === 'regional' ? 'regional' : 'principal';
    const lista = eixosEscola.porCidade[cid.nome] || [];
    const aval = classificarNivelCidade(lista, { exigirProvaRegional: false, permitirRegional: true });
    const nivelNovo = aval.nivel;
    let acao = 'manter';
    let motivo = 'mantém critério atual';

    if (nivelAtual === 'principal' && nivelNovo === 'principal') {
      resumo.mantidasPrincipais.push(cid.nome);
    } else if (nivelAtual === 'regional' && nivelNovo === 'regional') {
      resumo.mantidasRegionais.push(cid.nome);
    } else if (nivelAtual === 'regional' && nivelNovo === 'principal') {
      acao = 'promover_principal';
      motivo = `fechou critério principal D21 (${aval.munPesqLugar} pesquisas mun/lugar)`;
      resumo.promovidasPrincipal.push({ municipio: cid.nome, ...aval });
    } else if (nivelAtual === 'principal' && nivelNovo === 'regional') {
      acao = 'mover_regional';
      motivo = `sem 2 pesquisas próprias mun/lugar sob D21 (${aval.munPesqLugar} mun/lugar, ${aval.munIbge} IBGE); fecha segundo nível (${aval.regPesqLugar} reg/lugar)`;
      resumo.rebaixadasRegional.push({ municipio: cid.nome, ...aval });
    } else {
      acao = 'sair_rede';
      motivo = `não fecha D21 principal nem regional (${aval.munPesqLugar} mun/lugar, ${aval.munIbge} IBGE, ${aval.regPesqLugar} reg/lugar, ${aval.munPesqColeta} coleta, ${aval.munPesqSemPert} sem pertinência)`;
      resumo.removidasRede.push({ municipio: cid.nome, eixo: cid.eixo, territorio: cid.territorio, ...aval });
      removidasSet.add(cid.nome);
    }

    linhasCsv.push([
      cid.nome,
      cid.eixo,
      cid.territorio,
      nivelAtual,
      nivelNovo,
      acao,
      aval.munPesqLugar,
      aval.munIbge,
      aval.regPesqLugar,
      motivo,
    ]);

    if (acao !== 'sair_rede') {
      const copia = { ...cid };
      if (nivelNovo === 'regional') copia.nivel = 'regional';
      else delete copia.nivel;
      novasCidades.push(copia);
    }
  }

  if (outCsvPath) {
    const cab = [
      'municipio',
      'eixo',
      'territorio',
      'nivel_atual',
      'nivel_novo',
      'acao',
      'mun_pesq_lugar',
      'mun_ibge',
      'reg_pesq_lugar',
      'motivo',
    ];
    fs.mkdirSync(path.dirname(outCsvPath), { recursive: true });
    const csvTxt = [cab.map(csvCellD12).join(','), ...linhasCsv.map((l) => l.map(csvCellD12).join(','))].join('\n') + '\n';
    fs.writeFileSync(outCsvPath, csvTxt, 'utf8');
  }

  if (aplicar) {
    redeParana.cidades = novasCidades;
    for (const t of redeParana.territorios) {
      t.cidadesDaRede = (t.cidadesDaRede || []).filter((n) => !removidasSet.has(n));
    }
    for (const cidRem of removidasSet) {
      delete eixosEscola.porCidade[cidRem];
      delete leiturasCidades[cidRem];
      delete fichaEstudos[cidRem];
    }
    for (const e of eixosEscola.eixos) {
      if (Array.isArray(e.cidades)) e.cidades = e.cidades.filter((n) => !removidasSet.has(n));
      if (Array.isArray(e.cidadesRede)) e.cidadesRede = e.cidadesRede.filter((n) => !removidasSet.has(n));
    }
    for (const c of redeParana.cidades) {
      if (c.nome !== 'Londrina' && eixosEscola.porCidade[c.nome]) {
        const ordenados = ordenarTrabalhos(eixosEscola.porCidade[c.nome]);
        eixosEscola.porCidade[c.nome] = ordenados;
        c.trabalhos = ordenados.length;
        if (Object.hasOwn(c, 'pronto')) {
          c.pronto = ordenados.filter((x) => x.s === 'pronto').length;
        }
        fichaEstudos[c.nome] = ordenados
          .filter((t) => t.s === 'pronto' || t.s === 'restricao')
          .map((t) => {
            const r = {
              pt: t.pt,
              cr: t.cr,
              u: t.u,
              nc: t.nc,
              tx: truncarResumoFicha(t.tx),
            };
            if (t.tipo) r.tipo = t.tipo;
            if (t.escopo) r.escopo = t.escopo;
            if (t.pertinencia) r.pertinencia = t.pertinencia;
            if (t.conf && t.conf !== 'agente') r.conf = t.conf;
            if (t.cu) r.cu = t.cu;
            return r;
          });
      }
    }

    const contagens = contarAcervo(eixosEscola.porCidade, eixosEscola.porRecorte);
    eixosEscola.resumoContagens = contagens;
    const principais = redeParana.cidades.filter((c) => c.nivel !== 'regional').length;
    const regionais = redeParana.cidades.filter((c) => c.nivel === 'regional').length;
    const noMapa = redeParana.cidades.filter((c) => c.noMapa).length;
    const totalRede = redeParana.cidades.length;
    const dataStr = formatarDataBr(dataReferencia);

    redeParana.resumo.cidades = principais;
    redeParana.resumo.cidadesRegionais = regionais;
    redeParana.resumo.cidadesNoMapa = noMapa;
    redeParana.resumo.trabalhos = contagens.obras;
    redeParana.resumo.vinculos = contagens.vinculos;
    redeParana.resumo.pronto = contagens.pronto;
    redeParana.resumo.obrasPronto = contagens.obrasPorSituacao.pronto;
    redeParana.resumo.pesquisas = contagens.porTipo.pesquisa;
    redeParana.versao = `Rede de ${totalRede} cidades · atualização de ${dataStr}`;

    const sufixoRecorte = contagens.vinculosRecorte ? ` + ${contagens.vinculosRecorte} em recortes` : '';
    eixosEscola.versao = `Acervo de ${contagens.obras} obras (${contagens.vinculos} vínculos${sufixoRecorte}) em ${totalRede} cidades · atualização de ${dataStr}`;

    acervoAcademico.totalObras = contagens.obras;
    acervoAcademico.totalVinculos = contagens.vinculos;
    acervoAcademico.totalVinculosRecorte = contagens.vinculosRecorte;
    acervoAcademico.totalCatalogado = contagens.vinculos;
    acervoAcademico.obrasPorSituacao = contagens.obrasPorSituacao;
    acervoAcademico.obrasPorTipo = contagens.porTipo;
    acervoAcademico.obrasPrioridadeA = contagens.obrasPriA;
    acervoAcademico.obrasUsoNaoComercial = contagens.obrasNc;
    acervoAcademico.totalProntoTextoBase = contagens.pronto;
    acervoAcademico.totalComplementar = contagens.complementar;
    acervoAcademico.totalProntoComRestricao = contagens.restricao;
    acervoAcademico.totalConferirAntes = contagens.conferir;
    acervoAcademico.totalPrioridadeA = contagens.priA;
    acervoAcademico.totalUsoNaoComercial = contagens.nc;
    acervoAcademico.cidadesCatalogadas = totalRede;

    salvar('eixos-escola.json', eixosEscola);
    salvar('rede-parana.json', redeParana);
    salvar('leituras-cidades.json', leiturasCidades);
    salvar('acervo-academico.json', acervoAcademico);
    salvar('ficha-estudos.json', fichaEstudos);
  }

  return resumo;
}

function carregarListaJson(arquivos) {
  const out = [];
  for (const arq of arquivos) {
    const dado = JSON.parse(fs.readFileSync(arq, 'utf8'));
    if (Array.isArray(dado)) out.push(...dado);
    else if (dado && Array.isArray(dado.municipios)) out.push(...dado.municipios);
    else if (dado && typeof dado === 'object') out.push(dado);
  }
  return out;
}

function cli() {
  const args = process.argv.slice(2);
  const flag = (nome) => {
    const idx = args.indexOf(nome);
    return idx >= 0 ? args[idx + 1] : null;
  };
  const onda = flag('--onda');
  const dryRun = args.includes('--dry-run');
  const dataDir = flag('--data-dir') || 'src/data';
  const dataRef = flag('--data') || '';

  const baseOnda = onda ? path.join('trabalho', 'ondas', `onda-${onda}`) : flag('--onda-dir');
  if (!baseOnda) {
    console.error('Uso: node scripts/onda/integrar.mjs --onda <N> [--dry-run] [--data DD/MM/AAAA]');
    process.exit(1);
  }

  const entradasArquivos = fs.existsSync(baseOnda)
    ? fs.readdirSync(baseOnda).filter((f) => /^entrada_.*\.json$/.test(f)).sort().map((f) => path.join(baseOnda, f))
    : [];
  const agentsDir = path.join(baseOnda, 'agents');
  const agentsArquivos = fs.existsSync(agentsDir)
    ? fs.readdirSync(agentsDir).filter((f) => f.endsWith('.json')).sort().map((f) => path.join(agentsDir, f))
    : [];

  const terrPath = flag('--territorios') || 'src/data/territorios-oficiais.json';
  const territoriosOficiais = fs.existsSync(terrPath) ? JSON.parse(fs.readFileSync(terrPath, 'utf8')) : null;

  const rel = integrarOnda({
    dataDir,
    entradas: carregarListaJson(entradasArquivos),
    saidasAgentes: carregarListaJson(agentsArquivos),
    territoriosOficiais,
    dataReferencia: dataRef,
    dryRun,
    saidaGeradosPath: path.join(baseOnda, 'gerados.json'),
  });

  console.log(
    `Integração concluída (${dryRun ? 'dry-run' : 'gravado'}): ` +
      `${rel.entradasPrincipais.length} principais, ${rel.entradasRegionais.length} regionais, ` +
      `${rel.promovidas.length} promovidas, ${rel.recusadas.length} recusadas. ` +
      `Total rede: ${rel.totaisFinais.totalRede} cidades, ${rel.totaisFinais.obras} obras (${rel.totaisFinais.vinculos} vínculos).`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  cli();
}
