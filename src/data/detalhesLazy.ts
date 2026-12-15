import type { AtrativoDetalhe } from '../types';

let cacheDetalhes: Record<string, AtrativoDetalhe> | null = null;
let promessaDetalhes: Promise<Record<string, AtrativoDetalhe>> | null = null;

export function obterDetalhesEmCache(): Record<string, AtrativoDetalhe> | null {
  return cacheDetalhes;
}

export function carregarDetalhesAtrativos(): Promise<Record<string, AtrativoDetalhe>> {
  if (cacheDetalhes) return Promise.resolve(cacheDetalhes);
  if (!promessaDetalhes) {
    promessaDetalhes = import('./atrativos-detalhes.json')
      .then((mod) => {
        cacheDetalhes = (mod.default || mod) as unknown as Record<string, AtrativoDetalhe>;
        return cacheDetalhes;
      })
      .catch((err) => {
        promessaDetalhes = null;
        throw err;
      });
  }
  return promessaDetalhes;
}
