import leituras from '../data/leituras.json' with { type: 'json' };
import type { EstadoPassaporte } from '../types.ts';
import { safeStorageGet, safeStorageSet } from './html.ts';

export const CHAVE_PASSAPORTE = 'te-amo-parana-passaporte-v1';
const CHAVE_STORAGE = CHAVE_PASSAPORTE;
export const IDS_LEITURA = new Set(leituras);

export function diaLocal(instante = new Date()): string {
  return instante.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
}

export function dataRegistro(estado: EstadoPassaporte, id: string): string | undefined {
  return IDS_LEITURA.has(id) ? estado.leituras?.[id] : estado.visitados[id];
}

const RE_DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;

export function carregarPassaporte(idsValidos?: Set<string>): EstadoPassaporte {
  const bruto = safeStorageGet('local', CHAVE_STORAGE);
  if (!bruto) return { visitados: {} };

  try {
    const parsed = JSON.parse(bruto) as Partial<EstadoPassaporte>;
    if (!parsed || typeof parsed.visitados !== 'object' || parsed.visitados === null) {
      return { visitados: {} };
    }
    const limpo: Record<string, string> = {};
    const lidos: Record<string, string> = {};
    for (const [chave, valor] of Object.entries(parsed.visitados)) {
      if (typeof valor !== 'string' || !RE_DATA_ISO.test(valor)) continue;
      if (idsValidos && !idsValidos.has(chave)) continue;
      if (!/^[a-z0-9][a-z0-9_-]*$/.test(chave)) continue;
      if (IDS_LEITURA.has(chave)) lidos[chave] = valor;
      else limpo[chave] = valor;
    }
    return Object.keys(lidos).length ? { visitados: limpo, leituras: lidos } : { visitados: limpo };
  } catch {
    return { visitados: {} };
  }
}

// Mantém o formato v1 no disco. Uma versão anterior também consegue ler as datas.
export function salvarPassaporte(estado: EstadoPassaporte): boolean {
  const valor = JSON.stringify({ visitados: { ...estado.visitados, ...estado.leituras } });
  safeStorageSet('local', CHAVE_STORAGE, valor);
  return safeStorageGet('local', CHAVE_STORAGE) === valor;
}

export function alternarCarimbo(estado: EstadoPassaporte, atrativoId: string, dataIso = diaLocal()) {
  const campo = IDS_LEITURA.has(atrativoId) ? 'leituras' : 'visitados';
  const proximo = { ...estado[campo] };
  const carimbado = !proximo[atrativoId];
  if (carimbado) proximo[atrativoId] = RE_DATA_ISO.test(dataIso) ? dataIso : diaLocal();
  else delete proximo[atrativoId];
  const novo = { ...estado, [campo]: proximo };
  const salvo = salvarPassaporte(novo);
  return { estado: salvo ? novo : estado, carimbado: salvo ? carimbado : !carimbado, salvo };
}

export function nivelViajante(
  totalVisitados: number,
  totalAtrativos: number,
): { titulo: string; proximaMeta: number; descricao: string } {
  if (totalVisitados >= 24) {
    return {
      titulo: 'Embaixador do Paraná',
      proximaMeta: totalAtrativos,
      descricao: 'Você já cruzou os três planaltos — de Curitiba e dos Campos Gerais ao Norte do Café e às Cataratas.',
    };
  }
  if (totalVisitados >= 12) {
    return {
      titulo: 'Viajante dos Três Planaltos',
      proximaMeta: 24,
      descricao: 'Catedrais, cânions, colônias, museus e parques de todo o estado já estão no seu caderno.',
    };
  }
  if (totalVisitados >= 4) {
    return {
      titulo: 'Explorador das Araucárias',
      proximaMeta: 12,
      descricao: 'Ótimo começo! Experimente ligar duas ou mais cidades em uma das Rotas Estaduais.',
    };
  }
  return {
    titulo: 'Recém-Chegado ao Planalto',
    proximaMeta: 4,
    descricao: 'Carimbe seus primeiros lugares no mapa para montar seu cartão-postal do Paraná.',
  };
}
