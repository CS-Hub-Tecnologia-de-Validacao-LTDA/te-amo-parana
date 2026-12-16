// Carregamento sob demanda de detalhes dos lugares particionados por eixo (1..9).
// Consome /dados/detalhes/eixo-{n}.json (~10-20 KB gz), eliminando chunk monolítico de 405 KB.
import { BASE } from '../lib/rotas';
import type { AtrativoDetalhe } from '../types';

const cachePorEixo = new Map<number, Record<string, AtrativoDetalhe>>();
const promessasPorEixo = new Map<number, Promise<Record<string, AtrativoDetalhe>>>();

export function obterDetalheEmCache(id: string, eixoNumero: number): AtrativoDetalhe | null {
  const mapa = cachePorEixo.get(eixoNumero);
  if (!mapa) return null;
  return mapa[id] || {};
}

export function carregarDetalhesEixo(eixoNumero: number): Promise<Record<string, AtrativoDetalhe>> {
  const cached = cachePorEixo.get(eixoNumero);
  if (cached) return Promise.resolve(cached);
  let prom = promessasPorEixo.get(eixoNumero);
  if (!prom) {
    prom = fetch(`${BASE}/dados/detalhes/eixo-${eixoNumero}.json`)
      .then((r) => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json() as Promise<Record<string, AtrativoDetalhe>>;
      })
      .then((mapa) => {
        cachePorEixo.set(eixoNumero, mapa);
        return mapa;
      })
      .catch((err) => {
        promessasPorEixo.delete(eixoNumero);
        throw err;
      });
    promessasPorEixo.set(eixoNumero, prom);
  }
  return prom;
}
