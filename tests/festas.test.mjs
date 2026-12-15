// Testes da Frente 06: integridade de festas.json e bloqueio de edições vencidas (passo 7).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const festas = JSON.parse(readFileSync('src/data/festas.json', 'utf8'));
const municipios = new Set(JSON.parse(readFileSync('src/data/municipios.json', 'utf8')).map((m) => m.nome));

test('Frente 06: festas.json tem formato válido, fontes oficiais HTTPS, cidades reais e >= 150 cidades', () => {
  assert.ok(Array.isArray(festas) && festas.length >= 150, `Esperado >= 150 festas, obtido ${festas.length}`);
  const ids = new Set();
  const cidades = new Set();

  for (const f of festas) {
    assert.ok(f.id && /^[a-z0-9-]+$/.test(f.id), `ID inválido em festas.json: ${f.id}`);
    assert.ok(!ids.has(f.id), `ID duplicado em festas.json: ${f.id}`);
    ids.add(f.id);

    assert.ok(municipios.has(f.cidade), `Cidade inválida em festas.json: ${f.cidade}`);
    cidades.add(f.cidade);

    assert.ok(typeof f.nome === 'string' && f.nome.trim().length >= 3, `Nome inválido em ${f.id}`);
    assert.ok(f.mes === null || (Number.isInteger(f.mes) && f.mes >= 1 && f.mes <= 12), `Mês inválido em ${f.id}: ${f.mes}`);
    assert.ok(typeof f.periodo === 'string' && f.periodo.trim().length >= 3, `Período ausente em ${f.id}`);
    assert.ok(typeof f.oQueCelebra === 'string' && f.oQueCelebra.trim().length >= 15, `oQueCelebra curto em ${f.id}`);
    assert.ok(typeof f.linha === 'string' && f.linha.trim().length >= 3, `Linha ausente em ${f.id}`);

    assert.ok(f.fonte && typeof f.fonte.label === 'string' && f.fonte.label.trim().length >= 3, `fonte.label ausente em ${f.id}`);
    assert.match(String(f.fonte.url || ''), /^https:\/\/[^\s]+$/, `fonte.url inválida em ${f.id}: ${f.fonte?.url}`);
    assert.doesNotMatch(String(f.fonte.url || ''), /parana\.pr\.gov\.br/i, `Domínio proibido em ${f.id}`);
    assert.match(String(f.fonte.lidoEm || ''), /^\d{4}-\d{2}-\d{2}$/, `fonte.lidoEm inválido em ${f.id}`);
  }

  assert.ok(cidades.size >= 150, `Esperado >= 150 cidades em festas.json (critério Frente 06), obtido ${cidades.size}`);

  // Preserva casos sensíveis migrados do calendário anterior
  const colomboUva = festas.find((f) => f.cidade === 'Colombo' && /uva/i.test(f.nome));
  assert.ok(colomboUva && /23\/11\/2026/.test(colomboUva.aviso || ''), 'Aviso oficial de cancelamento da Festa da Uva de Colombo 2027 deve ser preservado');
  const congadaLapa = festas.find((f) => f.cidade === 'Lapa' && /congada/i.test(f.nome));
  assert.ok(congadaLapa && /acordo/i.test(congadaLapa.aviso || congadaLapa.oQueCelebra), 'Nota ética da Congada da Lapa deve ser preservada');
});

test('Frente 06 (passo 7): nenhuma festa possui data de edição vencida (edicao.fim < hoje)', () => {
  const hojeIso = new Date().toISOString().slice(0, 10);
  for (const f of festas) {
    if (!f.edicao) continue;
    assert.match(String(f.edicao.fim || ''), /^\d{4}-\d{2}-\d{2}$/, `edicao.fim inválido em ${f.id}`);
    assert.ok(
      f.edicao.fim >= hojeIso,
      `Festa "${f.nome}" (${f.cidade}) tem edição vencida (fim=${f.edicao.fim} < ${hojeIso}). Remova edicao ou atualize com fonte oficial vigente.`,
    );
    if (f.edicao.fonte) {
      assert.match(f.edicao.fonte, /^https:\/\/[^\s]+$/, `edicao.fonte inválida em ${f.id}`);
    }
  }
});
