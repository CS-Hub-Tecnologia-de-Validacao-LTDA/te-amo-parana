// Helper puro para a seção opcional "Para professores e ensino médio" (Plano 17 P17.5 / Plano 18 P18.3).
// Quando `leituraAprofundada` está ausente ou vazia, retorna string vazia (zero mudança na página).

export type IdiomaLeitura = 'pt' | 'en' | 'es';

export const TITULO_LEITURA_APROFUNDADA: Record<IdiomaLeitura, string> = {
  pt: 'Para professores e ensino médio',
  en: 'For teachers and high school',
  es: 'Para docentes y enseñanza media',
};

export const NOTA_TRADUCAO_APROFUNDADA: Record<IdiomaLeitura, string> = {
  pt: '',
  en: 'Original Portuguese text (translation pending):',
  es: 'Texto original en portugués (traducción pendiente):',
};

export function renderSecaoLeituraAprofundada(
  texto: string | undefined | null,
  lang: IdiomaLeitura,
  escapeHtml: (s: string) => string,
): string {
  const limpo = String(texto || '').trim();
  if (!limpo) return '';
  const titulo = TITULO_LEITURA_APROFUNDADA[lang] || TITULO_LEITURA_APROFUNDADA.pt;
  const nota = NOTA_TRADUCAO_APROFUNDADA[lang] || '';
  if (lang === 'pt') {
    return `<details class="hub-leitura-aprofundada" data-leitura-aprofundada><summary>${escapeHtml(titulo)}</summary><p>${escapeHtml(limpo)}</p></details>`;
  }
  return `<details class="hub-leitura-aprofundada" data-leitura-aprofundada><summary>${escapeHtml(titulo)}</summary><p><em>${escapeHtml(nota)}</em> <span lang="pt-BR">${escapeHtml(limpo)}</span></p></details>`;
}
