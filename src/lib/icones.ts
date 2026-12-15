import type { Atrativo, CategoriaId } from '../types';
import { formatarCoordsDms } from './geo.ts';
import { escapeHtml } from './html.ts';
import { ehModoLeitura } from './modoLeitura.ts';

/**
 * Identidade gráfica autoral do Te Amo Paraná:
 * - Marca: Araucaria angustifolia em silhueta candelabro ascendente (Paranismo / Poty Lazzarotto)
 *   sobre o horizonte dourado dos três planaltos e das águas do Iguaçu.
 * - Ícones de categoria: grid 24x24, stroke 1.65 uniforme, legíveis em 13px.
 * - Ícones de UI: 100% SVG (zero emoji/Unicode slop).
 * - Vinhetas litográficas: topografia única por lugar com indicação de cidade · PR.
 * (Carimbos do Passaporte em src/lib/selos.ts e pinos 2D em src/lib/pin2d.ts — carregamento lazy.)
 */

export function marcaParanaSvg(size = 30): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
    <rect x="1" y="1" width="34" height="34" rx="9" fill="#1B5E42"/>
    <rect x="3.5" y="3.5" width="29" height="29" rx="6.5" fill="none" stroke="#F6F1E7" stroke-opacity="0.30" stroke-width="1"/>
    <!-- Tronco esguio da Araucária angustifolia -->
    <path d="M18 10.2V24.6" stroke="#FFFDF8" stroke-width="2" stroke-linecap="round"/>
    <!-- Galhos em candelabro ascendente (∪ característico do pinheiro-do-paraná) -->
    <path d="M18 15.8C14.3 15.8 11.4 14.3 9.5 11.4" fill="none" stroke="#FFFDF8" stroke-width="1.65" stroke-linecap="round"/>
    <path d="M18 15.8C21.7 15.8 24.6 14.3 26.5 11.4" fill="none" stroke="#FFFDF8" stroke-width="1.65" stroke-linecap="round"/>
    <path d="M18 19.2C15.4 19.2 13.4 18.0 12.1 15.8" fill="none" stroke="#FFFDF8" stroke-opacity="0.92" stroke-width="1.45" stroke-linecap="round"/>
    <path d="M18 19.2C20.6 19.2 22.6 18.0 23.9 15.8" fill="none" stroke="#FFFDF8" stroke-opacity="0.92" stroke-width="1.45" stroke-linecap="round"/>
    <!-- Copa tabular em patamares -->
    <path d="M8.0 10.9H13.4M14.3 9.4H21.7M22.6 10.9H28.0" stroke="#FFFDF8" stroke-width="2.1" stroke-linecap="round"/>
    <!-- Horizonte dourado dos planaltos e águas do Iguaçu -->
    <path d="M7.6 25.4H28.4" stroke="#E5B95C" stroke-width="1.75" stroke-linecap="round"/>
    <path d="M11.6 28.4H24.4" stroke="#F6F1E7" stroke-opacity="0.72" stroke-width="1.35" stroke-linecap="round"/>
  </svg>`;
}

export type UiIconNome =
  | 'close'
  | 'gps'
  | 'layers'
  | 'compass'
  | 'passport'
  | 'share'
  | 'copy'
  | 'route'
  | 'search'
  | 'check'
  | 'external'
  | 'back'
  | 'forward'
  | 'arrowRight'
  | 'clock'
  | 'ticket'
  | 'rain'
  | 'kids'
  | 'sunset'
  | 'free'
  | 'moon'
  | 'sun'
  | 'qr'
  | 'list'
  | 'pin'
  | 'camera'
  | 'utensils'
  | 'satellite'
  | 'vr360'
  | 'audio';

const UI_PATHS: Record<UiIconNome, string> = {
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  gps: '<circle cx="12" cy="12" r="3.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/><circle cx="12" cy="12" r="7.5" stroke-opacity="0.45"/>',
  layers: '<path d="M12 3.5L3.5 8 12 12.5 20.5 8 12 3.5zM3.5 12.2L12 16.7l8.5-4.5M3.5 16.3L12 20.8l8.5-4.5"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="M15.2 8.8l-2 5.4-4.4 1 2-5.4 4.4-1z"/>',
  passport: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><circle cx="12" cy="10.5" r="3"/><path d="M8.5 16.5h7"/>',
  share: '<circle cx="17.5" cy="5.5" r="2.2"/><circle cx="6.5" cy="12" r="2.2"/><circle cx="17.5" cy="18.5" r="2.2"/><path d="M8.5 10.9l7-4.2M8.5 13.1l7 4.2"/>',
  copy: '<rect x="9" y="9" width="10.5" height="10.5" rx="2"/><path d="M5.5 15H5a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 5 3.5h8.5A1.5 1.5 0 0 1 15 5v.5"/>',
  route: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M6 15.5V12a4 4 0 0 1 4-4h4a4 4 0 0 0 4-4"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="M15.6 15.6L20 20"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  external: '<path d="M14 4.5h5.5V10M19.5 4.5L11 13M16.5 13.5v4a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h4"/>',
  back: '<path d="M15 5.5L8.5 12 15 18.5"/>',
  forward: '<path d="M9 5.5L15.5 12 9 18.5"/>',
  arrowRight: '<path d="M5 12h14M13.5 6.5L19 12l-5.5 5.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v4.8l3.2 1.8"/>',
  ticket: '<path d="M4 8.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1.8a1.7 1.7 0 0 0 0 3.4v1.8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-1.8a1.7 1.7 0 0 0 0-3.4V8.5zM10 7v10"/>',
  rain: '<path d="M7 15.5h10a3.5 3.5 0 0 0 .5-7A5 5 0 0 0 7.7 7.2 3.8 3.8 0 0 0 7 15.5zM9 18.5l-1 2M13 18.5l-1 2M17 18.5l-1 2"/>',
  kids: '<circle cx="12" cy="7" r="2.5"/><path d="M7.5 13c1.2-1.8 7.8-1.8 9 0M10 13.5v6M14 13.5v6"/>',
  sunset: '<path d="M3.5 16.5h17M6 19.5h12M7.5 16.5a4.5 4.5 0 0 1 9 0M12 6.5v2.2M6.2 9.2l1.6 1.6M17.8 9.2l-1.6 1.6"/>',
  free: '<circle cx="12" cy="12" r="8.5"/><path d="M8.8 12.2l2.1 2.2 4.5-4.8"/>',
  moon: '<path d="M19 14.5A7.2 7.2 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6L18 18M18 6l-1.4 1.4M7.4 16.6L6 18"/>',
  qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2.5v2.5H14zM18.5 14H20v6h-6v-1.5"/>',
  list: '<path d="M4.5 7h15M4.5 12h15M4.5 17h10"/>',
  pin: '<path d="M12 20.5s6-5.6 6-10.5a6 6 0 1 0-12 0c0 4.9 6 10.5 6 10.5z"/><circle cx="12" cy="10" r="2.2"/>',
  camera: '<path d="M4 8.5A2 2 0 0 1 6 6.5h2.2l1.3-2h5l1.3 2H18a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8.5z"/><circle cx="12" cy="12.8" r="3.2"/>',
  utensils: '<path d="M6.5 4v6.5a2.5 2.5 0 0 0 5 0V4M9 4v16M16 4v7.5a2 2 0 0 0 2 2h.5V20M18.5 4v9.5"/>',
  satellite: '<path d="M9.5 11.5L12.5 8.5L15.5 11.5L12.5 14.5Z"/><path d="M4.5 6.5L7.5 3.5L10.5 6.5L7.5 9.5Z"/><path d="M14.5 16.5L17.5 13.5L20.5 16.5L17.5 19.5Z"/><path d="M9 8L11 10M14 13L16 15"/><path d="M4.5 15.5a4 4 0 0 1 4 4M4.5 18.5a1 1 0 0 1 1 1"/>',
  vr360: '<rect x="2.5" y="7.5" width="19" height="9" rx="3"/><path d="M9.5 16.5l1.3-2.2a1.4 1.4 0 0 1 2.4 0l1.3 2.2"/><circle cx="7.8" cy="12" r="1.7"/><circle cx="16.2" cy="12" r="1.7"/>',
  audio: '<path d="M4.5 9.5h3.5l4.5-3.8v12.6L8 14.5H4.5z"/><path d="M16 9a4.2 4.2 0 0 1 0 6M18.6 6.6a7.6 7.6 0 0 1 0 10.8"/>',
};

export function uiIconSvg(nome: UiIconNome, size = 16): string {
  return `<svg class="ui-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${UI_PATHS[nome]}</svg>`;
}

export const PATHS_CATEGORIA: Record<CategoriaId, string> = {
  patrimonio:
    '<path d="M3.5 18.5h17M4.5 18.5v-5.6c0-2.6 1.1-4.1 2.5-4.1s2.5 1.5 2.5 4.1v5.6M9.5 18.5v-6.4c0-2.7 1.1-4.3 2.5-4.3s2.5 1.6 2.5 4.3v6.4M14.5 18.5v-5.6c0-2.6 1.1-4.1 2.5-4.1s2.5 1.5 2.5 4.1v5.6"/>',
  natureza:
    '<path d="M12 5.2v13.2M5.2 8.2h3.4M15.4 8.2h3.4M9.6 6.2h4.8M6.8 8.2c.9 2.6 2.9 3.6 5.2 3.6s4.3-1 5.2-3.6M8.5 11.4c.8 1.9 2 2.7 3.5 2.7s2.7-.8 3.5-2.7M6 18.6h12"/>',
  cultura:
    '<path d="M5 17.5h14M6.5 17.5a5.5 5.5 0 0 1 11 0M9 17.5a3 3 0 0 1 6 0M12 5.2v2.2M7.2 7.2l1.4 1.6M16.8 7.2l-1.4 1.6"/>',
  sabores:
    '<path d="M5.5 11h9v4.2a4.3 4.3 0 0 1-4.3 4.3h-.4a4.3 4.3 0 0 1-4.3-4.3V11zM14.5 12h1.9a2.1 2.1 0 0 1 0 4.2h-1.9M8.5 8c0-1.1.9-1.6.9-2.8M11.7 8c0-1.1.9-1.6.9-2.8"/>',
  boemia:
    '<path d="M7 5.5h10l-1.4 6.2a3.7 3.7 0 0 1-3.6 2.9 3.7 3.7 0 0 1-3.6-2.9L7 5.5zM12 14.6V19.5M8.8 19.5h6.4M7.7 8.8h8.6"/>',
  lazer:
    '<circle cx="6" cy="16" r="3.2"/><circle cx="18" cy="16" r="3.2"/><path d="M6 16l4-6.5h5l3 6.5M10 9.5l2 6.5H6M12 16l3-6.5M10 9.5L9.2 7.2M7.8 7.2h2.8M15 9.5l-.6-2.3h2.4"/>',
  rural:
    '<path d="M12 4.5v2.8M10.7 5.8h2.6M7.5 12L12 8.2l4.5 3.8v6.5h-9V12zM10.8 18.5v-3.2h2.4v3.2M3.5 18.5c2.8-1 5.5-1.2 8.5 0s5.7 1 8.5 0"/>',
};

export function iconeCategoriaSvg(cat: CategoriaId, size = 17): string {
  return `<svg class="cat-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS_CATEGORIA[cat]}</svg>`;
}

export function hashSimples(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function quebrarDuasLinhas(titulo: string, maxPorLinha = 13): [string, string] {
  const limpo = titulo.trim();
  if (limpo.length <= maxPorLinha) return [limpo, ''];
  const palavras = limpo.split(/\s+/);
  let l1 = '';
  let l2 = '';
  for (const p of palavras) {
    if (!l1 || (l1.length + 1 + p.length <= maxPorLinha && !l2)) {
      l1 = l1 ? `${l1} ${p}` : p;
    } else {
      l2 = l2 ? `${l2} ${p}` : p;
    }
  }
  if (l2.length > maxPorLinha + 2) {
    l2 = `${l2.slice(0, maxPorLinha + 1)}…`;
  }
  return [l1, l2];
}

export function vinhetaCartograficaSvg(atrativo: Atrativo, cor: string, categoriaNome: string): string {
  const h = hashSimples(atrativo.id);
  const anoMatch = /\d{4}/.exec(atrativo.anoMarco);
  const anoDestaque = anoMatch ? anoMatch[0] : 'PARANÁ';
  const dms = ehModoLeitura(atrativo) || !Array.isArray(atrativo.coords)
    ? 'MODO LEITURA · SEM COORDENADAS'
    : escapeHtml(formatarCoordsDms(atrativo.coords));
  const catLabel = escapeHtml(`${atrativo.cidade.toUpperCase()} · ${categoriaNome.toUpperCase()}`);

  const [t1Raw, t2Raw] = quebrarDuasLinhas(atrativo.nomeCurto, 21);
  const t1 = escapeHtml(t1Raw);
  const t2 = escapeHtml(t2Raw);
  const tamTitulo = t2 ? (Math.max(t1Raw.length, t2Raw.length) > 19 ? 24 : 26) : t1Raw.length > 17 ? 26 : 30;

  const cxAnel = 470 + (h % 95);
  const cyAnel = 85 + ((h >> 3) % 75);
  const dy1 = ((h >> 5) % 44) - 22;
  const dy2 = ((h >> 7) % 36) - 18;
  const cota = 560 + (h % 540);

  return `<svg class="vinheta-svg" viewBox="0 0 640 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="640" height="340" fill="#F4ECE0"/>
    <rect width="640" height="340" fill="${cor}" fill-opacity="0.08"/>
    <g fill="none" stroke="${cor}" stroke-opacity="0.15" stroke-width="1.2">
      <path d="M-20 ${255 + dy1} C110 ${205 + dy2}, 220 ${290 - dy1}, 360 ${235 + dy2} C490 ${185 + dy1}, 560 ${245 - dy2}, 670 ${195 + dy1}"/>
      <path d="M-20 ${287 + dy1} C120 ${240 + dy2}, 235 ${318 - dy1}, 375 ${266 + dy2} C500 ${218 + dy1}, 575 ${275 - dy2}, 670 ${228 + dy1}"/>
      <path d="M-20 ${106 - dy2} C95 ${64 + dy1}, 220 ${136 + dy2}, 345 ${90 - dy1} C480 ${44 + dy2}, 565 ${106 + dy1}, 670 ${68 - dy2}"/>
      <circle cx="${cxAnel}" cy="${cyAnel}" r="94"/>
      <circle cx="${cxAnel}" cy="${cyAnel}" r="66"/>
      <circle cx="${cxAnel}" cy="${cyAnel}" r="38"/>
    </g>
    <text x="${cxAnel}" y="${cyAnel + 4}" text-anchor="middle" font-family="'IBM Plex Mono', monospace" font-size="10" fill="${cor}" fill-opacity="0.34">${cota} m</text>
    <rect x="18" y="18" width="604" height="304" rx="8" fill="none" stroke="${cor}" stroke-opacity="0.28" stroke-width="1.2"/>
    <text x="598" y="294" text-anchor="end" font-family="'Fraunces', Georgia, serif" font-size="108" font-weight="700" fill="${cor}" fill-opacity="0.10">${escapeHtml(anoDestaque)}</text>
    <circle cx="94" cy="148" r="42" fill="#FFFDF8" stroke="${cor}" stroke-width="1.8"/>
    <g transform="translate(70, 124) scale(2)" color="${cor}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${PATHS_CATEGORIA[atrativo.categoria]}</g>
    <text x="156" y="${t2 ? 116 : 128}" font-family="'IBM Plex Mono', monospace" font-size="12" font-weight="600" letter-spacing="1.4" fill="${cor}">${catLabel}</text>
    <text x="156" y="${t2 ? 150 : 164}" font-family="'Fraunces', Georgia, serif" font-size="${tamTitulo}" font-weight="700" fill="#241914">${t1}</text>
    ${t2 ? `<text x="156" y="180" font-family="'Fraunces', Georgia, serif" font-size="${tamTitulo}" font-weight="700" fill="#241914">${t2}</text>` : ''}
    <text x="156" y="${t2 ? 208 : 194}" font-family="'IBM Plex Mono', monospace" font-size="13" fill="#635347">${dms}</text>
    <g transform="translate(36, 286)" fill="${cor}" fill-opacity="0.48">
      <polygon points="0,0 18,0 14,5 -4,5"/>
      <polygon points="22,0 40,0 36,5 18,5" fill-opacity="0.26"/>
      <polygon points="44,0 62,0 58,5 40,5"/>
      <polygon points="66,0 84,0 80,5 62,5" fill-opacity="0.26"/>
      <polygon points="88,0 106,0 102,5 84,5"/>
    </g>
  </svg>`;
}
