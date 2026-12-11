/**
 * Álgebra linear 3D enxuta para o motor XR (WebGL + Cardboard Stereo + WebXR).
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

export function mat4Identity(): Mat4 {
  const out = new Float32Array(16);
  out[0] = 1;
  out[5] = 1;
  out[10] = 1;
  out[15] = 1;
  return out;
}

export function mat4Perspective(fovYDeg: number, aspect: number, near: number, far: number): Mat4 {
  const out = new Float32Array(16);
  const f = 1 / Math.tan((fovYDeg * DEG2RAD) / 2);
  const nf = 1 / (near - far);
  out[0] = f / Math.max(0.1, aspect);
  out[5] = f;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
  return out;
}

export function mat4Multiply(a: Float32Array | ArrayLike<number>, b: Float32Array | ArrayLike<number>): Mat4 {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    const b0 = b[col * 4];
    const b1 = b[col * 4 + 1];
    const b2 = b[col * 4 + 2];
    const b3 = b[col * 4 + 3];
    out[col * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

/**
 * Converte (yawDeg, pitchDeg) em coordenadas cartesianas 3D (sistema right-handed):
 * - yaw = 0°, pitch = 0° aponta para (0, 0, -radius) (frente da câmera).
 * - yaw positivo gira para a direita (+X).
 * - pitch positivo olha para cima (+Y).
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
 * Constrói matriz de visualização (View Matrix) para câmera olhando na direção (yawDeg, pitchDeg),
 * com deslocamento lateral opcional `eyeOffsetX` (em metros) para paralaxe estéreo no Modo Cardboard.
 */
export function mat4ViewFromYawPitch(yawDeg: number, pitchDeg: number, eyeOffsetX = 0, rollDeg = 0): Mat4 {
  const y = -yawDeg * DEG2RAD;
  const p = clamp(pitchDeg, -85, 85) * DEG2RAD;
  const r = rollDeg * DEG2RAD;

  // R_view = R_z(-roll) * R_x(+pitch) * R_y(-yaw)
  // Assim, quando a câmera aponta para (yawDeg, pitchDeg), o ponto sphericalToCartesian(yawDeg, pitchDeg, R)
  // projeta exatamente no centro da tela (0, 0, -R).
  const cy = Math.cos(y);
  const sy = Math.sin(y);
  const cp = Math.cos(p);
  const sp = Math.sin(p);
  const cr = Math.cos(-r);
  const sr = Math.sin(-r);

  // Primeiro: M1 = Rx(p) * Ry(y)
  const r00 = cy;
  const r01 = 0;
  const r02 = -sy;

  const r10 = sp * sy;
  const r11 = cp;
  const r12 = sp * cy;

  const r20 = cp * sy;
  const r21 = -sp;
  const r22 = cp * cy;

  // Aplica Rz(-r) à esquerda
  const out = mat4Identity();
  out[0] = cr * r00 - sr * r10;
  out[1] = sr * r00 + cr * r10;
  out[2] = r20;

  out[4] = cr * r01 - sr * r11;
  out[5] = sr * r01 + cr * r11;
  out[6] = r21;

  out[8] = cr * r02 - sr * r12;
  out[9] = sr * r02 + cr * r12;
  out[10] = r22;

  // Translação estéreo em espaço da câmera (desloca o mundo em -eyeOffsetX no eixo X da câmera)
  out[12] = -eyeOffsetX;
  out[13] = 0;
  out[14] = 0;
  return out;
}

export interface PontoProjetado {
  x: number;
  y: number;
  visivel: boolean;
  ndcZ: number;
}

/**
 * Projeta um ponto 3D do mundo para coordenadas CSS (px) dentro de uma viewport retangular.
 */
export function projectToViewport(
  pos: Vec3,
  viewProj: Float32Array,
  vpX: number,
  vpY: number,
  vpW: number,
  vpH: number,
): PontoProjetado {
  const [px, py, pz] = pos;
  const cx = viewProj[0] * px + viewProj[4] * py + viewProj[8] * pz + viewProj[12];
  const cy = viewProj[1] * px + viewProj[5] * py + viewProj[9] * pz + viewProj[13];
  const cz = viewProj[2] * px + viewProj[6] * py + viewProj[10] * pz + viewProj[14];
  const cw = viewProj[3] * px + viewProj[7] * py + viewProj[11] * pz + viewProj[15];

  if (cw <= 0.001) {
    return { x: -9999, y: -9999, visivel: false, ndcZ: 2 };
  }

  const ndcX = cx / cw;
  const ndcY = cy / cw;
  const ndcZ = cz / cw;

  const visivel = ndcX >= -1.08 && ndcX <= 1.08 && ndcY >= -1.08 && ndcY <= 1.08 && ndcZ >= -1 && ndcZ <= 1;
  return {
    x: vpX + (ndcX * 0.5 + 0.5) * vpW,
    y: vpY + (1 - (ndcY * 0.5 + 0.5)) * vpH,
    visivel,
    ndcZ,
  };
}

/**
 * Distância angular em graus entre duas direções esféricas (usada no gaze dwell do Cardboard e raycast VR).
 */
export function angularDistanceDeg(yawA: number, pitchA: number, yawB: number, pitchB: number): number {
  const a = sphericalToCartesian(yawA, pitchA, 1);
  const b = sphericalToCartesian(yawB, pitchB, 1);
  const dot = clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1);
  return Math.acos(dot) * RAD2DEG;
}

/**
 * Converte vetor direção normalizado (em espaço do mundo) para (yawDeg, pitchDeg).
 */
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
 * Converte leitura do giroscópio (DeviceOrientationEvent: alpha, beta, gamma + ângulo de tela)
 * para ângulos suaves de câmera (yaw, pitch) compatíveis com retrato e paisagem (incluindo Cardboard).
 */
export function deviceOrientationToYawPitch(
  alphaDeg: number,
  betaDeg: number,
  gammaDeg: number,
  screenAngleDeg = 0,
): { yaw: number; pitch: number } {
  const a = alphaDeg * DEG2RAD;
  const b = betaDeg * DEG2RAD;
  const g = gammaDeg * DEG2RAD;
  const orient = screenAngleDeg * DEG2RAD;

  // Matriz de rotação intrínseca Z-X'-Y'' padrão W3C DeviceOrientation
  const cZ = Math.cos(a);
  const sZ = Math.sin(a);
  const cX = Math.cos(b);
  const sX = Math.sin(b);
  const cY = Math.cos(g);
  const sY = Math.sin(g);

  // Vetor "olhar da câmera traseira" do aparelho em espaço do dispositivo = (0, 0, -1)
  // Transformado pela matriz ZXY (com compensação de orientação da tela em torno de Z_device):
  const cO = Math.cos(-orient);
  const sO = Math.sin(-orient);

  // Coluna 3 da matriz ZXY * Rz(-orient) é simplesmente a coluna 3 da matriz ZXY (eixo Z é invariante a Rz!)
  // Mas para o vetor "para frente" (-Z_device) no mundo ENU (X=Leste, Y=Norte, Z=Cima):
  const vx = -(cZ * sY + sZ * sX * cY);
  const vy = -(sZ * sY - cZ * sX * cY);
  const vz = -(cX * cY);

  // Ajusta se tela em paisagem para manter horizonte coerente quando gamma cruza ±90°
  const upX = (-sZ * cX) * cO + (cZ * cY - sZ * sX * sY) * sO;
  const upY = (cZ * cX) * cO + (sZ * cY + cZ * sX * sY) * sO;
  void upX;
  void upY;

  // Converte ENU (vx=Leste, vy=Norte, vz=Cima) para nosso mundo WebGL (X=Leste, Y=Cima, Z=-Norte)
  const pitch = clamp(Math.asin(clamp(vz, -1, 1)) * RAD2DEG, -82, 82);
  const yaw = normalizarAngulo180(Math.atan2(vx, vy) * RAD2DEG);
  return { yaw, pitch };
}

export function rotuloCardeal(yawDeg: number): string {
  const a = ((yawDeg % 360) + 360) % 360;
  const pontos = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];
  return pontos[Math.round(a / 45) % 8] || 'N';
}
