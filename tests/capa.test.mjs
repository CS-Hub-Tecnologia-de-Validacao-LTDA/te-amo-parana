import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { abreAtlas, lerEndereco, linkDoGuia } from '../src/lib/destino.ts';

test('a capa preserva a entrada 2D, os links antigos e os QR impressos', () => {
  for (const q of ['modo=2d','mapa=1','satelite=1','viagem=estacao','origem=parana','lugar=a',
    'roteiro=b','regiao=c','cidade=','escola=1','aula=d&nivel=medio','foto=e','galeria=1','olhares=agua']) {
    assert.equal(abreAtlas(new URLSearchParams(q)), true, q);
  }
  for (const q of ['','utm_source=mensagem','fbclid=post']) assert.equal(abreAtlas(new URLSearchParams(q)),false,q);
});

test('a capa traz foto licenciada, compartilhamento e mapa direto', () => {
  const html = readFileSync('index.html','utf8');
  const fotos = JSON.parse(readFileSync('src/data/fotos.json','utf8')).fotos;
  const id = html.match(/fetchpriority="high" src="\/te-amo-parana\/([^"]+)"/)[1];
  const f = fotos.find(f=>f.arquivo===id);
  assert(f && html.includes(f.autor) && html.includes(f.licencaUrl));
  assert(html.includes('href="/te-amo-parana/?mapa=1"'));
  const imagem = html.match(/property="og:image" content="([^"]+)"/)[1];
  assert(html.includes('name="twitter:image" content="'+imagem+'"'));
  const png = readFileSync('public'+new URL(imagem).pathname.replace(/^\/te-amo-parana/,''));
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1200,630]);
  assert(png.length < 300*1024);
});

test('copiar a barra de endereço preserva a obra, a foto no verso e os filtros', () => {
  const dominio = 'https://ncs.org.br';
  for (const caminho of ['/te-amo-parana/lugar/museu-historico/','/te-amo-parana/viagem/curitiba/verso/','/te-amo-parana/foto/passeio-1900/',
    '/te-amo-parana/olhares/agua/','/te-amo-parana/roteiro/centro/?modo=2d','/te-amo-parana/lugar/estacao/?roteiro=centro&satelite=1']) {
    const virtual = lerEndereco(dominio+caminho);
    assert.equal(virtual.pathname,'/te-amo-parana/');
    assert.equal(linkDoGuia(virtual).href,dominio+caminho);
  }
  const u = lerEndereco(dominio+'/te-amo-parana/?viagem=curitiba&verso=1');
  assert.equal(linkDoGuia(u).pathname,'/te-amo-parana/viagem/curitiba/verso/');
  u.search = '';
  assert.equal(linkDoGuia(u).href,dominio+'/te-amo-parana/?mapa=1');
});

test('o QR de um parceiro começa na raiz mesmo quando o guia abriu em outro roteiro', () => {
  const src = readFileSync('src/components/PortfolioComturModal.ts','utf8');
  assert.ok(!src.includes('window.location.pathname'));
  assert.ok(readFileSync('index.html','utf8').includes('/quarto-ano/rotulo/'));
});
