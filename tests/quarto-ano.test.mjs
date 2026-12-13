import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { quartoAno } from '../scripts/quarto-ano.mjs';

test('as cinco folhas conectam duas fontes visuais, a leitura e a edição impressa', async () => {
  const ler = id=>JSON.parse(readFileSync('src/data/'+id+'.json','utf8'));
  const fotos = new Map(ler('fotos').fotos.map(f=>[f.id,f]));
  const lugares = new Map(ler('atrativos').map(a=>[a.id,a]));
  const paginas = new Set();
  const publicar = async (tipo,slug,serie,titulo,descricao,etiqueta,foto,{html})=>{
    assert.equal(tipo,'quarto-ano');
    assert.equal((html.match(/<figure>/g)||[]).length,2);
    assert.equal((html.match(/data-escolha="sim"/g)||[]).length,1);
    assert(html.includes('href="/te-amo-parana/quarto-ano.pdf"') && html.includes('role="status"'));
    assert(html.includes('Secretaria Municipal de Educação de Londrina'));
    assert(!html.includes('@edu.londrina') && !html.includes('<input'));
    if (slug==='mudanca') assert(html.includes('class="planta-ano"') && html.includes('/memoria/estacao/'));
    if (slug==='memorias') assert(html.includes('/memoria/arol/') && html.includes('/memoria/memorial/'));
    paginas.add(slug);
  };
  await quartoAno({ler,h:String,fotos,lugares,publicar});
  assert.equal(paginas.size,5);
  const pdf = readFileSync('public/quarto-ano.pdf');
  assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
  assert(pdf.length < 3*1024*1024);
});
