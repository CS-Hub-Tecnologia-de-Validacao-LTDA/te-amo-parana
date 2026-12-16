// Gera docs/piloto/cidades-candidatas.md (Plano 17, P17.3).
// Lista até 15 cidades principais que cumprem D21 (>= 2 pesquisas próprias pronto pertinencia: lugar),
// priorizando o NRE de Londrina e NREs vizinhos. NÃO escolhe: a escolha de 5 a 10 cidades é do Guilherme (Regra 23).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

export function montarCandidatasPiloto({ dataDir = 'src/data', limite = 15 } = {}) {
  const ler = (nome) => JSON.parse(readFileSync(path.join(dataDir, `${nome}.json`), 'utf8'));
  const rede = ler('rede-parana');
  const eixos = ler('eixos-escola');
  const nreMap = ler('nre-municipios').municipios || {};
  const atrativos = ler('atrativos');
  const festas = ler('festas');
  const leituras = ler('leituras-cidades');

  const mapaPorCidade = new Map();
  for (const a of atrativos) {
    if (!a.modoLeitura && Array.isArray(a.coords)) {
      mapaPorCidade.set(a.cidade, (mapaPorCidade.get(a.cidade) || 0) + 1);
    }
  }
  const festasPorCidade = new Map();
  const listaFestas = Array.isArray(festas) ? festas : festas.festas || [];
  for (const f of listaFestas) {
    festasPorCidade.set(f.cidade, (festasPorCidade.get(f.cidade) || 0) + 1);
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

    const barreiras = prontos.filter((w) => RE_DOMINIO_BARREIRA.test(String(w.u || '')));
    const lugaresMapa = mapaPorCidade.get(c.nome) || 0;
    const nFestas = festasPorCidade.get(c.nome) || 0;
    const leituraObj = leituras[c.nome];
    const textoLeitura = typeof leituraObj === 'string' ? leituraObj : (leituraObj?.texto || '');
    const leg = medirPalavrasPorFraseTexto(textoLeitura);

    candidatas.push({
      municipio: c.nome,
      nre: nreLimpo,
      prioridadeNre: prioridadeNre.get(nreLimpo),
      eixo: c.eixo,
      territorio: c.territorio,
      pesquisasPropriasLugar: pesqPropriasLugar.length,
      totalReferencias: ws.length,
      totalFichasCidade: ws.length + lugaresMapa + nFestas + (textoLeitura ? 1 : 0),
      lugaresMapa,
      festas: nFestas,
      semBarreiraConhecida: barreiras.length === 0,
      qtdBarreiras: barreiras.length,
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
    '# Cidades candidatas ao piloto escolar (Plano 17 · P17.3)',
    '',
    `Gerado automaticamente por \`node scripts/gerar-candidatas-piloto.mjs\` em ${dataIso}.`,
    '',
    '> **Decisão pendente (Regra 23):** esta lista **não escolhe** as cidades do piloto. A seleção final de **5 a 10 municípios** cabe ao **Guilherme**, antes do início da conferência integral (P17.4).',
    '',
    '## Critérios aplicados pelo script',
    '',
    '1. **Critério único D21 (obrigatório):** município no nível `principal` com **2 ou mais pesquisas próprias `pronto` com `pertinencia: "lugar"`** (sem contar IBGE, dado oficial, pesquisa regional nem `coleta`).',
    `2. **Prioridade geográfica:** NRE de Londrina primeiro, seguido pelos NREs vizinhos (${NRES_PRIORITARIOS_PILOTO.slice(1).join(', ')}).`,
    '3. **Abertura das fontes:** preferência na ordenação a municípios cujas fontes `pronto` não dependem de agregadores ou domínios com barreira conhecida (Regra 18).',
    '4. **Presença no mapa e volume conferível:** exibe se há lugares mapeados (`atrativos.json`) e o total de fichas da cidade (referências + lugares no mapa + festas + leitura) para estimar o esforço da conferência integral em P17.4.',
    '',
    `## Lista de até ${candidatas.length} candidatas`,
    '',
    '| # | Município | NRE | Eixo | Pesquisas próprias (`lugar`) | Total de fichas (refs + mapa + festas + leitura) | Lugar no mapa? | Fontes sem barreira conhecida? | Média atual (pal./frase) |',
    '|---:|---|---|---:|---:|---:|---|---|---:|',
    ...candidatas.map(
      (c, i) =>
        `| ${i + 1} | **${c.municipio}** | ${c.nre} | ${c.eixo} | ${c.pesquisasPropriasLugar} | ${c.totalFichasCidade} (${c.totalReferencias} + ${c.lugaresMapa} + ${c.festas} + 1) | ${c.lugaresMapa > 0 ? `Sim (${c.lugaresMapa})` : 'Não'} | ${c.semBarreiraConhecida ? 'Sim' : `Não (${c.qtdBarreiras} com barreira)`} | ${c.palavrasPorFraseAtual} |`,
    ),
    '',
    '## Próximo passo após escolha do Guilherme',
    '',
    'Com as 5 a 10 cidades definidas, rodar `node scripts/preparar-conferencia-piloto.mjs --cidades "<lista>"` para gerar 1 CSV em branco por cidade (P17.4) destinado à leitura integral na fonte pelo Claude.',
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
