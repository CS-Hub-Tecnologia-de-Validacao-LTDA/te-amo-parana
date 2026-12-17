export type CategoriaId =
  | 'patrimonio'
  | 'natureza'
  | 'cultura'
  | 'sabores'
  | 'boemia'
  | 'lazer'
  | 'rural';

export type FaixaPreco = 'Gratuito' | '$' | '$$' | '$$$';

export type TipoCuradoria = 'patrimonio-publico' | 'curadoria-editorial' | 'anfitriao-parceiro';

export type RegiaoId =
  | 'eixo-5-norte-cafe'
  | 'eixo-2-tropas-campos'
  | 'eixo-1-porto-serra'
  | 'eixo-7-grande-curitiba'
  | 'eixo-3-peabiru'
  | 'eixo-6-oeste-fronteira'
  | 'eixo-4-araucaria-iguacu'
  | 'eixo-8-noroeste'
  | 'eixo-9-vale-ivai';

export type OdsCodigo = 'ODS4' | 'ODS8' | 'ODS10' | 'ODS11' | 'ODS12' | 'ODS15' | 'ODS17';

export type MomentoTag =
  | 'gratuito'
  | 'domingo'
  | 'noite'
  | 'criancas'
  | 'chuva'
  | 'por-do-sol';

export interface CategoriaMeta {
  id: CategoriaId;
  nome: string;
  nomeCurto: string;
  cor: string;
  corClara: string;
  descricao: string;
}

export interface Regiao {
  id: RegiaoId;
  eixoNumero?: number;
  modoLeitura?: boolean;
  nome: string;
  nomeCurto: string;
  nomePill?: string;
  cor: string;
  resumo: string;
  centro: [number, number]; // [lng, lat]
  zoom: number;
}

export interface OdsInfo {
  codigo: OdsCodigo;
  numero: number;
  titulo: string;
  metaTurismo: string;
  cor: string;
  corTextoClaro: string;
  corFundoSuave?: string;
  corTextoNoFundo: string;
  descricaoCurta: string;
}

export interface FotoRegistro {
  id: string;
  espaco: string;
  epoca: 'atual' | 'historica';
  arquivo: string;
  arquivoThumb?: string;
  legenda: string;
  dataTexto: string;
  autor: string;
  acervo: string;
  licenca: string;
  licencaUrl: string;
  origem: string;
  alterada: string;
  largura: number;
  altura: number;
  objectPosition?: string;
  /** Foto cedida por escrito (fora do Wikimedia Commons): quem cedeu, quando e por qual meio. */
  cessao?: { quem: string; data: string; como: string };
}

export interface DepoimentoLocal {
  texto: string;
  autoria: string;
}

export interface FonteFicha {
  label: string;
  url?: string;
}

export interface AcessibilidadeLocal {
  rampa?: string;
  banheiro?: string;
  piso?: string;
  estacionamento?: string;
  observacao?: string;
  fonte: string;
  data?: string;
}

export interface AtrativoDetalhe {
  porQueVisitar?: string;
  voceSabia?: string;
  dicaPratica?: string;
  acessibilidade?: string | AcessibilidadeLocal;
  acessibilidadeFonte?: string;
  situacaoConferencia?: string;
  conferidoEm?: string;
  conferidoRef?: string;
  confirmadoPor?: { quem: string; data: string; como?: string };
  fontes?: FonteFicha[];
  depoimento?: DepoimentoLocal;
}

export interface Atrativo {
  id: string;
  nome: string;
  nomeCurto: string;
  cidade: string;
  regiao: RegiaoId;
  categoria: CategoriaId;
  coords?: [number, number]; // [lng, lat] — ausente em registros modoLeitura (Regra 7)
  endereco: string;
  anoMarco: string;
  destaque?: boolean;
  comercial?: boolean;
  modoLeitura?: boolean;
  resumo: string;
  porQueVisitar?: string;
  voceSabia?: string;
  dicaPratica?: string;
  horarios: string;
  tempoVisita: string;
  acesso:
    | 'Gratuito'
    | 'Fachada / área externa'
    | 'Somente em eventos/jogos'
    | 'Consumo local'
    | 'Ingressos / agendamento';
  acessibilidade?: string;
  acessibilidadeFonte?: string;
  acessFonte?: boolean;
  situacaoConferencia?: string;
  fontes?: FonteFicha[];
  momentos: MomentoTag[];
  ods: OdsCodigo[];
  depoimento?: DepoimentoLocal;
  fotoPrincipal?: string;
  fotosExtras?: string[];
  linkOficial?: string;
  linkTeAmoLondrina?: string;
  seloEspecial?: string;
  subtipo?: string;
  faixaPreco?: FaixaPreco;
  imperdivel?: string;
  curadoria?: TipoCuradoria;
}

export interface Roteiro {
  somenteLeitura?: boolean;
  id: string;
  nome: string;
  subtitulo: string;
  escala: 'estadual' | 'regional';
  cidades: string[];
  cor: string;
  duracao: string;
  distanciaAprox: string;
  perfil: string;
  modo: string;
  descricao: string;
  avisoPratico?: string;
  ods: OdsCodigo[];
  paradas: string[]; // atrativo ids
}

export interface FonteReferencia {
  id: string;
  categoria:
    | 'material-parceria'
    | 'referencia-cartografica'
    | 'base-aberta'
    | 'camada-satelite'
    | 'bibliografia';
  titulo: string;
  autoria: string;
  descricao: string;
  url?: string;
}

export interface EstadoPassaporte {
  leituras?: Record<string, string>;
  visitados: Record<string, string>; // atrativoId -> YYYY-MM-DD
}
