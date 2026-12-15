// Guardas permanentes de coerência numérica, rótulos e rigor factual (13b-numeros-do-site.md).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function lerJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
}

function listarArquivos(dirRel, exts) {
  const out = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, e.name);
      if (e.isDirectory()) walk(full);
      else if (exts.some((ext) => e.name.endsWith(ext))) {
        out.push(path.relative(root, full).replaceAll('\\', '/'));
      }
    }
  };
  walk(path.join(root, dirRel));
  return out.sort();
}

function removerComentariosCodigo(txt, rel) {
  if (rel.endsWith('.ts') || rel.endsWith('.mjs') || rel.endsWith('.js')) {
    return txt.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  }
  return txt;
}

function removerMetasSincronizadasIndex(html) {
  // As 3 meta descriptions de index.html já são travadas 1:1 contra os JSONs em tests/integridade.test.mjs
  return html.replace(/<meta\s+(?:name|property)="(?:description|og:description|twitter:description)"[^>]*>/gi, '');
}

function conferirRatchet(mapaAtual, excecoesDatadas, nomeGuarda) {
  for (const [arq, qtd] of Object.entries(mapaAtual)) {
    const limite = excecoesDatadas[arq]?.max ?? 0;
    assert.ok(
      qtd <= limite,
      `${nomeGuarda}: regressão em ${arq} (encontrado ${qtd}, máximo permitido ${limite}). Corrija a ocorrência em vez de ampliar exceções.`,
    );
  }
  for (const [arq, meta] of Object.entries(excecoesDatadas)) {
    const qtd = mapaAtual[arq] || 0;
    assert.ok(
      qtd > 0,
      `${nomeGuarda}: exceção obsoleta em ${arq} (registrada em ${meta.data}, já zerada). Remova-a da lista de exceções.`,
    );
    assert.equal(
      qtd,
      meta.max,
      `${nomeGuarda}: exceção em ${arq} diminuiu de ${meta.max} para ${qtd}. Atualize o teto do ratchet para ${qtd} para impedir regressão.`,
    );
  }
}

test('13b (guarda 1): contagens de rede-parana, eixos-escola e acervo-academico batem exatamente com os dados brutos', () => {
  const rede = lerJson('src/data/rede-parana.json');
  const eixos = lerJson('src/data/eixos-escola.json');
  const acervo = lerJson('src/data/acervo-academico.json');

  const principais = rede.cidades.filter((c) => c.nivel !== 'regional').length;
  const regionais = rede.cidades.filter((c) => c.nivel === 'regional').length;
  const noMapa = rede.cidades.filter((c) => c.noMapa).length;

  assert.equal(rede.resumo.cidades, principais, 'rede-parana.resumo.cidades diverge dos municípios principais');
  assert.equal(rede.resumo.cidadesRegionais, regionais, 'rede-parana.resumo.cidadesRegionais diverge dos municípios regionais');
  assert.equal(rede.resumo.cidades + rede.resumo.cidadesRegionais, rede.cidades.length, 'principais + regionais deve igualar cidades.length');
  assert.equal(rede.resumo.cidadesNoMapa, noMapa, 'rede-parana.resumo.cidadesNoMapa diverge');
  assert.equal(acervo.cidadesCatalogadas, rede.cidades.length, 'acervo.cidadesCatalogadas deve igualar rede.cidades.length');

  const todos = Object.values(eixos.porCidade).flat();
  const totalVinculos = eixos.resumoContagens.vinculos ?? eixos.resumoContagens.total;
  assert.equal(totalVinculos, todos.length, 'total de vínculos em resumoContagens diverge de porCidade');
  for (const s of ['pronto', 'restricao', 'complementar', 'conferir']) {
    assert.equal(
      todos.filter((t) => t.s === s).length,
      eixos.resumoContagens[s],
      `resumoContagens.${s} diverge de porCidade`,
    );
  }
  assert.equal(todos.filter((t) => t.p === 'A').length, eixos.resumoContagens.priA, 'resumoContagens.priA diverge');
  assert.equal(todos.filter((t) => Boolean(t.nc)).length, eixos.resumoContagens.nc, 'resumoContagens.nc diverge');
});

test('13b (guarda 2): proíbe números escritos à mão de obras/trabalhos e "145 cidades" em código, templates e fontes', () => {
  // Exceções datadas do estado inicial (15/12/2026) — só podem diminuir até zerarem nos PRs M2–M8.
  const EXCECOES_NUMEROS_MANUAIS = {
    'index.html': { max: 1, data: '2026-12-15', motivo: 'L281 Para a Escola (2117 estudos) — removida no PR M2' },
    'README.md': { max: 1, data: '2026-12-15', motivo: 'L21 2.116 registros — atualizada nos PRs M4/M8' },
    'src/data/fontes.json': { max: 3, data: '2026-12-15', motivo: 'L69/L71 1199, 1328 e 145 cidades — removidos no PR M2' },
    'src/styles/modais.css': { max: 1, data: '2026-12-15', motivo: 'L1227 comentário Rede de 145 cidades — removido no PR M2' },
    'scripts/idiomas.mjs': { max: 2, data: '2026-12-15', motivo: 'L48/L117 strings mortas 2,100/2.100 — removidas no PR M2' },
  };

  const RE_NUM_MANUAL =
    /\b(?:\d{1,2}[.,]\d{3}|\d{4})\s*(?:academic\s+)?(?:estudos|trabalhos|refer[êe]ncias|registros|studies|references|referencias)\b|\b145\s+(?:cidades|munic[íi]pios)\b|Rede\s+de\s+145\s+cidades/gi;

  const alvos = [
    'index.html',
    'README.md',
    'src/data/fontes.json',
    ...listarArquivos('src', ['.ts', '.css']),
    ...listarArquivos('scripts', ['.mjs']),
  ];
  const encontrados = {};
  for (const rel of alvos) {
    let txt = fs.readFileSync(path.join(root, rel), 'utf8');
    if (rel === 'index.html') txt = removerMetasSincronizadasIndex(txt);
    const hits = [...txt.matchAll(RE_NUM_MANUAL)];
    if (hits.length) encontrados[rel] = hits.length;
  }
  conferirRatchet(encontrados, EXCECOES_NUMEROS_MANUAIS, 'Números escritos à mão (13b)');
});

test('13b (guarda 3): proíbe rótulos "referências universitárias" / "trabalhos acadêmicos" descrevendo o conjunto misto', () => {
  // Exceções datadas (15/12/2026) — zeradas no PR M6c após criação do campo tipo.
  const EXCECOES_ROTULOS_CONJUNTO = {
    'src/components/PortfolioComturModal.ts': { max: 1, data: '2026-12-15', motivo: 'Levantamento Acadêmico — PR M6c' },
    'scripts/dados-abertos.mjs': { max: 2, data: '2026-12-15', motivo: 'referências acadêmicas — PR M6c' },
    'scripts/edicao.mjs': { max: 1, data: '2026-12-15', motivo: 'llms.txt referências acadêmicas — PR M6c' },
    'scripts/hubs.mjs': { max: 10, data: '2026-12-15', motivo: 'hubs cidades/escola/sobre — PR M6c' },
    'scripts/idiomas.mjs': { max: 7, data: '2026-12-15', motivo: 'EN/ES academic references e estudios universitarios — PRs M2/M6c' },
    'scripts/seo-jsonld.mjs': { max: 2, data: '2026-12-15', motivo: 'JSON-LD EN/ES — PR M6c' },
  };

  const RE_ROTULO =
    /(?:refer[êe]ncias\s+universit[áa]rias|trabalhos\s+acad[êe]micos|estudios\s+universitarios|refer[êe]ncias\s+acad[êe]micas|academic\s+references|referencias\s+acad[ée]micas|levantamento\s+acad[êe]mico)/gi;

  const alvos = [
    'index.html',
    'README.md',
    'src/data/fontes.json',
    ...listarArquivos('src', ['.ts']),
    ...listarArquivos('scripts', ['.mjs']),
  ];
  const encontrados = {};
  for (const rel of alvos) {
    const raw = fs.readFileSync(path.join(root, rel), 'utf8');
    const txt = removerComentariosCodigo(raw, rel);
    const hits = [...txt.matchAll(RE_ROTULO)];
    if (hits.length) encontrados[rel] = hits.length;
  }
  conferirRatchet(encontrados, EXCECOES_ROTULOS_CONJUNTO, 'Rótulos de conjunto misto (13b Erro 3)');
});

test('13b (guarda 4): proíbe "fps" sem medição em texto público e nota caduca "a ser implementado em 2025"', () => {
  // Exceções datadas (15/12/2026) — zeradas no PR M2.
  const EXCECOES_FPS_E_2025 = {
    'README.md': { max: 1, data: '2026-12-15', motivo: 'L25 60 fps em GPU — PR M2' },
    'src/data/fontes.json': { max: 2, data: '2026-12-15', motivo: 'L31 60 fps + L78 2025 — PR M2' },
    'src/components/PortfolioComturModal.ts': { max: 1, data: '2026-12-15', motivo: 'L205 60 fps em GPU — PR M2' },
    'src/data/rede-parana.json': { max: 1, data: '2026-12-15', motivo: 'L58 a ser implementado em 2025 — PR M2' },
  };

  const RE_FPS_2025 = /\bfps\b|a\s+ser\s+implementado\s+em\s+2025/gi;
  const alvos = [
    'index.html',
    'README.md',
    'src/data/fontes.json',
    'src/data/rede-parana.json',
    ...listarArquivos('src', ['.ts']),
    ...listarArquivos('scripts', ['.mjs']),
  ];
  const encontrados = {};
  for (const rel of alvos) {
    const raw = fs.readFileSync(path.join(root, rel), 'utf8');
    const txt = removerComentariosCodigo(raw, rel);
    const hits = [...txt.matchAll(RE_FPS_2025)];
    if (hits.length) encontrados[rel] = hits.length;
  }
  conferirRatchet(encontrados, EXCECOES_FPS_E_2025, 'Texto sem medição / nota 2025 (13b Erros 4 e 5)');
});
