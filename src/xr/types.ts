export type ProvedorXR = 'panoramax' | 'wikimedia' | 'mapillary' | 'galeria-3d' | 'autoral-r2';

export type FormatoXR = 'equirectangular' | 'cilindrico' | 'galeria-3d' | 'splat-spz';

export type PaisagemSonoraXR = 'cachoeira' | 'litoral' | 'mata' | 'campos' | 'urbano' | 'patrimonio';

export interface CreditoXR {
  autor: string;
  licenca: string;
  licencaUrl: string;
  origemLabel: string;
  origemUrl: string;
  dataCaptura?: string;
}

export interface HotspotXR {
  id: string;
  titulo: string;
  texto: string;
  /** Azimute horizontal em graus (-180..180; 0 = frente inicial da esfera/câmara) */
  yaw: number;
  /** Elevação vertical em graus (-75..75; 0 = linha do horizonte) */
  pitch: number;
  direcaoCardeal?: string;
  distanciaTexto?: string;
  /** Permite saltar diretamente para outro atrativo no catálogo XR */
  destinoAtrativoId?: string;
  /** Permite alternar para outra vista dentro do mesmo ponto XR */
  destinoVistaId?: string;
}

export interface PainelGaleria3D {
  fotoId: string;
  arquivo: string;
  titulo: string;
  legenda: string;
  autor: string;
  licenca: string;
  licencaUrl: string;
  origemUrl: string;
  largura: number;
  altura: number;
  objectPosition?: string;
  atrativoId?: string;
}

export interface VistaXR {
  id: string;
  titulo: string;
  subtitulo?: string;
  provedor: ProvedorXR;
  formato: FormatoXR;
  /** URL 4K (3840px) da textura equiretangular 2:1 (desktop / headsets VR) */
  panoramaUrl?: string;
  /** URL intermediária otimizada para mobile (ex.: 1920px = ~7,4 MB VRAM) */
  panoramaUrlMobile?: string;
  /** URL de fallback leve (ex.: 1280px/960px) para redes lentas ou GPUs restritas */
  panoramaUrlFallback?: string;
  /** Arco horizontal em graus (130..260) para panoramas cilíndricos amplos */
  arcoCilindroDeg?: number;
  /** URL futura de 3D Gaussian Splat (.spz) no Cloudflare R2 */
  splatUrl?: string;
  /** IDs de fotos reais de src/data/fotos.json para a Câmara Panorâmica 3D */
  fotosGaleriaIds?: string[];
  /** Painéis hidratados em tempo de execução para a Câmara Panorâmica 3D */
  paineisGaleria?: PainelGaleria3D[];
  yawInicial?: number;
  pitchInicial?: number;
  fovInicial?: number;
  paisagemSonora: PaisagemSonoraXR;
  /** Cores [zênite, horizonte, chão] em hex para o domo atmosférico da Câmara 3D */
  paletaCeu?: [string, string, string];
  hotspots: HotspotXR[];
  credito?: CreditoXR;
}

export interface PontoXR {
  atrativoId: string;
  destaquePiloto?: boolean;
  tituloCurto?: string;
  vistas: VistaXR[];
}

export interface CatalogoXRArquivo {
  versao: string;
  atualizadoEm: string;
  pontos: PontoXR[];
}
