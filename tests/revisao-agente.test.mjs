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
