import {
  DEG2RAD,
  type Mat4,
  type Vec3,
  angularDistanceDeg,
  clamp,
  directionToYawPitch,
  mat4Multiply,
  mat4Perspective,
  mat4ViewFromYawPitch,
  normalizarAngulo180,
  projectToViewport,
  sphericalToCartesian,
} from './math3d';
import type { HotspotXR, PainelGaleria3D, VistaXR } from './types';

// Tipos estruturais mínimos da WebXR Device API (evita dependência externa @types/webxr)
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
interface XRSessionLike {
  readonly renderState: { readonly baseLayer?: XRWebGLLayerLike };
  readonly inputSources: Iterable<XRInputSourceLike>;
  updateRenderState(state: { baseLayer: XRWebGLLayerLike }): void;
  requestReferenceSpace(type: string): Promise<unknown>;
  requestAnimationFrame(cb: (time: number, frame: XRFrameLike) => void): number;
  addEventListener(type: string, listener: (ev: { inputSource?: XRInputSourceLike }) => void): void;
  removeEventListener(type: string, listener: (ev: { inputSource?: XRInputSourceLike }) => void): void;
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
  /** Progresso 0..1 do gaze dwell no modo Cardboard */
  dwellProgresso: number;
}

export interface CallbacksRendererXR {
  onStatusCarregamento: (estado: 'carregando' | 'pronto' | 'fallback-galeria' | 'erro', detalhe?: string) => void;
  onCameraAtualizada: (
    yaw: number,
    pitch: number,
    fov: number,
    hotspotsTela: HotspotProjetadoTela[],
    gazeAlvoId: string | null,
    gazeProgresso: number,
  ) => void;
  onGazeAtivarHotspot: (hotspot: HotspotXR) => void;
  onSessaoWebXRMudou: (ativa: boolean) => void;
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
  carregado: boolean;
  painel: PainelGaleria3D;
}

function hexParaRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return [0.1, 0.25, 0.2];
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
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

// ============================================================================
// SHADERS (GLSL ES 1.00 — 100% compatível com WebGL1, WebGL2 e WebXR!)
// ============================================================================

const VS_TEXTURA = `
  attribute vec3 aPos;
  attribute vec2 aUv;
  uniform mat4 uViewProj;
  varying vec2 vUv;
  void main() {
    vUv = aUv;
    gl_Position = uViewProj * vec4(aPos, 1.0);
  }
`;

const FS_TEXTURA = `
  precision mediump float;
  uniform sampler2D uTex;
  uniform float uOpacidade;
  uniform float uVinhetaPainel;
  varying vec2 vUv;
  void main() {
    vec4 cor = texture2D(uTex, vUv);
    if (uVinhetaPainel > 0.5) {
      vec2 d = abs(vUv - vec2(0.5)) * 2.0;
      float borda = smoothstep(0.92, 1.0, max(d.x, d.y));
      cor.rgb = mix(cor.rgb, vec3(0.96, 0.94, 0.89), borda * 0.22);
    }
    gl_FragColor = vec4(cor.rgb, cor.a * uOpacidade);
  }
`;

const VS_DOMO = `
  attribute vec3 aPos;
  uniform mat4 uViewProj;
  varying vec3 vDir;
  void main() {
    vDir = normalize(aPos);
    gl_Position = uViewProj * vec4(aPos, 1.0);
  }
`;

const FS_DOMO = `
  precision mediump float;
  uniform vec3 uCorZenite;
  uniform vec3 uCorHorizonte;
  uniform vec3 uCorChao;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    float y = d.y;
    float az = atan(d.x, -d.z);
    // Silhueta suave da Serra do Mar e dos Planaltos Paranaenses no horizonte
    float serra = 0.032 + 0.018 * sin(az * 3.0 + 0.7) + 0.011 * cos(az * 7.0 - 0.4) + 0.006 * sin(az * 13.0);
    // Brilho dourado suave ao oeste/poente
    float sol = pow(max(0.0, dot(d, normalize(vec3(-0.62, 0.16, -0.76)))), 14.0);

    vec3 cor;
    if (y >= serra) {
      float t = pow(clamp((y - serra) / (1.0 - serra), 0.0, 1.0), 0.58);
      cor = mix(uCorHorizonte, uCorZenite, t);
      cor += vec3(0.94, 0.78, 0.48) * sol * 0.34;
    } else if (y >= -0.015) {
      // Faixa de montanha/mata em contraluz suave
      float m = smoothstep(-0.015, serra, y);
      cor = mix(uCorChao * 0.82, uCorZenite * 0.52 + uCorHorizonte * 0.22, m);
    } else {
      // Piso radial sutil de mirante com anéis cartográficos de bússola
      float distPlano = clamp(-1.65 / min(-0.02, y), 0.0, 26.0);
      float anel = smoothstep(0.07, 0.0, abs(fract(distPlano * 0.42) - 0.5));
      float cardeal = smoothstep(0.035, 0.0, abs(sin(az * 2.0)));
      float fade = exp(-distPlano * 0.13);
      vec3 base = mix(uCorChao * 0.75, uCorChao * 1.15, fade);
      cor = base + vec3(0.89, 0.73, 0.38) * (anel * 0.09 + cardeal * 0.05) * fade;
    }
    gl_FragColor = vec4(cor, 1.0);
  }
`;

const VS_COR_SOLIDA = `
  attribute vec3 aPos;
  uniform mat4 uViewProj;
  void main() {
    gl_Position = uViewProj * vec4(aPos, 1.0);
  }
`;

const FS_COR_SOLIDA = `
  precision mediump float;
  uniform vec4 uCor;
  void main() {
    gl_FragColor = uCor;
  }
`;

// ============================================================================
// GERADORES DE GEOMETRIA 3D
// ============================================================================

function criarEsferaMesh(gl: WebGLRenderingContext, radius: number, segsW = 64, segsH = 36): MeshGPU {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];

  for (let iy = 0; iy <= segsH; iy++) {
    const v = iy / segsH; // 0 = topo (+Y), 1 = base (-Y)
    const pitch = (0.5 - v) * Math.PI; // +pi/2 .. -pi/2
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    for (let ix = 0; ix <= segsW; ix++) {
      const u = ix / segsW; // 0.5 = frente (yaw=0 -> -Z), 0.75 = direita (+X)
      const yaw = (u - 0.5) * Math.PI * 2;
      const x = Math.sin(yaw) * cosP * radius;
      const y = sinP * radius;
      const z = -Math.cos(yaw) * cosP * radius;
      pos.push(x, y, z);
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
  segsX = 16,
): MeshGPU {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const yaw0 = yawCentroDeg * DEG2RAD;
  const arco = arcoDeg * DEG2RAD;

  for (let ix = 0; ix <= segsX; ix++) {
    const t = ix / segsX; // 0 = esquerda, 1 = direita
    const ang = yaw0 + (t - 0.5) * arco;
    const x = Math.sin(ang) * radius;
    const z = -Math.cos(ang) * radius;

    // Topo (v = 0)
    pos.push(x, yMax, z);
    uv.push(t, 0);
    // Base (v = 1)
    pos.push(x, yMin, z);
    uv.push(t, 1);
  }

  for (let ix = 0; ix < segsX; ix++) {
    const i0 = ix * 2;
    const i1 = i0 + 1;
    const i2 = i0 + 2;
    const i3 = i0 + 3;
    idx.push(i0, i1, i2, i2, i1, i3);
  }

  return subirMesh(gl, pos, uv, idx);
}

function criarLosangoHotspotMesh(gl: WebGLRenderingContext, yawDeg: number, pitchDeg: number, radius: number, size: number): MeshGPU {
  const c = sphericalToCartesian(yawDeg, pitchDeg, radius);
  // Base ortonormal tangente voltada para a origem
  const lenC = Math.hypot(c[0], c[1], c[2]) || 1;
  const fwd: Vec3 = [-c[0] / lenC, -c[1] / lenC, -c[2] / lenC];
  const worldUp: Vec3 = Math.abs(fwd[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
  // right = normalize(cross(worldUp, fwd))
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

  const vTop: Vec3 = [c[0] + up[0] * size, c[1] + up[1] * size, c[2] + up[2] * size];
  const vBot: Vec3 = [c[0] - up[0] * size, c[1] - up[1] * size, c[2] - up[2] * size];
  const vLft: Vec3 = [c[0] - right[0] * size, c[1] - right[1] * size, c[2] - right[2] * size];
  const vRgt: Vec3 = [c[0] + right[0] * size, c[1] + right[1] * size, c[2] + right[2] * size];

  return subirMesh(
    gl,
    [...vTop, ...vRgt, ...vBot, ...vLft],
    [0.5, 0, 1, 0.5, 0.5, 1, 0, 0.5],
    [0, 1, 2, 0, 2, 3],
  );
}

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

// ============================================================================
// MOTOR UNIFICADO WEBGL + CARDBOARD STEREO + WEBXR IMMERSIVE-VR
// ============================================================================

export class RendererWebGLXR {
  private canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext | null = null;
  private callbacks: CallbacksRendererXR;

  private progTextura: WebGLProgram | null = null;
  private progDomo: WebGLProgram | null = null;
  private progCor: WebGLProgram | null = null;

  private meshEsfera: MeshGPU | null = null;
  private texPanorama: WebGLTexture | null = null;
  private panoramaPronto = false;
  private paineis: PainelGPU[] = [];
  private beaconsHotspots: Array<{ hotspot: HotspotXR; mesh: MeshGPU }> = [];

  private vistaAtual: VistaXR | null = null;
  private modoRenderAtual: 'equirectangular' | 'galeria-3d' = 'galeria-3d';
  private paletaCeu: [[number, number, number], [number, number, number], [number, number, number]] = [
    [0.09, 0.23, 0.18],
    [0.35, 0.55, 0.45],
    [0.14, 0.17, 0.14],
  ];

  // Estado da câmera (Níveis 1 e 2)
  private yaw = 0;
  private pitch = 0;
  private fov = 74;
  private velYaw = 0;
  private velPitch = 0;
  private modoCardboard = false;
  private reducedMotion = false;
  private autoDrift = false;
  private interagiu = false;

  // Gaze dwell (Cardboard Nível 2 — 1,5 s)
  private gazeAlvoId: string | null = null;
  private gazeInicioMs = 0;
  private gazeJaDisparadoId: string | null = null;
  private readonly GAZE_DWELL_MS = 1500;

  // WebXR (Nível 3 — Meta Quest / Pico / Vision Pro)
  private xrSession: XRSessionLike | null = null;
  private xrRefSpace: unknown = null;
  private xrSelectHandler: ((ev: { inputSource?: XRInputSourceLike }) => void) | null = null;
  private xrEndHandler: (() => void) | null = null;
  private rayBuf: WebGLBuffer | null = null;

  // Ciclo de vida
  private rafId: number | null = null;
  private ultimoFrameMs = 0;
  private cargaSeq = 0;
  private destruido = false;
  private contextLostHandler: ((ev: Event) => void) | null = null;

  constructor(canvas: HTMLCanvasElement, callbacks: CallbacksRendererXR) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.reducedMotion =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.autoDrift = false;

    const opts: WebGLContextAttributes = {
      antialias: true,
      alpha: false,
      depth: true,
      powerPreference: 'high-performance',
      xrCompatible: true,
    } as WebGLContextAttributes;

    const gl =
      (canvas.getContext('webgl2', opts) as WebGLRenderingContext | null) ||
      (canvas.getContext('webgl', opts) as WebGLRenderingContext | null) ||
      (canvas.getContext('experimental-webgl', opts) as WebGLRenderingContext | null);

    if (!gl) {
      this.gl = null;
      return;
    }

    this.gl = gl;
    this.progTextura = criarPrograma(gl, VS_TEXTURA, FS_TEXTURA);
    this.progDomo = criarPrograma(gl, VS_DOMO, FS_DOMO);
    this.progCor = criarPrograma(gl, VS_COR_SOLIDA, FS_COR_SOLIDA);
    this.meshEsfera = criarEsferaMesh(gl, 24, 64, 36);
    this.texPanorama = criarTexturaPlaceholder(gl, [22, 46, 36, 255]);
    this.rayBuf = gl.createBuffer();

    this.contextLostHandler = (ev: Event) => {
      ev.preventDefault();
      this.callbacks.onStatusCarregamento('erro', 'Contexto WebGL interrompido pelo navegador.');
    };
    canvas.addEventListener('webglcontextlost', this.contextLostHandler, false);

    this.redimensionar();
    this.iniciarLoop();
  }

  public temWebGL(): boolean {
    return this.gl !== null;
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

  public redimensionar(): void {
    if (!this.gl || this.xrSession) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(300, Math.floor(this.canvas.clientWidth * dpr));
    const h = Math.max(200, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  public obterEstadoCamera(): { yaw: number; pitch: number; fov: number } {
    return { yaw: this.yaw, pitch: this.pitch, fov: this.fov };
  }

  public definirCamera(yaw: number, pitch: number, fov?: number): void {
    this.yaw = normalizarAngulo180(yaw);
    this.pitch = clamp(pitch, -80, 80);
    if (typeof fov === 'number') this.fov = clamp(fov, 42, 96);
    this.velYaw = 0;
    this.velPitch = 0;
  }

  public aplicarDeltaArraste(deltaYaw: number, deltaPitch: number): void {
    this.interagiu = true;
    this.autoDrift = false;
    this.yaw = normalizarAngulo180(this.yaw + deltaYaw);
    this.pitch = clamp(this.pitch + deltaPitch, -80, 80);
    if (!this.reducedMotion) {
      this.velYaw = deltaYaw * 0.55;
      this.velPitch = deltaPitch * 0.55;
    }
  }

  public aplicarZoomFov(deltaFov: number): void {
    this.fov = clamp(this.fov + deltaFov, 42, 96);
  }

  public pausarAutoDrift(): void {
    this.interagiu = true;
    this.autoDrift = false;
  }

  public definirModoCardboard(ativo: boolean): void {
    this.modoCardboard = ativo;
    this.gazeAlvoId = null;
    this.gazeJaDisparadoId = null;
    this.redimensionar();
  }

  public async carregarVista(vista: VistaXR): Promise<void> {
    this.vistaAtual = vista;
    const seq = ++this.cargaSeq;
    this.interagiu = false;
    this.autoDrift = false;
    this.gazeAlvoId = null;
    this.gazeJaDisparadoId = null;

    this.yaw = normalizarAngulo180(vista.yawInicial ?? 0);
    this.pitch = clamp(vista.pitchInicial ?? 2, -80, 80);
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

    if (!this.gl) return;

    this.reconstruirBeaconsHotspots(vista.hotspots);
    this.limparPaineis();

    // Ponto de extensão futura para 3D Gaussian Splats (.spz) no Cloudflare R2
    if (vista.formato === 'splat-spz' && vista.splatUrl) {
      this.callbacks.onStatusCarregamento('carregando', 'Preparando cena 3D volumétrica…');
      // Fallback elegante para galeria 3D até o decodificador .spz ser acoplado ao bucket R2
      this.modoRenderAtual = 'galeria-3d';
      this.montarPaineisGaleria(vista.paineisGaleria || [], seq);
      this.callbacks.onStatusCarregamento('pronto');
      return;
    }

    if (vista.formato === 'equirectangular' && vista.panoramaUrl) {
      this.modoRenderAtual = 'equirectangular';
      this.panoramaPronto = false;
      this.callbacks.onStatusCarregamento('carregando', 'Carregando esfera 360° em alta definição…');

      const maxTex = this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) || 4096;
      const urlPrimaria = maxTex < 3840 && vista.panoramaUrlFallback ? vista.panoramaUrlFallback : vista.panoramaUrl;

      const carregou = await this.carregarTexturaPanorama(urlPrimaria, seq);
      if (this.destruido || seq !== this.cargaSeq) return;

      if (carregou) {
        this.panoramaPronto = true;
        this.callbacks.onStatusCarregamento('pronto');
        return;
      }

      // Tenta fallback de menor resolução antes de cair para a Câmara Panorâmica 3D
      if (vista.panoramaUrlFallback && vista.panoramaUrlFallback !== urlPrimaria) {
        const carregouFallback = await this.carregarTexturaPanorama(vista.panoramaUrlFallback, seq);
        if (this.destruido || seq !== this.cargaSeq) return;
        if (carregouFallback) {
          this.panoramaPronto = true;
          this.callbacks.onStatusCarregamento('pronto');
          return;
        }
      }

      // Fallback automático e honesto para a Câmara Panorâmica 3D com fotos locais (nunca tela preta!)
      this.modoRenderAtual = 'galeria-3d';
      this.montarPaineisGaleria(vista.paineisGaleria || [], seq);
      this.callbacks.onStatusCarregamento(
        'fallback-galeria',
        'Panorama 360° remoto indisponível no momento; exibindo Câmara Panorâmica 3D com acervo local.',
      );
      return;
    }

    // Modo Câmara Panorâmica 3D (Fallback Universal 100% Próprio / R$ 0)
    this.modoRenderAtual = 'galeria-3d';
    this.callbacks.onStatusCarregamento('carregando', 'Montando Câmara Panorâmica 3D…');
    this.montarPaineisGaleria(vista.paineisGaleria || [], seq);
    this.callbacks.onStatusCarregamento('pronto');
  }

  public async entrarEmWebXR(): Promise<boolean> {
    if (!this.gl) return false;
    const xr = (navigator as unknown as { xr?: XRSystemLike }).xr;
    if (!xr) return false;

    try {
      const glExt = this.gl as WebGLRenderingContext & { makeXRCompatible?: () => Promise<void> };
      if (typeof glExt.makeXRCompatible === 'function') {
        await glExt.makeXRCompatible();
      }
      const session = await xr.requestSession('immersive-vr', {
        optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'],
      });
      const XRWebGLLayerCtor = (window as unknown as { XRWebGLLayer?: new (s: XRSessionLike, g: WebGLRenderingContext) => XRWebGLLayerLike }).XRWebGLLayer;
      if (!XRWebGLLayerCtor) {
        await session.end();
        return false;
      }

      const layer = new XRWebGLLayerCtor(session, this.gl);
      session.updateRenderState({ baseLayer: layer });

      let refSpace: unknown;
      try {
        refSpace = await session.requestReferenceSpace('local-floor');
      } catch {
        refSpace = await session.requestReferenceSpace('local');
      }

      this.xrSession = session;
      this.xrRefSpace = refSpace;

      this.xrSelectHandler = () => {
        this.acionarHotspotPorOlharVR();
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
    this.callbacks.onSessaoWebXRMudou(false);
    if (!this.destruido && this.gl) {
      this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null);
      this.redimensionar();
      this.iniciarLoop();
    }
  }

  private acionarHotspotPorOlharVR(): void {
    const vista = this.vistaAtual;
    if (!vista || vista.hotspots.length === 0) return;
    let melhor: HotspotXR | null = null;
    let menorAng = 22;
    for (const hs of vista.hotspots) {
      const ang = angularDistanceDeg(this.yaw, this.pitch, hs.yaw, hs.pitch);
      if (ang < menorAng) {
        menorAng = ang;
        melhor = hs;
      }
    }
    if (melhor) this.callbacks.onGazeAtivarHotspot(melhor);
  }

  private carregarTexturaPanorama(url: string, seq: number): Promise<boolean> {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      let resolvido = false;
      const timer = window.setTimeout(() => {
        if (!resolvido) {
          resolvido = true;
          resolve(false);
        }
      }, 16000);

      img.onload = () => {
        window.clearTimeout(timer);
        if (resolvido) return;
        resolvido = true;
        if (this.destruido || seq !== this.cargaSeq || !this.gl || !this.texPanorama) {
          resolve(false);
          return;
        }
        try {
          const gl = this.gl;
          gl.bindTexture(gl.TEXTURE_2D, this.texPanorama);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          resolve(true);
        } catch {
          resolve(false);
        }
      };

      img.onerror = () => {
        window.clearTimeout(timer);
        if (!resolvido) {
          resolvido = true;
          resolve(false);
        }
      };

      img.src = url;
    });
  }

  private montarPaineisGaleria(paineis: PainelGaleria3D[], seq: number): void {
    const gl = this.gl;
    if (!gl) return;
    this.limparPaineis();
    const lista = paineis.slice(0, 6);
    const total = lista.length;
    if (total === 0) return;

    const passoDeg = 360 / total;
    const arcoDeg = total <= 3 ? 52 : total === 4 ? 46 : 40;
    const radius = 3.4;

    lista.forEach((p, idx) => {
      const yawCentro = normalizarAngulo180(idx * passoDeg);
      const meshFoto = criarPainelCurvoMesh(gl, yawCentro, arcoDeg, radius, -0.62, 1.12, 14);
      const meshMoldura = criarPainelCurvoMesh(gl, yawCentro, arcoDeg + 2.6, radius + 0.06, -0.68, 1.18, 14);
      const tex = criarTexturaPlaceholder(gl, [36, 56, 46, 255]);
      const item: PainelGPU = { meshFoto, meshMoldura, tex, carregado: false, painel: p };
      this.paineis.push(item);

      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (this.destruido || seq !== this.cargaSeq || !this.gl) return;
        try {
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          item.carregado = true;
        } catch {
          // mantém placeholder
        }
      };
      img.src = `./${p.arquivo}`;
    });
  }

  private reconstruirBeaconsHotspots(hotspots: HotspotXR[]): void {
    const gl = this.gl;
    if (!gl) return;
    for (const b of this.beaconsHotspots) this.destruirMesh(b.mesh);
    this.beaconsHotspots = hotspots.map((hs) => ({
      hotspot: hs,
      mesh: criarLosangoHotspotMesh(gl, hs.yaw, hs.pitch, 2.95, 0.11),
    }));
  }

  private iniciarLoop(): void {
    if (this.rafId !== null || this.destruido) return;
    this.ultimoFrameMs = performance.now();
    const tick = (agora: number) => {
      if (this.destruido || this.xrSession) {
        this.rafId = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (agora - this.ultimoFrameMs) / 1000));
      this.ultimoFrameMs = agora;

      // Inércia suave após arraste + rotação exploratória lentíssima inicial
      if (Math.abs(this.velYaw) > 0.01 || Math.abs(this.velPitch) > 0.01) {
        this.yaw = normalizarAngulo180(this.yaw + this.velYaw);
        this.pitch = clamp(this.pitch + this.velPitch, -80, 80);
        this.velYaw *= 0.9;
        this.velPitch *= 0.9;
      } else if (this.autoDrift && !this.interagiu && !this.modoCardboard) {
        this.yaw = normalizarAngulo180(this.yaw + 2.4 * dt);
      }

      this.renderizarFrameTela(agora);
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private renderizarFrameTela(agoraMs: number): void {
    const gl = this.gl;
    if (!gl) return;

    this.redimensionar();
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cssW = this.canvas.clientWidth || w;
    const cssH = this.canvas.clientHeight || h;

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.clearColor(0.06, 0.12, 0.09, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const vista = this.vistaAtual;
    const hotspots = vista?.hotspots || [];

    // Atualiza gaze dwell (Cardboard Nível 2 — ~1,5 s fixando o retículo central)
    let gazeProgresso = 0;
    if (this.modoCardboard && hotspots.length > 0) {
      let alvoAtual: HotspotXR | null = null;
      let melhorDist = 11.5; // cone confortável de 11.5° em torno do retículo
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
            this.callbacks.onGazeAtivarHotspot(alvoAtual);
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

    const hotspotsTela: HotspotProjetadoTela[] = [];

    if (this.modoCardboard) {
      const halfW = Math.floor(w / 2);
      const aspectEye = halfW / Math.max(1, h);
      const proj = mat4Perspective(this.fov, aspectEye, 0.1, 60);
      const ipdHalf = 0.032; // 64 mm IPD humano médio

      // Olho esquerdo
      gl.viewport(0, 0, halfW, h);
      const vpEsq = mat4Multiply(proj, mat4ViewFromYawPitch(this.yaw, this.pitch, -ipdHalf));
      this.desenharCena(vpEsq, false);

      // Olho direito
      gl.viewport(halfW, 0, w - halfW, h);
      const vpDir = mat4Multiply(proj, mat4ViewFromYawPitch(this.yaw, this.pitch, ipdHalf));
      this.desenharCena(vpDir, false);

      // Projeta hotspots para ambos os olhos no overlay estéreo
      const halfCssW = cssW / 2;
      for (const hs of hotspots) {
        const pos3d = sphericalToCartesian(hs.yaw, hs.pitch, 3.0);
        const pEsq = projectToViewport(pos3d, vpEsq, 0, 0, halfCssW, cssH);
        const pDir = projectToViewport(pos3d, vpDir, halfCssW, 0, halfCssW, cssH);
        const prog = this.gazeAlvoId === hs.id ? gazeProgresso : 0;
        hotspotsTela.push({ hotspot: hs, olho: 'esquerdo', x: pEsq.x, y: pEsq.y, visivel: pEsq.visivel, dwellProgresso: prog });
        hotspotsTela.push({ hotspot: hs, olho: 'direito', x: pDir.x, y: pDir.y, visivel: pDir.visivel, dwellProgresso: prog });
      }
    } else {
      gl.viewport(0, 0, w, h);
      const proj = mat4Perspective(this.fov, w / Math.max(1, h), 0.1, 60);
      const view = mat4ViewFromYawPitch(this.yaw, this.pitch, 0);
      const vp = mat4Multiply(proj, view);
      this.desenharCena(vp, false);

      for (const hs of hotspots) {
        const pos3d = sphericalToCartesian(hs.yaw, hs.pitch, 3.0);
        const p = projectToViewport(pos3d, vp, 0, 0, cssW, cssH);
        hotspotsTela.push({ hotspot: hs, olho: 'unico', x: p.x, y: p.y, visivel: p.visivel, dwellProgresso: 0 });
      }
    }

    this.callbacks.onCameraAtualizada(
      this.yaw,
      this.pitch,
      this.fov,
      hotspotsTela,
      this.gazeAlvoId,
      gazeProgresso,
    );
  }

  private loopWebXR = (_time: number, frame: XRFrameLike): void => {
    const session = this.xrSession;
    const gl = this.gl;
    if (!session || !gl || this.destruido) return;
    session.requestAnimationFrame(this.loopWebXR);

    const pose = frame.getViewerPose(this.xrRefSpace);
    const layer = session.renderState.baseLayer;
    if (!pose || !layer) return;

    // Atualiza yaw/pitch estimados da cabeça em VR para o Áudio Espacial 3D HRTF!
    const m = pose.transform.matrix;
    const dir = directionToYawPitch([-m[8], -m[9], -m[10]]);
    this.yaw = dir.yaw;
    this.pitch = dir.pitch;
    this.callbacks.onCameraAtualizada(this.yaw, this.pitch, this.fov, [], null, 0);

    gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.clearColor(0.05, 0.1, 0.08, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    for (const view of pose.views) {
      const vpRect = layer.getViewport(view);
      if (!vpRect) continue;
      gl.viewport(vpRect.x, vpRect.y, vpRect.width, vpRect.height);
      const vp = mat4Multiply(view.projectionMatrix, view.transform.inverse.matrix);
      this.desenharCena(vp, true);
      this.desenharRaiosControlesVR(frame, vp);
    }
  };

  private desenharCena(viewProj: Mat4, emWebXR: boolean): void {
    const gl = this.gl;
    if (!gl || !this.meshEsfera) return;

    if (this.modoRenderAtual === 'equirectangular' && this.panoramaPronto && this.texPanorama && this.progTextura) {
      gl.depthMask(false);
      this.desenharMeshTexturizada(this.meshEsfera, this.texPanorama, viewProj, 1.0, false);
      gl.depthMask(true);
    } else if (this.progDomo) {
      // Domo atmosférico + serra + piso de mirante
      gl.depthMask(false);
      gl.useProgram(this.progDomo);
      const locM = gl.getUniformLocation(this.progDomo, 'uViewProj');
      gl.uniformMatrix4fv(locM, false, viewProj);
      gl.uniform3fv(gl.getUniformLocation(this.progDomo, 'uCorZenite'), this.paletaCeu[0]);
      gl.uniform3fv(gl.getUniformLocation(this.progDomo, 'uCorHorizonte'), this.paletaCeu[1]);
      gl.uniform3fv(gl.getUniformLocation(this.progDomo, 'uCorChao'), this.paletaCeu[2]);

      const aPos = gl.getAttribLocation(this.progDomo, 'aPos');
      gl.bindBuffer(gl.ARRAY_BUFFER, this.meshEsfera.posBuf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.meshEsfera.idxBuf);
      gl.drawElements(gl.TRIANGLES, this.meshEsfera.count, gl.UNSIGNED_SHORT, 0);
      gl.depthMask(true);

      // Painéis curvos iluminados com fotografias reais do portal
      for (const p of this.paineis) {
        if (this.progCor) {
          this.desenharMeshCor(p.meshMoldura, viewProj, [0.95, 0.92, 0.86, 0.92]);
        }
        this.desenharMeshTexturizada(p.meshFoto, p.tex, viewProj, 1.0, true);
      }
    }

    // Em WebXR nativo (headset 6DoF), desenha os marcadores de hotspots diretamente em 3D
    if (emWebXR && this.progCor) {
      for (const b of this.beaconsHotspots) {
        this.desenharMeshCor(b.mesh, viewProj, [0.9, 0.73, 0.36, 0.95]);
      }
    }
  }

  private desenharRaiosControlesVR(frame: XRFrameLike, viewProj: Mat4): void {
    const gl = this.gl;
    if (!gl || !this.xrSession || !this.progCor || !this.rayBuf) return;

    gl.useProgram(this.progCor);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.progCor, 'uViewProj'), false, viewProj);
    gl.uniform4fv(gl.getUniformLocation(this.progCor, 'uCor'), [0.9, 0.73, 0.36, 0.85]);
    const aPos = gl.getAttribLocation(this.progCor, 'aPos');

    for (const src of this.xrSession.inputSources) {
      if (!src.targetRaySpace) continue;
      const rayPose = frame.getPose(src.targetRaySpace, this.xrRefSpace);
      if (!rayPose) continue;
      const p = rayPose.transform.position;
      const m = rayPose.transform.matrix;
      const verts = new Float32Array([
        p.x, p.y, p.z,
        p.x - m[8] * 4.0, p.y - m[9] * 4.0, p.z - m[10] * 4.0,
      ]);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.rayBuf);
      gl.bufferData(gl.ARRAY_BUFFER, verts, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, 2);
    }
  }

  private desenharMeshTexturizada(
    mesh: MeshGPU,
    tex: WebGLTexture,
    viewProj: Mat4,
    opacidade: number,
    vinhetaPainel: boolean,
  ): void {
    const gl = this.gl;
    if (!gl || !this.progTextura) return;

    gl.useProgram(this.progTextura);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.progTextura, 'uViewProj'), false, viewProj);
    gl.uniform1f(gl.getUniformLocation(this.progTextura, 'uOpacidade'), opacidade);
    gl.uniform1f(gl.getUniformLocation(this.progTextura, 'uVinhetaPainel'), vinhetaPainel ? 1.0 : 0.0);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(gl.getUniformLocation(this.progTextura, 'uTex'), 0);

    const aPos = gl.getAttribLocation(this.progTextura, 'aPos');
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posBuf);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);

    const aUv = gl.getAttribLocation(this.progTextura, 'aUv');
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.uvBuf);
    gl.enableVertexAttribArray(aUv);
    gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idxBuf);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
  }

  private desenharMeshCor(mesh: MeshGPU, viewProj: Mat4, cor: [number, number, number, number]): void {
    const gl = this.gl;
    if (!gl || !this.progCor) return;

    gl.useProgram(this.progCor);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.progCor, 'uViewProj'), false, viewProj);
    gl.uniform4fv(gl.getUniformLocation(this.progCor, 'uCor'), cor);

    const aPos = gl.getAttribLocation(this.progCor, 'aPos');
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posBuf);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idxBuf);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
  }

  private destruirMesh(m: MeshGPU): void {
    const gl = this.gl;
    if (!gl) return;
    gl.deleteBuffer(m.posBuf);
    gl.deleteBuffer(m.uvBuf);
    gl.deleteBuffer(m.idxBuf);
  }

  private limparPaineis(): void {
    const gl = this.gl;
    if (!gl) return;
    for (const p of this.paineis) {
      this.destruirMesh(p.meshFoto);
      this.destruirMesh(p.meshMoldura);
      gl.deleteTexture(p.tex);
    }
    this.paineis = [];
  }

  public destroy(): void {
    this.destruido = true;
    this.cargaSeq++;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.xrSession) {
      void this.xrSession.end().catch(() => {});
      this.xrSession = null;
    }
    if (this.contextLostHandler) {
      this.canvas.removeEventListener('webglcontextlost', this.contextLostHandler, false);
      this.contextLostHandler = null;
    }

    const gl = this.gl;
    if (gl) {
      this.limparPaineis();
      for (const b of this.beaconsHotspots) this.destruirMesh(b.mesh);
      this.beaconsHotspots = [];
      if (this.meshEsfera) this.destruirMesh(this.meshEsfera);
      if (this.texPanorama) gl.deleteTexture(this.texPanorama);
      if (this.rayBuf) gl.deleteBuffer(this.rayBuf);
      if (this.progTextura) gl.deleteProgram(this.progTextura);
      if (this.progDomo) gl.deleteProgram(this.progDomo);
      if (this.progCor) gl.deleteProgram(this.progCor);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    this.gl = null;
  }
}
