// Testes do pacote de leitura humana e trava pré-DOI (Plano 17, P17.8).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { cidadeSlug } from '../scripts/bussola.mjs';
import { parseCsvObjetos, wilsonIc95, cohenKappa, validarTravaPreDoi, avaliarLeituraHumana } from '../scripts/avaliar-leitura-humana.mjs';
import { gerarCadernoMarkdown, gerarCadernoHtml } from '../scripts/gerar-caderno-leitura-humana.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

test('P17.8: amostra-60-fichas, reservas e suplemento-10-barreiras têm URLs municipais válidas (zero undefined)', () => {
  const municipios = new Set(JSON.parse(fs.readFileSync(path.join(root, 'src/data/municipios.json'), 'utf8')).map((m) => m.nome));

  const conferirArquivo = (rel, esperado) => {
    const full = path.join(root, rel);
    assert.ok(fs.existsSync(full), `Arquivo ausente: ${rel}`);
    const txt = fs.readFileSync(full, 'utf8');
    assert.ok(!txt.includes('cidade/undefined'), `Bug cidade/undefined encontrado em ${rel}`);
    const rows = parseCsvObjetos(txt);
    assert.equal(rows.length, esperado, `Esperadas ${esperado} linhas em ${rel}, encontradas ${rows.length}`);
    for (const r of rows) {
      assert.ok(municipios.has(r.cidade), `Município desconhecido em ${rel}: ${r.cidade}`);
      const urlEsperada = `https://ncs.org.br/te-amo-parana/cidade/${cidadeSlug(r.cidade)}/`;
      assert.equal(r.pagina_site, urlEsperada, `URL municipal incorreta em ${rel} (${r.id_amostra}): ${r.pagina_site}`);
      assert.match(r.fonte, /^https:\/\//, `Fonte inválida em ${rel} (${r.id_amostra}): ${r.fonte}`);
    }
  };

  conferirArquivo('docs/leitura-humana/amostra-60-fichas.csv', 60);
  conferirArquivo('docs/leitura-humana/reservas-substituicao.csv', 18);
  conferirArquivo('docs/leitura-humana/suplemento-10-barreiras.csv', 10);

  const readme = fs.readFileSync(path.join(root, 'docs/leitura-humana/README.md'), 'utf8');
  assert.match(readme, /vi[eé]s de sele[çc][aã]o/i, 'README da leitura humana deve registrar a nota sobre viés de seleção (A8)');
  assert.match(readme, /suplemento-10-barreiras\.csv/, 'README da leitura humana deve apontar o suplemento de 10 fichas com barreira');
});

test('P17.8: cálculo de IC 95% (Wilson), kappa de Cohen e trava pré-DOI no release-zenodo.yml', () => {
  const w0 = wilsonIc95(0, 60);
  assert.equal(w0.taxa, 0);
  assert.equal(w0.ic95Inferior, 0);
  assert.ok(w0.ic95Superior > 0.059 && w0.ic95Superior < 0.062, `Wilson 0/60 esperado ~0.0602, obtido ${w0.ic95Superior}`);

  const w3 = wilsonIc95(3, 60);
  assert.equal(w3.taxa, 0.05);
  assert.ok(w3.ic95Inferior > 0.016 && w3.ic95Inferior < 0.018);
  assert.ok(w3.ic95Superior > 0.135 && w3.ic95Superior < 0.139);

  const w0_100 = wilsonIc95(0, 100);
  assert.ok(w0_100.ic95Superior < 0.05, 'Wilson 0/100 deve ficar abaixo do teto de 5%');

  const kPerfeito = cohenKappa([
    { humano: 'confere', claude: 'confere' },
    { humano: 'confere', claude: 'confere' },
    { humano: 'erro', claude: 'erro' },
    { humano: 'erro', claude: 'erro' },
  ]);
  assert.equal(kPerfeito.concordanciaBruta, 1);
  assert.equal(kPerfeito.kappa, 1);

  const kParcial = cohenKappa([
    { humano: 'confere', claude: 'confere' },
    { humano: 'confere', claude: 'confere' },
    { humano: 'confere', claude: 'erro' },
    { humano: 'erro', claude: 'erro' },
  ]);
  assert.equal(kParcial.concordanciaBruta, 0.75);
  assert.equal(kParcial.kappa, 0.5);

  assert.equal(cohenKappa([]).kappa, null);

  // Testa trava pré-DOI
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'te-amo-pr-p178-'));
  try {
    const fAusente = path.join(tmpDir, 'nao-existe.json');
    assert.equal(validarTravaPreDoi(fAusente).ok, false, 'Deve bloquear DOI sem resultado registrado');

    const fAlto = path.join(tmpDir, 'alto.json');
    fs.writeFileSync(fAlto, JSON.stringify({ principal: { nLidas: 60, ic95Superior: 0.137 }, rodadaCorretivaConcluida: false }));
    assert.equal(validarTravaPreDoi(fAlto).ok, false, 'Deve bloquear DOI quando IC 95% superior > 5% sem rodada corretiva');

    const fCorrigido = path.join(tmpDir, 'corrigido.json');
    fs.writeFileSync(fCorrigido, JSON.stringify({ principal: { nLidas: 60, ic95Superior: 0.137 }, rodadaCorretivaConcluida: true }));
    assert.equal(validarTravaPreDoi(fCorrigido).ok, true, 'Deve liberar DOI após rodada corretiva registrada');

    const fBaixo = path.join(tmpDir, 'baixo.json');
    fs.writeFileSync(fBaixo, JSON.stringify({ principal: { nLidas: 80, ic95Superior: 0.045 }, rodadaCorretivaConcluida: false }));
    assert.equal(validarTravaPreDoi(fBaixo).ok, true, 'Deve liberar DOI quando IC 95% superior <= 5%');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  const wfZenodo = fs.readFileSync(path.join(root, '.github/workflows/release-zenodo.yml'), 'utf8');
  assert.match(wfZenodo, /avaliar-leitura-humana\.mjs --checar-trava-doi/, 'release-zenodo.yml deve executar a trava pré-DOI (P17.8)');
});

test('Plano 18 (P18.4): caderno.md e caderno.html são gerados por script, imprimíveis (1 ficha/página) e sem termos proibidos', () => {
  const mdAtual = fs.readFileSync(path.join(root, 'docs/leitura-humana/caderno.md'), 'utf8');
  const htmlAtual = fs.readFileSync(path.join(root, 'docs/leitura-humana/caderno.html'), 'utf8');

  // Reprodutibilidade 1:1 com o gerador versionado
  assert.equal(mdAtual, gerarCadernoMarkdown({ baseDir: path.join(root, 'docs/leitura-humana') }), 'docs/leitura-humana/caderno.md fora de sincronia com gerar-caderno-leitura-humana.mjs');
  assert.equal(htmlAtual, gerarCadernoHtml({ baseDir: path.join(root, 'docs/leitura-humana') }), 'docs/leitura-humana/caderno.html fora de sincronia com gerar-caderno-leitura-humana.mjs');

  // Todas as 88 fichas (60 + 10 + 18), 1 ficha por página em @media print, links e campos de marcação
  const nArtigos = (htmlAtual.match(/class="ficha-pagina"/g) || []).length;
  assert.equal(nArtigos, 88, `Esperadas 88 fichas (60+10+18) em caderno.html, encontradas ${nArtigos}`);
  assert.ok(htmlAtual.includes('@media print') && htmlAtual.includes('page-break-before: always'), 'caderno.html deve quebrar 1 ficha por página na impressão');
  assert.ok(!/<script\b/i.test(htmlAtual) && !/\son[a-z]+\s*=/i.test(htmlAtual), 'caderno.html não deve ter JavaScript ou handlers inline');
  assert.ok(!/cdn\.|fonts\.googleapis|unpkg\.com/i.test(htmlAtual), 'caderno.html deve funcionar 100% offline sem CDN externa');
  assert.ok(mdAtual.includes('LH-01') && mdAtual.includes('LH-60') && mdAtual.includes('viés de seleção'), 'caderno.md incompleto');
  assert.ok(htmlAtual.includes('LH-01') && htmlAtual.includes('LH-60') && htmlAtual.includes('viés de seleção'), 'caderno.html incompleto');

  // Regra 8: zero termos proibidos no pacote completo
  const PROIBIDA = /\b(?:auditori\w*|auditad\w*|verificad\w*|cidade-dormit[oó]rio)\b|certifica[çc][ãa]o de conformidade|assegura[çc][ãa]o independente/i;
  for (const rel of [
    'docs/leitura-humana/README.md',
    'docs/leitura-humana/roteiro-leitura-humana.md',
    'docs/leitura-humana/caderno.md',
    'docs/leitura-humana/caderno.html',
  ]) {
    const txt = fs.readFileSync(path.join(root, rel), 'utf8');
    assert.doesNotMatch(txt, PROIBIDA, `Regra 8 violada em ${rel}`);
  }
});

test('Plano 18 (P18.4): ensaio estatístico com planilha fictícia fora de docs/leitura-humana/ e zero vazamento de dados fictícios', () => {
  const amostraFicticia = path.join(root, 'tests/fixtures/ensaio-ficticio-leitura-humana-amostra.csv');
  const suplementoFicticio = path.join(root, 'tests/fixtures/ensaio-ficticio-leitura-humana-suplemento.csv');
  const claudeFicticioDir = path.join(root, 'tests/fixtures/ensaio-ficticio-leitura-claude');

  const res = avaliarLeituraHumana({
    amostraPath: amostraFicticia,
    suplementoPath: suplementoFicticio,
    qualidadeDir: claudeFicticioDir,
  });

  // Taxas exatas e IC 95% de Wilson
  assert.equal(res.principal.nLidas, 60);
  assert.equal(res.principal.confere, 57);
  assert.equal(res.principal.corrigir, 2);
  assert.equal(res.principal.retirar, 1);
  assert.equal(res.principal.erros, 3);
  assert.equal(res.principal.taxa, 0.05);
  assert.ok(res.principal.ic95Inferior > 0.017 && res.principal.ic95Inferior < 0.018);
  assert.ok(res.principal.ic95Superior > 0.136 && res.principal.ic95Superior < 0.138);

  assert.equal(res.suplementoBarreiras.nLidas, 10);
  assert.equal(res.suplementoBarreiras.erros, 2);
  assert.equal(res.suplementoBarreiras.taxa, 0.2);

  assert.equal(res.combinado.nLidas, 70);
  assert.equal(res.combinado.erros, 5);
  assert.equal(res.combinado.taxa, Number((5 / 70).toFixed(6)));
  assert.equal(res.exigeRodadaCorretiva, true, 'IC 95% superior > 5% deve acionar rodada corretiva obrigatória');

  // Concordância bruta e kappa de Cohen exatos nas 10 sobrepostas (7 cc, 0 ce, 1 ec, 2 ee -> po=0.9, pe=0.62, kappa=0.7368)
  assert.equal(res.principal.concordanciaClaude.nSobrepostas, 10);
  assert.equal(res.principal.concordanciaClaude.concordanciaBruta, 0.9);
  assert.equal(res.principal.concordanciaClaude.kappa, 0.7368);
  assert.deepEqual(res.principal.concordanciaClaude.matriz, { cc: 7, ce: 0, ec: 1, ee: 2 });

  // Quebra por campo e por host
  assert.equal(res.principal.errosPorCampo.ano, 1);
  assert.equal(res.principal.errosPorCampo.pertinencia, 1);
  assert.equal(res.principal.errosPorCampo.resumo, 1);
  assert.equal(res.principal.errosPorHost['repo-a.ficticio.example'], 2);
  assert.equal(res.principal.errosPorHost['repo-b.ficticio.example'], 1);
  assert.equal(res.suplementoBarreiras.errosPorCampo.autoria, 2);

  // Nenhum dado fictício pode vazar em src/, docs/artigo/ ou docs/leitura-humana/
  const RE_FICTICIO = /ENSAIO-FICTICIO|ensaio-ficticio|ficticio\.example|\bFICT-\d/i;
  const varrerDir = (relDir) => {
    const abs = path.join(root, relDir);
    if (!fs.existsSync(abs)) return;
    for (const ent of fs.readdirSync(abs, { withFileTypes: true })) {
      const full = path.join(abs, ent.name);
      if (ent.isDirectory()) varrerDir(path.relative(root, full));
      else if (/\.(md|html|csv|json|ts|mjs|js|css)$/i.test(ent.name)) {
        const txt = fs.readFileSync(full, 'utf8');
        assert.doesNotMatch(txt, RE_FICTICIO, `Dado fictício vazou em ${path.relative(root, full)}`);
      }
    }
  };
  varrerDir('src');
  varrerDir('docs/artigo');
  varrerDir('docs/leitura-humana');
  assert.equal(
    fs.existsSync(path.join(root, 'docs/leitura-humana/resultado-leitura-humana.json')),
    false,
    'resultado-leitura-humana.json não deve existir antes da leitura humana real',
  );
});
