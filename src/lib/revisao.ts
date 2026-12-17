// Sinal público de revisão do acervo (decisão D22, 17/12/2026).
// Todo o conteúdo do atlas, inclusive as cidades do NRE de Londrina que entram no piloto,
// aparece como revisado por agente até existir leitura humana registrada.
// Não afirma parceria nem nomeia quem fará a leitura humana (Regra 12).

export type IdiomaAviso = 'pt' | 'en' | 'es';

export const AVISO_REVISAO: Record<IdiomaAviso, string> = {
  pt: 'Conteúdo revisado por agente de inteligência artificial, com leitura nas fontes públicas. Ainda não passou por revisão humana.',
  en: 'Content reviewed by an artificial intelligence agent, reading the public sources. It has not yet had a human review.',
  es: 'Contenido revisado por un agente de inteligencia artificial, con lectura en las fuentes públicas. Aún no pasó por revisión humana.',
};

export function avisoRevisaoHtml(lang: IdiomaAviso = 'pt'): string {
  return `<p class="aviso-revisao" data-aviso-revisao role="note">${AVISO_REVISAO[lang]}</p>`;
}

export type GrauConf = 'agente' | 'claude' | 'humano';

export const ROTULO_CONF: Record<GrauConf, string> = {
  agente: 'Revisada por agente',
  claude: 'Conferida na fonte por agente',
  humano: 'Conferida na fonte por pessoa',
};

export function rotuloConf(conf?: string | null): string {
  if (conf === 'claude' || conf === 'humano') return ROTULO_CONF[conf];
  return ROTULO_CONF.agente;
}
