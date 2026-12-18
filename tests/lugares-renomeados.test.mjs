// Fichas que mudaram de endereço continuam acessíveis pelo link antigo (301 no middleware do Cloudflare Pages).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LUGARES_RENOMEADOS, onRequest } from '../functions/_middleware.js';

const atrativos = JSON.parse(fs.readFileSync('src/data/atrativos.json', 'utf8'));
const ids = new Set(atrativos.map((a) => a.id));

test('lugares renomeados: id novo existe, id antigo não existe mais como ficha', () => {
  for (const [antigo, novo] of Object.entries(LUGARES_RENOMEADOS)) {
    assert.ok(ids.has(novo), `Ficha nova ausente: ${novo}`);
    assert.ok(!ids.has(antigo), `Id antigo ainda é ficha: ${antigo}`);
  }
});

test('lugares renomeados: link antigo responde 301 para o novo em PT, EN, ES e no mapa', async () => {
  const casos = [
    ['https://ncs.org.br/te-amo-parana/lugar/cst-moinho-castrolanda/', '/te-amo-parana/lugar/cst-centro-cultural-castrolanda/'],
    ['https://ncs.org.br/te-amo-parana/lugar/cst-moinho-castrolanda', '/te-amo-parana/lugar/cst-centro-cultural-castrolanda/'],
    ['https://te-amo-parana.pages.dev/lugar/cst-moinho-castrolanda/', '/te-amo-parana/lugar/cst-centro-cultural-castrolanda/'],
    ['https://ncs.org.br/te-amo-parana/en/lugar/cst-moinho-castrolanda/', '/te-amo-parana/en/lugar/cst-centro-cultural-castrolanda/'],
    ['https://ncs.org.br/te-amo-parana/es/lugar/cst-moinho-castrolanda/?passeio=caminho-das-tropas', '/te-amo-parana/es/lugar/cst-centro-cultural-castrolanda/?passeio=caminho-das-tropas'],
    ['https://ncs.org.br/te-amo-parana/?lugar=cst-moinho-castrolanda', '/te-amo-parana/?lugar=cst-centro-cultural-castrolanda'],
  ];
  for (const [de, para] of casos) {
    const r = await onRequest({ request: new Request(de), next: async () => new Response('ok') });
    assert.equal(r.status, 301, de);
    assert.equal(r.headers.get('Location'), para, de);
  }
  const outro = await onRequest({ request: new Request('https://ncs.org.br/te-amo-parana/lugar/cst-museu-do-tropeiro/'), next: async () => new Response('ok') });
  assert.equal(outro.status, 200);
});
