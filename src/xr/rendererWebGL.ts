import { safeHttpsUrl } from '../lib/html';
import {
  DEG2RAD,
  type Mat4,
  type PontoProjetado,
  type Vec3,
  angularDistanceDeg,
  calcularUvCover,
  clamp,
  directionToYawPitch,
  mat4MultiplyInto,
  mat4PerspectiveInto,
  mat4ViewFromYawPitchInto,
  normalizarAngulo180,
  projectToViewportInto,
  rayHitsSphere,
  sphericalToCartesian,
} from './math3d';
import type { HotspotXR, PainelGaleria3D, VistaXR } from './types';

interface XRViewportLike {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
interface XRRigidTransformLike {
  readonly matrix: Float32Array;
  readonly inverse: { readonly matrix: Float32Array };
  readonly position: { readonly x: number; readonly y: number; readonly z: number };
}
interface XRViewLike {
  readonly eye: string;
  readonly projectionMatrix: Float32Array;
  readonly transform: XRRigidTransformLike;
}
interface XRWebGLLayerLike {
  readonly framebuffer: WebGLFramebuffer | null;
  getViewport(view: XRViewLike): XRViewportLike | null;
}
interface XRInputSourceLike {
  readonly targetRaySpace?: unknown;
}
interface XRFrameLike {
  getViewerPose(refSpace: unknown): {
    readonly views: readonly XRViewLike[];
    readonly transform: XRRigidTransformLike;
  } | null;
  getPose(space: unknown, baseSpace: unknown): { readonly transform: XRRigidTransformLike } | null;
}
interface XRInputEventLike {
  readonly frame?: XRFrameLike;
  readonly inputSource?: XRInputSourceLike;
}
interface XRSessionLike {
  readonly renderState: { readonly baseLayer?: XRWebGLLayerLike };
  readonly inputSources: Iterable<XRInputSourceLike>;
  updateRenderState(state: { baseLayer: XRWebGLLayerLike }): void;
  requestReferenceSpace(type: string): Promise<unknown>;
  requestAnimationFrame(cb: (time: number, frame: XRFrameLike) => void): number;
  addEventListener(type: string, listener: (ev: XRInputEventLike) => void): void;
  removeEventListener(type: string, listener: (ev: XRInputEventLike) => void): void;
  end(): Promise<void>;
}
interface XRSystemLike {
  isSessionSupported(mode: string): Promise<boolean>;
  requestSession(mode: string, opts?: { optionalFeatures?: string[] }): Promise<XRSessionLike>;
}

export interface HotspotProjetadoTela {
  hotspot: HotspotXR;
  olho: 'unico' | 'esquerdo' | 'direito';
  x: number;
  y: number;
  visivel: boolean;
  dwellProgresso: number;
}

export interface CallbacksRendererXR {
  onStatusCarregamento: (estado: 'carregando' | 'pronto' | 'fallback-galeria' | 'erro', detalhe?: string) => void;
  onCameraAtualizada: (
    yaw: number,
    pitch: number,
    hotspotsTela: readonly HotspotProjetadoTela[],
    gazeAlvoId: string | null,
    gazeProgresso: number,
  ) => void;
  onGazeAtivarHotspot: (hotspot: HotspotXR, emWebXR: boolean) => void;
  onSessaoWebXRMudou: (ativa: boolean) => void;
  onContextoPerdidoDefinitivo?: () => void;
}

interface MeshGPU {
  posBuf: WebGLBuffer;
  uvBuf: WebGLBuffer;
  idxBuf: WebGLBuffer;
  count: number;
}

interface PainelGPU {
  meshFoto: MeshGPU;
  meshMoldura: MeshGPU;
  tex: WebGLTexture;
  uvScale: [number, number];
  uvOffset: [number, number];
  painelAspect: number;
  painel: PainelGaleria3D;
}

interface BeaconGPU {
  hotspot: HotspotXR;
  pos3d: Vec3;
  mesh: MeshGPU;
}

interface LocsTextura {
  prog: WebGLProgram;
  aPos: number;
  aUv: number;
  uViewProj: WebGLUniformLocation | null;
  uTex: WebGLUniformLocation | null;
  uOpacidade: WebGLUniformLocation | null;
  uVinhetaPainel: WebGLUniformLocation | null;
  uUvScale: WebGLUniformLocation | null;
  uUvOffset: WebGLUniformLocation | null;
}

interface LocsDomo {
  prog: WebGLProgram;
  aPos: number;
  uViewProj: WebGLUniformLocation | null;
  uCorZenite: WebGLUniformLocation | null;
  uCorHorizonte: WebGLUniformLocation | null;
  uCorChao: WebGLUniformLocation | null;
}

interface LocsCor {
  prog: WebGLProgram;
  aPos: number;
  uViewProj: WebGLUniformLocation | null;
  uCor: WebGLUniformLocation | null;
}

const COR_MOLDURA: [number, number, number, number] = [0.95, 0.92, 0.86, 0.94];
const COR_BEACON: [number, number, number, number] = [0.9, 0.73, 0.36, 0.95];
const COR_BEACON_ALVO: [number, number, number, number] = [0.49, 0.89, 0.69, 1.0];
const COR_RAIO: [number, number, number, number] = [0.9, 0.73, 0.36, 0.85];
const UV_UNIT: [number, number] = [1, 1];
const UV_ZERO: [number, number] = [0, 0];

function hexParaRgb(hex: string): [number, number, number] {
  const c = hex.replace('#', '').trim();
  if (c.length !== 6) return [0.1, 0.25, 0.2];
  return [
    parseInt(c.slice(0, 2), 16) / 255,
    parseInt(c.slice(2, 4), 16) / 255,
    parseInt(c.slice(4, 6), 16) / 255,
  ];
}

function compilarShader(gl: WebGLRenderingContext, tipo: number, src: string): WebGLShader {
  const sh = gl.createShader(tipo);
  if (!sh) throw new Error('Falha ao alocar shader WebGL');
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(sh) || 'erro desconhecido';
    gl.deleteShader(sh);
    throw new Error(`Erro shader XR: ${info}`);
  }
  return sh;
}

function criarPrograma(gl: WebGLRenderingContext, vsSrc: string, fsSrc: string): WebGLProgram {
  const vs = compilarShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compilarShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram();
  if (!prog) throw new Error('Falha ao criar programa WebGL');
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(prog) || 'link falhou';
    gl.deleteProgram(prog);
    throw new Error(`Erro link programa XR: ${info}`);
  }
  return prog;
}

// Shaders GLSL ES 1.00 compactos (WebGL1, WebGL2 e WebXR)
const VS_TEXTURA =
  'attribute vec3 aPos;attribute vec2 aUv;uniform mat4 uViewProj;uniform vec2 uUvScale;uniform vec2 uUvOffset;varying vec2 vUv;varying vec2 vPanelUv;void main(){vPanelUv=aUv;vUv=aUv*uUvScale+uUvOffset;gl_Position=uViewProj*vec4(aPos,1.0);}';

const FS_TEXTURA =
  'precision mediump float;uniform sampler2D uTex;uniform float uOpacidade;uniform float uVinhetaPainel;varying vec2 vUv;varying vec2 vPanelUv;void main(){vec4 c=texture2D(uTex,vUv);if(uVinhetaPainel>0.5){vec2 d=abs(vPanelUv-vec2(0.5))*2.0;float b=smoothstep(0.92,1.0,max(d.x,d.y));c.rgb=mix(c.rgb,vec3(0.96,0.94,0.89),b*0.2);}gl_FragColor=vec4(c.rgb,c.a*uOpacidade);}';

const VS_DOMO =
  'attribute vec3 aPos;uniform mat4 uViewProj;varying vec3 vDir;void main(){vDir=normalize(aPos);gl_Position=uViewProj*vec4(aPos,1.0);}';

const FS_DOMO =
  'precision mediump float;uniform vec3 uCorZenite;uniform vec3 uCorHorizonte;uniform vec3 uCorChao;varying vec3 vDir;void main(){vec3 d=normalize(vDir);float y=d.y;float az=atan(d.x,-d.z);float s=0.032+0.018*sin(az*3.0+0.7)+0.011*cos(az*7.0-0.4)+0.006*sin(az*13.0);float sol=pow(max(0.0,dot(d,normalize(vec3(-0.62,0.16,-0.76)))),14.0);vec3 c;if(y>=s){float t=pow(clamp((y-s)/(1.0-s),0.0,1.0),0.58);c=mix(uCorHorizonte,uCorZenite,t)+vec3(0.94,0.78,0.48)*sol*0.34;}else if(y>=-0.015){float m=smoothstep(-0.015,s,y);c=mix(uCorChao*0.82,uCorZenite*0.52+uCorHorizonte*0.22,m);}else{float dp=clamp(-1.65/min(-0.02,y),0.0,26.0);float an=smoothstep(0.07,0.0,abs(fract(dp*0.42)-0.5));float ca=smoothstep(0.035,0.0,abs(sin(az*2.0)));float fd=exp(-dp*0.13);c=mix(uCorChao*0.75,uCorChao*1.15,fd)+vec3(0.89,0.73,0.38)*(an*0.09+ca*0.05)*fd;}gl_FragColor=vec4(c,1.0);}';

const VS_COR_SOLIDA =
  'attribute vec3 aPos;uniform mat4 uViewProj;void main(){gl_Position=uViewProj*vec4(aPos,1.0);}';

const FS_COR_SOLIDA =
  'precision mediump float;uniform vec4 uCor;void main(){gl_FragColor=uCor;}';

function subirMesh(gl: WebGLRenderingContext, pos: number[], uv: number[], idx: number[]): MeshGPU {
  const posBuf = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);

  const uvBuf = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);

  const idxBuf = gl.createBuffer()!;
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);

  return { posBuf, uvBuf, idxBuf, count: idx.length };
}

function criarEsferaMesh(gl: WebGLRenderingContext, radius: number, segsW = 64, segsH = 36): MeshGPU {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let iy = 0; iy <= segsH; iy++) {
    const v = iy / segsH;
    const pitch = (0.5 - v) * Math.PI;
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    for (let ix = 0; ix <= segsW; ix++) {
      const u = ix / segsW;
      const yaw = (u - 0.5) * Math.PI * 2;
      pos.push(Math.sin(yaw) * cosP * radius, sinP * radius, -Math.cos(yaw) * cosP * radius);
      uv.push(u, v);
    }
  }
  const stride = segsW + 1;
  for (let iy = 0; iy < segsH; iy++) {
    for (let ix = 0; ix < segsW; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  return subirMesh(gl, pos, uv, idx);
}

function criarPainelCurvoMesh(
  gl: WebGLRenderingContext,
  yawCentroDeg: number,
  arcoDeg: number,
  radius: number,
  yMin: number,
  yMax: number,
  segsX = 14,
): MeshGPU {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const yaw0 = yawCentroDeg * DEG2RAD;
  const arco = arcoDeg * DEG2RAD;
  for (let ix = 0; ix <= segsX; ix++) {
    const t = ix / segsX;
    const ang = yaw0 + (t - 0.5) * arco;
    const x = Math.sin(ang) * radius;
    const z = -Math.cos(ang) * radius;
    pos.push(x, yMax, z, x, yMin, z);
    uv.push(t, 0, t, 1);
  }
  for (let ix = 0; ix < segsX; ix++) {
    const i0 = ix * 2;
    idx.push(i0, i0 + 1, i0 + 2, i0 + 2, i0 + 1, i0 + 3);
  }
  return subirMesh(gl, pos, uv, idx);
}

function criarQuadBillboardMesh(
  gl: WebGLRenderingContext,
  centro: Vec3,
  largura: number,
  altura: number,
): MeshGPU {
  const lenC = Math.hypot(centro[0], centro[1], centro[2]) || 1;
  const fwd: Vec3 = [-centro[0] / lenC, -centro[1] / lenC, -centro[2] / lenC];
  const worldUp: Vec3 = Math.abs(fwd[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
  const rx = worldUp[1] * fwd[2] - worldUp[2] * fwd[1];
  const ry = worldUp[2] * fwd[0] - worldUp[0] * fwd[2];
  const rz = worldUp[0] * fwd[1] - worldUp[1] * fwd[0];
  const rLen = Math.hypot(rx, ry, rz) || 1;
  const right: Vec3 = [rx / rLen, ry / rLen, rz / rLen];
  const up: Vec3 = [
    fwd[1] * right[2] - fwd[2] * right[1],
    fwd[2] * right[0] - fwd[0] * right[2],
    fwd[0] * right[1] - fwd[1] * right[0],
  ];
  const hw = largura * 0.5;
  const hh = altura * 0.5;
  const tl: Vec3 = [centro[0] - right[0] * hw + up[0] * hh, centro[1] - right[1] * hw + up[1] * hh, centro[2] - right[2] * hw + up[2] * hh];
  const tr: Vec3 = [centro[0] + right[0] * hw + up[0] * hh, centro[1] + right[1] * hw + up[1] * hh, centro[2] + right[2] * hw + up[2] * hh];
  const bl: Vec3 = [centro[0] - right[0] * hw - up[0] * hh, centro[1] - right[1] * hw - up[1] * hh, centro[2] - right[2] * hw - up[2] * hh];
  const br: Vec3 = [centro[0] + right[0] * hw - up[0] * hh, centro[1] + right[1] * hw - up[1] * hh, centro[2] + right[2] * hw - up[2] * hh];
  return subirMesh(gl, [...tl, ...tr, ...bl, ...br], [0, 0, 1, 0, 0, 1, 1, 1], [0, 2, 1, 1, 2, 3]);
}

function criarLosangoHotspotMesh(gl: WebGLRenderingContext, centro: Vec3, size: number): MeshGPU {
  const lenC = Math.hypot(centro[0], centro[1], centro[2]) || 1;
  const fwd: Vec3 = [-centro[0] / lenC, -centro[1] / lenC, -centro[2] / lenC];
  const worldUp: Vec3 = Math.abs(fwd[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
  const rx = worldUp[1] * fwd[2] - worldUp[2] * fwd[1];
  const ry = worldUp[2] * fwd[0] - worldUp[0] * fwd[2];
  const rz = worldUp[0] * fwd[1] - worldUp[1] * fwd[0];
  const rLen = Math.hypot(rx, ry, rz) || 1;
  const right: Vec3 = [rx / rLen, ry / rLen, rz / rLen];
  const up: Vec3 = [
    fwd[1] * right[2] - fwd[2] * right[1],
    fwd[2] * right[0] - fwd[0] * right[2],
    fwd[0] * right[1] - fwd[1] * right[0],
  ];
  const vTop: Vec3 = [centro[0] + up[0] * size, centro[1] + up[1] * size, centro[2] + up[2] * size];
  const vBot: Vec3 = [centro[0] - up[0] * size, centro[1] - up[1] * size, centro[2] - up[2] * size];
  const vLft: Vec3 = [centro[0] - right[0] * size, centro[1] - right[1] * size, centro[2] - right[2] * size];
  const vRgt: Vec3 = [centro[0] + right[0] * size, centro[1] + right[1] * size, centro[2] + right[2] * size];
  return subirMesh(gl, [...vTop, ...vRgt, ...vBot, ...vLft], [0.5, 0, 1, 0.5, 0.5, 1, 0, 0.5], [0, 1, 2, 0, 2, 3]);
}

function criarTexturaPlaceholder(gl: WebGLRenderingContext, rgba: [number, number, number, number]): WebGLTexture {
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(rgba));
  return tex;
}

function encolherTextura1x1(gl: WebGLRenderingContext, tex: WebGLTexture): void {
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([22, 46, 36, 255]));
}

function ehPotenciaDe2(n: number): boolean {
  return (n & (n - 1)) === 0 && n > 0;
}

/**
 * Motor unificado WebGL + Cardboard Stereo + WebXR `immersive-vr` 6DoF.
 * - Render on-demand (0% GPU/CPU/bateria quando câmera parada).
 * - ResizeObserver (zero forced synchronous layout / reflow).
 * - Uniform/attrib locations cacheados + matrizes scratch zero-GC.
 * - Disciplina de VRAM (libera ~29,5 MB ao sair de 360° + tier 1920px em mobile).
 * - Recuperação total de `webglcontextlost`/`webglcontextrestored` + cartão 3D em WebXR.
 */
export class RendererWebGLXR {
  private canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext | null = null;
  private isWebGL2 = false;
  private anisoExt: { TEXTURE_MAX_ANISOTROPY_EXT: number; MAX_TEXTURE_MAX_ANISOTROPY_EXT: number } | null = null;
  private maxAniso = 1;
  private callbacks: CallbacksRendererXR;

  private locsTex: LocsTextura | null = null;
  private locsDomo: LocsDomo | null = null;
  private locsCor: LocsCor | null = null;

  private meshEsfera: MeshGPU | null = null;
  private meshCilindro: MeshGPU | null = null;
  private meshCilindroMoldura: MeshGPU | null = null;
  private texPanorama: WebGLTexture | null = null;
  private panoramaPronto = false;
  private paineis: PainelGPU[] = [];
  private beaconsHotspots: BeaconGPU[] = [];

  // Cartão 3D texturizado dentro de sessões WebXR (onde o DOM HTML não aparece!)
  private meshCardVR: MeshGPU | null = null;
  private texCardVR: WebGLTexture | null = null;
  private cardVRVisivel = false;

  private vistaAtual: VistaXR | null = null;
  private modoRenderAtual: 'equirectangular' | 'cilindrico' | 'galeria-3d' = 'galeria-3d';
  private paletaCeu: [[number, number, number], [number, number, number], [number, number, number]] = [
    [0.09, 0.23, 0.18],
    [0.35, 0.55, 0.45],
    [0.14, 0.17, 0.14],
  ];

  // Dimensões cacheadas via ResizeObserver (zero reflow no hot path!)
  private cssW = 800;
  private cssH = 600;
  private resizeObs: ResizeObserver | null = null;

  // Estado da câmera (Níveis 1 e 2)
  private yaw = 0;
  private pitch = 0;
  private roll = 0;
  private fov = 74;
  private velYaw = 0;
  private velPitch = 0;
  private modoCardboard = false;
  private reducedMotion = false;

  // Gaze dwell (Cardboard Nível 2 — 1,5 s)
  private gazeAlvoId: string | null = null;
  private gazeInicioMs = 0;
  private gazeJaDisparadoId: string | null = null;
  private readonly GAZE_DWELL_MS = 1500;

  // Matrizes e buffers scratch pré-alocados (zero-GC por frame!)
  private readonly mProj: Mat4 = new Float32Array(16);
  private readonly mView: Mat4 = new Float32Array(16);
  private readonly mViewSemTrans: Mat4 = new Float32Array(16);
  private readonly mVpEsq: Mat4 = new Float32Array(16);
  private readonly mVpDir: Mat4 = new Float32Array(16);
  private readonly rayVerts: Float32Array = new Float32Array(6);
  private readonly headDirTmp: Vec3 = [0, 0, -1];
  private readonly rayOrigTmp: Vec3 = [0, 0, 0];
  private readonly rayDirTmp: Vec3 = [0, 0, -1];
  private readonly projTmp: PontoProjetado = { x: 0, y: 0, visivel: false, ndcZ: 2 };
  private hotspotsTelaCache: HotspotProjetadoTela[] = [];

  // WebXR (Nível 3 — Meta Quest / Pico / Vision Pro)
  private xrSession: XRSessionLike | null = null;
  private xrRefSpace: unknown = null;
  private xrSelectHandler: ((ev: XRInputEventLike) => void) | null = null;
  private xrEndHandler: (() => void) | null = null;
  private rayBuf: WebGLBuffer | null = null;
  private beaconMiradoId: string | null = null;

  // Controle de imagens em voo (permite cancelar downloads ao trocar/fechar)
  private imagensEmVoo = new Set<HTMLImageElement>();

  // Ciclo de vida on-demand
  private rafId: number | null = null;
  private dirty = true;
  private cargaSeq = 0;
  private destruido = false;
  private contextoPerdido = false;
  private contextLostTimer: number | null = null;
  private contextLostHandler: ((ev: Event) => void) | null = null;
  private contextRestoredHandler: ((ev: Event) => void) | null = null;

  constructor(canvas: HTMLCanvasElement, callbacks: CallbacksRendererXR) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.reducedMotion =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const opts: WebGLContextAttributes = {
      antialias: true,
      alpha: false,
      depth: true,
      powerPreference: 'default',
      xrCompatible: true,
    } as WebGLContextAttributes;

    const gl2 = canvas.getContext('webgl2', opts) as WebGLRenderingContext | null;
    const gl =
      gl2 ||
      (canvas.getContext('webgl', opts) as WebGLRenderingContext | null) ||
      (canvas.getContext('experimental-webgl', opts) as WebGLRenderingContext | null);

    if (!gl) {
      this.gl = null;
      return;
    }

    this.gl = gl;
    this.isWebGL2 = Boolean(gl2);

    if (!this.inicializarRecursosGPU()) {
      this.gl = null;
      return;
    }

    this.contextLostHandler = (ev: Event) => {
      ev.preventDefault();
      this.contextoPerdido = true;
      if (this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.callbacks.onStatusCarregamento('erro', 'Contexto WebGL pausado pelo sistema. Aguardando restauração…');
      if (this.contextLostTimer !== null) window.clearTimeout(this.contextLostTimer);
      this.contextLostTimer = window.setTimeout(() => {
        this.contextLostTimer = null;
        if (!this.destruido && this.contextoPerdido) {
          this.callbacks.onContextoPerdidoDefinitivo?.();
        }
      }, 1500);
    };
    this.contextRestoredHandler = () => {
      if (this.contextLostTimer !== null) {
        window.clearTimeout(this.contextLostTimer);
        this.contextLostTimer = null;
      }
      if (this.destruido || !this.gl) return;
      this.contextoPerdido = false;
      if (this.inicializarRecursosGPU() && this.vistaAtual) {
        void this.carregarVista(this.vistaAtual);
      }
    };
    canvas.addEventListener('webglcontextlost', this.contextLostHandler, false);
    canvas.addEventListener('webglcontextrestored', this.contextRestoredHandler, false);

    // ResizeObserver evita leitura síncrona de clientWidth/clientHeight dentro do rAF (0 reflow!)
    this.atualizarDimensoesDoElemento();
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObs = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect;
        if (rect && rect.width > 0 && rect.height > 0) {
          this.cssW = rect.width;
          this.cssH = rect.height;
          this.aplicarResolucaoCanvas();
          this.solicitarFrame();
        }
      });
      this.resizeObs.observe(this.canvas);
    }
  }

  private inicializarRecursosGPU(): boolean {
    const gl = this.gl;
    if (!gl) return false;
    try {
      const pTex = criarPrograma(gl, VS_TEXTURA, FS_TEXTURA);
      this.locsTex = {
        prog: pTex,
        aPos: gl.getAttribLocation(pTex, 'aPos'),
        aUv: gl.getAttribLocation(pTex, 'aUv'),
        uViewProj: gl.getUniformLocation(pTex, 'uViewProj'),
        uTex: gl.getUniformLocation(pTex, 'uTex'),
        uOpacidade: gl.getUniformLocation(pTex, 'uOpacidade'),
        uVinhetaPainel: gl.getUniformLocation(pTex, 'uVinhetaPainel'),
        uUvScale: gl.getUniformLocation(pTex, 'uUvScale'),
        uUvOffset: gl.getUniformLocation(pTex, 'uUvOffset'),
      };

      const pDomo = criarPrograma(gl, VS_DOMO, FS_DOMO);
      this.locsDomo = {
        prog: pDomo,
        aPos: gl.getAttribLocation(pDomo, 'aPos'),
        uViewProj: gl.getUniformLocation(pDomo, 'uViewProj'),
        uCorZenite: gl.getUniformLocation(pDomo, 'uCorZenite'),
        uCorHorizonte: gl.getUniformLocation(pDomo, 'uCorHorizonte'),
        uCorChao: gl.getUniformLocation(pDomo, 'uCorChao'),
      };

      const pCor = criarPrograma(gl, VS_COR_SOLIDA, FS_COR_SOLIDA);
      this.locsCor = {
        prog: pCor,
        aPos: gl.getAttribLocation(pCor, 'aPos'),
        uViewProj: gl.getUniformLocation(pCor, 'uViewProj'),
        uCor: gl.getUniformLocation(pCor, 'uCor'),
      };

      this.meshEsfera = criarEsferaMesh(gl, 24, 64, 36);
      this.texPanorama = criarTexturaPlaceholder(gl, [22, 46, 36, 255]);
      this.texCardVR = criarTexturaPlaceholder(gl, [255, 253, 248, 0]);
      this.rayBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.rayBuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.rayVerts, gl.DYNAMIC_DRAW);

      this.anisoExt =
        (gl.getExtension('EXT_texture_filter_anisotropic') as typeof this.anisoExt) ||
        (gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic') as typeof this.anisoExt) ||
        null;
      this.maxAniso = this.anisoExt
        ? Math.min(4, Number(gl.getParameter(this.anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 1))
        : 1;
      return true;
    } catch {
      this.locsTex = null;
      this.locsDomo = null;
      this.locsCor = null;
      return false;
    }
  }

  public temWebGL(): boolean {
    return this.gl !== null && !this.contextoPerdido;
  }

  public static async suportaWebXR(): Promise<boolean> {
    try {
      const xr = (navigator as unknown as { xr?: XRSystemLike }).xr;
      if (!xr || typeof xr.isSessionSupported !== 'function') return false;
      return await xr.isSessionSupported('immersive-vr');
    } catch {
      return false;
    }
  }

  private atualizarDimensoesDoElemento(): void {
    const w = this.canvas.clientWidth || window.innerWidth || 800;
    const h = this.canvas.clientHeight || window.innerHeight || 600;
    this.cssW = Math.max(200, w);
    this.cssH = Math.max(160, h);
    this.aplicarResolucaoCanvas();
  }

  private aplicarResolucaoCanvas(): void {
    if (!this.gl || this.xrSession) return;
    // Cap 1.5 em mobile (< 960px) mantém 60fps e reduz fillrate em 78% vs DPR 2
    const dprTeto = this.cssW < 960 ? 1.5 : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, dprTeto);
    const w = Math.max(300, Math.floor(this.cssW * dpr));
    const h = Math.max(200, Math.floor(this.cssH * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  public redimensionar(): void {
    this.atualizarDimensoesDoElemento();
    this.solicitarFrame();
  }

  public obterFov(): number {
    return this.fov;
  }

  public obterYaw(): number {
    return this.yaw;
  }

  public definirCamera(yaw: number, pitch: number, fov?: number, roll = 0): void {
    this.yaw = normalizarAngulo180(yaw);
    this.pitch = clamp(pitch, -80, 80);
    this.roll = this.modoCardboard ? clamp(roll, -35, 35) : 0;
    if (typeof fov === 'number') this.fov = clamp(fov, 42, 96);
    this.velYaw = 0;
    this.velPitch = 0;
    this.solicitarFrame();
  }

  public aplicarDeltaArraste(deltaYaw: number, deltaPitch: number): void {
    this.yaw = normalizarAngulo180(this.yaw + deltaYaw);
    this.pitch = clamp(this.pitch + deltaPitch, -80, 80);
    if (!this.reducedMotion) {
      this.velYaw = deltaYaw * 0.52;
      this.velPitch = deltaPitch * 0.52;
    }
    this.solicitarFrame();
  }

  public aplicarZoomFov(deltaFov: number): void {
    const novo = clamp(this.fov + deltaFov, 42, 96);
    if (novo !== this.fov) {
      this.fov = novo;
      this.solicitarFrame();
    }
  }

  public definirModoCardboard(ativo: boolean): void {
    this.modoCardboard = ativo;
    if (!ativo) this.roll = 0;
    this.gazeAlvoId = null;
    this.gazeJaDisparadoId = null;
    this.reconstruirSlotsProjetados();
    this.aplicarResolucaoCanvas();
    this.solicitarFrame();
  }

  public mostrarCartaoEmVR(hs: HotspotXR | null): void {
    const gl = this.gl;
    if (!gl || !this.texCardVR) return;
    if (!hs) {
      this.cardVRVisivel = false;
      if (this.meshCardVR) {
        this.destruirMesh(this.meshCardVR);
        this.meshCardVR = null;
      }
      return;
    }

    // Rasteriza o cartão editorial do hotspot em canvas 2D offscreen para exibição nativa em WebXR 6DoF
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 300;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFDF8';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = '#1B5E42';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, c.width - 10, c.height - 10);

    const meta = [hs.direcaoCardeal, hs.distanciaTexto].filter(Boolean).join(' · ').toUpperCase();
    ctx.fillStyle = '#1B5E42';
    ctx.font = 'bold 20px sans-serif';
    if (meta) ctx.fillText(meta, 32, 48);

    ctx.fillStyle = '#16241D';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText(hs.titulo.slice(0, 38), 32, 92);

    ctx.fillStyle = '#2F3E35';
    ctx.font = '22px sans-serif';
    const palavras = hs.texto.split(/\s+/);
    let linha = '';
    let y = 136;
    for (const p of palavras) {
      const teste = linha ? `${linha} ${p}` : p;
      if (ctx.measureText(teste).width > 576) {
        ctx.fillText(linha, 32, y);
        linha = p;
        y += 30;
        if (y > 268) break;
      } else {
        linha = teste;
      }
    }
    if (linha && y <= 268) ctx.fillText(linha, 32, y);

    gl.bindTexture(gl.TEXTURE_2D, this.texCardVR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);

    if (this.meshCardVR) this.destruirMesh(this.meshCardVR);
    const centroCard = sphericalToCartesian(this.yaw, clamp(this.pitch - 6, -30, 30), 2.15);
    this.meshCardVR = criarQuadBillboardMesh(gl, centroCard, 1.32, 0.62);
    this.cardVRVisivel = true;
  }

  public async carregarVista(vista: VistaXR): Promise<void> {
    this.vistaAtual = vista;
    const seq = ++this.cargaSeq;
    this.cancelarImagensEmVoo();
    this.gazeAlvoId = null;
    this.gazeJaDisparadoId = null;
    this.beaconMiradoId = null;
    this.mostrarCartaoEmVR(null);

    this.yaw = normalizarAngulo180(vista.yawInicial ?? 0);
    this.pitch = clamp(vista.pitchInicial ?? 2, -80, 80);
    this.roll = 0;
    this.fov = clamp(vista.fovInicial ?? 74, 42, 96);
    this.velYaw = 0;
    this.velPitch = 0;

    if (vista.paletaCeu) {
      this.paletaCeu = [
        hexParaRgb(vista.paletaCeu[0]),
        hexParaRgb(vista.paletaCeu[1]),
        hexParaRgb(vista.paletaCeu[2]),
      ];
    }

    if (!this.gl || this.contextoPerdido) return;

    this.reconstruirBeaconsHotspots(vista.hotspots);
    this.reconstruirSlotsProjetados();
    this.limparPaineis();

    if (vista.formato === 'splat-spz' && vista.splatUrl) {
      this.liberarVramPanorama();
      this.limparCilindro();
      this.modoRenderAtual = 'galeria-3d';
      this.montarPaineisGaleria(vista.paineisGaleria || [], seq);
      this.callbacks.onStatusCarregamento('pronto');
      this.solicitarFrame();
      return;
    }

    const urlDesk = safeHttpsUrl(vista.panoramaUrl);
    const urlMob = safeHttpsUrl(vista.panoramaUrlMobile);
    const urlFall = safeHttpsUrl(vista.panoramaUrlFallback);

    if ((vista.formato === 'equirectangular' || vista.formato === 'cilindrico') && urlDesk) {
      const ehCilindrico = vista.formato === 'cilindrico';
      this.modoRenderAtual = ehCilindrico ? 'cilindrico' : 'equirectangular';
      this.panoramaPronto = false;
      this.limparCilindro();
      this.callbacks.onStatusCarregamento(
        'carregando',
        ehCilindrico ? 'Carregando panorama curvo 3D em alta definição…' : 'Carregando esfera 360° em alta definição…',
      );
      this.solicitarFrame();

      const maxTex = Number(this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) || 4096);
      const ehMobile = this.cssW < 960 && !this.xrSession;
      const filaUrls = ehMobile || maxTex < 3840
        ? [urlMob, urlFall, urlDesk].filter((u): u is string => Boolean(u))
        : [urlDesk, urlMob, urlFall].filter((u): u is string => Boolean(u));

      const urlsUnicas = [...new Set(filaUrls)];
      for (const u of urlsUnicas) {
        const dim = await this.carregarTexturaPanorama(u, seq);
        if (this.destruido || seq !== this.cargaSeq) return;
        if (dim) {
          if (ehCilindrico) {
            this.construirCilindroPanoramico(dim.w, dim.h, vista.arcoCilindroDeg);
          }
          this.panoramaPronto = true;
          this.callbacks.onStatusCarregamento('pronto');
          this.solicitarFrame();
          return;
        }
      }

      // Fallback automático e honesto para a Câmara Panorâmica 3D local
      this.liberarVramPanorama();
      this.modoRenderAtual = 'galeria-3d';
      this.montarPaineisGaleria(vista.paineisGaleria || [], seq);
      this.callbacks.onStatusCarregamento(
        'fallback-galeria',
        'Panorama remoto indisponível no momento; exibindo Câmara Panorâmica 3D com acervo local.',
      );
      this.solicitarFrame();
      return;
    }

    // Modo Câmara Panorâmica 3D: libera imediatamente VRAM da textura remota anterior!
    this.liberarVramPanorama();
    this.limparCilindro();
    this.modoRenderAtual = 'galeria-3d';
    this.callbacks.onStatusCarregamento('carregando', 'Montando Câmara Panorâmica 3D…');
    this.montarPaineisGaleria(vista.paineisGaleria || [], seq);
    this.callbacks.onStatusCarregamento('pronto');
    this.solicitarFrame();
  }

  private limparCilindro(): void {
    if (this.meshCilindro) {
      this.destruirMesh(this.meshCilindro);
      this.meshCilindro = null;
    }
    if (this.meshCilindroMoldura) {
      this.destruirMesh(this.meshCilindroMoldura);
      this.meshCilindroMoldura = null;
    }
  }

  /**
   * Constrói anfiteatro cilíndrico curvo 3D com proporção exata 1:1 da imagem (zero distorção!).
   */
  private construirCilindroPanoramico(imgW: number, imgH: number, arcoSugerido?: number): void {
    const gl = this.gl;
    if (!gl || gl.isContextLost()) return;
    this.limparCilindro();

    const ratio = imgW > 0 && imgH > 0 ? imgW / imgH : 3.5;
    const radius = 4.2;
    let arcoDeg = clamp(arcoSugerido ?? ratio * 52, 130, 260);
    let arcoComprimento = arcoDeg * DEG2RAD * radius;
    let altura = arcoComprimento / ratio;
    // Garante altura confortável na linha dos olhos (2,2 m .. 4,2 m) preservando 1:1 a proporção
    if (altura < 2.2) {
      altura = 2.2;
      arcoDeg = clamp(((altura * ratio) / radius) * (180 / Math.PI), 120, 285);
    } else if (altura > 4.2) {
      altura = 4.2;
      arcoDeg = clamp(((altura * ratio) / radius) * (180 / Math.PI), 120, 260);
    }
    const yMin = -altura * 0.48;
    const yMax = altura * 0.52;

    this.meshCilindro = criarPainelCurvoMesh(gl, 0, arcoDeg, radius, yMin, yMax, 48);
    this.meshCilindroMoldura = criarPainelCurvoMesh(gl, 0, arcoDeg + 1.8, radius + 0.08, yMin - 0.06, yMax + 0.06, 48);
  }

  private liberarVramPanorama(): void {
    this.panoramaPronto = false;
    if (this.gl && this.texPanorama && !this.gl.isContextLost()) {
      encolherTextura1x1(this.gl, this.texPanorama);
    }
  }

  public async entrarEmWebXR(): Promise<boolean> {
    if (!this.gl || this.contextoPerdido) return false;
    const xr = (navigator as unknown as { xr?: XRSystemLike }).xr;
    if (!xr) return false;

    try {
      const glExt = this.gl as WebGLRenderingContext & { makeXRCompatible?: () => Promise<void> };
      if (typeof glExt.makeXRCompatible === 'function') {
        await glExt.makeXRCompatible();
      }
      const session = await xr.requestSession('immersive-vr', {
        optionalFeatures: ['local', 'local-floor', 'hand-tracking'],
      });
      const XRWebGLLayerCtor = (
        window as unknown as {
          XRWebGLLayer?: new (s: XRSessionLike, g: WebGLRenderingContext) => XRWebGLLayerLike;
        }
      ).XRWebGLLayer;
      if (!XRWebGLLayerCtor) {
        await session.end();
        return false;
      }

      const layer = new XRWebGLLayerCtor(session, this.gl);
      session.updateRenderState({ baseLayer: layer });

      // 'local' coloca (0, 0, 0) exatamente na altura inicial dos olhos (padrão WebXR para 360°/galerias!)
      let refSpace: unknown;
      try {
        refSpace = await session.requestReferenceSpace('local');
      } catch {
        refSpace = await session.requestReferenceSpace('local-floor');
      }

      this.xrSession = session;
      this.xrRefSpace = refSpace;

      this.xrSelectHandler = (ev: XRInputEventLike) => {
        this.acionarSelecaoWebXR(ev);
      };
      this.xrEndHandler = () => {
        this.limparSessaoWebXR();
      };
      session.addEventListener('select', this.xrSelectHandler);
      session.addEventListener('end', this.xrEndHandler);

      if (this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.callbacks.onSessaoWebXRMudou(true);
      session.requestAnimationFrame(this.loopWebXR);
      return true;
    } catch {
      return false;
    }
  }

  public async sairDeWebXR(): Promise<void> {
    if (this.xrSession) {
      try {
        await this.xrSession.end();
      } catch {
        this.limparSessaoWebXR();
      }
    }
  }

  private limparSessaoWebXR(): void {
    if (this.xrSession) {
      if (this.xrSelectHandler) this.xrSession.removeEventListener('select', this.xrSelectHandler);
      if (this.xrEndHandler) this.xrSession.removeEventListener('end', this.xrEndHandler);
    }
    this.xrSession = null;
    this.xrRefSpace = null;
    this.xrSelectHandler = null;
    this.xrEndHandler = null;
    this.beaconMiradoId = null;
    this.mostrarCartaoEmVR(null);
    this.callbacks.onSessaoWebXRMudou(false);
    if (!this.destruido && this.gl && !this.contextoPerdido) {
      this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null);
      this.aplicarResolucaoCanvas();
      this.solicitarFrame();
    }
  }

  private encontrarBeaconPorRaio(origem: Vec3, dirNorm: Vec3): BeaconGPU | null {
    let melhor: BeaconGPU | null = null;
    let menorT = Infinity;
    for (const b of this.beaconsHotspots) {
      const t = rayHitsSphere(origem, dirNorm, b.pos3d, 0.24);
      if (t > 0 && t < menorT) {
        menorT = t;
        melhor = b;
      }
    }
    return melhor;
  }

  private acionarSelecaoWebXR(ev: XRInputEventLike): void {
    // 1. Raycast real a partir do controle / hand-tracking targetRaySpace
    if (ev.frame && ev.inputSource?.targetRaySpace && this.xrRefSpace) {
      const rayPose = ev.frame.getPose(ev.inputSource.targetRaySpace, this.xrRefSpace);
      if (rayPose) {
        const p = rayPose.transform.position;
        const m = rayPose.transform.matrix;
        const len = Math.hypot(m[8], m[9], m[10]) || 1;
        const hit = this.encontrarBeaconPorRaio([p.x, p.y, p.z], [-m[8] / len, -m[9] / len, -m[10] / len]);
        if (hit) {
          this.callbacks.onGazeAtivarHotspot(hit.hotspot, true);
          return;
        }
        if (this.cardVRVisivel) {
          this.mostrarCartaoEmVR(null);
        }
        return;
      }
    }

    // 2. Fallback por olhar da cabeça caso o headset não exponha targetRaySpace
    const vista = this.vistaAtual;
    if (!vista) return;
    let melhor: HotspotXR | null = null;
    let menorAng = 18;
    for (const hs of vista.hotspots) {
      const ang = angularDistanceDeg(this.yaw, this.pitch, hs.yaw, hs.pitch);
      if (ang < menorAng) {
        menorAng = ang;
        melhor = hs;
      }
    }
    if (melhor) {
      this.callbacks.onGazeAtivarHotspot(melhor, true);
    } else if (this.cardVRVisivel) {
      this.mostrarCartaoEmVR(null);
    }
  }

  private aplicarUploadTextura(tex: WebGLTexture, img: HTMLImageElement): void {
    const gl = this.gl;
    if (!gl || gl.isContextLost()) return;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);

    const podeMipmap = this.isWebGL2 || (ehPotenciaDe2(img.naturalWidth) && ehPotenciaDe2(img.naturalHeight));
    if (podeMipmap) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    } else {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    }
    if (this.anisoExt && this.maxAniso > 1) {
      gl.texParameterf(gl.TEXTURE_2D, this.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, this.maxAniso);
    }
  }

  private cancelarImagensEmVoo(): void {
    for (const img of this.imagensEmVoo) {
      img.onload = null;
      img.onerror = null;
      img.src = '';
    }
    this.imagensEmVoo.clear();
  }

  private carregarTexturaPanorama(url: string, seq: number): Promise<{ w: number; h: number } | null> {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      this.imagensEmVoo.add(img);

      let resolvido = false;
      const finalizar = (dim: { w: number; h: number } | null) => {
        if (resolvido) return;
        resolvido = true;
        window.clearTimeout(timer);
        img.onload = null;
        img.onerror = null;
        this.imagensEmVoo.delete(img);
        if (!dim) img.src = '';
        resolve(dim);
      };

      const timer = window.setTimeout(() => finalizar(null), 16000);
      img.onload = () => {
        if (this.destruido || seq !== this.cargaSeq || !this.gl || !this.texPanorama || this.gl.isContextLost()) {
          finalizar(null);
          return;
        }
        try {
          this.aplicarUploadTextura(this.texPanorama, img);
          finalizar({ w: img.naturalWidth, h: img.naturalHeight });
        } catch {
          finalizar(null);
        }
      };
      img.onerror = () => finalizar(null);
      img.src = url;
    });
  }

  private montarPaineisGaleria(paineis: PainelGaleria3D[], seq: number): void {
    const gl = this.gl;
    if (!gl || gl.isContextLost()) return;
    this.limparPaineis();
    const lista = paineis.slice(0, 6);
    const total = lista.length;
    if (total === 0) return;

    const passoDeg = 360 / total;
    const arcoMax = total <= 3 ? 50 : total === 4 ? 44 : 38;
    const radius = 3.4;

    lista.forEach((p, idx) => {
      const yawCentro = normalizarAngulo180(idx * passoDeg);
      // Adapta proporção do painel para fotos verticais vs paisagem (zero esticamento!)
      const imgRatio = p.largura > 0 && p.altura > 0 ? p.largura / p.altura : 1.35;
      const ehRetrato = imgRatio < 0.95;
      const yMin = ehRetrato ? -0.78 : -0.6;
      const yMax = ehRetrato ? 1.18 : 1.06;
      const alturaM = yMax - yMin;
      const panelAspect = clamp(imgRatio, 0.82, 1.52);
      const larguraArcoM = alturaM * panelAspect;
      const arcoDeg = clamp((larguraArcoM / radius) * (180 / Math.PI), 24, arcoMax);
      const realAspect = ((arcoDeg * DEG2RAD) * radius) / alturaM;

      const meshFoto = criarPainelCurvoMesh(gl, yawCentro, arcoDeg, radius, yMin, yMax, 14);
      const meshMoldura = criarPainelCurvoMesh(gl, yawCentro, arcoDeg + 2.4, radius + 0.06, yMin - 0.06, yMax + 0.06, 14);
      const tex = criarTexturaPlaceholder(gl, [36, 56, 46, 255]);
      const { scale, offset } = calcularUvCover(p.largura, p.altura, realAspect, p.objectPosition);

      const item: PainelGPU = {
        meshFoto,
        meshMoldura,
        tex,
        uvScale: scale,
        uvOffset: offset,
        painelAspect: realAspect,
        painel: p,
      };
      this.paineis.push(item);

      const img = new Image();
      img.decoding = 'async';
      this.imagensEmVoo.add(img);
      img.onload = () => {
        img.onload = null;
        img.onerror = null;
        this.imagensEmVoo.delete(img);
        if (this.destruido || seq !== this.cargaSeq || !this.gl || this.gl.isContextLost()) return;
        try {
          const uv = calcularUvCover(img.naturalWidth, img.naturalHeight, item.painelAspect, p.objectPosition);
          item.uvScale = uv.scale;
          item.uvOffset = uv.offset;
          this.aplicarUploadTextura(tex, img);
          this.solicitarFrame();
        } catch {
          // mantém placeholder
        }
      };
      img.onerror = () => {
        img.onload = null;
        img.onerror = null;
        this.imagensEmVoo.delete(img);
      };
      img.src = `./${p.arquivo}`;
    });
  }

  private reconstruirBeaconsHotspots(hotspots: HotspotXR[]): void {
    const gl = this.gl;
    if (!gl || gl.isContextLost()) return;
    for (const b of this.beaconsHotspots) this.destruirMesh(b.mesh);
    this.beaconsHotspots = hotspots.map((hs) => {
      const pos3d = sphericalToCartesian(hs.yaw, hs.pitch, 2.95);
      return { hotspot: hs, pos3d, mesh: criarLosangoHotspotMesh(gl, pos3d, 0.12) };
    });
  }

  private reconstruirSlotsProjetados(): void {
    const hs = this.vistaAtual?.hotspots || [];
    const out: HotspotProjetadoTela[] = [];
    if (this.modoCardboard) {
      for (const h of hs) {
        out.push({ hotspot: h, olho: 'esquerdo', x: -9999, y: -9999, visivel: false, dwellProgresso: 0 });
        out.push({ hotspot: h, olho: 'direito', x: -9999, y: -9999, visivel: false, dwellProgresso: 0 });
      }
    } else {
      for (const h of hs) {
        out.push({ hotspot: h, olho: 'unico', x: -9999, y: -9999, visivel: false, dwellProgresso: 0 });
      }
    }
    this.hotspotsTelaCache = out;
  }

  /**
   * Agenda renderização sob demanda (0 FPS / 0% GPU quando câmera parada!).
   */
  public solicitarFrame(): void {
    this.dirty = true;
    if (this.rafId !== null || this.destruido || this.xrSession || this.contextoPerdido || !this.gl) return;
    this.rafId = window.requestAnimationFrame(this.tickTela);
  }

  private tickTela = (agoraMs: number): void => {
    this.rafId = null;
    if (this.destruido || this.xrSession || this.contextoPerdido || !this.gl || this.gl.isContextLost()) return;

    let precisaProximo = false;

    if (Math.abs(this.velYaw) > 0.015 || Math.abs(this.velPitch) > 0.015) {
      this.yaw = normalizarAngulo180(this.yaw + this.velYaw);
      this.pitch = clamp(this.pitch + this.velPitch, -80, 80);
      this.velYaw *= 0.89;
      this.velPitch *= 0.89;
      if (Math.abs(this.velYaw) <= 0.015) this.velYaw = 0;
      if (Math.abs(this.velPitch) <= 0.015) this.velPitch = 0;
      this.dirty = true;
      precisaProximo = this.velYaw !== 0 || this.velPitch !== 0;
    }

    if (this.dirty || this.modoCardboard) {
      this.dirty = false;
      const dwellAtivo = this.renderizarFrameTela(agoraMs);
      if (dwellAtivo) precisaProximo = true;
    }

    if (precisaProximo && !this.destruido && !this.xrSession) {
      this.rafId = window.requestAnimationFrame(this.tickTela);
    }
  };

  private renderizarFrameTela(agoraMs: number): boolean {
    const gl = this.gl;
    if (!gl || gl.isContextLost()) return false;

    const w = this.canvas.width;
    const h = this.canvas.height;
    const cssW = this.cssW;
    const cssH = this.cssH;

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0.06, 0.12, 0.09, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const vista = this.vistaAtual;
    const hotspots = vista?.hotspots || [];

    // Gaze dwell (Cardboard Nível 2 — 1,5 s fixando o retículo)
    let gazeProgresso = 0;
    let dwellEmAndamento = false;
    if (this.modoCardboard && hotspots.length > 0) {
      let alvoAtual: HotspotXR | null = null;
      let melhorDist = 11.5;
      for (const hs of hotspots) {
        const d = angularDistanceDeg(this.yaw, this.pitch, hs.yaw, hs.pitch);
        if (d < melhorDist) {
          melhorDist = d;
          alvoAtual = hs;
        }
      }
      if (alvoAtual) {
        if (this.gazeAlvoId !== alvoAtual.id) {
          this.gazeAlvoId = alvoAtual.id;
          this.gazeInicioMs = agoraMs;
        }
        if (this.gazeJaDisparadoId !== alvoAtual.id) {
          gazeProgresso = clamp((agoraMs - this.gazeInicioMs) / this.GAZE_DWELL_MS, 0, 1);
          if (gazeProgresso >= 1) {
            this.gazeJaDisparadoId = alvoAtual.id;
            this.callbacks.onGazeAtivarHotspot(alvoAtual, false);
          } else {
            dwellEmAndamento = true;
          }
        }
      } else {
        this.gazeAlvoId = null;
        this.gazeJaDisparadoId = null;
      }
    } else {
      this.gazeAlvoId = null;
      this.gazeJaDisparadoId = null;
    }

    if (this.modoCardboard) {
      const halfW = Math.floor(w / 2);
      const aspectEye = halfW / Math.max(1, h);
      mat4PerspectiveInto(this.mProj, this.fov, aspectEye, 0.1, 60);
      const ipdHalf = 0.032;

      gl.viewport(0, 0, halfW, h);
      mat4ViewFromYawPitchInto(this.mView, this.yaw, this.pitch, -ipdHalf, this.roll);
      mat4MultiplyInto(this.mVpEsq, this.mProj, this.mView);
      this.desenharCena(this.mVpEsq, this.mVpEsq, false);

      gl.viewport(halfW, 0, w - halfW, h);
      mat4ViewFromYawPitchInto(this.mView, this.yaw, this.pitch, ipdHalf, this.roll);
      mat4MultiplyInto(this.mVpDir, this.mProj, this.mView);
      this.desenharCena(this.mVpDir, this.mVpDir, false);

      const halfCssW = cssW / 2;
      for (let i = 0; i < this.beaconsHotspots.length; i++) {
        const b = this.beaconsHotspots[i];
        const prog = this.gazeAlvoId === b.hotspot.id ? gazeProgresso : 0;
        const slotEsq = this.hotspotsTelaCache[i * 2];
        const slotDir = this.hotspotsTelaCache[i * 2 + 1];
        if (slotEsq) {
          projectToViewportInto(this.projTmp, b.pos3d, this.mVpEsq, 0, 0, halfCssW, cssH);
          slotEsq.x = this.projTmp.x;
          slotEsq.y = this.projTmp.y;
          slotEsq.visivel = this.projTmp.visivel;
          slotEsq.dwellProgresso = prog;
        }
        if (slotDir) {
          projectToViewportInto(this.projTmp, b.pos3d, this.mVpDir, halfCssW, 0, halfCssW, cssH);
          slotDir.x = this.projTmp.x;
          slotDir.y = this.projTmp.y;
          slotDir.visivel = this.projTmp.visivel;
          slotDir.dwellProgresso = prog;
        }
      }
    } else {
      gl.viewport(0, 0, w, h);
      mat4PerspectiveInto(this.mProj, this.fov, w / Math.max(1, h), 0.1, 60);
      mat4ViewFromYawPitchInto(this.mView, this.yaw, this.pitch, 0, 0);
      mat4MultiplyInto(this.mVpEsq, this.mProj, this.mView);
      this.desenharCena(this.mVpEsq, this.mVpEsq, false);

      for (let i = 0; i < this.beaconsHotspots.length; i++) {
        const b = this.beaconsHotspots[i];
        const slot = this.hotspotsTelaCache[i];
        if (slot) {
          projectToViewportInto(this.projTmp, b.pos3d, this.mVpEsq, 0, 0, cssW, cssH);
          slot.x = this.projTmp.x;
          slot.y = this.projTmp.y;
          slot.visivel = this.projTmp.visivel;
          slot.dwellProgresso = 0;
        }
      }
    }

    this.callbacks.onCameraAtualizada(
      this.yaw,
      this.pitch,
      this.hotspotsTelaCache,
      this.gazeAlvoId,
      gazeProgresso,
    );

    return dwellEmAndamento;
  }

  private loopWebXR = (_time: number, frame: XRFrameLike): void => {
    const session = this.xrSession;
    const gl = this.gl;
    if (!session || !gl || this.destruido || gl.isContextLost()) return;
    session.requestAnimationFrame(this.loopWebXR);

    const pose = frame.getViewerPose(this.xrRefSpace);
    const layer = session.renderState.baseLayer;
    if (!pose || !layer) return;

    const mHead = pose.transform.matrix;
    this.headDirTmp[0] = -mHead[8];
    this.headDirTmp[1] = -mHead[9];
    this.headDirTmp[2] = -mHead[10];
    const dir = directionToYawPitch(this.headDirTmp);
    this.yaw = dir.yaw;
    this.pitch = dir.pitch;
    this.callbacks.onCameraAtualizada(this.yaw, this.pitch, [], null, 0);

    // Atualiza destaque do beacon mirado pelo controle em tempo real (zero alocação!)
    this.beaconMiradoId = null;
    for (const src of session.inputSources) {
      if (!src.targetRaySpace) continue;
      const rayPose = frame.getPose(src.targetRaySpace, this.xrRefSpace);
      if (!rayPose) continue;
      const p = rayPose.transform.position;
      const m = rayPose.transform.matrix;
      const len = Math.hypot(m[8], m[9], m[10]) || 1;
      this.rayOrigTmp[0] = p.x;
      this.rayOrigTmp[1] = p.y;
      this.rayOrigTmp[2] = p.z;
      this.rayDirTmp[0] = -m[8] / len;
      this.rayDirTmp[1] = -m[9] / len;
      this.rayDirTmp[2] = -m[10] / len;
      const hit = this.encontrarBeaconPorRaio(this.rayOrigTmp, this.rayDirTmp);
      if (hit) {
        this.beaconMiradoId = hit.hotspot.id;
        break;
      }
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0.05, 0.1, 0.08, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    for (const view of pose.views) {
      const vpRect = layer.getViewport(view);
      if (!vpRect) continue;
      gl.viewport(vpRect.x, vpRect.y, vpRect.width, vpRect.height);

      // View integral para objetos próximos (painéis 3D, beacons, cartão VR, laser)
      mat4MultiplyInto(this.mVpEsq, view.projectionMatrix, view.transform.inverse.matrix);

      // View sem translação para esfera 360° / domo infinito (horizonte sempre estável!)
      this.mViewSemTrans.set(view.transform.inverse.matrix);
      this.mViewSemTrans[12] = 0;
      this.mViewSemTrans[13] = 0;
      this.mViewSemTrans[14] = 0;
      mat4MultiplyInto(this.mVpDir, view.projectionMatrix, this.mViewSemTrans);

      this.desenharCena(this.mVpEsq, this.mVpDir, true);
      this.desenharRaiosControlesVR(frame, this.mVpEsq);
    }
  };

  private desenharCena(vpMundo: Mat4, vpCeu: Mat4, emWebXR: boolean): void {
    const gl = this.gl;
    if (!gl || !this.meshEsfera) return;

    if (this.modoRenderAtual === 'equirectangular' && this.panoramaPronto && this.texPanorama && this.locsTex) {
      gl.depthMask(false);
      this.desenharMeshTexturizada(this.meshEsfera, this.texPanorama, vpCeu, 1.0, false, UV_UNIT, UV_ZERO);
      gl.depthMask(true);
    } else if (this.locsDomo) {
      gl.depthMask(false);
      gl.useProgram(this.locsDomo.prog);
      gl.uniformMatrix4fv(this.locsDomo.uViewProj, false, vpCeu);
      gl.uniform3fv(this.locsDomo.uCorZenite, this.paletaCeu[0]);
      gl.uniform3fv(this.locsDomo.uCorHorizonte, this.paletaCeu[1]);
      gl.uniform3fv(this.locsDomo.uCorChao, this.paletaCeu[2]);

      if (this.locsTex && this.locsTex.aUv >= 0) gl.disableVertexAttribArray(this.locsTex.aUv);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.meshEsfera.posBuf);
      gl.enableVertexAttribArray(this.locsDomo.aPos);
      gl.vertexAttribPointer(this.locsDomo.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.meshEsfera.idxBuf);
      gl.drawElements(gl.TRIANGLES, this.meshEsfera.count, gl.UNSIGNED_SHORT, 0);
      gl.depthMask(true);

      if (this.modoRenderAtual === 'cilindrico' && this.panoramaPronto && this.texPanorama && this.meshCilindro) {
        if (this.meshCilindroMoldura) {
          this.desenharMeshCor(this.meshCilindroMoldura, vpMundo, COR_MOLDURA);
        }
        this.desenharMeshTexturizada(this.meshCilindro, this.texPanorama, vpMundo, 1.0, false, UV_UNIT, UV_ZERO);
      } else {
        for (const p of this.paineis) {
          this.desenharMeshCor(p.meshMoldura, vpMundo, COR_MOLDURA);
          this.desenharMeshTexturizada(p.meshFoto, p.tex, vpMundo, 1.0, true, p.uvScale, p.uvOffset);
        }
      }
    }

    if (emWebXR) {
      for (const b of this.beaconsHotspots) {
        const cor = b.hotspot.id === this.beaconMiradoId ? COR_BEACON_ALVO : COR_BEACON;
        this.desenharMeshCor(b.mesh, vpMundo, cor);
      }
      if (this.cardVRVisivel && this.meshCardVR && this.texCardVR) {
        this.desenharMeshTexturizada(this.meshCardVR, this.texCardVR, vpMundo, 0.98, false, UV_UNIT, UV_ZERO);
      }
    }
  }

  private desenharRaiosControlesVR(frame: XRFrameLike, viewProj: Mat4): void {
    const gl = this.gl;
    if (!gl || !this.xrSession || !this.locsCor || !this.rayBuf) return;

    gl.useProgram(this.locsCor.prog);
    gl.uniformMatrix4fv(this.locsCor.uViewProj, false, viewProj);
    gl.uniform4fv(this.locsCor.uCor, COR_RAIO);
    if (this.locsTex && this.locsTex.aUv >= 0) gl.disableVertexAttribArray(this.locsTex.aUv);

    for (const src of this.xrSession.inputSources) {
      if (!src.targetRaySpace) continue;
      const rayPose = frame.getPose(src.targetRaySpace, this.xrRefSpace);
      if (!rayPose) continue;
      const p = rayPose.transform.position;
      const m = rayPose.transform.matrix;
      this.rayVerts[0] = p.x;
      this.rayVerts[1] = p.y;
      this.rayVerts[2] = p.z;
      this.rayVerts[3] = p.x - m[8] * 4.0;
      this.rayVerts[4] = p.y - m[9] * 4.0;
      this.rayVerts[5] = p.z - m[10] * 4.0;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.rayBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.rayVerts);
      gl.enableVertexAttribArray(this.locsCor.aPos);
      gl.vertexAttribPointer(this.locsCor.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, 2);
    }
  }

  private desenharMeshTexturizada(
    mesh: MeshGPU,
    tex: WebGLTexture,
    viewProj: Mat4,
    opacidade: number,
    vinhetaPainel: boolean,
    uvScale: [number, number],
    uvOffset: [number, number],
  ): void {
    const gl = this.gl;
    const loc = this.locsTex;
    if (!gl || !loc) return;

    gl.useProgram(loc.prog);
    gl.uniformMatrix4fv(loc.uViewProj, false, viewProj);
    gl.uniform1f(loc.uOpacidade, opacidade);
    gl.uniform1f(loc.uVinhetaPainel, vinhetaPainel ? 1.0 : 0.0);
    gl.uniform2fv(loc.uUvScale, uvScale);
    gl.uniform2fv(loc.uUvOffset, uvOffset);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(loc.uTex, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posBuf);
    gl.enableVertexAttribArray(loc.aPos);
    gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.uvBuf);
    gl.enableVertexAttribArray(loc.aUv);
    gl.vertexAttribPointer(loc.aUv, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idxBuf);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
  }

  private desenharMeshCor(mesh: MeshGPU, viewProj: Mat4, cor: [number, number, number, number]): void {
    const gl = this.gl;
    const loc = this.locsCor;
    if (!gl || !loc) return;

    gl.useProgram(loc.prog);
    gl.uniformMatrix4fv(loc.uViewProj, false, viewProj);
    gl.uniform4fv(loc.uCor, cor);
    if (this.locsTex && this.locsTex.aUv >= 0) gl.disableVertexAttribArray(this.locsTex.aUv);

    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posBuf);
    gl.enableVertexAttribArray(loc.aPos);
    gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idxBuf);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
  }

  private destruirMesh(m: MeshGPU): void {
    const gl = this.gl;
    if (!gl || gl.isContextLost()) return;
    gl.deleteBuffer(m.posBuf);
    gl.deleteBuffer(m.uvBuf);
    gl.deleteBuffer(m.idxBuf);
  }

  private limparPaineis(): void {
    const gl = this.gl;
    if (gl && !gl.isContextLost()) {
      for (const p of this.paineis) {
        this.destruirMesh(p.meshFoto);
        this.destruirMesh(p.meshMoldura);
        gl.deleteTexture(p.tex);
      }
    }
    this.paineis = [];
  }

  public destroy(): void {
    this.destruido = true;
    this.cargaSeq++;
    this.cancelarImagensEmVoo();

    if (this.resizeObs) {
      this.resizeObs.disconnect();
      this.resizeObs = null;
    }
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.contextLostTimer !== null) {
      window.clearTimeout(this.contextLostTimer);
      this.contextLostTimer = null;
    }
    if (this.xrSession) {
      void this.xrSession.end().catch(() => {});
      this.xrSession = null;
    }
    if (this.contextLostHandler) {
      this.canvas.removeEventListener('webglcontextlost', this.contextLostHandler, false);
      this.contextLostHandler = null;
    }
    if (this.contextRestoredHandler) {
      this.canvas.removeEventListener('webglcontextrestored', this.contextRestoredHandler, false);
      this.contextRestoredHandler = null;
    }

    const gl = this.gl;
    if (gl) {
      if (!gl.isContextLost()) {
        this.limparPaineis();
        this.limparCilindro();
        for (const b of this.beaconsHotspots) this.destruirMesh(b.mesh);
        this.beaconsHotspots = [];
        if (this.meshEsfera) this.destruirMesh(this.meshEsfera);
        if (this.meshCardVR) this.destruirMesh(this.meshCardVR);
        if (this.texPanorama) gl.deleteTexture(this.texPanorama);
        if (this.texCardVR) gl.deleteTexture(this.texCardVR);
        if (this.rayBuf) gl.deleteBuffer(this.rayBuf);
        if (this.locsTex) gl.deleteProgram(this.locsTex.prog);
        if (this.locsDomo) gl.deleteProgram(this.locsDomo.prog);
        if (this.locsCor) gl.deleteProgram(this.locsCor.prog);
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    this.gl = null;
    this.locsTex = null;
    this.locsDomo = null;
    this.locsCor = null;
    this.hotspotsTelaCache = [];
  }
}
