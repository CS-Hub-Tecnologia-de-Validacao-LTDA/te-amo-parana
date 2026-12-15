import { DEG2RAD, clamp } from './math3d';
import type { PaisagemSonoraXR } from './types';

/**
 * Motor de Áudio Espacial 3D (Web Audio API + PannerNode HRTF) — Custo R$ 0, 0 KB de MP3.
 * - Buffers de ruído pink/brown cacheados por AudioContext (zero reconstrução síncrona de PCM).
 * - PannerNode único reutilizado para os pios da mata + limpeza de osc/gain em `onended` (0 vazamentos).
 * - Dirty-checking angular (>= 0,05°) no AudioListener + `ctx.suspend()` ao silenciar.
 */
export class AudioEspacialXR {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private nosAtivos: AudioNode[] = [];
  private pannerPios: PannerNode | null = null;
  private bufferPink: AudioBuffer | null = null;
  private bufferBrown: AudioBuffer | null = null;
  private timers: number[] = [];
  private fadeTimer: number | null = null;
  private ativo = false;
  private ativacaoSeq = 0;
  private yawAtual = 0;
  private pitchAtual = 0;
  private ultimoYawAplicado = Number.NaN;
  private ultimoPitchAplicado = Number.NaN;

  public estaAtivo(): boolean {
    return this.ativo;
  }

  public async ativar(paisagem: PaisagemSonoraXR): Promise<boolean> {
    const seq = ++this.ativacaoSeq;
    this.cancelarFadeTimer();
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        this.ctx = new AudioCtx();
        this.bufferPink = null;
        this.bufferBrown = null;
      }
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      if (seq !== this.ativacaoSeq || !this.ctx || this.ctx.state !== 'running') {
        this.ativo = false;
        return false;
      }
      this.limparCenas();
      this.montarCena(paisagem);
      this.ativo = true;
      this.ultimoYawAplicado = Number.NaN;
      this.ultimoPitchAplicado = Number.NaN;
      this.atualizarOrientacao(this.yawAtual, this.pitchAtual, true);
      return true;
    } catch {
      this.ativo = false;
      return false;
    }
  }

  public trocarPaisagem(paisagem: PaisagemSonoraXR): void {
    if (!this.ativo || !this.ctx) return;
    this.cancelarFadeTimer();
    this.limparCenas();
    this.montarCena(paisagem);
    this.ultimoYawAplicado = Number.NaN;
    this.atualizarOrientacao(this.yawAtual, this.pitchAtual, true);
  }

  public desativar(): void {
    this.ativacaoSeq++;
    this.ativo = false;
    this.cancelarFadeTimer();
    if (this.masterGain && this.ctx && this.ctx.state === 'running') {
      const agora = this.ctx.currentTime;
      try {
        this.masterGain.gain.cancelScheduledValues(agora);
        this.masterGain.gain.setTargetAtTime(0.0001, agora, 0.06);
      } catch {
        // silencioso
      }
    }
    this.fadeTimer = window.setTimeout(() => {
      this.fadeTimer = null;
      if (this.ativo) return;
      this.limparCenas();
      if (this.ctx && this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => {});
      }
    }, 240);
  }

  public atualizarOrientacao(yawDeg: number, pitchDeg: number, forcar = false): void {
    this.yawAtual = yawDeg;
    this.pitchAtual = pitchDeg;
    if (!this.ctx || !this.ativo || this.ctx.state !== 'running') return;

    if (
      !forcar &&
      Math.abs(yawDeg - this.ultimoYawAplicado) < 0.05 &&
      Math.abs(pitchDeg - this.ultimoPitchAplicado) < 0.05
    ) {
      return;
    }
    this.ultimoYawAplicado = yawDeg;
    this.ultimoPitchAplicado = pitchDeg;

    const listener = this.ctx.listener;
    const y = yawDeg * DEG2RAD;
    const p = clamp(pitchDeg, -85, 85) * DEG2RAD;
    const fx = Math.sin(y) * Math.cos(p);
    const fy = Math.sin(p);
    const fz = -Math.cos(y) * Math.cos(p);

    const ux = -Math.sin(y) * Math.sin(p);
    const uy = Math.cos(p);
    const uz = Math.cos(y) * Math.sin(p);

    try {
      if (listener.forwardX && typeof listener.forwardX.setTargetAtTime === 'function') {
        const t = this.ctx.currentTime;
        listener.forwardX.setTargetAtTime(fx, t, 0.04);
        listener.forwardY.setTargetAtTime(fy, t, 0.04);
        listener.forwardZ.setTargetAtTime(fz, t, 0.04);
        listener.upX.setTargetAtTime(ux, t, 0.04);
        listener.upY.setTargetAtTime(uy, t, 0.04);
        listener.upZ.setTargetAtTime(uz, t, 0.04);
      } else if (typeof listener.setOrientation === 'function') {
        listener.setOrientation(fx, fy, fz, ux, uy, uz);
      }
    } catch {
      // ignora incompatibilidade pontual de listener
    }
  }

  public destroy(): void {
    this.ativacaoSeq++;
    this.ativo = false;
    this.cancelarFadeTimer();
    this.limparCenas();
    this.bufferPink = null;
    this.bufferBrown = null;
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this.masterGain = null;
  }

  private cancelarFadeTimer(): void {
    if (this.fadeTimer !== null) {
      window.clearTimeout(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  private limparCenas(): void {
    for (const id of this.timers) window.clearInterval(id);
    this.timers = [];
    for (const n of this.nosAtivos) {
      try {
        if ('stop' in n && typeof (n as AudioScheduledSourceNode).stop === 'function') {
          (n as AudioScheduledSourceNode).stop();
        }
      } catch {
        // já parado
      }
      try {
        n.disconnect();
      } catch {
        // já desconectado
      }
    }
    this.nosAtivos = [];
    this.pannerPios = null;
    this.masterGain = null;
  }

  private obterBufferRuido(ctx: AudioContext, tipo: 'pink' | 'brown'): AudioBuffer {
    if (tipo === 'pink' && this.bufferPink) return this.bufferPink;
    if (tipo === 'brown' && this.bufferBrown) return this.bufferBrown;

    const duracaoSeg = 4;
    const len = Math.floor(ctx.sampleRate * duracaoSeg);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);

    if (tipo === 'brown') {
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = clamp(last * 3.2, -1, 1);
      }
      this.bufferBrown = buf;
    } else {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        data[i] = clamp((b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.06, -1, 1);
        b6 = w * 0.115926;
      }
      this.bufferPink = buf;
    }
    return buf;
  }

  private definirPosicaoPanner(panner: PannerNode, x: number, y: number, z: number): void {
    if (panner.positionX) {
      panner.positionX.value = x;
      panner.positionY.value = y;
      panner.positionZ.value = z;
    } else {
      panner.setPosition(x, y, z);
    }
  }

  private criarPanner(ctx: AudioContext, x: number, y: number, z: number): PannerNode {
    const panner = ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 2;
    panner.maxDistance = 30;
    panner.rolloffFactor = 0.8;
    this.definirPosicaoPanner(panner, x, y, z);
    this.nosAtivos.push(panner);
    return panner;
  }

  private conectarCamadaRuido(
    ctx: AudioContext,
    destino: AudioNode,
    opts: {
      tipo: 'pink' | 'brown';
      filtroTipo: BiquadFilterType;
      freq: number;
      q: number;
      ganho: number;
      pos: [number, number, number];
      lfoHz?: number;
      lfoProfundidade?: number;
    },
  ): void {
    const src = ctx.createBufferSource();
    const buf = this.obterBufferRuido(ctx, opts.tipo);
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = opts.filtroTipo;
    filter.frequency.value = opts.freq;
    filter.Q.value = opts.q;

    const gain = ctx.createGain();
    gain.gain.value = opts.ganho;

    const panner = this.criarPanner(ctx, opts.pos[0], opts.pos[1], opts.pos[2]);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(panner);
    panner.connect(destino);

    if (opts.lfoHz && opts.lfoProfundidade) {
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = opts.lfoHz;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = opts.lfoProfundidade;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      lfo.start();
      this.nosAtivos.push(lfo, lfoGain);
    }

    // Offset aleatório evita fase idêntica entre camadas que compartilham o mesmo buffer
    src.start(0, Math.random() * Math.max(0.1, buf.duration - 0.2));
    this.nosAtivos.push(src, filter, gain);
  }

  private montarCena(paisagem: PaisagemSonoraXR): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 0.65);
    master.connect(ctx.destination);
    this.masterGain = master;
    this.nosAtivos.push(master);

    if (paisagem === 'cachoeira') {
      this.conectarCamadaRuido(ctx, master, {
        tipo: 'brown', filtroTipo: 'lowpass', freq: 380, q: 0.7, ganho: 0.72,
        pos: [0, -0.5, -4.2], lfoHz: 0.22, lfoProfundidade: 0.08,
      });
      this.conectarCamadaRuido(ctx, master, {
        tipo: 'pink', filtroTipo: 'bandpass', freq: 1450, q: 0.5, ganho: 0.26, pos: [-3.2, 0.4, -2.6],
      });
      this.conectarCamadaRuido(ctx, master, {
        tipo: 'pink', filtroTipo: 'bandpass', freq: 1750, q: 0.5, ganho: 0.22, pos: [3.2, 0.4, -2.6],
      });
      return;
    }

    if (paisagem === 'litoral') {
      this.conectarCamadaRuido(ctx, master, {
        tipo: 'brown', filtroTipo: 'lowpass', freq: 340, q: 0.8, ganho: 0.46,
        pos: [0, -1, -4.5], lfoHz: 0.14, lfoProfundidade: 0.22,
      });
      this.conectarCamadaRuido(ctx, master, {
        tipo: 'pink', filtroTipo: 'bandpass', freq: 920, q: 0.9, ganho: 0.18,
        pos: [2.8, 0.8, -3.0], lfoHz: 0.14, lfoProfundidade: 0.09,
      });
      return;
    }

    if (paisagem === 'mata') {
      this.conectarCamadaRuido(ctx, master, {
        tipo: 'pink', filtroTipo: 'bandpass', freq: 520, q: 1.1, ganho: 0.28,
        pos: [-2.5, 2.5, -3.0], lfoHz: 0.18, lfoProfundidade: 0.12,
      });
      this.conectarCamadaRuido(ctx, master, {
        tipo: 'brown', filtroTipo: 'lowpass', freq: 260, q: 0.7, ganho: 0.22, pos: [2.8, 1.8, 2.2],
      });
      this.agendarPiosMata(ctx, master);
      return;
    }

    if (paisagem === 'campos') {
      this.conectarCamadaRuido(ctx, master, {
        tipo: 'pink', filtroTipo: 'bandpass', freq: 430, q: 1.4, ganho: 0.34,
        pos: [-3.5, 1.2, -2.5], lfoHz: 0.12, lfoProfundidade: 0.16,
      });
      this.conectarCamadaRuido(ctx, master, {
        tipo: 'brown', filtroTipo: 'lowpass', freq: 240, q: 0.7, ganho: 0.26,
        pos: [3.2, 0.6, 2.8], lfoHz: 0.09, lfoProfundidade: 0.1,
      });
      return;
    }

    this.conectarCamadaRuido(ctx, master, {
      tipo: 'brown', filtroTipo: 'lowpass', freq: 220, q: 0.6, ganho: 0.24,
      pos: [0, 0.8, -3.5], lfoHz: 0.11, lfoProfundidade: 0.06,
    });
    this.conectarCamadaRuido(ctx, master, {
      tipo: 'pink', filtroTipo: 'bandpass', freq: 640, q: 1.3, ganho: 0.1, pos: [2.4, 1.4, 2.4],
    });
  }

  private agendarPiosMata(ctx: AudioContext, destino: AudioNode): void {
    // Reutiliza 1 único PannerNode HRTF (0 vazamento de convolvers na thread de áudio!)
    const panner = this.criarPanner(ctx, 2.5, 3.2, -3.0);
    panner.connect(destino);
    this.pannerPios = panner;

    const notas = [1760, 2093, 2349, 2637];
    const id = window.setInterval(() => {
      if (!this.ativo || ctx.state !== 'running' || !this.pannerPios) return;
      if (Math.random() > 0.55) return;
      try {
        const agora = ctx.currentTime;
        const ang = Math.random() * Math.PI * 2;
        this.definirPosicaoPanner(this.pannerPios, Math.cos(ang) * 4.2, 2.8 + Math.random() * 1.5, Math.sin(ang) * 4.2);

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const base = notas[Math.floor(Math.random() * notas.length)] || 2093;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base, agora);
        osc.frequency.exponentialRampToValueAtTime(base * 1.16, agora + 0.09);
        osc.frequency.exponentialRampToValueAtTime(base * 0.94, agora + 0.19);

        gain.gain.setValueAtTime(0.0001, agora);
        gain.gain.linearRampToValueAtTime(0.045, agora + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, agora + 0.22);

        osc.connect(gain);
        gain.connect(this.pannerPios);
        osc.onended = () => {
          try {
            osc.disconnect();
            gain.disconnect();
          } catch {
            // já desconectado
          }
        };
        osc.start(agora);
        osc.stop(agora + 0.24);
      } catch {
        // silencioso
      }
    }, 2800);
    this.timers.push(id);
  }
}
