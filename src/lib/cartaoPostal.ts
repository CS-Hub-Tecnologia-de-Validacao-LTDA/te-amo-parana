import {
  ATRATIVOS,
  ATRATIVOS_POR_ID,
  CATEGORIAS_POR_ID,
  CIDADES_ORDENADAS,
  ROTEIROS,
  fotoDoAtrativo,
} from '../data/catalogo';
import { hashSimples } from './icones';
import { nivelViajante } from './passaporte';

export type FormatoPostal = 'postal' | 'stories';

export interface DadosCartaoPostal {
  remetente: string;
  mensagem: string;
  visitados: Record<string, string>;
  formato?: FormatoPostal;
}

interface FotoPostalCandidata {
  arquivo: string;
  legenda: string;
  titulo: string;
  cidade: string;
  autor: string;
  acervo: string;
  licenca: string;
}

const cacheImagens = new Map<string, HTMLImageElement>();
const sequenciaRender = new WeakMap<HTMLCanvasElement, number>();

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

function carregarImagem(src: string): Promise<HTMLImageElement | null> {
  const cached = cacheImagens.get(src);
  if (cached) return Promise.resolve(cached);
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      cacheImagens.set(src, img);
      resolve(img);
    };
    img.onerror = () => {
      // Não fixa cache negativo permanente para permitir nova tentativa após reconexão
      resolve(null);
    };
    img.src = src;
  });
}

function retanguloArredondado(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function desenharImagemCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const ir = img.naturalWidth / Math.max(1, img.naturalHeight);
  const tr = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (ir > tr) {
    sw = img.naturalHeight * tr;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / tr;
    sy = (img.naturalHeight - sh) * 0.28;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function desenharFibrasPapel(ctx: CanvasRenderingContext2D, W: number, H: number): void {
  const rand = criarPrng(18531219);
  ctx.save();
  for (let i = 0; i < 2500; i++) {
    const gx = rand() * W;
    const gy = rand() * H;
    const tam = 1 + rand() * 1.4;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(92, 108, 86, 0.03)' : 'rgba(255, 253, 248, 0.06)';
    ctx.fillRect(gx, gy, tam, tam);
  }
  ctx.restore();
}

function desenharTramaPinhao(ctx: CanvasRenderingContext2D, x: number, y: number, w: number): void {
  const passo = 22;
  const qtd = Math.floor(w / passo);
  ctx.save();
  for (let i = 0; i < qtd; i++) {
    const px = x + i * passo;
    ctx.fillStyle = i % 3 === 0 ? '#1B5E42' : i % 3 === 1 ? '#C88A2B' : '#9A3F23';
    ctx.beginPath();
    ctx.moveTo(px + 3, y);
    ctx.lineTo(px + passo - 2, y);
    ctx.lineTo(px + passo - 6, y + 6);
    ctx.lineTo(px - 1, y + 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function desenharCarimboInclinadoCanvas(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  cor: string,
  titulo: string,
  dataIso: string,
  anguloRad: number,
  retangular: boolean,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(anguloRad);
  ctx.globalAlpha = 0.76;
  ctx.strokeStyle = cor;
  ctx.fillStyle = cor;

  const dataCurta = /^\d{4}-\d{2}-\d{2}$/.test(dataIso)
    ? `${dataIso.slice(8, 10)}/${dataIso.slice(5, 7)}/${dataIso.slice(2, 4)}`
    : 'PARANÁ';
  const rotulo = titulo.length > 15 ? `${titulo.slice(0, 14)}…` : titulo;

  if (retangular) {
    ctx.lineWidth = 2.2;
    ctx.strokeRect(-56, -24, 112, 48);
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 2.5]);
    ctx.strokeRect(-51, -19, 102, 38);
    ctx.setLineDash([]);
    ctx.textAlign = 'center';
    ctx.font = '700 9.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(rotulo.toUpperCase(), 0, -2, 94);
    ctx.font = '600 8px "IBM Plex Mono", monospace';
    ctx.fillText(dataCurta, 0, 13, 94);
  } else {
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.setLineDash([3.5, 2.5]);
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.textAlign = 'center';
    ctx.font = '700 8.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(rotulo.toUpperCase(), 0, -1, 56);
    ctx.font = '600 7.5px "IBM Plex Mono", monospace';
    ctx.fillText(dataCurta, 0, 13, 54);
  }
  ctx.restore();
}

function desenharSeloEObliterador(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  visitados: number,
  cidadesQtd: number,
): void {
  const w = 136;
  const h = 158;

  ctx.save();
  ctx.fillStyle = '#FFFDF8';
  ctx.fillRect(x, y, w, h);

  ctx.fillStyle = '#F7F0E2';
  const passo = 14;
  for (let px = x + 7; px < x + w; px += passo) {
    ctx.beginPath();
    ctx.arc(px, y, 3.6, 0, Math.PI * 2);
    ctx.arc(px, y + h, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let py = y + 7; py < y + h; py += passo) {
    ctx.beginPath();
    ctx.arc(x, py, 3.6, 0, Math.PI * 2);
    ctx.arc(x + w, py, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#1B5E42';
  ctx.fillRect(x + 12, y + 12, w - 24, h - 24);
  ctx.strokeStyle = '#E6C27A';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 16, y + 16, w - 32, h - 32);

  // Araucária em candelabro ascendente (∪) fiel ao brasão oficial
  const cxSelo = x + w / 2;
  ctx.strokeStyle = '#FFFDF8';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Tronco
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(cxSelo, y + 34);
  ctx.lineTo(cxSelo, y + 78);
  ctx.stroke();

  // Galhos superiores (∪)
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cxSelo, y + 52);
  ctx.bezierCurveTo(cxSelo - 12, y + 52, cxSelo - 21, y + 48, cxSelo - 27, y + 38);
  ctx.moveTo(cxSelo, y + 52);
  ctx.bezierCurveTo(cxSelo + 12, y + 52, cxSelo + 21, y + 48, cxSelo + 27, y + 38);
  ctx.stroke();

  // Galhos inferiores (∪)
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cxSelo, y + 63);
  ctx.bezierCurveTo(cxSelo - 8, y + 63, cxSelo - 14, y + 59, cxSelo - 18, y + 52);
  ctx.moveTo(cxSelo, y + 63);
  ctx.bezierCurveTo(cxSelo + 8, y + 63, cxSelo + 14, y + 59, cxSelo + 18, y + 52);
  ctx.stroke();

  // Copa tabular
  ctx.lineWidth = 3.3;
  ctx.beginPath();
  ctx.moveTo(cxSelo - 31, y + 37);
  ctx.lineTo(cxSelo - 14, y + 37);
  ctx.moveTo(cxSelo - 11, y + 32);
  ctx.lineTo(cxSelo + 11, y + 32);
  ctx.moveTo(cxSelo + 14, y + 37);
  ctx.lineTo(cxSelo + 31, y + 37);
  ctx.stroke();

  ctx.strokeStyle = '#E6C27A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 28, y + 84);
  ctx.lineTo(x + 108, y + 84);
  ctx.stroke();

  // Celebra lugares e cidades visitadas em vez de fração desanimadora "2/108"
  ctx.fillStyle = '#FFFDF8';
  ctx.textAlign = 'center';
  if (visitados > 0) {
    ctx.font = '700 13.5px "IBM Plex Mono", monospace';
    ctx.fillText(`${visitados} ${visitados === 1 ? 'LUGAR' : 'LUGARES'}`, cxSelo, y + 111, w - 34);
    ctx.font = '600 9.5px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#F3DEC0';
    ctx.fillText(`${cidadesQtd} ${cidadesQtd === 1 ? 'CIDADE' : 'CIDADES'} · PR`, cxSelo, y + 129, w - 34);
  } else {
    ctx.font = '700 14.5px "IBM Plex Mono", monospace';
    ctx.fillText('PARANÁ · BR', cxSelo, y + 112, w - 34);
    ctx.font = '600 9px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#F3DEC0';
    ctx.fillText('ATLAS ABERTO', cxSelo, y + 129, w - 34);
  }
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = 'rgba(34, 54, 44, 0.45)';
  ctx.fillStyle = 'rgba(34, 54, 44, 0.56)';
  ctx.lineWidth = 1.6;
  const cx = x - 34;
  const cy = y + 78;
  ctx.beginPath();
  ctx.arc(cx, cy, 38, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 31, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '700 8.5px "IBM Plex Mono", monospace';
  ctx.fillText('TE AMO', cx, cy - 11);
  ctx.fillText('PARANÁ', cx, cy + 2);
  const hojeCurto = new Date()
    .toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
    .toUpperCase();
  ctx.font = '600 7.5px "IBM Plex Mono", monospace';
  ctx.fillText(hojeCurto, cx, cy + 16);

  for (let i = 0; i < 5; i++) {
    const wy = y + 48 + i * 14;
    ctx.beginPath();
    ctx.moveTo(cx + 38, wy);
    ctx.bezierCurveTo(cx + 68, wy - 7, cx + 92, wy + 7, cx + 124, wy);
    ctx.stroke();
  }
  ctx.restore();
}

function quebrarTextoSeguro(
  ctx: CanvasRenderingContext2D,
  texto: string,
  larguraMax: number,
  maxLinhas: number,
): string[] {
  const palavras = texto.split(/\s+/).filter(Boolean);
  const linhas: string[] = [];
  let atual = '';

  const empurrarPalavra = (p: string) => {
    const teste = atual ? `${atual} ${p}` : p;
    if (ctx.measureText(teste).width <= larguraMax) {
      atual = teste;
      return;
    }
    if (atual) {
      linhas.push(atual);
      atual = '';
    }
    if (ctx.measureText(p).width <= larguraMax) {
      atual = p;
      return;
    }
    let pedaco = '';
    for (const ch of p) {
      if (ctx.measureText(pedaco + ch).width > larguraMax && pedaco) {
        linhas.push(pedaco);
        pedaco = ch;
      } else {
        pedaco += ch;
      }
    }
    atual = pedaco;
  };

  for (const p of palavras) {
    empurrarPalavra(p);
    if (linhas.length >= maxLinhas) break;
  }
  if (atual && linhas.length < maxLinhas) linhas.push(atual);
  return linhas.slice(0, maxLinhas);
}

function montarLinhaCreditosPng(fotos: FotoPostalCandidata[]): string {
  const vistos = new Set<string>();
  const acervos = new Set<string>();
  const partes: string[] = [];
  let temShareAlike = false;

  for (const f of fotos) {
    const licCurta = f.licenca === 'Domínio público' ? 'DP' : f.licenca;
    if (/BY-SA/i.test(f.licenca)) temShareAlike = true;
    if (f.acervo) acervos.add(f.acervo);
    const chave = `${f.autor}|${licCurta}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    partes.push(`${f.autor} (${licCurta})`);
  }

  const fonteStr = acervos.size > 0 ? Array.from(acervos).join(' / ') : 'Wikimedia Commons';
  const sufixo = temShareAlike
    ? `${fonteStr} · recorte/colagem · CC BY-SA 4.0`
    : `${fonteStr} · recorte/colagem`;
  return `Fotos: ${partes.join(' · ')} · ${sufixo}`;
}

export async function renderizarCartaoPostal(
  canvas: HTMLCanvasElement,
  dados: DadosCartaoPostal,
): Promise<void> {
  const minhaSeq = (sequenciaRender.get(canvas) || 0) + 1;
  sequenciaRender.set(canvas, minhaSeq);

  if ('fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // fallback
    }
  }
  if (sequenciaRender.get(canvas) !== minhaSeq) return;

  const formato: FormatoPostal = dados.formato || 'postal';
  const ids = Object.keys(dados.visitados).filter((id) => ATRATIVOS_POR_ID.has(id));
  const cidadesVisitadas = new Set(ids.map((id) => ATRATIVOS_POR_ID.get(id)?.cidade).filter(Boolean)).size;
  const nivel = nivelViajante(ids.length, ATRATIVOS.length);

  const fotosCandidatas: FotoPostalCandidata[] = [];
  for (const id of ids) {
    const a = ATRATIVOS_POR_ID.get(id);
    if (!a) continue;
    const f = fotoDoAtrativo(a);
    if (f) {
      fotosCandidatas.push({
        arquivo: `./${f.arquivo}`,
        legenda: f.legenda,
        titulo: a.nomeCurto,
        cidade: a.cidade,
        autor: f.autor,
        acervo: f.acervo,
        licenca: f.licenca,
      });
    }
    if (fotosCandidatas.length >= 3) break;
  }

  const padraoIds = ['foz-cataratas-iguacu', 'cwb-jardim-botanico', 'pg-vila-velha'];
  for (const id of padraoIds) {
    if (fotosCandidatas.length >= 3) break;
    const a = ATRATIVOS_POR_ID.get(id);
    const f = a ? fotoDoAtrativo(a) : undefined;
    if (a && f && !fotosCandidatas.some((x) => x.titulo === a.nomeCurto)) {
      fotosCandidatas.push({
        arquivo: `./${f.arquivo}`,
        legenda: f.legenda,
        titulo: a.nomeCurto,
        cidade: a.cidade,
        autor: f.autor,
        acervo: f.acervo,
        licenca: f.licenca,
      });
    }
  }

  const imgs = await Promise.all(fotosCandidatas.map((c) => carregarImagem(c.arquivo)));
  if (sequenciaRender.get(canvas) !== minhaSeq) return;

  const linhaCreditos = montarLinhaCreditosPng(fotosCandidatas);
  const msg =
    dados.mensagem.trim() ||
    'Do Jardim Botânico aos arenitos de Vila Velha, do Norte do Café às Cataratas do Iguaçu — saudações do Paraná.';
  const remetente = dados.remetente.trim() || 'Viajante pelo Paraná';
  const hoje = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  if (formato === 'stories') {
    desenharVersaoStories(
      canvas,
      imgs,
      fotosCandidatas,
      ids,
      cidadesVisitadas,
      dados.visitados,
      nivel.titulo,
      msg,
      remetente,
      hoje,
      linhaCreditos,
    );
    return;
  }

  const W = 1200;
  const H = 800;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#F7F0E2';
  ctx.fillRect(0, 0, W, H);
  desenharFibrasPapel(ctx, W, H);

  ctx.strokeStyle = '#1B5E42';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(24, 24, W - 48, H - 48);
  desenharTramaPinhao(ctx, 44, 38, W - 88);
  desenharTramaPinhao(ctx, 44, H - 44, W - 88);

  const lx = 52;
  const lw = 548;

  ctx.save();
  retanguloArredondado(ctx, lx, 64, lw, 376, 10);
  ctx.clip();
  if (imgs[0]) {
    desenharImagemCover(ctx, imgs[0], lx, 64, lw, 376);
  } else {
    ctx.fillStyle = '#E6DAC6';
    ctx.fillRect(lx, 64, lw, 376);
  }
  const grad = ctx.createLinearGradient(0, 308, 0, 440);
  grad.addColorStop(0, 'rgba(18, 28, 22, 0)');
  grad.addColorStop(1, 'rgba(18, 28, 22, 0.76)');
  ctx.fillStyle = grad;
  ctx.fillRect(lx, 308, lw, 132);
  ctx.restore();

  ctx.fillStyle = '#FFFDF8';
  ctx.font = '700 40px "Fraunces", Georgia, serif';
  ctx.fillText('Paraná', lx + 24, 398);
  ctx.font = '600 12.5px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#F3DEC0';
  ctx.fillText(
    `${fotosCandidatas[0]?.titulo.toUpperCase() || 'PARANÁ · BRASIL'} · ${fotosCandidatas[0]?.cidade.toUpperCase() || 'BR'}`,
    lx + 24,
    423,
    lw - 48,
  );

  const subW = (lw - 14) / 2;
  [1, 2].forEach((idx, col) => {
    const sx = lx + col * (subW + 14);
    const sy = 454;
    const sh = 196;
    ctx.save();
    retanguloArredondado(ctx, sx, sy, subW, sh, 8);
    ctx.clip();
    if (imgs[idx]) {
      desenharImagemCover(ctx, imgs[idx]!, sx, sy, subW, sh);
    } else {
      ctx.fillStyle = '#E6DAC6';
      ctx.fillRect(sx, sy, subW, sh);
    }
    const g2 = ctx.createLinearGradient(0, sy + sh - 54, 0, sy + sh);
    g2.addColorStop(0, 'rgba(18, 28, 22, 0)');
    g2.addColorStop(1, 'rgba(18, 28, 22, 0.76)');
    ctx.fillStyle = g2;
    ctx.fillRect(sx, sy + sh - 54, subW, 54);
    ctx.restore();

    ctx.fillStyle = '#FFFDF8';
    ctx.font = '600 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      fotosCandidatas[idx] ? `${fotosCandidatas[idx].titulo} · ${fotosCandidatas[idx].cidade}` : 'Paraná',
      sx + 12,
      sy + sh - 14,
      subW - 24,
    );
  });

  if (ids.length > 0) {
    const amostra = ids.slice(0, 3);
    amostra.forEach((id, i) => {
      const a = ATRATIVOS_POR_ID.get(id);
      if (!a) return;
      const cor = CATEGORIAS_POR_ID.get(a.categoria)?.cor || '#1B5E42';
      const ang = (((hashSimples(id) % 15) - 7) * Math.PI) / 180;
      desenharCarimboInclinadoCanvas(
        ctx,
        lx + 72 + i * 168,
        694,
        cor,
        a.nomeCurto,
        dados.visitados[id] || '',
        ang,
        i % 2 === 0,
      );
    });
  } else {
    // Sem texto instrucional de UI no PNG exportável: estampa linha editorial filatélica limpa!
    ctx.fillStyle = '#1B5E42';
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.fillText(
      `TE AMO PARANÁ · ${ATRATIVOS.length} LUGARES · ${CIDADES_ORDENADAS.length} CIDADES NO MAPA · ${ROTEIROS.length} ROTAS`,
      lx,
      694,
      lw,
    );
  }

  ctx.strokeStyle = '#D3C3AB';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(626, 66);
  ctx.lineTo(626, 718);
  ctx.stroke();

  const rx = 658;
  const rw = 486;

  ctx.fillStyle = '#1B5E42';
  ctx.font = '600 11.5px "IBM Plex Mono", monospace';
  ctx.fillText('CARTÃO-POSTAL · TE AMO PARANÁ', rx, 92);

  ctx.fillStyle = '#241914';
  ctx.font = '700 32px "Fraunces", Georgia, serif';
  ctx.fillText('Saudações do', rx, 132, 260);
  ctx.fillText('Paraná!', rx, 168, 260);

  ctx.fillStyle = '#9A3F23';
  ctx.font = '600 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(nivel.titulo, rx, 198, 250);

  desenharSeloEObliterador(ctx, W - 190, 64, ids.length, cidadesVisitadas);

  ctx.fillStyle = '#36271F';
  ctx.font = 'italic 22px "Fraunces", Georgia, serif';
  const linhas = quebrarTextoSeguro(ctx, msg, rw - 10, 5);
  for (let i = 0; i < 5; i++) {
    const ly = 296 + i * 50;
    if (linhas[i]) ctx.fillText(linhas[i], rx, ly, rw - 6);
    ctx.strokeStyle = '#DDD0BB';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(rx, ly + 12);
    ctx.lineTo(rx + rw, ly + 12);
    ctx.stroke();
  }

  ctx.fillStyle = '#1B5E42';
  ctx.font = '700 20px "Fraunces", Georgia, serif';
  ctx.fillText(`— ${remetente}`, rx, 588, rw);

  ctx.fillStyle = '#746255';
  ctx.font = '500 12.5px "IBM Plex Mono", monospace';
  ctx.fillText(`Paraná, Brasil · ${hoje}`, rx, 616, rw);

  if (ids.length >= 4) {
    const a4 = ATRATIVOS_POR_ID.get(ids[3]);
    if (a4) {
      const cor4 = CATEGORIAS_POR_ID.get(a4.categoria)?.cor || '#0F5B78';
      desenharCarimboInclinadoCanvas(ctx, rx + rw - 68, 650, cor4, a4.nomeCurto, dados.visitados[a4.id] || '', -0.1, false);
    }
  }

  ctx.fillStyle = '#6B594C';
  ctx.font = '500 10.5px "IBM Plex Mono", monospace';
  ctx.fillText('ncs.org.br/te-amo-parana · Simprax cedido gratuitamente à NCS', rx, 702, rw);

  ctx.fillStyle = '#5D4C40';
  ctx.font = '500 9.5px "IBM Plex Mono", monospace';
  ctx.fillText(linhaCreditos, lx, 742, W - lx * 2);
}

function desenharVersaoStories(
  canvas: HTMLCanvasElement,
  imgs: Array<HTMLImageElement | null>,
  fotos: FotoPostalCandidata[],
  ids: string[],
  cidadesVisitadas: number,
  visitados: Record<string, string>,
  tituloNivel: string,
  msg: string,
  remetente: string,
  hoje: string,
  linhaCreditos: string,
): void {
  const W = 1080;
  const H = 1920;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#F7F0E2';
  ctx.fillRect(0, 0, W, H);
  desenharFibrasPapel(ctx, W, H);

  ctx.strokeStyle = '#1B5E42';
  ctx.lineWidth = 3;
  ctx.strokeRect(32, 32, W - 64, H - 64);
  desenharTramaPinhao(ctx, 56, 52, W - 112);
  desenharTramaPinhao(ctx, 56, H - 58, W - 112);

  ctx.fillStyle = '#1B5E42';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillText('TE AMO PARANÁ · ATLAS TURÍSTICO', 68, 126);

  ctx.fillStyle = '#241914';
  ctx.font = '700 66px "Fraunces", Georgia, serif';
  ctx.fillText('Saudações do', 68, 198, 620);
  ctx.fillText('Paraná!', 68, 268, 620);

  ctx.fillStyle = '#9A3F23';
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(tituloNivel, 68, 314, 560);

  desenharSeloEObliterador(ctx, W - 210, 96, ids.length, cidadesVisitadas);

  const mx = 64;
  const mw = W - 128;
  ctx.save();
  retanguloArredondado(ctx, mx, 356, mw, 570, 16);
  ctx.clip();
  if (imgs[0]) {
    desenharImagemCover(ctx, imgs[0], mx, 356, mw, 570);
  } else {
    ctx.fillStyle = '#E6DAC6';
    ctx.fillRect(mx, 356, mw, 570);
  }
  const g1 = ctx.createLinearGradient(0, 770, 0, 926);
  g1.addColorStop(0, 'rgba(18, 28, 22, 0)');
  g1.addColorStop(1, 'rgba(18, 28, 22, 0.74)');
  ctx.fillStyle = g1;
  ctx.fillRect(mx, 770, mw, 156);
  ctx.restore();

  ctx.fillStyle = '#FFFDF8';
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    fotos[0] ? `${fotos[0].titulo} · ${fotos[0].cidade}` : 'Paraná',
    mx + 28,
    892,
    mw - 56,
  );

  const subW = (mw - 20) / 2;
  [1, 2].forEach((idx, col) => {
    const sx = mx + col * (subW + 20);
    const sy = 948;
    const sh = 310;
    ctx.save();
    retanguloArredondado(ctx, sx, sy, subW, sh, 12);
    ctx.clip();
    if (imgs[idx]) {
      desenharImagemCover(ctx, imgs[idx]!, sx, sy, subW, sh);
    } else {
      ctx.fillStyle = '#E6DAC6';
      ctx.fillRect(sx, sy, subW, sh);
    }
    const g2 = ctx.createLinearGradient(0, sy + sh - 76, 0, sy + sh);
    g2.addColorStop(0, 'rgba(18, 28, 22, 0)');
    g2.addColorStop(1, 'rgba(18, 28, 22, 0.74)');
    ctx.fillStyle = g2;
    ctx.fillRect(sx, sy + sh - 76, subW, 76);
    ctx.restore();

    ctx.fillStyle = '#FFFDF8';
    ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      fotos[idx] ? `${fotos[idx].titulo} · ${fotos[idx].cidade}` : 'Paraná',
      sx + 18,
      sy + sh - 20,
      subW - 36,
    );
  });

  ctx.fillStyle = '#36271F';
  ctx.font = 'italic 34px "Fraunces", Georgia, serif';
  const linhas = quebrarTextoSeguro(ctx, msg, mw - 24, 4);
  for (let i = 0; i < 4; i++) {
    const ly = 1356 + i * 74;
    if (linhas[i]) ctx.fillText(linhas[i], mx + 8, ly, mw - 16);
    ctx.strokeStyle = '#DDD0BB';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(mx, ly + 18);
    ctx.lineTo(mx + mw, ly + 18);
    ctx.stroke();
  }

  ctx.fillStyle = '#1B5E42';
  ctx.font = '700 32px "Fraunces", Georgia, serif';
  ctx.fillText(`— ${remetente}`, mx + 8, 1672, 540);
  ctx.fillStyle = '#746255';
  ctx.font = '500 19px "IBM Plex Mono", monospace';
  ctx.fillText(`Paraná, Brasil · ${hoje}`, mx + 8, 1712, 540);

  ids.slice(0, 2).forEach((id, i) => {
    const a = ATRATIVOS_POR_ID.get(id);
    if (!a) return;
    const cor = CATEGORIAS_POR_ID.get(a.categoria)?.cor || '#1B5E42';
    const ang = (((hashSimples(id) % 15) - 7) * Math.PI) / 180;
    desenharCarimboInclinadoCanvas(
      ctx,
      W - 270 + i * 135,
      1688,
      cor,
      a.nomeCurto,
      visitados[id] || '',
      ang,
      i === 0,
    );
  });

  ctx.fillStyle = '#6B594C';
  ctx.font = '500 16px "IBM Plex Mono", monospace';
  ctx.fillText(
    `ncs.org.br/te-amo-parana · Simprax & NCS · ${ATRATIVOS.length} lugares · ${CIDADES_ORDENADAS.length} cidades no mapa`,
    mx + 8,
    1790,
    mw,
  );

  ctx.fillStyle = '#5D4C40';
  ctx.font = '500 13.5px "IBM Plex Mono", monospace';
  const linhasCred = quebrarTextoSeguro(ctx, linhaCreditos, mw, 2);
  linhasCred.forEach((l, i) => {
    ctx.fillText(l, mx + 8, 1824 + i * 20, mw);
  });
}

export function compartilharOuBaixarPostal(
  canvas: HTMLCanvasElement,
  modo: 'compartilhar' | 'baixar',
  formato: FormatoPostal = 'postal',
): Promise<string> {
  return new Promise((resolve) => {
    canvas.toBlob(async (blob) => {
      if (!blob) {
        resolve('Não foi possível gerar a imagem do postal.');
        return;
      }
      const sufixo = formato === 'stories' ? 'stories-9x16' : 'postal';
      const nomeArquivo = `te-amo-parana-${sufixo}-${new Date().toISOString().slice(0, 10)}.png`;

      if (modo === 'compartilhar' && typeof navigator.share === 'function') {
        try {
          const arquivo = new File([blob], nomeArquivo, { type: 'image/png' });
          if (!navigator.canShare || navigator.canShare({ files: [arquivo] })) {
            await navigator.share({
              title: 'Cartão-Postal do Paraná — Te Amo Paraná',
              text: 'Meu cartão-postal do guia interativo Te Amo Paraná (ncs.org.br/te-amo-parana)!',
              files: [arquivo],
            });
            resolve('Cartão-postal compartilhado!');
            return;
          }
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') {
            resolve('Compartilhamento cancelado.');
            return;
          }
        }
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = nomeArquivo;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      resolve('Cartão-postal salvo em PNG!');
    }, 'image/png');
  });
}
