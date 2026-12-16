import type maplibregl from 'maplibre-gl';
import type { Map as MapLibreMap, Marker } from 'maplibre-gl';
import { ATRATIVOS_POR_ID, CATEGORIAS, CATEGORIAS_POR_ID } from '../data/catalogo';
import { ehErroDeChunk, tentarRecarregarPorNovaVersao } from '../lib/chunkRecovery';
import {
  ENQUADRAMENTO_PARANA,
  LIMITES_PAN_PARANA,
  centroidesMesorregioes,
  criarMascaraEstadual,
  estaNoParana,
  suavizarRota,
} from '../lib/geo';
import { criarSpriteCluster, criarSpriteMedalhao, criarSpritePontoCompacto } from '../lib/mapaSprites';
import { ehModoLeitura } from '../lib/modoLeitura';
import type { Atrativo, CategoriaId, Regiao, Roteiro } from '../types';
import type { Mapa2DFallback } from './Mapa2DFallback';

const CENTRO_PADRAO: [number, number] = [-51.55, -24.72];
const ZOOM_PADRAO = 6.35;
const ZOOM_CLUSTER_LIMITE = 11.2;
const ZOOM_COMPACTO_LIMITE = 13.4;

const ESTILO_OPENFREEMAP = 'https://tiles.openfreemap.org/styles/positron';
const TILES_SATELITE_ESRI =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const ATRIBUICAO_SATELITE_ESRI = 'Tiles © Esri — Maxar, Earthstar Geographics, GIS User Community';

const CAMADAS_PROPRIAS = new Set([
  'mascara-estadual',
  'contorno-parana-borda',
  'mesorregioes-fill',
  'mesorregioes-line',
  'mesorregioes-labels',
  'rios-parana-halo',
  'rios-parana-linha',
  'rios-parana-rotulo',
  'roteiro-halo',
  'roteiro-linha',
  'roteiro-setas',
  'satelite-esri-layer',
  'atrativos-clusters',
  'atrativos-unclustered',
  'atrativos-flat-dots',
  'atrativos-route-lowzoom',
  'atrativos-flat-pins',
  'atrativos-flat-pins-zoom',
  'atrativos-selected-pin',
]);

const ESTILO_FALLBACK_LOCAL: maplibregl.StyleSpecification = {
  version: 8,
  name: 'Atlas Paraná (Offline)',
  sources: {},
  layers: [
    {
      id: 'fundo-papel',
      type: 'background',
      paint: { 'background-color': '#EFE8DA' },
    },
  ],
};

function prefereMovimentoReduzido(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Aplica a paleta "Atlas do Paraná" diretamente no JSON do estilo OpenFreeMap ANTES de entregá-lo
 * ao MapLibre: remove camadas `poi` e `building-3d`, força toponímia em português (`name:pt`)
 * para rios/cidades (ex.: Rio Iguaçu) e evita chamadas síncronas no boot.
 */
function patchearEstiloAtlasEmMemoria(estilo: maplibregl.StyleSpecification): maplibregl.StyleSpecification {
  if (!Array.isArray(estilo.layers)) return estilo;
  const camadasFiltradas: maplibregl.LayerSpecification[] = [];

  for (const raw of estilo.layers) {
    const id = raw.id.toLowerCase();
    if (raw.type === 'symbol' && id.includes('poi')) continue;
    if (raw.type === 'fill-extrusion' || id.includes('building-3d')) continue;

    const layer = {
      ...raw,
      paint: { ...(raw.paint as Record<string, unknown> | undefined) },
      ...(raw.layout ? { layout: { ...(raw.layout as Record<string, unknown>) } } : {}),
    } as maplibregl.LayerSpecification;
    const paint = (layer.paint || {}) as Record<string, unknown>;
    const layout = (layer.layout as Record<string, unknown> | undefined) || null;

    if (layer.type === 'background') {
      paint['background-color'] = '#EFE8DA';
    } else if (layer.type === 'fill') {
      if (id.includes('water')) {
        paint['fill-color'] = '#84B4CA';
      } else if (id.includes('park') || id.includes('wood') || id.includes('forest') || id.includes('grass') || id.includes('green')) {
        paint['fill-color'] = '#BFD7AF';
      } else if (id.includes('building')) {
        paint['fill-color'] = '#DFD2BC';
        paint['fill-outline-color'] = '#CFC0A7';
      } else if (id.includes('landuse') || id.includes('residential') || id.includes('landcover')) {
        paint['fill-color'] = '#EAE1D2';
      }
    } else if (layer.type === 'line') {
      if (id.includes('water')) {
        paint['line-color'] = '#6699B2';
      } else if (id.includes('motorway') || id.includes('trunk')) {
        paint['line-color'] = id.includes('casing') ? '#B07449' : '#E8C5A2';
      } else if (id.includes('primary') || id.includes('secondary')) {
        paint['line-color'] = id.includes('casing') ? '#CBBAA2' : '#FFFFFF';
      } else if (id.includes('road') || id.includes('street') || id.includes('minor') || id.includes('tertiary') || id.includes('highway')) {
        paint['line-color'] = id.includes('casing') ? '#D7C9B4' : '#FAF5EB';
      }
    } else if (layer.type === 'symbol') {
      paint['text-color'] = id.includes('water') ? '#2D5C70' : '#4A3B31';
      paint['text-halo-color'] = '#F5EFE3';
      paint['text-halo-width'] = 1.45;
      paint['text-halo-blur'] = 0;

      // Garante toponímia em português (ex.: Rio Iguaçu em vez de Iguazu River)
      const tf = layout?.['text-field'];
      if (layout && tf !== undefined) {
        const tfStr = JSON.stringify(tf);
        if (tfStr.includes('name:en') || tfStr.includes('name:latin') || tfStr.includes('"name"') || tfStr.includes('{name')) {
          layout['text-field'] = ['coalesce', ['get', 'name:pt'], ['get', 'name'], ['get', 'name:latin']];
        }
      }
    }

    (layer as { paint?: Record<string, unknown> }).paint = paint;
    if (layout) {
      (layer as { layout?: Record<string, unknown> }).layout = layout;
    }
    camadasFiltradas.push(layer);
  }

  return { ...estilo, layers: camadasFiltradas };
}

/**
 * Micro-separação geográfica determinística O(N) aplicada apenas para pontos praticamente coincidentes
 * (< ~28 m). Nunca desloca coordenadas em escala municipal/estadual — para paradas na mesma cidade
 * em rotas estaduais, a separação é feita em pixels de tela (`offsetTela`) apenas em zoom < 10.2!
 */
function separarCoordenadasQuaseCoincidentes(lista: Atrativo[]): Map<string, [number, number]> {
  const resultado = new Map<string, [number, number]>();
  const celulas = new Map<string, number>();
  const passo = 0.00028;

  for (const a of lista) {
    if (ehModoLeitura(a) || !Array.isArray(a.coords)) continue;
    const gx = Math.round(a.coords[0] / passo);
    const gy = Math.round(a.coords[1] / passo);
    const chave = `${gx}:${gy}`;
    const idx = celulas.get(chave) || 0;
    celulas.set(chave, idx + 1);

    if (idx === 0) {
      resultado.set(a.id, a.coords);
    } else {
      const ang = ((idx - 1) * 137.5 * Math.PI) / 180;
      const raio = 0.00018 * Math.sqrt(idx);
      resultado.set(a.id, [a.coords[0] + Math.cos(ang) * raio, a.coords[1] + Math.sin(ang) * raio]);
    }
  }

  return resultado;
}

/**
 * Calcula deslocamentos leves em PIXELS DE TELA (zero deslocamento geográfico!) para paradas
 * de rotas estaduais na mesma cidade em zoom estadual (< 10.2), impedindo sobreposição de números
 * sem mover nenhum pino para fora do município nem desconectar da seleção real.
 */
function calcularOffsetsTelaRoteiro(roteiroAtivo: Roteiro | null): Map<string, [number, number]> {
  const offsets = new Map<string, [number, number]>();
  if (!roteiroAtivo || roteiroAtivo.escala !== 'estadual') return offsets;

  const paradas = roteiroAtivo.paradas
    .map((id) => ATRATIVOS_POR_ID.get(id))
    .filter((a): a is Atrativo => Boolean(a));

  const porCidade = new Map<string, Atrativo[]>();
  for (const p of paradas) {
    const grp = porCidade.get(p.cidade);
    if (grp) grp.push(p);
    else porCidade.set(p.cidade, [p]);
  }

  for (const grp of porCidade.values()) {
    if (grp.length < 2) continue;
    let precisaSeparar = false;
    for (let i = 0; i < grp.length; i++) {
      for (let j = i + 1; j < grp.length; j++) {
        const ci = grp[i].coords;
        const cj = grp[j].coords;
        if (ci && cj && Math.hypot(ci[0] - cj[0], ci[1] - cj[1]) < 0.2) {
          precisaSeparar = true;
        }
      }
    }
    if (!precisaSeparar) continue;
    const raioPx = grp.length === 2 ? 19 : 23;
    grp.forEach((p, idx) => {
      const ang = grp.length === 2 ? (idx === 0 ? Math.PI : 0) : (idx / grp.length) * Math.PI * 2 - Math.PI / 2;
      offsets.set(p.id, [Math.round(Math.cos(ang) * raioPx), Math.round(5 + Math.sin(ang) * raioPx * 0.85)]);
    });
  }
  return offsets;
}

export interface OpcoesMapa {
  container: HTMLElement;
  onSelecionarAtrativo: (atrativo: Atrativo) => void;
  isSidebarVisivelDesktop?: () => boolean;
  onAviso?: (mensagem: string) => void;
  onSateliteAlterado?: (ativo: boolean) => void;
  onErroCamada?: (camada: 'mesorregioes' | 'rios') => void;
}

export class MapaInterativo {
  private ml: typeof maplibregl | null = null;
  private map: MapLibreMap | null = null;
  private fallback2d: Mapa2DFallback | null = null;
  private fallback2dPromise: Promise<Mapa2DFallback | null> | null = null;
  private usandoFallback2D = false;
  private destruido = false;
  private acaoPendenteFallback: (() => void) | null = null;
  private container: HTMLElement;

  // Máximo 2 marcadores DOM leves (label do ponto selecionado + GPS) — ZERO DOM Markers para os 108 pinos!
  private selectedLabelMarker: Marker | null = null;
  private hoverTooltipEl: HTMLDivElement | null = null;
  private userMarker: Marker | null = null;

  private onSelecionarAtrativo: (atrativo: Atrativo) => void;
  private isSidebarVisivelDesktop: () => boolean;
  private onAviso?: (mensagem: string) => void;
  private onSateliteAlterado?: (ativo: boolean) => void;
  private onErroCamada?: (camada: 'mesorregioes' | 'rios') => void;

  private camadasProntas = false;
  private mesorregioesCarregadas = false;
  private mesorregioesCarregando = false;
  private riosCarregados = false;
  private riosCarregando = false;
  private estiloVersao = 0;
  private modoOffline = false;
  private modoSatelite = false;
  private erroSateliteNotificado = false;
  private roteiroPendente: Roteiro | null = null;
  private mostrarMesorregioes = false;
  private mostrarRios = false;
  private selecionadoId: string | null = null;
  private ultimosAtrativos: Atrativo[] = [];
  private ultimosVisitados: Record<string, string> = {};
  private beforeLabelsId: string | undefined;
  private acaoPendenteBootWebGL: (() => void) | null = null;
  private coordsAjustadas = new Map<string, [number, number]>();
  private eventosGpuVinculados = false;
  private hoverRafId: number | null = null;
  private hoverPontoPendente: { x: number; y: number } | null = null;
  private canvasMouseLeaveHandler: (() => void) | null = null;
  private webglLostHandler: ((ev: Event) => void) | null = null;
  private webglRestoredHandler: (() => void) | null = null;
  private webglLostTimer: number | null = null;
  private resizeHandler: (() => void) | null = null;
  private keydownHandler: ((ev: KeyboardEvent) => void) | null = null;
  private blurHandler: (() => void) | null = null;
  private indiceTeclado = -1;
  private ultimaCameraWebGL: { center: [number, number]; zoom: number } | null = null;
  private ultimasCoordsUsuario: [number, number] | null = null;
  private viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1280;

  // Memoização de dados para evitar setData() no frame 0 do flyTo quando só selecionadoId muda
  private ultimaChaveDadosGeo = '';
  private ultimoSelectedKey = '__init__';
  private ultimoSelecionadoFiltro = '__init__';
  private ultimoModoCamadasKey = '';
  private ultimoRoteiroLinhaId: string | null | undefined = undefined;
  private clusterTinhaDados = false;
  private contornoCache: Parameters<typeof criarMascaraEstadual>[0] | null = null;
  private visibilidadeOriginalBase = new Map<string, 'visible' | 'none'>();

  constructor(opcoes: OpcoesMapa) {
    this.container = opcoes.container;
    this.onSelecionarAtrativo = opcoes.onSelecionarAtrativo;
    this.isSidebarVisivelDesktop = opcoes.isSidebarVisivelDesktop || (() => this.viewportWidth >= 960);
    this.onAviso = opcoes.onAviso;
    this.onSateliteAlterado = opcoes.onSateliteAlterado;
    this.onErroCamada = opcoes.onErroCamada;

    if (typeof window !== 'undefined') {
      this.resizeHandler = () => {
        this.viewportWidth = window.innerWidth;
      };
      window.addEventListener('resize', this.resizeHandler, { passive: true });
    }

    // Navegação acessível por teclado nos marcadores visíveis com retorno visual (WCAG 2.4.7)
    const obterIndicadorTeclado = (): HTMLDivElement => {
      let el = document.getElementById('mapa-foco-teclado') as HTMLDivElement | null;
      if (!el) {
        el = document.createElement('div');
        el.id = 'mapa-foco-teclado';
        el.className = 'mapa-foco-teclado';
        el.hidden = true;
        this.container.parentElement?.appendChild(el);
      }
      return el;
    };
    const esconderIndicadorTeclado = () => {
      const el = document.getElementById('mapa-foco-teclado');
      if (el) el.hidden = true;
    };
    const anunciarFocoTeclado = (a: Atrativo, idx: number, total: number) => {
      const texto = `${idx + 1} de ${total}: ${a.nome} (${a.cidade}) · Enter para abrir`;
      const live = document.getElementById('mapa-live');
      if (live) live.textContent = `${idx + 1} de ${total}: ${a.nome}, ${a.cidade}. Pressione Enter para abrir a ficha.`;
      const ind = obterIndicadorTeclado();
      ind.textContent = texto;
      ind.hidden = false;
      if (this.map && !ehModoLeitura(a) && Array.isArray(a.coords)) {
        const reduzido = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduzido) this.map.jumpTo({ center: a.coords });
        else this.map.easeTo({ center: a.coords, duration: 240 });
      }
    };
    this.keydownHandler = (ev: KeyboardEvent) => {
      if (this.usandoFallback2D || ev.target !== this.container) return;
      const lista = this.ultimosAtrativos;
      if (!lista.length) return;
      if (ev.key === 'Escape') {
        esconderIndicadorTeclado();
        return;
      }
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') {
        ev.preventDefault();
        this.indiceTeclado = (this.indiceTeclado + 1) % lista.length;
        anunciarFocoTeclado(lista[this.indiceTeclado], this.indiceTeclado, lista.length);
      } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') {
        ev.preventDefault();
        this.indiceTeclado = (this.indiceTeclado - 1 + lista.length) % lista.length;
        anunciarFocoTeclado(lista[this.indiceTeclado], this.indiceTeclado, lista.length);
      } else if ((ev.key === 'Enter' || ev.key === ' ') && this.indiceTeclado >= 0 && this.indiceTeclado < lista.length) {
        ev.preventDefault();
        esconderIndicadorTeclado();
        this.onSelecionarAtrativo(lista[this.indiceTeclado]);
      }
    };
    this.blurHandler = esconderIndicadorTeclado;
    this.container.addEventListener('keydown', this.keydownHandler);
    this.container.addEventListener('blur', this.blurHandler);

    const forcar2D =
      typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('modo') === '2d';

    if (forcar2D || !this.temSuporteWebGL()) {
      this.ativarFallback2D();
      return;
    }

    void this.inicializarMapaWebGL();
  }

  private temSuporteWebGL(): boolean {
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
      if (!gl) return false;
      (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')?.loseContext();
      return true;
    } catch {
      return false;
    }
  }

  private static ehErroDeChunk(erro: unknown): boolean {
    return ehErroDeChunk(erro);
  }

  private static tentarRecarregarPorNovaVersao(): boolean {
    return tentarRecarregarPorNovaVersao();
  }

  private async carregarEstiloBase(): Promise<maplibregl.StyleSpecification> {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 5500);
    try {
      const resp = await fetch(ESTILO_OPENFREEMAP, { signal: ctrl.signal });
      window.clearTimeout(timer);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = (await resp.json()) as maplibregl.StyleSpecification;
      return patchearEstiloAtlasEmMemoria(json);
    } catch {
      window.clearTimeout(timer);
      this.modoOffline = true;
      return ESTILO_FALLBACK_LOCAL;
    }
  }

  private async buscarContornoParana(): Promise<Parameters<typeof criarMascaraEstadual>[0] | null> {
    if (this.contornoCache) return this.contornoCache;
    try {
      const resp = await fetch('./geo/contorno-parana.geojson');
      if (!resp.ok) return null;
      const json = (await resp.json()) as Parameters<typeof criarMascaraEstadual>[0];
      this.contornoCache = json;
      return json;
    } catch {
      return null;
    }
  }

  private async inicializarMapaWebGL(): Promise<void> {
    // Carrega maplibre-gl (chunk dinâmico), estilo OpenFreeMap e contorno IBGE em PARALELO (0 cascata serial!)
    let mlModule: typeof import('maplibre-gl');
    let estiloInicial: maplibregl.StyleSpecification;
    try {
      const [mod, estilo] = await Promise.all([
        import('maplibre-gl'),
        this.carregarEstiloBase(),
        this.buscarContornoParana(),
      ]);
      mlModule = mod;
      estiloInicial = estilo;
    } catch (erro) {
      console.warn('[Te Amo Paraná] Falha ao carregar motor WebGL; ativando motor 2D:', erro);
      if (MapaInterativo.ehErroDeChunk(erro) && MapaInterativo.tentarRecarregarPorNovaVersao()) {
        return;
      }
      if (!this.destruido) this.ativarFallback2D();
      return;
    }
    if (this.destruido) return;

    // Se o evento vite:preloadError foi tratado, o import pode terminar sem
    // módulo mesmo sem rejeitar a Promise. O mapa 2D continua disponível.
    if (!mlModule) {
      this.ativarFallback2D();
      return;
    }
    const ml = ('default' in mlModule
      ? (mlModule as unknown as { default: typeof maplibregl }).default
      : mlModule) as typeof maplibregl;
    this.ml = ml;

    const dprTeto = this.viewportWidth < 960 ? 1.5 : 2;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, dprTeto);

    try {
      this.map = new ml.Map({
        container: this.container,
        style: estiloInicial,
        center: CENTRO_PADRAO,
        zoom: ZOOM_PADRAO,
        minZoom: 4.2,
        maxZoom: 18,
        maxPitch: 0,
        pitchWithRotate: false,
        fadeDuration: 80,
        refreshExpiredTiles: false,
        pixelRatio,
        maxBounds: LIMITES_PAN_PARANA,
        attributionControl: false,
        locale: {
          'Map.Title': 'Mapa interativo',
          'NavigationControl.ZoomIn': 'Aproximar',
          'NavigationControl.ZoomOut': 'Afastar',
          'NavigationControl.ResetBearing': 'Orientar para o norte',
          'AttributionControl.ToggleAttribution': 'Mostrar créditos do mapa',
        },
      });
      this.enquadrarParanaSeguro(this.map, false, 0);
    } catch (erro) {
      console.warn('[Te Amo Paraná] WebGL indisponível; ativando motor cartográfico 2D:', erro);
      this.ativarFallback2D();
      return;
    }

    const map = this.map;
    map.addControl(
      new ml.AttributionControl({
        compact: true,
        customAttribution: 'IBGE Malhas PR · OSM · Natural Earth',
      }),
      'bottom-right',
    );
    map.addControl(new ml.NavigationControl({ showCompass: true }), 'bottom-right');
    map.addControl(new ml.ScaleControl({ maxWidth: 96, unit: 'metric' }), 'bottom-left');

    if (this.viewportWidth < 960) {
      window.requestAnimationFrame(() => {
        const attrib = this.container.querySelector<HTMLElement>('.maplibregl-ctrl-attrib');
        if (attrib) {
          attrib.classList.remove('maplibregl-compact-show');
          attrib.removeAttribute('open');
        }
      });
    }

    this.hoverTooltipEl = document.createElement('div');
    this.hoverTooltipEl.className = 'mapa-gpu-tooltip';
    this.hoverTooltipEl.hidden = true;
    this.container.appendChild(this.hoverTooltipEl);

    map.on('styleimagemissing', (ev) => {
      const id = ev.id;
      if (id.startsWith('cluster-')) {
        const n = Number(id.slice(8)) || 2;
        if (!map.hasImage(id)) {
          map.addImage(id, criarSpriteCluster(n), { pixelRatio: 2 });
        }
      }
    });

    map.on('error', (ev) => {
      const sourceId = (ev as { sourceId?: string })?.sourceId;
      if (sourceId === 'satelite-esri') {
        if (this.modoSatelite && !this.erroSateliteNotificado) {
          this.erroSateliteNotificado = true;
          this.restaurarPreenchimentosBaseSobErroSatelite(map);
          this.onAviso?.('Imagens de satélite indisponíveis no momento; mantendo ruas e base legíveis.');
        }
      }
    });

    const dispararEstiloPronto = () => {
      this.camadasProntas = false;
      this.mesorregioesCarregadas = false;
      this.mesorregioesCarregando = false;
      this.riosCarregados = false;
      this.riosCarregando = false;
      this.ultimaChaveDadosGeo = '';
      this.ultimoSelectedKey = '__init__';
      this.ultimoSelecionadoFiltro = '__init__';
      this.ultimoModoCamadasKey = '';
      this.ultimoRoteiroLinhaId = undefined;
      this.clusterTinhaDados = false;
      this.visibilidadeOriginalBase.clear();
      const versao = ++this.estiloVersao;
      void this.prepararEstiloECamadas(versao);
    };

    map.on('style.load', dispararEstiloPronto);
    if (map.isStyleLoaded() && !this.camadasProntas) {
      dispararEstiloPronto();
    }

    map.on('movestart', () => {
      this.ocultarHoverTooltip();
    });

    // Se o sistema operacional/Chrome encerrar o contexto WebGL durante a sessão, migra para o motor 2D sem tela em branco
    const canvasGl = map.getCanvas();
    this.webglLostHandler = (ev: Event) => {
      ev.preventDefault();
      if (this.webglLostTimer !== null) window.clearTimeout(this.webglLostTimer);
      this.webglLostTimer = window.setTimeout(() => {
        this.webglLostTimer = null;
        if (this.destruido || this.usandoFallback2D) return;
        console.warn('[Te Amo Paraná] Contexto WebGL perdido; alternando automaticamente para motor 2D.');
        this.desmontarWebGLParaFallback2D();
      }, 1500);
    };
    this.webglRestoredHandler = () => {
      if (this.webglLostTimer !== null) {
        window.clearTimeout(this.webglLostTimer);
        this.webglLostTimer = null;
      }
    };
    canvasGl.addEventListener('webglcontextlost', this.webglLostHandler, false);
    canvasGl.addEventListener('webglcontextrestored', this.webglRestoredHandler, false);
  }

  private desmontarWebGLParaFallback2D(): void {
    this.estiloVersao++;
    if (this.hoverRafId !== null) {
      window.cancelAnimationFrame(this.hoverRafId);
      this.hoverRafId = null;
    }
    this.hoverPontoPendente = null;
    if (this.map) {
      try {
        const c = this.map.getCenter();
        const z = this.map.getZoom();
        if (Number.isFinite(c.lng) && Number.isFinite(c.lat) && Number.isFinite(z)) {
          this.ultimaCameraWebGL = { center: [c.lng, c.lat], zoom: z };
        }
      } catch {
        // segue com câmera padrão do Paraná
      }
      const canvas = this.map.getCanvas();
      if (this.canvasMouseLeaveHandler) {
        canvas.removeEventListener('mouseleave', this.canvasMouseLeaveHandler);
        this.canvasMouseLeaveHandler = null;
      }
      if (this.webglLostHandler) {
        canvas.removeEventListener('webglcontextlost', this.webglLostHandler);
        this.webglLostHandler = null;
      }
      if (this.webglRestoredHandler) {
        canvas.removeEventListener('webglcontextrestored', this.webglRestoredHandler);
        this.webglRestoredHandler = null;
      }
      this.selectedLabelMarker?.remove();
      this.selectedLabelMarker = null;
      this.userMarker?.remove();
      this.userMarker = null;
      this.hoverTooltipEl?.remove();
      this.hoverTooltipEl = null;
      this.map.remove();
      this.map = null;
    }
    this.camadasProntas = false;
    this.eventosGpuVinculados = false;
    this.ativarFallback2D();
  }

  public destroy(): void {
    this.destruido = true;
    this.acaoPendenteFallback = null;
    this.acaoPendenteBootWebGL = null;
    this.estiloVersao++;
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }
    if (this.keydownHandler) {
      this.container.removeEventListener('keydown', this.keydownHandler);
      this.keydownHandler = null;
    }
    if (this.blurHandler) {
      this.container.removeEventListener('blur', this.blurHandler);
      this.blurHandler = null;
    }
    if (this.hoverRafId !== null) {
      window.cancelAnimationFrame(this.hoverRafId);
      this.hoverRafId = null;
    }
    if (this.webglLostTimer !== null) {
      window.clearTimeout(this.webglLostTimer);
      this.webglLostTimer = null;
    }
    if (this.map) {
      try {
        const c = this.map.getCenter();
        const z = this.map.getZoom();
        if (Number.isFinite(c.lng) && Number.isFinite(c.lat) && Number.isFinite(z)) {
          this.ultimaCameraWebGL = { center: [c.lng, c.lat], zoom: z };
        }
      } catch {
        // segue com câmera padrão do Paraná
      }
      const canvas = this.map.getCanvas();
      if (this.canvasMouseLeaveHandler) {
        canvas.removeEventListener('mouseleave', this.canvasMouseLeaveHandler);
        this.canvasMouseLeaveHandler = null;
      }
      if (this.webglLostHandler) {
        canvas.removeEventListener('webglcontextlost', this.webglLostHandler);
        this.webglLostHandler = null;
      }
      if (this.webglRestoredHandler) {
        canvas.removeEventListener('webglcontextrestored', this.webglRestoredHandler);
        this.webglRestoredHandler = null;
      }
    }
    if (this.fallback2d) {
      this.fallback2d.destroy();
      this.fallback2d = null;
    }
    if (this.selectedLabelMarker) {
      this.selectedLabelMarker.remove();
      this.selectedLabelMarker = null;
    }
    if (this.hoverTooltipEl) {
      this.hoverTooltipEl.remove();
      this.hoverTooltipEl = null;
    }
    if (this.userMarker) {
      this.userMarker.remove();
      this.userMarker = null;
    }
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
  }

  private ativarFallback2D(): void {
    this.usandoFallback2D = true;
    this.container.removeAttribute('tabindex');
    // Preserva deep-link/ação de câmera pendente caso WebGL tenha falhado após o boot
    if (this.acaoPendenteBootWebGL && !this.acaoPendenteFallback) {
      this.acaoPendenteFallback = this.acaoPendenteBootWebGL;
      this.acaoPendenteBootWebGL = null;
    }
    this.fallback2dPromise = import('./Mapa2DFallback')
      .then(({ Mapa2DFallback }) => {
        if (this.destruido) return null;
        const mapa2d = new Mapa2DFallback({
          container: this.container,
          onSelecionarAtrativo: this.onSelecionarAtrativo,
          obterPaddingCamera: (fichaAberta) => this.obterPaddingCamera(fichaAberta),
          onAviso: this.onAviso,
          onErroCamada: this.onErroCamada,
        });
        this.fallback2d = mapa2d;
        mapa2d.alternarMesorregioes(this.mostrarMesorregioes);
        mapa2d.alternarRios(this.mostrarRios);
        mapa2d.alternarSatelite(this.modoSatelite);
        if (this.ultimaCameraWebGL && !this.acaoPendenteFallback) {
          mapa2d.definirCameraInicial(this.ultimaCameraWebGL.center, this.ultimaCameraWebGL.zoom);
        }
        if (this.ultimasCoordsUsuario) {
          mapa2d.definirPosicaoUsuario(this.ultimasCoordsUsuario, false);
        }
        if (this.ultimosAtrativos.length > 0) {
          mapa2d.atualizarMarcadores(
            this.ultimosAtrativos,
            this.ultimosVisitados,
            this.roteiroPendente,
            this.selecionadoId,
          );
        }
        if (this.acaoPendenteFallback) {
          const acao = this.acaoPendenteFallback;
          this.acaoPendenteFallback = null;
          acao();
        }
        return mapa2d;
      })
      .catch((erro: unknown) => {
        console.error('[Te Amo Paraná] Falha ao iniciar o motor cartográfico 2D:', erro);
        if (MapaInterativo.ehErroDeChunk(erro) && MapaInterativo.tentarRecarregarPorNovaVersao()) {
          return null;
        }
        if (!this.destruido) {
          this.renderizarFallbackSemWebGL(MapaInterativo.ehErroDeChunk(erro) ? 'atualizacao' : 'navegador');
        }
        return null;
      });
  }

  private renderizarFallbackSemWebGL(motivo: 'atualizacao' | 'navegador' = 'navegador'): void {
    const titulo =
      motivo === 'atualizacao'
        ? 'Nova versão do Atlas publicada'
        : 'Não foi possível carregar o mapa interativo';
    const descricao =
      motivo === 'atualizacao'
        ? 'Recarregue a página para baixar os arquivos atualizados do mapa. Todos os atrativos, roteiros e fotos seguem disponíveis no painel ao lado.'
        : 'Seu navegador bloqueou ou não conseguiu inicializar os motores gráficos (WebGL e Canvas 2D). Você pode tentar recarregar ou explorar todos os atrativos, roteiros, fotos e "Como chegar" pelo painel ao lado.';

    this.container.innerHTML = `
      <div class="mapa-sem-webgl" role="status">
        <h2>${titulo}</h2>
        <p>${descricao}</p>
        <div class="mapa-sem-webgl-acoes">
          <button type="button" class="btn-primario" id="btn-recarregar-mapa">Recarregar o Atlas</button>
          <a class="btn-secundario" href="./?modo=2d">Tentar Modo 2D leve</a>
        </div>
      </div>
    `;
    this.container.querySelector<HTMLButtonElement>('#btn-recarregar-mapa')?.addEventListener('click', () => {
      window.location.reload();
    });
  }

  /**
   * Calcula padding de câmera com clamping proporcional ao tamanho real do canvas,
   * prevenindo exceções de `fitBounds` em mobile landscape ou desktop estreito (960 px).
   */
  private obterPaddingCamera(fichaAberta: boolean): { top: number; bottom: number; left: number; right: number } {
    const cw = Math.max(200, this.container.clientWidth || this.viewportWidth || 800);
    const ch = Math.max(200, this.container.clientHeight || window.innerHeight || 600);

    let top: number;
    let bottom: number;
    let left: number;
    let right: number;

    if (this.viewportWidth < 960) {
      top = 58;
      bottom = 118;
      left = 30;
      right = 30;
    } else {
      top = 66;
      bottom = 52;
      left = this.isSidebarVisivelDesktop() ? 392 : 44;
      right = fichaAberta ? 458 : 44;
    }

    const maxHoriz = Math.max(0, cw - 150);
    if (left + right > maxHoriz && left + right > 0) {
      const f = maxHoriz / (left + right);
      left = Math.floor(left * f);
      right = Math.floor(right * f);
    }

    const maxVert = Math.max(0, ch - 130);
    if (top + bottom > maxVert && top + bottom > 0) {
      const f = maxVert / (top + bottom);
      top = Math.floor(top * f);
      bottom = Math.floor(bottom * f);
    }

    return { top, bottom, left, right };
  }

  private enquadrarParanaSeguro(map: MapLibreMap, fichaAberta: boolean, duration: number): void {
    const pad = this.obterPaddingCamera(fichaAberta);
    const cw = Math.max(200, this.container.clientWidth || this.viewportWidth || 800);
    const ch = Math.max(200, this.container.clientHeight || window.innerHeight || 600);
    const extraX = cw > 520 ? 12 : 4;
    const extraY = ch > 380 ? 8 : 2;
    try {
      // Zera eventual padding persistido por flyTo anterior (ex.: ficha fechada) antes de fitBounds
      map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
      map.fitBounds(ENQUADRAMENTO_PARANA, {
        padding: {
          top: pad.top + extraY,
          bottom: pad.bottom + extraY,
          left: pad.left + extraX,
          right: pad.right + extraX,
        },
        duration,
      });
    } catch {
      map.jumpTo({ center: CENTRO_PADRAO, zoom: ZOOM_PADRAO });
    }
  }

  /**
   * Restaura as cores editoriais do Atlas do Paraná ao retornar do modo Satélite,
   * respeitando a visibilidade original das camadas do estilo OpenFreeMap Positron.
   */
  private recolorirBasemapEditorial(map: MapLibreMap): void {
    const estilo = map.getStyle();
    if (!estilo || !Array.isArray(estilo.layers)) return;

    for (const layer of estilo.layers) {
      if (CAMADAS_PROPRIAS.has(layer.id)) continue;
      const id = layer.id.toLowerCase();
      const visOrig = this.visibilidadeOriginalBase.get(layer.id) ?? 'visible';
      try {
        if (layer.type === 'background') {
          map.setPaintProperty(layer.id, 'background-color', '#EFE8DA');
        } else if (layer.type === 'fill') {
          map.setLayoutProperty(layer.id, 'visibility', visOrig);
          if (id.includes('water')) {
            map.setPaintProperty(layer.id, 'fill-color', '#84B4CA');
          } else if (id.includes('park') || id.includes('wood') || id.includes('forest') || id.includes('grass') || id.includes('green')) {
            map.setPaintProperty(layer.id, 'fill-color', '#BFD7AF');
          } else if (id.includes('building')) {
            map.setPaintProperty(layer.id, 'fill-color', '#DFD2BC');
          } else if (id.includes('landuse') || id.includes('residential') || id.includes('landcover')) {
            map.setPaintProperty(layer.id, 'fill-color', '#EAE1D2');
          }
        } else if (layer.type === 'line') {
          map.setLayoutProperty(layer.id, 'visibility', visOrig);
          if (id.includes('water')) {
            map.setPaintProperty(layer.id, 'line-color', '#6699B2');
          } else if (id.includes('motorway') || id.includes('trunk')) {
            map.setPaintProperty(layer.id, 'line-color', id.includes('casing') ? '#B07449' : '#E8C5A2');
          } else if (id.includes('primary') || id.includes('secondary')) {
            map.setPaintProperty(layer.id, 'line-color', id.includes('casing') ? '#CBBAA2' : '#FFFFFF');
          } else if (id.includes('road') || id.includes('street') || id.includes('minor') || id.includes('tertiary') || id.includes('highway')) {
            map.setPaintProperty(layer.id, 'line-color', id.includes('casing') ? '#D7C9B4' : '#FAF5EB');
          }
        } else if (layer.type === 'symbol') {
          map.setPaintProperty(layer.id, 'text-color', id.includes('water') ? '#2D5C70' : '#4A3B31');
          map.setPaintProperty(layer.id, 'text-halo-color', '#F5EFE3');
          map.setPaintProperty(layer.id, 'text-halo-width', 1.45);
          map.setPaintProperty(layer.id, 'text-halo-blur', 0);
        }
      } catch {
        // Ignora propriedades inexistentes na camada específica
      }
    }
  }

  private encontrarPrimeiraCamadaRotulo(map: MapLibreMap): string | undefined {
    const layers = map.getStyle()?.layers || [];
    const rotulo = layers.find((l) => l.type === 'symbol' && !CAMADAS_PROPRIAS.has(l.id));
    return rotulo?.id;
  }

  private registrarSetaRoteiroSdf(map: MapLibreMap): void {
    if (map.hasImage('roteiro-seta')) return;
    const size = 24;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, size, size);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(8, 5.5);
    ctx.lineTo(16.5, 12);
    ctx.lineTo(8, 18.5);
    ctx.stroke();

    const imgData = ctx.getImageData(0, 0, size, size);
    map.addImage('roteiro-seta', imgData, { pixelRatio: 2, sdf: true });
  }

  private temSuporteGlyphs(map: MapLibreMap): boolean {
    return !this.modoOffline && Boolean(map.getStyle()?.glyphs);
  }

  private obterFonteEstilo(map: MapLibreMap): string[] {
    const layers = map.getStyle()?.layers || [];
    for (const l of layers) {
      if (l.type === 'symbol' && !CAMADAS_PROPRIAS.has(l.id)) {
        const font = (l.layout as Record<string, unknown> | undefined)?.['text-font'];
        if (Array.isArray(font) && font.length > 0 && typeof font[0] === 'string') {
          return font as string[];
        }
      }
    }
    return ['Noto Sans Regular'];
  }

  private garantirSpritePin(
    map: MapLibreMap,
    opts: {
      categoria: CategoriaId;
      cor: string;
      visitado: boolean;
      destaque: boolean;
      compacto: boolean;
      numeroRoteiro?: number;
      selecionado: boolean;
    },
  ): string {
    if (opts.compacto && typeof opts.numeroRoteiro !== 'number' && !opts.selecionado) {
      const id = `dot|${opts.cor}|${opts.visitado ? 1 : 0}`;
      if (!map.hasImage(id)) {
        map.addImage(id, criarSpritePontoCompacto(opts.cor, opts.visitado), { pixelRatio: 2 });
      }
      return id;
    }
    const id = `med|${opts.categoria}|${opts.cor}|${opts.visitado ? 1 : 0}|${opts.destaque ? 1 : 0}|${opts.numeroRoteiro ?? ''}|${opts.selecionado ? 1 : 0}`;
    if (!map.hasImage(id)) {
      map.addImage(
        id,
        criarSpriteMedalhao({
          categoria: opts.categoria,
          cor: opts.cor,
          visitado: opts.visitado,
          destaque: opts.destaque,
          numeroRoteiro: opts.numeroRoteiro,
          selecionado: opts.selecionado,
        }),
        { pixelRatio: 2 },
      );
    }
    return id;
  }

  private preAquecerSpritesSelecionados(map: MapLibreMap): void {
    const executar = () => {
      if (this.destruido || !this.map) return;
      for (const c of CATEGORIAS) {
        for (const destaque of [false, true]) {
          this.garantirSpritePin(map, {
            categoria: c.id,
            cor: c.cor,
            visitado: false,
            destaque,
            compacto: false,
            selecionado: true,
          });
        }
      }
    };
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
      .requestIdleCallback;
    if (typeof ric === 'function') {
      ric(executar, { timeout: 1200 });
    } else {
      window.setTimeout(executar, 350);
    }
  }

  private ocultarHoverTooltip(): void {
    if (this.hoverTooltipEl && !this.hoverTooltipEl.hidden) {
      this.hoverTooltipEl.hidden = true;
    }
  }

  private mostrarHoverTooltip(nome: string, x: number, y: number): void {
    if (!this.hoverTooltipEl || this.viewportWidth < 960) return;
    if (this.hoverTooltipEl.textContent !== nome) {
      this.hoverTooltipEl.textContent = nome;
    }
    this.hoverTooltipEl.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y - 38)}px, 0) translate(-50%, -100%)`;
    this.hoverTooltipEl.hidden = false;
  }

  private camadasInterativasPresentes(map: MapLibreMap): string[] {
    const candidatas = [
      'atrativos-selected-pin',
      'atrativos-clusters',
      'atrativos-route-lowzoom',
      'atrativos-flat-pins',
      'atrativos-flat-pins-zoom',
      'atrativos-unclustered',
      'atrativos-flat-dots',
    ];
    return candidatas.filter((id) => Boolean(map.getLayer(id)));
  }

  private montarCamadasGpuAtrativos(map: MapLibreMap): void {
    const vazio = { type: 'FeatureCollection' as const, features: [] };

    if (!map.getSource('atrativos-clustered')) {
      map.addSource('atrativos-clustered', {
        type: 'geojson',
        data: vazio,
        cluster: true,
        clusterMaxZoom: 10,
        clusterRadius: this.viewportWidth < 960 ? 44 : 48,
      });
    }

    if (!map.getSource('atrativos-flat')) {
      map.addSource('atrativos-flat', {
        type: 'geojson',
        data: vazio,
      });
    }

    // Fonte dedicada de 0–1 feature para o pino selecionado (elimina setData nos 108 pontos no frame 0 do flyTo!)
    if (!map.getSource('atrativos-selected')) {
      map.addSource('atrativos-selected', {
        type: 'geojson',
        data: vazio,
      });
    }

    // 1. Pontos avulsos não clusterizados (zoom < 11.2, escala estadual)
    if (!map.getLayer('atrativos-unclustered')) {
      map.addLayer({
        id: 'atrativos-unclustered',
        type: 'symbol',
        source: 'atrativos-clustered',
        maxzoom: ZOOM_CLUSTER_LIMITE,
        filter: ['all', ['!', ['has', 'point_count']], ['!=', ['get', 'id'], '']],
        layout: {
          'icon-image': ['get', 'spriteCompacto'],
          'icon-anchor': ['case', ['==', ['get', 'isCompacto'], 1], 'center', 'bottom'],
          'icon-offset': ['case', ['==', ['get', 'isCompacto'], 1], ['literal', [0, 0]], ['literal', [0, 5]]],
          'icon-size': 0.92,
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
          'symbol-sort-key': ['-', 10, ['get', 'prioridade']],
        },
        paint: {
          'icon-opacity': ['case', ['==', ['get', 'atenuado'], 1], 0.4, 1],
        },
      });
    }

    // 2. Badges de cluster nativos na GPU (zoom < 11.2, zero DOM markers!)
    if (!map.getLayer('atrativos-clusters')) {
      map.addLayer({
        id: 'atrativos-clusters',
        type: 'symbol',
        source: 'atrativos-clustered',
        maxzoom: ZOOM_CLUSTER_LIMITE,
        filter: ['has', 'point_count'],
        layout: {
          'icon-image': ['concat', 'cluster-', ['to-string', ['get', 'point_count']]],
          'icon-anchor': 'center',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
      });
    }

    // 3. Pontos compactos em zoom 11.2–13.4 (desenha abaixo dos medalhões de destaque)
    if (!map.getLayer('atrativos-flat-dots')) {
      map.addLayer({
        id: 'atrativos-flat-dots',
        type: 'symbol',
        source: 'atrativos-flat',
        minzoom: ZOOM_CLUSTER_LIMITE,
        maxzoom: ZOOM_COMPACTO_LIMITE,
        filter: ['all', ['==', ['get', 'isCompacto'], 1], ['!=', ['get', 'id'], '']],
        layout: {
          'icon-image': ['get', 'spriteCompacto'],
          'icon-anchor': 'center',
          'icon-size': ['case', ['==', ['get', 'atenuado'], 1], 0.85, 1],
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
        paint: {
          'icon-opacity': ['case', ['==', ['get', 'atenuado'], 1], 0.4, 1],
        },
      });
    }

    // 4a. Paradas de rota estadual em zoom amplo (< 10.2) com micro-afastamento em PIXELS DE TELA (zero deslocamento geográfico!)
    if (!map.getLayer('atrativos-route-lowzoom')) {
      map.addLayer({
        id: 'atrativos-route-lowzoom',
        type: 'symbol',
        source: 'atrativos-flat',
        minzoom: 0,
        maxzoom: 10.2,
        filter: ['all', ['==', ['get', 'isCompacto'], 0], ['!=', ['get', 'id'], '']],
        layout: {
          visibility: 'none',
          'icon-image': ['get', 'spriteFull'],
          'icon-anchor': 'bottom',
          'icon-offset': ['get', 'offsetTela'],
          'icon-size': ['case', ['==', ['get', 'atenuado'], 1], 0.78, 0.92],
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
          'symbol-sort-key': ['-', 10, ['get', 'prioridade']],
        },
        paint: {
          'icon-opacity': ['case', ['==', ['get', 'atenuado'], 1], 0.38, 1],
        },
      });
    }

    // 4b. Medalhões completos na GPU (coordenadas reais exatas em zoom urbano/regional e listas filtradas)
    if (!map.getLayer('atrativos-flat-pins')) {
      map.addLayer({
        id: 'atrativos-flat-pins',
        type: 'symbol',
        source: 'atrativos-flat',
        minzoom: ZOOM_CLUSTER_LIMITE,
        filter: ['all', ['==', ['get', 'isCompacto'], 0], ['!=', ['get', 'id'], '']],
        layout: {
          'icon-image': ['get', 'spriteFull'],
          'icon-anchor': 'bottom',
          'icon-offset': [0, 5],
          'icon-size': ['case', ['==', ['get', 'atenuado'], 1], 0.78, 0.92],
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
          'symbol-sort-key': ['-', 10, ['get', 'prioridade']],
        },
        paint: {
          'icon-opacity': ['case', ['==', ['get', 'atenuado'], 1], 0.38, 1],
        },
      });
    }

    // 4b. Upgrade automático dos pontos compactos para medalhões completos em zoom >= 13.4
    if (!map.getLayer('atrativos-flat-pins-zoom')) {
      map.addLayer({
        id: 'atrativos-flat-pins-zoom',
        type: 'symbol',
        source: 'atrativos-flat',
        minzoom: ZOOM_COMPACTO_LIMITE,
        filter: ['all', ['==', ['get', 'isCompacto'], 1], ['!=', ['get', 'id'], '']],
        layout: {
          'icon-image': ['get', 'spriteFull'],
          'icon-anchor': 'bottom',
          'icon-offset': [0, 5],
          'icon-size': ['case', ['==', ['get', 'atenuado'], 1], 0.78, 0.9],
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
          'symbol-sort-key': ['-', 10, ['get', 'prioridade']],
        },
        paint: {
          'icon-opacity': ['case', ['==', ['get', 'atenuado'], 1], 0.38, 1],
        },
      });
    }

    // 5. Pino selecionado sempre visível no topo em QUALQUER zoom via fonte dedicada de 1 feature
    if (!map.getLayer('atrativos-selected-pin')) {
      map.addLayer({
        id: 'atrativos-selected-pin',
        type: 'symbol',
        source: 'atrativos-selected',
        layout: {
          'icon-image': ['get', 'spriteSelected'],
          'icon-anchor': 'bottom',
          'icon-offset': [0, 5],
          'icon-size': 1.15,
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
      });
    }

    if (!this.eventosGpuVinculados) {
      this.eventosGpuVinculados = true;

      map.on('click', async (ev) => {
        const layers = this.camadasInterativasPresentes(map);
        if (layers.length === 0) return;
        const pad = 6;
        const hits = map.queryRenderedFeatures(
          [
            [ev.point.x - pad, ev.point.y - pad],
            [ev.point.x + pad, ev.point.y + pad],
          ],
          { layers },
        );
        if (hits.length === 0) return;

        const clusterHit = hits.find((f) => f.layer.id === 'atrativos-clusters');
        const selectedHit = hits.find((f) => f.layer.id === 'atrativos-selected-pin');
        const pinHit = selectedHit || hits.find((f) => f.layer.id !== 'atrativos-clusters');

        if (clusterHit && !selectedHit) {
          const clusterId = clusterHit.properties?.cluster_id;
          if (typeof clusterId === 'number' && clusterHit.geometry.type === 'Point') {
            const src = map.getSource('atrativos-clustered') as maplibregl.GeoJSONSource | undefined;
            const centro = clusterHit.geometry.coordinates as [number, number];
            if (src) {
              try {
                const expZoom = await src.getClusterExpansionZoom(clusterId);
                if (this.destruido || !this.map) return;
                const alvoZoom = Math.min(14.5, Math.max(expZoom + 0.5, ZOOM_CLUSTER_LIMITE + 0.35));
                this.map.flyTo({
                  center: centro,
                  zoom: alvoZoom,
                  padding: this.obterPaddingCamera(Boolean(this.selecionadoId)),
                  duration: prefereMovimentoReduzido() ? 0 : 520,
                });
                return;
              } catch {
                if (this.destruido || !this.map) return;
                this.map.flyTo({
                  center: centro,
                  zoom: Math.min(14.5, Math.max(this.map.getZoom() + 2.2, ZOOM_CLUSTER_LIMITE + 0.35)),
                  padding: this.obterPaddingCamera(Boolean(this.selecionadoId)),
                  duration: prefereMovimentoReduzido() ? 0 : 520,
                });
                return;
              }
            }
          }
        }

        const id = pinHit?.properties?.id;
        if (id) {
          const a = ATRATIVOS_POR_ID.get(String(id));
          if (a) this.onSelecionarAtrativo(a);
        }
      });

      const temMouseFino = typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;
      if (temMouseFino) {
        let ultimoCursor = '';
        const definirCursor = (c: string) => {
          if (!this.map || ultimoCursor === c) return;
          ultimoCursor = c;
          this.map.getCanvas().style.cursor = c;
        };

        map.on('mousemove', (ev) => {
          if (ev.originalEvent.buttons !== 0 || map.isMoving()) {
            this.ocultarHoverTooltip();
            definirCursor('');
            return;
          }
          this.hoverPontoPendente = { x: ev.point.x, y: ev.point.y };
          if (this.hoverRafId !== null) return;
          this.hoverRafId = window.requestAnimationFrame(() => {
            this.hoverRafId = null;
            const pt = this.hoverPontoPendente;
            if (!pt || !this.map || this.map.isMoving()) return;
            const layers = this.camadasInterativasPresentes(this.map);
            if (layers.length === 0) return;
            const hits = this.map.queryRenderedFeatures([pt.x, pt.y], { layers });
            if (hits.length === 0) {
              definirCursor('');
              this.ocultarHoverTooltip();
              return;
            }
            definirCursor('pointer');
            const top = hits[0];
            if (top.layer.id === 'atrativos-clusters') {
              const qtd = Number(top.properties?.point_count || 0);
              this.mostrarHoverTooltip(`${qtd} lugares nesta área — clique para aproximar`, pt.x, pt.y);
              return;
            }
            const id = String(top.properties?.id || '');
            const nome = String(top.properties?.nomeCurto || '');
            const cidade = String(top.properties?.cidade || '');
            if (!id || !nome || id === this.selecionadoId) {
              this.ocultarHoverTooltip();
              return;
            }
            const textoTip = cidade && this.map.getZoom() < 11.5 ? `${nome} · ${cidade}` : nome;
            this.mostrarHoverTooltip(textoTip, pt.x, pt.y);
          });
        });

        this.canvasMouseLeaveHandler = () => {
          definirCursor('');
          this.ocultarHoverTooltip();
        };
        map.getCanvas().addEventListener('mouseleave', this.canvasMouseLeaveHandler);
      }
    }
  }

  private async prepararEstiloECamadas(versao: number): Promise<void> {
    const map = this.map;
    if (!map || versao !== this.estiloVersao) return;

    const beforeLabels = this.encontrarPrimeiraCamadaRotulo(map);
    this.beforeLabelsId = beforeLabels;

    // Captura a visibilidade original das camadas base antes de qualquer troca para Satélite
    for (const layer of map.getStyle()?.layers || []) {
      if (CAMADAS_PROPRIAS.has(layer.id)) continue;
      const vis = (layer.layout as Record<string, unknown> | undefined)?.visibility === 'none' ? 'none' : 'visible';
      this.visibilidadeOriginalBase.set(layer.id, vis);
    }

    // 1. Monta IMEDIATAMENTE as camadas de roteiro e os 108 pinos GPU sem aguardar fetch adicional!
    if (!map.getSource('roteiro-ativo')) {
      map.addSource('roteiro-ativo', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer(
        {
          id: 'roteiro-halo',
          type: 'line',
          source: 'roteiro-ativo',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#FFFDF8',
            'line-width': 7.5,
            'line-opacity': 0.92,
          },
        },
        beforeLabels,
      );
      map.addLayer(
        {
          id: 'roteiro-linha',
          type: 'line',
          source: 'roteiro-ativo',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': ['coalesce', ['get', 'cor'], '#1B5E42'],
            'line-width': 3.5,
            'line-dasharray': [2.4, 1.4],
          },
        },
        beforeLabels,
      );
      this.registrarSetaRoteiroSdf(map);
      if (map.hasImage('roteiro-seta')) {
        map.addLayer({
          id: 'roteiro-setas',
          type: 'symbol',
          source: 'roteiro-ativo',
          layout: {
            'symbol-placement': 'line',
            'symbol-spacing': 82,
            'icon-image': 'roteiro-seta',
            'icon-size': 0.92,
            'icon-rotation-alignment': 'map',
            'icon-keep-upright': false,
            'icon-allow-overlap': true,
            'icon-ignore-placement': true,
          },
          paint: {
            'icon-color': ['coalesce', ['get', 'cor'], '#1B5E42'],
            'icon-halo-color': '#FFFDF8',
            'icon-halo-width': 1.5,
          },
        });
      }
    }

    this.montarCamadasGpuAtrativos(map);
    this.camadasProntas = true;

    if (this.ultimosAtrativos.length > 0) {
      this.atualizarMarcadores(
        this.ultimosAtrativos,
        this.ultimosVisitados,
        this.roteiroPendente,
        this.selecionadoId,
      );
    }

    // 2. Máscara estadual oficial do Paraná (já pré-buscada em paralelo no boot — 0 espera serial!)
    const contornoData = await this.buscarContornoParana();
    if (versao !== this.estiloVersao || !this.map) return;
    if (contornoData) {
      const mascara = criarMascaraEstadual(contornoData);
      const ancoraContorno = map.getLayer('roteiro-halo') ? 'roteiro-halo' : beforeLabels;
      if (!map.getSource('parana-mascara')) {
        map.addSource('parana-mascara', { type: 'geojson', data: mascara });
        map.addLayer(
          {
            id: 'mascara-estadual',
            type: 'fill',
            source: 'parana-mascara',
            paint: {
              'fill-color': this.modoSatelite ? '#0E1411' : '#D7CBB6',
              'fill-opacity': this.modoSatelite ? 0.52 : 0.42,
            },
          },
          ancoraContorno,
        );
      }
      if (!map.getSource('parana-contorno')) {
        map.addSource('parana-contorno', { type: 'geojson', data: contornoData });
        map.addLayer(
          {
            id: 'contorno-parana-borda',
            type: 'line',
            source: 'parana-contorno',
            paint: {
              'line-color': this.modoSatelite ? '#E5B95C' : '#1B5E42',
              'line-width': ['interpolate', ['linear'], ['zoom'], 5.5, 1.8, 10, 2.4],
              'line-opacity': this.modoSatelite ? 0.92 : 0.72,
            },
          },
          ancoraContorno,
        );
      }
    }

    if (this.mostrarMesorregioes) {
      void this.carregarCamadaMesorregioes();
    }
    if (this.mostrarRios) {
      void this.carregarCamadaRios();
    }
    if (this.modoSatelite) {
      if (this.modoOffline) {
        this.modoSatelite = false;
        this.onSateliteAlterado?.(false);
        this.onAviso?.('O modo Satélite requer conexão com a internet; exibindo mapa local.');
      } else {
        this.aplicarModoSatelite(map);
      }
    }
    if (this.acaoPendenteBootWebGL) {
      const acao = this.acaoPendenteBootWebGL;
      this.acaoPendenteBootWebGL = null;
      acao();
    }
    this.preAquecerSpritesSelecionados(map);
  }

  /**
   * Lazy-load das 10 Mesorregiões oficiais do Paraná (IBGE, 19,7 KB) somente quando o usuário ativa a camada.
   */
  private async carregarCamadaMesorregioes(): Promise<void> {
    const map = this.map;
    if (!map || this.mesorregioesCarregadas || this.mesorregioesCarregando) return;
    this.mesorregioesCarregando = true;
    const versao = this.estiloVersao;

    try {
      const resp = await fetch('./geo/mesorregioes-parana.geojson');
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      if (versao !== this.estiloVersao || !this.map) return;
      const mesoData = await resp.json();
      if (versao !== this.estiloVersao || !this.map || map.getSource('parana-mesorregioes')) return;

      const centroides = centroidesMesorregioes(mesoData);
      const vis = this.mostrarMesorregioes ? 'visible' : 'none';

      map.addSource('parana-mesorregioes', { type: 'geojson', data: mesoData });
      map.addLayer(
        {
          id: 'mesorregioes-fill',
          type: 'fill',
          source: 'parana-mesorregioes',
          paint: {
            'fill-color': this.modoSatelite ? '#F4C97A' : '#1B5E42',
            'fill-opacity': this.modoSatelite ? 0.06 : 0.04,
          },
          layout: { visibility: vis },
        },
        this.beforeLabelsId,
      );
      map.addLayer(
        {
          id: 'mesorregioes-line',
          type: 'line',
          source: 'parana-mesorregioes',
          paint: {
            'line-color': this.modoSatelite ? '#F4C97A' : '#1B5E42',
            'line-width': ['interpolate', ['linear'], ['zoom'], 5.5, 1.2, 9.5, 1.8],
            'line-dasharray': [5, 3],
            'line-opacity': this.modoSatelite ? 0.85 : 0.62,
          },
          layout: { visibility: vis },
        },
        this.beforeLabelsId,
      );

      if (!map.getSource('mesorregioes-nomes') && this.temSuporteGlyphs(map)) {
        map.addSource('mesorregioes-nomes', { type: 'geojson', data: centroides });
        map.addLayer(
          {
            id: 'mesorregioes-labels',
            type: 'symbol',
            source: 'mesorregioes-nomes',
            minzoom: 5.5,
            maxzoom: 9.8,
            layout: {
              visibility: vis,
              'text-font': this.obterFonteEstilo(map),
              'text-field': ['get', 'nome'],
              'text-size': ['interpolate', ['linear'], ['zoom'], 5.8, 9.5, 8.5, 11.5],
              'text-letter-spacing': 0.14,
              'text-allow-overlap': false,
            },
            paint: {
              'text-color': this.modoSatelite ? '#FFFDF8' : '#164A34',
              'text-halo-color': this.modoSatelite ? 'rgba(16, 11, 8, 0.92)' : '#F5EFE3',
              'text-halo-width': 1.8,
            },
          },
          map.getLayer('atrativos-unclustered') ? 'atrativos-unclustered' : undefined,
        );
      }

      this.mesorregioesCarregadas = true;
    } catch {
      this.mostrarMesorregioes = false;
      this.onErroCamada?.('mesorregioes');
      this.onAviso?.('Não foi possível carregar a camada de Mesorregiões IBGE agora.');
    } finally {
      this.mesorregioesCarregando = false;
    }
  }

  /**
   * Lazy-load dos Grandes Rios do Paraná (OSM + Natural Earth, ~12 KB) somente quando ativado.
   */
  private async carregarCamadaRios(): Promise<void> {
    const map = this.map;
    if (!map || this.riosCarregados || this.riosCarregando) return;
    this.riosCarregando = true;
    const versao = this.estiloVersao;

    try {
      const resp = await fetch('./geo/rios-parana.geojson');
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      if (versao !== this.estiloVersao || !this.map) return;
      const data = await resp.json();
      if (versao !== this.estiloVersao || !this.map || map.getSource('parana-rios')) return;

      map.addSource('parana-rios', { type: 'geojson', data });
      const vis = this.mostrarRios ? 'visible' : 'none';

      map.addLayer(
        {
          id: 'rios-parana-halo',
          type: 'line',
          source: 'parana-rios',
          layout: { visibility: vis, 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': this.modoSatelite ? 'rgba(12, 24, 34, 0.72)' : 'rgba(245, 239, 227, 0.86)',
            'line-width': ['interpolate', ['linear'], ['zoom'], 5.5, 3.8, 10, 5.5],
          },
        },
        this.beforeLabelsId,
      );
      map.addLayer(
        {
          id: 'rios-parana-linha',
          type: 'line',
          source: 'parana-rios',
          layout: { visibility: vis, 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': this.modoSatelite ? '#7DD3FC' : '#236F96',
            'line-width': ['interpolate', ['linear'], ['zoom'], 5.5, 1.9, 10, 3.0],
            'line-opacity': 0.88,
          },
        },
        this.beforeLabelsId,
      );
      if (this.temSuporteGlyphs(map)) {
        map.addLayer(
          {
            id: 'rios-parana-rotulo',
            type: 'symbol',
            source: 'parana-rios',
            minzoom: 6.0,
            layout: {
              visibility: vis,
              'text-font': this.obterFonteEstilo(map),
              'symbol-placement': 'line',
              'symbol-spacing': 320,
              'text-field': ['get', 'nome'],
              'text-size': 10.5,
              'text-letter-spacing': 0.12,
            },
            paint: {
              'text-color': this.modoSatelite ? '#BAE6FD' : '#185473',
              'text-halo-color': this.modoSatelite ? 'rgba(12, 18, 22, 0.92)' : '#F5EFE3',
              'text-halo-width': 1.6,
            },
          },
          map.getLayer('atrativos-unclustered') ? 'atrativos-unclustered' : undefined,
        );
      }
      this.riosCarregados = true;
    } catch {
      this.mostrarRios = false;
      this.onErroCamada?.('rios');
      this.onAviso?.('Não foi possível carregar a camada de Grandes Rios agora.');
    } finally {
      this.riosCarregando = false;
    }
  }

  /**
   * Atualiza as fontes GeoJSON nativas na GPU (0 DOM Markers para 108 atrativos!).
   * Quando apenas `selecionadoId` muda (clique em pino/card ou fechar ficha), NÃO chama setData()
   * nos 108 pontos nem reconstrói o Supercluster — atualiza apenas a fonte dedicada de 1 feature
   * e o filtro GPU instantâneo, preservando 60 fps cravados no frame 0 do flyTo!
   */
  public atualizarMarcadores(
    atrativosVisiveis: Atrativo[],
    visitados: Record<string, string>,
    roteiroAtivo: Roteiro | null,
    selecionadoId: string | null,
  ): void {
    this.ultimosAtrativos = atrativosVisiveis;
    this.ultimosVisitados = visitados;
    this.roteiroPendente = roteiroAtivo;
    this.selecionadoId = selecionadoId;

    if (this.fallback2d) {
      this.fallback2d.atualizarMarcadores(atrativosVisiveis, visitados, roteiroAtivo, selecionadoId);
      return;
    }

    const map = this.map;
    if (!map || !this.camadasProntas) return;

    const ordemRoteiro = new Map<string, number>();
    if (roteiroAtivo) {
      roteiroAtivo.paradas.forEach((id, idx) => ordemRoteiro.set(id, idx + 1));
    }

    const usarCluster = !roteiroAtivo && atrativosVisiveis.length > 35;
    const permitirCompacto = !roteiroAtivo && atrativosVisiveis.length > 26;

    // Assinatura de dados independente de selecionadoId (pula setData duplo quando só seleção mudou!)
    const visitadosKey = Object.keys(visitados).sort().join(',');
    const idsKey = atrativosVisiveis.map((a) => a.id).join(',');
    const chaveDadosGeo = `${roteiroAtivo?.id ?? ''}|${usarCluster ? 1 : 0}|${permitirCompacto ? 1 : 0}|${visitadosKey}|${idsKey}`;

    if (chaveDadosGeo !== this.ultimaChaveDadosGeo) {
      this.ultimaChaveDadosGeo = chaveDadosGeo;
      this.indiceTeclado = -1;
      this.coordsAjustadas = separarCoordenadasQuaseCoincidentes(atrativosVisiveis);
      const offsetsTela = calcularOffsetsTelaRoteiro(roteiroAtivo);

      type FeaturePontoAtrativo = {
        type: 'Feature';
        geometry: { type: 'Point'; coordinates: [number, number] };
        properties: {
          id: string;
          nomeCurto: string;
          cidade: string;
          spriteFull: string;
          spriteCompacto: string;
          isCompacto: number;
          atenuado: number;
          prioridade: number;
          offsetTela: [number, number];
        };
      };

      const featuresFlat: FeaturePontoAtrativo[] = [];
      const featuresCluster: FeaturePontoAtrativo[] = [];

      for (const a of atrativosVisiveis) {
        const cat = CATEGORIAS_POR_ID.get(a.categoria);
        const numeroRoteiro = ordemRoteiro.get(a.id);
        const emRoteiro = typeof numeroRoteiro === 'number';
        const corPin = emRoteiro && roteiroAtivo ? roteiroAtivo.cor : cat?.cor || '#1B5E42';
        const visitado = Boolean(visitados[a.id]);
        const atenuado = Boolean(roteiroAtivo && !emRoteiro);
        const isCompacto = (permitirCompacto && !a.destaque && !visitado && !emRoteiro) || atenuado ? 1 : 0;
        const prioridade = emRoteiro ? 4 : a.destaque ? 3 : atenuado ? 0 : 1;

        const spriteFull = this.garantirSpritePin(map, {
          categoria: a.categoria,
          cor: corPin,
          visitado,
          destaque: Boolean(a.destaque),
          compacto: false,
          numeroRoteiro,
          selecionado: false,
        });

        const spriteCompacto =
          isCompacto === 1
            ? this.garantirSpritePin(map, {
                categoria: a.categoria,
                cor: corPin,
                visitado,
                destaque: false,
                compacto: true,
                selecionado: false,
              })
            : spriteFull;

        const coords = this.coordsAjustadas.get(a.id) || a.coords;
        if (!coords) continue;
        const offsetTela: [number, number] = offsetsTela.get(a.id) ?? [0, 5];
        const feat: FeaturePontoAtrativo = {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: coords },
          properties: {
            id: a.id,
            nomeCurto: a.nomeCurto,
            cidade: a.cidade,
            spriteFull,
            spriteCompacto,
            isCompacto,
            atenuado: atenuado ? 1 : 0,
            prioridade,
            offsetTela,
          },
        };

        featuresFlat.push(feat);
        if (usarCluster && a.coords) {
          featuresCluster.push({
            ...feat,
            geometry: { type: 'Point', coordinates: a.coords },
          });
        }
      }

      const srcCluster = map.getSource('atrativos-clustered') as maplibregl.GeoJSONSource | undefined;
      const srcFlat = map.getSource('atrativos-flat') as maplibregl.GeoJSONSource | undefined;

      if (srcCluster) {
        if (usarCluster) {
          srcCluster.setData({ type: 'FeatureCollection', features: featuresCluster });
          this.clusterTinhaDados = true;
        } else if (this.clusterTinhaDados) {
          srcCluster.setData({ type: 'FeatureCollection', features: [] });
          this.clusterTinhaDados = false;
        }
      }
      if (srcFlat) {
        srcFlat.setData({ type: 'FeatureCollection', features: featuresFlat });
      }
    }

    // Atualiza APENAS a fonte dedicada de 0–1 feature do pino selecionado (com memoização contra setData vazio)
    const atrativoSelVisivel = selecionadoId ? atrativosVisiveis.find((a) => a.id === selecionadoId) ?? null : null;
    const selIdEfetivo = atrativoSelVisivel?.id ?? '';
    const selVisitado = atrativoSelVisivel ? Boolean(visitados[atrativoSelVisivel.id]) : false;
    const selNumRot = atrativoSelVisivel ? ordemRoteiro.get(atrativoSelVisivel.id) : undefined;
    const selectedKey = `${selIdEfetivo}|${selVisitado ? 1 : 0}|${roteiroAtivo?.id ?? ''}|${selNumRot ?? ''}`;
    const srcSelected = map.getSource('atrativos-selected') as maplibregl.GeoJSONSource | undefined;
    if (srcSelected && selectedKey !== this.ultimoSelectedKey) {
      this.ultimoSelectedKey = selectedKey;
      if (atrativoSelVisivel) {
        const cat = CATEGORIAS_POR_ID.get(atrativoSelVisivel.categoria);
        const emRoteiro = typeof selNumRot === 'number';
        const corPin = emRoteiro && roteiroAtivo ? roteiroAtivo.cor : cat?.cor || '#1B5E42';
        const spriteSelected = this.garantirSpritePin(map, {
          categoria: atrativoSelVisivel.categoria,
          cor: corPin,
          visitado: selVisitado,
          destaque: Boolean(atrativoSelVisivel.destaque),
          compacto: false,
          numeroRoteiro: selNumRot,
          selecionado: true,
        });
        const coords = this.coordsAjustadas.get(atrativoSelVisivel.id) || atrativoSelVisivel.coords;
        srcSelected.setData({
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              geometry: { type: 'Point', coordinates: coords },
              properties: {
                id: atrativoSelVisivel.id,
                nomeCurto: atrativoSelVisivel.nomeCurto,
                cidade: atrativoSelVisivel.cidade,
                spriteSelected,
              },
            },
          ],
        });
      } else {
        srcSelected.setData({ type: 'FeatureCollection', features: [] });
      }
    }

    if (selIdEfetivo !== this.ultimoSelecionadoFiltro) {
      this.ultimoSelecionadoFiltro = selIdEfetivo;
      if (map.getLayer('atrativos-unclustered')) {
        map.setFilter('atrativos-unclustered', ['all', ['!', ['has', 'point_count']], ['!=', ['get', 'id'], selIdEfetivo]]);
      }
      if (map.getLayer('atrativos-flat-dots')) {
        map.setFilter('atrativos-flat-dots', ['all', ['==', ['get', 'isCompacto'], 1], ['!=', ['get', 'id'], selIdEfetivo]]);
      }
      if (map.getLayer('atrativos-route-lowzoom')) {
        map.setFilter('atrativos-route-lowzoom', ['all', ['==', ['get', 'isCompacto'], 0], ['!=', ['get', 'id'], selIdEfetivo]]);
      }
      if (map.getLayer('atrativos-flat-pins')) {
        map.setFilter('atrativos-flat-pins', ['all', ['==', ['get', 'isCompacto'], 0], ['!=', ['get', 'id'], selIdEfetivo]]);
      }
      if (map.getLayer('atrativos-flat-pins-zoom')) {
        map.setFilter('atrativos-flat-pins-zoom', ['all', ['==', ['get', 'isCompacto'], 1], ['!=', ['get', 'id'], selIdEfetivo]]);
      }
    }

    const modoCamadasKey = `${usarCluster ? 1 : 0}|${permitirCompacto ? 1 : 0}|${roteiroAtivo ? (roteiroAtivo.escala === 'estadual' ? 2 : 1) : 0}`;
    if (modoCamadasKey !== this.ultimoModoCamadasKey) {
      this.ultimoModoCamadasKey = modoCamadasKey;
      const usarOffsetEstadual = Boolean(roteiroAtivo && roteiroAtivo.escala === 'estadual');
      if (map.getLayer('atrativos-clusters')) {
        map.setLayoutProperty('atrativos-clusters', 'visibility', usarCluster ? 'visible' : 'none');
      }
      if (map.getLayer('atrativos-unclustered')) {
        map.setLayoutProperty('atrativos-unclustered', 'visibility', usarCluster ? 'visible' : 'none');
      }
      if (map.getLayer('atrativos-flat-dots')) {
        map.setLayerZoomRange(
          'atrativos-flat-dots',
          usarCluster ? ZOOM_CLUSTER_LIMITE : 0,
          roteiroAtivo ? 24 : ZOOM_COMPACTO_LIMITE,
        );
        map.setLayoutProperty('atrativos-flat-dots', 'visibility', permitirCompacto || roteiroAtivo ? 'visible' : 'none');
      }
      if (map.getLayer('atrativos-route-lowzoom')) {
        map.setLayoutProperty('atrativos-route-lowzoom', 'visibility', usarOffsetEstadual ? 'visible' : 'none');
      }
      if (map.getLayer('atrativos-flat-pins')) {
        const minZ = usarCluster ? ZOOM_CLUSTER_LIMITE : usarOffsetEstadual ? 10.2 : 0;
        map.setLayerZoomRange('atrativos-flat-pins', minZ, 24);
      }
      if (map.getLayer('atrativos-flat-pins-zoom')) {
        map.setLayoutProperty('atrativos-flat-pins-zoom', 'visibility', permitirCompacto ? 'visible' : 'none');
      }
    }

    // Label única ultraleve apenas quando o ponto selecionado está entre os atrativos visíveis (zero pill órfã!)
    this.atualizarLabelSelecionado(map, atrativoSelVisivel);

    const roteiroLinhaId = roteiroAtivo?.id ?? null;
    if (roteiroLinhaId !== this.ultimoRoteiroLinhaId) {
      this.ultimoRoteiroLinhaId = roteiroLinhaId;
      this.desenharLinhaRoteiro(roteiroAtivo);
    }
  }

  private atualizarLabelSelecionado(map: MapLibreMap, atrativo: Atrativo | null): void {
    if (!atrativo || !this.ml) {
      if (this.selectedLabelMarker) {
        this.selectedLabelMarker.remove();
        this.selectedLabelMarker = null;
      }
      return;
    }
    const coords = this.coordsAjustadas.get(atrativo.id) || atrativo.coords;
    if (!coords) return;

    if (!this.selectedLabelMarker) {
      const el = document.createElement('div');
      el.className = 'mapa-selected-pill';
      el.textContent = atrativo.nomeCurto;
      this.selectedLabelMarker = new this.ml.Marker({
        element: el,
        anchor: 'bottom',
        offset: [0, -54],
      })
        .setLngLat(coords)
        .addTo(map);
    } else {
      this.selectedLabelMarker.getElement().textContent = atrativo.nomeCurto;
      this.selectedLabelMarker.setLngLat(coords);
    }
  }

  private desenharLinhaRoteiro(roteiro: Roteiro | null): void {
    const map = this.map;
    if (!map) return;
    const src = map.getSource('roteiro-ativo') as maplibregl.GeoJSONSource | undefined;
    if (!src) return;

    if (!roteiro || roteiro.somenteLeitura) {
      src.setData({ type: 'FeatureCollection', features: [] });
      return;
    }

    const pontos: [number, number][] = [];
    for (const id of roteiro.paradas) {
      const a = ATRATIVOS_POR_ID.get(id);
      if (a && !ehModoLeitura(a) && Array.isArray(a.coords)) pontos.push(a.coords);
    }

    const linhaSuave = suavizarRota(pontos, 14);
    src.setData({
      type: 'FeatureCollection',
      features:
        linhaSuave.length >= 2
          ? [
              {
                type: 'Feature',
                properties: { id: roteiro.id, cor: roteiro.cor },
                geometry: { type: 'LineString', coordinates: linhaSuave },
              },
            ]
          : [],
    });
  }

  public voarParaAtrativo(atrativo: Atrativo, fichaAberta = true): void {
    this.selecionadoId = atrativo.id;
    if (ehModoLeitura(atrativo) || !Array.isArray(atrativo.coords)) return;
    if (this.fallback2d) {
      this.fallback2d.voarParaAtrativo(atrativo, fichaAberta);
      return;
    }
    if (this.usandoFallback2D) {
      this.acaoPendenteFallback = () => this.fallback2d?.voarParaAtrativo(atrativo, fichaAberta);
      return;
    }
    const map = this.map;
    if (!map) {
      this.acaoPendenteBootWebGL = () => this.voarParaAtrativo(atrativo, fichaAberta);
      return;
    }
    this.acaoPendenteBootWebGL = null;

    const zoomAlvo = Math.max(
      map.getZoom(),
      atrativo.categoria === 'natureza' || atrativo.categoria === 'rural' ? 13.0 : 14.6,
    );

    map.flyTo({
      center: atrativo.coords,
      zoom: zoomAlvo,
      padding: this.obterPaddingCamera(fichaAberta),
      duration: prefereMovimentoReduzido() ? 0 : 600,
    });
  }

  public voarParaRegiao(regiao: Regiao, fichaAberta = false): void {
    if (this.fallback2d) {
      this.fallback2d.voarParaRegiao(regiao, fichaAberta);
      return;
    }
    if (this.usandoFallback2D) {
      this.acaoPendenteFallback = () => this.fallback2d?.voarParaRegiao(regiao, fichaAberta);
      return;
    }
    const map = this.map;
    if (!map) {
      this.acaoPendenteBootWebGL = () => this.voarParaRegiao(regiao, fichaAberta);
      return;
    }
    this.acaoPendenteBootWebGL = null;
    map.flyTo({
      center: regiao.centro,
      zoom: regiao.zoom,
      padding: this.obterPaddingCamera(fichaAberta),
      duration: prefereMovimentoReduzido() ? 0 : 620,
    });
  }

  public enquadrarRoteiro(roteiro: Roteiro, fichaAberta = false): void {
    if (this.fallback2d) {
      this.fallback2d.enquadrarRoteiro(roteiro, fichaAberta);
      return;
    }
    if (this.usandoFallback2D) {
      this.acaoPendenteFallback = () => this.fallback2d?.enquadrarRoteiro(roteiro, fichaAberta);
      return;
    }
    const map = this.map;
    if (!map || !this.ml) {
      this.acaoPendenteBootWebGL = () => this.enquadrarRoteiro(roteiro, fichaAberta);
      return;
    }
    this.acaoPendenteBootWebGL = null;
    const bounds = new this.ml.LngLatBounds();
    let count = 0;
    for (const id of roteiro.paradas) {
      const a = ATRATIVOS_POR_ID.get(id);
      if (a && !ehModoLeitura(a) && Array.isArray(a.coords)) {
        bounds.extend(this.coordsAjustadas.get(a.id) || a.coords);
        count++;
      }
    }
    if (count > 0) {
      const pad = this.obterPaddingCamera(fichaAberta);
      const cw = Math.max(200, this.container.clientWidth || this.viewportWidth || 800);
      const ch = Math.max(200, this.container.clientHeight || window.innerHeight || 600);
      const padLeft = Math.min(pad.left + 44, Math.max(0, cw - 160));
      const padRight = Math.min(pad.right + 28, Math.max(0, cw - padLeft - 140));
      const padTop = Math.min(pad.top + 26, Math.max(0, ch - 150));
      const padBottom = Math.min(pad.bottom + 22, Math.max(0, ch - padTop - 130));
      try {
        // Zera eventual padding persistido por flyTo anterior (ex.: ficha fechada) antes de fitBounds!
        map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
        map.fitBounds(bounds, {
          padding: { top: padTop, bottom: padBottom, left: padLeft, right: padRight },
          maxZoom: 15.4,
          duration: prefereMovimentoReduzido() ? 0 : 640,
        });
      } catch {
        const c = bounds.getCenter();
        map.flyTo({ center: [c.lng, c.lat], zoom: 7.2, duration: prefereMovimentoReduzido() ? 0 : 520 });
      }
    }
  }

  public resetarVisao(fichaAberta = false): void {
    if (this.fallback2d) {
      this.fallback2d.resetarVisao(fichaAberta);
      return;
    }
    if (this.usandoFallback2D) {
      this.acaoPendenteFallback = () => this.fallback2d?.resetarVisao(fichaAberta);
      return;
    }
    const map = this.map;
    if (!map) {
      this.acaoPendenteBootWebGL = () => this.resetarVisao(fichaAberta);
      return;
    }
    this.acaoPendenteBootWebGL = null;
    this.enquadrarParanaSeguro(map, fichaAberta, prefereMovimentoReduzido() ? 0 : 580);
  }

  private encontrarCamadaAncoraSatelite(map: MapLibreMap): string | undefined {
    const layers = map.getStyle()?.layers || [];
    const primeiraVia = layers.find((l) => {
      if (l.type !== 'line' || CAMADAS_PROPRIAS.has(l.id)) return false;
      const id = l.id.toLowerCase();
      if (id.includes('water')) return false;
      return /highway|road|street|motorway|trunk|primary|secondary|tertiary|minor|aeroway|rail|tunnel|bridge/.test(id);
    });
    if (primeiraVia) return primeiraVia.id;
    return this.beforeLabelsId || this.encontrarPrimeiraCamadaRotulo(map);
  }

  private estilizarCamadasPropriasSatelite(map: MapLibreMap, ativo: boolean): void {
    try {
      if (map.getLayer('mascara-estadual')) {
        map.setPaintProperty('mascara-estadual', 'fill-color', ativo ? '#0E1411' : '#D7CBB6');
        map.setPaintProperty('mascara-estadual', 'fill-opacity', ativo ? 0.52 : 0.42);
      }
      if (map.getLayer('contorno-parana-borda')) {
        map.setPaintProperty('contorno-parana-borda', 'line-color', ativo ? '#E5B95C' : '#1B5E42');
        map.setPaintProperty('contorno-parana-borda', 'line-opacity', ativo ? 0.92 : 0.72);
      }
      if (map.getLayer('mesorregioes-fill')) {
        map.setPaintProperty('mesorregioes-fill', 'fill-color', ativo ? '#F4C97A' : '#1B5E42');
        map.setPaintProperty('mesorregioes-fill', 'fill-opacity', ativo ? 0.06 : 0.04);
      }
      if (map.getLayer('mesorregioes-line')) {
        map.setPaintProperty('mesorregioes-line', 'line-color', ativo ? '#F4C97A' : '#1B5E42');
        map.setPaintProperty('mesorregioes-line', 'line-opacity', ativo ? 0.85 : 0.62);
      }
      if (map.getLayer('mesorregioes-labels')) {
        map.setPaintProperty('mesorregioes-labels', 'text-color', ativo ? '#FFFDF8' : '#164A34');
        map.setPaintProperty('mesorregioes-labels', 'text-halo-color', ativo ? 'rgba(16, 11, 8, 0.92)' : '#F5EFE3');
      }
      if (map.getLayer('rios-parana-halo')) {
        map.setPaintProperty('rios-parana-halo', 'line-color', ativo ? 'rgba(12, 24, 34, 0.72)' : 'rgba(245, 239, 227, 0.86)');
      }
      if (map.getLayer('rios-parana-linha')) {
        map.setPaintProperty('rios-parana-linha', 'line-color', ativo ? '#7DD3FC' : '#236F96');
      }
      if (map.getLayer('rios-parana-rotulo')) {
        map.setPaintProperty('rios-parana-rotulo', 'text-color', ativo ? '#BAE6FD' : '#185473');
        map.setPaintProperty('rios-parana-rotulo', 'text-halo-color', ativo ? 'rgba(12, 18, 22, 0.92)' : '#F5EFE3');
      }
    } catch {
      // Silencioso
    }
  }

  private restaurarPreenchimentosBaseSobErroSatelite(map: MapLibreMap): void {
    const estilo = map.getStyle();
    for (const layer of estilo?.layers || []) {
      if (CAMADAS_PROPRIAS.has(layer.id)) continue;
      const id = layer.id.toLowerCase();
      const visOrig = this.visibilidadeOriginalBase.get(layer.id) ?? 'visible';
      try {
        if (layer.type === 'fill' && (id.includes('water') || id.includes('park') || id.includes('wood') || id.includes('forest') || id.includes('green'))) {
          map.setLayoutProperty(layer.id, 'visibility', visOrig);
        }
      } catch {
        // Silencioso
      }
    }
  }

  private aplicarModoSatelite(map: MapLibreMap): void {
    const ativo = this.modoSatelite;

    if (ativo) {
      if (!map.getSource('satelite-esri')) {
        map.addSource('satelite-esri', {
          type: 'raster',
          tiles: [TILES_SATELITE_ESRI],
          tileSize: 256,
          maxzoom: 19,
          attribution: ATRIBUICAO_SATELITE_ESRI,
        });
      }
      if (!map.getLayer('satelite-esri-layer')) {
        map.addLayer(
          {
            id: 'satelite-esri-layer',
            type: 'raster',
            source: 'satelite-esri',
            paint: { 'raster-opacity': 1, 'raster-fade-duration': 150 },
          },
          this.encontrarCamadaAncoraSatelite(map),
        );
      } else {
        map.setLayoutProperty('satelite-esri-layer', 'visibility', 'visible');
      }

      const estilo = map.getStyle();
      for (const layer of estilo?.layers || []) {
        if (CAMADAS_PROPRIAS.has(layer.id)) continue;
        const id = layer.id.toLowerCase();
        try {
          if (layer.type === 'background') {
            map.setPaintProperty(layer.id, 'background-color', '#181E1B');
          } else if (layer.type === 'fill') {
            map.setLayoutProperty(layer.id, 'visibility', 'none');
          } else if (layer.type === 'line') {
            if (/path|footway|pedestrian|steps|service|track|aeroway|runway|taxiway/.test(id)) {
              map.setLayoutProperty(layer.id, 'visibility', 'none');
            } else if (id.includes('water')) {
              map.setPaintProperty(layer.id, 'line-color', 'rgba(125, 211, 252, 0.48)');
            } else if (id.includes('motorway') || id.includes('trunk')) {
              map.setPaintProperty(layer.id, 'line-color', id.includes('casing') ? 'rgba(18, 13, 10, 0.58)' : '#F4C97A');
            } else if (id.includes('primary') || id.includes('secondary')) {
              map.setPaintProperty(layer.id, 'line-color', id.includes('casing') ? 'rgba(18, 13, 10, 0.28)' : 'rgba(255, 250, 240, 0.58)');
            } else if (id.includes('road') || id.includes('street') || id.includes('minor') || id.includes('tertiary') || id.includes('highway')) {
              map.setPaintProperty(layer.id, 'line-color', id.includes('casing') ? 'rgba(18, 13, 10, 0.18)' : 'rgba(255, 250, 240, 0.26)');
            }
          } else if (layer.type === 'symbol') {
            map.setPaintProperty(layer.id, 'text-color', id.includes('water') ? '#BAE6FD' : '#FFFDF8');
            map.setPaintProperty(layer.id, 'text-halo-color', 'rgba(15, 11, 9, 0.82)');
            map.setPaintProperty(layer.id, 'text-halo-width', 1.45);
            map.setPaintProperty(layer.id, 'text-halo-blur', 0.85);
          }
        } catch {
          // Ignora propriedades inexistentes
        }
      }
      this.estilizarCamadasPropriasSatelite(map, true);
    } else {
      if (map.getLayer('satelite-esri-layer')) {
        map.removeLayer('satelite-esri-layer');
      }
      if (map.getSource('satelite-esri')) {
        map.removeSource('satelite-esri');
      }
      if (!this.modoOffline) {
        this.recolorirBasemapEditorial(map);
      } else if (map.getLayer('fundo-papel')) {
        map.setPaintProperty('fundo-papel', 'background-color', '#EFE8DA');
      }
      this.estilizarCamadasPropriasSatelite(map, false);
    }
  }

  public alternarSatelite(ativo: boolean): boolean {
    if (ativo && this.modoOffline) {
      this.onAviso?.('O modo Satélite requer conexão com a internet.');
      return false;
    }
    this.modoSatelite = ativo;
    this.erroSateliteNotificado = false;
    if (this.fallback2d) {
      this.fallback2d.alternarSatelite(ativo);
      return true;
    }
    const map = this.map;
    if (!map || !this.camadasProntas) return true;
    this.aplicarModoSatelite(map);
    return true;
  }

  public alternarMesorregioes(visivel: boolean): void {
    this.mostrarMesorregioes = visivel;
    if (this.fallback2d) {
      this.fallback2d.alternarMesorregioes(visivel);
      return;
    }
    const map = this.map;
    if (!map || !this.camadasProntas) return;
    if (visivel && !this.mesorregioesCarregadas) {
      void this.carregarCamadaMesorregioes();
      return;
    }
    const v = visivel ? 'visible' : 'none';
    for (const id of ['mesorregioes-fill', 'mesorregioes-line', 'mesorregioes-labels']) {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', v);
    }
  }

  public alternarRios(visivel: boolean): void {
    this.mostrarRios = visivel;
    if (this.fallback2d) {
      this.fallback2d.alternarRios(visivel);
      return;
    }
    const map = this.map;
    if (!map || !this.camadasProntas) return;
    if (visivel && !this.riosCarregados) {
      void this.carregarCamadaRios();
      return;
    }
    const v = visivel ? 'visible' : 'none';
    for (const id of ['rios-parana-halo', 'rios-parana-linha', 'rios-parana-rotulo']) {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', v);
    }
  }

  public async centralizarUsuario(): Promise<{ coords: [number, number] | null; mensagem: string }> {
    if (this.usandoFallback2D) {
      const m2d = this.fallback2d || (this.fallback2dPromise ? await this.fallback2dPromise : null);
      if (m2d) return m2d.centralizarUsuario();
    }
    if (this.fallback2d) {
      return this.fallback2d.centralizarUsuario();
    }
    return new Promise((resolve) => {
      if (!('geolocation' in navigator)) {
        resolve({ coords: null, mensagem: 'Seu navegador não suporta geolocalização.' });
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (this.destruido) {
            resolve({ coords: null, mensagem: '' });
            return;
          }
          const coords: [number, number] = [pos.coords.longitude, pos.coords.latitude];
          if (!estaNoParana(coords)) {
            resolve({
              coords,
              mensagem: 'Você está fora do Paraná — calculamos as distâncias a partir da sua localização.',
            });
            return;
          }
          this.ultimasCoordsUsuario = coords;
          if (this.map && this.ml) {
            if (this.userMarker) this.userMarker.remove();
            const dot = document.createElement('div');
            dot.className = 'mapa-user-dot';
            dot.title = 'Você está aqui';
            this.userMarker = new this.ml.Marker({ element: dot }).setLngLat(coords).addTo(this.map);
            this.map.flyTo({
              center: coords,
              zoom: 12.2,
              padding: this.obterPaddingCamera(false),
              duration: prefereMovimentoReduzido() ? 0 : 620,
            });
          } else if (this.fallback2d) {
            this.fallback2d.definirPosicaoUsuario(coords, true);
          }
          resolve({ coords, mensagem: 'Posição exibida no mapa · lista ordenada por proximidade.' });
        },
        () => {
          resolve({
            coords: null,
            mensagem: 'Não foi possível obter sua localização. Verifique a permissão do navegador.',
          });
        },
        { enableHighAccuracy: true, timeout: 8000 },
      );
    });
  }
}
