// Sincroniza public/_redirects (<= 100 regras, limite do Cloudflare Pages) e functions/cidades-em-pesquisa-slugs.js
// com 301 de toda cidade listada em docs/planejamento/dados/sem-pesquisa-suficiente.csv
// para /te-amo-parana/cidades-em-pesquisa/#<slug> (Plano 18, P18.2 — zero 404 para páginas que saíram da rede).
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cidadeSlug } from './bussola.mjs';
import { parseCsvLine } from './conferir-links.mjs';

export const LIMITE_REGRAS_CF_PAGES = 100;

export function gerarConteudoRedirects({
  dataDir = 'src/data',
  semPesquisaPath = 'docs/planejamento/dados/sem-pesquisa-suficiente.csv',
} = {}) {
  const rede = JSON.parse(readFileSync(path.join(dataDir, 'rede-parana.json'), 'utf8'));
  const naRedeSlugs = new Set((rede.cidades || []).map((c) => cidadeSlug(c.nome)));

  const linhasCsv = readFileSync(semPesquisaPath, 'utf8')
    .replace(/\r/g, '')
    .split('\n')
    .filter((l) => l.trim())
    .slice(1);

  const slugsFora = [];
  const vistos = new Set();
  for (const l of linhasCsv) {
    const mun = (parseCsvLine(l)[0] || '').trim();
    if (!mun) continue;
    const slug = cidadeSlug(mun);
    if (!slug || vistos.has(slug) || naRedeSlugs.has(slug)) continue;
    vistos.add(slug);
    slugsFora.push(slug);
  }
  slugsFora.sort();

  // Cloudflare Pages aplica no máximo 100 regras dinâmicas/com fragmento em _redirects.
  // Mantemos 1 regra canônica por cidade (/cidade/<slug>/) em _redirects (<= 100 linhas)
  // e cobrimos ambas as formas (/cidade/<slug> e /cidade/<slug>/, sem limite de volume) em functions/_middleware.js.
  const regrasBase = [
    '/roteiro/:id /te-amo-parana/passeios/:id/ 301',
    '/roteiro/:id/ /te-amo-parana/passeios/:id/ 301',
  ];
  const regrasCidades = slugsFora
    .slice(0, LIMITE_REGRAS_CF_PAGES - regrasBase.length)
    .map((slug) => `/cidade/${slug}/ /te-amo-parana/cidades-em-pesquisa/#${slug} 301`);

  const regras = [...regrasBase, ...regrasCidades];
  const moduloMiddleware =
    '// Gerado por scripts/gerar-redirects-cidades.mjs — não editar à mão.\n' +
    `export const CIDADES_EM_PESQUISA_SLUGS = new Set(${JSON.stringify(slugsFora, null, 2)});\n`;

  return { conteudo: regras.join('\n') + '\n', moduloMiddleware, slugsFora, totalRegras: regras.length };
}

const ehEntrypoint = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (ehEntrypoint) {
  const { conteudo, moduloMiddleware, slugsFora, totalRegras } = gerarConteudoRedirects();
  writeFileSync('public/_redirects', conteudo, 'utf8');
  writeFileSync('functions/cidades-em-pesquisa-slugs.js', moduloMiddleware, 'utf8');
  console.log(
    `public/_redirects (${totalRegras} regras <= ${LIMITE_REGRAS_CF_PAGES}) e functions/cidades-em-pesquisa-slugs.js (${slugsFora.length} municípios) atualizados.`,
  );
}
