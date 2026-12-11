/**
 * Álgebra linear 3D enxuta e zero-GC (com variantes `*Into`) para o motor XR.
 * Zero dependências externas · 100% testável em Node.
 */

export const DEG2RAD = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;

export type Mat4 = Float32Array;
export type Vec3 = [number, number, number];

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function normalizarAngulo180(deg: number): number {
  let a = ((deg + 180) % 360 + 360) % 360 - 180;
  if (a === -180) a = 180;
  return a;
}

export function mat4Identity(out: Mat4 = new Float32Array(16)): Mat4 {
  out.fill(0);
  out[0] = 1;
  out[5] = 1;
  out[10] = 1;
  out[15] = 1;
  return out;
}

export function mat4PerspectiveInto(
  out: Mat4,
  fovYDeg: number,
  aspect: number,
  near: number,
  far: number,
): Mat4 {
  out.fill(0);
  const f = 1 / Math.tan((fovYDeg * DEG2RAD) / 2);
  const nf = 1 / (near - far);
  out[0] = f / Math.max(0.1, aspect);
  out[5] = f;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
  return out;
}

export function mat4Perspective(fovYDeg: number, aspect: number, near: number, far: number): Mat4 {
  return mat4PerspectiveInto(new Float32Array(16), fovYDeg, aspect, near, far);
}

export function mat4MultiplyInto(
  out: Mat4,
  a: Float32Array | ArrayLike<number>,
  b: Float32Array | ArrayLike<number>,
): Mat4 {
  const a0 = a[0], a1 = a[1], a2 = a[2], a3 = a[3];
  const a4 = a[4], a5 = a[5], a6 = a[6], a7 = a[7];
  const a8 = a[8], a9 = a[9], a10 = a[10], a11 = a[11];
  const a12 = a[12], a13 = a[13], a14 = a[14], a15 = a[15];

  for (let col = 0; col < 4; col++) {
    const o = col * 4;
    const b0 = b[o], b1 = b[o + 1], b2 = b[o + 2], b3 = b[o + 3];
    out[o] = a0 * b0 + a4 * b1 + a8 * b2 + a12 * b3;
    out[o + 1] = a1 * b0 + a5 * b1 + a9 * b2 + a13 * b3;
    out[o + 2] = a2 * b0 + a6 * b1 + a10 * b2 + a14 * b3;
    out[o + 3] = a3 * b0 + a7 * b1 + a11 * b2 + a15 * b3;
  }
  return out;
}

export function mat4Multiply(a: Float32Array | ArrayLike<number>, b: Float32Array | ArrayLike<number>): Mat4 {
  return mat4MultiplyInto(new Float32Array(16), a, b);
}

/**
 * Converte (yawDeg, pitchDeg) em coordenadas cartesianas 3D (sistema right-handed):
 * - yaw = 0°, pitch = 0° aponta para (0, 0, -radius).
 * - yaw positivo gira para a direita (+X); pitch positivo olha para cima (+Y).
 */
export function sphericalToCartesian(yawDeg: number, pitchDeg: number, radius = 1): Vec3 {
  const yaw = yawDeg * DEG2RAD;
  const pitch = clamp(pitchDeg, -85, 85) * DEG2RAD;
  const cosP = Math.cos(pitch);
  return [
    Math.sin(yaw) * cosP * radius,
    Math.sin(pitch) * radius,
    -Math.cos(yaw) * cosP * radius,
  ];
}

/**
 * Matriz de visualização (View Matrix) zero-GC para câmera olhando em (yawDeg, pitchDeg, rollDeg)
 * com deslocamento estéreo IPD opcional `eyeOffsetX`.
 */
export function mat4ViewFromYawPitchInto(
  out: Mat4,
  yawDeg: number,
  pitchDeg: number,
  eyeOffsetX = 0,
  rollDeg = 0,
): Mat4 {
  const y = -yawDeg * DEG2RAD;
  const p = clamp(pitchDeg, -85, 85) * DEG2RAD;
  const r = rollDeg * DEG2RAD;

  const cy = Math.cos(y);
  const sy = Math.sin(y);
  const cp = Math.cos(p);
  const sp = Math.sin(p);
  const cr = Math.cos(-r);
  const sr = Math.sin(-r);

  const r00 = cy;
  const r02 = -sy;
  const r10 = sp * sy;
  const r11 = cp;
  const r12 = sp * cy;
  const r20 = cp * sy;
  const r21 = -sp;
  const r22 = cp * cy;

  out.fill(0);
  out[0] = cr * r00 - sr * r10;
  out[1] = sr * r00 + cr * r10;
  out[2] = r20;

  out[4] = -sr * r11;
  out[5] = cr * r11;
  out[6] = r21;

  out[8] = cr * r02 - sr * r12;
  out[9] = sr * r02 + cr * r12;
  out[10] = r22;

  out[12] = -eyeOffsetX;
  out[15] = 1;
  return out;
}

export function mat4ViewFromYawPitch(yawDeg: number, pitchDeg: number, eyeOffsetX = 0, rollDeg = 0): Mat4 {
  return mat4ViewFromYawPitchInto(new Float32Array(16), yawDeg, pitchDeg, eyeOffsetX, rollDeg);
}

export interface PontoProjetado {
  x: number;
  y: number;
  visivel: boolean;
  ndcZ: number;
}

export function projectToViewportInto(
  out: PontoProjetado,
  pos: Vec3,
  viewProj: Float32Array,
  vpX: number,
  vpY: number,
  vpW: number,
  vpH: number,
): PontoProjetado {
  const px = pos[0], py = pos[1], pz = pos[2];
  const cx = viewProj[0] * px + viewProj[4] * py + viewProj[8] * pz + viewProj[12];
  const cy = viewProj[1] * px + viewProj[5] * py + viewProj[9] * pz + viewProj[13];
  const cz = viewProj[2] * px + viewProj[6] * py + viewProj[10] * pz + viewProj[14];
  const cw = viewProj[3] * px + viewProj[7] * py + viewProj[11] * pz + viewProj[15];

  if (cw <= 0.001) {
    out.x = -9999;
    out.y = -9999;
    out.visivel = false;
    out.ndcZ = 2;
    return out;
  }

  const ndcX = cx / cw;
  const ndcY = cy / cw;
  const ndcZ = cz / cw;

  out.visivel = ndcX >= -1.08 && ndcX <= 1.08 && ndcY >= -1.08 && ndcY <= 1.08 && ndcZ >= -1 && ndcZ <= 1;
  out.x = vpX + (ndcX * 0.5 + 0.5) * vpW;
  out.y = vpY + (1 - (ndcY * 0.5 + 0.5)) * vpH;
  out.ndcZ = ndcZ;
  return out;
}

export function projectToViewport(
  pos: Vec3,
  viewProj: Float32Array,
  vpX: number,
  vpY: number,
  vpW: number,
  vpH: number,
): PontoProjetado {
  return projectToViewportInto({ x: 0, y: 0, visivel: false, ndcZ: 2 }, pos, viewProj, vpX, vpY, vpW, vpH);
}

/**
 * Distância angular em graus entre duas direções esféricas (zero alocações!).
 */
export function angularDistanceDeg(yawA: number, pitchA: number, yawB: number, pitchB: number): number {
  const ya = yawA * DEG2RAD;
  const pa = clamp(pitchA, -85, 85) * DEG2RAD;
  const yb = yawB * DEG2RAD;
  const pb = clamp(pitchB, -85, 85) * DEG2RAD;
  const cpa = Math.cos(pa);
  const cpb = Math.cos(pb);
  const dot = clamp(
    Math.sin(ya) * cpa * Math.sin(yb) * cpb +
      Math.sin(pa) * Math.sin(pb) +
      Math.cos(ya) * cpa * Math.cos(yb) * cpb,
    -1,
    1,
  );
  return Math.acos(dot) * RAD2DEG;
}

/**
 * Teste de interseção raio-esfera (para seleção real por raio dos controles em WebXR 6DoF).
 * Retorna distância positiva t ou -1 se não atingir.
 */
export function rayHitsSphere(
  rayOrigin: Vec3,
  rayDirNorm: Vec3,
  sphereCenter: Vec3,
  sphereRadius: number,
): number {
  const ocx = rayOrigin[0] - sphereCenter[0];
  const ocy = rayOrigin[1] - sphereCenter[1];
  const ocz = rayOrigin[2] - sphereCenter[2];
  const b = ocx * rayDirNorm[0] + ocy * rayDirNorm[1] + ocz * rayDirNorm[2];
  const c = ocx * ocx + ocy * ocy + ocz * ocz - sphereRadius * sphereRadius;
  const disc = b * b - c;
  if (disc < 0) return -1;
  const t = -b - Math.sqrt(disc);
  return t > 0.05 ? t : -1;
}

export function directionToYawPitch(dir: Vec3): { yaw: number; pitch: number } {
  const len = Math.hypot(dir[0], dir[1], dir[2]) || 1;
  const x = dir[0] / len;
  const y = clamp(dir[1] / len, -1, 1);
  const z = dir[2] / len;
  const pitch = Math.asin(y) * RAD2DEG;
  const yaw = Math.atan2(x, -z) * RAD2DEG;
  return { yaw: normalizarAngulo180(yaw), pitch };
}

/**
 * Converte DeviceOrientation (alpha, beta, gamma + orientação de tela) para (yaw, pitch, roll)
 * em retrato e paisagem (0°, 90°, -90°/270°), com compensação real de roll para Modo Cardboard.
 */
export function deviceOrientationToYawPitch(
  alphaDeg: number,
  betaDeg: number,
  gammaDeg: number,
  screenAngleDeg = 0,
): { yaw: number; pitch: number; roll: number } {
  const a = alphaDeg * DEG2RAD;
  const b = betaDeg * DEG2RAD;
  const g = gammaDeg * DEG2RAD;
  const orient = screenAngleDeg * DEG2RAD;

  const cZ = Math.cos(a), sZ = Math.sin(a);
  const cX = Math.cos(b), sX = Math.sin(b);
  const cY = Math.cos(g), sY = Math.sin(g);
  const cO = Math.cos(-orient), sO = Math.sin(-orient);

  // Vetor frontal da câmera traseira (-Z_device) em ENU (X=Leste, Y=Norte, Z=Cima)
  const fx = -(cZ * sY + sZ * sX * cY);
  const fy = -(sZ * sY - cZ * sX * cY);
  const fz = -(cX * cY);

  const pitch = clamp(Math.asin(clamp(fz, -1, 1)) * RAD2DEG, -82, 82);
  const yaw = normalizarAngulo180(Math.atan2(fx, fy) * RAD2DEG);

  // Calcula roll real da tela em relação ao horizonte (para conforto em Cardboard paisagem)
  // Vetor "cima" da tela (Y_screen) compensado por Rz(-orient) em Z_mundo (altura)
  const r20 = -cX * sY;
  const r21 = sX;
  const screenRightZ = r20 * cO + r21 * sO;
  const screenUpZ = -r20 * sO + r21 * cO;
  const roll = clamp(Math.atan2(screenRightZ, Math.max(0.15, Math.abs(screenUpZ))) * RAD2DEG, -35, 35);

  return { yaw, pitch, roll };
}

/**
 * Calcula uUvScale e uUvOffset para enquadrar uma imagem (imgW x imgH) em um painel (panelAspect)
 * sem esticar (object-fit: cover), respeitando `objectPosition` CSS (ex.: "center 20%").
 */
export function calcularUvCover(
  imgW: number,
  imgH: number,
  panelAspect: number,
  objectPosition = 'center center',
): { scale: [number, number]; offset: [number, number] } {
  if (imgW <= 0 || imgH <= 0 || panelAspect <= 0) {
    return { scale: [1, 1], offset: [0, 0] };
  }
  const imgAspect = imgW / imgH;
  const [posX, posY] = parsearObjectPosition(objectPosition);

  if (imgAspect > panelAspect) {
    // Imagem mais larga que o painel -> recorta laterais
    const sx = panelAspect / imgAspect;
    return { scale: [sx, 1], offset: [(1 - sx) * posX, 0] };
  }
  // Imagem mais alta que o painel -> recorta topo/base respeitando ponto focal vertical
  const sy = imgAspect / panelAspect;
  return { scale: [1, sy], offset: [0, (1 - sy) * posY] };
}

function parsearObjectPosition(raw: string): [number, number] {
  const parts = raw.trim().toLowerCase().split(/\s+/);
  const toFrac = (tok: string | undefined, fallback: number): number => {
    if (!tok || tok === 'center') return 0.5;
    if (tok === 'left' || tok === 'top') return 0;
    if (tok === 'right' || tok === 'bottom') return 1;
    if (tok.endsWith('%')) {
      const n = parseFloat(tok);
      if (Number.isFinite(n)) return clamp(n / 100, 0, 1);
    }
    return fallback;
  };
  return [toFrac(parts[0], 0.5), toFrac(parts[1], 0.5)];
}

export function rotuloCardeal(yawDeg: number): string {
  const a = ((yawDeg % 360) + 360) % 360;
  const pontos = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];
  return pontos[Math.round(a / 45) % 8] || 'N';
}
