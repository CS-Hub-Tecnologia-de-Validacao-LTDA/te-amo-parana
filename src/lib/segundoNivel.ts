// Helpers do segundo nível de cobertura (Frente 01b — pesquisa regional).
// Usado tanto no frontend TypeScript quanto nos geradores estáticos em scripts/.

export type NivelCobertura = 'principal' | 'regional';

export interface ResumoRedeMinimo {
  cidades: number;
  cidadesRegionais?: number;
  cidadesNoMapa?: number;
}

export const EMAIL_CORRECAO = 'contato@ncs.org.br';

export function ehCidadeRegional(cidade: { nivel?: string } | null | undefined): boolean {
  return cidade?.nivel === 'regional';
}

export function tituloSeoCidade(nome: string, regional: boolean, semLugar: boolean): string {
  if (regional) return `${nome} (PR): a região nas pesquisas`;
  if (semLugar) return `${nome} (PR): o que as pesquisas contam`;
  return `${nome} (PR): pesquisas, lugares e rotas`;
}

export function tituloSecaoPesquisas(nome: string, regional: boolean): string {
  return regional
    ? `O que as pesquisas sobre a região contam (${nome})`
    : `O que as pesquisas contam sobre ${nome}`;
}

export function avisoSegundoNivelTexto(nome: string): string {
  return (
    `Ainda não encontramos uma pesquisa feita só sobre ${nome}. ` +
    `Os trabalhos abaixo estudam a região de que ${nome} faz parte e citam o município.`
  );
}

export function urlSugerirPesquisaCidade(nome: string): string {
  const assunto = encodeURIComponent(`Pesquisa sobre ${nome} — Te Amo Paraná`);
  return `mailto:${EMAIL_CORRECAO}?subject=${assunto}`;
}

export function resumoCidadesRedeTexto(resumo: ResumoRedeMinimo): string {
  const principais = resumo.cidades || 0;
  const regionais = resumo.cidadesRegionais || 0;
  if (regionais > 0) {
    return `${principais} cidades com pesquisa própria e ${regionais} pela pesquisa regional`;
  }
  return `${principais} cidades com pesquisa própria`;
}
