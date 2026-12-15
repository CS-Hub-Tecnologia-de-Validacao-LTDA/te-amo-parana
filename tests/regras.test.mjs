// Testes-guarda gerais para as regras inegociáveis (Frente 12, passo 6).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  avisoSegundoNivelTexto,
  resumoCidadesRedeTexto,
  tituloSecaoPesquisas,
  tituloSeoCidade,
} from '../src/lib/segundoNivel.ts';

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

test('Regra 13: todo u, url, linkOficial, origem e licencaUrl em src/data/ usa https:// e nunca parana.pr.gov.br', () => {
  const dataDir = path.join(root, 'src/data');
  const camposUrl = new Set(['u', 'url', 'linkOficial', 'origem', 'licencaUrl']);

  function inspecionar(valor, arqRel, caminho) {
    if (Array.isArray(valor)) {
      valor.forEach((item, i) => inspecionar(item, arqRel, `${caminho}[${i}]`));
    } else if (valor && typeof valor === 'object') {
      for (const [k, v] of Object.entries(valor)) {
        if (camposUrl.has(k) && typeof v === 'string' && v.trim() !== '') {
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
      ? trabalhos.filter((t) => t.s === 'pronto' && t.escopo === 'regiao')
      : trabalhos.filter((t) => t.s === 'pronto' && t.escopo !== 'regiao');

    assert.ok(
      prontosNivel.length >= 2,
      `Cidade ${cid.nome} (${regional ? 'regional' : 'principal'}) tem apenas ${prontosNivel.length} trabalhos pronto do seu nível`,
    );

    const naoIbge = prontosNivel.filter((t) => !/\bibge\b/i.test(`${t.cr || ''} ${t.u || ''}`));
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
  const terr = lerJson('docs/planejamento/dados/territorios-oficiais.json');
  const nres = lerJson('docs/planejamento/dados/nre-municipios.json');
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
  const mapa = lerJson('docs/planejamento/dados/mapa-turismo-2026.json');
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
    /\bFase\s+[1-4]\b/,
    /As\s+10\s+maiores\s+cidades\s+s[ãa]o\s+as\s+portas\s+de\s+entrada/i,
    /r\.faseLabel/,
  ];
  for (const rel of arquivosUi) {
    const txt = fs.readFileSync(path.join(root, rel), 'utf8');
    for (const re of proibidosNorte) {
      assert.doesNotMatch(txt, re, `Narrativa superada (${re}) encontrada em ${rel}`);
    }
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
    const prontosReg = trabalhos.filter((t) => t.s === 'pronto' && t.escopo === 'regiao' && t.recorte);
    assert.ok(prontosReg.length >= 2, `Cidade regional ${cid.nome} exige >= 2 pronto com escopo=regiao e recorte`);
  }

  // Contrato dos textos e contagens do segundo nível
  assert.equal(
    tituloSeoCidade('Abatiá', true, true),
    'Abatiá (PR): a região nas pesquisas',
  );
  assert.match(avisoSegundoNivelTexto('Abatiá'), /Ainda não encontramos uma pesquisa feita só sobre Abatiá/);
  assert.match(tituloSecaoPesquisas('Abatiá', true), /pesquisas sobre a região/);
  assert.equal(
    resumoCidadesRedeTexto({ cidades: 145, cidadesRegionais: 12 }),
    '145 cidades com pesquisa própria e 12 pela pesquisa regional',
  );
});


