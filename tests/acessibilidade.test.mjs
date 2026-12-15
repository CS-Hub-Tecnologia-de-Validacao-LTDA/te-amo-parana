// Testes anti-regressão de acessibilidade WCAG 2.1 AA (Frente 04, passo 10).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { formatarAcessibilidadeTexto, temInfoAcessibilidadeComFonte } from '../src/lib/acessibilidadeLocal.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function listarCss(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...listarCss(full));
    else if (e.name.endsWith('.css')) out.push(full);
  }
  return out;
}

test('Frente 04: nenhum CSS em src/ possui texto menor que 0,8rem e base é >= 16px', () => {
  const styleCss = fs.readFileSync(path.join(root, 'src/style.css'), 'utf8');
  assert.match(styleCss, /font-size:\s*16px;/, 'Fonte base em src/style.css deve ser 16px');

  for (const arq of listarCss(path.join(root, 'src'))) {
    const rel = path.relative(root, arq);
    const txt = fs.readFileSync(arq, 'utf8');
    assert.doesNotMatch(txt, /backdrop-filter\s*:/i, `${rel} não deve usar backdrop-filter`);

    for (const m of txt.matchAll(/font-size\s*:\s*(0?\.[0-7]\d*)rem\b/gi)) {
      assert.fail(`font-size abaixo de 0,8rem (${m[0]}) encontrado em ${rel}`);
    }
    for (const m of txt.matchAll(/font\s*:\s*[^;{}]*?\s(0?\.[0-7]\d*)rem\b/gi)) {
      assert.fail(`shorthand font abaixo de 0,8rem (${m[0]}) encontrado em ${rel}`);
    }
  }
});

test('Frente 04: preferências do sistema (reduced-motion e prefers-contrast), barra e mapa acessível presentes', () => {
  const a11yCss = fs.readFileSync(path.join(root, 'src/styles/acessibilidade.css'), 'utf8');
  assert.ok(a11yCss.includes('prefers-reduced-motion: reduce'), 'prefers-reduced-motion ausente');
  assert.ok(a11yCss.includes('prefers-contrast: more'), 'prefers-contrast ausente');
  assert.ok(a11yCss.includes('html.a11y-contraste'), 'Tema alto contraste ausente');
  assert.ok(a11yCss.includes('.sr-only'), 'Regra .sr-only deve estar em src/styles/acessibilidade.css para chegar a todas as páginas SSG');
  assert.ok(/^\.pular-conteudo\s*\{/m.test(a11yCss) && a11yCss.includes('.pular-conteudo:focus'), 'Regras de tela .pular-conteudo devem estar em src/styles/acessibilidade.css');
  assert.ok(a11yCss.includes('html.a11y-contraste .hub-ncs h1') && a11yCss.includes('html.a11y-contraste .rt-foto'), 'Alto contraste deve cobrir títulos de hubs e superfícies claras');
  assert.ok(a11yCss.includes('html.a11y-fonte-1') && a11yCss.includes('html.a11y-fonte-2'), 'Escalas A+/A++ ausentes');

  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('class="pular-conteudo"'), 'Link pular para o conteúdo ausente em index.html');
  assert.ok(html.includes('class="barra-a11y"'), 'Barra de acessibilidade ausente em index.html');
  assert.ok(html.includes('id="mapa-live"') && html.includes('aria-live="polite"'), 'Região aria-live do mapa ausente');
  assert.ok(html.includes('Ver estes lugares em lista'), 'Link alternativo em lista ausente no mapa');

  const headers = fs.readFileSync(path.join(root, 'public/_headers'), 'utf8');
  assert.ok(headers.includes('https://vlibras.gov.br'), 'CSP deve autorizar VLibras sob demanda (D3)');
});

test('Frente 04: campo acessibilidade estruturado nos registros com fonte e sem perda de dados', () => {
  const det = JSON.parse(fs.readFileSync(path.join(root, 'src/data/atrativos-detalhes.json'), 'utf8'));
  const comFonte = Object.entries(det).filter(([, d]) => temInfoAcessibilidadeComFonte(d));
  assert.ok(comFonte.length >= 8, `Esperados >= 8 registros com acessibilidade por fonte, encontrados ${comFonte.length}`);

  for (const [id, d] of comFonte) {
    assert.equal(typeof d.acessibilidade, 'object', `${id} deve usar objeto estruturado de acessibilidade`);
    assert.ok(d.acessibilidade.fonte && d.acessibilidade.fonte.trim().length > 2, `${id} sem fonte estruturada`);
    const fmt = formatarAcessibilidadeTexto(d);
    assert.equal(fmt.temFonte, true);
    assert.ok(fmt.partes.length >= 1);
  }

  const vazio = formatarAcessibilidadeTexto({});
  assert.equal(vazio.temFonte, false);
  assert.match(vazio.partes[0], /Confirmar condições de acesso/);
});
