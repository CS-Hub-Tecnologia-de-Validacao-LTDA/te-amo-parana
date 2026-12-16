// Plano 15, P2: prova pública (edição, CITATION.cff, metadados de DOI e erratas).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { coletarConfirmacoesPorGrau, GRAUS_CONF_VALIDOS, normalizarUrlConf } from '../scripts/sincronizar-conf.mjs';

const json = (p) => JSON.parse(readFileSync(p, 'utf8'));

test('P2: edição numerada e datada em src/data/edicao.json', () => {
  const ed = json('src/data/edicao.json');
  assert.match(ed.edicao, /^\d{4}\.\d{2}$/);
  assert.match(ed.inicio, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(ed.inicio.startsWith(ed.edicao.replace('.', '-')), 'A data de início deve cair no mês da edição');
  assert.ok(ed.doi === null || /^10\.\d{4,}\/\S+$/.test(ed.doi), 'DOI vazio até ser publicado, ou no formato 10.xxxx/...');
  assert.ok(!/\b(decis[aã]o\s+D\d+|Guilherme|agente|onda|lote)\b/i.test(ed.nota || ''), `Regra 9: conversa de processo em edicao.json.nota: ${ed.nota}`);
});

test('P2: CITATION.cff e .zenodo.json existem e batem com a edição', () => {
  const ed = json('src/data/edicao.json');
  assert.ok(existsSync('CITATION.cff'), 'CITATION.cff ausente');
  const cff = readFileSync('CITATION.cff', 'utf8');
  assert.match(cff, /^cff-version: 1\.2\.0$/m);
  assert.match(cff, new RegExp(`^version: "${ed.edicao.replace('.', '\\.')}"$`, 'm'));
  assert.match(cff, /^license: CC-BY-4\.0$/m);
  assert.match(cff, /^title: /m);
  assert.match(cff, /^authors:/m);
  const z = json('.zenodo.json');
  assert.equal(z.version, ed.edicao);
  assert.equal(z.license, 'cc-by-4.0');
  assert.equal(z.upload_type, 'dataset');
  assert.ok(Array.isArray(z.creators) && z.creators.length > 0);
  assert.ok(!/verificad/i.test(JSON.stringify(z)) && !/verificad/i.test(cff));
});

test('P2: erratas com data, PR, tipo conhecido e texto sem conversa de processo', () => {
  const e = json('src/data/erratas.json');
  assert.ok(e.politica && e.politica.length > 40);
  assert.ok(!/\b(agente|onda|lote|decis[aã]o\s+D\d+)\b/i.test(e.politica), `Conversa de processo na política da errata: ${e.politica}`);
  const tipos = new Set(['credito', 'escopo', 'licenca', 'linha', 'pertinencia', 'retirada', 'conteudo']);
  const municipiosPr = new Set(json('src/data/municipios.json').map((m) => m.nome));
  for (const it of e.itens) {
    assert.match(it.data, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(Number.isInteger(it.pr) && it.pr > 0);
    assert.ok(tipos.has(it.tipo), `Tipo desconhecido: ${it.tipo}`);
    assert.ok(it.texto.length >= 30);
    assert.ok(!/\b(agente|onda|lote)\b/i.test(it.texto), `Conversa de processo na errata: ${it.texto}`);
    for (const c of it.cidades) assert.ok(municipiosPr.has(c), `Município inexistente na errata: ${c}`);
  }
});

test('Plano 17 (P17.1): campo conf só aceita agente|claude|humano e bloqueia humano/claude sem CSV correspondente', () => {
  const eixos = json('src/data/eixos-escola.json');
  const { claudeSet, humanoSet } = coletarConfirmacoesPorGrau();

  for (const [cid, lista] of Object.entries(eixos.porCidade || {})) {
    for (const it of lista) {
      if (it.conf === undefined) continue;
      assert.ok(GRAUS_CONF_VALIDOS.has(it.conf), `conf inválido em ${cid}: ${it.conf}`);
      const chave = `${cid}||${normalizarUrlConf(it.u)}`;
      if (it.conf === 'humano') {
        assert.ok(
          humanoSet.has(chave),
          `P17.1 violada: ficha em ${cid} marcada como conf="humano" sem registro confere em docs/leitura-humana/ (${it.u})`,
        );
      }
      if (it.conf === 'claude') {
        assert.ok(
          claudeSet.has(chave),
          `P17.1 violada: ficha em ${cid} marcada como conf="claude" sem registro confere em trabalho/qualidade/ (${it.u})`,
        );
      }
    }
  }
});
