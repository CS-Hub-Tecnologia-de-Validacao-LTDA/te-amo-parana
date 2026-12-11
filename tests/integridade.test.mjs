import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function lerJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
}

function lerTexto(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

function listarArquivosTexto(dirRel, exts) {
  const base = path.join(root, dirRel);
  const out = [];
  const walk = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (exts.some((e) => entry.name.endsWith(e))) out.push(full);
    }
  };
  walk(base);
  return out;
}

function luminanciaRelativa(hex) {
  const limpo = hex.replace('#', '');
  const canais = [0, 2, 4].map((i) => {
    const c = parseInt(limpo.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * canais[0] + 0.7152 * canais[1] + 0.0722 * canais[2];
}

function contrasteWcag(hexA, hexB) {
  const l1 = luminanciaRelativa(hexA);
  const l2 = luminanciaRelativa(hexB);
  const maior = Math.max(l1, l2);
  const menor = Math.min(l1, l2);
  return (maior + 0.05) / (menor + 0.05);
}

const atrativos = lerJson('src/data/atrativos.json');
const categorias = lerJson('src/data/categorias.json');
const regioes = lerJson('src/data/regioes.json');
const roteiros = lerJson('src/data/roteiros.json');
const ods = lerJson('src/data/ods.json');
const fotosPayload = lerJson('src/data/fotos.json');
const fontes = lerJson('src/data/fontes.json');
const acervoAcademico = lerJson('src/data/acervo-academico.json');

const LICENCAS_PERMITIDAS = new Set([
  'Domínio público',
  'CC0 1.0',
  'CC BY 2.0',
  'CC BY 3.0',
  'CC BY 4.0',
  'CC BY-SA 2.0',
  'CC BY-SA 2.5',
  'CC BY-SA 3.0',
  'CC BY-SA 4.0',
]);

test('catálogo do Paraná possui 108 atrativos nas 6 regiões (cores distintas), 7 categorias e 14 cidades sem duplicatas', () => {
  assert.equal(atrativos.length, 108);
  assert.equal(regioes.length, 6);
  assert.equal(categorias.length, 7);

  const coresRegioes = new Set(regioes.map((r) => r.cor.toUpperCase()));
  assert.equal(coresRegioes.size, 6, 'As 6 regiões devem possuir cores próprias distintas');

  const ids = new Set();
  const coordsSeen = new Set();
  const cidades = new Set();
  const catIds = new Set(categorias.map((c) => c.id));
  const regIds = new Set(regioes.map((r) => r.id));
  const odsIds = new Set(ods.map((o) => o.codigo));

  for (const a of atrativos) {
    assert.ok(!ids.has(a.id), `ID duplicado: ${a.id}`);
    ids.add(a.id);

    assert.ok(a.cidade && a.cidade.trim().length >= 3, `Cidade ausente em ${a.id}`);
    cidades.add(a.cidade);

    assert.ok(catIds.has(a.categoria), `Categoria inválida em ${a.id}: ${a.categoria}`);
    assert.ok(regIds.has(a.regiao), `Região inválida em ${a.id}: ${a.regiao}`);

    assert.ok(Array.isArray(a.coords) && a.coords.length === 2, `Coords inválidas em ${a.id}`);
    const [lng, lat] = a.coords;
    assert.ok(lng >= -55.6 && lng <= -47.3, `Longitude fora do Paraná em ${a.id}: ${lng}`);
    assert.ok(lat >= -27.4 && lat <= -21.8, `Latitude fora do Paraná em ${a.id}: ${lat}`);

    const ck = `${lng.toFixed(4)},${lat.toFixed(4)}`;
    assert.ok(!coordsSeen.has(ck), `Coordenada duplicada em ${a.id}: ${ck}`);
    coordsSeen.add(ck);

    assert.ok(a.resumo.length >= 40, `Resumo curto demais em ${a.id}`);
    assert.ok(a.horarios.length >= 6, `Horário ausente em ${a.id}`);
    assert.ok(Array.isArray(a.ods) && a.ods.length > 0, `ODS ausente em ${a.id}`);
    for (const c of a.ods) assert.ok(odsIds.has(c), `ODS inválido em ${a.id}: ${c}`);
  }

  assert.equal(cidades.size, 14, `Esperadas 14 cidades (10 polos + 4 pontes), encontradas ${cidades.size}`);
  for (const polo of [
    'Curitiba',
    'Londrina',
    'Maringá',
    'Ponta Grossa',
    'Cascavel',
    'São José dos Pinhais',
    'Foz do Iguaçu',
    'Colombo',
    'Guarapuava',
    'Fazenda Rio Grande',
  ]) {
    assert.ok(cidades.has(polo), `Cidade-polo ausente: ${polo}`);
  }
});

test('16 roteiros (9 estaduais + 7 regionais) referenciam apenas atrativos válidos e preservam coerência geográfica e ética', () => {
  assert.equal(roteiros.length, 16);
  const estaduais = roteiros.filter((r) => r.escala === 'estadual');
  const regionais = roteiros.filter((r) => r.escala === 'regional');
  assert.equal(estaduais.length, 9);
  assert.equal(regionais.length, 7);

  const idsAtr = new Set(atrativos.map((a) => a.id));
  const idsRot = new Set();
  for (const r of roteiros) {
    assert.ok(!idsRot.has(r.id), `Roteiro duplicado: ${r.id}`);
    idsRot.add(r.id);
    assert.ok(r.paradas.length >= 5, `Roteiro ${r.id} com menos de 5 paradas`);
    for (const pid of r.paradas) {
      assert.ok(idsAtr.has(pid), `Parada inexistente ${pid} no roteiro ${r.id}`);
    }
    if (r.escala === 'estadual') {
      assert.ok(r.cidades.length >= 2, `Rota estadual ${r.id} deve conectar ao menos 2 cidades`);
    }
  }

  const indigenas = roteiros.find((r) => r.id === 'povos-indigenas-acervos');
  assert.ok(indigenas, 'Rota povos-indigenas-acervos ausente');
  assert.ok(
    !indigenas.paradas.includes('lnd-salto-apucaraninha'),
    'Rota indígena não deve incluir Salto do Apucaraninha (TI demarcada de acesso restrito)',
  );
  assert.ok(
    indigenas.paradas.includes('lnd-museu-historico'),
    'Rota indígena deve incluir o Museu Histórico de Londrina (acervo etnográfico UEL)',
  );
});

test('100% das 104 fotos e 104 miniaturas existem em disco, possuem TASL limpo, datas pt-BR íntegras e zero órfãos', () => {
  const fotos = fotosPayload.fotos;
  assert.equal(fotos.length, 104, `Esperadas 104 fotos conferidas, encontradas ${fotos.length}`);

  const idsAtr = new Set(atrativos.map((a) => a.id));
  const idsFoto = new Set();
  const arquivosReferenciados = new Set();
  const thumbsReferenciados = new Set();
  const reDataValida = /^(\d{2}\/\d{2}\/\d{4}|\d{2}\/\d{4}|\d{4}|s\.d\.)$/;

  for (const f of fotos) {
    assert.ok(!idsFoto.has(f.id), `Foto duplicada: ${f.id}`);
    idsFoto.add(f.id);
    assert.ok(idsAtr.has(f.espaco), `Foto ${f.id} aponta para espaço inexistente: ${f.espaco}`);
    assert.ok(f.epoca === 'atual' || f.epoca === 'historica', `Foto ${f.id} com época inválida: ${f.epoca}`);
    assert.ok(f.autor && f.autor.trim().length >= 2, `Autor ausente em ${f.id}`);
    assert.ok(
      reDataValida.test(f.dataTexto),
      `dataTexto truncada ou fora do padrão pt-BR em ${f.id}: "${f.dataTexto}"`,
    );
    assert.ok(LICENCAS_PERMITIDAS.has(f.licenca), `Licença não permitida em ${f.id}: ${f.licenca}`);
    assert.ok(/^https:\/\//.test(f.licencaUrl), `licencaUrl inválida em ${f.id}`);
    assert.ok(/^https:\/\//.test(f.origem), `origem inválida em ${f.id}`);
    assert.ok(f.largura >= 400 && f.altura >= 280, `Dimensões suspeitas em ${f.id}`);

    const abs = path.join(root, 'public', f.arquivo);
    assert.ok(fs.existsSync(abs), `Arquivo de foto ausente no disco: ${f.arquivo}`);
    arquivosReferenciados.add(path.basename(abs));

    assert.ok(f.arquivoThumb, `arquivoThumb ausente em ${f.id}`);
    const absThumb = path.join(root, 'public', f.arquivoThumb);
    assert.ok(fs.existsSync(absThumb), `Miniatura ausente no disco: ${f.arquivoThumb}`);
    thumbsReferenciados.add(path.basename(absThumb));
  }

  const debret = fotos.find((f) => f.id === 'pg-debret-1827');
  assert.ok(debret && debret.epoca === 'historica' && debret.dataTexto === '1827', 'Debret 1827 deve ser histórica (1827)');

  for (const a of atrativos) {
    if (a.fotoPrincipal) assert.ok(idsFoto.has(a.fotoPrincipal), `fotoPrincipal inexistente em ${a.id}`);
    for (const extra of a.fotosExtras || []) {
      assert.ok(idsFoto.has(extra), `fotoExtra inexistente em ${a.id}: ${extra}`);
    }
  }

  for (const entry of fs.readdirSync(path.join(root, 'public/fotos'), { withFileTypes: true })) {
    if (entry.isDirectory()) continue;
    assert.ok(arquivosReferenciados.has(entry.name), `Arquivo órfão em public/fotos/: ${entry.name}`);
  }
  for (const entry of fs.readdirSync(path.join(root, 'public/fotos/thumbs'), { withFileTypes: true })) {
    if (entry.isDirectory()) continue;
    assert.ok(thumbsReferenciados.has(entry.name), `Thumb órfão em public/fotos/thumbs/: ${entry.name}`);
  }
});

test('3 camadas GeoJSON oficiais do Paraná existem (< 30 KB cada) e Rio Iguaçu cobre o curso estadual inteiro (Curitiba -> Foz)', () => {
  const arquivos = [
    ['public/geo/contorno-parana.geojson', 1],
    ['public/geo/mesorregioes-parana.geojson', 10],
    ['public/geo/rios-parana.geojson', 6],
  ];
  for (const [rel, esperado] of arquivos) {
    const abs = path.join(root, rel);
    assert.ok(fs.existsSync(abs), `GeoJSON ausente: ${rel}`);
    const stat = fs.statSync(abs);
    assert.ok(stat.size < 30 * 1024, `GeoJSON pesado demais (${stat.size} bytes): ${rel}`);
    const fc = JSON.parse(fs.readFileSync(abs, 'utf8'));
    assert.equal(fc.type, 'FeatureCollection');
    assert.equal(fc.features.length, esperado, `Feature count divergente em ${rel}`);
  }

  const rios = lerJson('public/geo/rios-parana.geojson');
  const iguacu = rios.features.find((f) => /Igua[çc]u/i.test(String(f.properties?.nome || '')));
  assert.ok(iguacu, 'Rio Iguaçu ausente em rios-parana.geojson');
  const coords =
    iguacu.geometry.type === 'LineString'
      ? iguacu.geometry.coordinates
      : iguacu.geometry.coordinates.flat();
  const lons = coords.map((c) => c[0]);
  assert.ok(Math.min(...lons) < -54.2, `Rio Iguaçu não chega à foz em Foz do Iguaçu (minLon=${Math.min(...lons)})`);
  assert.ok(Math.max(...lons) > -49.5, `Rio Iguaçu não chega às nascentes na RMC (maxLon=${Math.max(...lons)})`);
});

test('acessibilidade WCAG AA (>= 4.5:1) em todos os selos ODS, 6 regiões e ausência de vazamento de Londrina', () => {
  for (const item of ods) {
    const cBadge = contrasteWcag(item.cor, '#FFFFFF');
    assert.ok(cBadge >= 4.5, `ODS ${item.codigo} (${item.cor}) com contraste insuficiente no badge: ${cBadge.toFixed(2)}:1`);
    const cPill = contrasteWcag(item.corTextoClaro, item.corFundoSuave);
    assert.ok(
      cPill >= 4.5,
      `ODS ${item.codigo} (${item.corTextoClaro} sobre ${item.corFundoSuave}) com contraste insuficiente na pílula: ${cPill.toFixed(2)}:1`,
    );
  }

  for (const reg of regioes) {
    const cReg = contrasteWcag(reg.cor, '#FFFDF8');
    assert.ok(cReg >= 4.5, `Região ${reg.id} (${reg.cor}) com contraste insuficiente em #FFFDF8: ${cReg.toFixed(2)}:1`);
  }

  const vazamentos = [
    /#983622/i,
    /rgba\(\s*152\s*,\s*54\s*,\s*34/i,
    /blog-londrina/i,
    /filete-calcadao/i,
    /\bIPPUL\b/,
    /121\s+pinos/i,
  ];
  const arquivosSrc = listarArquivosTexto('src', ['.ts', '.css']);
  for (const arq of arquivosSrc) {
    const txt = fs.readFileSync(arq, 'utf8');
    for (const re of vazamentos) {
      assert.ok(!re.test(txt), `Vazamento de Londrina (${re}) encontrado em ${path.relative(root, arq)}`);
    }
  }
});

test('governança, ética e anti-clichê: ZERO termos proibidos e ZERO clichês de IA em todo o código e catálogo', () => {
  const proibidos = [
    /\bauditori[ao]s?\b/i,
    /\bauditad[ao]s?\b/i,
    /certifica[çc][ãa]o\s+de\s+conformidade/i,
    /assegura[çc][ãa]o\s+independente/i,
    /cidade-dormit[óo]rio/i,
  ];
  const alvos = [
    path.join(root, 'index.html'),
    path.join(root, 'README.md'),
    path.join(root, 'LICENSE.md'),
    ...listarArquivosTexto('src', ['.ts', '.json', '.css']),
  ];
  for (const arq of alvos) {
    const txt = fs.readFileSync(arq, 'utf8');
    for (const re of proibidos) {
      assert.ok(!re.test(txt), `Termo proibido (${re}) encontrado em ${path.relative(root, arq)}`);
    }
  }

  const cliches = [
    /combina[çc][ãa]o\s+perfeita/i,
    /\bmergulhe\s+n[ao]\b/i,
    /\bencante-se\b/i,
    /experi[êe]ncia\s+inesquec[íi]vel/i,
    /para\s+todos\s+os\s+gostos/i,
    /rico\s+patrim[ôo]nio/i,
    /n[ãa]o\s+deixe\s+de\s+conferir/i,
  ];
  for (const rel of ['src/data/atrativos.json', 'src/data/roteiros.json']) {
    const txt = lerTexto(rel);
    for (const re of cliches) {
      assert.ok(!re.test(txt), `Clichê editorial (${re}) encontrado em ${rel}`);
    }
  }
});

test('rigor factual e geográfico 2026–2027: GPS corrigidos, obras, ética e base acadêmica v4', () => {
  const porId = new Map(atrativos.map((a) => [a.id, a]));
  assert.ok(!porId.has('cwb-solar-do-barao'), 'Solar do Barão está fechado 2026-2028 e não deve constar');

  const caravaggio = porId.get('clb-igreja-caravaggio');
  assert.ok(caravaggio && caravaggio.coords[0] > -49.26 && caravaggio.coords[1] > -25.30, 'Igreja Caravaggio deve estar no Capivari');

  const migrante = porId.get('cac-praca-do-migrante');
  assert.ok(migrante && migrante.coords[0] < -53.465, 'Praça do Migrante deve estar na Av. Brasil Oeste');

  const cataratas = porId.get('foz-cataratas-iguacu');
  assert.ok(cataratas && cataratas.coords[0] < -54.47, 'Cataratas deve apontar ao Centro de Visitantes PNI');

  const miro = porId.get('frg-parque-miro-siqueirense');
  assert.ok(miro && /Preservação Ambiental Miro Siqueirense/i.test(miro.nome), 'Nome oficial do Parque Miro Siqueirense');

  const inga = porId.get('mga-parque-do-inga');
  assert.ok(inga && /13\/12\/2026|fins de semana/i.test(inga.voceSabia + inga.horarios), 'Parque do Ingá deve registrar reabertura gradual');

  const uva = porId.get('clb-parque-da-uva');
  assert.ok(uva && /cancelada/i.test(uva.voceSabia), 'Parque da Uva deve registrar cancelamento oficial da 60ª Festa da Uva 2027');

  const gruta = porId.get('clb-gruta-bacaetava');
  assert.ok(gruta && /acessibilidade/i.test(gruta.voceSabia), 'Gruta do Bacaetava deve registrar obras de acessibilidade');

  const frgTodos = atrativos.filter((a) => a.cidade === 'Fazenda Rio Grande');
  assert.ok(frgTodos.length >= 5);
  for (const a of frgTodos) {
    assert.ok(!/caminho tropeiro/i.test(a.resumo + a.voceSabia), 'Não atribuir caminho tropeiro a Fazenda Rio Grande');
  }

  const lndTodos = atrativos.filter((a) => a.cidade === 'Londrina');
  assert.equal(lndTodos.length, 12);
  for (const a of lndTodos) {
    assert.equal(a.linkTeAmoLondrina, 'https://teamolondrina.com.br/');
  }

  assert.ok(fontes.length >= 10);
  for (const f of fontes) {
    if (f.url) assert.ok(/^https:\/\//.test(f.url), `URL inválida em fontes.json: ${f.url}`);
  }

  const sesc = porId.get('lnd-sesc-cadeiao');
  assert.ok(sesc && !/300 metros/i.test(sesc.dicaPratica), 'Sesc Cadeião não deve herdar dica de 300m da Praça Tomi Nakagawa');

  const rotaVinho = porId.get('clb-rota-do-vinho');
  assert.ok(rotaVinho && !rotaVinho.momentos.includes('criancas'), 'Rota do Vinho (+18 boemia) não deve ter tag criancas');

  const capelaMga = porId.get('mga-capela-santa-cruz');
  assert.ok(capelaMga && capelaMga.anoMarco === '1947' && !/anos 1950/i.test(capelaMga.voceSabia), 'Capela Santa Cruz coerente em 1947');

  assert.equal(acervoAcademico.totalCatalogado, 570);
  assert.equal(acervoAcademico.totalPrioridadeA, 226);
  assert.equal(acervoAcademico.cidadesCatalogadas, 32);
  assert.ok(acervoAcademico.destaques.length >= 40);
  for (const t of acervoAcademico.destaques) {
    assert.ok(t.licenca && t.licenca.endsWith('.'), `Licença acadêmica deve terminar de forma íntegra (sem corte): "${t.licenca}"`);
    assert.ok(/^https:\/\//.test(t.url), `URL acadêmica inválida: ${t.url}`);
  }

  const licMd = lerTexto('LICENSE.md');
  assert.ok(licMd.includes('104 fotografias'), 'LICENSE.md deve refletir 104 fotografias');
  assert.ok(licMd.includes('OpenStreetMap Contributors (ODbL)'), 'LICENSE.md deve atribuir OSM ODbL');
});

test('saúde técnica, segurança CSP, SEO e performance 60fps', () => {
  for (const cssRel of ['src/style.css', 'src/styles/modais.css', 'src/styles/mapa2d.css']) {
    const css = lerTexto(cssRel);
    assert.ok(!/backdrop-filter\s*:/i.test(css), `${cssRel} não deve usar backdrop-filter`);
  }

  const mainTs = lerTexto('src/main.ts');
  assert.ok(mainTs.includes("import './maplibre-minimal.css'"), 'main.ts deve importar maplibre-minimal.css');

  const mapaTs = lerTexto('src/components/MapaInterativo.ts');
  assert.ok(mapaTs.includes("import('maplibre-gl')"), 'MapaInterativo deve carregar maplibre-gl dinamicamente');
  assert.ok(mapaTs.includes("raw.type === 'fill-extrusion'"), 'MapaInterativo deve descartar fill-extrusion');
  assert.ok(mapaTs.includes('WEBGL_lose_context'), 'Teste WebGL deve liberar contexto');

  const html = lerTexto('index.html');
  assert.ok(html.includes('https://teamoparana.com.br/'), 'Canonical teamoparana.com.br presente');
  assert.ok(html.includes('og-te-amo-parana.png'), 'og:image do Te Amo Paraná presente');
  assert.ok(!/onload\s*=/i.test(html), 'index.html não deve ter inline onload (CSP estrita)');
  assert.ok(!/teamolondrina\.com\.br/i.test(html), 'index.html não deve carregar canonical de Londrina');

  const headers = lerTexto('public/_headers');
  assert.ok(headers.includes('Content-Security-Policy:'), 'CSP ausente em public/_headers');
  assert.ok(headers.includes("form-action 'self'"), 'CSP deve conter form-action self');
  assert.ok(headers.includes('tiles.openfreemap.org'), 'CSP deve permitir OpenFreeMap');
  assert.ok(headers.includes('server.arcgisonline.com'), 'CSP deve permitir Esri Satélite');

  assert.ok(fs.existsSync(path.join(root, 'public/og-te-amo-parana.png')), 'og-te-amo-parana.png ausente');
  assert.ok(fs.existsSync(path.join(root, 'public/favicon.svg')), 'favicon.svg ausente');
  assert.ok(fs.existsSync(path.join(root, 'public/robots.txt')), 'robots.txt ausente');
  assert.ok(fs.existsSync(path.join(root, 'public/sitemap.xml')), 'sitemap.xml ausente');
});
