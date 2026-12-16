// Prepara 1 CSV em branco por cidade escolhida pelo Guilherme para a conferência total do piloto (Plano 17, P17.4).
// Inclui TODAS as fichas da cidade: pesquisas, IBGE/oficiais, lugares no mapa, festas e leitura da cidade.
// Formato compatível com a Regra 25 (colunas de conferência em branco para preenchimento pelo Claude).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cidadeSlug } from './bussola.mjs';
import { montarCandidatasPiloto } from './gerar-candidatas-piloto.mjs';

function csvCell(v) {
  const s = String(v ?? '').replace(/\r?\n/g, ' ').trim();
  return /[",]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

export const CABECALHO_CONFERENCIA_PILOTO = [
  'tarefa',
  'tipo_item',
  'cidade',
  'titulo',
  'fonte',
  'autoria',
  'ano',
  'instituicao',
  'pertinencia',
  'resumo',
  'leitura_cidade',
  'veredito',
  'observacao',
  'lido_em',
];

export function montarLinhasPilotoCidade(cidade, { dataDir = 'src/data' } = {}) {
  const ler = (nome) => JSON.parse(readFileSync(path.join(dataDir, `${nome}.json`), 'utf8'));
  const eixos = ler('eixos-escola');
  const atrativos = ler('atrativos');
  const detalhes = ler('atrativos-detalhes');
  const festasRaw = ler('festas');
  const festas = Array.isArray(festasRaw) ? festasRaw : festasRaw.festas || [];
  const leituras = ler('leituras-cidades');

  const linhas = [];

  // 1. Pesquisas e IBGE / fontes oficiais em eixos-escola.json
  for (const w of eixos.porCidade?.[cidade] || []) {
    const ehIbge = w.tipo === 'dado_oficial' || /\bibge\b/i.test(w.cr || '') || /ibge\.gov\.br/i.test(w.u || '');
    linhas.push([
      'P17.4',
      ehIbge ? 'ibge' : 'pesquisa',
      cidade,
      w.cr || w.pt || '',
      w.u || '',
      '', '', '', '', '', '', '', '', '',
    ]);
  }

  // 2. Lugares no mapa (atrativos.json + atrativos-detalhes.json)
  for (const a of atrativos.filter((x) => x.cidade === cidade)) {
    const det = detalhes[a.id] || {};
    const fonteUrl = a.linkOficial || (det.fontes || []).find((f) => f?.url)?.url || '';
    linhas.push([
      'P17.4',
      'lugar',
      cidade,
      `${a.nome} (${a.id}${a.modoLeitura ? ', modo leitura' : ''})`,
      fonteUrl,
      '', '', '', '', '', '', '', '', '',
    ]);
  }

  // 3. Festas da cidade
  for (const f of festas.filter((x) => x.cidade === cidade)) {
    linhas.push([
      'P17.4',
      'festa',
      cidade,
      `${f.nome} (${f.mes ? `mês ${f.mes}` : 'anual'})`,
      f.fonte?.url || f.pesquisa?.u || '',
      '', '', '', '', '', '', '', '', '',
    ]);
  }

  // 4. Leitura da cidade
  const l = leituras[cidade];
  if (l) {
    linhas.push([
      'P17.4',
      'leitura',
      cidade,
      `Leitura escolar de ${cidade}`,
      `https://ncs.org.br/te-amo-parana/cidade/${cidadeSlug(cidade)}/`,
      '', '', '', '', '', '', '', '', '',
    ]);
  }

  return linhas;
}

export const NOTA_CABECALHO_CANDIDATAS =
  '# aguarda escolha do Guilherme — planilha em branco pré-gerada para cidade candidata (P18.1 / P17.4)';

export function gerarCsvsConferenciaPiloto({
  cidades = [],
  dataDir = 'src/data',
  outDir = path.join('trabalho', 'qualidade', new Date().toISOString().slice(0, 10)),
  modoCandidatas = false,
} = {}) {
  mkdirSync(outDir, { recursive: true });
  const gerados = [];
  for (const cidade of cidades) {
    const linhas = montarLinhasPilotoCidade(cidade, { dataDir });
    const arq = path.join(outDir, `piloto-${cidadeSlug(cidade)}.csv`);
    const corpo = [
      ...(modoCandidatas ? [NOTA_CABECALHO_CANDIDATAS] : []),
      CABECALHO_CONFERENCIA_PILOTO.map(csvCell).join(','),
      ...linhas.map((r) => r.map(csvCell).join(',')),
    ].join('\n') + '\n';
    writeFileSync(arq, corpo, 'utf8');
    gerados.push({ cidade, arquivo: arq, itens: linhas.length });
  }
  return gerados;
}

const ehEntrypoint = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (ehEntrypoint) {
  const args = process.argv.slice(2);
  const modoCandidatas = args.includes('--candidatas');
  const iCid = args.indexOf('--cidades');
  const iArq = args.indexOf('--arquivo');
  const iOut = args.indexOf('--out-dir');
  let cidades = [];
  if (modoCandidatas) {
    cidades = montarCandidatasPiloto().map((c) => c.municipio);
  } else if (iCid >= 0 && args[iCid + 1]) {
    cidades = args[iCid + 1].split(',').map((s) => s.trim()).filter(Boolean);
  } else if (iArq >= 0 && args[iArq + 1] && existsSync(args[iArq + 1])) {
    const raw = JSON.parse(readFileSync(args[iArq + 1], 'utf8'));
    cidades = Array.isArray(raw) ? raw : raw.cidades || [];
  }
  if (cidades.length === 0) {
    console.error('Uso: node scripts/preparar-conferencia-piloto.mjs --candidatas | --cidades "Rolândia,Cambé" [--out-dir dir]');
    process.exit(1);
  }
  const outDirFinal =
    iOut >= 0 && args[iOut + 1]
      ? args[iOut + 1]
      : modoCandidatas
        ? path.join('trabalho', 'piloto', 'candidatas')
        : undefined;
  const res = gerarCsvsConferenciaPiloto({
    cidades,
    outDir: outDirFinal,
    modoCandidatas,
  });
  for (const g of res) {
    console.log(`${g.cidade}: ${g.itens} fichas -> ${g.arquivo}`);
  }
}
