// Testes dos scripts e evidências do Plano 17 (P17.1 sincronizar-conf, P17.2 CSV triagem, P17.3 candidatas, P17.4 preparo piloto).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseCsvObjetos } from '../scripts/avaliar-leitura-humana.mjs';
import { coletarConfirmacoesPorGrau, sincronizarConf } from '../scripts/sincronizar-conf.mjs';
import { montarCandidatasPiloto, renderizarMarkdownCandidatas, medirPalavrasPorFraseTexto } from '../scripts/gerar-candidatas-piloto.mjs';
import { gerarCsvsConferenciaPiloto, CABECALHO_CONFERENCIA_PILOTO, NOTA_CABECALHO_CANDIDATAS } from '../scripts/preparar-conferencia-piloto.mjs';
import { classificarAcessoFonte, coletarFontesMapa, parseCsvLine } from '../scripts/conferir-links.mjs';
import { cidadeSlug } from '../scripts/bussola.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

test('Plano 17 (P17.2): CSV triagem-p17-2-d13-02b-02c.csv tem 502 vínculos íntegros, ações válidas e zero Regra 8', () => {
  const csvPath = path.join(root, 'trabalho/qualidade/2026-12-16/triagem-p17-2-d13-02b-02c.csv');
  assert.ok(fs.existsSync(csvPath), 'CSV consolidado de triagem P17.2 ausente');
  const raw = fs.readFileSync(csvPath, 'utf8');
  assert.doesNotMatch(
    raw,
    /\b(auditori[ao]s?|auditad[ao]s?|verificad[oa]s?|cidade-dormit[óo]rio)\b|certifica[çc][ãa]o\s+de\s+conformidade|assegura[çc][ãa]o\s+independente/i,
    'Regra 8 violada em triagem-p17-2-d13-02b-02c.csv',
  );
  const rows = parseCsvObjetos(raw);
  assert.equal(rows.length, 502, `Esperados 502 vínculos triados, encontrados ${rows.length}`);
  const acoesValidas = new Set([
    'manter',
    'manter_regional',
    'manter_nao_pronto',
    'pertinencia_para_coleta',
    'escopo_para_regiao',
    'rebaixar_conferir',
  ]);
  const chaves = new Set();
  for (const r of rows) {
    const k = `${r.municipio}||${r.indice}`;
    assert.ok(!chaves.has(k), `Duplicata em triagem-p17-2: ${k}`);
    chaves.add(k);
    assert.ok(acoesValidas.has(r.acao), `Ação inválida (${k}): ${r.acao}`);
    assert.ok(r.motivo && r.motivo.length >= 10, `Motivo ausente em ${k}`);
  }
});

test('Plano 17 (P17.1): sincronizar-conf mapeia CSVs leitura-claude na main sem marcar humano', () => {
  const { claudeSet, humanoSet } = coletarConfirmacoesPorGrau({
    qualidadeDir: path.join(root, 'trabalho/qualidade'),
    leituraHumanaDir: path.join(root, 'docs/leitura-humana'),
  });
  assert.ok(claudeSet.size >= 7, `Esperadas >= 7 fichas confirmadas pelo Claude na main, encontradas ${claudeSet.size}`);
  assert.equal(humanoSet.size, 0, 'Nenhuma ficha pode receber humano antes da leitura humana existir');

  const dry = sincronizarConf({
    dataDir: path.join(root, 'src/data'),
    qualidadeDir: path.join(root, 'trabalho/qualidade'),
    leituraHumanaDir: path.join(root, 'docs/leitura-humana'),
    aplicar: false,
  });
  assert.equal(dry.contagem.humano, 0);
  assert.ok(dry.contagem.claude >= 7);
});

test('Plano 17 (P17.3 e P17.4): gerar-candidatas-piloto lista até 15 cidades D21 sem escolher e preparar-conferencia-piloto gera CSV completo', () => {
  const cands = montarCandidatasPiloto({ dataDir: path.join(root, 'src/data'), limite: 15 });
  assert.ok(cands.length > 0 && cands.length <= 15);
  assert.equal(cands[0].nre, 'Londrina', 'NRE Londrina deve ter prioridade no topo da lista');
  for (const c of cands) {
    assert.ok(c.pesquisasPropriasLugar >= 2, `Candidata ${c.municipio} viola D21 (< 2 pesquisas lugar)`);
  }
  const md = renderizarMarkdownCandidatas(cands, { dataIso: '2026-12-16' });
  assert.match(md, /não escolhe/i, 'Documento de candidatas deve explicitar que a escolha é do Guilherme (Regra 23)');
  assert.equal(medirPalavrasPorFraseTexto('Frase curta um. Frase curta dois.').media, 3);

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'te-amo-pr-p174-'));
  try {
    const res = gerarCsvsConferenciaPiloto({
      cidades: ['Rolândia'],
      dataDir: path.join(root, 'src/data'),
      outDir: tmp,
    });
    assert.equal(res.length, 1);
    assert.ok(res[0].itens >= 10, `Rolândia deve listar pesquisas, lugares, festas e leitura (obtido ${res[0].itens})`);
    const txt = fs.readFileSync(res[0].arquivo, 'utf8');
    assert.ok(txt.startsWith(CABECALHO_CONFERENCIA_PILOTO.join(',')), 'Cabeçalho Regra 25/P17.4 deve bater exatamente');
    const rows = parseCsvObjetos(txt);
    const tipos = new Set(rows.map((r) => r.tipo_item));
    assert.ok(tipos.has('pesquisa') && tipos.has('lugar') && tipos.has('leitura'), 'CSV de P17.4 deve cobrir pesquisas, lugares e leitura');
    assert.ok(rows.every((r) => r.veredito === ''), 'Campos de veredito devem nascer em branco para o Claude');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('Plano 17 (P17.6): roteiro foca 6º ao 9º ano (História/Geografia) e protocolo fixa 4 metas no Modo A', () => {
  const roteiro = fs.readFileSync(path.join(root, 'docs/piloto/roteiro-aula-50min.md'), 'utf8');
  const protocolo = fs.readFileSync(path.join(root, 'docs/piloto/protocolo.md'), 'utf8');
  const ficha = fs.readFileSync(path.join(root, 'docs/piloto/ficha-observacao-professor.md'), 'utf8');
  assert.match(roteiro, /6º ao 9º ano/i);
  assert.match(roteiro, /Hist[oó]ria.*Geografia/i);
  assert.match(roteiro, /Adapta[çc][õo]es futuras/i);
  assert.match(protocolo, /M1.*M2.*M3.*M4/s, 'protocolo.md deve fixar as 4 metas M1..M4');
  assert.match(protocolo, /fevereiro de 2027/i);
  assert.match(protocolo, /Modo A/i);
  assert.match(protocolo, /inclusive quando alguma meta/i);
  assert.match(ficha, /M1.*M2.*M3.*M4/s, 'ficha do professor deve coletar objetivamente as 4 metas M1..M4');
});

test('Plano 18 (P18.1): kit de candidatas reproduzível, CSVs em branco com aviso e mapa de fontes 100%', () => {
  // 1. Classificação de acesso às fontes
  assert.equal(classificarAcessoFonte({ status: 200, redirected: false }), 'abre');
  assert.equal(classificarAcessoFonte({ status: 200, redirected: true, urlOriginal: 'https://a.edu/1', urlFinal: 'https://a.edu/2' }), 'redireciona');
  assert.equal(classificarAcessoFonte({ status: 403 }), 'barreira');
  assert.equal(classificarAcessoFonte({ status: 200, amostraCorpo: '<html>Making sure you are not a bot — Anubis</html>' }), 'barreira');
  assert.equal(classificarAcessoFonte({ status: 404 }), 'quebrado');
  assert.equal(classificarAcessoFonte({ status: 0, erro: 'getaddrinfo ENOTFOUND x.invalid' }), 'quebrado');

  // 2. Mapa das fontes cobre 100% das URLs dos 4 arquivos de dados
  const esperadas = coletarFontesMapa(path.join(root, 'src/data'));
  const csvMapaPath = path.join(root, 'trabalho/qualidade/2026-12-16/fontes-acesso.csv');
  assert.ok(fs.existsSync(csvMapaPath), 'trabalho/qualidade/2026-12-16/fontes-acesso.csv ausente');
  const linhasMapa = fs.readFileSync(csvMapaPath, 'utf8').replace(/\r/g, '').split('\n').filter((l) => l.trim());
  assert.equal(linhasMapa[0], 'url,cidades,status,classe,data');
  const classesValidas = new Set(['abre', 'barreira', 'quebrado', 'redireciona']);
  const urlsNoCsv = new Set();
  for (const l of linhasMapa.slice(1)) {
    const [url, , , classe] = parseCsvLine(l);
    assert.ok(classesValidas.has(classe), `Classe inválida em fontes-acesso.csv: ${classe} (${url})`);
    urlsNoCsv.add(url);
  }
  for (const u of esperadas.keys()) {
    assert.ok(urlsNoCsv.has(u), `URL ausente em fontes-acesso.csv: ${u}`);
  }

  // 3. docs/piloto/cidades-candidatas.md reproduzível e sem afirmar escolha (Regra 23)
  const candPath = path.join(root, 'docs/piloto/cidades-candidatas.md');
  assert.ok(fs.existsSync(candPath), 'docs/piloto/cidades-candidatas.md ausente');
  const candAtual = fs.readFileSync(candPath, 'utf8');
  const dataDoc = candAtual.match(/em (\d{4}-\d{2}-\d{2})\./)?.[1] || '2026-12-16';
  const cands = montarCandidatasPiloto({ dataDir: path.join(root, 'src/data'), limite: 15, fontesAcessoPath: csvMapaPath });
  const candEsperado = renderizarMarkdownCandidatas(cands, { dataIso: dataDoc });
  assert.equal(candAtual, candEsperado, 'docs/piloto/cidades-candidatas.md diverge da saída de scripts/gerar-candidatas-piloto.mjs');
  assert.doesNotMatch(candAtual, /\bescolhida(s)?\b/i, 'cidades-candidatas.md não pode chamar candidata de escolhida (Regra 23)');

  // 4. 1 CSV em branco por candidata em trabalho/piloto/candidatas/ com aviso de escolha do Guilherme
  for (const c of cands) {
    const arq = path.join(root, 'trabalho/piloto/candidatas', `piloto-${cidadeSlug(c.municipio)}.csv`);
    assert.ok(fs.existsSync(arq), `CSV em branco ausente para candidata ${c.municipio}: ${arq}`);
    const txt = fs.readFileSync(arq, 'utf8');
    const linhas = txt.replace(/\r/g, '').split('\n').filter((l) => l.trim());
    assert.equal(linhas[0], NOTA_CABECALHO_CANDIDATAS, `Cabeçalho de espera ausente em ${arq}`);
    assert.equal(linhas[1], CABECALHO_CONFERENCIA_PILOTO.join(','), `Cabeçalho CSV inválido em ${arq}`);
    assert.ok(linhas.length >= 4, `CSV da candidata ${c.municipio} deve conter pesquisas e leitura`);
  }
});
