// Testes do pacote de leitura humana e trava pré-DOI (Plano 17, P17.8).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { cidadeSlug } from '../scripts/bussola.mjs';
import { parseCsvObjetos, wilsonIc95, cohenKappa, validarTravaPreDoi } from '../scripts/avaliar-leitura-humana.mjs';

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
