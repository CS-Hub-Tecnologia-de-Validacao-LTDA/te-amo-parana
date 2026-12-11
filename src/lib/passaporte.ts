import type { EstadoPassaporte } from '../types.ts';
import { safeStorageGet, safeStorageSet } from './html.ts';

const CHAVE_STORAGE = 'te-amo-parana-passaporte-v1';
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
    for (const [chave, valor] of Object.entries(parsed.visitados)) {
      if (typeof valor !== 'string' || !RE_DATA_ISO.test(valor)) continue;
      if (idsValidos && !idsValidos.has(chave)) continue;
      limpo[chave] = valor;
    }
    return { visitados: limpo };
  } catch {
    return { visitados: {} };
  }
}

export function salvarPassaporte(estado: EstadoPassaporte): void {
  safeStorageSet('local', CHAVE_STORAGE, JSON.stringify(estado));
}

export function alternarCarimbo(
  estado: EstadoPassaporte,
  atrativoId: string,
  dataIso = new Date().toISOString().slice(0, 10),
): { estado: EstadoPassaporte; carimbado: boolean } {
  const dataSegura = RE_DATA_ISO.test(dataIso) ? dataIso : new Date().toISOString().slice(0, 10);
  const proximo: Record<string, string> = { ...estado.visitados };
  let carimbado = false;
  if (proximo[atrativoId]) {
    delete proximo[atrativoId];
    carimbado = false;
  } else {
    proximo[atrativoId] = dataSegura;
    carimbado = true;
  }
  const novoEstado = { visitados: proximo };
  salvarPassaporte(novoEstado);
  return { estado: novoEstado, carimbado };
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
