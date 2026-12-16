// Divide eixos-escola.json por eixo (1..9) para carregamento sob demanda no cliente (Frente 10, passo 2c).
import { mkdirSync, statSync, writeFileSync } from 'node:fs';

export const LIMITE_DIVISAO_EIXOS_BYTES = 2 * 1024 * 1024;

export function resolverNumeroEixo(chave, eixoPorCidade, eixosLista = []) {
  const direto = eixoPorCidade.get(chave);
  if (direto >= 1 && direto <= 9) return direto;
  const eixoContendo = eixosLista.find(
    (e) => e.cidades?.includes(chave) || e.cidadesRede?.includes(chave),
  );
  if (eixoContendo?.numero >= 1 && eixoContendo.numero <= 9) return eixoContendo.numero;
  return 1;
}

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
    const n = resolverNumeroEixo(cidade, eixoPorCidade, eixosEscola.eixos);
    porEixo.get(n)[cidade] = itens;
  }
  for (const [recorte, dadosRec] of Object.entries(eixosEscola.porRecorte || {})) {
    const itens = Array.isArray(dadosRec?.itens) ? dadosRec.itens : [];
    const n = dadosRec?.eixo >= 1 && dadosRec.eixo <= 9 ? dadosRec.eixo : 6;
    if (itens.length) porEixo.get(n)[recorte] = itens;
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

export function dividirDetalhesPorEixo({ ler, outDir = 'dist' }) {
  const atrativos = ler('atrativos');
  const detalhes = ler('atrativos-detalhes');
  const regioes = ler('regioes');
  const eixoPorRegiao = new Map(regioes.map((r) => [r.id, r.eixoNumero || 1]));
  const porEixo = new Map();
  for (let i = 1; i <= 9; i++) porEixo.set(i, {});

  for (const a of atrativos) {
    const det = detalhes[a.id];
    if (!det) continue;
    const num = eixoPorRegiao.get(a.regiao) || 1;
    porEixo.get(num)[a.id] = det;
  }

  const dir = `${outDir}/dados/detalhes`;
  mkdirSync(dir, { recursive: true });
  const arquivos = [];
  for (const [num, mapa] of porEixo.entries()) {
    const arq = `eixo-${num}.json`;
    writeFileSync(`${dir}/${arq}`, JSON.stringify(mapa));
    arquivos.push(arq);
  }
  return { arquivos };
}
