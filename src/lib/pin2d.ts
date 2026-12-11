import type { CategoriaId } from '../types';
import { PATHS_CATEGORIA } from './icones';

/**
 * Medalhões SVG sob demanda usados exclusivamente no Mapa2DFallback (não entra no chunk inicial WebGL).
 */
export function pinMedalhaoSvg(
  cat: CategoriaId,
  cor: string,
  opts: { visitado?: boolean; numeroRoteiro?: number; destaque?: boolean; compacto?: boolean } = {},
): string {
  const { visitado = false, numeroRoteiro, destaque = false, compacto = false } = opts;

  if (compacto && typeof numeroRoteiro !== 'number') {
    const borda = visitado ? '#D89620' : '#FFFDF8';
    return `<svg class="pin-svg pin-svg-compact" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <circle cx="7" cy="7" r="4.8" fill="${cor}" stroke="${borda}" stroke-width="1.6"/>
      ${visitado ? '<path d="M4.8 7.1l1.5 1.5 3-3.1" fill="none" stroke="#FFFDF8" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' : ''}
    </svg>`;
  }

  const anelExterno = visitado ? '#D89620' : destaque ? '#F6F1E7' : '#FFFDF8';
  const badgeVisitado = visitado
    ? `<circle cx="29.5" cy="7.5" r="6" fill="#D89620" stroke="#FFFDF8" stroke-width="1.8"/><path d="M26.9 7.5l1.7 1.7 3.4-3.5" fill="none" stroke="#FFFDF8" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`
    : '';

  const centro =
    typeof numeroRoteiro === 'number'
      ? `<text x="18" y="21.5" text-anchor="middle" font-family="'IBM Plex Mono', monospace" font-size="13.5" font-weight="700" fill="#FFFDF8">${numeroRoteiro}</text>`
      : `<g transform="translate(8.5, 7.5) scale(0.8)" color="#FFFDF8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${PATHS_CATEGORIA[cat]}</g>`;

  return `<svg class="pin-svg" width="32" height="37" viewBox="0 0 36 42" aria-hidden="true">
    <path d="M18 39.5L12.6 31.2A14.2 14.2 0 1 1 23.4 31.2L18 39.5Z" fill="${cor}" stroke="${anelExterno}" stroke-width="2.4"/>
    ${destaque && !visitado ? '<circle cx="18" cy="17.2" r="11.2" fill="none" stroke="#FFFDF8" stroke-opacity="0.45" stroke-width="1"/>' : ''}
    ${centro}
    ${badgeVisitado}
  </svg>`;
}
