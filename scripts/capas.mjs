import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { icone, imprimir } from './gravura.mjs';

// Regenerar com node scripts/capas.mjs na raiz. A geração das páginas usa somente as capas prontas.
const londrina = readFileSync('index.html', 'utf8').includes('data-atlas="londrina"');
const local = londrina ? 'Londrina' : 'Paraná';
const fotoId = londrina ? 'lago-igapo-entardecer-2026-prado' : 'pg-buraco-padre-cach';
const foto = JSON.parse(readFileSync('src/data/fotos.json', 'utf8')).fotos.find((f) => f.id === fotoId);
if (!foto) {
  console.error(`Foto de capa "${fotoId}" não encontrada em src/data/fotos.json.`);
  process.exit(1);
}

const caminho = 'public/og-' + (londrina ? 'visite-londrina' : 'te-amo-parana') + '.png';
const arte = await imprimir({
  local,
  foto,
  serie: 'Caderno de viagem  /  0' + (londrina ? 1 : 2),
  etiqueta: londrina ? 'Da estação à terra roxa' : 'Do cais aos trilhos',
  capa: true,
});

try {
  const otimizada = execFileSync(
    'magick',
    ['png:-', '-strip', '-dither', 'Riemersma', '-colors', '256', 'PNG8:-'],
    { input: arte },
  );
  writeFileSync(caminho, otimizada);
} catch (err) {
  const codigo = err && typeof err === 'object' && 'code' in err ? err.code : '';
  if (codigo === 'ENOENT') {
    console.warn(`Aviso: ImageMagick ("magick") não encontrado no PATH; gravando PNG sem quantização PNG8 em ${caminho}.`);
    writeFileSync(caminho, arte);
  } else {
    throw err;
  }
}

writeFileSync('public/icone-180.png', await icone());
