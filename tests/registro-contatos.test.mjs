// Registro público dos contatos com instituições (protocolo em trabalho/pedidos/protocolo-de-contatos.md).
// Garante que o CSV público não carregue e-mails (regra 22) e que cada resposta com informação aponte o PR que a levou ao site.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const CSV = 'trabalho/pedidos/registro-de-contatos.csv';
const COLUNAS = ['data_pedido', 'cidade', 'nre', 'instituicao', 'setor', 'lugares', 'situacao', 'data_resposta', 'o_que_entrou_no_site', 'fotos', 'nossa_resposta', 'pendente'];
const SITUACOES = new Set([
  'respondeu com informação',
  'respondeu sem informação (encaminhou ou prometeu)',
  'resposta automática',
  'e-mail devolvido',
  'sem resposta',
]);

function lerCsv(caminho) {
  const texto = readFileSync(caminho, 'utf8');
  const linhas = [];
  let campo = '', linha = [], aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (aspas) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === ',') { linha.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++;
      linha.push(campo); campo = '';
      if (linha.some((v) => v !== '')) linhas.push(linha);
      linha = [];
    } else campo += c;
  }
  if (campo || linha.length) { linha.push(campo); linhas.push(linha); }
  const [cab, ...resto] = linhas;
  return { cab, linhas: resto.map((l) => Object.fromEntries(cab.map((k, j) => [k, l[j] ?? '']))) };
}

test('registro de contatos: colunas fixas, sem e-mail e com situação válida', () => {
  const { cab, linhas } = lerCsv(CSV);
  assert.deepEqual(cab, COLUNAS);
  assert.ok(linhas.length >= 99, `Esperadas ao menos 99 conversas registradas, encontradas ${linhas.length}`);
  assert.ok(!readFileSync(CSV, 'utf8').includes('@'), 'O registro público não pode conter endereço de e-mail (regra 22)');
  for (const r of linhas) {
    assert.match(r.data_pedido, /^\d{4}-\d{2}-\d{2}$/, `data_pedido inválida em ${r.cidade}`);
    assert.ok(r.cidade && r.instituicao, 'linha sem cidade ou instituição');
    assert.ok(SITUACOES.has(r.situacao), `situação inválida em ${r.cidade}: ${r.situacao}`);
    if (r.situacao === 'respondeu com informação') {
      assert.match(r.o_que_entrou_no_site, /PR #\d+/, `Resposta de ${r.instituicao} (${r.cidade}) sem o PR que a levou ao site`);
      assert.match(r.data_resposta, /^\d{4}-\d{2}-\d{2}$/, `data_resposta ausente em ${r.cidade}`);
    }
  }
});

test('protocolo e lista de próximos contatos existem e não trazem e-mails', () => {
  for (const arq of ['trabalho/pedidos/protocolo-de-contatos.md', 'trabalho/pedidos/proximos-contatos.md']) {
    const texto = readFileSync(arq, 'utf8');
    assert.ok(!/[\w.+-]+@[\w-]+\.[\w.]+/.test(texto), `${arq} não pode conter endereço de e-mail`);
  }
  assert.ok(readFileSync('trabalho/pedidos/protocolo-de-contatos.md', 'utf8').includes('regra 17'));
});
