// Fonte única da taxonomia fechada de `tipo` das referências do acervo (M6 + 13c P2).
// Módulo puro (sem DOM/CSS/JSON) compatível com Vite e Node 22+ (native type stripping).

export type TipoObra =
  | 'pesquisa'
  | 'dado_oficial'
  | 'poder_publico'
  | 'registro_inpi'
  | 'noticia'
  | 'editorial_institucional'
  | 'norma';

export const ORDEM_TIPOS_OBRA: TipoObra[] = [
  'pesquisa',
  'dado_oficial',
  'poder_publico',
  'registro_inpi',
  'noticia',
  'editorial_institucional',
  'norma',
];

export const TIPOS_OBRA: Set<string> = new Set(ORDEM_TIPOS_OBRA);

export const ROTULO_TIPO_OBRA: Record<TipoObra, string> = {
  pesquisa: 'Pesquisa acadêmica / científica',
  dado_oficial: 'Dado oficial (IBGE / CNUC)',
  poder_publico: 'Órgão público / tombamento',
  registro_inpi: 'Registro INPI (IG)',
  noticia: 'Notícia / imprensa',
  editorial_institucional: 'Editorial institucional',
  norma: 'Legislação / norma',
};

export const ROTULO_TIPO_OBRA_EN: Record<TipoObra, string> = {
  pesquisa: 'Academic / scientific research',
  dado_oficial: 'Official data (IBGE / CNUC)',
  poder_publico: 'Public agency / heritage listing',
  registro_inpi: 'INPI Geographical Indication',
  noticia: 'News / press',
  editorial_institucional: 'Institutional publication',
  norma: 'Legislation / regulation',
};

export const ROTULO_TIPO_OBRA_ES: Record<TipoObra, string> = {
  pesquisa: 'Investigación académica / científica',
  dado_oficial: 'Dato oficial (IBGE / CNUC)',
  poder_publico: 'Organismo público / declaratoria patrimonial',
  registro_inpi: 'Registro INPI (IG)',
  noticia: 'Noticia / prensa',
  editorial_institucional: 'Publicación institucional',
  norma: 'Legislación / norma',
};

export function rotuloTipoObra(tipo: string | undefined, lang: 'pt' | 'en' | 'es' = 'pt'): string {
  const chave = tipo as TipoObra;
  if (lang === 'en') return ROTULO_TIPO_OBRA_EN[chave] || 'Public reference';
  if (lang === 'es') return ROTULO_TIPO_OBRA_ES[chave] || 'Referencia pública';
  return ROTULO_TIPO_OBRA[chave] || 'Referência pública';
}

export interface ItemObraResumo {
  tipo?: string;
  escopo?: string;
  pertinencia?: string;
  cr?: string;
  u?: string;
  pt?: string;
}

export function ehPesquisaParaAula(item: ItemObraResumo | null | undefined): boolean {
  return Boolean(item && item.tipo === 'pesquisa' && item.pertinencia !== 'coleta');
}

export function selecionarPesquisaParaAula<T extends ItemObraResumo>(
  estudosPublicaveis: T[],
): { item: T; rotulo: string; ehPesquisa: boolean } | null {
  if (!estudosPublicaveis.length) return null;
  const item =
    estudosPublicaveis.find((i) => ehPesquisaParaAula(i) && i.escopo === 'municipio') ||
    estudosPublicaveis.find((i) => ehPesquisaParaAula(i) && i.escopo !== 'regiao') ||
    estudosPublicaveis.find((i) => ehPesquisaParaAula(i)) ||
    estudosPublicaveis[0];
  const ehPesquisa = ehPesquisaParaAula(item);
  const rotulo = ehPesquisa
    ? 'Pesquisa para preparar a aula'
    : rotuloTipoObra(item.tipo, 'pt');
  return { item, rotulo, ehPesquisa };
}
