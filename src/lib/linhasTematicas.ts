// Fonte única das 9 linhas temáticas canônicas do acervo (13c P6).
// Módulo puro (sem DOM/CSS/JSON) compatível com Vite e Node 22+ (native type stripping).

export type LinhaTematicaId =
  | 'povos-originarios'
  | 'memoria-negra'
  | 'rotas-historicas'
  | 'imigracoes-migracoes'
  | 'natureza-aguas'
  | 'sabores-saberes'
  | 'patrimonio-fe'
  | 'educacao-escola'
  | 'memoria-conflitos';

export interface LinhaTematicaMeta {
  id: LinhaTematicaId;
  nome: string;
  nomeEn: string;
  nomeEs: string;
  pergunta: string;
  nota: string;
}

export const LINHAS_TEMATICAS_META: LinhaTematicaMeta[] = [
  {
    id: 'povos-originarios',
    nome: 'Povos originários e primeiros caminhos',
    nomeEn: 'Indigenous peoples and early paths',
    nomeEs: 'Pueblos originarios y primeros caminos',
    pergunta: 'Quem já vivia neste território antes das cidades atuais e quais marcas permanecem vivas?',
    nota: 'Conteúdo transversal em todos os 9 eixos (Lei 11.645/2008). Terras indígenas e tekohas nunca têm localização publicada nem roteiro de visita sem acordo da comunidade e autorização da FUNAI.',
  },
  {
    id: 'memoria-negra',
    nome: 'Memória negra, clubes e resistências',
    nomeEn: 'Black memory, clubs and resistance',
    nomeEs: 'Memoria negra, clubes y resistencias',
    pergunta: 'Onde está — e onde foi apagada — a presença negra na história das cidades do Paraná?',
    nota: 'Conteúdo transversal em todos os 9 eixos (Lei 10.639/2003). Comunidades quilombolas e terreiros nunca têm endereço publicado; visitas a entidades dependem de acordo prévio.',
  },
  {
    id: 'rotas-historicas',
    nome: 'Tropeirismo, ferrovia, portos e fronteiras',
    nomeEn: 'Tropeirismo, railways, ports and borders',
    nomeEs: 'Tropeirismo, ferrocarril, puertos y fronteras',
    pergunta: 'Como os caminhos de terra, rios, portos e trilhos ligaram o litoral, os planaltos e o oeste?',
    nota: 'Integra o Caminho das Tropas, a Serra do Mar, os Caminhos do Peabiru (em modo leitura), a hidrovia do Iguaçu e a expansão ferroviária.',
  },
  {
    id: 'imigracoes-migracoes',
    nome: 'Imigrações, migrações e convivência',
    nomeEn: 'Immigration, migration and coexistence',
    nomeEs: 'Inmigraciones, migraciones y convivencia',
    pergunta: 'Como convivem (e disputam memória) as múltiplas origens que formaram cada região?',
    nota: 'Lê comunidades polonesas, ucranianas, italianas, holandesas, alemãs, judaicas, japonesas, árabes, suábias, paraguaias e migrantes internos sem apagar conflitos.',
  },
  {
    id: 'natureza-aguas',
    nome: 'Natureza, águas, geopatrimônio e clima',
    nomeEn: 'Nature, waters, geoheritage and climate',
    nomeEs: 'Naturaleza, aguas, geopatrimonio y clima',
    pergunta: 'De onde vêm as águas e paisagens do Paraná e como o clima e as obras humanas as transformam?',
    nota: 'Inclui parques nacionais e estaduais, aquífero cárstico, grandes rios, cheias históricas e eventos climáticos recentes com campo de situação conferida.',
  },
  {
    id: 'sabores-saberes',
    nome: 'Sabores, saberes e Indicações Geográficas',
    nomeEn: 'Flavors, crafts and Geographical Indications',
    nomeEs: 'Sabores, saberes e Indicaciones Geográficas',
    pergunta: 'O que o alimento e o trabalho contam sobre o lugar — da erva-mate e do café às 27 IGs do Paraná?',
    nota: 'Relaciona agricultura familiar, mercados municipais e as 27 Indicações Geográficas do Paraná (junho de 2026 — AEN), mantendo trabalhos de uso não comercial fora de páginas comerciais.',
  },
  {
    id: 'patrimonio-fe',
    nome: 'Patrimônio, fé e história da cidade',
    nomeEn: 'Heritage, faith and urban history',
    nomeEs: 'Patrimonio, fe e historia urbana',
    pergunta: 'Como centros históricos, igrejas, museus, praças e memórias urbanas guardam a formação das cidades paranaenses?',
    nota: 'Reúne estudos de patrimônio arquitetônico e imaterial, formação administrativa municipal, religiosidades e história urbana.',
  },
  {
    id: 'educacao-escola',
    nome: 'Educação, escolas e arquivos',
    nomeEn: 'Education, schools and archives',
    nomeEs: 'Educación, escuelas y archivos',
    pergunta: 'Como escolas, arquivos municipais e práticas pedagógicas moldaram a memória e o ensino em cada cidade?',
    nota: 'Agrupa história da educação paranaense, educação patrimonial, ensino de história local e acervos escolares e municipais.',
  },
  {
    id: 'memoria-conflitos',
    nome: 'Memória política, terra e conflitos',
    nomeEn: 'Political memory, land and conflicts',
    nomeEs: 'Memoria política, tierra y conflictos',
    pergunta: 'Quais disputas por terra, fronteira, poder local e direitos marcaram a formação do Paraná?',
    nota: 'Cobre Guerra do Contestado, Revolta dos Posseiros, conflitos fundiários e memória política regional sem apagar disputas.',
  },
];

export const ORDEM_LINHAS_TEMATICAS: LinhaTematicaId[] = LINHAS_TEMATICAS_META.map((l) => l.id);

export const LINHAS_TEMATICAS_IDS: Set<string> = new Set(ORDEM_LINHAS_TEMATICAS);

const MAPA_LINHAS = new Map<string, LinhaTematicaMeta>(LINHAS_TEMATICAS_META.map((l) => [l.id, l]));

export function nomeLinhaTematica(id: string | undefined, lang: 'pt' | 'en' | 'es' = 'pt'): string {
  if (!id) return '';
  const meta = MAPA_LINHAS.get(id);
  if (!meta) return id;
  if (lang === 'en') return meta.nomeEn;
  if (lang === 'es') return meta.nomeEs;
  return meta.nome;
}
