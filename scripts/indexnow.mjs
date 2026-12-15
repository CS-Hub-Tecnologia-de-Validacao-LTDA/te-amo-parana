// Notifica o IndexNow (Bing, Yandex, Seznam, Naver) com todas as URLs canônicas do sitemap.xml (suporta sitemapindex).
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HOST = 'ncs.org.br';
const PREFIXO = `https://${HOST}/te-amo-parana/`;
const KEY = 'ncs20261129a7f4e91c3b82d506f0e1b';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const LOTE_MAX = 10_000;

function extrairLocs(xml) {
  return [...xml.matchAll(/<loc>(https:\/\/ncs\.org\.br\/te-amo-parana\/[^<]*)<\/loc>/g)].map((m) => m[1]);
}

export function coletarUrlsSitemap(outDir = 'dist') {
  const raizPath = path.join(outDir, 'sitemap.xml');
  if (!existsSync(raizPath)) return [];
  const xml = readFileSync(raizPath, 'utf8');
  const unicas = new Set();

  if (xml.includes('<sitemapindex')) {
    for (const subUrl of extrairLocs(xml)) {
      if (!subUrl.endsWith('.xml')) continue;
      const rel = subUrl.slice(PREFIXO.length);
      const subPath = path.join(outDir, rel);
      if (!existsSync(subPath)) continue;
      const subXml = readFileSync(subPath, 'utf8');
      for (const loc of extrairLocs(subXml)) {
        if (!loc.endsWith('.xml')) unicas.add(loc);
      }
    }
  } else {
    for (const loc of extrairLocs(xml)) {
      if (!loc.endsWith('.xml')) unicas.add(loc);
    }
  }

  return [...unicas];
}

async function enviarIndexNow() {
  const urlList = coletarUrlsSitemap('dist');
  if (urlList.length === 0) {
    console.error('Nenhuma URL HTML encontrada em dist/sitemap.xml. Execute pnpm build antes.');
    process.exit(1);
  }

  for (let i = 0; i < urlList.length; i += LOTE_MAX) {
    const lote = urlList.slice(i, i + LOTE_MAX);
    const payload = { host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList: lote };
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload),
    });

    console.log(`IndexNow Te Amo Paraná: HTTP ${res.status} (${lote.length} URLs enviadas)`);
    if (!res.ok && res.status !== 202) {
      console.error(await res.text());
      process.exit(1);
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await enviarIndexNow();
}
