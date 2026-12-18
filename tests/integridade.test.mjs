import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { descricaoCapaCurta } from '../scripts/seo-jsonld.mjs';
import { reavaliarNiveisD12 } from '../scripts/onda/integrar.mjs';
import { LINHAS_TEMATICAS_IDS } from '../src/lib/linhasTematicas.ts';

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
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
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
const atrativosDetalhes = lerJson('src/data/atrativos-detalhes.json');
const fichaEstudos = lerJson('src/data/ficha-estudos.json');
const categorias = lerJson('src/data/categorias.json');
const regioes = lerJson('src/data/regioes.json');
const roteiros = lerJson('src/data/roteiros.json');
const ods = lerJson('src/data/ods.json');
const fotosPayload = lerJson('src/data/fotos.json');
const acervoAcademico = lerJson('src/data/acervo-academico.json');
const eixosEscola = lerJson('src/data/eixos-escola.json');
const redeParana = lerJson('src/data/rede-parana.json');

// Fotos cedidas por escrito (fora do Commons) usam um rótulo próprio e não entram na lista de licenças abertas.
const LICENCA_CEDIDA = 'Cedida ao Te Amo Paraná';
const URL_FOTOS_CEDIDAS = 'https://ncs.org.br/te-amo-parana/sobre/#fotos-cedidas';

const LICENCAS_PERMITIDAS = new Set([
  'Domínio público',
  'CC0 1.0',
  'CC BY 2.0',
  'CC BY 3.0',
  'CC BY 4.0',
  'CC BY-SA 2.0',
  'CC BY-SA 2.5',
  'CC BY-SA 2.5 BR',
  'CC BY-SA 3.0',
  'CC BY-SA 4.0',
]);

test('catálogo do Paraná v2.2 possui 335 atrativos nos 9 eixos territoriais (cores distintas), 7 categorias, 121 cidades e detalhes lazy 1:1', () => {
  assert.equal(atrativos.length, 335);
  assert.equal(Object.keys(atrativosDetalhes).length, 335, 'atrativos-detalhes.json deve ter entrada 1:1 para os 335 lugares');
  assert.equal(regioes.length, 9);
  assert.equal(categorias.length, 7);
  assert.equal(ods.length, 7, 'Devem existir 7 ODS unificados (incluindo ODS 4 e ODS 17)');
  assert.ok(ods.some((o) => o.codigo === 'ODS4'), 'ODS 4 (Educação) é obrigatório');
  assert.ok(ods.some((o) => o.codigo === 'ODS17'), 'ODS 17 (Parcerias) é obrigatório');

  const coresRegioes = new Set(regioes.map((r) => r.cor.toUpperCase()));
  assert.equal(coresRegioes.size, 9, 'Os 9 eixos devem possuir cores próprias distintas');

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
    assert.ok(regIds.has(a.regiao), `Eixo/região inválida em ${a.id}: ${a.regiao}`);
    assert.ok(!a.momentos.includes('acessivel'), `Filtro acessivel proibido sem fonte por lugar: ${a.id}`);

    if (a.acesso === 'Consumo local') {
      assert.equal(a.comercial, true, `Lugar com Consumo local deve ter comercial=true: ${a.id}`);
    }

    if (a.modoLeitura) {
      assert.ok(!('coords' in a), `Regra 7: registro modoLeitura não deve armazenar coords em src/data/atrativos.json (${a.id})`);
    } else {
      assert.ok(Array.isArray(a.coords) && a.coords.length === 2, `Coords inválidas em ${a.id}`);
      const [lng, lat] = a.coords;
      assert.ok(lng >= -55.6 && lng <= -47.3, `Longitude fora do Paraná em ${a.id}: ${lng}`);
      assert.ok(lat >= -27.4 && lat <= -21.8, `Latitude fora do Paraná em ${a.id}: ${lat}`);

      const ck = `${lng.toFixed(4)},${lat.toFixed(4)}`;
      assert.ok(!coordsSeen.has(ck), `Coordenada duplicada em ${a.id}: ${ck}`);
      coordsSeen.add(ck);
    }

    assert.ok(a.resumo.length >= 40, `Resumo curto demais em ${a.id}`);
    assert.ok(a.horarios.length >= 6, `Horário ausente em ${a.id}`);
    assert.ok(Array.isArray(a.ods) && a.ods.length > 0, `ODS ausente em ${a.id}`);
    for (const c of a.ods) assert.ok(odsIds.has(c), `ODS inválido em ${a.id}: ${c}`);

    const det = atrativosDetalhes[a.id];
    assert.ok(det && Array.isArray(det.fontes) && det.fontes.length >= 1, `Fontes ausentes nos detalhes da ficha ${a.id}`);
    assert.ok(det.voceSabia && det.voceSabia.length >= 25, `voceSabia ausente nos detalhes de ${a.id}`);
  }

  assert.equal(cidades.size, 121, `Esperadas 121 cidades, encontradas ${cidades.size}`);
  for (const cid of [
    'Curitiba', 'Londrina', 'Maringá', 'Ponta Grossa', 'Cascavel', 'São José dos Pinhais', 'Foz do Iguaçu', 'Colombo', 'Guarapuava', 'Fazenda Rio Grande',
    'Paranaguá', 'Antonina', 'Morretes', 'Guaraqueçaba', 'Lapa', 'Palmeira', 'Carambeí', 'Castro', 'Tibagi',
    'Peabiru', 'Campo Mourão', 'Prudentópolis', 'São Mateus do Sul', 'União da Vitória', 'Bituruna',
    'Rolândia', 'Mandaguari', 'Jacarezinho', 'Toledo', 'Guaíra', 'Marechal Cândido Rondon', 'Francisco Beltrão',
    'Apucarana', 'Arapongas', 'Cambé', 'Cornélio Procópio', 'Ibaiti', 'Ibiporã', 'Sarandi', 'Campo Largo', 'Telêmaco Borba', 'Palmas',
    'Wenceslau Braz', 'Goioerê', 'Irati', 'Assis Chateaubriand', 'Laranjeiras do Sul', 'Pato Branco', 'Dois Vizinhos', 'Araucária',
    'Cerro Azul', 'Piraquara', 'Adrianópolis', 'Almirante Tamandaré', 'Pinhais', 'Cianorte', 'Loanda', 'Paranavaí', 'Porto Rico',
    'Umuarama', 'Ivaiporã', 'Pitanga',
    'Mandirituba', 'Quatro Barras', 'Porto Amazonas', 'Jaguariaíva', 'Arapoti', 'Clevelândia', 'Fênix', 'Mamborê', 'São Pedro do Paraná',
    'Marilena', 'Nova Londrina', 'Paiçandu', 'Marialva', 'Santa Mariana', 'Tomazina', 'Manoel Ribas', 'São João do Ivaí',
  ]) {
    assert.ok(cidades.has(cid), `Cidade ausente: ${cid}`);
  }
});

test('26 roteiros (14 estaduais + 12 regionais) cobrem os Eixos 1 a 9, têm cidades 100% coerentes com paradas e rigor ético', () => {
  assert.equal(roteiros.length, 26);
  const estaduais = roteiros.filter((r) => r.escala === 'estadual');
  const regionais = roteiros.filter((r) => r.escala === 'regional');
  assert.equal(estaduais.length, 14);
  assert.equal(regionais.length, 12);

  const porId = new Map(atrativos.map((a) => [a.id, a]));
  const idsRot = new Set();
  for (const r of roteiros) {
    assert.ok(!idsRot.has(r.id), `Roteiro duplicado: ${r.id}`);
    idsRot.add(r.id);
    assert.ok(r.paradas.length >= 5, `Roteiro ${r.id} com menos de 5 paradas`);
    const cidadesDasParadas = new Set();
    for (const pid of r.paradas) {
      const atr = porId.get(pid);
      assert.ok(atr, `Parada inexistente ${pid} no roteiro ${r.id}`);
      cidadesDasParadas.add(atr.cidade);
    }
    assert.deepEqual(
      [...new Set(r.cidades)].sort(),
      [...cidadesDasParadas].sort(),
      `Cidades declaradas divergem das paradas reais no roteiro ${r.id}`,
    );
    if (r.escala === 'estadual') {
      assert.ok(r.cidades.length >= 2, `Rota estadual ${r.id} deve conectar ao menos 2 cidades`);
    }
  }

  assert.ok(idsRot.has('porto-serra-do-mar'), 'Rota estadual Eixo 1 ausente');
  assert.ok(idsRot.has('caminhos-do-peabiru-leitura'), 'Rota estadual Eixo 3 (leitura) ausente');

  const indigenas = roteiros.find((r) => r.id === 'povos-indigenas-acervos');
  assert.ok(indigenas && !indigenas.paradas.includes('lnd-salto-apucaraninha'), 'Rota indígena não deve direcionar turista à TI Apucaraninha');
  assert.ok(indigenas.paradas.includes('lnd-museu-historico'), 'Rota indígena deve incluir Museu Histórico (UEL)');

  const memNegra = roteiros.find((r) => r.id === 'memoria-negra-parana');
  assert.ok(memNegra && !memNegra.paradas.includes('cwb-paco-da-liberdade'), 'Paço da Liberdade sem vínculo com memória negra não deve estar na rota');
  assert.ok(!memNegra.paradas.includes('sjp-catedral-sao-jose'), 'Nhô Zaca pertence ao Museu Atílio Rocco, não à Catedral SJP');
  assert.ok(memNegra.paradas.includes('sjp-museu-atilio-rocco'), 'Museu Atílio Rocco deve integrar rota Memória Negra');
  assert.ok(!/Afroturismo/i.test(memNegra.perfil), 'Perfil da rota Memória Negra não deve usar rótulo Afroturismo');

  const cascavel = roteiros.find((r) => r.id === 'cascavel-lago-cultura');
  assert.ok(cascavel && /Gustavo Gama Monteiro/i.test(cascavel.descricao), 'Roteiro Cascavel deve creditar Gustavo Gama Monteiro');
  assert.ok(!/maior lago urbano/i.test(JSON.stringify(cascavel)), 'Roteiro Cascavel sem superlativo sem fonte');

  const fe = roteiros.find((r) => r.id === 'fe-e-arquitetura-parana');
  assert.ok(fe && !/madeira colonial|Caravaggio|Mesquita Omar|Maring[áa]|Londrina/i.test(JSON.stringify(fe)), 'Roteiro Fé coerente com as 7 paradas reais');

  const rmc = roteiros.find((r) => r.id === 'circuito-metropolitano-rmc');
  assert.ok(rmc && /23\/11\/2026/.test(JSON.stringify(rmc)), 'Roteiro RMC informa cancelamento oficial da 60ª Festa da Uva 2027 com fonte (23/11/2026)');

  const norte = roteiros.find((r) => r.id === 'eixo-norte-urbanismo');
  assert.ok(norte && !/dois planos urban[ií]sticos/i.test(JSON.stringify(norte)) && norte.paradas.includes('rld-estacao-museu'), 'Norte Verde coerente com Rolândia');
});

test('100% das 188 fotos e 188 miniaturas existem em disco, possuem TASL limpo ou cessão registrada, datas pt-BR íntegras e zero órfãos', () => {
  const fotos = fotosPayload.fotos;
  assert.equal(fotos.length, 188, `Esperadas 188 fotos conferidas, encontradas ${fotos.length}`);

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
    if (f.licenca === LICENCA_CEDIDA) {
      // Foto cedida por escrito: exige o registro da cessão e aponta para a página Sobre que o publica.
      assert.ok(f.cessao && f.cessao.quem && f.cessao.como && /^\d{4}-\d{2}-\d{2}$/.test(f.cessao.data), `Foto cedida sem registro completo da cessão em ${f.id}`);
      assert.ok(!/wikimedia/i.test(`${f.acervo} ${f.origem}`), `Foto cedida não pode se apresentar como do Commons em ${f.id}`);
      assert.equal(f.licencaUrl, URL_FOTOS_CEDIDAS, `licencaUrl de foto cedida deve apontar para o registro em /sobre/ em ${f.id}`);
      assert.equal(f.origem, URL_FOTOS_CEDIDAS, `origem de foto cedida deve apontar para o registro em /sobre/ em ${f.id}`);
    } else {
      assert.ok(!f.cessao, `Foto de licença aberta não deve trazer registro de cessão em ${f.id}`);
      assert.ok(LICENCAS_PERMITIDAS.has(f.licenca), `Licença não permitida em ${f.id}: ${f.licenca}`);
      assert.ok(/^https:\/\//.test(f.licencaUrl), `licencaUrl inválida em ${f.id}`);
      assert.ok(/^https:\/\//.test(f.origem), `origem inválida em ${f.id}`);
    }
    assert.ok(f.largura >= 400 && f.altura >= 280, `Dimensões suspeitas em ${f.id}`);

    const abs = path.join(root, 'public', f.arquivo);
    assert.ok(fs.existsSync(abs), `Arquivo de foto ausente no disco: ${f.arquivo}`);
    arquivosReferenciados.add(path.basename(abs));

    assert.ok(f.arquivoThumb, `arquivoThumb ausente em ${f.id}`);
    const absThumb = path.join(root, 'public', f.arquivoThumb);
    assert.ok(fs.existsSync(absThumb), `Miniatura ausente no disco: ${f.arquivoThumb}`);
    thumbsReferenciados.add(path.basename(absThumb));
  }

  for (const a of atrativos) {
    if (a.fotoPrincipal) assert.ok(idsFoto.has(a.fotoPrincipal), `fotoPrincipal inexistente em ${a.id}`);
    for (const extra of a.fotosExtras || []) {
      assert.ok(idsFoto.has(extra), `fotoExtra inexistente em ${a.id}: ${extra}`);
    }
  }

  // Variantes responsivas (srcset) usadas diretamente na capa (index.html)
  const htmlCapa = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const m of htmlCapa.matchAll(/\/fotos\/([\w.-]+\.webp)/g)) {
    assert.ok(fs.existsSync(path.join(root, 'public/fotos', m[1])), `Variante da capa ausente em disco: ${m[1]}`);
    arquivosReferenciados.add(m[1]);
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

  const riosFc = lerJson('public/geo/rios-parana.geojson');
  const iguacu = riosFc.features.find((f) => /igua[çc]u/i.test(String(f.properties?.nome || '')));
  assert.ok(iguacu, 'Rio Iguaçu ausente em rios-parana.geojson');
  const pts =
    iguacu.geometry.type === 'LineString'
      ? iguacu.geometry.coordinates
      : iguacu.geometry.coordinates.flat();
  const lons = pts.map((p) => p[0]);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  assert.ok(minLon < -54.2 && maxLon > -49.5, `Rio Iguaçu truncado: [${minLon}, ${maxLon}]`);
});

test('acessibilidade WCAG AA (>= 4.5:1) em todos os 7 selos ODS, 9 eixos e ausência de vazamento de Londrina', () => {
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
    assert.ok(cReg >= 4.5, `Eixo ${reg.id} (${reg.cor}) com contraste insuficiente em #FFFDF8: ${cReg.toFixed(2)}:1`);
  }

  const vazamentos = [/#983622/i, /rgba\(\s*152\s*,\s*54\s*,\s*34/i, /blog-londrina/i, /filete-calcadao/i, /\bIPPUL\b/];
  const arquivosSrc = listarArquivosTexto('src', ['.ts', '.css']);
  for (const arq of arquivosSrc) {
    const txt = fs.readFileSync(arq, 'utf8');
    for (const re of vazamentos) {
      assert.ok(!re.test(txt), `Vazamento de Londrina (${re}) encontrado em ${path.relative(root, arq)}`);
    }
  }
});

test('governança, ética e anti-vazamento: ZERO termos proibidos e ZERO notas internas de planilha em TODOS os arquivos públicos (incl. eixos-escola e ficha-estudos)', () => {
  const proibidos = [
    /\bauditori[ao]s?\b/i,
    /\bauditad[ao]s?\b/i,
    /certifica[çc][ãa]o\s+de\s+conformidade/i,
    /assegura[çc][ãa]o\s+independente/i,
    /cidade-dormit[óo]rio/i,
    /\bverificad[oa]s?\b/i,
    /caf[eé]-escola/i,
    /africanidades\s+em\s+m[áa]scaras/i,
    /maior\s+das\s+am[ée]ricas/i,
    /maior\s+museu\s+a\s+c[ée]u\s+aberto/i,
    /maior\s+conjunto\s+de\s+quedas/i,
    /maior\s+comunidade\s+[áa]rabe/i,
    /\b18\s+IGRs\b/i,
    /mais\s+de\s+27\s+Indica/i,
    /parana\.pr\.gov\.br/i,
    /Kit\s+QR\s+Code\s+oficial/i,
    /sem\s+[ôo]nus\s+financeiro\s+ou\s+licita[çc][ãa]o/i,
    /proposto\s+em\s+di[áa]logo\s+aberto/i,
    /eixos\s+(?:estaduais\s+)?aprovados/i,
    /Vis[ãa]o\s+geral\s+v\d/i,
    /Rol\s+Ampliado\s+v\d/i,
    /Fora\s+de\s+lista/i,
    /Li\s+a\s+capa/i,
    /Li\s+o\s+registro/i,
    /PDF\s+muito\s+grande/i,
    /repassar\s+para\s+a\s+equipe/i,
    /boa\s+interlocutora/i,
    /n[ãa]o\s+publicar\s+refer[êe]ncia/i,
    /arquivo\s+de\s+Cascavel/i,
    /n[ãa]o\s+foi\s+lido/i,
    /nesta\s+rodada/i,
    /ideia\s+futura/i,
    /usado\s+na\s+v\d/i,
    /linha\s+do\s+tempo\s+pronta/i,
    /Visit\s+Iguassu/i,
    /Roteiro\s+\d+\s*\(/i,
    /\bRota\s+[ABC]\b/,
  ];
  const alvos = [
    path.join(root, 'index.html'),
    path.join(root, 'README.md'),
    path.join(root, 'LICENSE.md'),
    ...listarArquivosTexto('src', ['.ts', '.css']),
    ...[
      'atrativos.json',
      'aulas.json',
      'atrativos-detalhes.json',
      'ficha-estudos.json',
      'roteiros.json',
      'regioes.json',
      'ods.json',
      'fontes.json',
      'fotos.json',
      'acervo-academico.json',
      'eixos-escola.json',
      'rede-parana.json',
      'pontos-xr.json',
    ].map((f) => path.join(root, 'src', 'data', f)),
  ];
  for (const arq of alvos) {
    const txt = fs.readFileSync(arq, 'utf8');
    for (const re of proibidos) {
      assert.ok(!re.test(txt), `Termo bloqueado (${re}) encontrado em ${path.relative(root, arq)}`);
    }
  }
  for (const editorialRel of ['src/data/atrativos.json', 'src/data/atrativos-detalhes.json', 'src/data/roteiros.json', 'src/data/fotos.json']) {
    const txt = lerTexto(editorialRel);
    assert.ok(!/Mans[ãa]o\s+Vila\s+Hilda/i.test(txt), `Nome legado "Mansão Vila Hilda" encontrado em ${editorialRel}`);
  }
});

test('rigor factual das 4 rodadas de revisão + modo leitura ético + camada Para a Escola (acervo acadêmico e 9 eixos)', () => {
  const porId = new Map(atrativos.map((a) => [a.id, a]));
  assert.ok(!porId.has('cwb-solar-do-barao'), 'Solar do Barão em restauro não consta como ponto aberto');
  assert.ok(!porId.has('clb-igreja-caravaggio'), 'Igreja Caravaggio sem fonte/templo definido removida (Rodada 4)');

  const salto = porId.get('lnd-salto-apucaraninha');
  const saltoDet = atrativosDetalhes['lnd-salto-apucaraninha'];
  assert.ok(salto?.modoLeitura === true && /FUNAI/i.test(saltoDet.voceSabia + saltoDet.dicaPratica) && !salto.momentos.includes('gratuito'), 'Salto Apucaraninha em modoLeitura com aviso TI Kaingang e regra FUNAI');

  const santaBarb = porId.get('pg-capela-santa-barbara');
  assert.ok(santaBarb?.modoLeitura === true, 'Capela Santa Bárbara (propriedade rural privada) deve operar em modoLeitura');

  const cerrado = porId.get('cmr-estacao-cerrado');
  const cerradoDet = atrativosDetalhes['cmr-estacao-cerrado'];
  assert.ok(cerrado?.modoLeitura === true && !('coords' in cerrado) && /R[ée]/i.test(JSON.stringify(cerradoDet.fontes)), 'Estação do Cerrado em Campo Mourão urbano + Ré et al. (2022) + modoLeitura sem coords');

  const clubePgDet = atrativosDetalhes['pg-clube-13-de-maio'];
  assert.ok(clubePgDet && !/alfabetiza[çc][ãa]o|NUREGS|co-curadoria/i.test(JSON.stringify(clubePgDet)), 'Clube 13 de Maio PG corrigido (Rodada 3)');

  const museuLnd = porId.get('lnd-museu-historico');
  assert.ok(museuLnd && /Euro Brand[ãa]o/i.test(museuLnd.resumo) && !/S[ãa]o Paulo-Paran[áa]/i.test(JSON.stringify(atrativosDetalhes['lnd-museu-historico'])), 'Museu Histórico Londrina = RVPSC / Euro Brandão');

  const cadeiao = porId.get('lnd-sesc-cadeiao');
  assert.ok(cadeiao && cadeiao.nome === 'Sesc Cadeião Cultural' && /1939/.test(atrativosDetalhes['lnd-sesc-cadeiao'].voceSabia), 'Sesc Cadeião corrigido');

  const matrizFoz = porId.get('foz-matriz-sao-joao');
  assert.ok(matrizFoz && /1942/.test(matrizFoz.resumo) && /2013/.test(matrizFoz.resumo), 'Matriz São João Batista corrigida (Rodada 4)');

  const igLago = porId.get('cac-igreja-do-lago');
  const igLagoDet = atrativosDetalhes['cac-igreja-do-lago'];
  assert.ok(igLago && /1958/.test(igLago.resumo) && /v\. 16/i.test(JSON.stringify(igLagoDet.fontes)), 'Igreja do Lago cita Feiber (2008) v. 16');

  const bierweg = porId.get('gpv-bierweg-jordana');
  assert.ok(bierweg && /Bierweg/i.test(bierweg.nome) && /14\.956/.test(bierweg.resumo) && /Heimdall/.test(bierweg.resumo) && bierweg.comercial === true, 'Bierweg com 8 parceiras + Lei 14.956 + comercial=true');

  const sefrin = porId.get('cac-teatro-municipal');
  assert.ok(sefrin && /MAC-PR/i.test(sefrin.resumo), 'Teatro Sefrin Filho registra MAC-PR Cascavel (AEN 26/06/2026)');

  const superaguiDet = atrativosDetalhes['grq-superagui-salto-morato'];
  assert.ok(superaguiDet && /1989/.test(superaguiDet.voceSabia) && /97\.688/.test(superaguiDet.voceSabia), 'Superagui criado em 1989 (Decreto 97.688)');

  const saoBenDet = atrativosDetalhes['ant-igreja-sao-benedito'];
  assert.ok(saoBenDet && /Novo PAC|IPHAN/i.test(saoBenDet.situacaoConferencia || ''), 'Igreja São Benedito (Antonina) traz aviso de restauro Novo PAC/IPHAN');

  // Valida acervo-academico.json (ZERO NC e ZERO fallback de autoria!)
  assert.equal(acervoAcademico.totalObras, 1862);
  assert.equal(acervoAcademico.totalVinculos, 2089);
  assert.equal(acervoAcademico.totalVinculosRecorte, 4);
  assert.equal(acervoAcademico.totalCatalogado, 2089);
  assert.equal(acervoAcademico.totalPronto, undefined, 'totalPronto (pronto+complementar) foi descontinuado pelo NORTE.md');
  assert.equal(acervoAcademico.obrasPorSituacao.restricao, 10);
  assert.equal(acervoAcademico.totalPrioridadeA, 948);
  assert.equal(acervoAcademico.cidadesCatalogadas, 328);
  assert.equal(acervoAcademico.destaques.length, 40);
  for (const t of acervoAcademico.destaques) {
    assert.equal(t.prioridade, 'A', `Destaque deve ser Prioridade A: ${t.titulo}`);
    assert.equal(t.usoNaoComercial, false, `Destaque no modal institucional não pode ser NC: ${t.titulo}`);
    assert.ok(t.autoria !== 'Autoria catalogada' && t.autoria !== 'Referência catalogada', `Parser de autoria falhou: ${t.titulo}`);
    assert.ok(t.situacao === 'Pronto' || t.situacao === 'Pronto, com restrição', `Destaque não pode ser Conferir antes: ${t.titulo}`);
    assert.ok(/^https:\/\//.test(t.url), `URL acadêmica inválida: ${t.url}`);
  }

  // Valida eixos-escola.json (13c P8 + P6: 100% porCidade na rede, 9 linhas canônicas fechadas, zero campo legado l)
  assert.equal(eixosEscola.eixos.length, 9, 'eixos-escola.json deve conter os 9 eixos');
  assert.equal(eixosEscola.linhasTematicas.length, 9, 'eixos-escola.json deve conter as 9 linhas temáticas canônicas');
  assert.deepEqual(
    eixosEscola.linhasTematicas.map((x) => x.id),
    [...LINHAS_TEMATICAS_IDS],
    'linhasTematicas de eixos-escola.json devem bater com src/lib/linhasTematicas.ts',
  );
  assert.equal(eixosEscola.resumoContagens.obras, 1862, 'eixos-escola.json deve contabilizar 1862 obras distintas');
  assert.equal(eixosEscola.resumoContagens.vinculos, 2089, 'eixos-escola.json deve indexar todos os 2089 vínculos obra×cidade');
  assert.equal(eixosEscola.resumoContagens.vinculosRecorte, 4, 'eixos-escola.json deve separar 4 vínculos em porRecorte');
  const nomesRedeSet = new Set(redeParana.cidades.map((c) => c.nome));
  const chavesPorCidade = Object.keys(eixosEscola.porCidade);
  assert.equal(chavesPorCidade.length, nomesRedeSet.size, 'porCidade deve ter exatamente o mesmo número de chaves que rede-parana.cidades');
  for (const k of chavesPorCidade) {
    assert.ok(nomesRedeSet.has(k), `Chave em porCidade não é cidade da rede (13c P8): ${k}`);
  }
  for (const [rec, dadosRec] of Object.entries(eixosEscola.porRecorte || {})) {
    assert.ok(!nomesRedeSet.has(rec), `Chave de porRecorte colide com município da rede: ${rec}`);
    assert.ok(dadosRec.eixo >= 1 && dadosRec.eixo <= 9, `porRecorte[${rec}] deve informar eixo 1..9`);
    assert.ok(Array.isArray(dadosRec.itens) && dadosRec.itens.length > 0, `porRecorte[${rec}] deve conter itens`);
  }
  const todosItens = Object.values(eixosEscola.porCidade).flat();
  assert.equal(todosItens.length, eixosEscola.resumoContagens.vinculos, 'resumoContagens.vinculos = itens de porCidade');
  for (const k of ['pronto', 'restricao', 'complementar', 'conferir']) {
    assert.equal(todosItens.filter((i) => i.s === k).length, eixosEscola.resumoContagens[k], `resumoContagens.${k} confere com porCidade`);
  }
  const todosComRecorte = [
    ...Object.entries(eixosEscola.porCidade),
    ...Object.entries(eixosEscola.porRecorte || {}).map(([k, v]) => [k, v.itens || []]),
  ];
  // 13c P3 + Plano 14 T3.1 (D13): 100% dos vínculos pesquisa pronto têm pertinencia em {lugar, coleta} (zerado em T3.1)
  const MAX_PESQUISA_PRONTO_SEM_PERTINENCIA = 0;
  let pesquisaProntoSemPertinencia = 0;
  for (const [cid, lista] of todosComRecorte) {
    for (const item of lista) {
      assert.ok(!Object.hasOwn(item, 'l'), `Campo legado l ainda presente em ${cid} (13c P6)`);
      assert.ok(
        item.linha && LINHAS_TEMATICAS_IDS.has(item.linha),
        `Linha temática inválida ou ausente em ${cid}: ${item.linha}`,
      );
      if (item.pertinencia !== undefined) {
        assert.ok(
          item.pertinencia === 'lugar' || item.pertinencia === 'coleta',
          `pertinencia inválida em ${cid}: ${item.pertinencia}`,
        );
      }
      if (item.s === 'pronto' && item.tipo === 'pesquisa' && !item.pertinencia) {
        pesquisaProntoSemPertinencia++;
      }
      if (item.s === 'conferir') {
        assert.ok(!item.tx, `Trabalho em conferência (${cid}) não pode publicar texto-base como fato!`);
      }
      if (item.u) {
        assert.ok(/^https:\/\/[^\s]+$/.test(item.u) && !item.u.includes('...'), `URL inválida/truncada em ${cid}: ${item.u}`);
      }
    }
  }
  assert.ok(
    pesquisaProntoSemPertinencia <= MAX_PESQUISA_PRONTO_SEM_PERTINENCIA,
    `Vínculos pesquisa pronto sem pertinencia subiram acima do teto (${pesquisaProntoSemPertinencia} > ${MAX_PESQUISA_PRONTO_SEM_PERTINENCIA})`,
  );

  // Critérios do acervo (revisão de 11/12/2026): crédito obrigatório e link quando disponível.
  // "Pronto, com ressalva" (restricao) só para dados divergentes entre fontes, com o aviso visível.
  for (const item of todosItens.filter((i) => i.s === 'restricao')) {
    assert.ok(item.tx && /diverg/i.test(item.cu || ''), `Ressalva sem aviso de divergência: ${item.cr}`);
  }
  assert.equal(acervoAcademico.totalProntoTextoBase, eixosEscola.resumoContagens.pronto, 'Totais do acervo: texto-base');
  assert.equal(acervoAcademico.totalComplementar, eixosEscola.resumoContagens.complementar, 'Totais do acervo: complementar');
  assert.equal(acervoAcademico.totalProntoComRestricao, eixosEscola.resumoContagens.restricao, 'Totais do acervo: ressalva');
  assert.equal(acervoAcademico.totalConferirAntes, eixosEscola.resumoContagens.conferir, 'Totais do acervo: em conferência');

  // Valida ficha-estudos.json
  assert.ok(Object.keys(fichaEstudos).length >= 30, 'ficha-estudos.json deve cobrir as cidades catalogadas');

  // Rodada 5 (site no ar, 11/12/2026)
  const editorialR5 = ['src/data/atrativos.json', 'src/data/atrativos-detalhes.json', 'src/data/roteiros.json', 'src/data/eixos-escola.json']
    .map((rel) => lerTexto(rel))
    .join('\n');
  assert.ok(!/Irokos/i.test(editorialR5), 'Praça Tiradentes: as árvores sagradas são as gameleiras (morada do orixá Irôko), não "Irokos"');
  assert.ok(/74979/.test(JSON.stringify(atrativosDetalhes['cwb-catedral-curitiba'].fontes)), 'Gameleiras citam a Prefeitura de Curitiba (18/11/2024)');
  assert.ok(!/Memorial (da Imigra[çc][ãa]o )?Africana?/i.test(editorialR5), 'O marco da Praça Zumbi dos Palmares é o Portal Africano');
  assert.equal(porId.get('cwb-memorial-africano')?.nomeCurto, 'Portal Africano');
  assert.ok(!/at[ée] os 100 anos/i.test(editorialR5) && /99 anos/.test(atrativosDetalhes['lnd-praca-tomi-nakagawa'].voceSabia), 'Tomi Nakagawa morreu em 2006 aos 99 anos');
  assert.ok(!/1833 no Paran[áa]/i.test(editorialR5), 'Imigração alemã no Paraná não começou em 1833 (Rio Negro, 1829)');
  assert.ok(!/inaugurad[ao] em 2009/i.test(JSON.stringify(atrativosDetalhes['pg-catedral-santana'])), 'Data da Catedral Sant\'Ana sem fonte foi retirada');
  assert.ok(!/melhor p[ôo]r do sol/i.test(editorialR5) && !/Burle Marx/i.test(JSON.stringify(atrativosDetalhes['lnd-lago-igapo'])), 'Igapó sem superlativo e sem atribuição a Burle Marx sem fonte');

  const licMd = lerTexto('LICENSE.md');
  assert.ok(licMd.includes('188 fotografias') && licMd.includes('171 estão sob licenças abertas') && licMd.includes('17 foram cedidas'), 'LICENSE.md deve refletir 188 fotografias, 171 abertas e 10 cedidas');
});

test('Open Graph, Twitter e descrição dinâmica da capa refletem os números atuais do atlas (13c P11)', () => {
  const html = lerTexto('index.html');
  const meta = (attr, nome) => {
    const m = new RegExp(`<meta\\s+${attr}="${nome}"\\s+content="([^"]*)"`).exec(html.replace(/\n\s+/g, ' '));
    return m ? m[1] : '';
  };
  const descCapa = descricaoCapaCurta();
  const nFotos = (fotosPayload.fotos || fotosPayload).length;
  const fichasComFoto = new Set((fotosPayload.fotos || fotosPayload).map((f) => f.espaco)).size;
  const fmt = (n) => Number(n).toLocaleString('pt-BR');
  assert.ok(descCapa.length >= 80 && descCapa.length <= 165, `descricaoCapaCurta fora da faixa SEO 80..165 (${descCapa.length} chars): ${descCapa}`);
  assert.ok(descCapa.includes(`${fmt(atrativos.length)} lugares`), `descricaoCapaCurta deve citar ${atrativos.length} lugares`);
  assert.ok(descCapa.includes(`${fmt(roteiros.length)} rotas`), `descricaoCapaCurta deve citar ${roteiros.length} rotas`);
  assert.ok(descCapa.includes(`${fmt(nFotos)} fotos em ${fmt(fichasComFoto)} lugares`), `descricaoCapaCurta deve distinguir ${nFotos} fotos em ${fichasComFoto} lugares`);
  assert.ok(descCapa.includes(`${fmt(acervoAcademico.totalObras)} referências`), 'descricaoCapaCurta deve citar obras distintas com separador de milhar');
  assert.ok(descCapa.includes(`${fmt(eixosEscola.resumoContagens.porTipo?.pesquisa ?? 0)} pesquisas`), 'descricaoCapaCurta deve citar total de pesquisas pelo tipo');
  assert.ok(descCapa.includes(`${fmt(new Set(atrativos.map((a) => a.cidade)).size)} cidades`) && descCapa.includes(`${fmt(regioes.length)} eixos`), 'descricaoCapaCurta deve citar cidades no mapa e eixos');
  assert.ok(descCapa.includes(`${fmt(redeParana.resumo.cidades)} cidades (+${fmt(redeParana.resumo.cidadesRegionais || 0)} reg.)`), 'descricaoCapaCurta deve citar cidades principais e regionais');
  assert.ok(!/\b\d{4}\b/.test(descCapa), `descricaoCapaCurta não pode ter número de 4 dígitos sem separador de milhar: ${descCapa}`);

  assert.equal(meta('name', 'twitter:description'), meta('property', 'og:description'), 'twitter:description igual ao og:description em index.html');
  assert.equal(meta('name', 'twitter:title'), meta('property', 'og:title'), 'twitter:title igual ao og:title');
  const ogImg = meta('property', 'og:image');
  assert.ok(/^https:\/\/ncs\.org\.br\/te-amo-parana\/og-te-amo-parana\.png(\?v=\d{8})?$/.test(ogImg), 'og:image absoluto no domínio canônico da NCS');
  assert.ok(fs.existsSync(path.join(root, 'public', 'og-te-amo-parana.png')), 'imagem OG existe em public/');
  assert.equal(meta('name', 'twitter:image'), ogImg);
  assert.equal(meta('property', 'og:locale'), 'pt_BR');
});

test('saúde técnica, segurança CSP, SEO, resiliência pós-deploy e performance 60fps', () => {
  for (const cssRel of ['src/style.css', 'src/styles/modais.css', 'src/styles/mapa2d.css', 'src/styles/xr.css']) {
    const css = lerTexto(cssRel);
    assert.ok(!/backdrop-filter\s*:/i.test(css), `${cssRel} não deve usar backdrop-filter`);
  }

  const mainTs = lerTexto('src/main.ts');
  assert.ok(mainTs.includes("import './maplibre-minimal.css'"), 'main.ts deve importar maplibre-minimal.css');
  assert.ok(mainTs.includes('vite:preloadError') && mainTs.includes('navigator.onLine') && mainTs.includes('ehErroDeChunk'), 'main.ts deve tratar vite:preloadError e recuperação de chunks com guarda offline');
  assert.ok(!mainTs.includes("id: 'acessivel'"), 'Filtro Acessível removido até existir fonte por lugar');

  const fichaTs = lerTexto('src/components/FichaAtrativo.ts');
  assert.ok(fichaTs.includes("from '../data/eixosLazy'"), 'FichaAtrativo deve consumir /dados/eixos/eixo-{n}.json via eixosLazy (sem chunk monolítico ficha-estudos)');
  assert.ok(!fichaTs.includes("import('../data/ficha-estudos.json')"), 'FichaAtrativo não deve importar ficha-estudos.json monolítico');
  assert.ok(!fichaTs.includes("import('./EscolaEixosModal')"), 'FichaAtrativo não deve puxar EscolaEixosModal + modais.css');

  const mapaTs = lerTexto('src/components/MapaInterativo.ts');
  assert.ok(mapaTs.includes("import('maplibre-gl')"), 'MapaInterativo deve carregar maplibre-gl dinamicamente');
  assert.ok(mapaTs.includes("raw.type === 'fill-extrusion'"), 'MapaInterativo deve descartar fill-extrusion');
  assert.ok(mapaTs.includes('WEBGL_lose_context'), 'Teste WebGL deve liberar contexto');
  assert.ok(mapaTs.includes('webglcontextlost'), 'MapaInterativo deve recuperar webglcontextlost');

  const html = lerTexto('index.html');
  assert.ok(html.includes('https://ncs.org.br/te-amo-parana/'), 'Canonical ncs.org.br/te-amo-parana/ presente');
  assert.ok(html.includes('btn-abrir-escola'), 'Entrada Para a escola presente na topbar');
  assert.ok(!/onload\s*=/i.test(html), 'index.html não deve ter inline onload (CSP estrita)');

  const headers = lerTexto('public/_headers');
  assert.ok(headers.includes('Content-Security-Policy:'), 'CSP ausente em public/_headers');
  assert.ok(headers.includes('public, max-age=0, must-revalidate') && !headers.includes('no-store'), 'HTML raiz deve revalidar entre deploys sem no-store (preserva bfcache)');
  assert.ok(headers.includes("form-action 'self'"), 'CSP deve conter form-action self');
  assert.ok(headers.includes('https://thumb.wikimedia.org') && headers.includes('https://upload.wikimedia.org'), 'CSP deve autorizar apenas domínios abertos validados de mídia 360°');
  assert.ok(headers.includes('xr-spatial-tracking=(self)') && headers.includes('gyroscope=(self)'), 'Permissions-Policy deve habilitar WebXR e giroscópio');

  // Parse estruturado de diretivas CSP: rejeita unsafe-inline/unsafe-eval/wildcard em script-src
  const cspLinha = headers.match(/Content-Security-Policy:\s*(.+)/)?.[1] || '';
  const diretivas = new Map(
    cspLinha
      .split(';')
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => {
        const [nome, ...vals] = p.split(/\s+/);
        return [nome.toLowerCase(), vals];
      }),
  );
  const scriptSrc = diretivas.get('script-src') || [];
  assert.ok(scriptSrc.includes("'self'"), "CSP script-src deve conter 'self'");
  assert.ok(!scriptSrc.includes("'unsafe-inline'"), "CSP script-src não pode permitir 'unsafe-inline'");
  assert.ok(!scriptSrc.includes("'unsafe-eval'"), "CSP script-src não pode permitir 'unsafe-eval'");
  assert.ok(!scriptSrc.includes('*'), 'CSP script-src não pode usar wildcard *');
  assert.deepEqual(diretivas.get('object-src'), ["'none'"], "CSP object-src deve ser 'none'");
  assert.deepEqual(diretivas.get('base-uri'), ["'self'"], "CSP base-uri deve ser 'self'");
  assert.deepEqual(diretivas.get('frame-ancestors'), ["'self'"], "CSP frame-ancestors deve ser 'self'");
  assert.deepEqual(diretivas.get('form-action'), ["'self'"], "CSP form-action deve ser 'self'");
});

test('camada XR / 360° / VR: catálogo declarativo aberto (custo R$ 0), Eixos 1 a 9 cobertos (8 e 9 pendentes de panorama livre), isolamento lazy (0 B no boot), créditos TASL e ética modoLeitura', () => {
  const pontosXr = lerJson('src/data/pontos-xr.json');
  const porId = new Map(atrativos.map((a) => [a.id, a]));
  const fotosIds = new Set(fotosPayload.fotos.map((f) => f.id));
  const provedoresValidos = new Set(['panoramax', 'wikimedia', 'mapillary', 'galeria-3d', 'autoral-r2']);
  const formatosValidos = new Set(['equirectangular', 'cilindrico', 'galeria-3d', 'splat-spz']);

  assert.ok(Array.isArray(pontosXr.pontos) && pontosXr.pontos.length >= 19, 'Catálogo XR deve conter cobertura estadual (>= 19 pontos curados)');

  let total360Real = 0;
  let totalCilindrico = 0;
  let totalGaleria3d = 0;
  const eixosCobertos = new Set();

  for (const p of pontosXr.pontos) {
    const atr = porId.get(p.atrativoId);
    assert.ok(atr, `Ponto XR aponta para atrativo inexistente: ${p.atrativoId}`);
    assert.ok(!atr.modoLeitura, `Ponto em modoLeitura não pode ter tour XR aberto: ${p.atrativoId}`);
    assert.ok(Array.isArray(p.vistas) && p.vistas.length >= 1, `Ponto XR sem vistas: ${p.atrativoId}`);
    eixosCobertos.add(atr.regiao);

    for (const v of p.vistas) {
      assert.ok(provedoresValidos.has(v.provedor), `Provedor XR inválido em ${v.id}: ${v.provedor}`);
      assert.ok(formatosValidos.has(v.formato), `Formato XR inválido em ${v.id}: ${v.formato}`);

      if (v.formato === 'equirectangular' || v.formato === 'cilindrico') {
        if (v.formato === 'equirectangular') total360Real++;
        else {
          totalCilindrico++;
          assert.ok(
            typeof v.arcoCilindroDeg === 'number' && v.arcoCilindroDeg >= 90 && v.arcoCilindroDeg <= 330,
            `arcoCilindroDeg inválido em ${v.id}: ${v.arcoCilindroDeg}`,
          );
        }
        assert.ok(/^https:\/\//.test(v.panoramaUrl || ''), `panoramaUrl HTTPS obrigatória em ${v.id}`);
        assert.ok(!/googleapis\.com|streetview|maps\.google/i.test(v.panoramaUrl || ''), `Proibido usar API paga do Google em ${v.id}`);
        assert.ok(/^https:\/\//.test(v.panoramaUrlMobile || ''), `panoramaUrlMobile HTTPS obrigatória (tier 1920px) em ${v.id}`);
        assert.ok(/^https:\/\//.test(v.panoramaUrlFallback || ''), `panoramaUrlFallback HTTPS obrigatória em ${v.id}`);
        assert.ok(v.credito && v.credito.autor && v.credito.autor.length >= 2, `Crédito de autor ausente em ${v.id}`);
        assert.ok(LICENCAS_PERMITIDAS.has(v.credito.licenca), `Licença não aberta em ${v.id}: ${v.credito.licenca}`);
        assert.ok(/^https:\/\//.test(v.credito.licencaUrl), `licencaUrl inválida em ${v.id}`);
        assert.ok(/^https:\/\//.test(v.credito.origemUrl), `origemUrl inválida em ${v.id}`);
      } else if (v.formato === 'galeria-3d') {
        totalGaleria3d++;
      }

      const vistasIdsDoPonto = new Set(p.vistas.map((x) => x.id));
      for (const fid of v.fotosGaleriaIds || []) {
        assert.ok(fotosIds.has(fid), `Foto inexistente em fotosGaleriaIds de ${v.id}: ${fid}`);
      }
      for (const hs of v.hotspots || []) {
        assert.ok(hs.titulo && hs.texto, `Hotspot incompleto em ${v.id}`);
        assert.ok(hs.yaw >= -180 && hs.yaw <= 180 && hs.pitch >= -80 && hs.pitch <= 80, `Coordenadas esféricas inválidas no hotspot ${hs.id}`);
        if (hs.destinoAtrativoId) {
          const dest = porId.get(hs.destinoAtrativoId);
          assert.ok(dest && !dest.modoLeitura, `Destino XR inválido/restrito no hotspot ${hs.id}: ${hs.destinoAtrativoId}`);
        }
        if (hs.destinoVistaId) {
          assert.ok(vistasIdsDoPonto.has(hs.destinoVistaId), `destinoVistaId inexistente no mesmo ponto XR (${hs.id}): ${hs.destinoVistaId}`);
        }
      }
    }
  }

  assert.ok(total360Real >= 2, `Esperados >= 2 panoramas 360° reais, encontrados ${total360Real}`);
  assert.ok(totalCilindrico >= 13, `Esperados >= 13 panoramas curvos 3D validados, encontrados ${totalCilindrico}`);
  assert.ok(totalGaleria3d >= 4, `Esperados >= 4 câmaras panorâmicas 3D curadas, encontrados ${totalGaleria3d}`);
  // Eixos 8 e 9 entraram no mapa sem panorama de licença livre conferido: ficam numa lista explícita de pendência,
  // e o teste falha se a lista sair de sincronia (eixo coberto que continua listado, ou eixo novo sem ponto e fora da lista).
  const EIXOS_XR_PENDENTES = new Set(['eixo-8-noroeste', 'eixo-9-vale-ivai']);
  for (const reg of regioes) {
    if (EIXOS_XR_PENDENTES.has(reg.id)) {
      assert.ok(!eixosCobertos.has(reg.id), `Eixo ${reg.id} já tem ponto XR: retire-o de EIXOS_XR_PENDENTES`);
    } else {
      assert.ok(eixosCobertos.has(reg.id), `Eixo ${reg.id} deve ter ao menos 1 ponto curado em pontos-xr.json`);
    }
  }
  assert.equal(eixosCobertos.size + EIXOS_XR_PENDENTES.size, regioes.length, 'Cobertura XR + pendências explícitas = todos os eixos');

  // Confirma sincronia 1:1 entre IDS_PILOTO_360_REAL e IDS_PILOTO_CILINDRICO em FichaAtrativo.ts e pontos-xr.json
  const fichaTs = lerTexto('src/components/FichaAtrativo.ts');
  assert.ok(!/pontos-xr|src\/xr|\.\.\/xr/.test(fichaTs), 'FichaAtrativo não deve importar motor XR nem pontos-xr.json estaticamente');

  const set360Match = /IDS_PILOTO_360_REAL\s*=\s*new Set\(\[([^\]]+)\]\)/.exec(fichaTs);
  assert.ok(set360Match, 'IDS_PILOTO_360_REAL deve existir em FichaAtrativo.ts');
  const idsFicha360 = [...set360Match[1].matchAll(/'([^']+)'/g)].map((m) => m[1]).sort();
  const idsJson360 = pontosXr.pontos
    .filter((p) => p.vistas.some((v) => v.formato === 'equirectangular'))
    .map((p) => p.atrativoId)
    .sort();
  assert.deepEqual(idsFicha360, idsJson360, 'IDS_PILOTO_360_REAL em FichaAtrativo.ts divergiu de pontos-xr.json');

  const setCilMatch = /IDS_PILOTO_CILINDRICO\s*=\s*new Set\(\[([^\]]+)\]\)/.exec(fichaTs);
  assert.ok(setCilMatch, 'IDS_PILOTO_CILINDRICO deve existir em FichaAtrativo.ts');
  const idsFichaCil = [...setCilMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1]).sort();
  const idsJsonCil = pontosXr.pontos
    .filter((p) => p.vistas.some((v) => v.formato === 'cilindrico'))
    .map((p) => p.atrativoId)
    .sort();
  assert.deepEqual(idsFichaCil, idsJsonCil, 'IDS_PILOTO_CILINDRICO em FichaAtrativo.ts divergiu de pontos-xr.json');

  // Confirma isolamento 100% lazy (0 B de motor XR ou pontos-xr.json no bundle inicial)
  const mainTs = lerTexto('src/main.ts');
  assert.ok(mainTs.includes("import('./xr/xrModal')"), 'main.ts deve carregar src/xr/xrModal exclusivamente via import() dinâmico');
  assert.ok(!/from\s+['"]\.\/xr/.test(mainTs), 'main.ts não pode importar src/xr estaticamente');

  const viteCfg = lerTexto('vite.config.ts');
  assert.ok(viteCfg.includes('xrModal'), 'vite.config.ts deve excluir xrModal do modulePreload inicial');
});

test('rede de 328 cidades (D21 + P18.2): 9 eixos, 18 territórios oficiais (Decreto 10.256/2025), cada cidade em um território e com acervo coerente', () => {
  const { cidades, territorios, resumo, fonteTerritorios } = redeParana;
  assert.equal(cidades.length, 328);
  assert.equal(resumo.cidades, 250);
  assert.equal(resumo.cidadesRegionais, 78);
  assert.equal(resumo.eixos, 9);
  assert.equal(territorios.length, 18);
  assert.equal(new Set(cidades.map((c) => c.nome)).size, 328, 'cidades sem repetição');
  // P17.2 (D21 + D12 + D13): 100% das cidades principais e regionais fecham o critério sem desvio
  const d12 = reavaliarNiveisD12({ dataDir: path.join(root, 'src/data'), aplicar: false });
  assert.deepEqual(d12.promovidasPrincipal, [], 'Nenhuma cidade regional deve estar pendente de promoção');
  assert.deepEqual(d12.rebaixadasRegional, [], 'Nenhuma cidade principal deve descumprir D21 + D13');
  assert.deepEqual(d12.removidasRede, [], 'Nenhuma cidade da rede deve estar sem base suficiente');
  // Substituição aprovada (Decisão 1 / Frente 13 passos 13-14): zero campos legados papel/papeis/fase/f/faseLabel
  assert.equal(Object.hasOwn(redeParana, 'papeis'), false, 'rede-parana.json não deve manter chave legada papeis');
  assert.equal(cidades.filter((c) => Object.hasOwn(c, 'papel') || Object.hasOwn(c, 'fase')).length, 0, 'rede-parana.json sem papel/fase');
  assert.equal(eixosEscola.eixos.filter((e) => Object.hasOwn(e, 'fase')).length, 0, 'eixos-escola.json eixos sem fase');
  assert.equal(Object.values(eixosEscola.porCidade).flat().filter((t) => Object.hasOwn(t, 'f')).length, 0, 'porCidade sem campo legado f');
  assert.equal(acervoAcademico.destaques.filter((d) => Object.hasOwn(d, 'fase')).length, 0, 'acervo-academico destaques sem fase');
  assert.equal(regioes.filter((r) => Object.hasOwn(r, 'faseLabel')).length, 0, 'regioes.json sem faseLabel');
  assert.equal(cidades.filter((c) => c.noMapa).length, resumo.cidadesNoMapa);
  assert.ok(/^https:\/\/www\.turismo\.pr\.gov\.br\//.test(fonteTerritorios.url) && /10\.256\/2025/.test(fonteTerritorios.norma));
  const noTerritorio = territorios.flatMap((t) => t.cidadesDaRede);
  assert.equal(noTerritorio.length, 328, 'cada cidade aparece em um território só');
  for (const c of cidades) {
    assert.ok(c.eixo >= 1 && c.eixo <= 9, `eixo válido: ${c.nome}`);
    assert.ok(noTerritorio.includes(c.nome) && territorios.find((t) => t.nome === c.territorio)?.cidadesDaRede.includes(c.nome), `território coerente: ${c.nome}`);
    if (c.nome !== 'Londrina') {
      assert.ok(eixosEscola.porCidade[c.nome]?.length === c.trabalhos && c.trabalhos > 0, `acervo coerente: ${c.nome}`);
    }
  }
  const cidadesMapa = new Set(atrativos.map((a) => a.cidade));
  for (const c of cidades.filter((x) => x.noMapa)) assert.ok(cidadesMapa.has(c.nome), `cidade marcada no mapa tem lugares: ${c.nome}`);
  for (const e of eixosEscola.eixos) {
    for (const nome of [...e.cidades, ...(e.cidadesRede || [])]) {
      assert.ok(cidades.find((c) => c.nome === nome)?.eixo === e.numero, `eixo ${e.numero} coerente com a rede: ${nome}`);
    }
    if (e.regiaoId === null) {
      assert.equal(e.fundamental.passos.length + e.medio.passos.length, 0, `eixo ${e.numero} sem mapa não inventa sequência`);
    } else {
      assert.ok(regioes.some((r) => r.id === e.regiaoId), `eixo ${e.numero} aponta para região do mapa`);
    }
  }
});

test('dez aulas relacionam fotos, fontes, investigação e produção nos dois níveis escolares', () => {
  const aulas = lerJson('src/data/aulas.json');
  const caderno = fs.readFileSync(path.join(root, 'public', 'aulas-com-fotos.pdf'));
  assert.equal(caderno.subarray(0, 5).toString(), '%PDF-');
  assert.equal(aulas.length, 10);
  const ids = new Set();
  const fotos = new Set(fotosPayload.fotos.map((foto) => foto.id));
  for (const a of aulas) {
    assert.match(a.id, /^[a-z0-9-]+$/);
    assert.ok(!ids.has(a.id) && a.id !== 'livre');
    ids.add(a.id);
    assert.equal(a.fotos.length, 2);
    assert.notEqual(a.fotos[0], a.fotos[1]);
    for (const id of a.fotos) assert.ok(fotos.has(id), id);
    for (const campo of ['tema', 'titulo', 'contexto', 'ver', 'fundamental', 'medio', 'produto']) {
      assert.ok(a[campo]?.trim(), a.id + '/' + campo);
    }
    assert.notEqual(a.fundamental, a.medio);
    assert.ok(a.fontes.length >= 2);
    for (const f of a.fontes) {
      assert.ok(f.nome?.trim());
      assert.equal(new URL(f.url).protocol, 'https:');
      assert.doesNotMatch(f.url, /mail\.google|drive\.google|docs\.google/);
    }
  }
});

test('os nove eixos têm fotografia e roteiro, com as travessias de estudo sem navegação', () => {
  const porId = new Map(atrativos.map((a) => [a.id, a]));
  const representados = new Set(fotosPayload.fotos.map((f) => porId.get(f.espaco).regiao));
  const rotas = new Map(roteiros.map((r) => [r.id, r]));
  for (const e of eixosEscola.eixos) {
    assert.ok(representados.has(e.regiaoId), e.nome);
    assert.ok(e.rotasIds.length);
    assert.ok(e.rotasIds.every((id) => rotas.has(id)));
    assert.ok(e.rotasIds.some((id) => rotas.get(id).paradas.some((p) => porId.get(p).regiao === e.regiaoId)));
  }
  for (const id of ['caminhos-do-peabiru-leitura', 'noroeste-mata-e-rio', 'vale-ivai-terra-trabalho', 'conhecendo-o-parana']) {
    assert.equal(rotas.get(id).somenteLeitura, true);
  }
  assert.equal(rotas.get('conhecendo-o-parana').cidades.length, 8);
});

test('créditos, contagens e referências do acervo respeitam o estágio de revisão', () => {
  const itens = Object.values(eixosEscola.porCidade).flat();
  for (const chave of ['pronto', 'complementar', 'restricao', 'conferir']) {
    assert.equal(itens.filter((i) => i.s === chave).length, eixosEscola.resumoContagens[chave]);
  }
  assert.equal(itens.filter((i) => i.nc).length, acervoAcademico.totalUsoNaoComercial);
  assert.equal(itens.filter((i) => i.p === 'A').length, acervoAcademico.totalPrioridadeA);
  assert.ok(itens.every((i) => i.cr.trim()));
  assert.ok(itens.every((i) => i.s !== 'conferir' || !i.tx));
  assert.equal(atrativosDetalhes['jgv-complexo-matarazzo'].acessibilidadeFonte.includes('Jaguariaíva'), true);
});

test('Travessia tem capítulos identificáveis e todas as imagens levam a fichas', () => {
  const etapas = lerJson('src/data/travessia.json');
  const imagens = lerJson('src/data/fotos.json').fotos;
  const ids = new Set(lerJson('src/data/atrativos.json').map(a => a.id));
  assert.equal(new Set(etapas.map(e => e.slug)).size, etapas.length);
  for (const e of etapas) {
    assert.match(e.slug, /^[a-z0-9-]+$/);
    assert.ok(e.ponto >= 0 && e.ponto <= 100 && e.texto && e.assunto);
    if (e.outra) assert.ok(e.antes && e.depois && e.reverso && e.foto !== e.outra);
    for (const id of [e.foto, e.outra].filter(Boolean)) {
      const f = imagens.find(foto => foto.id === id);
      assert.ok(f && f.autor && f.licenca && ids.has(f.espaco), id);
    }
  }
});

test('As correspondências Paraná e Londrina têm destinos únicos', () => {
  const pares = Object.entries(lerJson('src/data/atlas-irmaos.json'));
  assert.ok(pares.length >= 12);
  assert.equal(new Set(pares.map(([,id]) => id)).size, pares.length);
  const lugares = lerJson('src/data/atrativos.json');
  for (const [estado,cidade] of pares) {
    assert.match(estado, /^lnd-[a-z0-9-]+$/);
    assert.match(cidade, /^[a-z0-9-]+$/);
    assert.equal(lugares.find(a => a.id === estado)?.linkTeAmoLondrina, 'https://ncs.org.br/te-amo-londrina/?lugar=' + cidade);
  }
});

test('Minha cidade inclui as 399 opções do IBGE e todas as cidades com ficha', () => {
  const cidades = lerJson('src/data/municipios.json');
  assert.equal(new Set(cidades.map(m => m.id)).size, 399);
  const nomes = new Set(cidades.map(m => m.nome));
  assert.equal(nomes.size, 399);
  assert.equal(cidades.length, 399);
  for (const m of cidades) {
    assert.match(String(m.id), /^41\d{5}$/);
    assert.ok(m.imediata && m.intermediaria);
  }
  assert.equal(cidades.find(m => m.id === 4113700)?.nome, 'Londrina');
  for (const a of lerJson('src/data/atrativos.json')) assert.ok(nomes.has(a.cidade), a.cidade);
  const aulas = new Set(lerJson('src/data/aulas.json').map(a => a.id));
  for (const e of lerJson('src/data/travessia.json')) assert.ok(e.aula === 'livre' || aulas.has(e.aula));
});

test('Dois olhares conserva a autoria e o endereço das imagens entre os atlas', () => {
  const olhares = lerJson('src/data/olhares.json');
  const porId = new Map(lerJson('src/data/fotos.json').fotos.map(f => [f.id, f]));
  assert.equal(new Set(olhares.map(e => e.slug)).size, olhares.length);
  assert.ok(olhares.length >= 8);
  for (const ensaio of olhares) {
    assert.equal(ensaio.imagens.length, 2);
    assert.ok(ensaio.titulo && ensaio.pergunta);
    const local = ensaio.imagens[0];
    const ficha = porId.get(local.id);
    assert.ok(ficha, local.id);
    for (const campo of ['espaco','arquivo','legenda','autor','dataTexto','licenca','licencaUrl','origem','alterada']) {
      assert.equal(local[campo], ficha[campo], local.id + ' ' + campo);
    }
    for (const f of ensaio.imagens) {
      assert.match(f.arquivo, /^fotos\/[\w.-]+\.webp$/);
      assert.match(f.origem, /^https:\/\//);
    }
  }
});
