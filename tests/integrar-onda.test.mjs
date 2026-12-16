import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  TIPOS_OBRA,
  classificarNivelCidade,
  contarAcervo,
  integrarOnda,
  normalizarTrabalho,
  reavaliarNiveisD12,
} from '../scripts/onda/integrar.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function clonarDadosSemCidades(cidadesRemover) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'te-amo-integrar-'));
  const copiar = (nome) => JSON.parse(fs.readFileSync(path.join(root, 'src/data', nome), 'utf8'));

  const eixosEscola = copiar('eixos-escola.json');
  const redeParana = copiar('rede-parana.json');
  const leituras = copiar('leituras-cidades.json');
  const acervo = copiar('acervo-academico.json');
  const fichaEstudos = copiar('ficha-estudos.json');
  const municipios = copiar('municipios.json');

  const removerSet = new Set(cidadesRemover);
  const snapshot = {
    porCidade: {},
    rede: {},
    leituras: {},
    ficha: {},
    territorios: {},
    eixo: {},
  };

  for (const cid of cidadesRemover) {
    const existing = redeParana.cidades.find((c) => c.nome === cid);
    if (!existing) continue;
    snapshot.porCidade[cid] = eixosEscola.porCidade[cid];
    snapshot.rede[cid] = existing;
    snapshot.leituras[cid] = leituras[cid];
    snapshot.ficha[cid] = fichaEstudos[cid];
    snapshot.territorios[cid] = existing.territorio;
    snapshot.eixo[cid] = existing.eixo;

    delete eixosEscola.porCidade[cid];
    delete leituras[cid];
    delete fichaEstudos[cid];
  }

  redeParana.cidades = redeParana.cidades.filter((c) => !removerSet.has(c.nome));
  for (const t of redeParana.territorios) {
    t.cidadesDaRede = t.cidadesDaRede.filter((nome) => !removerSet.has(nome));
  }
  for (const e of eixosEscola.eixos) {
    if (Array.isArray(e.cidadesRede)) {
      e.cidadesRede = e.cidadesRede.filter((nome) => !removerSet.has(nome));
    }
  }

  const salvar = (nome, obj) => fs.writeFileSync(path.join(tmpDir, nome), JSON.stringify(obj, null, 2));
  salvar('eixos-escola.json', eixosEscola);
  salvar('rede-parana.json', redeParana);
  salvar('leituras-cidades.json', leituras);
  salvar('acervo-academico.json', acervo);
  salvar('ficha-estudos.json', fichaEstudos);
  salvar('municipios.json', municipios);

  return { tmpDir, snapshot };
}

test('integrar.mjs reproduz fielmente 3 cidades reais da onda 1 (Arapuã, Balsa Nova e Maripá)', () => {
  const cidades = ['Arapuã', 'Balsa Nova', 'Maripá'];
  const { tmpDir, snapshot } = clonarDadosSemCidades(cidades);
  try {
    const entradas = cidades.map((c) => ({
      cidade: c,
      eixo: snapshot.eixo[c],
      territorio: snapshot.territorios[c],
    }));
    const saidasAgentes = cidades.map((c) => ({
      cidade: c,
      leitura_cidade: typeof snapshot.leituras[c] === 'string' ? snapshot.leituras[c] : snapshot.leituras[c].texto,
      pergunta_estudo: typeof snapshot.leituras[c] === 'object' ? snapshot.leituras[c].pergunta : undefined,
      territorio_conferido: snapshot.territorios[c],
      trabalhos: snapshot.porCidade[c],
      pendencias: [],
    }));

    const geradosPath = path.join(tmpDir, 'gerados.json');
    const rel = integrarOnda({
      dataDir: tmpDir,
      entradas,
      saidasAgentes,
      dataReferencia: '14/12/2026',
      saidaGeradosPath: geradosPath,
    });

    assert.equal(rel.entradasPrincipais.length, 3);
    assert.equal(rel.recusadas.length, 0);
    assert.ok(fs.existsSync(geradosPath), 'gerados.json deve ser gravado');

    const eixosPos = JSON.parse(fs.readFileSync(path.join(tmpDir, 'eixos-escola.json'), 'utf8'));
    const redePos = JSON.parse(fs.readFileSync(path.join(tmpDir, 'rede-parana.json'), 'utf8'));
    const leiturasPos = JSON.parse(fs.readFileSync(path.join(tmpDir, 'leituras-cidades.json'), 'utf8'));
    const fichaPos = JSON.parse(fs.readFileSync(path.join(tmpDir, 'ficha-estudos.json'), 'utf8'));
    const acervoPos = JSON.parse(fs.readFileSync(path.join(tmpDir, 'acervo-academico.json'), 'utf8'));

    const eixosOrig = JSON.parse(fs.readFileSync(path.join(root, 'src/data/eixos-escola.json'), 'utf8'));
    const acervoOrig = JSON.parse(fs.readFileSync(path.join(root, 'src/data/acervo-academico.json'), 'utf8'));

    for (const c of cidades) {
      assert.deepEqual(eixosPos.porCidade[c], snapshot.porCidade[c], `porCidade divergente em ${c}`);
      assert.deepEqual(redePos.cidades.find((x) => x.nome === c), snapshot.rede[c], `rede divergente em ${c}`);
      assert.deepEqual(leiturasPos[c], snapshot.leituras[c], `leitura divergente em ${c}`);
      assert.equal(fichaPos[c].length, snapshot.ficha[c].length, `ficha-estudos divergente em ${c}`);
    }
    assert.deepEqual(eixosPos.resumoContagens, eixosOrig.resumoContagens);
    assert.equal(acervoPos.totalObras, acervoOrig.totalObras);
    assert.equal(acervoPos.totalVinculos, acervoOrig.totalVinculos);
    assert.equal(acervoPos.totalCatalogado, acervoOrig.totalCatalogado);
    assert.equal(acervoPos.totalProntoTextoBase, acervoOrig.totalProntoTextoBase);
    assert.equal(acervoPos.cidadesCatalogadas, acervoOrig.cidadesCatalogadas);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('integrar.mjs barra cidade só-IBGE, URL proibida, palavra proibida e suporta segundo nível + promoção', () => {
  const { tmpDir } = clonarDadosSemCidades(['Abatiá', 'Agudos do Sul', 'Ampére']);
  const redeInicial = JSON.parse(fs.readFileSync(path.join(tmpDir, 'rede-parana.json'), 'utf8'));
  const regionaisBase = redeInicial.cidades.filter((c) => c.nivel === 'regional').length;
  try {
    // 1. Recusa só-IBGE, URL com parana.pr.gov.br e palavra proibida
    const relRecusas = integrarOnda({
      dataDir: tmpDir,
      entradas: [
        { cidade: 'Abatiá', eixo: 5, territorio: 'Norte Pioneiro' },
        { cidade: 'Agudos do Sul', eixo: 7, territorio: 'Rotas do Pinhão' },
        { cidade: 'Ampére', eixo: 6, territorio: 'Vales do Iguaçu' },
      ],
      saidasAgentes: [
        {
          cidade: 'Abatiá',
          leitura_cidade: 'Segundo o IBGE, o município foi emancipado em 1947.',
          trabalhos: [
            { p: 'C', linha: 'patrimonio-fe', s: 'pronto', tipo: 'dado_oficial', cr: 'IBGE. Abatiá (s.d.).', u: 'https://biblioteca.ibge.gov.br/1.pdf', nc: false, tx: 'Resumo IBGE 1.' },
            { p: 'C', linha: 'patrimonio-fe', s: 'pronto', tipo: 'dado_oficial', cr: 'IBGE. Censo Abatiá (2022).', u: 'https://cidades.ibge.gov.br/2', nc: false, tx: 'Resumo IBGE 2.' },
          ],
        },
        {
          cidade: 'Agudos do Sul',
          leitura_cidade: 'Estudo com auditoria da prefeitura local.',
          trabalhos: [
            { p: 'A', linha: 'patrimonio-fe', s: 'pronto', tipo: 'pesquisa', cr: 'Autor X (2020). UFPR.', u: 'https://ufpr.br/1', nc: false, tx: 'Texto.' },
            { p: 'C', linha: 'patrimonio-fe', s: 'pronto', tipo: 'dado_oficial', cr: 'IBGE (s.d.).', u: 'https://ibge.gov.br/1', nc: false, tx: 'Texto.' },
          ],
        },
        {
          cidade: 'Ampére',
          leitura_cidade: 'Segundo Autor Y, a cidade cresceu no sudoeste.',
          trabalhos: [
            { p: 'A', linha: 'patrimonio-fe', s: 'pronto', tipo: 'pesquisa', cr: 'Autor Y (2021).', u: 'https://www.parana.pr.gov.br/proibido', nc: false, tx: 'Texto.' },
            { p: 'C', linha: 'patrimonio-fe', s: 'pronto', tipo: 'dado_oficial', cr: 'IBGE (s.d.).', u: 'https://ibge.gov.br/2', nc: false, tx: 'Texto.' },
          ],
        },
      ],
    });
    assert.equal(relRecusas.entradasPrincipais.length, 0);
    assert.equal(relRecusas.recusadas.length, 3);

    // 2. Entrada no segundo nível (regional) com prova textual gravada + sanitização de conferir sem tx
    const relRegional = integrarOnda({
      dataDir: tmpDir,
      entradas: [{ cidade: 'Abatiá', eixo: 5, territorio: 'Norte Pioneiro' }],
      saidasAgentes: [
        {
          cidade: 'Abatiá',
          leitura_cidade: 'Segundo a pesquisa de Silva (2020), a região do Norte Pioneiro de que Abatiá faz parte cresceu com a lavoura cafeeira.',
          trabalhos: [
            {
              p: 'A',
              linha: 'rotas-historicas',
              sublinha: 'Trabalho e ferrovia',
              s: 'pronto',
              tipo: 'pesquisa',
              pertinencia: 'lugar',
              escopo: 'regiao',
              recorte: 'Norte Pioneiro do Paraná',
              cr: 'Silva. Cafeicultura no Norte Pioneiro (2020). UEL.',
              u: 'https://repositorio.uel.br/exemplo',
              nc: false,
              tx: 'A dissertação analisa a cafeicultura no Norte Pioneiro e cita Abatiá entre os municípios cafeeiros.',
              prova: 'No capítulo 2, o estudo cita Abatiá entre os municípios que expandiram a lavoura nos anos 1950.',
            },
            {
              p: 'B',
              linha: 'patrimonio-fe',
              s: 'pronto',
              tipo: 'pesquisa',
              pertinencia: 'lugar',
              escopo: 'regiao',
              recorte: 'Microrregião de Cornélio Procópio',
              cr: 'Souza. Formação urbana no Norte Pioneiro (2019). UENP.',
              u: 'https://uenp.edu.br/exemplo',
              nc: false,
              tx: 'Estudo regional sobre pequenos municípios da microrregião, mencionando Abatiá.',
              prova: 'Abatiá integra a rede de pequenos municípios analisados na tabela e no texto da página 42.',
            },
            {
              p: 'C',
              linha: 'patrimonio-fe',
              s: 'conferir',
              tipo: 'pesquisa',
              cr: 'Outro registro em conferência (2018).',
              u: 'https://example.org/conf',
              nc: false,
              tx: 'Este texto deve ser removido porque s=conferir.',
            },
          ],
        },
      ],
    });
    assert.equal(relRegional.entradasRegionais.length, 1);
    const rede1 = JSON.parse(fs.readFileSync(path.join(tmpDir, 'rede-parana.json'), 'utf8'));
    const abatia1 = rede1.cidades.find((c) => c.nome === 'Abatiá');
    assert.equal(abatia1.nivel, 'regional');
    assert.equal(rede1.resumo.cidadesRegionais, regionaisBase + 1);
    const eixos1 = JSON.parse(fs.readFileSync(path.join(tmpDir, 'eixos-escola.json'), 'utf8'));
    const itemConferir = eixos1.porCidade['Abatiá'].find((t) => t.s === 'conferir');
    assert.equal(itemConferir.tx, undefined, 'trabalho conferir perde tx automaticamente');

    // 3. Promoção de regional para principal sob D21 (2 pesquisas próprias mun/lugar) mantendo regionais como contexto
    const relPromo = integrarOnda({
      dataDir: tmpDir,
      entradas: [{ cidade: 'Abatiá', eixo: 5, territorio: 'Norte Pioneiro' }],
      saidasAgentes: [
        {
          cidade: 'Abatiá',
          leitura_cidade: 'Segundo Oliveira (2023) e Santos (2024), Abatiá formou-se junto à frente cafeeira e estruturou escolas públicas locais.',
          trabalhos: [
            {
              p: 'A',
              linha: 'educacao-escola',
              s: 'pronto',
              tipo: 'pesquisa',
              pertinencia: 'lugar',
              escopo: 'municipio',
              cr: 'Oliveira. História escolar de Abatiá (2023). UEL.',
              u: 'https://repositorio.uel.br/abatia',
              nc: false,
              tx: 'Estudo específico sobre as escolas e a formação urbana de Abatiá.',
            },
            {
              p: 'A',
              linha: 'patrimonio-fe',
              s: 'pronto',
              tipo: 'pesquisa',
              pertinencia: 'lugar',
              escopo: 'municipio',
              cr: 'Santos. Memória urbana de Abatiá (2024). UENP.',
              u: 'https://uenp.edu.br/abatia-memoria',
              nc: false,
              tx: 'Pesquisa sobre a formação territorial e o patrimônio de Abatiá.',
            },
            {
              p: 'C',
              linha: 'patrimonio-fe',
              s: 'pronto',
              tipo: 'dado_oficial',
              escopo: 'municipio',
              cr: 'IBGE. Abatiá (PR): histórico (s.d.). Biblioteca do IBGE.',
              u: 'https://biblioteca.ibge.gov.br/visualizacao/dtb/parana/abatia.pdf',
              nc: false,
              tx: 'Histórico administrativo oficial de Abatiá.',
            },
          ],
        },
      ],
    });
    assert.equal(relPromo.promovidas.length, 1);
    const rede2 = JSON.parse(fs.readFileSync(path.join(tmpDir, 'rede-parana.json'), 'utf8'));
    assert.equal(rede2.cidades.find((c) => c.nome === 'Abatiá').nivel, 'principal');
    assert.equal(rede2.resumo.cidadesRegionais, regionaisBase);
    const eixos2 = JSON.parse(fs.readFileSync(path.join(tmpDir, 'eixos-escola.json'), 'utf8'));
    assert.equal(eixos2.porCidade['Abatiá'].length, 6, 'trabalhos regionais preservados como contexto');
    assert.equal(eixos2.porCidade['Abatiá'][0].escopo, 'municipio', 'trabalhos do município ordenados antes dos regionais');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('M6a: integrar.mjs valida taxonomia fechada tipo (7 valores), calcula porTipo e aceita regra 01b (1 IBGE municipal + 1 regional)', () => {
  assert.equal(TIPOS_OBRA.size, 7);
  const okTipo = normalizarTrabalho(
    {
      p: 'A',
      linha: 'patrimonio-fe',
      sublinha: 'História local',
      s: 'pronto',
      escopo: 'municipio',
      tipo: 'pesquisa',
      pertinencia: 'lugar',
      cr: 'Autor X. Estudo sobre o município (2024). UFPR.',
      u: 'https://hdl.handle.net/1884/999999',
      nc: false,
      tx: 'Resumo conferido.',
    },
    1,
  );
  assert.equal(okTipo.ok, true);
  assert.equal(okTipo.item.tipo, 'pesquisa');
  assert.equal(okTipo.item.linha, 'patrimonio-fe');
  assert.equal(okTipo.item.sublinha, 'História local');

  // 13c P6: recusa linha temática livre ou ausente
  const badLinha = normalizarTrabalho(
    {
      p: 'A',
      l: 'Patrimônio e cidade',
      s: 'pronto',
      escopo: 'municipio',
      tipo: 'pesquisa',
      cr: 'Autor W (2024).',
      u: 'https://example.org/w',
      nc: false,
      tx: 'Resumo.',
    },
    1,
  );
  assert.equal(badLinha.ok, false);
  assert.ok(badLinha.erros.some((e) => e.includes('linha temática')));

  const badTipo = normalizarTrabalho(
    {
      p: 'A',
      linha: 'patrimonio-fe',
      s: 'pronto',
      tipo: 'blog_aleatorio',
      cr: 'Autor Y (2024).',
      u: 'https://example.org/y',
      nc: false,
      tx: 'Resumo.',
    },
    1,
  );
  assert.equal(badTipo.ok, false);
  assert.ok(badTipo.erros.some((e) => e.includes('tipo inválido')));

  const semTipo = normalizarTrabalho(
    {
      p: 'A',
      linha: 'patrimonio-fe',
      s: 'pronto',
      cr: 'Autor Z (2024).',
      u: 'https://example.org/z',
      nc: false,
      tx: 'Resumo.',
    },
    1,
  );
  assert.equal(semTipo.ok, false);
  assert.ok(semTipo.erros.some((e) => e.includes('tipo inválido ou ausente')));

  const cont = contarAcervo({
    CidadeA: [
      { s: 'pronto', p: 'A', u: 'https://hdl.handle.net/1884/1', cr: 'Obra 1', nc: false, tipo: 'pesquisa' },
      { s: 'pronto', p: 'C', u: 'https://biblioteca.ibge.gov.br/a.pdf', cr: 'IBGE A', nc: false, tipo: 'dado_oficial' },
    ],
    CidadeB: [
      { s: 'complementar', p: 'A', u: 'https://hdl.handle.net/1884/1', cr: 'Obra 1', nc: false, tipo: 'pesquisa' },
    ],
  });
  assert.equal(cont.obras, 2);
  assert.equal(cont.vinculos, 3);
  assert.equal(cont.porTipo.pesquisa, 1);
  assert.equal(cont.porTipo.dado_oficial, 1);

  // Regra 01b: 1 ficha municipal do IBGE (escopo=municipio) + 1 pesquisa regional não-IBGE com recorte e prova
  const { tmpDir } = clonarDadosSemCidades(['Abatiá']);
  try {
    const rel = integrarOnda({
      dataDir: tmpDir,
      entradas: [{ cidade: 'Abatiá', eixo: 5, territorio: 'Norte Pioneiro' }],
      saidasAgentes: [
        {
          cidade: 'Abatiá',
          leitura_cidade: 'Segundo o IBGE e o estudo regional de Souza (2022), Abatiá integra o Norte Pioneiro.',
          trabalhos: [
            {
              p: 'C',
              linha: 'patrimonio-fe',
              s: 'pronto',
              escopo: 'municipio',
              tipo: 'dado_oficial',
              cr: 'IBGE. Abatiá (PR): histórico (s.d.). Biblioteca do IBGE.',
              u: 'https://biblioteca.ibge.gov.br/visualizacao/dtb/parana/abatia.pdf',
              nc: false,
              tx: 'Histórico administrativo municipal.',
            },
            {
              p: 'B',
              linha: 'patrimonio-fe',
              s: 'pronto',
              escopo: 'regiao',
              recorte: 'Norte Pioneiro do Paraná',
              tipo: 'pesquisa',
              pertinencia: 'lugar',
              cr: 'Souza. Rede urbana do Norte Pioneiro (2022). UEL.',
              u: 'https://repositorio.uel.br/items/exemplo-norte-pioneiro',
              nc: false,
              tx: 'Estudo regional que cita Abatiá.',
              prova: 'Abatiá aparece na tabela de municípios cafeeiros da página 33.',
            },
          ],
        },
      ],
    });
    assert.equal(rel.entradasRegionais.length, 1);
    assert.equal(rel.recusadas.length, 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('13c Lote 5 (P1.4, P3.4-5, D12): Opção A rejeita INPI/coleta, rebaixa pesquisa sem pertinência a conferir e reavalia D12', () => {
  // 1. 1 pesquisa lugar + 1 registro_inpi NÃO fecha principal (13c P1)
  const rInpi = classificarNivelCidade([
    { s: 'pronto', tipo: 'pesquisa', escopo: 'municipio', pertinencia: 'lugar', cr: 'Estudo A', u: 'https://ufpr.br/a' },
    { s: 'pronto', tipo: 'registro_inpi', escopo: 'municipio', cr: 'INPI IG', u: 'https://gov.br/inpi/1' },
  ]);
  assert.equal(rInpi.nivel, 'fora');

  // 2. 1 pesquisa lugar + 1 pesquisa coleta NÃO fecha principal (13c P3)
  const rColeta = classificarNivelCidade([
    { s: 'pronto', tipo: 'pesquisa', escopo: 'municipio', pertinencia: 'lugar', cr: 'Estudo A', u: 'https://ufpr.br/a' },
    { s: 'pronto', tipo: 'pesquisa', escopo: 'municipio', pertinencia: 'coleta', cr: 'Ensaio B', u: 'https://ufpr.br/b' },
  ]);
  assert.equal(rColeta.nivel, 'fora');

  // 3. D21 (P17.2): 1 pesquisa lugar + 1 IBGE municipal NÃO fecha principal (vai para fora ou regional); 2 pesquisas mun/lugar fecham principal
  const rSoUmComIbge = classificarNivelCidade([
    { s: 'pronto', tipo: 'pesquisa', escopo: 'municipio', pertinencia: 'lugar', cr: 'Estudo A', u: 'https://ufpr.br/a' },
    { s: 'pronto', tipo: 'dado_oficial', escopo: 'municipio', cr: 'IBGE Histórico', u: 'https://biblioteca.ibge.gov.br/x.pdf' },
  ]);
  assert.equal(rSoUmComIbge.nivel, 'fora');
  const rUmComReg = classificarNivelCidade([
    { s: 'pronto', tipo: 'pesquisa', escopo: 'municipio', pertinencia: 'lugar', cr: 'Estudo A', u: 'https://ufpr.br/a' },
    { s: 'pronto', tipo: 'pesquisa', escopo: 'regiao', pertinencia: 'lugar', cr: 'Estudo Regional', u: 'https://ufpr.br/r' },
    { s: 'pronto', tipo: 'dado_oficial', escopo: 'municipio', cr: 'IBGE Histórico', u: 'https://biblioteca.ibge.gov.br/x.pdf' },
  ]);
  assert.equal(rUmComReg.nivel, 'regional');
  const r2Pesq = classificarNivelCidade([
    { s: 'pronto', tipo: 'pesquisa', escopo: 'municipio', pertinencia: 'lugar', cr: 'Estudo A', u: 'https://ufpr.br/a' },
    { s: 'pronto', tipo: 'pesquisa', escopo: 'municipio', pertinencia: 'lugar', cr: 'Estudo B', u: 'https://ufpr.br/b' },
  ]);
  assert.equal(r2Pesq.nivel, 'principal');

  // 4. 13c P3 passo 5: vínculo novo de pesquisa sem pertinencia entra só como conferir (sem tx)
  const semPert = normalizarTrabalho(
    {
      p: 'A',
      linha: 'educacao-escola',
      s: 'pronto',
      escopo: 'municipio',
      tipo: 'pesquisa',
      cr: 'Silva. Estudo escolar (2024). UEL.',
      u: 'https://repositorio.uel.br/items/1234',
      nc: false,
      tx: 'Texto que não pode ser publicado antes da triagem de pertinência.',
    },
    5,
    { exigirEscopo: true },
  );
  assert.equal(semPert.ok, true);
  assert.equal(semPert.rebaixadoSemPertinencia, true);
  assert.equal(semPert.item.s, 'conferir');
  assert.equal(semPert.item.tx, undefined);

  // 5. Rejeita link ruim em pronto e gênero adivinhado (Regra 11)
  const linkRuim = normalizarTrabalho(
    {
      p: 'A',
      linha: 'educacao-escola',
      s: 'pronto',
      escopo: 'municipio',
      tipo: 'pesquisa',
      pertinencia: 'lugar',
      cr: 'Silva (2024).',
      u: 'https://books.google.com.br/books?id=123',
      nc: false,
      tx: 'Resumo válido.',
    },
    5,
    { exigirEscopo: true },
  );
  assert.equal(linkRuim.ok, false);
  assert.ok(linkRuim.erros.some((e) => e.includes('link inválido')));

  const genRuim = normalizarTrabalho(
    {
      p: 'A',
      linha: 'educacao-escola',
      s: 'pronto',
      escopo: 'municipio',
      tipo: 'pesquisa',
      pertinencia: 'lugar',
      cr: 'Silva (2024).',
      u: 'https://repositorio.uel.br/items/5678',
      nc: false,
      tx: 'Como a autora aponta no estudo local.',
    },
    5,
    { exigirEscopo: true },
  );
  assert.equal(genRuim.ok, false);
  assert.ok(genRuim.erros.some((e) => e.includes('gênero adivinhado')));

  // 6. reavaliarNiveisD12 gera consequencias.csv determinístico sem mutar quando aplicar=false
  const { tmpDir } = clonarDadosSemCidades([]);
  try {
    const csvOut = path.join(tmpDir, 'consequencias.csv');
    const resD12 = reavaliarNiveisD12({ dataDir: tmpDir, aplicar: false, outCsvPath: csvOut });
    assert.ok(fs.existsSync(csvOut), 'consequencias.csv deve ser gerado');
    assert.equal(resD12.mantidasPrincipais.length, 250);
    assert.equal(resD12.mantidasRegionais.length, 78);
    const totalAval =
      resD12.mantidasPrincipais.length +
      resD12.mantidasRegionais.length +
      resD12.promovidasPrincipal.length +
      resD12.rebaixadasRegional.length +
      resD12.removidasRede.length;
    assert.equal(totalAval, 328);
    assert.equal(resD12.promovidasPrincipal.length, 0);
    assert.equal(resD12.rebaixadasRegional.length, 0);
    assert.equal(resD12.removidasRede.length, 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
