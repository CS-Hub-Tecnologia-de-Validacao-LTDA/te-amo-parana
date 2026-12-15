// Divide eixos-escola.json por eixo quando ultrapassa 2 MB (Frente 10, passo 2c).
import { mkdirSync, statSync, writeFileSync } from 'node:fs';

export const LIMITE_DIVISAO_EIXOS_BYTES = 2 * 1024 * 1024;

export function dividirEixosSeGrande({ ler, outDir = 'dist', forcar = false }) {
  const bytes = statSync('src/data/eixos-escola.json').size;
  if (!forcar && bytes < LIMITE_DIVISAO_EIXOS_BYTES) {
    return { dividido: false, bytes };
  }
  const eixosEscola = ler('eixos-escola');
  const rede = ler('rede-parana');
  const eixoPorCidade = new Map(rede.cidades.map((c) => [c.nome, c.eixo]));
  const porEixo = new Map();
  for (let i = 1; i <= 9; i++) porEixo.set(i, {});
  for (const [cidade, itens] of Object.entries(eixosEscola.porCidade || {})) {
    const n = eixoPorCidade.get(cidade) || 0;
    if (!porEixo.has(n)) porEixo.set(n, {});
    porEixo.get(n)[cidade] = itens;
  }
  const dir = `${outDir}/dados/eixos`;
  mkdirSync(dir, { recursive: true });
  const arquivos = [];
  for (const [num, mapa] of porEixo.entries()) {
    if (Object.keys(mapa).length === 0) continue;
    const arq = `eixo-${num}.json`;
    writeFileSync(`${dir}/${arq}`, JSON.stringify(mapa));
    arquivos.push(arq);
  }
  return { dividido: true, bytes, arquivos };
}
