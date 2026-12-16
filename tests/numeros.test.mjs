// Guardas permanentes de coerência numérica, rótulos e rigor factual (13b-numeros-do-site.md).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  DEFINICAO_PESQUISA_REGIONAL,
  DEFINICAO_PESQUISA_REGIONAL_EN,
  DEFINICAO_PESQUISA_REGIONAL_ES,
  totalCidadesRede,
} from '../src/lib/segundoNivel.ts';
import { TIPOS_OBRA, chaveObraUnica, contarAcervo } from '../scripts/onda/integrar.mjs';
import { analisarQualidade } from '../scripts/conferir-qualidade.mjs';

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

  const calculado = contarAcervo(eixos.porCidade, eixos.porRecorte);
  assert.deepEqual(eixos.resumoContagens, calculado, 'eixos-escola.resumoContagens diverge de contarAcervo(porCidade, porRecorte)');
  assert.equal(eixos.resumoContagens.vinculos, Object.values(eixos.porCidade).reduce((s, l) => s + l.length, 0), 'vinculos deve ser exatamente a soma por cidade (13c P8)');
  assert.equal(acervo.totalObras, calculado.obras, 'acervo.totalObras diverge de contarAcervo');
  assert.equal(acervo.totalVinculos, calculado.vinculos, 'acervo.totalVinculos diverge de contarAcervo');
  assert.equal(acervo.totalVinculosRecorte ?? 0, calculado.vinculosRecorte, 'acervo.totalVinculosRecorte diverge de contarAcervo');
  assert.deepEqual(acervo.obrasPorSituacao, calculado.obrasPorSituacao, 'acervo.obrasPorSituacao diverge');
  assert.deepEqual(acervo.obrasPorTipo, calculado.porTipo, 'acervo.obrasPorTipo diverge de contarAcervo.porTipo');
  const somaObrasSit = Object.values(calculado.obrasPorSituacao).reduce((a, b) => a + b, 0);
  assert.equal(somaObrasSit, calculado.obras, 'Partição disjunta obrasPorSituacao deve somar exatamente obras');
  const somaPorTipo = Object.values(calculado.porTipo || {}).reduce((a, b) => a + b, 0);
  assert.equal(somaPorTipo, calculado.obras, 'Partição porTipo deve somar exatamente obras');
  assert.ok(
    eixos.versao.includes(`${calculado.obras} obras`) && eixos.versao.includes(`${calculado.vinculos} vínculos`),
    `eixos-escola.versao desatualizado: ${eixos.versao}`,
  );

  // Zero URL de captcha da UFRGS, 100% com tipo válido, zero conflito de nc ou tipo entre vínculos da mesma obra
  const porObraNc = new Map();
  const porObraTipo = new Map();
  const tipoPorUrl = new Map();
  const todosPares = [
    ...Object.entries(eixos.porCidade),
    ...Object.entries(eixos.porRecorte || {}).map(([k, v]) => [k, v.itens || []]),
  ];
  for (const [cid, lista] of todosPares) {
    for (const it of lista) {
      assert.ok(!/error_pages\/captcha\.html/i.test(it.u || ''), `URL de captcha em ${cid}: ${it.u}`);
      assert.ok(it.tipo && TIPOS_OBRA.has(it.tipo), `tipo ausente ou inválido em ${cid}: ${it.tipo} (${it.cr})`);
      const k = chaveObraUnica(it);
      if (!porObraNc.has(k)) porObraNc.set(k, new Set());
      porObraNc.get(k).add(Boolean(it.nc));
      if (!porObraTipo.has(k)) porObraTipo.set(k, new Set());
      porObraTipo.get(k).add(it.tipo);
      if (it.u) tipoPorUrl.set(it.u, it.tipo);
    }
  }
  for (const [k, ncs] of porObraNc) {
    assert.equal(ncs.size, 1, `Conflito de licença nc na mesma obra (${k})`);
  }
  for (const [k, tipos] of porObraTipo) {
    assert.equal(tipos.size, 1, `Conflito de tipo na mesma obra (${k}): ${[...tipos].join(', ')}`);
  }

  // Todos os destaques de acervo-academico.json devem ser tipo === 'pesquisa'
  assert.ok(acervo.destaques.length > 0, 'acervo.destaques não pode estar vazio');
  for (const d of acervo.destaques) {
    const tipoDest = tipoPorUrl.get(d.url);
    assert.equal(tipoDest, 'pesquisa', `Destaque não é pesquisa em acervo-academico.json: ${d.cidade} — ${d.titulo} (tipo=${tipoDest})`);
  }
});

test('13b (guarda 2): proíbe números escritos à mão de obras/trabalhos e "145 cidades" em código, templates e fontes', () => {
  // Zerado no PR M4 (15/12/2026): nenhuma exceção permitida.
  const EXCECOES_NUMEROS_MANUAIS = {};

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
    const txt = fs.readFileSync(path.join(root, rel), 'utf8');
    const hits = [...txt.matchAll(RE_NUM_MANUAL)];
    if (hits.length) encontrados[rel] = hits.length;
  }
  conferirRatchet(encontrados, EXCECOES_NUMEROS_MANUAIS, 'Números escritos à mão (13b)');
});

test('13b (guarda 3): proíbe rótulos "referências universitárias" / "trabalhos acadêmicos" descrevendo o conjunto misto', () => {
  // Zerado no PR M6c (15/12/2026): nenhuma exceção permitida.
  const EXCECOES_ROTULOS_CONJUNTO = {};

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
  // Zerado no PR M2 (15/12/2026): nenhuma exceção permitida.
  const EXCECOES_FPS_E_2025 = {};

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

test('13b (guarda 5): frase única de pesquisa regional e soma totalCidadesRede nos componentes e geradores', () => {
  const rede = lerJson('src/data/rede-parana.json');
  assert.equal(totalCidadesRede(rede.resumo), rede.cidades.length);
  assert.ok(DEFINICAO_PESQUISA_REGIONAL.includes('base mínima de estudos próprios'));
  assert.ok(DEFINICAO_PESQUISA_REGIONAL_EN.includes('minimum base of dedicated local studies'));
  assert.ok(DEFINICAO_PESQUISA_REGIONAL_ES.includes('base mínima de estudios propios'));

  const comtur = fs.readFileSync(path.join(root, 'src/components/PortfolioComturModal.ts'), 'utf8');
  assert.ok(!comtur.includes('cidadesCatalogadas - 1'), 'Bug off-by-one cidadesCatalogadas - 1 não pode voltar');
  assert.ok(comtur.includes('DEFINICAO_PESQUISA_REGIONAL'), 'PortfolioComturModal deve usar DEFINICAO_PESQUISA_REGIONAL');
  assert.ok(!comtur.includes('Patrocínio de Rota'), 'Oferta comercial Patrocínio de Rota não deve voltar');

  const escola = fs.readFileSync(path.join(root, 'src/components/EscolaEixosModal.ts'), 'utf8');
  assert.ok(escola.includes('totalCidadesRede('), 'EscolaEixosModal deve exibir totalCidadesRede(REDE.resumo)');
  assert.ok(escola.includes('DEFINICAO_PESQUISA_REGIONAL'), 'EscolaEixosModal deve usar DEFINICAO_PESQUISA_REGIONAL');
  assert.ok(!escola.includes('detectarTipoCredito'), 'Heurística detectarTipoCredito removida no PR M6c não pode voltar');
});

test('13c P1: números do placar.md batem exatamente com analisarQualidade() sobre src/data/', () => {
  const placar = fs.readFileSync(path.join(root, 'docs/planejamento/placar.md'), 'utf8');
  const { resumo } = analisarQualidade({ dataDir: path.join(root, 'src/data') });
  const fmt = (n) => Number(n).toLocaleString('pt-BR');

  const linhaTabela = (prefixo) => {
    const line = placar.split(/\r?\n/).find((l) => l.startsWith(`| ${prefixo}`));
    assert.ok(line, `Linha não encontrada em placar.md: ${prefixo}`);
    return line.split('|').map((c) => c.trim());
  };

  assert.ok(linhaTabela('Municípios com página, nível principal')[3].includes(`**${resumo.cidadesPrincipais}**`));
  assert.ok(linhaTabela('Municípios com página, segundo nível (regional)')[3].includes(`**${resumo.cidadesRegionais}**`));
  assert.ok(
    linhaTabela('Municípios principais com menos de 2 trabalhos `pronto`')[3].includes(
      `**${resumo.cidadesPrincipaisMenosDe2TrabalhosPronto}**`,
    ),
  );
  assert.ok(
    linhaTabela('Municípios principais com só 1 `pesquisa` `pronto`')[3].includes(
      `**${resumo.cidadesPrincipaisUmaPesquisa}**`,
    ),
  );
  assert.ok(
    linhaTabela('Cidades principais com só 1 pesquisa própria')[3].includes(`**${resumo.cidadesFinas}**`),
  );
  const celObras = linhaTabela('Referências distintas (obras) no acervo')[3];
  assert.ok(celObras.includes(`**${fmt(resumo.obras)} obras**`) && celObras.includes(`**${fmt(resumo.porTipo.pesquisa)}**`), `Obras/pesquisas divergentes no placar: ${celObras}`);
  assert.ok(
    linhaTabela('Vínculos obra×cidade')[3].includes(`**${fmt(resumo.vinculos)} vínculos**`),
    'Vínculos divergentes no placar.md',
  );
  assert.ok(!placar.includes('undefined') && !placar.includes('NaN'), 'placar.md não pode conter undefined ou NaN');
  assert.ok(
    linhaTabela('Trabalhos `pronto` sem `escopo`')[3].includes(`**${resumo.prontosSemEscopoNaoIbge}** / ${resumo.prontosSemEscopoIbge}`),
    'Trabalhos sem escopo divergentes no placar.md',
  );
  assert.ok(
    linhaTabela('Leituras que abrem com o IBGE')[3].includes(`**${resumo.aberturasIbge} de ${resumo.cidadesRede}`),
    'Aberturas IBGE divergentes no placar.md',
  );
  assert.equal(resumo.aberturasIbge, 0, 'Nenhuma leitura de cidade deve abrir pelo IBGE (13c P9)');
  assert.equal(resumo.resumosRepetidosLinhas, 0, 'Nenhum resumo tx deve se repetir entre cidades (Lista 06)');
  assert.equal(resumo.patrimonioFeSemSublinha, 0, 'Todo vínculo em patrimonio-fe deve ter sublinha canônica (Plano 14 T3.3e / D15)');

  // Plano 17 (P17.2 / D21): zero cidades principais com menos de 2 pesquisas próprias pertinencia=lugar
  const MAX_PRINCIPAIS_UMA_PESQUISA_LUGAR = 0;
  const dist = resumo.principaisPorPesquisasLugar;
  const somaDist = (dist[0] || 0) + dist[1] + dist[2] + dist[3] + dist[4] + dist['5+'];
  assert.equal(somaDist, resumo.cidadesPrincipais, 'principaisPorPesquisasLugar deve somar exatamente cidadesPrincipais');
  assert.equal(dist[0] || 0, 0, 'D21: nenhuma cidade principal pode ter 0 pesquisas próprias pertinencia: lugar');
  assert.ok(
    resumo.principaisUmaPesquisaLugar <= MAX_PRINCIPAIS_UMA_PESQUISA_LUGAR,
    `principaisUmaPesquisaLugar subiu acima da trava (${resumo.principaisUmaPesquisaLugar} > ${MAX_PRINCIPAIS_UMA_PESQUISA_LUGAR})`,
  );
  assert.ok(
    linhaTabela('Municípios principais com só 1 `pesquisa` própria `pertinencia: lugar`')[3].includes(
      `**${resumo.principaisUmaPesquisaLugar}**`,
    ),
    'Principais com 1 pesquisa própria pertinencia: lugar divergente no placar.md',
  );
});
