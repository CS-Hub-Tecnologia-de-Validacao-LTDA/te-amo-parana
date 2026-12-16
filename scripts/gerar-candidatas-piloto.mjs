// Gera docs/piloto/cidades-candidatas.md (Plano 17, P17.3).
// Lista até 15 cidades principais que cumprem D21 (>= 2 pesquisas próprias pronto pertinencia: lugar),
// priorizando o NRE de Londrina e NREs vizinhos. NÃO escolhe: a escolha de 5 a 10 cidades é do Guilherme (Regra 23).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCsvLine } from './conferir-links.mjs';

export const NRES_PRIORITARIOS_PILOTO = [
  'Londrina',
  'Apucarana',
  'Cornélio Procópio',
  'Maringá',
  'Ibaiti',
  'Telêmaco Borba',
];

const RE_DOMINIO_BARREIRA =
  /oasisbr\.ibict\.br|bdtd\.ibict\.br|seer\.assis\.unesp\.br|revistas\.ucpel\.edu\.br|dialnet\.unirioja\.es|museu\.sjp\.pr\.gov\.br/i;

export function medirPalavrasPorFraseTexto(texto) {
  const limpo = String(texto || '').replace(/\s+/g, ' ').trim();
  if (!limpo) return { frases: 0, palavras: 0, media: 0 };
  const frases = limpo.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  const palavras = frases.reduce((acc, f) => acc + f.split(/\s+/).filter(Boolean).length, 0);
  return { frases: frases.length, palavras, media: Number((palavras / frases.length).toFixed(1)) };
}

function encontrarUltimoMapaFontes(baseDir = 'trabalho/qualidade') {
  if (!existsSync(baseDir)) return null;
  const dias = readdirSync(baseDir).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
  for (let i = dias.length - 1; i >= 0; i--) {
    const p = path.join(baseDir, dias[i], 'fontes-acesso.csv');
    if (existsSync(p)) return p;
  }
  return null;
}

function carregarMapaFontesCsv(csvPath) {
  const mapa = new Map();
  if (!csvPath || !existsSync(csvPath)) return mapa;
  const linhas = readFileSync(csvPath, 'utf8').replace(/\r/g, '').split('\n').filter((l) => l.trim());
  for (const l of linhas.slice(1)) {
    const cols = parseCsvLine(l);
    const url = (cols[0] || '').trim();
    const classe = (cols[3] || '').trim();
    if (url && classe) mapa.set(url, classe);
  }
  return mapa;
}

export function montarCandidatasPiloto({
  dataDir = 'src/data',
  limite = 15,
  fontesAcessoPath = undefined,
} = {}) {
  const ler = (nome) => JSON.parse(readFileSync(path.join(dataDir, `${nome}.json`), 'utf8'));
  const rede = ler('rede-parana');
  const eixos = ler('eixos-escola');
  const nreMap = ler('nre-municipios').municipios || {};
  const atrativos = ler('atrativos');
  const detalhes = ler('atrativos-detalhes');
  const festas = ler('festas');
  const leituras = ler('leituras-cidades');
  const caminhoMapa = fontesAcessoPath === undefined ? encontrarUltimoMapaFontes() : fontesAcessoPath;
  const mapaFontes = carregarMapaFontesCsv(caminhoMapa);

  const mapaPorCidade = new Map();
  const urlsLugaresPorCidade = new Map();
  for (const a of atrativos) {
    if (!a.modoLeitura && Array.isArray(a.coords)) {
      mapaPorCidade.set(a.cidade, (mapaPorCidade.get(a.cidade) || 0) + 1);
    }
    if (!urlsLugaresPorCidade.has(a.cidade)) urlsLugaresPorCidade.set(a.cidade, new Set());
    if (a.linkOficial) urlsLugaresPorCidade.get(a.cidade).add(a.linkOficial);
    for (const f of detalhes[a.id]?.fontes || []) {
      if (f?.url) urlsLugaresPorCidade.get(a.cidade).add(f.url);
    }
  }
  const festasPorCidade = new Map();
  const urlsFestasPorCidade = new Map();
  const listaFestas = Array.isArray(festas) ? festas : festas.festas || [];
  for (const f of listaFestas) {
    festasPorCidade.set(f.cidade, (festasPorCidade.get(f.cidade) || 0) + 1);
    if (!urlsFestasPorCidade.has(f.cidade)) urlsFestasPorCidade.set(f.cidade, new Set());
    if (f?.fonte?.url) urlsFestasPorCidade.get(f.cidade).add(f.fonte.url);
    if (f?.pesquisa?.u) urlsFestasPorCidade.get(f.cidade).add(f.pesquisa.u);
  }

  const prioridadeNre = new Map(NRES_PRIORITARIOS_PILOTO.map((n, idx) => [n, idx]));
  const candidatas = [];

  for (const c of rede.cidades || []) {
    if (c.nivel === 'regional') continue;
    const nreLimpo = String(nreMap[c.nome]?.nre || '').replace(/^NRE\s+/i, '').trim();
    if (!prioridadeNre.has(nreLimpo)) continue;

    const ws = eixos.porCidade?.[c.nome] || [];
    const prontos = ws.filter((w) => w.s === 'pronto');
    const pesqPropriasLugar = prontos.filter(
      (w) => w.tipo === 'pesquisa' && w.escopo === 'municipio' && w.pertinencia === 'lugar',
    );
    if (pesqPropriasLugar.length < 2) continue;

    const qtdPesquisas = ws.filter((w) => w.tipo === 'pesquisa').length;
    const qtdIbge = ws.filter((w) => w.tipo === 'dado_oficial' && (/\bibge\b/i.test(w.cr || '') || /ibge\.gov\.br/i.test(w.u || ''))).length;
    const qtdOutrasRefs = ws.length - qtdPesquisas - qtdIbge;

    const urlsCidade = new Set([
      ...ws.map((w) => w.u).filter((u) => typeof u === 'string' && /^https:\/\//.test(u)),
      ...(urlsLugaresPorCidade.get(c.nome) || []),
      ...(urlsFestasPorCidade.get(c.nome) || []),
    ]);

    let fontesAbertas = 0;
    let fontesComBarreiraMapa = 0;
    let fontesQuebradasMapa = 0;
    let temMapaMedido = false;
    for (const u of urlsCidade) {
      const cls = mapaFontes.get(u);
      if (cls) {
        temMapaMedido = true;
        if (cls === 'abre' || cls === 'redireciona') fontesAbertas++;
        else if (cls === 'quebrado') fontesQuebradasMapa++;
        else fontesComBarreiraMapa++;
      }
    }

    const barreirasHeur = prontos.filter((w) => RE_DOMINIO_BARREIRA.test(String(w.u || '')));
    const qtdBarreiras = temMapaMedido ? fontesComBarreiraMapa + fontesQuebradasMapa : barreirasHeur.length;
    const lugaresMapa = mapaPorCidade.get(c.nome) || 0;
    const nFestas = festasPorCidade.get(c.nome) || 0;
    const leituraObj = leituras[c.nome];
    const textoLeitura = typeof leituraObj === 'string' ? leituraObj : (leituraObj?.texto || '');
    const temLeitura = textoLeitura ? 1 : 0;
    const leg = medirPalavrasPorFraseTexto(textoLeitura);

    candidatas.push({
      municipio: c.nome,
      nre: nreLimpo,
      prioridadeNre: prioridadeNre.get(nreLimpo),
      eixo: c.eixo,
      territorio: c.territorio,
      pesquisasPropriasLugar: pesqPropriasLugar.length,
      qtdPesquisas,
      qtdIbge,
      qtdOutrasRefs,
      totalReferencias: ws.length,
      totalFichasCidade: ws.length + lugaresMapa + nFestas + temLeitura,
      lugaresMapa,
      festas: nFestas,
      leitura: temLeitura,
      fontesTotais: urlsCidade.size,
      fontesAbertas: temMapaMedido ? fontesAbertas : urlsCidade.size - barreirasHeur.length,
      temMapaMedido,
      semBarreiraConhecida: qtdBarreiras === 0,
      qtdBarreiras,
      palavrasPorFraseAtual: leg.media,
    });
  }

  candidatas.sort(
    (a, b) =>
      a.prioridadeNre - b.prioridadeNre ||
      Number(b.semBarreiraConhecida) - Number(a.semBarreiraConhecida) ||
      Number(b.lugaresMapa > 0) - Number(a.lugaresMapa > 0) ||
      b.pesquisasPropriasLugar - a.pesquisasPropriasLugar ||
      a.totalFichasCidade - b.totalFichasCidade ||
      a.municipio.localeCompare(b.municipio, 'pt-BR'),
  );

  return candidatas.slice(0, limite);
}

export function renderizarMarkdownCandidatas(candidatas, { dataIso = new Date().toISOString().slice(0, 10) } = {}) {
  const linhas = [
    '# Cidades candidatas ao piloto escolar (Plano 17 · P17.3 / Plano 18 · P18.1)',
    '',
    `Gerado automaticamente por \`node scripts/gerar-candidatas-piloto.mjs\` em ${dataIso}.`,
    '',
    '> **Decisão pendente (Regra 23):** esta lista **não escolhe** as cidades do piloto. A seleção final de **5 a 10 municípios** cabe ao **Guilherme**, antes do início da conferência integral (P17.4). Nenhum texto do site ou do repositório trata estas cidades como definidas para o piloto.',
    '',
    '## Critérios aplicados pelo script',
    '',
    '1. **Critério único D21 (obrigatório):** município no nível `principal` com **2 ou mais pesquisas próprias `pronto` com `pertinencia: "lugar"`** (sem contar IBGE, dado oficial, pesquisa regional nem `coleta`).',
    `2. **Prioridade geográfica:** NRE de Londrina primeiro, seguido pelos NREs vizinhos (${NRES_PRIORITARIOS_PILOTO.slice(1).join(', ')}).`,
    '3. **Abertura das fontes:** cruza 100% das URLs de cada município com o mapa real de fontes (`trabalho/qualidade/<data>/fontes-acesso.csv`, Regra 18), dando preferência na ordenação a municípios cujas fontes abrem sem barreira.',
    '4. **Inventário por tipo de ficha:** discrimina pesquisas (e quantas são próprias `lugar`), IBGE, outras referências, lugares no mapa, festas e leitura escolar, além da média atual de palavras por frase da leitura.',
    '',
    `## Lista de até ${candidatas.length} candidatas`,
    '',
    '| # | Município | NRE | Eixo | Pesq. próprias (`lugar`) | Fichas por tipo (pesq / IBGE / outras / mapa / festa / leitura) | Total de fichas | Fontes que abrem sem barreira | Média atual (pal./frase) |',
    '|---:|---|---|---:|---:|---|---:|---|---:|',
    ...candidatas.map(
      (c, i) =>
        `| ${i + 1} | **${c.municipio}** | ${c.nre} | ${c.eixo} | ${c.pesquisasPropriasLugar} | ${c.qtdPesquisas} / ${c.qtdIbge} / ${c.qtdOutrasRefs} / ${c.lugaresMapa} / ${c.festas} / ${c.leitura} | ${c.totalFichasCidade} | ${c.fontesAbertas}/${c.fontesTotais}${c.qtdBarreiras > 0 ? ` (${c.qtdBarreiras} com barreira/erro)` : ''} | ${c.palavrasPorFraseAtual} |`,
    ),
    '',
    '## Próximo passo após decisão do Guilherme',
    '',
    'As planilhas em branco pré-geradas para cada candidata já estão em `trabalho/piloto/candidatas/` (com cabeçalho indicando que aguardam a decisão do Guilherme). Assim que o Guilherme indicar de 5 a 10 municípios, basta copiar os arquivos correspondentes para a pasta de conferência da P17.4 ou executar `node scripts/preparar-conferencia-piloto.mjs --cidades "<lista>"`.',
    '',
  ];
  return linhas.join('\n');
}

const ehEntrypoint = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (ehEntrypoint) {
  const outIdx = process.argv.indexOf('--out');
  const outPath = outIdx >= 0 && process.argv[outIdx + 1] ? process.argv[outIdx + 1] : 'docs/piloto/cidades-candidatas.md';
  const candidatas = montarCandidatasPiloto();
  const md = renderizarMarkdownCandidatas(candidatas);
  mkdirSync(path.dirname(outPath), { recursive: true });
  writeFileSync(outPath, md, 'utf8');
  console.log(`Geradas ${candidatas.length} cidades candidatas em ${outPath}`);
}
