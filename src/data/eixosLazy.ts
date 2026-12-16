// Cache compartilhado por eixo (1..9) para /dados/eixos/eixo-{n}.json.
// Reutilizado tanto por EscolaEixosModal quanto por FichaAtrativo (elimina chunk monolítico ficha-estudos).
import { BASE } from '../lib/rotas';
import type { LinhaTematicaId } from '../lib/linhasTematicas';
import type { TipoObra } from '../lib/tipoObra';

export interface TrabalhoCidadeEscola {
  e: string; // Eixo
  p: string; // Prioridade A/B/C
  linha: LinhaTematicaId; // Linha temática canônica
  sublinha?: string; // Detalhe preservado da linha temática
  pt: string; // Ponto
  s: 'pronto' | 'restricao' | 'complementar' | 'conferir';
  cr: string; // Linha de crédito
  u: string; // Link
  nc: boolean; // Uso não comercial
  us?: string; // Nota especial de uso (quando difere da regra padrão)
  tx?: string; // Texto-base (pronto, complementar e restricao; nunca em conferir)
  cu?: string; // Cuidados de uso e ética (somente avisos públicos)
  escopo?: 'municipio' | 'regiao';
  recorte?: string;
  tipo?: TipoObra;
  conf?: 'agente' | 'claude' | 'humano';
}

const cachePorEixo = new Map<number, Record<string, TrabalhoCidadeEscola[]>>();
const promessasPorEixo = new Map<number, Promise<Record<string, TrabalhoCidadeEscola[]>>>();

export function obterEixoEmCache(numero: number): Record<string, TrabalhoCidadeEscola[]> | null {
  return cachePorEixo.get(numero) ?? null;
}

export function carregarEixoJson(numero: number): Promise<Record<string, TrabalhoCidadeEscola[]>> {
  const cached = cachePorEixo.get(numero);
  if (cached) return Promise.resolve(cached);
  let prom = promessasPorEixo.get(numero);
  if (!prom) {
    prom = fetch(`${BASE}/dados/eixos/eixo-${numero}.json`)
      .then((r) => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json() as Promise<Record<string, TrabalhoCidadeEscola[]>>;
      })
      .then((mapa) => {
        cachePorEixo.set(numero, mapa);
        return mapa;
      })
      .catch((err) => {
        promessasPorEixo.delete(numero);
        throw err;
      });
    promessasPorEixo.set(numero, prom);
  }
  return prom;
}
