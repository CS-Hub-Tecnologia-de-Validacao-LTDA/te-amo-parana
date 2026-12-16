// Testes anti-regressão de acessibilidade WCAG 2.1 AA (Frente 04, passo 10).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test, { after } from 'node:test';
import { fileURLToPath } from 'node:url';
import { formatarAcessibilidadeTexto, temInfoAcessibilidadeComFonte } from '../src/lib/acessibilidadeLocal.ts';
import {
  carregarPrefsA11y,
  montarBarraAcessibilidade,
  obterEstadoVLibras,
  resetarEstadoVLibras,
  salvarPrefsA11y,
} from '../src/lib/a11yBarra.ts';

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
  assert.ok(a11yCss.includes('--linho: #000000;') && a11yCss.includes('html.a11y-contraste .retrato .rt-capa') && a11yCss.includes('html.a11y-contraste .rt-proximo'), 'Alto contraste deve manter fundo escuro (#000000) em --linho, .rt-capa e .rt-proximo');
  assert.ok(a11yCss.includes("html.a11y-contraste .barra-a11y a[aria-current='page']"), 'Alto contraste deve garantir leitura da pílula ativa de idioma');
  assert.ok(a11yCss.includes('.barra-a11y a.busca-global-item'), 'Especificidade de .barra-a11y a.busca-global-item obrigatória para vencer .barra-a11y a (#fff8eb)');
  assert.ok(a11yCss.includes('html.a11y-contraste .barra-a11y a.busca-global-item:hover small'), 'Alto contraste deve garantir leitura de <small> no hover da busca global');
  assert.ok(a11yCss.includes('html.a11y-fonte-1') && a11yCss.includes('html.a11y-fonte-2'), 'Escalas A+/A++ ausentes');

  const hubCss = fs.readFileSync(path.join(root, 'src/styles/hub.css'), 'utf8');
  assert.ok(hubCss.includes('#edicao.hub-ncs .hub-btn'), 'hub.css deve usar especificidade #edicao.hub-ncs .hub-btn para vencer #edicao a { color: inherit }');
  const lugCss = fs.readFileSync(path.join(root, 'src/styles/lugares.css'), 'utf8');
  assert.ok(lugCss.includes('#edicao .rt-ods a') && lugCss.includes('#edicao .rt-gps-cta'), 'lugares.css deve usar especificidade #edicao em .rt-ods a e .rt-gps-cta');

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
  assert.ok(comFonte.length >= 17, `Esperados >= 17 registros com acessibilidade por fonte, encontrados ${comFonte.length}`);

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

test('H7: a11yBarra runtime — persistência, idempotência, VLibras offline/erro e i18n EN/ES', () => {
  const prevWin = globalThis.window;
  const prevDoc = globalThis.document;
  const prevNavDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');

  const restore = () => {
    resetarEstadoVLibras();
    if (prevWin === undefined) delete globalThis.window;
    else globalThis.window = prevWin;
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
    if (prevNavDesc) Object.defineProperty(globalThis, 'navigator', prevNavDesc);
    else delete globalThis.navigator;
  };
  after(restore);

  const criarEl = (tag = 'div', attrs = {}) => {
    const listeners = new Map();
    const classes = new Set();
    const attrMap = new Map(Object.entries(attrs));
    const el = {
      tagName: tag.toUpperCase(),
      className: '',
      textContent: '',
      innerHTML: '',
      dataset: {},
      children: [],
      removed: false,
      classList: {
        toggle(cls, force) {
          if (force === undefined) {
            if (classes.has(cls)) classes.delete(cls);
            else classes.add(cls);
          } else if (force) classes.add(cls);
          else classes.delete(cls);
        },
        contains: (cls) => classes.has(cls),
      },
      setAttribute(k, v) {
        attrMap.set(k, String(v));
      },
      getAttribute(k) {
        return attrMap.get(k) ?? null;
      },
      addEventListener(ev, fn) {
        if (!listeners.has(ev)) listeners.set(ev, []);
        listeners.get(ev).push(fn);
      },
      dispatch(ev, payload = {}) {
        for (const fn of listeners.get(ev) || []) fn(payload);
      },
      appendChild(child) {
        el.children.push(child);
        return child;
      },
      remove() {
        el.removed = true;
      },
    };
    return el;
  };

  try {
    const store = new Map();
    const winListeners = new Map();
    const htmlEl = criarEl('html');
    htmlEl.lang = 'pt-BR';
    const statusEl = criarEl('span');
    const btnContraste = criarEl('button');
    const btnLibras = criarEl('button');
    const btnF0 = criarEl('button');
    btnF0.dataset.a11yFonte = '0';
    const btnF1 = criarEl('button');
    btnF1.dataset.a11yFonte = '1';
    const btnF2 = criarEl('button');
    btnF2.dataset.a11yFonte = '2';

    const barraEl = criarEl('nav');
    barraEl.querySelector = (sel) => {
      if (sel === '.barra-a11y-status') return statusEl;
      if (sel === '[data-a11y-contraste]') return btnContraste;
      if (sel === '[data-a11y-libras]') return btnLibras;
      return null;
    };
    barraEl.querySelectorAll = (sel) => (sel === '[data-a11y-fonte]' ? [btnF0, btnF1, btnF2] : []);

    const scriptsAdicionados = [];
    const bodyEl = criarEl('body');
    const headEl = criarEl('head');
    headEl.appendChild = (child) => {
      scriptsAdicionados.push(child);
      return child;
    };

    globalThis.window = {
      localStorage: {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
      },
      addEventListener(ev, fn) {
        if (!winListeners.has(ev)) winListeners.set(ev, []);
        winListeners.get(ev).push(fn);
      },
    };
    globalThis.document = {
      documentElement: htmlEl,
      body: bodyEl,
      head: headEl,
      createElement: (tag) => criarEl(tag),
      querySelector: (sel) => (sel === '.barra-a11y' ? barraEl : null),
      querySelectorAll: () => [],
    };
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { onLine: true },
    });

    // 1. Recuperação de JSON corrompido e fonte fora de faixa
    store.set('te-amo-parana-a11y', '{invalido');
    assert.deepEqual(carregarPrefsA11y(), { contraste: false, fonte: 0 });
    salvarPrefsA11y({ contraste: true, fonte: 99 });
    assert.deepEqual(carregarPrefsA11y(), { contraste: true, fonte: 0 });
    store.clear();

    // 2. Montagem idempotente (chamar 2x não duplica listeners)
    montarBarraAcessibilidade();
    montarBarraAcessibilidade();
    assert.equal(barraEl.dataset.a11yLigada, '1');

    btnContraste.dispatch('click');
    assert.equal(htmlEl.classList.contains('a11y-contraste'), true, 'Clique único após montagem 2x deve ativar contraste sem reverter');
    assert.equal(btnContraste.getAttribute('aria-pressed'), 'true');
    assert.equal(statusEl.textContent, 'Alto contraste ativado.');

    btnF2.dispatch('click');
    assert.equal(htmlEl.classList.contains('a11y-fonte-2'), true);
    assert.equal(btnF2.getAttribute('aria-pressed'), 'true');

    // 3. Localização de anúncios em EN e ES
    htmlEl.lang = 'en';
    btnContraste.dispatch('click');
    assert.equal(statusEl.textContent, 'High contrast disabled.');
    htmlEl.lang = 'es';
    btnF1.dispatch('click');
    assert.equal(statusEl.textContent, 'Fuente ampliada (A+).');

    // 4. VLibras offline guarda estado idle e anuncia mensagem traduzida
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { onLine: false } });
    btnLibras.dispatch('click');
    assert.equal(obterEstadoVLibras(), 'idle');
    assert.equal(btnLibras.getAttribute('aria-pressed'), 'false');
    assert.match(statusEl.textContent, /Sin conexión/);

    // 5. VLibras erro de carga reseta estado para idle e remove script
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { onLine: true } });
    htmlEl.lang = 'en';
    btnLibras.dispatch('click');
    assert.equal(obterEstadoVLibras(), 'loading');
    assert.equal(scriptsAdicionados.length, 1);
    assert.equal(scriptsAdicionados[0].referrerPolicy, 'no-referrer');
    scriptsAdicionados[0].onerror();
    assert.equal(obterEstadoVLibras(), 'idle');
    assert.equal(scriptsAdicionados[0].removed, true);
    assert.equal(btnLibras.getAttribute('aria-pressed'), 'false');
    assert.match(statusEl.textContent, /unavailable/i);
  } finally {
    restore();
  }
});
