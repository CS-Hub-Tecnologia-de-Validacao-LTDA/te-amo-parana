import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { carregarTraducoes, hashCamposTexto } from '../scripts/idiomas.mjs';

const PROIBIDAS_3_IDIOMAS =
  /\b(auditoria|auditad[oa]s?|certifica[çc][ãa]o\s+de\s+conformidade|assegura[çc][ãa]o\s+independente|verificad[oa]s?|cidade-dormit[óo]rio|audit|audited|auditing|compliance\s+certification|independent\s+assurance|verified|dormitory\s+town|bedroom\s+community|auditor[íi]a|certificaci[óo]n\s+de\s+conformidad|aseguramiento\s+independiente|ciudad\s+dormitorio)\b/i;

test('Frente 05: toda ficha de fichas-traduzir.csv tem traduções EN e ES completas com hashOriginal sincronizado', () => {
  const csv = readFileSync('docs/planejamento/dados/fichas-traduzir.csv', 'utf8').trim().split(/\r?\n/).slice(1);
  assert.equal(csv.length, 40, `Esperado 40 fichas prioritárias, obtido ${csv.length}`);

  const atrativos = new Map(JSON.parse(readFileSync('src/data/atrativos.json', 'utf8')).map((a) => [a.id, a]));
  const detalhes = JSON.parse(readFileSync('src/data/atrativos-detalhes.json', 'utf8'));
  const { atrativosEn, atrativosEs } = carregarTraducoes();
  const camposObr = ['nome', 'resumo', 'porQueVisitar', 'voceSabia', 'dicaPratica', 'horarios'];

  for (const linha of csv) {
    const id = linha.split(',')[0].trim();
    const a = atrativos.get(id);
    const d = detalhes[id];
    assert.ok(a && d, `Ficha inexistente em atrativos.json: ${id}`);

    const hashEsperado = hashCamposTexto({
      nome: a.nome,
      resumo: a.resumo,
      porQueVisitar: d.porQueVisitar || '',
      voceSabia: d.voceSabia || '',
      dicaPratica: d.dicaPratica || '',
      horarios: a.horarios || '',
    });

    for (const [lang, mapa] of [['en', atrativosEn], ['es', atrativosEs]]) {
      const tr = mapa[id];
      assert.ok(tr, `Tradução ${lang} ausente para ${id}`);
      assert.equal(tr.hashOriginal, hashEsperado, `Texto PT de ${id} mudou após tradução ${lang} (atualize src/data/i18n/atrativos.${lang}.json)`);
      for (const c of camposObr) {
        assert.ok(typeof tr[c] === 'string' && tr[c].trim().length > 0, `Campo ${c} vazio em ${lang}/${id}`);
        assert.ok(!PROIBIDAS_3_IDIOMAS.test(tr[c]), `Palavra proibida (Regra 8) em ${lang}/${id}.${c}: ${tr[c]}`);
      }
    }
  }
});

test('Frente 05: as 14 rotas estaduais têm traduções EN e ES completas, hashOriginal sincronizado e zero termos proibidos', () => {
  const roteiros = new Map(JSON.parse(readFileSync('src/data/roteiros.json', 'utf8')).map((r) => [r.id, r]));
  const passeios = new Map(JSON.parse(readFileSync('src/data/passeios.json', 'utf8')).map((p) => [p.id, p]));
  const { roteirosEn, roteirosEs } = carregarTraducoes();
  const ids = Object.keys(roteirosEn);
  assert.equal(ids.length, 14, `Esperado 14 rotas estaduais traduzidas, obtido ${ids.length}`);

  const camposObr = ['nome', 'subtitulo', 'descricao', 'tituloPasseio', 'convite', 'pergunta'];
  for (const id of ids) {
    const r = roteiros.get(id);
    const p = passeios.get(id);
    assert.ok(r && p, `Rota inexistente: ${id}`);
    const hashEsperado = hashCamposTexto({
      nome: r.nome,
      subtitulo: r.subtitulo,
      descricao: r.descricao,
      tituloPasseio: p.titulo,
      convite: p.convite,
      pergunta: p.pergunta,
    });
    for (const [lang, mapa] of [['en', roteirosEn], ['es', roteirosEs]]) {
      const tr = mapa[id];
      assert.ok(tr, `Rota ${id} ausente em ${lang}`);
      assert.equal(tr.hashOriginal, hashEsperado, `Texto PT da rota ${id} mudou após tradução ${lang}`);
      for (const c of camposObr) {
        assert.ok(typeof tr[c] === 'string' && tr[c].trim().length > 0, `Campo ${c} vazio em ${lang}/roteiro/${id}`);
        assert.ok(!PROIBIDAS_3_IDIOMAS.test(tr[c]), `Palavra proibida (Regra 8) em ${lang}/roteiro/${id}.${c}`);
        assert.ok(!/\b(Phase|Fase)\s+1\b/i.test(tr[c]), `Narrativa de Fase 1 em ${lang}/roteiro/${id}.${c}`);
      }
    }
  }
});
