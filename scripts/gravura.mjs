// Matriz gráfica usada apenas durante o build. Nenhum canvas é enviado ao visitante.
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { readFileSync } from 'node:fs';

const fontes = {
  Livro: 'node_modules/@fontsource/fraunces/files/fraunces-latin-700-normal.woff',
  Tipo: 'node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff',
  Mao: 'scripts/fontes/caveat.woff',
};
for (const [nome, arquivo] of Object.entries(fontes)) {
  if (!GlobalFonts.registerFromPath(arquivo, nome)) throw new Error(arquivo);
}

const papel = '#fff1d9', sol = '#ffd087';
const svg = (nome, lado) => loadImage(Buffer.from(readFileSync('public/' + nome + '.svg', 'utf8')
  .replace('<svg ', `<svg width="${lado}" height="${lado}" `)));
const marca = await svg('favicon', 180);
// As letras curvas do carimbo são compostas uma a uma para não depender de textPath.
const desenho = readFileSync('public/carimbo.svg', 'utf8').split('<g clip-path="url(#b)">')[1].split('</g>')[0];

// Pool de superfícies Skia 1200x630 (reutiliza superfícies nativas com segurança em chamadas concorrentes sem vazar RAM)
const poolCanvas = [];
function alugarCanvas() {
  return poolCanvas.pop() || createCanvas(1200, 630);
}
function devolverCanvas(c) {
  if (poolCanvas.length < 4) poolCanvas.push(c);
}

// Cache LRU limitado de imagens decodificadas (elimina redecodificação repetida do fallback e fotos reutilizadas)
const MAX_IMG_CACHE = 48;
const imagensCache = new Map();
const matrizes = new Map();

function carregarImagemCache(arquivo) {
  const existente = imagensCache.get(arquivo);
  if (existente) {
    imagensCache.delete(arquivo);
    imagensCache.set(arquivo, existente);
    return existente;
  }
  if (imagensCache.size >= MAX_IMG_CACHE) {
    const maisAntiga = imagensCache.keys().next().value;
    if (maisAntiga) imagensCache.delete(maisAntiga);
  }
  const prom = loadImage('public/' + arquivo);
  imagensCache.set(arquivo, prom);
  return prom;
}

export async function icone() {
  const tela = createCanvas(180, 180);
  tela.getContext('2d').drawImage(marca, 0, 0, 180, 180);
  return tela.encode('png');
}

function texto(ctx, t, x, y, cor, fonte, tamanho, limite) {
  ctx.fillStyle = cor;
  ctx.font = tamanho + 'px ' + fonte;
  ctx.fillText(t, x, y, limite);
}

function titulo(ctx, t, cor) {
  let linhas;
  let tamanho = 87;
  for (; tamanho >= 39; tamanho -= 2) {
    ctx.font = tamanho + 'px Livro';
    linhas = [''];
    for (const s of t.split(/\s+/)) {
      const atual = linhas.at(-1);
      if (atual && ctx.measureText(atual + ' ' + s).width > 540) linhas.push(s);
      else linhas[linhas.length - 1] = atual ? atual + ' ' + s : s;
    }
    if (linhas.length * tamanho * 1.11 <= 244) break;
  }
  linhas.forEach((s, i) => texto(ctx, s, 68, 299 + (i - (linhas.length - 1) / 2) * tamanho * 1.11 + tamanho * 0.32, cor, 'Livro', tamanho, 538));
}

function circulo(ctx, r, cor, fundo = false) {
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, 2 * Math.PI);
  if (fundo) { ctx.fillStyle = cor; ctx.fill(); }
  else { ctx.strokeStyle = cor; ctx.stroke(); }
}

function arco(ctx, s, r, inverso, cor) {
  const passo = (inverso ? -1 : 1) * 2.66 / s.length;
  ctx.save();
  ctx.rotate(-(s.length - 1) * passo / 2);
  ctx.font = '13px Tipo';
  ctx.textAlign = 'center';
  ctx.fillStyle = cor;
  for (const ch of s) {
    ctx.fillText(ch, 0, inverso ? r : -r);
    ctx.rotate(passo);
  }
  ctx.restore();
}

async function obterMatrizSelo(cor) {
  let prom = matrizes.get(cor);
  if (!prom) {
    const markup = `<svg width="620" height="620" viewBox="0 0 160 160" fill="none" stroke="${cor}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">${desenho}</svg>`;
    prom = loadImage(Buffer.from(markup));
    matrizes.set(cor, prom);
  }
  return prom;
}

async function selo(ctx, x, y, r, cor, nome) {
  const imagemSelo = await obterMatrizSelo(cor);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.19);
  ctx.scale(r / 80, r / 80);
  circulo(ctx, 80, papel, true);
  ctx.lineWidth = 2;
  circulo(ctx, 76, cor);
  circulo(ctx, 54, cor);
  ctx.lineWidth = 0.65;
  circulo(ctx, 73, cor);
  arco(ctx, 'TE AMO ' + nome.toUpperCase(), 59, false, cor);
  arco(ctx, nome === 'Paraná' ? 'SUL DO BRASIL' : 'NORTE DO PARANÁ', 68, true, cor);
  ctx.beginPath();
  ctx.arc(0, 0, 53, 0, 2 * Math.PI);
  ctx.clip();
  ctx.drawImage(imagemSelo, -80, -80, 160, 160);
  ctx.restore();
}

export async function imprimir({ local, foto, titulo: nome, serie, etiqueta, capa = false }) {
  const img = foto ? await carregarImagemCache(foto.arquivo) : null;
  const tinta = local === 'Londrina' ? '#7a2b1b' : '#0c3c33';
  const matrizSelo = await obterMatrizSelo(tinta);
  void matrizSelo;

  const matriz = alugarCanvas();
  try {
    const ctx = matriz.getContext('2d');
    const fundo = ctx.createLinearGradient(0, 0, 1200, 630);
    fundo.addColorStop(0, tinta);
    fundo.addColorStop(1, local === 'Londrina' ? '#4c190f' : '#062720');
    ctx.save();
    ctx.fillStyle = fundo;
    ctx.fillRect(0, 0, 1200, 630);
    ctx.strokeStyle = sol + '65';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      ctx.moveTo(0, 511 + i * 6);
      ctx.bezierCurveTo(210, 426 + i * 7, 445, 669 + i * 6, 764, 465 + i * 7);
      ctx.quadraticCurveTo(987, 342 + i * 7, 1200, 420 + i * 7);
    }
    ctx.stroke();
    ctx.strokeRect(22, 22, 1156, 586);
    ctx.strokeRect(28, 28, 1144, 574);
    texto(ctx, serie.toUpperCase(), 71, 92, sol, 'Tipo', 23, 526);
    if (capa) {
      ctx.save();
      ctx.translate(81, 247);
      ctx.rotate(-0.1);
      texto(ctx, 'Te Amo', 0, 0, sol, 'Mao', 100, 480);
      ctx.restore();
      texto(ctx, local, 61, 371, papel, 'Livro', local === 'Londrina' ? 118 : 148, 546);
    } else titulo(ctx, nome, papel);
    texto(ctx, etiqueta, 72, 455, sol, 'Mao', 42, 532);
    texto(ctx, capa ? 'ncs.org.br/te-amo-' + (local === 'Londrina' ? 'londrina' : 'parana') : 'Te Amo ' + local + ' · NCS', 71, 573, papel, 'Tipo', 24, 530);
    if (foto && img) {
      const s = Math.max(480 / img.width, 480 / img.height);
      ctx.save();
      ctx.translate(883, 303);
      ctx.beginPath();
      ctx.arc(0, 0, 240, Math.PI, Math.PI * 2);
      ctx.lineTo(240, 240);
      ctx.lineTo(-240, 240);
      ctx.closePath();
      ctx.save();
      ctx.clip();
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, -img.width * s / 2, -img.height * s / 2, img.width * s, img.height * s);
      ctx.restore();
      ctx.strokeStyle = sol;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
      await selo(ctx, 1094, 498, 68, tinta, local);
      texto(ctx, foto.autor + ' · ' + foto.licenca + ' · recorte', 642, 581, papel, 'Tipo', 16, 500);
    } else {
      // Sem fotografia licenciada, usar somente a xilogravura da coleção.
      await selo(ctx, 898, 310, 212, tinta, local);
    }
    ctx.restore();
    return await (capa ? matriz.encode('png') : matriz.encode('jpeg', 74));
  } finally {
    devolverCanvas(matriz);
  }
}
