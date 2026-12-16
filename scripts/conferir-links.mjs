// Checagem leve de links de fonte em src/data/ (Frente 12, passo 7).
// Roda à mão ou em rotina mensal — NUNCA no CI (não depende de terceiros no build).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PAUSA_MS = 350;
const TIMEOUT_MS = 10000;
const USER_AGENT = 'TeAmoParanaLinkCheck/1.0 (+https://ncs.org.br/te-amo-parana/)';

const CAMPOS_URL = new Set([
  'u',
  'url',
  'linkOficial',
  'origem',
  'licencaUrl',
  'panoramaUrl',
  'panoramaUrlMobile',
  'panoramaUrlFallback',
  'origemUrl',
  'linkTeAmoLondrina',
]);

export function coletarLinks(dataDir) {
  const encontrados = new Map();

  function walk(val, arq, trilha) {
    if (Array.isArray(val)) val.forEach((v, i) => walk(v, arq, `${trilha}[${i}]`));
    else if (val && typeof val === 'object') {
      for (const [k, v] of Object.entries(val)) {
        const ehCampoUrl = CAMPOS_URL.has(k) || (k === 'fonte' && typeof v === 'string');
        if (ehCampoUrl && typeof v === 'string' && /^https:\/\//.test(v)) {
          if (!encontrados.has(v)) encontrados.set(v, []);
          encontrados.get(v).push(`${arq}:${trilha}.${k}`);
        }
        walk(v, arq, `${trilha}.${k}`);
      }
    }
  }

  function scan(dir, pref = '') {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const rel = pref ? `${pref}/${e.name}` : e.name;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) scan(full, rel);
      else if (e.name.endsWith('.json')) walk(JSON.parse(fs.readFileSync(full, 'utf8')), rel, '$');
    }
  }
  scan(dataDir);
  return encontrados;
}

export async function testarUrl(url, fetchImpl = fetch) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), TIMEOUT_MS);
  try {
    let res = await fetchImpl(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: ac.signal,
      headers: { 'User-Agent': USER_AGENT },
    });
    if (res.status === 405 || res.status === 403 || res.status === 501) {
      await res.body?.cancel?.().catch(() => {});
      res = await fetchImpl(url, {
        method: 'GET',
        redirect: 'follow',
        signal: ac.signal,
        headers: { 'User-Agent': USER_AGENT, Range: 'bytes=0-0' },
      });
      if (res.status === 416) {
        await res.body?.cancel?.().catch(() => {});
        res = await fetchImpl(url, {
          method: 'GET',
          redirect: 'follow',
          signal: ac.signal,
          headers: { 'User-Agent': USER_AGENT },
        });
      }
    }
    await res.body?.cancel?.().catch(() => {});
    return { ok: res.status >= 200 && res.status < 400, status: res.status, erro: '' };
  } catch (err) {
    return { ok: false, status: 0, erro: err instanceof Error ? err.message : String(err) };
  } finally {
    clearTimeout(timer);
  }
}

export function csvCell(s) {
  const str = String(s ?? '');
  return /[",\r\n]/.test(str) ? `"${str.replaceAll('"', '""')}"` : str;
}

export function parseCsvLine(linha) {
  const cols = [];
  let cur = '';
  let emAspas = false;
  for (let i = 0; i < linha.length; i++) {
    const ch = linha[i];
    if (ch === '"') {
      if (emAspas && linha[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        emAspas = !emAspas;
      }
    } else if (ch === ',' && !emAspas) {
      cols.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  cols.push(cur);
  return cols;
}

export function carregarFalhasAnteriores(outDir, hojeNome) {
  if (!fs.existsSync(outDir)) return new Set();
  const anteriores = fs
    .readdirSync(outDir)
    .filter((f) => /^\d{4}-\d{2}-\d{2}\.csv$/.test(f) && f !== hojeNome)
    .sort();
  const ultimo = anteriores.at(-1);
  if (!ultimo) return new Set();
  const linhas = fs.readFileSync(path.join(outDir, ultimo), 'utf8').split(/\r?\n/).slice(1);
  const urls = new Set();
  for (const l of linhas) {
    if (!l.trim()) continue;
    const primeira = parseCsvLine(l)[0]?.trim() || '';
    if (/^https:\/\//.test(primeira)) urls.add(primeira);
  }
  return urls;
}

export function intercalarPorHost(entries) {
  const filas = new Map();
  for (const par of entries) {
    let host = 'desconhecido';
    try {
      host = new URL(par[0]).hostname.toLowerCase();
    } catch {
      // mantém bucket padrão
    }
    if (!filas.has(host)) filas.set(host, []);
    filas.get(host).push(par);
  }
  const hosts = [...filas.keys()].sort();
  const saida = [];
  let adicionou = true;
  while (adicionou) {
    adicionou = false;
    for (const h of hosts) {
      const f = filas.get(h);
      if (f && f.length > 0) {
        saida.push(f.shift());
        adicionou = true;
      }
    }
  }
  return saida;
}

async function main() {
  const args = process.argv.slice(2);
  const limiteArg = args.indexOf('--limite');
  const limite = limiteArg >= 0 ? Number(args[limiteArg + 1]) : Infinity;

  const links = coletarLinks('src/data');
  const lista = intercalarPorHost([...links.entries()]).slice(0, limite);
  const hoje = new Date().toISOString().slice(0, 10);
  const outDir = path.join('trabalho', 'links');
  fs.mkdirSync(outDir, { recursive: true });
  const hojeNome = `${hoje}.csv`;
  const falhasAnteriores = carregarFalhasAnteriores(outDir, hojeNome);

  const falhas = [];
  let okCount = 0;

  for (let i = 0; i < lista.length; i++) {
    const [url, origens] = lista[i];
    const r = await testarUrl(url);
    if (r.ok) {
      okCount++;
    } else {
      falhas.push({
        url,
        status: r.status,
        erro: r.erro,
        reincidente: falhasAnteriores.has(url) ? 'sim' : 'nao',
        origens: origens.slice(0, 3).join(' | '),
      });
    }
    if (i + 1 < lista.length) {
      await new Promise((resolve) => setTimeout(resolve, PAUSA_MS));
    }
  }

  const linhasCsv = [
    'url,status,erro,reincidente_2x,origens',
    ...falhas.map((f) => [f.url, f.status, f.erro, f.reincidente, f.origens].map(csvCell).join(',')),
  ];
  const outPath = path.join(outDir, hojeNome);
  fs.writeFileSync(outPath, linhasCsv.join('\n') + '\n', 'utf8');

  const taxa = lista.length ? ((falhas.length / lista.length) * 100).toFixed(2) : '0.00';
  console.log(`Links conferidos: ${lista.length} (${okCount} ok, ${falhas.length} falhas = ${taxa}%). Relatório em ${outPath}`);
}

const ehEntrypoint = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (ehEntrypoint) main();
