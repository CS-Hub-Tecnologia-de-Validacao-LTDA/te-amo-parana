// Testes-guarda gerais para as regras inegociáveis (Frente 12, passo 6).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  avisoSegundoNivelTexto,
  avisoSegundoNivelTextoEn,
  avisoSegundoNivelTextoEs,
  resumoCidadesRedeTexto,
  tituloSecaoPesquisas,
  tituloSeoCidade,
} from '../src/lib/segundoNivel.ts';
import { analisarQualidade, classificarLinkRuim, detectarGeneroAdivinhado } from '../scripts/conferir-qualidade.mjs';
import { medirPalavrasPorFraseTexto, montarCandidatasPiloto } from '../scripts/gerar-candidatas-piloto.mjs';
import { parseCsvLine } from '../scripts/conferir-links.mjs';
import { renderSecaoLeituraAprofundada } from '../src/lib/leituraAprofundada.ts';
import { rotuloTipoObra, selecionarPesquisaParaAula } from '../src/lib/tipoObra.ts';
import { avaliarCsvAlarme, executarAlarmeLote } from '../scripts/alarme-lote.mjs';
import os from 'node:os';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function lerJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
}

// Exceções explicitamente justificadas para lugares públicos (museus, praças, igrejas, parques IAT)
// que mencionam temas sensíveis apenas como contexto histórico/expositivo, sem localizar comunidade ou sítio vulnerável.
const EXCECOES_SENSIVEIS = {
  'cwb-memorial-africano': 'Praça pública Zumbi dos Palmares; cita memória afro-brasileira sem endereço de terreiro.',
  'cwb-museu-arte-indigena': 'Museu público (MAI Curitiba); expõe acervos indígenas sem localizar aldeia ou TI.',
  'gpv-museu-entre-rios': 'Museu histórico público em Entre Rios; menciona contexto histórico regional sem localizar quilombo.',
  'pgu-colegio-jesuitas': 'Museu de Arqueologia e Etnologia da UFPR (acervo público); não localiza sambaqui vulnerável.',
  'fnx-parque-vila-rica': 'Unidade de conservação estadual com visitação pública gerida pelo IAT.',
  'mrl-porto-maringa': 'Orla/prainha pública do Rio Paraná; cita contexto regional histórico sem localizar assentamento.',
  'nlo-igreja-matriz': 'Igreja Matriz pública no centro urbano; cita contexto histórico sem localizar assentamento.',
  'mrb-praca-igreja-santo-antonio': 'Praça pública da Matriz; cita presença histórica Kaingang sem localizar terra indígena.',
  'cst-museu-do-tropeiro': 'Museu público municipal; contextualiza história regional sem localizar comunidade quilombola.',
};

const RE_SENSIVEL =
  /quilombo|terra\s+ind[ií]gena|aldeia|tekoha|terreiro|sambaqui|s[ií]tio\s+arqueol[oó]gico|arte\s+rupestre|faxinal|assentamento/i;

const PALAVRAS_PROIBIDAS_REGRA_8 = [
  /\bauditori[ao]s?\b/i,
  /\bauditad[ao]s?\b/i,
  /certifica[çc][ãa]o\s+de\s+conformidade/i,
  /assegura[çc][ãa]o\s+independente/i,
  /\bverificad[oa]s?\b/i,
  /cidade-dormit[óo]rio/i,
];

test('Regra 7: nenhum lugar sensível tem ponto no mapa fora de modoLeitura ou exceção justificada', () => {
  const atrativos = lerJson('src/data/atrativos.json');
  const detalhes = lerJson('src/data/atrativos-detalhes.json');
  const idsAtrativos = new Set(atrativos.map((a) => a.id));

  // Evita exceções obsoletas
  for (const [id, motivo] of Object.entries(EXCECOES_SENSIVEIS)) {
    assert.ok(idsAtrativos.has(id), `Exceção obsoleta em EXCECOES_SENSIVEIS: ${id}`);
    assert.ok(motivo && motivo.trim().length >= 15, `Exceção sem motivo escrito: ${id}`);
  }

  for (const a of atrativos) {
    if (a.modoLeitura) continue;
    const d = detalhes[a.id] || {};
    const texto = [a.nome, a.resumo, d.porQueVisitar, d.dicaPratica, d.situacaoConferencia].filter(Boolean).join(' ');
    const match = texto.match(RE_SENSIVEL);
    if (match) {
      assert.ok(
        Object.hasOwn(EXCECOES_SENSIVEIS, a.id),
        `Lugar "${a.id}" (${a.cidade}) menciona termo sensível "${match[0]}" sem modoLeitura=true nem exceção justificada.`,
      );
    }
  }
});

test('Regra 13: todo u, url, linkOficial, origem, licencaUrl, XR, linkTeAmoLondrina e edicao.fonte em src/data/ usa https:// e nunca parana.pr.gov.br', () => {
  const dataDir = path.join(root, 'src/data');
  const camposUrl = new Set([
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

  function inspecionar(valor, arqRel, caminho) {
    if (Array.isArray(valor)) {
      valor.forEach((item, i) => inspecionar(item, arqRel, `${caminho}[${i}]`));
    } else if (valor && typeof valor === 'object') {
      for (const [k, v] of Object.entries(valor)) {
        const ehUrlString =
          typeof v === 'string' &&
          v.trim() !== '' &&
          (camposUrl.has(k) || (arqRel === 'festas.json' && k === 'fonte' && caminho.endsWith('.edicao')));
        if (ehUrlString) {
          // quarto-ano.json usa rotas internas relativas começando por "/"
          if (arqRel === 'quarto-ano.json' && k === 'url' && v.startsWith('/')) continue;
          assert.match(v, /^https:\/\/[^\s]+$/, `URL inválida em ${arqRel} (${caminho}.${k}): ${v}`);
          assert.doesNotMatch(v, /parana\.pr\.gov\.br/i, `Domínio proibido em ${arqRel} (${caminho}.${k}): ${v}`);
        }
        inspecionar(v, arqRel, `${caminho}.${k}`);
      }
    }
  }

  function percorrerDir(dir, prefixo = '') {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const rel = prefixo ? `${prefixo}/${entry.name}` : entry.name;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) percorrerDir(full, rel);
      else if (entry.name.endsWith('.json')) {
        inspecionar(JSON.parse(fs.readFileSync(full, 'utf8')), rel, '$');
      }
    }
  }

  percorrerDir(dataDir);
});

test('Regra 8: nenhuma palavra proibida aparece em qualquer arquivo JSON de src/data/', () => {
  const dataDir = path.join(root, 'src/data');

  function percorrerDir(dir, prefixo = '') {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const rel = prefixo ? `${prefixo}/${entry.name}` : entry.name;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) percorrerDir(full, rel);
      else if (entry.name.endsWith('.json')) {
        const txt = fs.readFileSync(full, 'utf8');
        for (const re of PALAVRAS_PROIBIDAS_REGRA_8) {
          assert.doesNotMatch(txt, re, `Palavra proibida (${re}) encontrada em src/data/${rel}`);
        }
      }
    }
  }

  percorrerDir(dataDir);
});

test('Cidades sem lugar no mapa têm >= 2 trabalhos pronto do seu nível (>= 1 não-IBGE) e texto em leituras-cidades.json', () => {
  const rede = lerJson('src/data/rede-parana.json');
  const eixos = lerJson('src/data/eixos-escola.json');
  const leituras = lerJson('src/data/leituras-cidades.json');

  const semMapa = rede.cidades.filter((c) => !c.noMapa);
  assert.ok(semMapa.length >= 37, 'Deve haver pelo menos 37 cidades que entraram pelas pesquisas');

  for (const cid of semMapa) {
    const trabalhos = eixos.porCidade[cid.nome] || [];
    const regional = cid.nivel === 'regional';
    const prontosNivel = regional
      ? trabalhos.filter((t) => t.s === 'pronto')
      : trabalhos.filter(
          (t) =>
            t.s === 'pronto' &&
            t.tipo === 'pesquisa' &&
            t.escopo === 'municipio' &&
            t.pertinencia === 'lugar',
        );

    assert.ok(
      prontosNivel.length >= 2,
      `Cidade ${cid.nome} (${regional ? 'regional' : 'principal'}) tem apenas ${prontosNivel.length} trabalhos pronto do seu nível`,
    );

    const naoIbge = (regional ? prontosNivel.filter((t) => t.escopo === 'regiao' && t.recorte) : prontosNivel).filter(
      (t) => !/\bibge\b/i.test(`${t.cr || ''} ${t.u || ''}`),
    );
    assert.ok(
      naoIbge.length >= 1,
      `Cidade ${cid.nome} não possui nenhum trabalho pronto fora do IBGE`,
    );

    const leitura = leituras[cid.nome];
    assert.ok(
      leitura && typeof leitura === 'object',
      `Cidade ${cid.nome} deve usar formato objeto { texto, pergunta } em leituras-cidades.json`,
    );
    assert.ok(
      typeof leitura.texto === 'string' && leitura.texto.trim().length >= 80,
      `Cidade ${cid.nome} sem texto de leitura escolar em leituras-cidades.json`,
    );
    assert.ok(
      typeof leitura.pergunta === 'string' && leitura.pergunta.trim().length >= 20 && leitura.pergunta.trim().endsWith('?'),
      `Cidade ${cid.nome} sem pergunta de estudo válida em leituras-cidades.json`,
    );
  }

  for (const cid of rede.cidades) {
    const val = leituras[cid.nome];
    assert.ok(val && typeof val === 'object' && typeof val.texto === 'string' && val.texto.trim().length >= 80, `Cidade da rede sem texto em leituras-cidades.json: ${cid.nome}`);
    assert.ok(typeof val.pergunta === 'string' && val.pergunta.trim().length >= 20 && val.pergunta.trim().endsWith('?'), `Cidade da rede sem pergunta em leituras-cidades.json: ${cid.nome}`);
  }
});

test('Frente 01 (passo 2) e Frente 03 (passo 2): territorios-oficiais.json e nre-municipios.json cobrem 399/399 municípios', () => {
  const municipios = new Set(lerJson('src/data/municipios.json').map((m) => m.nome));
  const terr = lerJson('src/data/territorios-oficiais.json');
  const nres = lerJson('src/data/nre-municipios.json');
  const rede = lerJson('src/data/rede-parana.json');
  const terrValidos = new Set(rede.territorios.map((t) => t.nome));
  assert.equal(Object.keys(terr.municipios).length, 399);
  assert.equal(Object.keys(nres.municipios).length, 399);
  for (const m of municipios) {
    assert.ok(terrValidos.has(terr.municipios[m]), `Território inválido para ${m}: ${terr.municipios[m]}`);
    assert.ok(nres.municipios[m]?.nre && nres.municipios[m]?.url?.startsWith('https://'), `NRE inválido para ${m}`);
  }
});

test('Frente 02 (passo 4): nenhuma cidade do nível principal tem menos de 2 trabalhos pronto', () => {
  const rede = lerJson('src/data/rede-parana.json');
  const eixos = lerJson('src/data/eixos-escola.json');
  for (const cid of rede.cidades.filter((c) => c.nivel !== 'regional')) {
    const prontos = (eixos.porCidade[cid.nome] || []).filter((t) => t.s === 'pronto' && t.escopo !== 'regiao');
    assert.ok(prontos.length >= 2, `Cidade principal ${cid.nome} tem apenas ${prontos.length} trabalhos pronto`);
  }
});

test('Frente 10 (passo 11): lista oficial do Mapa do Turismo Brasileiro 2026 tem 166 municípios válidos do Paraná', () => {
  const mapa = lerJson('src/data/mapa-turismo-2026.json');
  const municipios = new Set(lerJson('src/data/municipios.json').map((m) => m.nome));
  assert.equal(mapa.municipios.length, 166);
  for (const nome of mapa.municipios) {
    assert.ok(municipios.has(nome), `Município do Mapa do Turismo não casa com municipios.json: "${nome}"`);
  }
});

test('Norte único (Frente 11, item 18): site e geradores sem narrativa superada de fases ou "10 maiores cidades"', () => {
  const arquivosUi = [
    'src/components/EscolaEixosModal.ts',
    'src/components/PortfolioComturModal.ts',
    'scripts/hubs.mjs',
  ];
  const proibidosNorte = [
    /implanta[çc][ãa]o\s+por\s+fases/i,
    /\b(Fase|Phase)\s+[1-4]\b/i,
    /As\s+10\s+maiores\s+cidades\s+s[ãa]o\s+as\s+portas\s+de\s+entrada/i,
    /r\.faseLabel/,
  ];
  for (const rel of arquivosUi) {
    const txt = fs.readFileSync(path.join(root, rel), 'utf8');
    for (const re of proibidosNorte) {
      assert.doesNotMatch(txt, re, `Narrativa superada (${re}) encontrada em ${rel}`);
    }
  }
  const arquivosDadosNorte = [
    'index.html',
    ...fs.readdirSync(path.join(root, 'src/data')).filter((f) => f.endsWith('.json')).map((f) => `src/data/${f}`),
    ...fs.readdirSync(path.join(root, 'src/data/i18n')).filter((f) => f.endsWith('.json')).map((f) => `src/data/i18n/${f}`),
  ];
  for (const rel of arquivosDadosNorte) {
    const txt = fs.readFileSync(path.join(root, rel), 'utf8');
    assert.doesNotMatch(txt, /\b(Fase|Phase)\s+[1-4]\b/i, `Narrativa superada de fases encontrada em ${rel}`);
  }
});

test('Frente 01b (Segundo nível): contagens separadas, aviso fixo, título e coerência regional', () => {
  const rede = lerJson('src/data/rede-parana.json');
  const eixos = lerJson('src/data/eixos-escola.json');
  const principais = rede.cidades.filter((c) => c.nivel !== 'regional');
  const regionais = rede.cidades.filter((c) => c.nivel === 'regional');

  assert.equal(rede.resumo.cidades, principais.length, 'resumo.cidades conta somente nível principal');
  assert.equal(rede.resumo.cidadesRegionais, regionais.length, 'resumo.cidadesRegionais conta somente segundo nível');

  for (const cid of regionais) {
    const trabalhos = eixos.porCidade[cid.nome] || [];
    const prontos = trabalhos.filter((t) => t.s === 'pronto');
    const prontosRegNaoIbge = prontos.filter(
      (t) => t.escopo === 'regiao' && t.recorte && !/\bibge\b/i.test(t.cr || '') && !/ibge\.gov\.br/i.test(t.u || ''),
    );
    assert.ok(
      prontos.length >= 2 && prontosRegNaoIbge.length >= 1,
      `Cidade regional ${cid.nome} exige >= 2 pronto (regra 01b) e >= 1 pesquisa regional não-IBGE com recorte`,
    );
  }

  // Contrato dos textos e contagens do segundo nível
  assert.equal(
    tituloSeoCidade('Abatiá', true, true),
    'Abatiá (PR): a região nas pesquisas',
  );
  assert.match(avisoSegundoNivelTexto('Abatiá'), /Ainda não encontramos uma pesquisa feita só sobre Abatiá/);
  assert.match(avisoSegundoNivelTexto('Antônio Olinto', 1), /base mínima de estudos próprios sobre Antônio Olinto/);
  assert.match(avisoSegundoNivelTextoEn('Abatiá', 0), /solely about Abatiá/);
  assert.match(avisoSegundoNivelTextoEn('Antônio Olinto', 1), /minimum base of dedicated local studies on Antônio Olinto/);
  assert.match(avisoSegundoNivelTextoEs('Abatiá', 0), /exclusivamente sobre Abatiá/);
  assert.match(avisoSegundoNivelTextoEs('Antônio Olinto', 1), /base mínima de estudios propios sobre Antônio Olinto/);
  assert.match(tituloSecaoPesquisas('Abatiá', true), /pesquisas sobre a região/);
  assert.equal(
    resumoCidadesRedeTexto({ cidades: 145, cidadesRegionais: 12 }),
    '145 cidades com pesquisa própria e 12 pela pesquisa regional',
  );
});

test('H7: Regra 8 trilíngue em scripts/, sem URLs duplicadas na mesma cidade, limites de rede-parana e 100% dos testes registrados', () => {
  // 1. Regra 8 trilíngue nos geradores em scripts/ (evita falso positivo no literal regex audit[oó]rio)
  const PROIBIDAS_3_IDIOMAS_SCRIPTS =
    /\b(auditoria|auditad[oa]s?|certifica[çc][ãa]o\s+de\s+conformidade|assegura[çc][ãa]o\s+independente|verificad[oa]s?|cidade-dormit[óo]rio|audit(?!\[)|audited|auditing|compliance\s+certification|independent\s+assurance|verified|dormitory\s+town|bedroom\s+community|auditor[íi]a|certificaci[óo]n\s+de\s+conformidad|aseguramiento\s+independiente|ciudad\s+dormitorio)\b/i;
  const walkScripts = (dir, pref = '') => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const rel = pref ? `${pref}/${e.name}` : e.name;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walkScripts(full, rel);
      else if (e.name.endsWith('.mjs')) {
        const txt = fs.readFileSync(full, 'utf8');
        assert.doesNotMatch(txt, PROIBIDAS_3_IDIOMAS_SCRIPTS, `Regra 8 trilíngue violada em scripts/${rel}`);
      }
    }
  };
  walkScripts(path.join(root, 'scripts'));

  // 2. Proíbe duplicata de estudo (crédito ou URL individual) na mesma cidade em eixos-escola.json
  const URLS_COLETANEA_JUSTIFICADAS = {
    'https://revistas.ufpr.br/clio/article/view/50126': 'Curitiba: resenha e obra resenhada apontam para a mesma URL da revista Clio',
    'https://www.editora.ufpr.br/portal/wp-content/uploads/2020/12/a-cidade-e-os-problemas-socioambientais_digital.pdf':
      'Fazenda Rio Grande: capítulos distintos do mesmo livro coletivo em PDF da Editora UFPR',
    'https://museu.sjp.pr.gov.br/publicacoes': 'São José dos Pinhais: página índice do catálogo de publicações do Museu Municipal',
    'https://www.prudentopolis.pr.gov.br/uploads/pagina/arquivos/04prudentopolis-(1).pdf':
      'Prudentópolis: capítulos distintos da mesma coletânea municipal em PDF',
  };
  const eixos = lerJson('src/data/eixos-escola.json');
  const normUrl = (u) => String(u || '').trim().replace(/\/+$/, '').toLowerCase();
  const normCr = (cr) => String(cr || '').trim().replace(/\s+/g, ' ').toLowerCase();
  const coletaneasUsadas = new Set();

  for (const [cid, lista] of Object.entries(eixos.porCidade)) {
    const crs = new Set();
    const urls = new Set();
    for (const item of lista) {
      const crKey = normCr(item.cr);
      assert.ok(!crs.has(crKey), `Crédito duplicado na mesma cidade (${cid}): ${item.cr}`);
      crs.add(crKey);

      const uKey = normUrl(item.u);
      if (!uKey) continue;
      if (urls.has(uKey)) {
        assert.ok(
          Object.hasOwn(URLS_COLETANEA_JUSTIFICADAS, uKey),
          `URL duplicada na mesma cidade (${cid}): ${item.u}`,
        );
        coletaneasUsadas.add(uKey);
      } else {
        urls.add(uKey);
      }
    }
  }
  for (const uKey of Object.keys(URLS_COLETANEA_JUSTIFICADAS)) {
    assert.ok(coletaneasUsadas.has(uKey), `Exceção obsoleta em URLS_COLETANEA_JUSTIFICADAS: ${uKey}`);
  }

  // 3. Coerência territorial em rede-parana.json (cidadesDaRede <= municipiosNaPagina e soma estadual = 399)
  const rede = lerJson('src/data/rede-parana.json');
  const terrOficiais = lerJson('src/data/territorios-oficiais.json');
  const contagemOficial = new Map();
  for (const nomeTerr of Object.values(terrOficiais.municipios)) {
    contagemOficial.set(nomeTerr, (contagemOficial.get(nomeTerr) || 0) + 1);
  }
  let somaPagina = 0;
  for (const t of rede.territorios) {
    somaPagina += t.municipiosNaPagina;
    assert.ok(
      t.cidadesDaRede.length <= t.municipiosNaPagina,
      `Território ${t.nome} tem cidadesDaRede (${t.cidadesDaRede.length}) > municipiosNaPagina (${t.municipiosNaPagina})`,
    );
    assert.equal(
      t.municipiosNaPagina,
      contagemOficial.get(t.nome),
      `municipiosNaPagina divergente em ${t.nome} frente a territorios-oficiais.json`,
    );
  }
  assert.equal(somaPagina, 399, `Soma de municipiosNaPagina deve ser 399, obtido ${somaPagina}`);

  // 4. Meta-guarda: 100% dos tests/*.test.mjs em disco estão registrados em package.json
  const pkg = lerJson('package.json');
  const scriptsTeste = `${pkg.scripts.test || ''} ${pkg.scripts['test:seo'] || ''}`;
  const arquivosTeste = fs
    .readdirSync(path.join(root, 'tests'))
    .filter((f) => f.endsWith('.test.mjs'))
    .sort();
  assert.ok(arquivosTeste.length >= 20, 'Esperados >= 20 arquivos em tests/');
  for (const arq of arquivosTeste) {
    assert.ok(
      scriptsTeste.includes(`tests/${arq}`),
      `Arquivo de teste não registrado em package.json (test ou test:seo): tests/${arq}`,
    );
  }
});

test('Frente 13 (passo 2): guardas contra regressão em gênero adivinhado (Regra 11), jargão de processo (Regra 9), pronto sem escopo e links ruins em pronto', () => {
  // 1. Gênero adivinhado (Regra 11) e jargão de processo (Regra 9) zerados no PR M7 (15/12/2026)
  const leituras = lerJson('src/data/leituras-cidades.json');
  const eixos = lerJson('src/data/eixos-escola.json');
  const ficha = lerJson('src/data/ficha-estudos.json');
  const atrativos = lerJson('src/data/atrativos.json');
  const detalhes = lerJson('src/data/atrativos-detalhes.json');

  const RE_ELE_ELA_AUTOR =
    /\b(?:Ele|Ela)\s+(?:defende|conclui|encontr\w*|analis\w*|critic\w*|mostr\w*|apont\w*|destac\w*|relat\w*|observ\w*|regist\w*|estud\w*|investig\w*|prop\w*|suger\w*|afirm\w*|discut\w*|examin\w*|identific\w*|tamb[eé]m\s+\w+)/;

  for (const [cid, v] of Object.entries(leituras)) {
    const txt = typeof v === 'string' ? v : (v?.texto || '');
    const hits = detectarGeneroAdivinhado(txt);
    assert.equal(hits.length, 0, `Regra 11: gênero adivinhado em leituras-cidades.json (${cid}: ${hits.join(', ')})`);
    assert.ok(
      !/segundo n[ií]vel|em confer[eê]ncia|aguarda consulta|precisa ser consultado|aguardando leitura|\bn[aã]o conferi\b/i.test(txt),
      `Regra 9: jargão interno de processo em leituras-cidades.json (${cid})`,
    );
  }

  const paresEixosRegra11 = [
    ...Object.entries(eixos.porCidade),
    ...Object.entries(eixos.porRecorte || {}).map(([k, v]) => [k, v.itens || []]),
  ];
  for (const [cid, lista] of paresEixosRegra11) {
    for (const it of lista) {
      for (const [campo, val] of [['tx', it.tx], ['cu', it.cu], ['cr', it.cr]]) {
        const hits = detectarGeneroAdivinhado(val || '');
        assert.equal(hits.length, 0, `Regra 11: gênero adivinhado em eixos-escola.json (${cid}.${campo}: ${hits.join(', ')})`);
        if (campo !== 'cr') {
          assert.ok(!RE_ELE_ELA_AUTOR.test(val || ''), `Regra 11: pronome Ele/Ela para autoria em eixos-escola.json (${cid}.${campo})`);
        }
      }
    }
  }

  for (const [cid, lista] of Object.entries(ficha)) {
    for (const it of lista) {
      for (const [campo, val] of [['tx', it.tx], ['cu', it.cu], ['cr', it.cr]]) {
        const hits = detectarGeneroAdivinhado(val || '');
        assert.equal(hits.length, 0, `Regra 11: gênero adivinhado em ficha-estudos.json (${cid}.${campo}: ${hits.join(', ')})`);
        if (campo !== 'cr') {
          assert.ok(!RE_ELE_ELA_AUTOR.test(val || ''), `Regra 11: pronome Ele/Ela para autoria em ficha-estudos.json (${cid}.${campo})`);
        }
      }
    }
  }

  for (const a of atrativos) {
    const hits = detectarGeneroAdivinhado(a.resumo || '');
    assert.equal(hits.length, 0, `Regra 11: gênero adivinhado em atrativos.json (${a.id}: ${hits.join(', ')})`);
  }

  for (const [id, d] of Object.entries(detalhes)) {
    assert.ok(
      !/\bn[aã]o conferi\b/i.test(JSON.stringify(d)),
      `Regra 9: primeira pessoa "Não conferi" em atrativos-detalhes.json (${id})`,
    );
  }

  // 2. Trabalhos pronto sem escopo: 0 em cidades novas (fora da base legada de 145) e teto global <= 523
  const cidadesLegadasSemEscopo = new Set([...eixos.eixos.flatMap((e) => e.cidades || [])]);
  let totalSemEscopo = 0;
  for (const [cid, lista] of Object.entries(eixos.porCidade)) {
    const nSem = lista.filter((t) => t.s === 'pronto' && !t.escopo).length;
    totalSemEscopo += nSem;
    if (!cidadesLegadasSemEscopo.has(cid)) {
      assert.equal(nSem, 0, `Cidade nova ${cid} não pode ter trabalho pronto sem campo escopo`);
    }
  }
  assert.equal(totalSemEscopo, 0, `Total de trabalhos pronto sem escopo deve ser 0 (encontrados ${totalSemEscopo})`);

  // 3. Links ruins em trabalhos pronto: ZERADO no PR P10a (15/12/2026) — zero exceções permitidas
  const EXCECOES_LINKS_RUINS_PRONTO = {};
  const ruinsPorCidade = {};
  for (const [cid, lista] of Object.entries(eixos.porCidade)) {
    const ruins = lista.filter((t) => t.s === 'pronto' && classificarLinkRuim(t.u, t.us));
    if (ruins.length) ruinsPorCidade[cid] = ruins.length;
  }
  for (const [cid, qtd] of Object.entries(ruinsPorCidade)) {
    const teto = EXCECOES_LINKS_RUINS_PRONTO[cid] || 0;
    assert.ok(qtd <= teto, `Trabalho pronto com link inválido/lista em ${cid} (${qtd} > teto ${teto})`);
  }
  for (const [cid, teto] of Object.entries(EXCECOES_LINKS_RUINS_PRONTO)) {
    assert.equal(ruinsPorCidade[cid] || 0, teto, `Atualize EXCECOES_LINKS_RUINS_PRONTO para ${cid}`);
  }
});

test('13c P2: selecionarPesquisaParaAula escolhe pesquisa pertinente ou usa rótulo do tipo real', () => {
  // 1. Prefere pesquisa municipal pertinente mesmo quando IBGE vem primeiro
  const sel1 = selecionarPesquisaParaAula([
    { tipo: 'dado_oficial', escopo: 'municipio', cr: 'IBGE' },
    { tipo: 'pesquisa', escopo: 'regiao', cr: 'Regional' },
    { tipo: 'pesquisa', escopo: 'municipio', pertinencia: 'lugar', cr: 'Municipal' },
  ]);
  assert.equal(sel1?.item.cr, 'Municipal');
  assert.equal(sel1?.rotulo, 'Pesquisa para preparar a aula');
  assert.equal(sel1?.ehPesquisa, true);

  // 2. Nunca rotula pesquisa marcada como coleta ou dado_oficial como "Pesquisa para preparar a aula"
  const sel2 = selecionarPesquisaParaAula([
    { tipo: 'dado_oficial', escopo: 'municipio', cr: 'IBGE' },
    { tipo: 'pesquisa', escopo: 'municipio', pertinencia: 'coleta', cr: 'Coleta técnica' },
  ]);
  assert.equal(sel2?.ehPesquisa, false);
  assert.equal(sel2?.rotulo, rotuloTipoObra('dado_oficial', 'pt'));
  assert.ok(!/Pesquisa para preparar a aula/i.test(sel2?.rotulo || ''));
});

test('Plano 17 (P17.9): alarme de lote exige 5 confere na 1ª rodada, dispara com 1 erro e exige 10 novas após devolução', () => {
  const cab = 'tarefa,semente,cidade,titulo,fonte,veredito,rodada';
  const cincoOk = [
    cab,
    'T2.7,1,C1,O1,https://a.edu/1,confere,1',
    'T2.7,1,C2,O2,https://a.edu/2,confere,1',
    'T2.7,1,C3,O3,https://a.edu/3,confere,1',
    'T2.7,1,C4,O4,https://a.edu/4,confere,1',
    'T2.7,1,C5,O5,https://a.edu/5,confere,1',
  ].join('\n');
  const r1 = avaliarCsvAlarme(cincoOk);
  assert.equal(r1.ok, true);
  assert.match(r1.motivo, /não marca o restante do lote como conferido/i);

  const umErro = `${cincoOk}\nT2.7,1,C6,O6,https://a.edu/6,corrigir,1`;
  const rErro = avaliarCsvAlarme(umErro);
  assert.equal(rErro.ok, false);
  assert.match(rErro.motivo, /10 fichas novas/);

  const rodada2Com5 = [
    cab,
    'T2.7,2,C1,O1,https://a.edu/1,confere,2',
    'T2.7,2,C2,O2,https://a.edu/2,confere,2',
    'T2.7,2,C3,O3,https://a.edu/3,confere,2',
    'T2.7,2,C4,O4,https://a.edu/4,confere,2',
    'T2.7,2,C5,O5,https://a.edu/5,confere,2',
  ].join('\n');
  assert.equal(avaliarCsvAlarme(rodada2Com5).ok, false, 'Rodada 2 após devolução deve rejeitar apenas 5 fichas');

  const rodada2Com10 = [
    rodada2Com5,
    'T2.7,2,C6,O6,https://a.edu/6,confere,2',
    'T2.7,2,C7,O7,https://a.edu/7,confere,2',
    'T2.7,2,C8,O8,https://a.edu/8,confere,2',
    'T2.7,2,C9,O9,https://a.edu/9,confere,2',
    'T2.7,2,C10,O10,https://a.edu/10,confere,2',
  ].join('\n');
  assert.equal(avaliarCsvAlarme(rodada2Com10).ok, true, 'Rodada 2 com 10 fichas distintas confere deve passar no alarme');

  const wf = fs.readFileSync(path.join(root, '.github/workflows/leitura-claude.yml'), 'utf8');
  assert.match(wf, /Alarme de lote/i, 'Workflow da Regra 25 deve usar o nome alarme de lote');
  assert.doesNotMatch(wf, /port[aã]o|lote conferido/i, 'Workflow não deve chamar o alarme de portão nem de lote conferido');
});

test('Plano 18 (P18.1): alarme de lote vale para P18.2 e P18.3, falha sem CSV e passa com 10 confere', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'te-amo-p18-alarme-'));
  try {
    // 1. Sem CSV -> falha para P18.2 e P18.3
    const sem2 = executarAlarmeLote({ tituloPr: 'P18.2: triagem completa da D13 e ordem das aulas', baseDir: tmp });
    assert.equal(sem2.aplicavel, true);
    assert.equal(sem2.ok, false);
    assert.match(sem2.mensagem, /leitura-claude-p18-2\.csv/);

    const sem3 = executarAlarmeLote({ tituloPr: 'P18.3: leituras 6º ao 9º ano nas candidatas', baseDir: tmp });
    assert.equal(sem3.aplicavel, true);
    assert.equal(sem3.ok, false);
    assert.match(sem3.mensagem, /leitura-claude-p18-3\.csv/);

    // 2. Tarefa P18.1 e P18.4 fora do alarme
    assert.equal(executarAlarmeLote({ tituloPr: 'P18.1: kit do piloto', baseDir: tmp }).aplicavel, false);
    assert.equal(executarAlarmeLote({ tituloPr: 'P18.4: pacote leitura humana', baseDir: tmp }).aplicavel, false);

    // 3. Com 9 confere falha (< 10); com 10 confere passa
    const diaDir = path.join(tmp, '2026-12-16');
    fs.mkdirSync(diaDir, { recursive: true });
    const cab = 'tarefa,semente,cidade,titulo,fonte,veredito,rodada';
    const nove = [cab, ...Array.from({ length: 9 }, (_, i) => `P18.2,1,C${i},O${i},https://a.edu/${i},confere,1`)].join('\n');
    fs.writeFileSync(path.join(diaDir, 'leitura-claude-p18-2.csv'), nove + '\n', 'utf8');
    assert.equal(executarAlarmeLote({ tituloPr: 'P18.2: triagem', baseDir: tmp }).ok, false, 'P18.2 com 9 confere deve falhar');

    const dez2 = `${nove}\nP18.2,1,C9,O9,https://a.edu/9,confere,1\n`;
    fs.writeFileSync(path.join(diaDir, 'leitura-claude-p18-2.csv'), dez2, 'utf8');
    assert.equal(executarAlarmeLote({ tituloPr: 'P18.2: triagem', baseDir: tmp }).ok, true, 'P18.2 com 10 confere deve passar');

    const dez3 = [cab, ...Array.from({ length: 10 }, (_, i) => `P18.3,1,C${i},O${i},https://a.edu/p${i},confere,1`)].join('\n') + '\n';
    fs.writeFileSync(path.join(diaDir, 'leitura-claude-p18-3.csv'), dez3, 'utf8');
    assert.equal(executarAlarmeLote({ tituloPr: 'P18.3: leituras', baseDir: tmp }).ok, true, 'P18.3 com 10 confere deve passar');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('Plano 17 (P17.2 / D21): toda cidade principal tem >= 2 pesquisas próprias pronto com pertinencia: "lugar"', () => {
  const rede = lerJson('src/data/rede-parana.json');
  const eixos = lerJson('src/data/eixos-escola.json');
  const principais = rede.cidades.filter((c) => c.nivel !== 'regional');
  assert.ok(principais.length > 0, 'Deve haver cidades principais na rede');

  const violacoes = [];
  for (const c of principais) {
    const lista = eixos.porCidade[c.nome] || [];
    const propriasLugar = lista.filter(
      (t) =>
        t.s === 'pronto' &&
        t.tipo === 'pesquisa' &&
        t.escopo === 'municipio' &&
        t.pertinencia === 'lugar',
    );
    if (propriasLugar.length < 2) {
      violacoes.push(`${c.nome} (${propriasLugar.length} pesquisa(s) própria(s) lugar)`);
    }
  }
  assert.deepEqual(
    violacoes,
    [],
    `D21 violada: cidades principais com menos de 2 pesquisas próprias pronto pertinencia="lugar": ${violacoes.join(', ')}`,
  );
});

test('Plano 18 (P18.3): candidatas <= 20 pal/frase, 0 perguntas > 25 pal, 100% das frases no mapa e leituraAprofundada obrigatória', () => {
  const leituras = lerJson('src/data/leituras-cidades.json');
  const eixos = lerJson('src/data/eixos-escola.json');
  const candidatas = montarCandidatasPiloto({ dataDir: path.join(root, 'src/data') });
  assert.equal(candidatas.length, 15, 'Esperadas 15 cidades candidatas ao piloto');

  // 1. Nenhuma cidade da rede tem pergunta norteadora acima de 25 palavras
  const perguntasLongas = [];
  for (const [cid, val] of Object.entries(leituras)) {
    const n = String(val?.pergunta || '').trim().split(/\s+/).filter(Boolean).length;
    if (n > 25) perguntasLongas.push(`${cid} (${n})`);
  }
  assert.deepEqual(perguntasLongas, [], `Perguntas > 25 palavras: ${perguntasLongas.join(', ')}`);

  // 2. Carrega mapa-frases-p18-3.csv (cidade, frase, url_ficha)
  const mapaPath = path.join(root, 'trabalho/qualidade/2026-12-16/mapa-frases-p18-3.csv');
  assert.ok(fs.existsSync(mapaPath), 'mapa-frases-p18-3.csv ausente');
  const linhasMapa = fs.readFileSync(mapaPath, 'utf8').replace(/\r/g, '').split('\n').filter((l) => l.trim()).slice(1);
  const mapaPorCidade = new Map();
  for (const l of linhasMapa) {
    const [cidade, frase, urlFicha] = parseCsvLine(l).map((s) => (s || '').trim());
    if (!mapaPorCidade.has(cidade)) mapaPorCidade.set(cidade, []);
    mapaPorCidade.get(cidade).push({ frase, urlFicha });
  }

  // Guarda explícita: falha se uma cidade tiver leitura reescrita (no mapa ou candidata) sem leituraAprofundada
  const validarLeituraReescrita = (cidade, entrada, mapaCidade) => {
    if (!entrada || typeof entrada !== 'object') return { ok: false, motivo: `${cidade}: entrada inválida` };
    if (typeof entrada.leituraAprofundada !== 'string' || entrada.leituraAprofundada.trim().length < 80) {
      return { ok: false, motivo: `${cidade}: leitura reescrita sem campo leituraAprofundada` };
    }
    if (entrada.leituraAprofundada.trim() === String(entrada.texto || '').trim()) {
      return { ok: false, motivo: `${cidade}: leituraAprofundada idêntica ao texto reescrito` };
    }
    const m = medirPalavrasPorFraseTexto(entrada.texto);
    if (m.media > 20) return { ok: false, motivo: `${cidade}: média ${m.media} > 20 palavras/frase` };
    if (!Array.isArray(mapaCidade) || mapaCidade.length === 0) {
      return { ok: false, motivo: `${cidade}: ausente em mapa-frases-p18-3.csv` };
    }
    const frasesTexto = String(entrada.texto || '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+/).filter(Boolean);
    if (frasesTexto.length !== mapaCidade.length) {
      return { ok: false, motivo: `${cidade}: ${frasesTexto.length} frases no texto vs ${mapaCidade.length} no mapa` };
    }
    const urlsCidade = new Set((eixos.porCidade[cidade] || []).map((t) => t.u));
    for (let i = 0; i < frasesTexto.length; i++) {
      if (frasesTexto[i] !== mapaCidade[i].frase) {
        return { ok: false, motivo: `${cidade}: frase ${i + 1} diverge do mapa` };
      }
      if (!urlsCidade.has(mapaCidade[i].urlFicha)) {
        return { ok: false, motivo: `${cidade}: URL ${mapaCidade[i].urlFicha} ausente nas fichas da cidade` };
      }
    }
    return { ok: true };
  };

  // Prova negativa: reescrita sem leituraAprofundada falha
  assert.equal(
    validarLeituraReescrita('Teste', { texto: 'Frase curta. Outra frase.', pergunta: 'Pergunta curta?' }, [{ frase: 'Frase curta.', urlFicha: 'https://exemplo.org' }]).ok,
    false,
    'Guarda deve falhar quando cidade reescrita não traz leituraAprofundada',
  );

  // 3. Valida 100% das 15 candidatas e toda cidade presente no mapa de frases
  const cidadesReescritas = new Set([...candidatas.map((c) => c.municipio), ...mapaPorCidade.keys()]);
  for (const cid of cidadesReescritas) {
    const res = validarLeituraReescrita(cid, leituras[cid], mapaPorCidade.get(cid));
    assert.ok(res.ok, res.motivo);
  }

  // 4. Medição separada das candidatas no analisarQualidade
  const { resumo } = analisarQualidade({ dataDir: path.join(root, 'src/data') });
  assert.equal(resumo.legibilidadeLeituras.perguntasAcima25Palavras, 0);
  assert.equal(resumo.legibilidadeLeituras.candidatas.total, 15);
  assert.equal(resumo.legibilidadeLeituras.candidatas.ate20PalavrasFrase, 15);
  assert.ok(resumo.legibilidadeLeituras.candidatas.mediaPalavrasFrase <= 20);
  assert.ok(resumo.legibilidadeLeituras.restante.total > 0);
  assert.ok(resumo.legibilidadeLeituras.comLeituraAprofundada >= 15);

  // 5. Helper PT/EN/ES: renderiza cabeçalhos corretos e retorna vazio quando ausente
  const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  assert.equal(renderSecaoLeituraAprofundada('', 'pt', esc), '');
  assert.equal(renderSecaoLeituraAprofundada(undefined, 'en', esc), '');
  assert.equal(renderSecaoLeituraAprofundada(null, 'es', esc), '');
  assert.ok(renderSecaoLeituraAprofundada('Texto base.', 'pt', esc).includes('Para professores e ensino médio'));
  assert.ok(renderSecaoLeituraAprofundada('Texto base.', 'en', esc).includes('For teachers and high school'));
  assert.ok(renderSecaoLeituraAprofundada('Texto base.', 'es', esc).includes('Para docentes y enseñanza media'));
});



