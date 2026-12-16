// Helpers do segundo nível de cobertura (Frente 01b — pesquisa regional).
// Usado tanto no frontend TypeScript quanto nos geradores estáticos em scripts/.

export type NivelCobertura = 'principal' | 'regional';

export interface ResumoRedeMinimo {
  cidades: number;
  cidadesRegionais?: number;
  cidadesNoMapa?: number;
}

export const EMAIL_CORRECAO = 'contato@ncs.org.br';

export const DEFINICAO_PESQUISA_REGIONAL =
  'Pesquisa regional: o município ainda não fechou a base mínima de estudos próprios sobre o lugar; a página reúne pesquisas sobre a região que o citam pelo nome.';

export const DEFINICAO_PESQUISA_REGIONAL_EN =
  'Regional research: municipalities that have not yet reached the minimum base of dedicated local studies; their pages gather regional studies that cite them by name.';

export const DEFINICAO_PESQUISA_REGIONAL_ES =
  'Investigación regional: municipios que aún no alcanzan la base mínima de estudios propios sobre el lugar; sus páginas reúnen estudios regionales que los citan por su nombre.';

export function totalCidadesRede(resumo: ResumoRedeMinimo): number {
  return (resumo.cidades || 0) + (resumo.cidadesRegionais || 0);
}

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

export function avisoSegundoNivelTexto(nome: string, qtdProprias = 0): string {
  if (qtdProprias === 1) {
    return (
      `Ainda não completamos a base mínima de estudos próprios sobre ${nome}. ` +
      `Os trabalhos abaixo reúnem o estudo próprio encontrado e pesquisas sobre a região de que ${nome} faz parte.`
    );
  }
  return (
    `Ainda não encontramos uma pesquisa feita só sobre ${nome}. ` +
    `Os trabalhos abaixo estudam a região de que ${nome} faz parte e citam o município.`
  );
}

export function avisoSegundoNivelTextoEn(nome: string, qtdProprias = 0): string {
  if (qtdProprias === 1) {
    return (
      `We have not yet reached the minimum base of dedicated local studies on ${nome}. ` +
      `The works below gather the dedicated study already found together with regional studies that cite the municipality.`
    );
  }
  return (
    `We have not yet found a dedicated research study solely about ${nome}. ` +
    `The works below study the region of which ${nome} is part and cite the municipality.`
  );
}

export function avisoSegundoNivelTextoEs(nome: string, qtdProprias = 0): string {
  if (qtdProprias === 1) {
    return (
      `Aún no alcanzamos la base mínima de estudios propios sobre ${nome}. ` +
      `Los trabajos siguientes reúnen el estudio propio encontrado junto con investigaciones regionales que citan al municipio.`
    );
  }
  return (
    `Aún no encontramos una investigación hecha exclusivamente sobre ${nome}. ` +
    `Los trabajos siguientes estudian la región de la que ${nome} forma parte y citan al municipio.`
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
