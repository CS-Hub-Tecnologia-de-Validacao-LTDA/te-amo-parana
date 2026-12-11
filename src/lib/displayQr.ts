import { encode } from 'uqr';
import { ATRATIVOS, CIDADES_ORDENADAS, REGIOES, ROTEIROS } from '../data/catalogo';

export interface DadosDisplayQr {
  nomeEstabelecimento: string;
  roteiroId: string;
  regiaoId?: string;
  urlBase: string;
}

const sequenciaDisplay = new WeakMap<HTMLCanvasElement, number>();

function criarPrng(semente: number): () => number {
  let a = semente >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function slugEstabelecimento(nome: string): string {
  return (nome || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 30);
}

/**
 * Desenha o brasão da Araucária em silhueta candelabro ascendente (∪) consistente com o SVG da marca.
 */
function desenharBrasaoAraucaria(ctx: CanvasRenderingContext2D, ex: number, ey: number, tam: number): void {
  const s = tam / 84;
  ctx.save();
  ctx.translate(ex, ey);
  ctx.scale(s, s);

  ctx.fillStyle = '#1B5E42';
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(0, 0, 84, 84, 20);
  else ctx.rect(0, 0, 84, 84);
  ctx.fill();

  ctx.strokeStyle = 'rgba(246, 241, 231, 0.34)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(7, 7, 70, 70, 14);
  else ctx.rect(7, 7, 70, 70);
  ctx.stroke();

  const cx = 42;
  ctx.strokeStyle = '#FFFDF8';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Tronco
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(cx, 23);
  ctx.lineTo(cx, 57);
  ctx.stroke();

  // Galhos superiores em candelabro ascendente (∪)
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(cx, 37);
  ctx.bezierCurveTo(cx - 8.5, 37, cx - 15.5, 33.5, cx - 20, 26.5);
  ctx.moveTo(cx, 37);
  ctx.bezierCurveTo(cx + 8.5, 37, cx + 15.5, 33.5, cx + 20, 26.5);
  ctx.stroke();

  // Galhos inferiores em candelabro ascendente (∪)
  ctx.lineWidth = 3.3;
  ctx.beginPath();
  ctx.moveTo(cx, 45);
  ctx.bezierCurveTo(cx - 6, 45, cx - 10.5, 42, cx - 13.8, 37);
  ctx.moveTo(cx, 45);
  ctx.bezierCurveTo(cx + 6, 45, cx + 10.5, 42, cx + 13.8, 37);
  ctx.stroke();

  // Copa tabular em 3 patamares
  ctx.lineWidth = 4.8;
  ctx.beginPath();
  ctx.moveTo(18.5, 25.5);
  ctx.lineTo(31, 25.5);
  ctx.moveTo(33.2, 21.8);
  ctx.lineTo(50.8, 21.8);
  ctx.moveTo(53, 25.5);
  ctx.lineTo(65.5, 25.5);
  ctx.stroke();

  // Horizonte dourado e águas do Iguaçu
  ctx.strokeStyle = '#E5B95C';
  ctx.lineWidth = 4.0;
  ctx.beginPath();
  ctx.moveTo(18, 60);
  ctx.lineTo(66, 60);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(246, 241, 231, 0.74)';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(27, 67);
  ctx.lineTo(57, 67);
  ctx.stroke();

  ctx.restore();
}

/**
 * Renderiza display imprimível em alta resolução (1748x2480 px — 300 DPI em A5 / 212 DPI em A4)
 * do Te Amo Paraná com Araucária candelabro, friso tricolor e QR Code escaneável.
 */
export async function renderizarDisplayQr(
  canvas: HTMLCanvasElement,
  dados: DadosDisplayQr,
): Promise<string> {
  const minhaSeq = (sequenciaDisplay.get(canvas) || 0) + 1;
  sequenciaDisplay.set(canvas, minhaSeq);

  if ('fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // fallback
    }
  }
  if (sequenciaDisplay.get(canvas) !== minhaSeq) return dados.urlBase;

  // Dimensão física 300 DPI em A5 (148×210 mm), usando sistema lógico 1050×1485 escalado com precisão vetorial
  const OUT_W = 1748;
  const OUT_H = 2480;
  const W = 1050;
  const H = 1485;
  canvas.width = OUT_W;
  canvas.height = OUT_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dados.urlBase;

  ctx.save();
  ctx.scale(OUT_W / W, OUT_H / H);

  const roteiro = dados.roteiroId ? ROTEIROS.find((r) => r.id === dados.roteiroId) : undefined;
  const regiao = !roteiro && dados.regiaoId ? REGIOES.find((r) => r.id === dados.regiaoId) : undefined;
  const slugOrigem = slugEstabelecimento(dados.nomeEstabelecimento);
  const urlObj = new URL(dados.urlBase);
  if (roteiro) urlObj.searchParams.set('roteiro', roteiro.id);
  else if (regiao) urlObj.searchParams.set('regiao', regiao.id);
  if (slugOrigem) urlObj.searchParams.set('origem', slugOrigem);
  const urlDestino = urlObj.toString();

  ctx.fillStyle = '#F7F0E2';
  ctx.fillRect(0, 0, W, H);
  const rand = criarPrng(18531219);
  for (let i = 0; i < 2200; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(92, 108, 86, 0.03)' : 'rgba(255, 253, 248, 0.06)';
    ctx.fillRect(rand() * W, rand() * H, 1.4, 1.4);
  }

  ctx.strokeStyle = '#1B5E42';
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  const passo = 26;
  const qtd = Math.floor((W - 140) / passo);
  for (let i = 0; i < qtd; i++) {
    const px = 70 + i * passo;
    ctx.fillStyle = i % 3 === 0 ? '#1B5E42' : i % 3 === 1 ? '#C88A2B' : '#9A3F23';
    for (const ty of [64, H - 74]) {
      ctx.beginPath();
      ctx.moveTo(px + 4, ty);
      ctx.lineTo(px + passo - 2, ty);
      ctx.lineTo(px + passo - 7, ty + 8);
      ctx.lineTo(px - 1, ty + 8);
      ctx.closePath();
      ctx.fill();
    }
  }

  desenharBrasaoAraucaria(ctx, W / 2 - 42, 112, 84);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1B5E42';
  ctx.font = '600 19px "IBM Plex Mono", monospace';
  ctx.fillText('ATLAS & GUIA TURÍSTICO INTERATIVO', W / 2, 246);

  ctx.fillStyle = '#241914';
  ctx.font = '700 66px "Fraunces", Georgia, serif';
  ctx.fillText('Explore o', W / 2, 334, W - 160);
  ctx.fillText('Paraná no mapa!', W / 2, 408, W - 160);

  ctx.fillStyle = '#4B3D33';
  ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
  const sub = roteiro
    ? `Rota: ${roteiro.nome} · ${roteiro.duracao}`
    : regiao
      ? `Eixo: ${regiao.nome}`
      : `${ATRATIVOS.length} lugares · ${CIDADES_ORDENADAS.length} cidades · ${ROTEIROS.length} rotas no Paraná`;
  // Quebra natural em 2 linhas se exceder a largura útil (ZERO compressão horizontal de glifos!)
  const maxLarguraSub = W - 180;
  if (ctx.measureText(sub).width <= maxLarguraSub) {
    ctx.fillText(sub, W / 2, 464);
  } else {
    const palavras = sub.split(' ');
    let l1 = '';
    let l2 = '';
    for (const p of palavras) {
      const teste = l1 ? `${l1} ${p}` : p;
      if (ctx.measureText(teste).width <= maxLarguraSub || !l1) l1 = teste;
      else l2 = l2 ? `${l2} ${p}` : p;
    }
    ctx.fillText(l1, W / 2, 452);
    if (l2) ctx.fillText(l2, W / 2, 480);
  }

  const qr = encode(urlDestino, { ecc: 'M', border: 2 });
  const matriz = qr.data;
  const n = matriz.length;
  const qrArea = 468;
  const boxX = (W - qrArea - 48) / 2;
  const boxY = 514;

  ctx.fillStyle = '#FFFDF8';
  ctx.fillRect(boxX, boxY, qrArea + 48, qrArea + 48);
  ctx.strokeStyle = '#C6B59D';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(boxX, boxY, qrArea + 48, qrArea + 48);

  const cell = qrArea / n;
  const ox = boxX + 24;
  const oy = boxY + 24;
  ctx.fillStyle = '#241914';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matriz[r][c]) {
        ctx.fillRect(ox + c * cell, oy + r * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }
  }

  ctx.fillStyle = '#1B5E42';
  ctx.font = '700 25px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Aponte a câmera do celular — grátis e sem baixar app', W / 2, 1082, W - 160);

  const host = dados.nomeEstabelecimento.trim() || 'Ponto Anfitrião no Paraná';
  ctx.fillStyle = '#ECE3D4';
  ctx.fillRect(108, 1130, W - 216, 138);
  ctx.strokeStyle = '#C6B59D';
  ctx.lineWidth = 2;
  ctx.strokeRect(108, 1130, W - 216, 138);

  ctx.fillStyle = '#574A3E';
  ctx.font = '600 17px "IBM Plex Mono", monospace';
  ctx.fillText('CORTESIA PARA VIAJANTES, HÓSPEDES E MORADORES', W / 2, 1176);

  ctx.fillStyle = '#241914';
  ctx.font = '700 34px "Fraunces", Georgia, serif';
  ctx.fillText(host, W / 2, 1232, W - 260);

  // Imprime domínio limpo no rodapé (parâmetros de rota/região/origem ficam dentro do QR escaneável)
  const dominioLimpo = urlObj.host + (urlObj.pathname === '/' ? '' : urlObj.pathname);
  ctx.fillStyle = '#1B5E42';
  ctx.font = '700 20px "IBM Plex Mono", monospace';
  ctx.fillText(dominioLimpo, W / 2, 1334, W - 160);
  ctx.fillStyle = '#574A3E';
  ctx.font = '500 15.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Te Amo Paraná — rede de 62 cidades em 9 eixos · Simprax · NCS · Prof.ª Eliane Aparecida Candoti', W / 2, 1378, W - 160);

  ctx.restore();
  return urlDestino;
}

export function baixarDisplayQrPng(
  canvas: HTMLCanvasElement,
  nomeEstabelecimento: string,
): Promise<boolean> {
  const slug = slugEstabelecimento(nomeEstabelecimento);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        resolve(false);
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = `display-qr-te-amo-parana-${slug || 'ponto-anfitriao'}.png`;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      resolve(true);
    }, 'image/png');
  });
}
