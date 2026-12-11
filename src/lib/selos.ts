import type { CategoriaId } from '../types';
import { hashSimples, PATHS_CATEGORIA, quebrarDuasLinhas } from './icones';
import { escapeHtml } from './html';

function formatarDataCarimbo(dataIso: string): string {
  const meses = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dataIso);
  if (!m) return 'PARANÁ · BR';
  const mes = meses[Number(m[2]) - 1] || m[2];
  return `${m[3]} ${mes} ${m[1]}`;
}

/**
 * Selos filatélicos do Passaporte Paraná (carregamento lazy apenas no PassaporteModal).
 * Todas as 7 categorias exibem "CIDADE · PR" com geometria própria e espaçamento calibrado.
 */
export function seloCarimboSvg(
  id: string,
  cat: CategoriaId,
  cor: string,
  tituloCurto: string,
  dataIso: string,
  cidade = 'PARANÁ',
): string {
  const h = hashSimples(id);
  const angulo = (h % 9) - 4;
  const compacto = cat === 'rural' || cat === 'natureza' || cat === 'boemia';
  const [linha1, linha2] = quebrarDuasLinhas(tituloCurto.toUpperCase(), compacto ? 11 : 13);
  const fontSize = compacto ? 7.4 : 8.1;
  const dataFmt = formatarDataCarimbo(dataIso);
  const t1 = escapeHtml(linha1);
  const t2 = escapeHtml(linha2);
  const dt = escapeHtml(dataFmt);
  const cidadeCurta = cidade.length > 16 ? cidade.slice(0, 15).trim() + '.' : cidade;
  const cidadeLabel = escapeHtml(`${cidadeCurta.toUpperCase()} · PR`);
  const arcId = `arc-${h}`;

  let moldura = '';
  let topoCidade = '';
  let yIcone = 28;
  let yLinha1 = t2 ? 67 : 72;
  let yLinha2 = 77;
  let yDivisor = 84;
  let yData = 93;

  if (cat === 'patrimonio') {
    moldura = `
      <polygon points="16,10 104,10 112,18 112,102 104,110 16,110 8,102 8,18" fill="${cor}0E" stroke="${cor}" stroke-width="2.4"/>
      <polygon points="20,15 100,15 106,21 106,99 100,105 20,105 14,99 14,21" fill="none" stroke="${cor}" stroke-width="1" stroke-dasharray="3 2"/>
    `;
    topoCidade = `<text x="60" y="25.5" text-anchor="middle" font-family="'IBM Plex Mono', monospace" font-size="5.6" font-weight="700" letter-spacing="0.9" fill="${cor}" fill-opacity="0.82">${cidadeLabel}</text>`;
  } else if (cat === 'natureza') {
    const arcNatId = `arc-nat-${h}`;
    moldura = `
      <defs>
        <path id="${arcNatId}" d="M 22,55 A 39,33 0 0,1 98,55"/>
      </defs>
      <ellipse cx="60" cy="60" rx="53" ry="47" fill="${cor}0E" stroke="${cor}" stroke-width="2.5"/>
      <ellipse cx="60" cy="60" rx="46" ry="40" fill="none" stroke="${cor}" stroke-width="1.1"/>
    `;
    topoCidade = `<text font-family="'IBM Plex Mono', monospace" font-size="5.0" font-weight="700" letter-spacing="0.7" fill="${cor}" fill-opacity="0.86"><textPath href="#${arcNatId}" startOffset="50%" text-anchor="middle">${cidadeLabel}</textPath></text>`;
    yIcone = 31;
    yLinha1 = t2 ? 66 : 70;
    yLinha2 = 75.5;
    yDivisor = 81.5;
    yData = 90;
  } else if (cat === 'sabores') {
    moldura = `
      <rect x="10" y="12" width="100" height="96" rx="4" fill="${cor}0E" stroke="${cor}" stroke-width="2.4" stroke-dasharray="4 3"/>
      <rect x="16" y="18" width="88" height="84" rx="2" fill="none" stroke="${cor}" stroke-width="1.2"/>
    `;
    topoCidade = `<text x="60" y="28" text-anchor="middle" font-family="'IBM Plex Mono', monospace" font-size="5.5" font-weight="700" letter-spacing="0.8" fill="${cor}" fill-opacity="0.84">${cidadeLabel}</text>`;
    yIcone = 30;
  } else if (cat === 'boemia') {
    moldura = `
      <polygon points="60,8 110,36 102,94 60,112 18,94 10,36" fill="${cor}0E" stroke="${cor}" stroke-width="2.4"/>
      <polygon points="60,15 103,40 96,89 60,105 24,89 17,40" fill="none" stroke="${cor}" stroke-width="1" stroke-dasharray="3 2"/>
    `;
    topoCidade = `<text x="60" y="39" text-anchor="middle" font-family="'IBM Plex Mono', monospace" font-size="4.6" font-weight="700" letter-spacing="0.4" fill="${cor}" fill-opacity="0.86">${cidadeLabel}</text>`;
    yIcone = 39;
    yLinha1 = t2 ? 70 : 74;
    yLinha2 = 79.5;
    yDivisor = 85;
    yData = 93.5;
  } else if (cat === 'lazer') {
    moldura = `
      <rect x="13" y="13" width="94" height="94" rx="22" fill="${cor}0E" stroke="${cor}" stroke-width="2.4"/>
      <rect x="19" y="19" width="82" height="82" rx="17" fill="none" stroke="${cor}" stroke-width="1.1" stroke-dasharray="5 2.5"/>
    `;
    topoCidade = `<text x="60" y="29" text-anchor="middle" font-family="'IBM Plex Mono', monospace" font-size="5.5" font-weight="700" letter-spacing="0.8" fill="${cor}" fill-opacity="0.84">${cidadeLabel}</text>`;
    yIcone = 31;
  } else if (cat === 'rural') {
    moldura = `
      <polygon points="60,7 107,33 107,87 60,113 13,87 13,33" fill="${cor}0E" stroke="${cor}" stroke-width="2.4"/>
      <polygon points="60,14 101,37 101,83 60,106 19,83 19,37" fill="none" stroke="${cor}" stroke-width="1"/>
    `;
    topoCidade = `<text x="60" y="39" text-anchor="middle" font-family="'IBM Plex Mono', monospace" font-size="4.6" font-weight="700" letter-spacing="0.4" fill="${cor}" fill-opacity="0.86">${cidadeLabel}</text>`;
    yIcone = 39;
    yLinha1 = t2 ? 70 : 74;
    yLinha2 = 79.5;
    yDivisor = 85;
    yData = 93.5;
  } else {
    moldura = `
      <defs>
        <path id="${arcId}" d="M 22,56 A 38,38 0 0,1 98,56"/>
      </defs>
      <circle cx="60" cy="60" r="52" fill="${cor}0E" stroke="${cor}" stroke-width="2.5"/>
      <circle cx="60" cy="60" r="45" fill="none" stroke="${cor}" stroke-width="1.1" stroke-dasharray="4 2.5"/>
    `;
    topoCidade = `<text font-family="'IBM Plex Mono', monospace" font-size="5.8" font-weight="700" letter-spacing="1.1" fill="${cor}" fill-opacity="0.84"><textPath href="#${arcId}" startOffset="50%" text-anchor="middle">${cidadeLabel}</textPath></text>`;
    yIcone = 28;
  }

  return `<svg viewBox="0 0 120 120" class="carimbo-svg" style="transform: rotate(${angulo}deg)" aria-hidden="true">
    ${moldura}
    ${topoCidade}
    <g transform="translate(47.5, ${yIcone}) scale(1.04)" color="${cor}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${PATHS_CATEGORIA[cat]}</g>
    <text x="60" y="${yLinha1}" text-anchor="middle" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="${fontSize}" font-weight="800" fill="${cor}">${t1}</text>
    ${t2 ? `<text x="60" y="${yLinha2}" text-anchor="middle" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="${fontSize}" font-weight="800" fill="${cor}">${t2}</text>` : ''}
    <line x1="34" y1="${yDivisor}" x2="86" y2="${yDivisor}" stroke="${cor}" stroke-opacity="0.45" stroke-width="1"/>
    <text x="60" y="${yData}" text-anchor="middle" font-family="'IBM Plex Mono', monospace" font-size="6.8" font-weight="600" fill="${cor}">${dt}</text>
  </svg>`;
}
