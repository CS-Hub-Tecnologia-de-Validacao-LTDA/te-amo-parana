import '../styles/mapa2d.css';
import { ATRATIVOS_POR_ID, CATEGORIAS_POR_ID } from '../data/catalogo';
import {
  ENQUADRAMENTO_PARANA,
  LIMITES_PAN_PARANA,
  centroidesMesorregioes,
  estaNoParana,
  suavizarRota,
} from '../lib/geo';
import { escapeHtml } from '../lib/html';
import { ehModoLeitura } from '../lib/modoLeitura';
import { pinMedalhaoSvg } from '../lib/pin2d';
import type { Atrativo, Regiao, Roteiro } from '../types';

const CENTRO_PADRAO: [number, number] = [-51.55, -24.72];
const ZOOM_PADRAO = 6.0;
const MIN_ZOOM = 4.2;
const MAX_ZOOM = 17.5;
const ZOOM_CLUSTER_LIMITE = 11.2;
const ZOOM_COMPACTO_LIMITE = 13.4;
const MAX_TILES_CACHE = 128;

type CamadaTile2D = 'osm' | 'esri' | 'esri-trans' | 'esri-places';

type PosicaoGeo = number[];

type GeometriaGeo2D =
  | { type: 'Point'; coordinates: [number, number] }
  | { type: 'LineString'; coordinates: PosicaoGeo[] }
  | { type: 'MultiLineString'; coordinates: PosicaoGeo[][] }
  | { type: 'Polygon'; coordinates: PosicaoGeo[][] }
  | { type: 'MultiPolygon'; coordinates: PosicaoGeo[][][] };

interface FeatureGeo2D {
  type: 'Feature';
  properties?: Record<string, unknown> | null;
  geometry: GeometriaGeo2D;
}

interface ColecaoGeo2D {
  type: 'FeatureCollection';
  features: FeatureGeo2D[];
}

interface RegistroMarker2D {
  root: HTMLDivElement;
  offsetEl: HTMLDivElement;
  btn: HTMLButtonElement;
  assinatura: string;
  atrativo: Atrativo;
  prioridade: number;
  mx0: number;
  my0: number;
}

interface TileEntry {
  img: HTMLImageElement | null;
  tintedCanvas?: HTMLCanvasElement;
  loaded: boolean;
  failed: boolean;
  failedAt?: number;
}

const TILE_RETRY_COOLDOWN_MS = 15_000;

interface PolyPreProj {
  rings: Array<Array<[number, number]>>;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

interface LinePreProj {
  lines: Array<Array<[number, number]>>;
  nome?: string;
  labelX0?: number;
  labelY0?: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

interface PaddingCamera {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface OpcoesMapa2D {
  container: HTMLElement;
  onSelecionarAtrativo: (atrativo: Atrativo) => void;
  obterPaddingCamera: (fichaAberta: boolean) => PaddingCamera;
  onAviso?: (mensagem: string) => void;
  onErroCamada?: (camada: 'mesorregioes' | 'rios') => void;
}

function prefereMovimentoReduzido(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lngLatToWorld(lng: number, lat: number, zoom: number): [number, number] {
  const worldSize = 512 * Math.pow(2, zoom);
  const x = ((lng + 180) / 360) * worldSize;
  const sinLat = Math.sin((clamp(lat, -85.05112878, 85.05112878) * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * worldSize;
  return [x, y];
}

function worldToLngLat(x: number, y: number, zoom: number): [number, number] {
  const worldSize = 512 * Math.pow(2, zoom);
  const lng = (x / worldSize) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / worldSize;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return [lng, lat];
}

function clampCentro(coords: [number, number]): [number, number] {
  return [
    clamp(coords[0], LIMITES_PAN_PARANA[0][0], LIMITES_PAN_PARANA[1][0]),
    clamp(coords[1], LIMITES_PAN_PARANA[0][1], LIMITES_PAN_PARANA[1][1]),
  ];
}

/**
 * Motor cartográfico 2D interativo (Canvas + DOM + Web Mercator, zero WebGL).
 * Acionado automaticamente quando WebGL está desativado ou `?modo=2d`:
 * - Único loop rAF unificado (zero duplo render no mesmo frame).
 * - Congela fetches de tiles intermediários em animações/zoom rápido e usa fallback de tiles pais em cache.
 * - Pré-projeta polígonos, rios e curva do roteiro em Mercator z=0 (zero trigonometria por frame).
 * - Libera `HTMLImageElement` após assar `tintedCanvas` (metade da RAM em cache LRU de 128 tiles).
 */
export class Mapa2DFallback {
  private container: HTMLElement;
  private onSelecionarAtrativo: (atrativo: Atrativo) => void;
  private obterPaddingCamera: (fichaAberta: boolean) => PaddingCamera;
  private onAviso?: (mensagem: string) => void;
  private onErroCamada?: (camada: 'mesorregioes' | 'rios') => void;

  private rootEl: HTMLDivElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private markersLayer: HTMLDivElement;
  private scaleEl: HTMLDivElement;
  private attribTextoEl: HTMLSpanElement;
  private userDotEl: HTMLDivElement | null = null;
  private userCoords: [number, number] | null = null;

  private center: [number, number] = [...CENTRO_PADRAO];
  private zoom = ZOOM_PADRAO;
  private width = 800;
  private height = 600;
  private rootLeft = 0;
  private rootTop = 0;
  private dpr = 1;

  private markers = new Map<string, RegistroMarker2D>();
  private clusters: Array<{ root: HTMLDivElement; coords: [number, number]; mx0: number; my0: number }> = [];
  private ultimosAtrativos: Atrativo[] = [];
  private ultimosVisitados: Record<string, string> = {};
  private roteiroAtivo: Roteiro | null = null;
  private rotaSuaveProj: Array<[number, number]> = []; // Mercator z=0 pré-projetado
  private selecionadoId: string | null = null;
  private ultimoEstadoCompacto = true;
  private ultimoZoomBucket = -1;
  private declutterSuja = true;
  private ultimoDeclutterCx = Number.NaN;
  private ultimoDeclutterCy = Number.NaN;
  private ultimaEscalaPx = -1;
  private ultimaEscalaTxt = '';

  private mostrarMesorregioes = false;
  private mostrarRios = false;
  private modoSatelite = false;
  private erroSateliteNotificado = false;
  private mesorregioesCarregando = false;
  private contornoCarregando = false;
  private contornoCarregado = false;
  private geoContornoProj: PolyPreProj[] | null = null;
  private geoMesorregioesProj: PolyPreProj[] | null = null;
  private geoCentroidesMesorregioes: Array<{ x0: number; y0: number; nome: string }> | null = null;
  private geoRiosProj: LinePreProj[] | null = null;
  private riosCarregando = false;

  private tiles = new Map<string, TileEntry>();
  private rafRender = 0;
  private rafAnim = 0;
  private zoomSettleTimer: number | null = null;
  private emGestoZoom = false;
  private destruido = false;
  private resizeObserver: ResizeObserver | null = null;

  private pointers = new Map<number, { x: number; y: number }>();
  private arrastando = false;
  private ultimoDragX = 0;
  private ultimoDragY = 0;
  private pinchDistInicial = 0;
  private pinchZoomInicial = 0;

  constructor(opcoes: OpcoesMapa2D) {
    this.container = opcoes.container;
    this.onSelecionarAtrativo = opcoes.onSelecionarAtrativo;
    this.obterPaddingCamera = opcoes.obterPaddingCamera;
    this.onAviso = opcoes.onAviso;
    this.onErroCamada = opcoes.onErroCamada;

    this.container.innerHTML = '';

    this.rootEl = document.createElement('div');
    this.rootEl.className = 'mapa2d-root';
    this.rootEl.tabIndex = 0;
    this.rootEl.setAttribute('role', 'region');
    this.rootEl.setAttribute(
      'aria-label',
      'Mapa turístico interativo do Paraná em modo 2D — use as setas para mover e + ou - para zoom',
    );

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'mapa2d-canvas';
    const ctx = this.canvas.getContext('2d', { alpha: false }) || this.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Contexto 2D indisponível');
    }
    this.ctx = ctx;

    this.markersLayer = document.createElement('div');
    this.markersLayer.className = 'mapa2d-markers';

    const ctrlNav = document.createElement('div');
    ctrlNav.className = 'mapa2d-ctrl-nav';
    ctrlNav.innerHTML = `
      <button type="button" class="mapa2d-ctrl-btn" data-zoom-delta="1" aria-label="Aproximar mapa" title="Aproximar">+</button>
      <button type="button" class="mapa2d-ctrl-btn" data-zoom-delta="-1" aria-label="Afastar mapa" title="Afastar">−</button>
    `;
    ctrlNav.addEventListener('click', (ev) => {
      const btn = (ev.target as HTMLElement).closest<HTMLButtonElement>('[data-zoom-delta]');
      if (!btn) return;
      ev.stopPropagation();
      const delta = Number(btn.dataset.zoomDelta || '0');
      this.animarCamera(this.center, clamp(this.zoom + delta, MIN_ZOOM, MAX_ZOOM), 220);
    });

    this.scaleEl = document.createElement('div');
    this.scaleEl.className = 'mapa2d-scale';
    this.scaleEl.textContent = '50 km';

    const attrib = document.createElement('div');
    attrib.className = 'mapa2d-attrib';
    const modoTag = document.createElement('span');
    modoTag.className = 'mapa2d-modo-tag';
    modoTag.title = 'Seu navegador está sem WebGL ativo; exibindo mapa interativo 2D';
    modoTag.textContent = 'Modo 2D';
    this.attribTextoEl = document.createElement('span');
    this.atualizarTextoAtribuicao();
    attrib.append(modoTag, this.attribTextoEl);

    this.rootEl.append(this.canvas, this.markersLayer, ctrlNav, this.scaleEl, attrib);
    this.container.appendChild(this.rootEl);

    this.atualizarDimensoes();
    this.vincularInteracoes();
    this.enquadrarParanaInicial(false, 0);
    void this.carregarContorno();
    this.agendarRender();
  }

  private atualizarDimensoes(): void {
    const rect = this.rootEl.getBoundingClientRect();
    this.rootLeft = rect.left;
    this.rootTop = rect.top;
    this.width = Math.max(240, Math.round(rect.width || this.container.clientWidth || 800));
    this.height = Math.max(240, Math.round(rect.height || this.container.clientHeight || 600));
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
  }

  private vincularInteracoes(): void {
    this.resizeObserver = new ResizeObserver(() => {
      if (this.destruido) return;
      this.atualizarDimensoes();
      this.agendarRender();
    });
    this.resizeObserver.observe(this.rootEl);

    this.rootEl.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    this.rootEl.addEventListener('wheel', this.onWheel, { passive: false });
    this.rootEl.addEventListener('dblclick', this.onDblClick);
    this.rootEl.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('online', this.onOnline);
  }

  private onOnline = (): void => {
    if (this.destruido) return;
    let limpou = false;
    for (const [k, v] of this.tiles) {
      if (v.failed) {
        this.limparTileEntry(v);
        this.tiles.delete(k);
        limpou = true;
      }
    }
    if (limpou) this.agendarRender();
  };

  private marcarGestoZoom(): void {
    this.emGestoZoom = true;
    if (this.zoomSettleTimer !== null) {
      window.clearTimeout(this.zoomSettleTimer);
    }
    this.zoomSettleTimer = window.setTimeout(() => {
      this.zoomSettleTimer = null;
      this.emGestoZoom = false;
      this.sincronizarEstadoCompacto(true);
      this.agendarRender();
    }, 120);
  }

  private onKeyDown = (ev: KeyboardEvent): void => {
    const passoPx = 96;
    if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown' || ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
      ev.preventDefault();
      ev.stopPropagation();
      this.cancelarAnimacao();
      const [cx, cy] = lngLatToWorld(this.center[0], this.center[1], this.zoom);
      const dx = ev.key === 'ArrowRight' ? passoPx : ev.key === 'ArrowLeft' ? -passoPx : 0;
      const dy = ev.key === 'ArrowDown' ? passoPx : ev.key === 'ArrowUp' ? -passoPx : 0;
      this.center = clampCentro(worldToLngLat(cx + dx, cy + dy, this.zoom));
      this.agendarRender();
    } else if (ev.key === '+' || ev.key === '=') {
      ev.preventDefault();
      ev.stopPropagation();
      this.animarCamera(this.center, clamp(this.zoom + 0.85, MIN_ZOOM, MAX_ZOOM), 200);
    } else if (ev.key === '-' || ev.key === '_') {
      ev.preventDefault();
      ev.stopPropagation();
      this.animarCamera(this.center, clamp(this.zoom - 0.85, MIN_ZOOM, MAX_ZOOM), 200);
    }
  };

  private atualizarTextoAtribuicao(): void {
    this.attribTextoEl.textContent = '';
    const linkOsm = document.createElement('a');
    linkOsm.href = 'https://www.openstreetmap.org/copyright';
    linkOsm.target = '_blank';
    linkOsm.rel = 'noopener noreferrer';
    linkOsm.className = 'mapa2d-attrib-link';

    if (this.modoSatelite) {
      this.attribTextoEl.append(
        document.createTextNode(
          'IBGE Malhas PR · Tiles © Esri, Maxar, Earthstar Geographics, GIS User Community · Ref: Esri, HERE, Garmin, ',
        ),
      );
      linkOsm.textContent = '© OSM contributors';
      this.attribTextoEl.append(linkOsm);
    } else {
      this.attribTextoEl.append(document.createTextNode('IBGE Malhas PR · '));
      linkOsm.textContent = '© OpenStreetMap contributors';
      this.attribTextoEl.append(linkOsm);
    }
  }

  private onPointerDown = (ev: PointerEvent): void => {
    const alvo = ev.target as HTMLElement | null;
    if (alvo?.closest('.mapa-pin-btn, .mapa-cluster-btn, .mapa2d-ctrl-nav, .mapa2d-attrib')) return;
    if (ev.button !== 0 && ev.pointerType === 'mouse') return;

    this.cancelarAnimacao();
    this.pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });

    if (this.pointers.size === 1) {
      this.arrastando = true;
      this.ultimoDragX = ev.clientX;
      this.ultimoDragY = ev.clientY;
      this.rootEl.classList.add('is-dragging');
    } else if (this.pointers.size === 2) {
      this.arrastando = false;
      const pts = [...this.pointers.values()];
      this.pinchDistInicial = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      this.pinchZoomInicial = this.zoom;
    }
  };

  private onPointerMove = (ev: PointerEvent): void => {
    if (!this.pointers.has(ev.pointerId)) return;
    this.pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });

    if (this.pointers.size === 2 && this.pinchDistInicial > 10) {
      const pts = [...this.pointers.values()];
      const distAtual = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      this.zoom = clamp(this.pinchZoomInicial + Math.log2(distAtual / this.pinchDistInicial), MIN_ZOOM, MAX_ZOOM);
      this.marcarGestoZoom();
      this.agendarRender();
      return;
    }

    if (!this.arrastando) return;
    const dx = ev.clientX - this.ultimoDragX;
    const dy = ev.clientY - this.ultimoDragY;
    this.ultimoDragX = ev.clientX;
    this.ultimoDragY = ev.clientY;

    const [cx, cy] = lngLatToWorld(this.center[0], this.center[1], this.zoom);
    this.center = clampCentro(worldToLngLat(cx - dx, cy - dy, this.zoom));
    this.agendarRender();
  };

  private onPointerUp = (ev: PointerEvent): void => {
    if (!this.pointers.has(ev.pointerId)) return;
    this.pointers.delete(ev.pointerId);
    if (this.pointers.size === 0) {
      this.arrastando = false;
      this.rootEl.classList.remove('is-dragging');
    } else if (this.pointers.size === 1) {
      const [restante] = this.pointers.values();
      this.arrastando = true;
      this.ultimoDragX = restante.x;
      this.ultimoDragY = restante.y;
    }
  };

  private onWheel = (ev: WheelEvent): void => {
    ev.preventDefault();
    this.cancelarAnimacao();
    // Usa coordenadas em cache do ResizeObserver (zero forced reflow durante scroll!)
    const px = ev.clientX - this.rootLeft;
    const py = ev.clientY - this.rootTop;

    const delta = clamp(-ev.deltaY * 0.0022, -0.75, 0.75);
    const novoZoom = clamp(this.zoom + delta, MIN_ZOOM, MAX_ZOOM);
    if (Math.abs(novoZoom - this.zoom) < 0.001) return;

    const [cx, cy] = lngLatToWorld(this.center[0], this.center[1], this.zoom);
    const focoWorldX = cx + (px - this.width / 2);
    const focoWorldY = cy + (py - this.height / 2);
    const [focoLng, focoLat] = worldToLngLat(focoWorldX, focoWorldY, this.zoom);

    this.zoom = novoZoom;
    const [novoFx, novoFy] = lngLatToWorld(focoLng, focoLat, this.zoom);
    const novoCx = novoFx - (px - this.width / 2);
    const novoCy = novoFy - (py - this.height / 2);
    this.center = clampCentro(worldToLngLat(novoCx, novoCy, this.zoom));

    this.marcarGestoZoom();
    this.agendarRender();
  };

  private onDblClick = (ev: MouseEvent): void => {
    const alvo = ev.target as HTMLElement | null;
    if (alvo?.closest('.mapa-pin-btn, .mapa-cluster-btn, .mapa2d-ctrl-nav, .mapa2d-attrib')) return;
    const px = ev.clientX - this.rootLeft;
    const py = ev.clientY - this.rootTop;
    const [cx, cy] = lngLatToWorld(this.center[0], this.center[1], this.zoom);
    const alvoCoords = clampCentro(worldToLngLat(cx + (px - this.width / 2), cy + (py - this.height / 2), this.zoom));
    this.animarCamera(alvoCoords, clamp(this.zoom + 1.1, MIN_ZOOM, MAX_ZOOM), 260);
  };

  private preProjetarPoligonos(fc: ColecaoGeo2D): PolyPreProj[] {
    const out: PolyPreProj[] = [];
    for (const f of fc.features) {
      const g = f.geometry;
      const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
      if (polys.length === 0) continue;
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      const rings: Array<Array<[number, number]>> = [];
      for (const poly of polys) {
        for (const ring of poly) {
          if (ring.length < 3) continue;
          const pr: Array<[number, number]> = [];
          for (const pt of ring) {
            const [x0, y0] = lngLatToWorld(pt[0], pt[1], 0);
            if (x0 < minX) minX = x0;
            if (x0 > maxX) maxX = x0;
            if (y0 < minY) minY = y0;
            if (y0 > maxY) maxY = y0;
            pr.push([x0, y0]);
          }
          rings.push(pr);
        }
      }
      if (rings.length > 0) out.push({ rings, minX, maxX, minY, maxY });
    }
    return out;
  }

  private preProjetarLinhas(features: FeatureGeo2D[]): LinePreProj[] {
    const out: LinePreProj[] = [];
    for (const f of features) {
      const g = f.geometry;
      const rawLines = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
      if (rawLines.length === 0) continue;
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      const lines: Array<Array<[number, number]>> = [];
      let maiorLinha: Array<[number, number]> = [];
      for (const line of rawLines) {
        if (line.length < 2) continue;
        const pl: Array<[number, number]> = [];
        for (const pt of line) {
          const [x0, y0] = lngLatToWorld(pt[0], pt[1], 0);
          if (x0 < minX) minX = x0;
          if (x0 > maxX) maxX = x0;
          if (y0 < minY) minY = y0;
          if (y0 > maxY) maxY = y0;
          pl.push([x0, y0]);
        }
        if (pl.length > maiorLinha.length) maiorLinha = pl;
        lines.push(pl);
      }
      if (lines.length > 0) {
        const meio = maiorLinha[Math.floor(maiorLinha.length / 2)];
        const nome = typeof f.properties?.nome === 'string' ? f.properties.nome : undefined;
        out.push({
          lines,
          nome,
          labelX0: meio?.[0],
          labelY0: meio?.[1],
          minX,
          maxX,
          minY,
          maxY,
        });
      }
    }
    return out;
  }

  private async carregarContorno(): Promise<void> {
    if (this.contornoCarregado || this.contornoCarregando) return;
    this.contornoCarregando = true;
    try {
      const res = await fetch('./geo/contorno-parana.geojson');
      if (!res.ok || this.destruido) return;
      const json = (await res.json()) as ColecaoGeo2D;
      this.geoContornoProj = this.preProjetarPoligonos(json);
      this.contornoCarregado = true;
      this.agendarRender();
    } catch {
      // Silencioso
    } finally {
      this.contornoCarregando = false;
    }
  }

  private async carregarMesorregioes(): Promise<void> {
    if (this.geoMesorregioesProj || this.mesorregioesCarregando) return;
    this.mesorregioesCarregando = true;
    try {
      const res = await fetch('./geo/mesorregioes-parana.geojson');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (this.destruido) return;
      const mesoJson = (await res.json()) as Parameters<typeof centroidesMesorregioes>[0];
      this.geoMesorregioesProj = this.preProjetarPoligonos(mesoJson as unknown as ColecaoGeo2D);
      const centFc = centroidesMesorregioes(mesoJson) as unknown as ColecaoGeo2D;
      const pts: Array<{ x0: number; y0: number; nome: string }> = [];
      for (const feat of centFc.features) {
        if (feat.geometry.type !== 'Point') continue;
        const [lng, lat] = feat.geometry.coordinates as [number, number];
        const nome = String((feat.properties as Record<string, unknown>)?.nome || '').toUpperCase();
        if (!nome) continue;
        const [x0, y0] = lngLatToWorld(lng, lat, 0);
        pts.push({ x0, y0, nome });
      }
      this.geoCentroidesMesorregioes = pts;
      this.agendarRender();
    } catch {
      this.mostrarMesorregioes = false;
      this.onErroCamada?.('mesorregioes');
      this.onAviso?.('Não foi possível carregar a camada de Mesorregiões IBGE agora.');
    } finally {
      this.mesorregioesCarregando = false;
    }
  }

  private async carregarRios(): Promise<void> {
    if (this.geoRiosProj || this.riosCarregando) return;
    this.riosCarregando = true;
    try {
      const res = await fetch('./geo/rios-parana.geojson');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (this.destruido) return;
      const fc = (await res.json()) as ColecaoGeo2D;
      this.geoRiosProj = this.preProjetarLinhas(fc.features);
      this.agendarRender();
    } catch {
      this.mostrarRios = false;
      this.onErroCamada?.('rios');
      this.onAviso?.('Não foi possível carregar a camada de Grandes Rios agora.');
    } finally {
      this.riosCarregando = false;
    }
  }

  private cancelarAnimacao(): void {
    if (this.rafAnim) {
      window.cancelAnimationFrame(this.rafAnim);
      this.rafAnim = 0;
    }
  }

  private aplicarPaddingCentro(
    destino: [number, number],
    zoomDestino: number,
    fichaAberta: boolean,
  ): [number, number] {
    const pad = this.obterPaddingCamera(fichaAberta);
    const offsetX = (pad.right - pad.left) / 2;
    const offsetY = (pad.bottom - pad.top) / 2;
    const [wx, wy] = lngLatToWorld(destino[0], destino[1], zoomDestino);
    return clampCentro(worldToLngLat(wx + offsetX, wy + offsetY, zoomDestino));
  }

  private animarCamera(destino: [number, number], zoomDestino: number, duracaoMs = 520): void {
    this.cancelarAnimacao();
    const alvoCenter = clampCentro(destino);
    const alvoZoom = clamp(zoomDestino, MIN_ZOOM, MAX_ZOOM);

    if (prefereMovimentoReduzido() || duracaoMs <= 0) {
      this.center = alvoCenter;
      this.zoom = alvoZoom;
      this.sincronizarEstadoCompacto(true);
      this.agendarRender();
      return;
    }

    // Cancela qualquer rafRender pendente para garantir 1 único render por frame!
    if (this.rafRender) {
      window.cancelAnimationFrame(this.rafRender);
      this.rafRender = 0;
    }

    const iniLng = this.center[0];
    const iniLat = this.center[1];
    const iniZoom = this.zoom;
    const inicio = performance.now();

    const passo = (agora: number) => {
      if (this.destruido) return;
      const t = clamp((agora - inicio) / duracaoMs, 0, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      this.center = [iniLng + (alvoCenter[0] - iniLng) * ease, iniLat + (alvoCenter[1] - iniLat) * ease];
      this.zoom = iniZoom + (alvoZoom - iniZoom) * ease;
      this.renderizar();
      if (t < 1) {
        this.rafAnim = window.requestAnimationFrame(passo);
      } else {
        this.rafAnim = 0;
        this.sincronizarEstadoCompacto(true);
        this.agendarRender();
      }
    };

    this.rafAnim = window.requestAnimationFrame(passo);
  }

  private sincronizarEstadoCompacto(forcarDeclutter = false): void {
    const compacto = this.zoom < ZOOM_COMPACTO_LIMITE;
    const zoomBucket = this.zoom < ZOOM_CLUSTER_LIMITE ? Math.floor(this.zoom * 2) : -1;
    if (forcarDeclutter) {
      this.declutterSuja = true;
    }
    if (compacto !== this.ultimoEstadoCompacto || zoomBucket !== this.ultimoZoomBucket) {
      this.ultimoEstadoCompacto = compacto;
      this.ultimoZoomBucket = zoomBucket;
      this.atualizarMarcadores(
        this.ultimosAtrativos,
        this.ultimosVisitados,
        this.roteiroAtivo,
        this.selecionadoId,
      );
    }
  }

  private agendarRender(): void {
    // Unificação estrita de rAF: se já existe animação ativa, o próximo frame de rafAnim já renderizará!
    if (this.rafAnim || this.rafRender || this.destruido) return;
    this.rafRender = window.requestAnimationFrame(() => {
      this.rafRender = 0;
      this.renderizar();
    });
  }

  private projetar(lng: number, lat: number, cx: number, cy: number): [number, number] {
    const [wx, wy] = lngLatToWorld(lng, lat, this.zoom);
    return [wx - cx + this.width / 2, wy - cy + this.height / 2];
  }

  private limparTileEntry(entry: TileEntry): void {
    if (entry.img) {
      entry.img.onload = null;
      entry.img.onerror = null;
      entry.img.src = '';
      entry.img = null;
    }
    if (entry.tintedCanvas) {
      entry.tintedCanvas.width = 0;
      entry.tintedCanvas.height = 0;
      entry.tintedCanvas = undefined;
    }
  }

  private preFiltrarTileAtlas(img: HTMLImageElement): HTMLCanvasElement | undefined {
    try {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth || 256;
      c.height = img.naturalHeight || 256;
      const octx = c.getContext('2d', { alpha: false });
      if (!octx) return undefined;
      if ('filter' in octx) {
        octx.filter = 'sepia(0.24) saturate(0.72) brightness(1.03) contrast(0.95)';
      }
      octx.drawImage(img, 0, 0, c.width, c.height);
      return c;
    } catch {
      return undefined;
    }
  }

  private obterTile(camada: CamadaTile2D, z: number, tx: number, ty: number, permitirFetch: boolean): TileEntry | undefined {
    const key = `${camada}/${z}/${tx}/${ty}`;
    const cached = this.tiles.get(key);
    if (cached) {
      if (cached.failed) {
        if (permitirFetch && (!cached.failedAt || Date.now() - cached.failedAt >= TILE_RETRY_COOLDOWN_MS)) {
          this.limparTileEntry(cached);
          this.tiles.delete(key);
        } else {
          // Não promove tiles falhos no LRU para não deslocar tiles bons nem travar retry futuro
          return cached;
        }
      } else {
        this.tiles.delete(key);
        this.tiles.set(key, cached);
        return cached;
      }
    }
    if (!permitirFetch) return undefined;

    if (this.tiles.size >= MAX_TILES_CACHE) {
      const oldestKey = this.tiles.keys().next().value;
      if (oldestKey) {
        const oldEntry = this.tiles.get(oldestKey);
        if (oldEntry) this.limparTileEntry(oldEntry);
        this.tiles.delete(oldestKey);
      }
    }

    const img = new Image();
    img.decoding = 'async';

    const entry: TileEntry = { img, loaded: false, failed: false };
    img.onload = () => {
      if (this.destruido) return;
      if (camada === 'osm') {
        const baked = this.preFiltrarTileAtlas(img);
        if (baked) {
          entry.tintedCanvas = baked;
          // Libera bitmap original da imagem após assar o canvas filtrado (economiza ~50% de RAM!)
          img.onload = null;
          img.onerror = null;
          img.src = '';
          entry.img = null;
        }
      }
      entry.loaded = true;
      this.agendarRender();
    };
    img.onerror = () => {
      if (this.destruido) return;
      entry.failed = true;
      entry.failedAt = Date.now();
      void this.carregarContorno();
      if (camada === 'esri' && this.modoSatelite && !this.erroSateliteNotificado) {
        this.erroSateliteNotificado = true;
        this.onAviso?.('Imagens de satélite indisponíveis no momento; mantendo camadas locais legíveis.');
      }
      this.agendarRender();
    };
    if (camada === 'esri') {
      img.src = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${ty}/${tx}`;
    } else if (camada === 'esri-trans') {
      img.src = `https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/${z}/${ty}/${tx}`;
    } else if (camada === 'esri-places') {
      img.src = `https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/${z}/${ty}/${tx}`;
    } else {
      img.src = `https://tile.openstreetmap.org/${z}/${tx}/${ty}.png`;
    }
    this.tiles.set(key, entry);
    return entry;
  }

  /**
   * Desenha um tile pronto ou faz fallback instantâneo para um tile ancestral já em cache
   * (recorte proporcional via drawImage), eliminando flashes em branco durante pan/zoom/flyTo!
   */
  private desenharTileOuAncestral(
    ctx: CanvasRenderingContext2D,
    camada: CamadaTile2D,
    zTile: number,
    tx: number,
    ty: number,
    dx: number,
    dy: number,
    tilePx: number,
    permitirFetch: boolean,
  ): void {
    const entry = this.obterTile(camada, zTile, tx, ty, permitirFetch);
    if (entry && entry.loaded && !entry.failed) {
      const fonte = entry.tintedCanvas || entry.img;
      if (fonte) {
        ctx.drawImage(fonte, dx, dy, tilePx + 0.6, tilePx + 0.6);
        return;
      }
    }

    // Fallback para tile ancestral em cache (até 5 níveis acima) — zero flash em branco!
    for (let dz = 1; dz <= 5 && zTile - dz >= 5; dz++) {
      const pz = zTile - dz;
      const ptx = tx >> dz;
      const pty = ty >> dz;
      const parent = this.tiles.get(`${camada}/${pz}/${ptx}/${pty}`);
      if (parent && parent.loaded && !parent.failed) {
        const fonte = parent.tintedCanvas || parent.img;
        if (!fonte) continue;
        const fw = fonte instanceof HTMLCanvasElement ? fonte.width : fonte.naturalWidth || 256;
        const fh = fonte instanceof HTMLCanvasElement ? fonte.height : fonte.naturalHeight || 256;
        const div = 1 << dz;
        const subX = tx - (ptx << dz);
        const subY = ty - (pty << dz);
        const sx = (subX / div) * fw;
        const sy = (subY / div) * fh;
        ctx.drawImage(fonte, sx, sy, fw / div, fh / div, dx, dy, tilePx + 0.6, tilePx + 0.6);
        return;
      }
    }
  }

  private renderizar(): void {
    if (this.destruido) return;
    const ctx = this.ctx;
    const W = this.width;
    const H = this.height;
    const [cx, cy] = lngLatToWorld(this.center[0], this.center[1], this.zoom);
    const scaleZoom = Math.pow(2, this.zoom);
    const viewMinX0 = (cx - W / 2) / scaleZoom;
    const viewMaxX0 = (cx + W / 2) / scaleZoom;
    const viewMinY0 = (cy - H / 2) / scaleZoom;
    const viewMaxY0 = (cy + H / 2) / scaleZoom;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // 1. Fundo base opaco ({ alpha: false })
    ctx.fillStyle = this.modoSatelite ? '#181E1B' : '#f6ead2';
    ctx.fillRect(0, 0, W, H);
    // O quadriculado acompanha o arrasto por baixo dos mapas de ruas.
    // Fica visível enquanto as imagens chegam ou se o provedor estiver indisponível.
    if (!this.modoSatelite) {
      const intervalo = 56 * Math.pow(2, this.zoom - Math.floor(this.zoom));
      const x0 = (W / 2 - cx) % intervalo;
      const y0 = (H / 2 - cy) % intervalo;
      ctx.save();
      ctx.beginPath();
      for (let x = x0; x < W; x += intervalo) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
      for (let y = y0; y < H; y += intervalo) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
      ctx.strokeStyle = 'rgba(127, 89, 57, 0.12)';
      ctx.lineWidth = 0.85;
      ctx.stroke();
      ctx.restore();
      if (this.geoContornoProj && this.zoom < 9) {
        this.desenharPolysProj(ctx, this.geoContornoProj, cx, cy, scaleZoom,
          viewMinX0, viewMaxX0, viewMinY0, viewMaxY0, 'rgba(126, 164, 127, 0.28)', '#d6c8a7', 6);
      }
    }

    // 2. Grade de tiles: congela novas requisições durante animação ou zoom rápido (0 tile storm / 0 HTTP 429!)
    const permitirFetch = this.rafAnim === 0 && !this.emGestoZoom;
    const zTile = clamp(Math.round(this.zoom + 1), 6, 18);
    const nTiles = Math.pow(2, zTile);
    const worldSize = 512 * scaleZoom;
    const tilePx = worldSize / nTiles;
    const worldLeft = cx - W / 2;
    const worldTop = cy - H / 2;
    const txMin = Math.max(0, Math.floor(worldLeft / tilePx));
    const txMax = Math.min(nTiles - 1, Math.floor((cx + W / 2) / tilePx));
    const tyMin = Math.max(0, Math.floor(worldTop / tilePx));
    const tyMax = Math.min(nTiles - 1, Math.floor((cy + H / 2) / tilePx));

    if (this.modoSatelite) {
      for (let tx = txMin; tx <= txMax; tx++) {
        for (let ty = tyMin; ty <= tyMax; ty++) {
          this.desenharTileOuAncestral(
            ctx,
            'esri',
            zTile,
            tx,
            ty,
            tx * tilePx - worldLeft,
            ty * tilePx - worldTop,
            tilePx,
            permitirFetch,
          );
        }
      }
      const overlays: Array<{ camada: CamadaTile2D; alpha: number }> = [
        { camada: 'esri-trans', alpha: 0.72 },
        { camada: 'esri-places', alpha: 0.96 },
      ];
      for (const { camada, alpha } of overlays) {
        ctx.save();
        ctx.globalAlpha = alpha;
        for (let tx = txMin; tx <= txMax; tx++) {
          for (let ty = tyMin; ty <= tyMax; ty++) {
            this.desenharTileOuAncestral(
              ctx,
              camada,
              zTile,
              tx,
              ty,
              tx * tilePx - worldLeft,
              ty * tilePx - worldTop,
              tilePx,
              permitirFetch,
            );
          }
        }
        ctx.restore();
      }
    } else {
      for (let tx = txMin; tx <= txMax; tx++) {
        for (let ty = tyMin; ty <= tyMax; ty++) {
          this.desenharTileOuAncestral(
            ctx,
            'osm',
            zTile,
            tx,
            ty,
            tx * tilePx - worldLeft,
            ty * tilePx - worldTop,
            tilePx,
            permitirFetch,
          );
        }
      }
    }

    // 3. Contorno estadual do Paraná (IBGE)
    if (this.geoContornoProj) {
      this.desenharPolysProj(
        ctx,
        this.geoContornoProj,
        cx,
        cy,
        scaleZoom,
        viewMinX0,
        viewMaxX0,
        viewMinY0,
        viewMaxY0,
        null,
        this.modoSatelite ? '#E5B95C' : '#1B5E42',
        2.0,
      );
    }

    // 4. Camada opcional de Mesorregiões IBGE
    if (this.mostrarMesorregioes && this.geoMesorregioesProj) {
      this.desenharPolysProj(
        ctx,
        this.geoMesorregioesProj,
        cx,
        cy,
        scaleZoom,
        viewMinX0,
        viewMaxX0,
        viewMinY0,
        viewMaxY0,
        this.modoSatelite ? 'rgba(244, 201, 122, 0.06)' : 'rgba(27, 94, 66, 0.05)',
        this.modoSatelite ? '#F4C97A' : '#1B5E42',
        1.4,
        [6, 4],
      );
      if (this.geoCentroidesMesorregioes && this.zoom <= 9.8) {
        ctx.save();
        ctx.font = '600 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = this.modoSatelite ? 'rgba(16, 11, 8, 0.92)' : 'rgba(246, 241, 231, 0.92)';
        ctx.fillStyle = this.modoSatelite ? '#FFFDF8' : '#164A34';
        for (const pt of this.geoCentroidesMesorregioes) {
          const sx = pt.x0 * scaleZoom - cx + W / 2;
          const sy = pt.y0 * scaleZoom - cy + H / 2;
          if (sx < -60 || sx > W + 60 || sy < -30 || sy > H + 30) continue;
          ctx.strokeText(pt.nome, sx, sy);
          ctx.fillText(pt.nome, sx, sy);
        }
        ctx.restore();
      }
    }

    // 5. Camada opcional de Grandes Rios do Paraná (com halo de contraste + rótulos!)
    if (this.mostrarRios && this.geoRiosProj && this.geoRiosProj.length > 0) {
      this.desenharLinhasProj(
        ctx,
        this.geoRiosProj,
        cx,
        cy,
        scaleZoom,
        viewMinX0,
        viewMaxX0,
        viewMinY0,
        viewMaxY0,
        this.modoSatelite ? 'rgba(12, 24, 34, 0.74)' : 'rgba(245, 239, 227, 0.86)',
        4.6,
      );
      this.desenharLinhasProj(
        ctx,
        this.geoRiosProj,
        cx,
        cy,
        scaleZoom,
        viewMinX0,
        viewMaxX0,
        viewMinY0,
        viewMaxY0,
        this.modoSatelite ? '#7DD3FC' : '#236F96',
        2.3,
      );
      if (this.zoom >= 6.0) {
        ctx.save();
        ctx.font = '600 10px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3;
        ctx.strokeStyle = this.modoSatelite ? 'rgba(12, 18, 22, 0.92)' : '#F5EFE3';
        ctx.fillStyle = this.modoSatelite ? '#BAE6FD' : '#185473';
        for (const rio of this.geoRiosProj) {
          if (!rio.nome || rio.labelX0 === undefined || rio.labelY0 === undefined) continue;
          const sx = rio.labelX0 * scaleZoom - cx + W / 2;
          const sy = rio.labelY0 * scaleZoom - cy + H / 2;
          if (sx < -60 || sx > W + 60 || sy < -30 || sy > H + 30) continue;
          ctx.strokeText(rio.nome, sx, sy);
          ctx.fillText(rio.nome, sx, sy);
        }
        ctx.restore();
      }
    }

    // 6. Traçado suavizado do roteiro ativo (pré-projetado em z=0, zero trig por frame!)
    if (this.roteiroAtivo && this.rotaSuaveProj.length >= 2) {
      this.desenharRoteiro(ctx, this.rotaSuaveProj, this.roteiroAtivo.cor, cx, cy, scaleZoom);
    }

    ctx.restore();

    // 7. Reposicionar marcadores + escala com cache
    this.posicionarMarcadores(cx, cy, scaleZoom, permitirFetch);
    this.atualizarEscala();
  }

  private desenharPolysProj(
    ctx: CanvasRenderingContext2D,
    itens: PolyPreProj[],
    cx: number,
    cy: number,
    scaleZoom: number,
    minX0: number,
    maxX0: number,
    minY0: number,
    maxY0: number,
    fill: string | null,
    stroke: string | null,
    lineWidth: number,
    dash?: number[],
  ): void {
    const offX = this.width / 2 - cx;
    const offY = this.height / 2 - cy;
    ctx.save();
    if (dash) ctx.setLineDash(dash);
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    for (const item of itens) {
      if (item.maxX < minX0 || item.minX > maxX0 || item.maxY < minY0 || item.minY > maxY0) continue;
      for (const ring of item.rings) {
        ctx.moveTo(ring[0][0] * scaleZoom + offX, ring[0][1] * scaleZoom + offY);
        for (let i = 1; i < ring.length; i++) {
          ctx.lineTo(ring[i][0] * scaleZoom + offX, ring[i][1] * scaleZoom + offY);
        }
        ctx.closePath();
      }
    }
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill('evenodd');
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
    ctx.restore();
  }

  private desenharLinhasProj(
    ctx: CanvasRenderingContext2D,
    itens: LinePreProj[],
    cx: number,
    cy: number,
    scaleZoom: number,
    minX0: number,
    maxX0: number,
    minY0: number,
    maxY0: number,
    stroke: string,
    lineWidth: number,
    dash?: number[],
  ): void {
    const offX = this.width / 2 - cx;
    const offY = this.height / 2 - cy;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (dash) ctx.setLineDash(dash);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    for (const item of itens) {
      if (item.maxX < minX0 || item.minX > maxX0 || item.maxY < minY0 || item.minY > maxY0) continue;
      for (const line of item.lines) {
        ctx.moveTo(line[0][0] * scaleZoom + offX, line[0][1] * scaleZoom + offY);
        for (let i = 1; i < line.length; i++) {
          ctx.lineTo(line[i][0] * scaleZoom + offX, line[i][1] * scaleZoom + offY);
        }
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  private desenharRoteiro(
    ctx: CanvasRenderingContext2D,
    pts0: Array<[number, number]>,
    cor: string,
    cx: number,
    cy: number,
    scaleZoom: number,
  ): void {
    const offX = this.width / 2 - cx;
    const offY = this.height / 2 - cy;
    const pts: Array<[number, number]> = pts0.map(([x0, y0]) => [x0 * scaleZoom + offX, y0 * scaleZoom + offY]);
    if (pts.length < 2) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.strokeStyle = 'rgba(255, 253, 248, 0.94)';
    ctx.lineWidth = 7;
    ctx.stroke();

    ctx.strokeStyle = cor;
    ctx.lineWidth = 3.2;
    ctx.setLineDash([8, 6]);
    ctx.stroke();
    ctx.setLineDash([]);

    let distAcum = 28;
    const espaco = 64;
    ctx.fillStyle = cor;
    ctx.strokeStyle = '#FFFDF8';
    ctx.lineWidth = 1.6;
    for (let i = 1; i < pts.length; i++) {
      const [x1, y1] = pts[i - 1];
      const [x2, y2] = pts[i];
      const seg = Math.hypot(x2 - x1, y2 - y1);
      if (seg < 0.5) continue;
      const ang = Math.atan2(y2 - y1, x2 - x1);
      while (distAcum + seg >= espaco) {
        const t = (espaco - distAcum) / seg;
        const px = x1 + (x2 - x1) * t;
        const py = y1 + (y2 - y1) * t;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(5.5, 0);
        ctx.lineTo(-4, -4.5);
        ctx.lineTo(-1.8, 0);
        ctx.lineTo(-4, 4.5);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
        ctx.restore();
        distAcum -= espaco;
      }
      distAcum += seg;
    }
    ctx.restore();
  }

  /**
   * Declutter determinístico rodado apenas após estabilização de zoom/gesto,
   * usando coordenadas pré-projetadas (`mx0 * scaleZoom`) e distância ao quadrado (zero `Math.hypot`).
   */
  private recalcularDeclutter(cx: number, cy: number, scaleZoom: number): void {
    this.declutterSuja = false;
    this.ultimoDeclutterCx = cx;
    this.ultimoDeclutterCy = cy;
    if (this.markers.size === 0) return;

    const offX = this.width / 2 - cx;
    const offY = this.height / 2 - cy;
    const margem = 240;
    const visiveisNaJanela: RegistroMarker2D[] = [];
    for (const reg of this.markers.values()) {
      const sx = reg.mx0 * scaleZoom + offX;
      const sy = reg.my0 * scaleZoom + offY;
      if (sx >= -margem && sx <= this.width + margem && sy >= -margem && sy <= this.height + margem) {
        visiveisNaJanela.push(reg);
      }
    }
    const lista = visiveisNaJanela.sort((a, b) => {
      if (b.prioridade !== a.prioridade) return b.prioridade - a.prioridade;
      return a.atrativo.id.localeCompare(b.atrativo.id);
    });

    const raioMin = this.zoom >= 14.4 ? 38 : 32;
    const colocados: Array<{ x: number; y: number; r: number }> = [];

    for (const cl of this.clusters) {
      const cwx = cl.mx0 * scaleZoom;
      const cwy = cl.my0 * scaleZoom;
      colocados.push({ x: cwx, y: cwy, r: 48 });
    }

    for (const reg of lista) {
      const wx = reg.mx0 * scaleZoom;
      const wy = reg.my0 * scaleZoom;
      let ox = 0;
      let oy = 0;
      const colide = (tx: number, ty: number) => {
        for (let i = 0; i < colocados.length; i++) {
          const p = colocados[i];
          const dx = p.x - tx;
          const dy = p.y - ty;
          const lim = raioMin > p.r ? raioMin : p.r;
          if (dx * dx + dy * dy < lim * lim) return true;
        }
        return false;
      };

      if (colide(wx, wy)) {
        let encontrou = false;
        const fatores = [1, 1.6, 2.2, 2.85, 3.5];
        for (const f of fatores) {
          const r = raioMin * f;
          for (let k = 0; k < 12; k++) {
            const ang = (k / 12) * Math.PI * 2 - Math.PI / 2;
            const cxOff = Math.round(Math.cos(ang) * r);
            const cyOff = Math.round(Math.sin(ang) * r);
            if (!colide(wx + cxOff, wy + cyOff)) {
              ox = cxOff;
              oy = cyOff;
              encontrou = true;
              break;
            }
          }
          if (encontrou) break;
        }
      }

      const tr = ox !== 0 || oy !== 0 ? `translate(${ox}px, ${oy}px)` : '';
      if (reg.offsetEl.style.transform !== tr) {
        reg.offsetEl.style.transform = tr;
      }
      colocados.push({ x: wx + ox, y: wy + oy, r: raioMin });
    }
  }

  private posicionarMarcadores(cx: number, cy: number, scaleZoom: number, permitirDeclutter: boolean): void {
    if (
      permitirDeclutter &&
      (this.declutterSuja ||
        Math.abs(cx - this.ultimoDeclutterCx) > 120 ||
        Math.abs(cy - this.ultimoDeclutterCy) > 120)
    ) {
      this.recalcularDeclutter(cx, cy, scaleZoom);
    }

    const offX = this.width / 2 - cx;
    const offY = this.height / 2 - cy;

    for (const reg of this.markers.values()) {
      const sx = reg.mx0 * scaleZoom + offX;
      const sy = reg.my0 * scaleZoom + offY;
      const visivel = sx >= -48 && sx <= this.width + 48 && sy >= -48 && sy <= this.height + 64;
      if (!visivel) {
        if (reg.root.style.display !== 'none') reg.root.style.display = 'none';
      } else {
        if (reg.root.style.display === 'none') reg.root.style.display = '';
        const tr = `translate3d(${Math.round(sx)}px, ${Math.round(sy)}px, 0) translate(-50%, -100%)`;
        if (reg.root.style.transform !== tr) reg.root.style.transform = tr;
      }
    }

    for (const cl of this.clusters) {
      const sx = cl.mx0 * scaleZoom + offX;
      const sy = cl.my0 * scaleZoom + offY;
      const visivel = sx >= 0 && sx <= this.width && sy >= 0 && sy <= this.height;
      if (!visivel) {
        if (cl.root.style.display !== 'none') cl.root.style.display = 'none';
      } else {
        if (cl.root.style.display === 'none') cl.root.style.display = '';
        const tr = `translate3d(${Math.round(sx)}px, ${Math.round(sy)}px, 0) translate(-50%, -50%)`;
        if (cl.root.style.transform !== tr) cl.root.style.transform = tr;
      }
    }

    if (this.userDotEl && this.userCoords) {
      const [ux, uy] = this.projetar(this.userCoords[0], this.userCoords[1], cx, cy);
      const tr = `translate3d(${Math.round(ux)}px, ${Math.round(uy)}px, 0) translate(-50%, -50%)`;
      if (this.userDotEl.style.transform !== tr) this.userDotEl.style.transform = tr;
    }
  }

  private atualizarEscala(): void {
    const metrosPorPx =
      (156543.03392 * Math.cos((this.center[1] * Math.PI) / 180)) / Math.pow(2, this.zoom + 1);
    const maxMetros = metrosPorPx * 92;
    const degraus = [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000];
    let escolhido = degraus[0];
    for (const d of degraus) {
      if (d <= maxMetros) escolhido = d;
    }
    const larguraPx = Math.max(36, Math.round(escolhido / metrosPorPx));
    const texto = escolhido >= 1000 ? `${escolhido / 1000} km` : `${escolhido} m`;
    if (larguraPx !== this.ultimaEscalaPx) {
      this.ultimaEscalaPx = larguraPx;
      this.scaleEl.style.width = `${larguraPx}px`;
    }
    if (texto !== this.ultimaEscalaTxt) {
      this.ultimaEscalaTxt = texto;
      this.scaleEl.textContent = texto;
    }
  }

  public atualizarMarcadores(
    atrativosVisiveis: Atrativo[],
    visitados: Record<string, string>,
    roteiroAtivo: Roteiro | null,
    selecionadoId: string | null,
  ): void {
    this.ultimosAtrativos = atrativosVisiveis;
    this.ultimosVisitados = visitados;
    this.roteiroAtivo = roteiroAtivo;
    this.selecionadoId = selecionadoId;

    // Pré-projeta curva suavizada do roteiro em Mercator z=0 (zero trig por frame!)
    if (roteiroAtivo && !roteiroAtivo.somenteLeitura) {
      const pontos: [number, number][] = [];
      for (const id of roteiroAtivo.paradas) {
        const a = ATRATIVOS_POR_ID.get(id);
        if (a && !ehModoLeitura(a) && Array.isArray(a.coords)) pontos.push(a.coords);
      }
      const suave = suavizarRota(pontos, 14);
      this.rotaSuaveProj = suave.map(([lng, lat]) => lngLatToWorld(lng, lat, 0));
    } else {
      this.rotaSuaveProj = [];
    }

    for (const cl of this.clusters) cl.root.remove();
    this.clusters = [];

    const usarCluster = this.zoom < ZOOM_CLUSTER_LIMITE && !roteiroAtivo && atrativosVisiveis.length > 35;
    this.ultimoEstadoCompacto = this.zoom < ZOOM_COMPACTO_LIMITE;
    this.ultimoZoomBucket = usarCluster ? Math.floor(this.zoom * 2) : -1;

    let individuais = atrativosVisiveis;
    if (usarCluster) {
      const cellPx = window.innerWidth < 960 ? 54 : 58;
      const zoomGrade = Math.floor(this.zoom * 2) / 2;
      const buckets = new Map<string, Atrativo[]>();
      const avulsos: Atrativo[] = [];

      for (const a of atrativosVisiveis) {
        if (!Array.isArray(a.coords)) continue;
        if (a.id === selecionadoId) {
          avulsos.push(a);
          continue;
        }
        const [wx, wy] = lngLatToWorld(a.coords[0], a.coords[1], zoomGrade);
        const key = `${Math.floor(wx / cellPx)}:${Math.floor(wy / cellPx)}`;
        const grupo = buckets.get(key);
        if (grupo) grupo.push(a);
        else buckets.set(key, [a]);
      }

      // Funde clusters com centróides próximos (< 44 px) para evitar sobreposição em Foz, Curitiba e Maringá
      interface GrupoCluster {
        itens: Atrativo[];
        wx: number;
        wy: number;
      }
      const gruposBrutos: GrupoCluster[] = [];
      for (const grupo of buckets.values()) {
        let sx = 0;
        let sy = 0;
        for (const g of grupo) {
          if (!g.coords) continue;
          const [gx, gy] = lngLatToWorld(g.coords[0], g.coords[1], zoomGrade);
          sx += gx;
          sy += gy;
        }
        gruposBrutos.push({ itens: [...grupo], wx: sx / grupo.length, wy: sy / grupo.length });
      }

      const DIST_MERGE_SQ = 44 * 44;
      let fundiu = true;
      while (fundiu) {
        fundiu = false;
        for (let i = 0; i < gruposBrutos.length; i++) {
          for (let j = i + 1; j < gruposBrutos.length; j++) {
            const dx = gruposBrutos[i].wx - gruposBrutos[j].wx;
            const dy = gruposBrutos[i].wy - gruposBrutos[j].wy;
            if (dx * dx + dy * dy < DIST_MERGE_SQ) {
              const n1 = gruposBrutos[i].itens.length;
              const n2 = gruposBrutos[j].itens.length;
              const tot = n1 + n2;
              gruposBrutos[i].wx = (gruposBrutos[i].wx * n1 + gruposBrutos[j].wx * n2) / tot;
              gruposBrutos[i].wy = (gruposBrutos[i].wy * n1 + gruposBrutos[j].wy * n2) / tot;
              gruposBrutos[i].itens.push(...gruposBrutos[j].itens);
              gruposBrutos.splice(j, 1);
              fundiu = true;
              break;
            }
          }
          if (fundiu) break;
        }
      }

      for (const grp of gruposBrutos) {
        const grupo = grp.itens;
        if (grupo.length === 1) {
          avulsos.push(grupo[0]);
          continue;
        }
        let sumLng = 0;
        let sumLat = 0;
        for (const g of grupo) {
          if (!g.coords) continue;
          sumLng += g.coords[0];
          sumLat += g.coords[1];
        }
        const centro: [number, number] = [sumLng / grupo.length, sumLat / grupo.length];
        const root = document.createElement('div');
        root.className = 'mapa-marker-root mapa2d-marker mapa-cluster-root';
        root.style.zIndex = '15';

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `mapa-cluster-btn${grupo.length >= 10 ? ' is-large' : ''}`;
        btn.setAttribute('aria-label', `Agrupamento com ${grupo.length} lugares — clique para aproximar`);
        btn.title = `${grupo.length} lugares nesta área — clique para aproximar`;
        btn.innerHTML = `<span class="mono-inline">${grupo.length}</span>`;
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const destinoZoom = Math.min(15.6, Math.max(this.zoom + 2.0, ZOOM_CLUSTER_LIMITE + 0.35));
          const centroAjustado = this.aplicarPaddingCentro(centro, destinoZoom, Boolean(this.selecionadoId));
          this.animarCamera(centroAjustado, destinoZoom, 460);
        });

        root.appendChild(btn);
        this.markersLayer.appendChild(root);
        const [cmx0, cmy0] = lngLatToWorld(centro[0], centro[1], 0);
        this.clusters.push({ root, coords: centro, mx0: cmx0, my0: cmy0 });
      }
      individuais = avulsos;
    }

    const compactoGlobal = this.zoom < ZOOM_COMPACTO_LIMITE && !roteiroAtivo && atrativosVisiveis.length > 26;

    const ordemRoteiro = new Map<string, number>();
    if (roteiroAtivo) {
      roteiroAtivo.paradas.forEach((id, idx) => ordemRoteiro.set(id, idx + 1));
    }

    const visiveisIds = new Set(individuais.map((a) => a.id));
    for (const [id, reg] of this.markers.entries()) {
      if (!visiveisIds.has(id)) {
        reg.root.remove();
        this.markers.delete(id);
      }
    }

    for (const atrativo of individuais) {
      const cat = CATEGORIAS_POR_ID.get(atrativo.categoria);
      const numeroRoteiro = ordemRoteiro.get(atrativo.id);
      const emRoteiro = typeof numeroRoteiro === 'number';
      const corPin = emRoteiro && roteiroAtivo ? roteiroAtivo.cor : cat?.cor || '#1B5E42';
      const visitado = Boolean(visitados[atrativo.id]);
      const selecionado = selecionadoId === atrativo.id;
      const atenuado = Boolean(roteiroAtivo && !emRoteiro);
      // Paridade total com WebGL: pontos atenuados fora do roteiro encolhem para pontos compactos 14x14!
      const compacto =
        (compactoGlobal && !atrativo.destaque && !selecionado && !visitado) || (atenuado && !selecionado);
      const prioridade = selecionado ? 4 : emRoteiro ? 3 : atrativo.destaque ? 2 : atenuado ? 0 : 1;

      const assinatura = `${corPin}|${visitado}|${numeroRoteiro ?? ''}|${selecionado}|${atenuado}|${compacto}`;
      const existente = this.markers.get(atrativo.id);

      if (existente) {
        existente.prioridade = prioridade;
        if (existente.assinatura !== assinatura) {
          this.aplicarEstadoPin(existente.root, existente.btn, atrativo, cat?.nome || '', {
            corPin,
            visitado,
            numeroRoteiro,
            selecionado,
            atenuado,
            emRoteiro,
            compacto,
          });
          existente.assinatura = assinatura;
        }
        continue;
      }

      const root = document.createElement('div');
      root.className = 'mapa-marker-root mapa2d-marker';

      const offsetEl = document.createElement('div');
      offsetEl.className = 'mapa-pin-offset';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mapa-pin-btn';
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this.onSelecionarAtrativo(atrativo);
      });

      this.aplicarEstadoPin(root, btn, atrativo, cat?.nome || '', {
        corPin,
        visitado,
        numeroRoteiro,
        selecionado,
        atenuado,
        emRoteiro,
        compacto,
      });

      offsetEl.appendChild(btn);
      root.appendChild(offsetEl);
      this.markersLayer.appendChild(root);

      if (!atrativo.coords) continue;
      const [mx0, my0] = lngLatToWorld(atrativo.coords[0], atrativo.coords[1], 0);
      this.markers.set(atrativo.id, { root, offsetEl, btn, assinatura, atrativo, prioridade, mx0, my0 });
    }

    this.declutterSuja = true;
    this.agendarRender();
  }

  private aplicarEstadoPin(
    root: HTMLDivElement,
    btn: HTMLButtonElement,
    atrativo: Atrativo,
    catNome: string,
    opts: {
      corPin: string;
      visitado: boolean;
      numeroRoteiro?: number;
      selecionado: boolean;
      atenuado: boolean;
      emRoteiro: boolean;
      compacto: boolean;
    },
  ): void {
    root.style.zIndex = opts.selecionado
      ? '24'
      : opts.emRoteiro
        ? '18'
        : atrativo.destaque
          ? '12'
          : opts.atenuado
            ? '2'
            : '6';

    btn.className = 'mapa-pin-btn';
    if (opts.selecionado) btn.classList.add('is-selected');
    if (opts.atenuado) btn.classList.add('is-dimmed');
    if (opts.emRoteiro) btn.classList.add('is-route-stop');
    if (opts.compacto) btn.classList.add('is-compact');

    btn.setAttribute(
      'aria-label',
      `${atrativo.nomeCurto} (${catNome})${opts.visitado ? ' — carimbado no passaporte' : ''}`,
    );

    const svg = pinMedalhaoSvg(atrativo.categoria, opts.corPin, {
      visitado: opts.visitado,
      numeroRoteiro: opts.numeroRoteiro,
      destaque: atrativo.destaque,
      compacto: opts.compacto,
    });

    btn.innerHTML = `
      <span class="mapa-pin-visual">${svg}</span>
      <span class="mapa-pin-label">${escapeHtml(atrativo.nomeCurto)}</span>
    `;
  }

  public voarParaAtrativo(atrativo: Atrativo, fichaAberta = true): void {
    this.selecionadoId = atrativo.id;
    if (ehModoLeitura(atrativo) || !Array.isArray(atrativo.coords)) return;
    const zoomAlvo = Math.max(
      this.zoom,
      atrativo.categoria === 'natureza' || atrativo.categoria === 'rural' ? 13.0 : 14.6,
    );
    const centroAjustado = this.aplicarPaddingCentro(atrativo.coords, zoomAlvo, fichaAberta);
    this.animarCamera(centroAjustado, zoomAlvo, 540);
  }

  public voarParaRegiao(regiao: Regiao, fichaAberta = false): void {
    const centroAjustado = this.aplicarPaddingCentro(regiao.centro, regiao.zoom, fichaAberta);
    this.animarCamera(centroAjustado, regiao.zoom, 560);
  }

  public enquadrarRoteiro(roteiro: Roteiro, fichaAberta = false): void {
    const coords: [number, number][] = [];
    for (const id of roteiro.paradas) {
      const a = ATRATIVOS_POR_ID.get(id);
      if (a && !ehModoLeitura(a) && Array.isArray(a.coords)) coords.push(a.coords);
    }
    if (coords.length === 0) return;

    let minLng = Infinity;
    let maxLng = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;
    for (const [lng, lat] of coords) {
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }

    const pad = this.obterPaddingCamera(fichaAberta);
    const dispW = Math.max(180, this.width - pad.left - pad.right - 48);
    const dispH = Math.max(180, this.height - pad.top - pad.bottom - 52);

    const [x1, y1] = lngLatToWorld(minLng, maxLat, 0);
    const [x2, y2] = lngLatToWorld(maxLng, minLat, 0);
    const spanX = Math.max(x2 - x1, 1e-6);
    const spanY = Math.max(y2 - y1, 1e-6);
    const zoomX = Math.log2(dispW / spanX);
    const zoomY = Math.log2(dispH / spanY);
    const zoomAlvo = clamp(Math.min(zoomX, zoomY), MIN_ZOOM, 15.4);

    const centroMeio: [number, number] = [(minLng + maxLng) / 2, (minLat + maxLat) / 2];
    const centroAjustado = this.aplicarPaddingCentro(centroMeio, zoomAlvo, fichaAberta);
    this.animarCamera(centroAjustado, zoomAlvo, 620);
  }

  private enquadrarParanaInicial(fichaAberta: boolean, duracaoMs: number): void {
    const [[minLng, minLat], [maxLng, maxLat]] = ENQUADRAMENTO_PARANA;
    const pad = this.obterPaddingCamera(fichaAberta);
    const dispW = Math.max(180, this.width - pad.left - pad.right - 20);
    const dispH = Math.max(180, this.height - pad.top - pad.bottom - 20);
    const [x1, y1] = lngLatToWorld(minLng, maxLat, 0);
    const [x2, y2] = lngLatToWorld(maxLng, minLat, 0);
    const zoomX = Math.log2(dispW / Math.max(x2 - x1, 1e-6));
    const zoomY = Math.log2(dispH / Math.max(y2 - y1, 1e-6));
    const zoomAlvo = clamp(Math.min(zoomX, zoomY), MIN_ZOOM, 8.0);
    const centroMeio: [number, number] = [(minLng + maxLng) / 2, (minLat + maxLat) / 2];
    const centroAjustado = this.aplicarPaddingCentro(centroMeio, zoomAlvo, fichaAberta);
    this.animarCamera(centroAjustado, zoomAlvo, duracaoMs);
  }

  public resetarVisao(fichaAberta = false): void {
    this.enquadrarParanaInicial(fichaAberta, 520);
  }

  public alternarSatelite(ativo: boolean): void {
    this.modoSatelite = ativo;
    this.erroSateliteNotificado = false;
    this.atualizarTextoAtribuicao();
    this.agendarRender();
  }

  public alternarMesorregioes(visivel: boolean): void {
    this.mostrarMesorregioes = visivel;
    if (visivel && !this.geoMesorregioesProj) {
      void this.carregarMesorregioes();
    }
    this.agendarRender();
  }

  public alternarRios(visivel: boolean): void {
    this.mostrarRios = visivel;
    if (visivel && !this.geoRiosProj) {
      void this.carregarRios();
    }
    this.agendarRender();
  }

  public definirCameraInicial(center: [number, number], zoom: number): void {
    this.cancelarAnimacao();
    this.center = clampCentro(center);
    this.zoom = clamp(zoom, MIN_ZOOM, MAX_ZOOM);
    this.agendarRender();
  }

  public definirPosicaoUsuario(coords: [number, number], centralizar = false): void {
    this.userCoords = coords;
    if (!this.userDotEl) {
      this.userDotEl = document.createElement('div');
      this.userDotEl.className = 'mapa-user-dot mapa2d-user-dot';
      this.userDotEl.title = 'Você está aqui';
      this.markersLayer.appendChild(this.userDotEl);
    }
    if (centralizar) {
      const centroAjustado = this.aplicarPaddingCentro(coords, 12.2, false);
      this.animarCamera(centroAjustado, 12.2, 560);
    } else {
      this.agendarRender();
    }
  }

  public centralizarUsuario(): Promise<{ coords: [number, number] | null; mensagem: string }> {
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
          this.userCoords = coords;
          if (!this.userDotEl) {
            this.userDotEl = document.createElement('div');
            this.userDotEl.className = 'mapa-user-dot mapa2d-user-dot';
            this.userDotEl.title = 'Você está aqui';
            this.markersLayer.appendChild(this.userDotEl);
          }
          const centroAjustado = this.aplicarPaddingCentro(coords, 12.2, false);
          this.animarCamera(centroAjustado, 12.2, 560);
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

  public destroy(): void {
    this.destruido = true;
    this.cancelarAnimacao();
    if (this.zoomSettleTimer !== null) {
      window.clearTimeout(this.zoomSettleTimer);
      this.zoomSettleTimer = null;
    }
    if (this.rafRender) {
      window.cancelAnimationFrame(this.rafRender);
      this.rafRender = 0;
    }
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.rootEl.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.rootEl.removeEventListener('wheel', this.onWheel);
    this.rootEl.removeEventListener('dblclick', this.onDblClick);
    this.rootEl.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('online', this.onOnline);
    for (const entry of this.tiles.values()) {
      this.limparTileEntry(entry);
    }
    this.tiles.clear();
    for (const cl of this.clusters) cl.root.remove();
    this.clusters = [];
    this.markers.clear();
    this.rootEl.remove();
  }
}
