// Gerador de sitemap.xml (simples <= 300 cidades; índice particionado por tipo > 300 cidades — Frente 10, passo 9).
import { writeFileSync } from 'node:fs';

function blocoUrlset(dominio, paths, lastmod) {
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    paths.map((k) => `  <url><loc>${dominio}${k}</loc><lastmod>${lastmod}</lastmod></url>`).join('\n') +
    '\n</urlset>\n'
  );
}

export function classificarRotasSitemap(paths) {
  const grupos = {
    cidades: [],
    lugares: [],
    rotas: [],
    eixos: [],
    idiomas: [],
    geral: [],
  };
  for (const p of paths) {
    if (p.startsWith('/en/') || p.startsWith('/es/')) grupos.idiomas.push(p);
    else if (p.startsWith('/cidade/') || p.startsWith('/bussola/')) grupos.cidades.push(p);
    else if (p.startsWith('/lugar/')) grupos.lugares.push(p);
    else if (p.startsWith('/passeios/') || p.startsWith('/viagem/')) grupos.rotas.push(p);
    else if (p.startsWith('/eixo/') || p.startsWith('/territorio/')) grupos.eixos.push(p);
    else grupos.geral.push(p);
  }
  return grupos;
}

export function gerarSitemaps({ dominio, indexaveis, lastmod, totalCidades, outDir = 'dist' }) {
  const lista = [...indexaveis];
  if (totalCidades <= 300) {
    writeFileSync(`${outDir}/sitemap.xml`, blocoUrlset(dominio, lista, lastmod));
    return { particionado: false, arquivos: ['sitemap.xml'], totalUrls: lista.length };
  }

  const grupos = classificarRotasSitemap(lista);
  const arquivos = [];
  for (const [nome, paths] of Object.entries(grupos)) {
    if (paths.length === 0) continue;
    const arq = `sitemap-${nome}.xml`;
    writeFileSync(`${outDir}/${arq}`, blocoUrlset(dominio, paths, lastmod));
    arquivos.push(arq);
  }
  const indexXml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    arquivos.map((arq) => `  <sitemap><loc>${dominio}/${arq}</loc><lastmod>${lastmod}</lastmod></sitemap>`).join('\n') +
    '\n</sitemapindex>\n';
  writeFileSync(`${outDir}/sitemap.xml`, indexXml);
  return { particionado: true, arquivos, totalUrls: lista.length };
}
