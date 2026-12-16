import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { carregarTraducoes, gerarPaginasIdiomas, hashCamposTexto } from '../scripts/idiomas.mjs';
import { formatarFonteFotos, resumirFotosPorOrigem } from '../src/lib/resumoFotos.ts';

const PROIBIDAS_3_IDIOMAS =
  /\b(auditoria|auditad[oa]s?|certifica[çc][ãa]o\s+de\s+conformidade|assegura[çc][ãa]o\s+independente|verificad[oa]s?|cidade-dormit[óo]rio|audit|audited|auditing|compliance\s+certification|independent\s+assurance|verified|dormitory\s+town|bedroom\s+community|auditor[íi]a|certificaci[óo]n\s+de\s+conformidad|aseguramiento\s+independiente|ciudad\s+dormitorio)\b/i;

test('Frente 05: toda ficha de fichas-traduzir.csv tem traduções EN e ES completas com hashOriginal sincronizado', () => {
  const csv = readFileSync('docs/planejamento/dados/fichas-traduzir.csv', 'utf8').trim().split(/\r?\n/).slice(1);
  assert.equal(csv.length, 40, `Esperado 40 fichas prioritárias, obtido ${csv.length}`);

  const atrativos = new Map(JSON.parse(readFileSync('src/data/atrativos.json', 'utf8')).map((a) => [a.id, a]));
  const detalhes = JSON.parse(readFileSync('src/data/atrativos-detalhes.json', 'utf8'));
  const { atrativosEn, atrativosEs } = carregarTraducoes();
  const camposObr = ['nome', 'resumo', 'porQueVisitar', 'voceSabia', 'dicaPratica', 'horarios'];

  for (const linha of csv) {
    const id = linha.split(',')[0].trim();
    const a = atrativos.get(id);
    const d = detalhes[id];
    assert.ok(a && d, `Ficha inexistente em atrativos.json: ${id}`);

    const hashEsperado = hashCamposTexto({
      nome: a.nome,
      resumo: a.resumo,
      porQueVisitar: d.porQueVisitar || '',
      voceSabia: d.voceSabia || '',
      dicaPratica: d.dicaPratica || '',
      horarios: a.horarios || '',
    });

    for (const [lang, mapa] of [['en', atrativosEn], ['es', atrativosEs]]) {
      const tr = mapa[id];
      assert.ok(tr, `Tradução ${lang} ausente para ${id}`);
      assert.equal(tr.hashOriginal, hashEsperado, `Texto PT de ${id} mudou após tradução ${lang} (atualize src/data/i18n/atrativos.${lang}.json)`);
      for (const c of camposObr) {
        assert.ok(typeof tr[c] === 'string' && tr[c].trim().length > 0, `Campo ${c} vazio em ${lang}/${id}`);
        assert.ok(!PROIBIDAS_3_IDIOMAS.test(tr[c]), `Palavra proibida (Regra 8) em ${lang}/${id}.${c}: ${tr[c]}`);
      }
    }
  }
});

test('Frente 05: as 14 rotas estaduais têm traduções EN e ES completas, hashOriginal sincronizado e zero termos proibidos', () => {
  const roteiros = new Map(JSON.parse(readFileSync('src/data/roteiros.json', 'utf8')).map((r) => [r.id, r]));
  const passeios = new Map(JSON.parse(readFileSync('src/data/passeios.json', 'utf8')).map((p) => [p.id, p]));
  const { roteirosEn, roteirosEs } = carregarTraducoes();
  const ids = Object.keys(roteirosEn);
  assert.equal(ids.length, 14, `Esperado 14 rotas estaduais traduzidas, obtido ${ids.length}`);

  const camposObr = ['nome', 'subtitulo', 'descricao', 'tituloPasseio', 'convite', 'pergunta'];
  for (const id of ids) {
    const r = roteiros.get(id);
    const p = passeios.get(id);
    assert.ok(r && p, `Rota inexistente: ${id}`);
    const hashEsperado = hashCamposTexto({
      nome: r.nome,
      subtitulo: r.subtitulo,
      descricao: r.descricao,
      tituloPasseio: p.titulo,
      convite: p.convite,
      pergunta: p.pergunta,
    });
    for (const [lang, mapa] of [['en', roteirosEn], ['es', roteirosEs]]) {
      const tr = mapa[id];
      assert.ok(tr, `Rota ${id} ausente em ${lang}`);
      assert.equal(tr.hashOriginal, hashEsperado, `Texto PT da rota ${id} mudou após tradução ${lang}`);
      for (const c of camposObr) {
        assert.ok(typeof tr[c] === 'string' && tr[c].trim().length > 0, `Campo ${c} vazio em ${lang}/roteiro/${id}`);
        assert.ok(!PROIBIDAS_3_IDIOMAS.test(tr[c]), `Palavra proibida (Regra 8) em ${lang}/roteiro/${id}.${c}`);
        assert.ok(!/\b(Phase|Fase)\s+[1-4]\b/i.test(tr[c]), `Narrativa de fases em ${lang}/roteiro/${id}.${c}`);
      }
    }
  }
});

test('Lapidação PR-L8: 100% das paradas das 14 rotas estaduais possuem tradução EN e ES sincronizada', () => {
  const atrativos = new Map(JSON.parse(readFileSync('src/data/atrativos.json', 'utf8')).map((a) => [a.id, a]));
  const roteiros = new Map(JSON.parse(readFileSync('src/data/roteiros.json', 'utf8')).map((r) => [r.id, r]));
  const { atrativosEn, atrativosEs, roteirosEn, paradasEn, paradasEs } = carregarTraducoes();
  for (const rid of Object.keys(roteirosEn)) {
    const r = roteiros.get(rid);
    for (const pid of r.paradas) {
      const a = atrativos.get(pid);
      assert.ok(a, `Parada inexistente: ${pid}`);
      const hashEsperado = hashCamposTexto({ nome: a.nome, resumo: a.resumo });
      for (const [lang, mapaAtr, mapaPar] of [
        ['en', atrativosEn, paradasEn],
        ['es', atrativosEs, paradasEs],
      ]) {
        if (mapaAtr[pid]) continue;
        const tr = mapaPar[pid];
        assert.ok(tr, `Parada ${pid} (rota ${rid}) sem tradução ${lang}`);
        assert.equal(tr.hashOriginal, hashEsperado, `Texto PT da parada ${pid} mudou após tradução ${lang}`);
        assert.ok(tr.nome.trim() && tr.resumo.trim(), `Campos vazios em paradas.${lang}.json/${pid}`);
        assert.ok(!PROIBIDAS_3_IDIOMAS.test(`${tr.nome} ${tr.resumo}`), `Palavra proibida (Regra 8) em paradas.${lang}/${pid}`);
      }
    }
  }
});

test('H7: gerarPaginasIdiomas gera EN/ES isolado com og:locale, título único e Regra 7 em modoLeitura', async () => {
  const ler = (n) => JSON.parse(readFileSync(`src/data/${n}.json`, 'utf8'));
  const h = (s) =>
    String(s ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const atrativos = ler('atrativos');
  const fotosLista = ler('fotos').fotos;
  const lugares = new Map(atrativos.map((a) => [a.id, a]));
  const fotos = new Map(fotosLista.map((f) => [f.id, f]));

  // Ficha sintética de modoLeitura traduzida para validar o ramo ético em EN e ES
  const leituraReal = atrativos.find((a) => a.modoLeitura);
  assert.ok(leituraReal, 'Deve existir ao menos um lugar modoLeitura em atrativos.json');
  const rotaComLeitura = ler('roteiros').find((r) => r.somenteLeitura || r.paradas.some((pid) => lugares.get(pid)?.modoLeitura));
  assert.ok(rotaComLeitura, 'Deve existir ao menos uma rota somente leitura');

  const trAtr = {
    [leituraReal.id]: {
      nome: 'Protected Study Territory',
      resumo: 'Educational reading record without public visiting coordinates or directions.',
      porQueVisitar: 'Reading context for classrooms across Paraná.',
      voceSabia: 'Protected community context documented in public records.',
      dicaPratica: 'Reading only; do not drive to community land.',
      horarios: 'Reading only',
      hashOriginal: 'sintetico',
    },
  };
  const trRot = {
    [rotaComLeitura.id]: {
      nome: 'Reading Route',
      subtitulo: 'Educational itinerary',
      descricao: 'Study route without GPS navigation.',
      tituloPasseio: 'Study Journey',
      convite: 'Read the territorial context carefully.',
      pergunta: 'What traces connect these landscapes?',
      hashOriginal: 'sintetico',
    },
  };

  const modelo = `<!DOCTYPE html><html lang="pt-BR"><head><title>Te Amo Paraná</title><meta name="description" content="" /><meta property="og:description" content="" /><meta name="twitter:description" content="" /><meta property="og:title" content="" /><meta name="twitter:title" content="" /><meta property="og:type" content="" /><meta property="og:locale" content="pt_BR" /><meta property="og:url" content="" /><meta property="og:image:alt" content="" /><meta name="twitter:image:alt" content="" /><link rel="canonical" href="https://ncs.org.br/te-amo-parana/" /><link rel="alternate" hreflang="pt-BR" href="https://ncs.org.br/te-amo-parana/" /></head><body></body></html>`;

  const tmp = mkdtempSync(path.join(tmpdir(), 'te-amo-i18n-'));
  try {
    const indexaveis = new Set();
    const links = new Set();
    const res = await gerarPaginasIdiomas({
      ler,
      h,
      fotos,
      lugares,
      modelo,
      indexaveis,
      links,
      outDir: tmp,
      traducoes: {
        atrativosEn: trAtr,
        atrativosEs: trAtr,
        roteirosEn: trRot,
        roteirosEs: trRot,
        caminhosTraduzidos: new Set(['/', '/sobre/', `/lugar/${leituraReal.id}/`, `/passeios/${rotaComLeitura.id}/`]),
      },
    });
    const totalRotas = ler('roteiros').length;
    assert.equal(res.totalGeradas, 2 * (2 + 1 + totalRotas));

    for (const [lang, locale, marcadorPendente] of [
      ['en', 'en_US', 'translation pending'],
      ['es', 'es_ES', 'traducción pendiente'],
    ]) {
      const homeHtml = readFileSync(path.join(tmp, lang, 'index.html'), 'utf8');
      assert.ok(homeHtml.includes(marcadorPendente), `Marcador "${marcadorPendente}" ausente em /${lang}/`);
      assert.ok(homeHtml.includes(`data-total-rotas="${totalRotas}"`), `Total de rotas ausente em /${lang}/`);
      assert.ok(homeHtml.includes(`data-total-lugares="${atrativos.length}"`), `Total de lugares ausente em /${lang}/`);

      const lugarHtml = readFileSync(path.join(tmp, lang, 'lugar', leituraReal.id, 'index.html'), 'utf8');
      assert.ok(lugarHtml.includes(`property="og:locale" content="${locale}"`), `og:locale ${locale} ausente`);
      assert.ok(!lugarHtml.includes('"GeoCoordinates"'), `Regra 7: GeoCoordinates vazou em /${lang}/lugar/${leituraReal.id}/`);
      assert.ok(!lugarHtml.includes('data-gps-cta'), `Regra 7: CTA GPS vazou em /${lang}/lugar/${leituraReal.id}/`);
      assert.ok(!lugarHtml.includes(leituraReal.endereco), `Regra 7: endereço restrito vazou em /${lang}/lugar/${leituraReal.id}/`);

      const rotaHtml = readFileSync(path.join(tmp, lang, 'passeios', rotaComLeitura.id, 'index.html'), 'utf8');
      assert.ok(
        rotaHtml.includes('Reading &amp; research route') || rotaHtml.includes('Ruta solo de lectura'),
        `Aviso modoLeitura ausente em /${lang}/passeios/${rotaComLeitura.id}/`,
      );
      const titulo = rotaHtml.match(/<title>([^<]+)<\/title>/)?.[1] || '';
      assert.equal((titulo.match(/Te Amo Paraná/g) || []).length, 1, `Marca duplicada no título: ${titulo}`);

      const rotaNaoTrad = ler('roteiros').find((r) => r.id !== rotaComLeitura.id);
      const rotaPendHtml = readFileSync(path.join(tmp, lang, 'passeios', rotaNaoTrad.id, 'index.html'), 'utf8');
      assert.ok(rotaPendHtml.includes(marcadorPendente), `Rota sem tradução /${lang}/passeios/${rotaNaoTrad.id}/ deve exibir "${marcadorPendente}"`);
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('P17.10: formatarFonteFotos conta exatamente o cadastro por origem e licença sem números escritos à mão', () => {
  const fotos = JSON.parse(readFileSync('src/data/fotos.json', 'utf8')).fotos;
  const resumo = resumirFotosPorOrigem(fotos);
  assert.equal(resumo.total, fotos.length);
  assert.equal(resumo.commons + resumo.outras, fotos.length);
  const somaGrupos = resumo.grupos.reduce((s, g) => s + g.total, 0);
  assert.equal(somaGrupos, fotos.length);
  const fmt = formatarFonteFotos(fotos);
  assert.ok(fmt.titulo.includes(`${fotos.length} fotografias WebP`));
  assert.ok(fmt.descricao.includes(`${resumo.commons} do Wikimedia Commons`));
  assert.ok(fmt.descricao.includes(`${resumo.outras} de outra origem`));
});
