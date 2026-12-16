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

export function coletarFontesMapa(dataDir = 'src/data') {
  const mapa = new Map();
  const add = (url, cidade) => {
    const u = String(url || '').trim();
    if (!/^https:\/\//.test(u)) return;
    if (!mapa.has(u)) mapa.set(u, new Set());
    if (cidade) mapa.get(u).add(cidade);
  };

  // 1. eixos-escola.json (porCidade e porRecorte)
  const eixos = JSON.parse(fs.readFileSync(path.join(dataDir, 'eixos-escola.json'), 'utf8'));
  for (const [cidade, lista] of Object.entries(eixos.porCidade || {})) {
    for (const it of lista || []) add(it.u, cidade);
  }
  for (const [rec, dados] of Object.entries(eixos.porRecorte || {})) {
    const cids = Array.isArray(dados?.cidadesCitadas) && dados.cidadesCitadas.length ? dados.cidadesCitadas : [rec];
    for (const it of dados?.itens || []) {
      for (const c of cids) add(it.u, c);
    }
  }

  // 2. atrativos.json + atrativos-detalhes.json
  const atrativos = JSON.parse(fs.readFileSync(path.join(dataDir, 'atrativos.json'), 'utf8'));
  const cidadePorId = new Map();
  for (const a of atrativos) {
    cidadePorId.set(a.id, a.cidade || '');
    add(a.linkOficial, a.cidade);
    add(a.linkTeAmoLondrina, a.cidade);
  }
  const detalhes = JSON.parse(fs.readFileSync(path.join(dataDir, 'atrativos-detalhes.json'), 'utf8'));
  for (const [id, det] of Object.entries(detalhes || {})) {
    const cid = cidadePorId.get(id) || id;
    for (const f of det?.fontes || []) add(f?.url, cid);
    if (typeof det?.acessibilidade === 'object' && det.acessibilidade?.url) add(det.acessibilidade.url, cid);
  }

  // 3. festas.json
  const festasRaw = JSON.parse(fs.readFileSync(path.join(dataDir, 'festas.json'), 'utf8'));
  const festas = Array.isArray(festasRaw) ? festasRaw : festasRaw.festas || [];
  for (const f of festas) {
    add(f?.fonte?.url, f.cidade);
    add(f?.pesquisa?.u, f.cidade);
    add(f?.edicao?.fonte, f.cidade);
  }

  return mapa;
}

const RE_ANTIBOT_CORPO =
  /just a moment\.\.\.|cf-browser-verification|challenges\.cloudflare\.com|anubis|making sure you['’]?re not a bot|checking your browser|enable javascript and cookies|captcha|hcaptcha|recaptcha|turnstile/i;

export function classificarAcessoFonte({ status = 0, redirected = false, urlOriginal = '', urlFinal = '', erro = '', amostraCorpo = '' }) {
  if (status === 401 || status === 403 || status === 406 || status === 429 || status === 503) return 'barreira';
  if (status === 404 || status === 410 || status === 500 || status === 502 || status === 504) return 'quebrado';
  if (status >= 200 && status < 300) {
    if (RE_ANTIBOT_CORPO.test(amostraCorpo || '')) return 'barreira';
    const norm = (u) => String(u || '').trim().replace(/^http:\/\//i, 'https://').replace(/\/+$/, '');
    if (redirected && urlFinal && norm(urlFinal) !== norm(urlOriginal)) return 'redireciona';
    return 'abre';
  }
  if (status >= 300 && status < 400) return 'redireciona';
  if (/ENOTFOUND|EAI_NONAME|DNS/i.test(erro || '')) return 'quebrado';
  return 'barreira';
}

export async function testarUrlMapa(url, fetchImpl = fetch) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), TIMEOUT_MS);
  try {
    let res = await fetchImpl(url, {
      method: 'GET',
      redirect: 'follow',
      signal: ac.signal,
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/pdf,*/*;q=0.8',
        Range: 'bytes=0-4095',
      },
    });
    // Somente fallback técnico para servidor que rejeita Range (416) — nunca insistir em 403/429/503 (Regra 18)
    if (res.status === 416) {
      await res.body?.cancel?.().catch(() => {});
      res = await fetchImpl(url, {
        method: 'GET',
        redirect: 'follow',
        signal: ac.signal,
        headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,application/xhtml+xml,application/pdf,*/*;q=0.8' },
      });
    }
    let amostraCorpo = '';
    const ct = String(res.headers?.get?.('content-type') || '');
    if (res.status >= 200 && res.status < 300 && /html|text|json/i.test(ct) && res.body?.getReader) {
      const reader = res.body.getReader();
      let lido = 0;
      const chunks = [];
      try {
        while (lido < 4096) {
          const { done, value } = await reader.read();
          if (done || !value) break;
          chunks.push(value);
          lido += value.byteLength;
        }
      } catch {
        // ignora erro de leitura parcial
      } finally {
        await reader.cancel().catch(() => {});
      }
      amostraCorpo = Buffer.concat(chunks).toString('utf8').slice(0, 4096);
    } else {
      await res.body?.cancel?.().catch(() => {});
    }
    const classe = classificarAcessoFonte({
      status: res.status,
      redirected: Boolean(res.redirected),
      urlOriginal: url,
      urlFinal: res.url || url,
      amostraCorpo,
    });
    return { status: res.status, classe, erro: '', urlFinal: res.url || url };
  } catch (err) {
    const erro = err instanceof Error ? err.message : String(err);
    const classe = classificarAcessoFonte({ status: 0, erro, urlOriginal: url });
    return { status: 0, classe, erro, urlFinal: '' };
  } finally {
    clearTimeout(timer);
  }
}

export async function gerarMapaFontes({
  dataDir = 'src/data',
  dataIso = new Date().toISOString().slice(0, 10),
  outCsvPath = null,
  outResumoPath = null,
  concorrenciaHosts = 12,
  pausaPorHostMs = 250,
  limite = Infinity,
  fetchImpl = fetch,
} = {}) {
  const mapa = coletarFontesMapa(dataDir);
  const entradas = [...mapa.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(0, limite);

  // Agrupa por host para rodar hosts distintos em paralelo sem rajada no mesmo servidor (Regra 18)
  const porHost = new Map();
  for (const [url, cidsSet] of entradas) {
    let host = 'desconhecido';
    try {
      host = new URL(url).hostname.toLowerCase();
    } catch {
      // mantém padrão
    }
    if (!porHost.has(host)) porHost.set(host, []);
    porHost.get(host).push([url, [...cidsSet].sort((a, b) => a.localeCompare(b, 'pt-BR'))]);
  }

  const filasHosts = [...porHost.entries()].sort((a, b) => b[1].length - a[1].length);
  const resultados = new Map();
  let feitos = 0;
  let proxHostIdx = 0;

  async function worker() {
    while (proxHostIdx < filasHosts.length) {
      const idx = proxHostIdx++;
      const [, itensHost] = filasHosts[idx];
      for (let i = 0; i < itensHost.length; i++) {
        const [url, cidades] = itensHost[i];
        const r = await testarUrlMapa(url, fetchImpl);
        resultados.set(url, { url, cidades, status: r.status, classe: r.classe, data: dataIso });
        feitos++;
        if (feitos % 200 === 0 || feitos === entradas.length) {
          console.log(`  [mapa-fontes] ${feitos}/${entradas.length} URLs checadas...`);
        }
        if (i + 1 < itensHost.length && pausaPorHostMs > 0) {
          await new Promise((resolve) => setTimeout(resolve, pausaPorHostMs));
        }
      }
    }
  }

  const workers = Array.from({ length: Math.min(concorrenciaHosts, filasHosts.length || 1) }, () => worker());
  await Promise.all(workers);

  const linhas = [...resultados.values()].sort((a, b) => a.url.localeCompare(b.url));
  const cont = { abre: 0, redireciona: 0, barreira: 0, quebrado: 0 };
  const dominiosBarreira = new Map();
  const dominiosQuebrado = new Map();
  for (const r of linhas) {
    cont[r.classe] = (cont[r.classe] || 0) + 1;
    let host = 'desconhecido';
    try { host = new URL(r.url).hostname.toLowerCase(); } catch { /* noop */ }
    if (r.classe === 'barreira') dominiosBarreira.set(host, (dominiosBarreira.get(host) || 0) + 1);
    if (r.classe === 'quebrado') dominiosQuebrado.set(host, (dominiosQuebrado.get(host) || 0) + 1);
  }

  const csvDestino = outCsvPath || path.join('trabalho', 'qualidade', dataIso, 'fontes-acesso.csv');
  fs.mkdirSync(path.dirname(csvDestino), { recursive: true });
  const csvTxt =
    [
      'url,cidades,status,classe,data',
      ...linhas.map((r) => [r.url, r.cidades.join('; '), r.status, r.classe, r.data].map(csvCell).join(',')),
    ].join('\n') + '\n';
  fs.writeFileSync(csvDestino, csvTxt, 'utf8');

  const mdDestino = outResumoPath || path.join('docs', 'planejamento', 'medicoes', `fontes-acesso-${dataIso}.md`);
  fs.mkdirSync(path.dirname(mdDestino), { recursive: true });
  const topMap = (m) =>
    [...m.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 15)
      .map(([h, n]) => `| \`${h}\` | ${n} |`);
  const pct = (n) => (linhas.length ? ((n / linhas.length) * 100).toFixed(1) : '0.0');
  const mdLinhas = [
    `# Mapa de Acesso das Fontes · ${dataIso}`,
    '',
    'Gerado por `node --use-system-ca scripts/conferir-links.mjs --mapa-fontes` sobre 100% das URLs de `eixos-escola.json`, `atrativos.json`, `atrativos-detalhes.json` e `festas.json` (Plano 18, P18.1 — fora do CI, Regra 18: uma requisição educada por URL, sem insistir em recusas, sem cópia ou cache).',
    '',
    `Planilha completa: \`${csvDestino.replaceAll('\\', '/')}\`.`,
    '',
    '## Totais por classe',
    '',
    '| Classe | URLs distintas | % | Critério |',
    '|---|---:|---:|---|',
    `| \`abre\` | **${cont.abre}** | ${pct(cont.abre)}% | HTTP 2xx direto, sem redirecionamento de destino e sem tela antibot |`,
    `| \`redireciona\` | **${cont.redireciona}** | ${pct(cont.redireciona)}% | HTTP 3xx que abre em outro destino (2xx) sem barreira |`,
    `| \`barreira\` | **${cont.barreira}** | ${pct(cont.barreira)}% | HTTP 401/403/406/429/503, tela antibot/CAPTCHA, timeout ou erro TLS/rede |`,
    `| \`quebrado\` | **${cont.quebrado}** | ${pct(cont.quebrado)}% | HTTP 404/410/500/502/504 ou DNS inexistente |`,
    `| **Total** | **${linhas.length}** | **100,0%** | 100% das URLs únicas dos 4 arquivos de dados |`,
    '',
    '## Principais domínios em `barreira` (Regra 18)',
    '',
    ...(dominiosBarreira.size
      ? ['| Domínio | URLs |', '|---|---:|', ...topMap(dominiosBarreira)]
      : ['Nenhuma URL em `barreira`.']),
    '',
    '## Principais domínios em `quebrado`',
    '',
    ...(dominiosQuebrado.size
      ? ['| Domínio | URLs |', '|---|---:|', ...topMap(dominiosQuebrado)]
      : ['Nenhuma URL em `quebrado`.']),
    '',
  ];
  fs.writeFileSync(mdDestino, mdLinhas.join('\n'), 'utf8');

  return { total: linhas.length, contagem: cont, csvDestino, mdDestino };
}

async function mainMapaFontes() {
  const args = process.argv.slice(2);
  const flag = (nome) => {
    const i = args.indexOf(nome);
    return i >= 0 && args[i + 1] ? args[i + 1] : null;
  };
  const dataIso = flag('--data') || new Date().toISOString().slice(0, 10);
  const limite = flag('--limite') ? Number(flag('--limite')) : Infinity;
  const res = await gerarMapaFontes({ dataIso, limite });
  console.log(
    `Mapa de fontes (${dataIso}): ${res.total} URLs (abre=${res.contagem.abre}, redireciona=${res.contagem.redireciona}, barreira=${res.contagem.barreira}, quebrado=${res.contagem.quebrado}). CSV: ${res.csvDestino} | Resumo: ${res.mdDestino}`,
  );
}

const ehEntrypoint = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (ehEntrypoint) {
  if (process.argv.includes('--mapa-fontes')) {
    mainMapaFontes();
  } else {
    main();
  }
}
