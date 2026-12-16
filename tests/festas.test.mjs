// Testes da Frente 06: integridade de festas.json e bloqueio de edições vencidas (passo 7).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const festas = JSON.parse(readFileSync('src/data/festas.json', 'utf8'));
const municipios = new Set(JSON.parse(readFileSync('src/data/municipios.json', 'utf8')).map((m) => m.nome));
const eixosEscola = JSON.parse(readFileSync('src/data/eixos-escola.json', 'utf8'));

function validarEdicaoVigente(f, hojeIso) {
  if (!f.edicao) return { ok: true };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(f.edicao.fim || ''))) {
    return { ok: false, motivo: `edicao.fim inválido em ${f.id}` };
  }
  if (f.edicao.fim < hojeIso) {
    return { ok: false, motivo: `Festa "${f.nome}" (${f.cidade}) tem edição vencida (fim=${f.edicao.fim} < ${hojeIso})` };
  }
  if (f.edicao.fonte && !/^https:\/\/[^\s]+$/.test(f.edicao.fonte)) {
    return { ok: false, motivo: `edicao.fonte inválida em ${f.id}` };
  }
  return { ok: true };
}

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

  // Preserva casos sensíveis migrados do calendário anterior e bloqueia duplicatas na mesma cidade
  const colomboUvas = festas.filter((f) => f.cidade === 'Colombo' && /uva/i.test(f.nome));
  assert.equal(colomboUvas.length, 1, 'Festa da Uva de Colombo deve aparecer apenas uma vez (com aviso de cancelamento)');
  assert.ok(/23\/11\/2026/.test(colomboUvas[0].aviso || ''), 'Aviso oficial de cancelamento da Festa da Uva de Colombo 2027 deve ser preservado');
  const congadaLapa = festas.find((f) => f.cidade === 'Lapa' && /congada/i.test(f.nome));
  assert.ok(congadaLapa && /acordo/i.test(congadaLapa.aviso || congadaLapa.oQueCelebra), 'Nota ética da Congada da Lapa deve ser preservada');

  // Guarda geral contra duplicatas óbvias (mesma cidade + mesmo núcleo nominal)
  const STOP = new Set(['festa', 'festival', 'feira', 'romaria', 'procissao', 'expo', 'estadual', 'nacional', 'municipal', 'internacional', 'tradicional', 'anual', 'musica', 'pop', 'nossa', 'senhora', 'santo', 'santa', 'parana', 'cidade']);
  const tokensNucleo = (s) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !STOP.has(w));
  const porCidade = new Map();
  for (const f of festas) {
    if (!porCidade.has(f.cidade)) porCidade.set(f.cidade, []);
    porCidade.get(f.cidade).push(f);
  }
  for (const [cid, arr] of porCidade.entries()) {
    const tokensCidade = new Set(tokensNucleo(cid));
    for (let i = 0; i < arr.length; i++) {
      const ta = tokensNucleo(arr[i].nome).filter((w) => !tokensCidade.has(w));
      for (let j = i + 1; j < arr.length; j++) {
        if (arr[i].mes !== null && arr[j].mes !== null && arr[i].mes !== arr[j].mes) continue;
        const tb = new Set(tokensNucleo(arr[j].nome).filter((w) => !tokensCidade.has(w)));
        const comuns = ta.filter((w) => tb.has(w));
        assert.ok(
          !(comuns.length >= 1 && (comuns.length === ta.length || comuns.length === tb.size)),
          `Possível festa duplicada em ${cid}: "${arr[i].nome}" (${arr[i].id}) vs "${arr[j].nome}" (${arr[j].id})`,
        );
      }
    }
  }
});

test('Frente 06 (passo 7): nenhuma festa possui data de edição vencida (edicao.fim < hoje)', () => {
  const hojeIso = new Date().toISOString().slice(0, 10);
  for (const f of festas) {
    const res = validarEdicaoVigente(f, hojeIso);
    assert.ok(res.ok, `${res.motivo}. Remova edicao ou atualize com fonte oficial vigente.`);
  }
});

test('H7: validação determinística de edição vencida/ativa e créditos bibliográficos integrais em festas.json (Regra 4)', () => {
  assert.equal(
    validarEdicaoVigente({ id: 'vencida', nome: 'Festa Exemplo', cidade: 'Curitiba', edicao: { fim: '2026-12-10' } }, '2026-12-15').ok,
    false,
    'Edição com fim anterior à data de referência deve falhar',
  );
  assert.equal(
    validarEdicaoVigente({ id: 'ativa', nome: 'Festa Exemplo', cidade: 'Curitiba', edicao: { fim: '2026-12-20', fonte: 'https://ncs.org.br/' } }, '2026-12-15').ok,
    true,
    'Edição vigente deve ser aceita',
  );
  assert.equal(
    validarEdicaoVigente({ id: 'malformada', nome: 'Festa Exemplo', cidade: 'Curitiba', edicao: { fim: '15/12/2026' } }, '2026-12-15').ok,
    false,
    'Data fora do formato YYYY-MM-DD deve falhar',
  );

  const creditosPorCidade = new Map(
    Object.entries(eixosEscola.porCidade).map(([cid, lista]) => [cid, new Set(lista.map((t) => `${t.cr}||${t.u}`))]),
  );
  for (const f of festas) {
    if (!f.pesquisa) continue;
    assert.ok(typeof f.pesquisa.cr === 'string' && f.pesquisa.cr.trim().length >= 15, `Crédito vazio em ${f.id}`);
    assert.ok(!/(\.\.\.|…)$/.test(f.pesquisa.cr.trim()), `Regra 4: crédito truncado em ${f.id}: ${f.pesquisa.cr}`);
    assert.match(String(f.pesquisa.u || ''), /^https:\/\/[^\s]+$/, `URL de pesquisa inválida em ${f.id}`);
    const pares = creditosPorCidade.get(f.cidade);
    assert.ok(
      pares && pares.has(`${f.pesquisa.cr}||${f.pesquisa.u}`),
      `Pesquisa em ${f.id} (${f.cidade}) deve corresponder integralmente a uma entrada de eixos-escola.json`,
    );
  }
});
