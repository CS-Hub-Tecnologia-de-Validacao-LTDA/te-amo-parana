import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  centroidesMesorregioes,
  criarMascaraEstadual,
  distanciaKm,
  estaNoParana,
  formatarCoordsDms,
  formatarDistancia,
  suavizarRota,
} from '../src/lib/geo.ts';
import { escapeHtml, safeHttpsUrl, safeStorageGet, safeStorageSet } from '../src/lib/html.ts';
import { vinhetaCartograficaSvg } from '../src/lib/icones.ts';
import { ehModoLeitura } from '../src/lib/modoLeitura.ts';
import { alternarCarimbo, carregarPassaporte, nivelViajante } from '../src/lib/passaporte.ts';
import {
  angularDistanceDeg,
  calcularUvCover,
  deviceOrientationToYawPitch,
  mat4Multiply,
  mat4Perspective,
  mat4ViewFromYawPitch,
  projectToViewport,
  rayHitsSphere,
  rotuloCardeal,
  sphericalToCartesian,
} from '../src/xr/math3d.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function criarMockWindow() {
  const store = new Map();
  const makeStorage = () => ({
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => {
      store.set(k, String(v));
    },
  });
  return { localStorage: makeStorage(), sessionStorage: makeStorage() };
}

test('segurança XSS e URLs: escapeHtml neutraliza tags/aspas e safeHttpsUrl bloqueia esquemas perigosos', () => {
  assert.equal(
    escapeHtml(`<img src=x onerror="alert('xss')">&`),
    '&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt;&amp;',
  );
  assert.equal(safeHttpsUrl('https://ncs.org.br/te-amo-parana/?lugar=cwb-jardim-botanico'), 'https://ncs.org.br/te-amo-parana/?lugar=cwb-jardim-botanico');
  assert.equal(safeHttpsUrl('javascript:alert(1)'), null);
  assert.equal(safeHttpsUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(safeHttpsUrl('http://insecure.example.com/'), null);
  assert.equal(safeHttpsUrl(''), null);
  assert.equal(safeHttpsUrl(undefined), null);
});

test('Web Storage defensivo: safeStorageGet/Set não lançam exceções sem window ou em modo privado', () => {
  const prev = globalThis.window;
  try {
    globalThis.window = undefined;
    assert.equal(safeStorageGet('local', 'x'), null);
    assert.doesNotThrow(() => safeStorageSet('local', 'x', '1'));
  } finally {
    if (prev === undefined) delete globalThis.window;
    else globalThis.window = prev;
  }
});

test('Passaporte Paraná: filtra IDs inválidos, datas malformadas e calcula progressão corretamente', () => {
  const prev = globalThis.window;
  try {
    globalThis.window = criarMockWindow();

    // Injeta carga corrompida com ID inexistente e data XSS
    safeStorageSet(
      'local',
      'te-amo-parana-passaporte-v1',
      JSON.stringify({
        visitados: {
          'cwb-jardim-botanico': '2026-12-10',
          'id-falso-injetado': '2026-12-10',
          'foz-cataratas-iguacu': '<script>alert(1)</script>',
        },
      }),
    );

    const validos = new Set(['cwb-jardim-botanico', 'foz-cataratas-iguacu', 'lnd-museu-historico']);
    const carregado = carregarPassaporte(validos);
    assert.deepEqual(carregado.visitados, { 'cwb-jardim-botanico': '2026-12-10' });

    // Alterna carimbo (adiciona e depois remove)
    const r1 = alternarCarimbo(carregado, 'foz-cataratas-iguacu', '2026-12-11');
    assert.equal(r1.carimbado, true);
    assert.equal(Object.keys(r1.estado.visitados).length, 2);

    const r2 = alternarCarimbo(r1.estado, 'foz-cataratas-iguacu', '2026-12-11');
    assert.equal(r2.carimbado, false);
    assert.equal(Object.keys(r2.estado.visitados).length, 1);

    // Níveis do viajante (totalAtrativos=322)
    assert.equal(nivelViajante(0, 322).titulo, 'Recém-Chegado ao Planalto');
    assert.equal(nivelViajante(0, 322).proximaMeta, 4);
    assert.equal(nivelViajante(4, 322).titulo, 'Explorador das Araucárias');
    assert.equal(nivelViajante(4, 322).proximaMeta, 12);
    assert.equal(nivelViajante(12, 322).titulo, 'Viajante dos Três Planaltos');
    assert.equal(nivelViajante(12, 322).proximaMeta, 24);
    assert.equal(nivelViajante(24, 322).titulo, 'Embaixador do Paraná');
    assert.equal(nivelViajante(24, 322).proximaMeta, 322);
  } finally {
    if (prev === undefined) delete globalThis.window;
    else globalThis.window = prev;
  }
});

test('Regra 7: vinhetaCartograficaSvg nunca exibe coordenadas DMS em registros modoLeitura', () => {
  const ficticioLeitura = {
    id: 'teste-leitura',
    nome: 'Território Tradicional Exemplo',
    nomeCurto: 'Território Exemplo',
    cidade: 'Guaraqueçaba',
    regiao: 'eixo-1-porto-serra',
    categoria: 'patrimonio',
    coords: [-48.32, -25.3],
    endereco: 'Endereço sensível',
    anoMarco: '1985',
    modoLeitura: true,
    resumo: 'Registro educativo',
    horarios: 'Somente leitura',
    tempoVisita: 'Leitura',
    acesso: 'Gratuito',
    momentos: [],
    ods: ['ODS11'],
  };
  assert.equal(ehModoLeitura(ficticioLeitura), true);
  const svg = vinhetaCartograficaSvg(ficticioLeitura, '#1B5E42', 'Patrimônio');
  assert.ok(svg.includes('MODO LEITURA · SEM COORDENADAS'), 'Vinheta modoLeitura deve exibir aviso neutro');
  assert.ok(!/\d+°\d+'/.test(svg), 'Vinheta modoLeitura não pode conter padrão DMS');
});

test('geometria do Paraná: Haversine, limites estaduais, suavização Catmull-Rom, centróides IBGE e spotlight', () => {
  const curitiba = [-49.2385, -25.4429];
  const foz = [-54.4791, -25.6138];
  const dist = distanciaKm(curitiba, foz);
  assert.ok(dist > 510 && dist < 560, `Distância Curitiba-Foz esperada ~525 km, obtida ${dist.toFixed(1)} km`);

  assert.equal(estaNoParana(curitiba), true);
  assert.equal(estaNoParana(foz), true);
  assert.equal(estaNoParana([-43.1729, -22.9068]), false); // Rio de Janeiro

  assert.equal(formatarDistancia(0.42), '400 m');
  assert.equal(formatarDistancia(5.6), '5,6 km');
  assert.equal(formatarDistancia(128.4), '128 km');
  assert.match(formatarCoordsDms(curitiba), /^25°26'.+S · 49°14'.+W$/);

  const curva = suavizarRota([curitiba, [-50.15, -25.09], foz], 10);
  assert.equal(curva.length, 21);
  assert.deepEqual(curva[0], curitiba);
  assert.deepEqual(curva[curva.length - 1], foz);

  const meso = JSON.parse(fs.readFileSync(path.join(root, 'public/geo/mesorregioes-parana.geojson'), 'utf8'));
  const cent = centroidesMesorregioes(meso);
  assert.equal(cent.features.length, 10);

  const contorno = JSON.parse(fs.readFileSync(path.join(root, 'public/geo/contorno-parana.geojson'), 'utf8'));
  const mascara = criarMascaraEstadual(contorno);
  assert.equal(mascara.features.length, 1);
  assert.ok(mascara.features[0].geometry.coordinates.length >= 2, 'Máscara estadual deve ter anel externo + furo PR');
});

test('matemática 3D do motor XR: projeção esférica centrada, paralaxe estéreo Cardboard, gaze angular e giroscópio', () => {
  const proj = mat4Perspective(74, 16 / 9, 0.1, 60);

  // Qualquer direção (yaw, pitch) olhada pela câmera deve projetar o ponto correspondente exatamente no centro da viewport
  for (const [yaw, pitch] of [
    [0, 0],
    [90, 0],
    [-132, 4],
    [45, 22],
    [-60, -18],
  ]) {
    const view = mat4ViewFromYawPitch(yaw, pitch, 0);
    const vp = mat4Multiply(proj, view);
    const p3d = sphericalToCartesian(yaw, pitch, 3.0);
    const tela = projectToViewport(p3d, vp, 0, 0, 1280, 720);
    assert.equal(tela.visivel, true, `Ponto (${yaw}, ${pitch}) deve estar visível`);
    assert.ok(Math.abs(tela.x - 640) < 0.5, `X esperado 640 em (${yaw},${pitch}), obtido ${tela.x}`);
    assert.ok(Math.abs(tela.y - 360) < 0.5, `Y esperado 360 em (${yaw},${pitch}), obtido ${tela.y}`);
  }

  // Paralaxe estéreo IPD no Modo Cardboard desloca olho esquerdo e olho direito em sentidos opostos
  const pFrente = sphericalToCartesian(0, 0, 3.0);
  const vpEsq = mat4Multiply(proj, mat4ViewFromYawPitch(0, 0, -0.032));
  const vpDir = mat4Multiply(proj, mat4ViewFromYawPitch(0, 0, 0.032));
  const tEsq = projectToViewport(pFrente, vpEsq, 0, 0, 640, 720);
  const tDir = projectToViewport(pFrente, vpDir, 0, 0, 640, 720);
  assert.ok(tEsq.x > 320 && tDir.x < 320, 'Paralaxe estéreo IPD deve convergir corretamente entre os olhos');

  // Distância angular (gaze dwell) e bússola cardeal
  assert.ok(angularDistanceDeg(0, 0, 0, 0) < 0.001);
  assert.ok(Math.abs(angularDistanceDeg(0, 0, 90, 0) - 90) < 0.01);
  assert.equal(rotuloCardeal(0), 'N');
  assert.equal(rotuloCardeal(90), 'L');
  assert.equal(rotuloCardeal(180), 'S');
  assert.equal(rotuloCardeal(270), 'O');

  // Conversão de orientação do giroscópio em retrato (0°) e paisagem (90°/270° + gamma ±90°)
  for (const [a, b, gm, ang] of [
    [45, 90, 0, 0],
    [120, 15, -88, 90],
    [210, 10, 88, 270],
    [0, 90, 90, 90],
  ]) {
    const g = deviceOrientationToYawPitch(a, b, gm, ang);
    assert.ok(Number.isFinite(g.yaw) && Number.isFinite(g.pitch) && Number.isFinite(g.roll));
    assert.ok(g.yaw >= -180 && g.yaw <= 180 && g.pitch >= -82 && g.pitch <= 82 && g.roll >= -35 && g.roll <= 35);
  }

  // Interseção raio-esfera para controles WebXR 6DoF
  assert.ok(rayHitsSphere([0, 0, 0], [0, 0, -1], [0, 0, -3], 0.24) > 2.5);
  assert.equal(rayHitsSphere([0, 0, 0], [1, 0, 0], [0, 0, -3], 0.24), -1);

  // Enquadramento UV cover (sem esticar fotos verticais na Câmara 3D)
  const uvVert = calcularUvCover(430, 640, 1.0, 'center 20%');
  assert.equal(uvVert.scale[0], 1);
  assert.ok(uvVert.scale[1] > 0.65 && uvVert.scale[1] < 0.7);
  assert.ok(uvVert.offset[1] >= 0 && uvVert.offset[1] < 0.1);
});

test('segurança de borda, CSP, privacidade e VLibras (H2): sem origem jsDelivr aberta, sem Google Fonts e telemetria sem cookies', () => {
  const headers = fs.readFileSync(path.join(root, 'public/_headers'), 'utf8');
  const cspMatch = headers.match(/Content-Security-Policy:\s*(.+)/);
  assert.ok(cspMatch, 'CSP deve estar presente em public/_headers');
  const csp = cspMatch[1];

  // Nenhuma diretiva pode liberar a origem genérica cdn.jsdelivr.net sem prefixo exato do VLibras
  assert.doesNotMatch(csp, /https:\/\/cdn\.jsdelivr\.net(?=[\s;]|$)/, 'CSP não pode liberar origem genérica https://cdn.jsdelivr.net');
  assert.ok(csp.includes('https://cdn.jsdelivr.net/gh/spbgovbr-vlibras/'), 'CSP deve restringir jsDelivr ao prefixo oficial do VLibras');
  assert.ok(csp.includes("frame-src 'self' https://vlibras.gov.br"), 'CSP deve declarar frame-src explícito para VLibras');
  assert.ok(!csp.includes('fonts.googleapis.com') && !csp.includes('fonts.gstatic.com'), 'CSP não deve conceder permissão a Google Fonts');
  assert.ok(!csp.includes('cloudflareinsights.com'), 'CSP não deve incluir Cloudflare Insights (Decisão D8)');
  assert.ok(headers.includes('Cross-Origin-Opener-Policy: same-origin'), 'COOP same-origin ausente');
  assert.ok(headers.includes('/fontes/*') && headers.includes('/busca.json') && headers.includes('/cidade/*'), 'Cache-Control explícito para fontes, busca e rotas SSG ausente');

  const middleware = fs.readFileSync(path.join(root, 'functions/_middleware.js'), 'utf8');
  assert.ok(middleware.includes('Strict-Transport-Security'), 'Redirect 301 em _middleware.js deve enviar HSTS');

  const mainTs = fs.readFileSync(path.join(root, 'src/main.ts'), 'utf8');
  assert.ok(!mainTs.includes('fonts.googleapis.com'), 'src/main.ts não deve requisitar Google Fonts');

  const usoNcs = fs.readFileSync(path.join(root, 'src/lib/usoNcs.ts'), 'utf8');
  assert.ok(usoNcs.includes("credentials: 'omit'") && usoNcs.includes("referrerPolicy: 'no-referrer'"), 'usoNcs.ts deve enviar fetch sem cookies e sem Referer');
  assert.ok(usoNcs.includes('fetch(ENDPOINT') && usoNcs.includes('keepalive: true') && !usoNcs.includes('sendBeacon'), 'usoNcs.ts deve usar apenas fetch keepalive sem cookies (sem fallback sendBeacon)');

  const a11yBarra = fs.readFileSync(path.join(root, 'src/lib/a11yBarra.ts'), 'utf8');
  assert.ok(a11yBarra.includes("script.referrerPolicy = 'no-referrer'"), 'VLibras deve usar referrerPolicy no-referrer');
  assert.ok(a11yBarra.includes('a11yLigada') && a11yBarra.includes('VLIBRAS_TIMEOUT_MS'), 'a11yBarra.ts deve ter guarda de idempotência e timeout de carga do VLibras');
});
