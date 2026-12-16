// Testes da Frente 09: mapa estático SVG (respeitando Regra 7) e fontes >= 10pt na impressão.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { mapaRotaSvg } from '../scripts/mapa-svg.mjs';

const atrativos = JSON.parse(readFileSync('src/data/atrativos.json', 'utf8'));

test('mapaRotaSvg gera contorno do Paraná e numera apenas paradas visitáveis (Regra 7)', () => {
  const visitaveis = atrativos.filter((a) => !a.modoLeitura && !/restrito/i.test(String(a.acesso || '')) && Array.isArray(a.coords)).slice(0, 3);
  const reservado = atrativos.find((a) => a.modoLeitura);
  assert.ok(visitaveis.length === 3 && reservado, 'Amostra de lugares ausente');

  const svg = mapaRotaSvg([...visitaveis, reservado], { titulo: 'Rota teste', somenteLeitura: false });
  assert.ok(svg.includes('<svg') && svg.includes('viewBox="0 0 600 450"'), 'SVG do Paraná deve ser gerado');
  assert.ok(svg.includes('<polyline'), 'Rota com >= 2 pontos visitáveis deve traçar linha');
  for (const a of visitaveis) {
    assert.ok(svg.includes(`data-parada-svg="${a.id}"`), `Parada visitável ausente no SVG: ${a.id}`);
  }
  assert.ok(!svg.includes(`data-parada-svg="${reservado.id}"`), `Regra 7 violada: modoLeitura ${reservado.id} recebeu ponto no SVG`);

  const svgLeitura = mapaRotaSvg(visitaveis, { titulo: 'Leitura teste', somenteLeitura: true });
  assert.ok(!svgLeitura.includes('data-parada-svg='), 'Rota somenteLeitura não deve ter pinos no SVG');
  assert.ok(svgLeitura.includes('Percurso de leitura'), 'Rota somenteLeitura deve avisar ausência de pontos');
});

test('CSS de impressão de rotas, cidades, lugares, aulas e 4º ano não usa fonte menor que 10pt', () => {
  for (const arquivo of ['src/styles/passeios.css', 'src/styles/hub.css', 'src/styles/quarto-ano.css', 'src/styles/aulas.css', 'src/styles/lugares.css']) {
    const css = readFileSync(arquivo, 'utf8');
    const inicio = css.indexOf('@media print');
    assert.ok(inicio !== -1, `@media print ausente em ${arquivo}`);
    const blocoPrint = css.slice(inicio);
    const matches = [...blocoPrint.matchAll(/(?:font-size\s*:\s*|font\s*:[^;{}]*?\b)(\d+(?:\.\d+)?)pt\b/gi)];
    assert.ok(matches.length > 0, `Nenhum tamanho de fonte em pt encontrado em @media print de ${arquivo}`);
    for (const m of matches) {
      const pt = Number(m[1]);
      assert.ok(pt >= 10, `Fonte menor que 10pt (${pt}pt) em @media print de ${arquivo}`);
    }
  }
});
