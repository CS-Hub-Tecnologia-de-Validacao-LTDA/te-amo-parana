// Sinal "revisado por agente" em todo o site e escopo do piloto no NRE de Londrina (D22).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AVISO_REVISAO, avisoRevisaoHtml, rotuloConf } from '../src/lib/revisao.ts';
import { textoConferidoEm } from '../src/lib/conferidoEm.ts';

const ler = p => readFileSync(p, 'utf8');

test('o aviso existe nas três línguas e diz que ainda não houve revisão humana', () => {
  assert.match(AVISO_REVISAO.pt, /revisado por agente/i);
  assert.match(AVISO_REVISAO.pt, /ainda não passou por revisão humana/i);
  assert.match(AVISO_REVISAO.en, /not yet had a human review/i);
  assert.match(AVISO_REVISAO.es, /aún no pasó por revisión humana/i);
  for (const lang of ['pt', 'en', 'es']) assert.match(avisoRevisaoHtml(lang), /data-aviso-revisao/);
});

test('o aviso não promete parceria nem nomeia quem fará a revisão humana (Regra 12)', () => {
  for (const t of Object.values(AVISO_REVISAO)) {
    assert.doesNotMatch(t, /Eliane|parceri|partner|socio|UEL|SEED|NRE/i);
  }
});

test('capa e mapa mostram o mesmo aviso da biblioteca', () => {
  assert(ler('index.html').includes(avisoRevisaoHtml('pt')), 'index.html deve trazer o aviso igual ao de src/lib/revisao.ts');
});

test('todas as páginas geradas recebem o aviso (pt pela barra de acessibilidade, en/es pelo documento traduzido)', () => {
  const edicao = ler('scripts/edicao.mjs');
  assert.match(edicao, /<\/nav>\n\$\{avisoRevisaoHtml\('pt'\)\}`;/);
  assert.match(ler('scripts/idiomas.mjs'), /\$\{barraIdioma\(lang, ptPath\)\}\$\{avisoRevisaoHtml\(lang\)\}/);
  assert.match(ler('src/components/EscolaEixosModal.ts'), /avisoRevisaoHtml\('pt'\)/);
});

test('nenhuma marca de conferência aparece sem dizer quem conferiu', () => {
  for (const p of ['scripts/hubs.mjs', 'src/components/FichaAtrativo.ts', 'src/components/EscolaEixosModal.ts']) {
    assert.doesNotMatch(ler(p), />Conferida na fonte</, `${p} não pode exibir "Conferida na fonte" sozinho`);
  }
  assert.equal(rotuloConf('claude'), 'Conferida na fonte por agente');
  assert.equal(rotuloConf(undefined), 'Revisada por agente');
  assert.match(textoConferidoEm({ conferidoEm: '2026-12-17' }), /^Revisado por agente em 17\/12\/2026$/);
});

test('o escopo do piloto está registrado e as cinco cidades estão no NRE de Londrina', () => {
  const nre = JSON.parse(ler('src/data/nre-municipios.json'));
  const lista = JSON.stringify(nre);
  const decisoes = ler('docs/planejamento/decisoes.md');
  assert.match(decisoes, /\| D22 \|/);
  assert.match(decisoes, /NRE de Londrina/);
  const readme = ler('docs/piloto/README.md');
  assert.match(readme, /NRE de Londrina/);
  for (const c of ['Londrina', 'Cambé', 'Ibiporã', 'Rolândia', 'Tamarana']) assert(lista.includes(c), c);
});

// Combinados de 17/12/2026 fixados na documentação (regras 26 e 27), para não regredir.
test('as regras 26 e 27 estão em regras.md com os nomes dos três níveis e o escopo do piloto', () => {
  const regras = ler('docs/planejamento/regras.md');
  assert.match(regras, /^26\. \*\*Todo o conteúdo é "revisado por agente" até a revisão humana\.\*\*/m);
  assert.match(regras, /^27\. \*\*O piloto é o NRE de Londrina\.\*\*/m);
  for (const nome of ['Revisada por agente', 'Conferida na fonte por agente', 'Conferida na fonte por pessoa']) {
    assert(regras.includes(`**${nome}**`), `regras.md deve nomear o nível "${nome}"`);
  }
  assert.match(regras, /19 municípios do Núcleo Regional de Educação de Londrina/);
  assert.match(regras, /Prado Ferreira/);
  assert.match(regras, /te-amo-londrina/);
  // os nomes da regra são os mesmos que o site mostra
  assert.equal(rotuloConf(undefined), 'Revisada por agente');
  assert.equal(rotuloConf('claude'), 'Conferida na fonte por agente');
  assert.equal(rotuloConf('humano'), 'Conferida na fonte por pessoa');
});

test('o NORTE e o AGENTS.md trazem os combinados de 17/12 (D22)', () => {
  const norte = ler('docs/NORTE.md');
  assert.match(norte, /Revisado por agente até a revisão humana \(D22\)/);
  assert.match(norte, /Onde é o piloto \(D22\)/);
  assert.match(norte, /As 27 regras/);
  const agents = ler('AGENTS.md');
  for (const t of ['revisao-agente.test.mjs', 'NRE de Londrina', 'Prof.ª Eliane', 'te-amo-londrina', 'conf: "humano"']) {
    assert(agents.includes(t), `AGENTS.md deve citar ${t}`);
  }
  assert.match(ler('README.md'), /\[AGENTS\.md\]\(AGENTS\.md\)/);
});

test('a faixa de aviso só pode sair com decisão registrada depois da revisão humana', () => {
  const decisoes = ler('docs/planejamento/decisoes.md');
  // Enquanto não houver decisão com a marca abaixo, a faixa e o rótulo seguem obrigatórios.
  const liberada = /revisão humana concluída: faixa de aviso retirada/i.test(decisoes);
  if (liberada) return;
  assert(ler('index.html').includes('data-aviso-revisao'), 'capa e mapa sem a faixa de aviso');
  assert.match(ler('scripts/edicao.mjs'), /avisoRevisaoHtml\('pt'\)/);
  assert.match(ler('scripts/idiomas.mjs'), /avisoRevisaoHtml\(lang\)/);
  assert.match(ler('src/lib/conferidoEm.ts'), /Revisado por agente/);
  assert.match(ler('src/components/FichaAtrativo.ts'), /rotuloConf/);
  assert.match(ler('scripts/hubs.mjs'), /rotuloConf/);
  assert.match(ler('scripts/hubs.mjs'), /acervo completo no Te Amo Londrina/);
});
