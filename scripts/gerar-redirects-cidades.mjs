// Sincroniza public/_redirects com 301 de toda cidade listada em docs/planejamento/dados/sem-pesquisa-suficiente.csv
// para /te-amo-parana/cidades-em-pesquisa/#<slug> (Plano 18, P18.2 — zero 404 para páginas que saíram da rede).
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cidadeSlug } from './bussola.mjs';
import { parseCsvLine } from './conferir-links.mjs';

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

  const regras = [
    '/roteiro/:id /te-amo-parana/passeios/:id/ 301',
    '/roteiro/:id/ /te-amo-parana/passeios/:id/ 301',
    ...slugsFora.flatMap((slug) => [
      `/cidade/${slug} /te-amo-parana/cidades-em-pesquisa/#${slug} 301`,
      `/cidade/${slug}/ /te-amo-parana/cidades-em-pesquisa/#${slug} 301`,
    ]),
  ];
  return { conteudo: regras.join('\n') + '\n', slugsFora };
}

const ehEntrypoint = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (ehEntrypoint) {
  const { conteudo, slugsFora } = gerarConteudoRedirects();
  writeFileSync('public/_redirects', conteudo, 'utf8');
  console.log(`public/_redirects atualizado com ${slugsFora.length} redirecionamentos 301 de municípios fora da rede.`);
}
