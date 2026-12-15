import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import {
  EMAIL_CONTATO_NCS,
  textoConfirmadoPor,
  urlSugerirCorrecaoCidade,
  urlSugerirCorrecaoLugar,
} from '../src/lib/conferidoEm.ts';

test('Frente 03: helpers de correção e confirmação institucional geram mailto e crédito sem alegar parceria', () => {
  assert.equal(EMAIL_CONTATO_NCS, 'contato@ncs.org.br');

  const urlLugar = urlSugerirCorrecaoLugar('Museu do Milênio', 'pru-museu-do-milenio');
  assert.ok(urlLugar.startsWith('mailto:contato@ncs.org.br?subject='), urlLugar);
  assert.ok(decodeURIComponent(urlLugar).includes('pru-museu-do-milenio'));

  const urlCidade = urlSugerirCorrecaoCidade('Prudentópolis');
  assert.ok(urlCidade.startsWith('mailto:contato@ncs.org.br?subject='), urlCidade);
  assert.ok(decodeURIComponent(urlCidade).includes('Prudentópolis'));

  const linha = textoConfirmadoPor({
    confirmadoPor: { quem: 'Museu do Milênio (Prudentópolis)', data: '2026-12-14' },
  });
  assert.equal(linha, 'Informação confirmada por Museu do Milênio (Prudentópolis), em 14/12/2026.');
  assert.ok(!/parceria/i.test(linha));
  assert.equal(textoConfirmadoPor({}), '');
});

test('Frente 03: nre-municipios.json cobre 399/399 municípios do Paraná e atrativos-detalhes tem confirmações válidas', () => {
  const municipios = JSON.parse(readFileSync('src/data/municipios.json', 'utf8'));
  const nres = JSON.parse(readFileSync('src/data/nre-municipios.json', 'utf8'));
  assert.equal(nres.totalNres, 32);
  const nomesNre = new Set();
  for (const m of municipios) {
    const info = nres.municipios[m.nome];
    assert.ok(info && info.nre && /^https:\/\//.test(info.url), `NRE ausente ou inválido para ${m.nome}`);
    assert.ok(!/^NRE\s+/i.test(info.nre), `Prefixo redundante "NRE " em ${m.nome}: "${info.nre}"`);
    nomesNre.add(info.nre);
  }
  assert.equal(nomesNre.size, 32, `Esperados 32 NREs distintos sem prefixo redundante, encontrados ${nomesNre.size}`);

  const detalhes = JSON.parse(readFileSync('src/data/atrativos-detalhes.json', 'utf8'));
  const confirmados = Object.entries(detalhes).filter(([, d]) => d?.confirmadoPor?.quem);
  assert.ok(confirmados.length >= 6, `Esperado >= 6 fichas com confirmadoPor, encontrado ${confirmados.length}`);
  for (const [id, d] of confirmados) {
    assert.match(d.confirmadoPor.data, /^\d{4}-\d{2}-\d{2}$/, `Data inválida em confirmadoPor de ${id}`);
    assert.ok(!/parceria/i.test(d.confirmadoPor.quem), `Palavra parceria em confirmadoPor de ${id}`);
  }
});

test('Frente 03: modelos de mensagem (Regra 17) e nota Turismo na Escola (D7) estão versionados', () => {
  assert.ok(existsSync('docs/planejamento/modelos/mensagens-rede.md'));
  const modelos = readFileSync('docs/planejamento/modelos/mensagens-rede.md', 'utf8');
  assert.ok(/Regra 17/i.test(modelos), 'modelos/mensagens-rede.md deve explicitar Regra 17');
  assert.ok(existsSync('docs/planejamento/notas/turismo-na-escola.md'));
  const nota = readFileSync('docs/planejamento/notas/turismo-na-escola.md', 'utf8');
  assert.ok(nota.includes('12.550'), 'Nota deve citar Decreto 12.550/2026');
});
