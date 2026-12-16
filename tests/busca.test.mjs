// Testes de busca global e filtros (Frente 08, passo 7).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after } from 'node:test';
import { fileURLToPath } from 'node:url';
import { gerarIndiceBusca, montarIndiceBusca } from '../scripts/indice-busca.mjs';
import { montarBuscaGlobal, resetarCacheBusca } from '../src/components/BuscaGlobal.ts';
import { buscarNoIndice, hrefBuscaSeguro, sugerirMunicipiosProximos } from '../src/lib/buscaMotor.ts';
import { safePushState, safeReplaceState } from '../src/lib/destino.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const ler = (n) => JSON.parse(fs.readFileSync(path.join(root, 'src/data', `${n}.json`), 'utf8'));

test('Frente 08: índice cobre 100% das cidades da rede, lugares e rotas, abaixo de 300 KB gzip', () => {
  const rede = ler('rede-parana');
  const atrativos = ler('atrativos');
  const roteiros = ler('roteiros');

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'te-amo-busca-'));
  try {
    const info = gerarIndiceBusca({ ler, outDir: tmp });
    assert.ok(info.gzipBytes <= 300 * 1024, `busca.json comprimido passou de 300 KB: ${info.gzipBytes}`);

    const payload = JSON.parse(fs.readFileSync(path.join(tmp, 'busca.json'), 'utf8'));
    const itens = payload.particionado
      ? [...payload.itens, ...JSON.parse(fs.readFileSync(path.join(tmp, 'busca-trabalhos.json'), 'utf8')).itens]
      : payload.itens;

    assert.equal(itens.filter((i) => i.tipo === 'cidade').length, rede.cidades.length);
    assert.equal(itens.filter((i) => i.tipo === 'lugar').length, atrativos.length);
    assert.equal(itens.filter((i) => i.tipo === 'rota').length, roteiros.length);
    assert.equal(payload.municipios.length, 399);
    assert.ok(
      itens.every((i) => !/\bundefined\b/i.test(i.termos || '')),
      'busca.json não pode conter "undefined" nos termos indexados (13c P6)',
    );
    assert.ok(
      itens.some((i) => i.cidade === 'Oeste do Paraná' && i.url.includes('/eixo/eixo-6-oeste-fronteira/')),
      'Recorte Oeste do Paraná deve seguir indexado em busca.json apontando para o Eixo 6 (13c P8)',
    );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('Frente 08: busca tolerante a acento ("sao jose" e "foz") e sugestões úteis para consulta vazia', () => {
  const { core, trabalhos, municipios } = montarIndiceBusca({ ler });
  const todos = [...core, ...trabalhos];

  const rSaoJose = buscarNoIndice(todos, 'sao jose', 10);
  assert.ok(rSaoJose.total > 0, 'Busca "sao jose" deve retornar resultados');
  assert.ok(
    rSaoJose.grupos.some((g) => g.tipo === 'cidade' && g.itens.some((i) => i.cidade === 'São José dos Pinhais')),
    '"sao jose" deve encontrar São José dos Pinhais',
  );

  const rFoz = buscarNoIndice(todos, 'foz', 10);
  assert.ok(rFoz.total > 0, 'Busca "foz" deve retornar resultados');
  assert.ok(
    rFoz.grupos.some((g) => g.tipo === 'cidade' && g.itens.some((i) => i.cidade === 'Foz do Iguaçu')),
    '"foz" deve encontrar Foz do Iguaçu',
  );
  assert.ok(
    rFoz.grupos.some((g) => g.tipo === 'lugar' && g.itens.some((i) => /Cataratas/i.test(i.titulo))),
    '"foz" deve encontrar Cataratas do Iguaçu',
  );

  const rInexistente = buscarNoIndice(todos, 'curitibba', 5);
  assert.equal(rInexistente.total, 0);
  const sug = sugerirMunicipiosProximos(municipios, 'curitibba', 3);
  assert.ok(sug.some((s) => s.nome === 'Curitiba'), 'Sugestão de busca vazia deve apontar Curitiba');
});

test('H3: hrefBuscaSeguro rejeita esquemas externos/relativos e safeReplaceState suporta SecurityError da History API', () => {
  assert.equal(hrefBuscaSeguro('/te-amo-parana/cidade/curitiba/', '/te-amo-parana'), '/te-amo-parana/cidade/curitiba/');
  assert.equal(hrefBuscaSeguro('/te-amo-parana/?lugar=foz-cataratas-iguacu', '/te-amo-parana'), '/te-amo-parana/?lugar=foz-cataratas-iguacu');
  assert.equal(hrefBuscaSeguro('javascript:alert(1)', '/te-amo-parana'), null);
  assert.equal(hrefBuscaSeguro('https://evil.example/te-amo-parana/', '/te-amo-parana'), null);
  assert.equal(hrefBuscaSeguro('//evil.example/te-amo-parana/', '/te-amo-parana'), null);
  assert.equal(hrefBuscaSeguro('/te-amo-parana/../fora/', '/te-amo-parana'), null);
  assert.equal(hrefBuscaSeguro('/outro-caminho/', '/te-amo-parana'), null);

  const histAntigo = globalThis.history;
  try {
    Object.defineProperty(globalThis, 'history', {
      configurable: true,
      value: {
        replaceState() {
          throw new Error('SecurityError: quota exceeded');
        },
        pushState() {
          throw new Error('SecurityError: quota exceeded');
        },
      },
    });
    assert.doesNotThrow(() => safeReplaceState(null, '/te-amo-parana/'));
    assert.doesNotThrow(() => safePushState(null, '/te-amo-parana/'));
  } finally {
    if (histAntigo === undefined) delete globalThis.history;
    else Object.defineProperty(globalThis, 'history', { configurable: true, value: histAntigo });
  }
});

test('H4: gerarIndiceBusca particiona deterministicamente abaixo do teto de 300 KB gz quando ultrapassa limiteGzipBytes', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'te-amo-busca-split-'));
  try {
    const info = gerarIndiceBusca({ ler, outDir: tmp, limiteGzipBytes: 1024 });
    assert.equal(info.particionado, true);
    const core = JSON.parse(fs.readFileSync(path.join(tmp, 'busca.json'), 'utf8'));
    const trab = JSON.parse(fs.readFileSync(path.join(tmp, 'busca-trabalhos.json'), 'utf8'));
    assert.equal(core.particionado, true);
    assert.equal(core.trabalhosUrl, '/te-amo-parana/busca-trabalhos.json');
    assert.ok(trab.itens.length > 0 && core.itens.length + trab.itens.length === info.itens);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('H7: montarBuscaGlobal usa estaNoMapa dinâmico, barra corrida assíncrona, funde busca-trabalhos e localiza EN/ES', async () => {
  const prevWin = globalThis.window;
  const prevDoc = globalThis.document;
  const prevFetch = globalThis.fetch;

  const restore = () => {
    resetarCacheBusca();
    if (prevWin === undefined) delete globalThis.window;
    else globalThis.window = prevWin;
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
    if (prevFetch === undefined) delete globalThis.fetch;
    else globalThis.fetch = prevFetch;
  };
  after(restore);

  const criarEl = () => {
    const listeners = new Map();
    const attrs = new Map();
    return {
      className: '',
      value: '',
      hidden: true,
      textContent: '',
      innerHTML: '',
      setAttribute: (k, v) => attrs.set(k, String(v)),
      getAttribute: (k) => attrs.get(k) ?? null,
      addEventListener(ev, fn) {
        if (!listeners.has(ev)) listeners.set(ev, []);
        listeners.get(ev).push(fn);
      },
      dispatch(ev, payload = {}) {
        for (const fn of listeners.get(ev) || []) fn(payload);
      },
      contains: () => false,
    };
  };

  try {
    const inputEl = criarEl();
    const painelEl = criarEl();
    const statusEl = criarEl();
    const appEl = { hidden: true };
    const barraEl = {
      buscaMontada: null,
      querySelector: (sel) => (sel === '.busca-global' ? barraEl.buscaMontada : null),
      prepend(wrap) {
        barraEl.buscaMontada = wrap;
      },
    };
    const docEl = { lang: 'en' };
    globalThis.window = {
      setTimeout: (fn) => {
        fn();
        return 1;
      },
      clearTimeout: () => {},
    };
    globalThis.document = {
      documentElement: docEl,
      getElementById: (id) => (id === 'app' ? appEl : null),
      querySelector: (sel) => (sel === '.barra-a11y' ? barraEl : null),
      createElement: () => {
        const w = criarEl();
        w.querySelector = (sel) => {
          if (sel === '#busca-global-input') return inputEl;
          if (sel === '#busca-global-resultados') return painelEl;
          if (sel === '#busca-global-status') return statusEl;
          return null;
        };
        return w;
      },
      addEventListener: () => {},
    };

    let resolveExtra;
    const extraPromise = new Promise((r) => {
      resolveExtra = r;
    });
    globalThis.fetch = async (url) => {
      if (String(url).endsWith('/busca.json')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            versao: 1,
            particionado: true,
            trabalhosUrl: '/te-amo-parana/busca-trabalhos.json',
            municipios: [[4106902, 'Curitiba', 'curitiba']],
            itens: [
              {
                tipo: 'lugar',
                titulo: 'Cataratas do Iguaçu',
                cidade: 'Foz do Iguaçu',
                url: '/te-amo-parana/lugar/foz-cataratas-iguacu/',
                mapaUrl: '/te-amo-parana/?lugar=foz-cataratas-iguacu',
                termos: 'cataratas do iguacu foz do iguacu parque',
              },
              {
                tipo: 'lugar',
                titulo: 'Salto Apucaraninha (Leitura)',
                cidade: 'Londrina',
                url: '/te-amo-parana/lugar/lnd-salto-apucaraninha/',
                termos: 'salto apucaraninha leitura londrina',
              },
            ],
          }),
        };
      }
      if (String(url).endsWith('/busca-trabalhos.json')) {
        await extraPromise;
        return {
          ok: true,
          status: 200,
          json: async () => ({
            itens: [
              {
                tipo: 'trabalho',
                titulo: 'Estudo sobre Araucárias',
                cidade: 'Curitiba',
                url: '/te-amo-parana/cidade/curitiba/',
                termos: 'estudo sobre araucarias curitiba',
              },
            ],
          }),
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    };

    montarBuscaGlobal();
    assert.ok(barraEl.buscaMontada.innerHTML.includes('Search city, place, route or reference'), 'Placeholder EN ausente');
    assert.ok(barraEl.buscaMontada.innerHTML.includes('role="combobox"'), 'role="combobox" ausente no input da busca global');

    // 1. Na capa (#app.hidden=true), lugar visitável usa url editorial e opções têm id para aria-activedescendant
    inputEl.value = 'cataratas';
    inputEl.dispatch('input');
    await new Promise((r) => setTimeout(r, 15));
    assert.ok(painelEl.innerHTML.includes('/te-amo-parana/lugar/foz-cataratas-iguacu/'));
    assert.ok(painelEl.innerHTML.includes('id="busca-global-opt-0"'), 'Opções da busca global devem ter id único');
    assert.ok(!painelEl.innerHTML.includes('?lugar=foz-cataratas-iguacu'));

    // 2. Ao abrir mapa (#app.hidden=false), lugar visitável troca para mapaUrl dinamicamente
    appEl.hidden = false;
    inputEl.dispatch('input');
    await new Promise((r) => setTimeout(r, 15));
    assert.ok(painelEl.innerHTML.includes('/te-amo-parana/?lugar=foz-cataratas-iguacu'));

    // 3. Lugar modoLeitura (sem mapaUrl) continua usando url editorial mesmo no mapa
    inputEl.value = 'apucaraninha';
    inputEl.dispatch('input');
    await new Promise((r) => setTimeout(r, 15));
    assert.ok(painelEl.innerHTML.includes('/te-amo-parana/lugar/lnd-salto-apucaraninha/'));

    // 4. Particionado: busca-trabalhos.json chega depois e re-renderiza resultado
    inputEl.value = 'araucarias';
    inputEl.dispatch('input');
    await new Promise((r) => setTimeout(r, 15));
    assert.ok(painelEl.innerHTML.includes('No results for'));
    resolveExtra();
    await new Promise((r) => setTimeout(r, 25));
    assert.ok(painelEl.innerHTML.includes('Estudo sobre Araucárias'), 'Trabalhos em segundo plano devem atualizar resultados');

    // 5. Corrida assíncrona: resposta lenta descartada quando consulta mais recente já ganhou
    resetarCacheBusca();
    barraEl.buscaMontada = null;
    let resolverLento;
    globalThis.fetch = () =>
      new Promise((r) => {
        resolverLento = () =>
          r({
            ok: true,
            status: 200,
            json: async () => ({
              versao: 1,
              particionado: false,
              municipios: [],
              itens: [
                {
                  tipo: 'cidade',
                  titulo: 'Curitiba',
                  cidade: 'Curitiba',
                  url: '/te-amo-parana/cidade/curitiba/',
                  termos: 'curitiba',
                },
              ],
            }),
          });
      });
    docEl.lang = 'es';
    montarBuscaGlobal();
    assert.ok(barraEl.buscaMontada.innerHTML.includes('Buscar ciudad, lugar, ruta o referencia'), 'Placeholder ES ausente');
    inputEl.value = 'curitiba';
    inputEl.dispatch('input');
    // Usuário limpa consulta (Escape / apagar) antes do fetch responder
    inputEl.value = '';
    inputEl.dispatch('input');
    resolverLento();
    await new Promise((r) => setTimeout(r, 15));
    assert.equal(painelEl.hidden, true, 'Resposta atrasada não deve reabrir painel após consulta limpa');
  } finally {
    restore();
  }
});
