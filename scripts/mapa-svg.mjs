// Gerador de mapa estático SVG para impressão de rotas e cidades (Frente 09, passo 2).
// Node puro usando public/geo/contorno-parana.geojson e projeção de scripts/cartografia.mjs.
// Regra 7: lugares em modoLeitura nunca recebem ponto ou coordenada no SVG.
import { readFileSync } from 'node:fs';
import { posicao } from './cartografia.mjs';
import { ehModoLeitura } from '../src/lib/modoLeitura.ts';

let contornoPathCache = null;

function caminhoGeo(g) {
  const seg = (pts, fechar = false) =>
    'M' + pts.map((c) => posicao(c, false).map(Math.round).join(',')).join(' ') + (fechar ? 'Z' : '');
  const c = g.coordinates;
  if (g.type === 'Polygon') return c.map((p) => seg(p, true)).join('');
  if (g.type === 'MultiPolygon') return c.flat().map((p) => seg(p, true)).join('');
  return '';
}

function obterContornoParana() {
  if (contornoPathCache) return contornoPathCache;
  const fc = JSON.parse(readFileSync('public/geo/contorno-parana.geojson', 'utf8'));
  contornoPathCache = caminhoGeo(fc.features[0].geometry);
  return contornoPathCache;
}

function esc(s) {
  return String(s || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function mapaRotaSvg(paradas, { titulo = 'Mapa do Paraná', somenteLeitura = false, desenharLinha = true } = {}) {
  const borda = obterContornoParana();
  const pontosVisiveis = somenteLeitura
    ? []
    : paradas
        .filter((a) => a && !ehModoLeitura(a) && Array.isArray(a.coords))
        .map((a, idx) => ({ a, num: idx + 1, xy: posicao(a.coords, false).map(Math.round) }));

  const linha =
    desenharLinha && pontosVisiveis.length >= 2
      ? `<polyline points="${pontosVisiveis.map((p) => p.xy.join(',')).join(' ')}" fill="none" stroke="#16443a" stroke-width="2.5" stroke-dasharray="6 4"/>`
      : '';

  const marcadores = pontosVisiveis
    .map(
      ({ xy: [x, y], num, a }) =>
        `<g data-parada-svg="${esc(a.id)}" transform="translate(${x} ${y})"><circle r="11" fill="#ffffff" stroke="#0c3c33" stroke-width="2.4"/><text y="4" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="#0c3c33">${num}</text></g>`,
    )
    .join('');

  const notaLeitura =
    pontosVisiveis.length === 0
      ? `<text x="300" y="232" text-anchor="middle" font-family="system-ui,sans-serif" font-size="14" font-weight="600" fill="#0c3c33">Percurso de leitura — sem pontos de acesso no mapa</text>`
      : '';

  return `<svg class="mapa-estatico-svg" viewBox="0 0 600 450" role="img" aria-label="Mapa simplificado do Paraná: ${esc(titulo)}">
  <path d="${borda}" fill="#f6f1e7" stroke="#0c3c33" stroke-width="2.2"/>
  ${linha}
  ${marcadores}
  ${notaLeitura}
</svg>`;
}
