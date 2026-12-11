import '../styles/xr.css';
import { ATRATIVOS_POR_ID } from '../data/catalogo';
import { escapeHtml, safeHttpsUrl } from '../lib/html';
import { uiIconSvg } from '../lib/icones';
import type { Atrativo } from '../types';
import { AudioEspacialXR } from './audioEspacial';
import { obterPilotosXR, resolverPontoXR } from './catalogoXR';
import { clamp, deviceOrientationToYawPitch, normalizarAngulo180, rotuloCardeal } from './math3d';
import { type HotspotProjetadoTela, RendererWebGLXR } from './rendererWebGL';
import type { HotspotXR, PontoXR, VistaXR } from './types';

interface WakeLockSentinelLike {
  release(): Promise<void>;
}

const ROTULO_PROVEDOR: Record<VistaXR['provedor'], string> = {
  wikimedia: '360° Real · Wikimedia Commons',
  panoramax: '360° Real · Panoramax Aberto',
  mapillary: '360° Real · Mapillary Aberto',
  'autoral-r2': '360° Autoral · Cloudflare R2',
  'galeria-3d': 'Câmara Panorâmica 3D · Acervo Livre',
};

const ROTULO_PAISAGEM: Record<VistaXR['paisagemSonora'], string> = {
  cachoeira: 'Cachoeira e névoa 3D',
  litoral: 'Maré e brisa costeira 3D',
  mata: 'Mata de araucárias 3D',
  campos: 'Vento dos Campos Gerais 3D',
  patrimonio: 'Ambiência histórica 3D',
  urbano: 'Ambiência de praça 3D',
};

/**
 * Modal interativo XR / 360° / Cardboard / WebXR (`<dialog>` Top Layer).
 * 100% lazy-loaded (0 B no bundle inicial) com acessibilidade completa, teclado,
 * retorno de foco, áudio espacial HRTF e fallback 2D caso WebGL esteja desligado.
 */
export class XrModal {
  private dialog: HTMLDialogElement;
  private onToast: (msg: string) => void;
  private onTrocarAtrativoNoMapa?: (atrativoId: string) => void;

  private renderer: RendererWebGLXR | null = null;
  private audio = new AudioEspacialXR();

  private atrativoAtual: Atrativo | null = null;
  private pontoAtual: PontoXR | null = null;
  private vistaAtual: VistaXR | null = null;
  private hotspotAtivo: HotspotXR | null = null;

  private modoCardboard = false;
  private giroscopioAtivo = false;
  private giroYawBase: number | null = null;
  private camYawBase = 0;
  private webxrDisponivel = false;
  private emSessaoWebXR = false;
  private wakeLock: WakeLockSentinelLike | null = null;
  private elementoRetornoFoco: HTMLElement | null = null;

  // Referências DOM da instância aberta
  private canvasEl: HTMLCanvasElement | null = null;
  private hotspotsLayerEl: HTMLElement | null = null;
  private hotspotCardSlotEl: HTMLElement | null = null;
  private statusEl: HTMLElement | null = null;
  private bussolaEl: HTMLElement | null = null;
  private creditoEl: HTMLElement | null = null;
  private reticleEsqEl: SVGCircleElement | null = null;
  private reticleDirEl: SVGCircleElement | null = null;
  private hotspotNodes = new Map<string, HTMLButtonElement>();

  // Eventos para desmontagem limpa
  private arrastando = false;
  private ptrX = 0;
  private ptrY = 0;
  private pinchDist = 0;
  private orientacaoHandler: ((ev: DeviceOrientationEvent) => void) | null = null;
  private keydownHandler: ((ev: KeyboardEvent) => void) | null = null;
  private resizeHandler: (() => void) | null = null;
  private closeHandler: (() => void) | null = null;

  constructor(
    dialog: HTMLDialogElement,
    onToast: (msg: string) => void,
    onTrocarAtrativoNoMapa?: (atrativoId: string) => void,
  ) {
    this.dialog = dialog;
    this.onToast = onToast;
    this.onTrocarAtrativoNoMapa = onTrocarAtrativoNoMapa;
  }

  public async abrir(atrativo: Atrativo): Promise<void> {
    if (document.activeElement instanceof HTMLElement) {
      this.elementoRetornoFoco = document.activeElement;
    }

    this.encerrarRecursosAtivos();
    this.atrativoAtual = atrativo;
    this.pontoAtual = resolverPontoXR(atrativo);
    this.vistaAtual = this.pontoAtual.vistas[0] || null;
    this.hotspotAtivo = null;
    this.modoCardboard = false;
    this.giroscopioAtivo = false;

    this.renderEstrutura();
    if (!this.dialog.open) {
      this.dialog.showModal();
    }

    this.vincularEventosGlobais();

    // Detecta suporte WebXR nativo (Meta Quest, Pico, Apple Vision Pro) de forma assíncrona
    void RendererWebGLXR.suportaWebXR().then((ok) => {
      this.webxrDisponivel = ok;
      const btnVr = this.dialog.querySelector<HTMLButtonElement>('#btn-xr-webxr');
      if (btnVr) btnVr.hidden = !ok;
    });

    if (this.canvasEl && this.vistaAtual) {
      this.renderer = new RendererWebGLXR(this.canvasEl, {
        onStatusCarregamento: (estado, detalhe) => this.atualizarStatus(estado, detalhe),
        onCameraAtualizada: (yaw, pitch, _fov, hotspotsTela, _gazeAlvoId, gazeProg) => {
          this.audio.atualizarOrientacao(yaw, pitch);
          this.atualizarHudFrame(yaw, hotspotsTela, gazeProg);
        },
        onGazeAtivarHotspot: (hs) => this.ativarHotspot(hs, true),
        onSessaoWebXRMudou: (ativa) => {
          this.emSessaoWebXR = ativa;
          const btnVr = this.dialog.querySelector<HTMLButtonElement>('#btn-xr-webxr');
          if (btnVr) btnVr.textContent = ativa ? 'Sair de VR' : 'Entrar em VR';
        },
      });

      if (this.renderer.temWebGL()) {
        await this.renderer.carregarVista(this.vistaAtual);
      } else {
        this.montarFallbackSemWebGL(this.vistaAtual);
      }
    }

    window.requestAnimationFrame(() => {
      this.dialog.querySelector<HTMLButtonElement>('#btn-xr-fechar')?.focus({ preventScroll: true });
    });
  }

  public fechar(): void {
    this.encerrarRecursosAtivos();
    if (this.dialog.open) {
      this.dialog.close();
    }
    this.restaurarFoco();
  }

  private restaurarFoco(): void {
    const dest = this.elementoRetornoFoco;
    this.elementoRetornoFoco = null;
    if (dest && dest.isConnected && !dest.closest('[inert]')) {
      dest.focus();
    }
  }

  private renderEstrutura(): void {
    const atr = this.atrativoAtual;
    const ponto = this.pontoAtual;
    const vista = this.vistaAtual;
    if (!atr || !ponto || !vista) return;

    const pilotos = obterPilotosXR();
    const temGiro = typeof window !== 'undefined' && 'DeviceOrientationEvent' in window;
    const multiVistas = ponto.vistas.length > 1;

    this.dialog.innerHTML = `
      <div class="xr-shell" id="xr-shell" data-cardboard="false">
        <div class="xr-palco" id="xr-palco">
          <canvas class="xr-canvas" id="xr-canvas" aria-label="Visualizador imersivo 360° e 3D de ${escapeHtml(atr.nome)}"></canvas>
          <div class="xr-fallback-2d" id="xr-fallback-2d" hidden></div>

          <!-- Divisor óptico + retículos duplos do Modo Cardboard (Nível 2) -->
          <div class="xr-cardboard-overlay" id="xr-cardboard-overlay" aria-hidden="true">
            <div class="xr-cardboard-divisor"></div>
            <div class="xr-reticle xr-reticle-esq">
              <svg viewBox="0 0 40 40" width="36" height="36">
                <circle class="xr-reticle-base" cx="20" cy="20" r="14" />
                <circle class="xr-reticle-prog" id="xr-reticle-prog-esq" cx="20" cy="20" r="14" />
                <circle class="xr-reticle-ponto" cx="20" cy="20" r="2.5" />
              </svg>
            </div>
            <div class="xr-reticle xr-reticle-dir">
              <svg viewBox="0 0 40 40" width="36" height="36">
                <circle class="xr-reticle-base" cx="20" cy="20" r="14" />
                <circle class="xr-reticle-prog" id="xr-reticle-prog-dir" cx="20" cy="20" r="14" />
                <circle class="xr-reticle-ponto" cx="20" cy="20" r="2.5" />
              </svg>
            </div>
          </div>

          <!-- Camada de hotspots projetados em 3D -->
          <div class="xr-hotspots-layer" id="xr-hotspots-layer" aria-label="Pontos informativos da cena 360°"></div>

          <!-- Cartão de detalhe do hotspot selecionado (ou ativado por olhar 1,5s no Cardboard) -->
          <div class="xr-hotspot-card-slot" id="xr-hotspot-card-slot" aria-live="polite"></div>

          <!-- Status de carregamento / fallback -->
          <div class="xr-status-pill" id="xr-status-pill" role="status" aria-live="polite" hidden></div>
        </div>

        <!-- Barra superior editorial -->
        <header class="xr-topbar">
          <div class="xr-identidade">
            <span class="xr-badge-modo" id="xr-badge-modo">${escapeHtml(ROTULO_PROVEDOR[vista.provedor])}</span>
            <h2 class="xr-titulo" id="xr-titulo">${escapeHtml(atr.nome)}</h2>
            <p class="xr-subtitulo" id="xr-subtitulo">${escapeHtml(this.formatarSubtituloVista(atr, vista))}</p>
          </div>

          <div class="xr-controles" role="toolbar" aria-label="Controles de imersão XR">
            <button
              type="button"
              class="xr-btn"
              id="btn-xr-audio"
              aria-pressed="false"
              title="Ativar ou silenciar áudio espacial 3D (${escapeHtml(ROTULO_PAISAGEM[vista.paisagemSonora])})"
            >
              <span class="xr-btn-ico" aria-hidden="true">${uiIconSvg('audio', 15)}</span>
              <span>Som 3D</span>
            </button>

            ${
              temGiro
                ? `<button
                    type="button"
                    class="xr-btn"
                    id="btn-xr-giro"
                    aria-pressed="false"
                    title="Usar giroscópio do celular para olhar ao redor"
                  >
                    <span class="xr-btn-ico" aria-hidden="true">${uiIconSvg('compass', 15)}</span>
                    <span>Giroscópio</span>
                  </button>`
                : ''
            }

            <button
              type="button"
              class="xr-btn xr-btn-cardboard"
              id="btn-xr-cardboard"
              aria-pressed="false"
              title="Modo Óculos de Celular (tela dividida estereoscópica + seleção por olhar de 1,5 s)"
            >
              <span class="xr-btn-ico" aria-hidden="true">${uiIconSvg('vr360', 15)}</span>
              <span>Modo Óculos</span>
            </button>

            <button
              type="button"
              class="xr-btn xr-btn-vr-destaque"
              id="btn-xr-webxr"
              ${this.webxrDisponivel ? '' : 'hidden'}
              title="Entrar em Realidade Virtual estereoscópica 6DoF (Meta Quest, Pico, Vision Pro)"
            >
              Entrar em VR
            </button>

            <button
              type="button"
              class="xr-btn xr-btn-fechar"
              id="btn-xr-fechar"
              aria-label="Fechar visualizador 360° e VR"
            >
              ${uiIconSvg('close', 16)}
              <span class="xr-fechar-txt">Fechar</span>
            </button>
          </div>
        </header>

        <!-- Barra inferior: seletor de pilotos/vistas, zoom, bússola e créditos abertos TASL -->
        <footer class="xr-bottombar">
          <div class="xr-nav-row">
            <div class="xr-pilotos" role="navigation" aria-label="Destinos piloto em 360° e Mirante 3D">
              <span class="xr-pilotos-label">Explorar no PR:</span>
              ${pilotos
                .map(
                  (p) => `
                  <button
                    type="button"
                    class="xr-piloto-pill ${p.atrativoId === atr.id ? 'is-active' : ''}"
                    data-xr-destino="${escapeHtml(p.atrativoId)}"
                  >
                    ${p.eh360Real ? '<span class="xr-dot-360" aria-hidden="true"></span>' : ''}
                    ${escapeHtml(p.rotulo)}
                  </button>`,
                )
                .join('')}
            </div>

            <div class="xr-vistas-troca" id="xr-vistas-troca" role="group" aria-label="Alternar vista deste local" ${multiVistas ? '' : 'hidden'}>
              ${
                multiVistas
                  ? ponto.vistas
                      .map(
                        (v) => `
                        <button
                          type="button"
                          class="xr-vista-pill ${v.id === vista.id ? 'is-active' : ''}"
                          data-xr-vista="${escapeHtml(v.id)}"
                        >
                          ${escapeHtml(v.formato === 'equirectangular' ? 'Esfera 360°' : 'Mirante 3D')}
                        </button>`,
                      )
                      .join('')
                  : ''
              }
            </div>

            <div class="xr-camera-tools" role="group" aria-label="Controles de câmera e zoom">
              <span class="xr-bussola mono-inline" id="xr-bussola" title="Direção da câmera">N · 0°</span>
              <button type="button" class="xr-mini-btn" id="btn-xr-zoom-in" aria-label="Aproximar (zoom +)" title="Aproximar">+</button>
              <button type="button" class="xr-mini-btn" id="btn-xr-zoom-out" aria-label="Afastar (zoom -)" title="Afastar">−</button>
              <button type="button" class="xr-mini-btn" id="btn-xr-reset" aria-label="Recentralizar câmera" title="Recentralizar">⟲</button>
            </div>
          </div>

          <div class="xr-credito-bar" id="xr-credito-bar"></div>
        </footer>
      </div>
    `;

    this.canvasEl = this.dialog.querySelector<HTMLCanvasElement>('#xr-canvas');
    this.hotspotsLayerEl = this.dialog.querySelector<HTMLElement>('#xr-hotspots-layer');
    this.hotspotCardSlotEl = this.dialog.querySelector<HTMLElement>('#xr-hotspot-card-slot');
    this.statusEl = this.dialog.querySelector<HTMLElement>('#xr-status-pill');
    this.bussolaEl = this.dialog.querySelector<HTMLElement>('#xr-bussola');
    this.creditoEl = this.dialog.querySelector<HTMLElement>('#xr-credito-bar');
    this.reticleEsqEl = this.dialog.querySelector<SVGCircleElement>('#xr-reticle-prog-esq');
    this.reticleDirEl = this.dialog.querySelector<SVGCircleElement>('#xr-reticle-prog-dir');

    this.hotspotNodes.clear();
    this.atualizarCreditoBar(vista);
    this.vincularEventosToolbar();
    this.vincularEventosPalco();
  }

  private atualizarCreditoBar(vista: VistaXR): void {
    if (!this.creditoEl) return;
    const dicaInteracao =
      'Arraste ou use as setas do teclado para girar 360° · +/- para zoom · Esc para sair.';

    if (vista.credito) {
      const c = vista.credito;
      const licUrl = safeHttpsUrl(c.licencaUrl);
      const origUrl = safeHttpsUrl(c.origemUrl);
      this.creditoEl.innerHTML = `
        <span class="xr-credito-texto">
          <strong>Crédito 360°:</strong> ${escapeHtml(c.autor)}${c.dataCaptura ? ` (${escapeHtml(c.dataCaptura)})` : ''} ·
          ${licUrl ? `<a href="${escapeHtml(licUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.licenca)}</a>` : escapeHtml(c.licenca)}
          ${origUrl ? ` · <a href="${escapeHtml(origUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.origemLabel)} ${uiIconSvg('external', 11)}</a>` : ''}
        </span>
        <span class="xr-dica-teclado">${dicaInteracao}</span>
      `;
      return;
    }

    const paineis = vista.paineisGaleria || [];
    const autores = [...new Set(paineis.map((p) => p.autor))].slice(0, 3).join(', ');
    this.creditoEl.innerHTML = `
      <span class="xr-credito-texto">
        <strong>Acervo aberto local (${paineis.length} painéis 3D):</strong>
        ${autores ? `${escapeHtml(autores)}${paineis.length > 3 ? ' e colaboradores' : ''}` : 'Acervo Te Amo Paraná'} ·
        Licenças livres (CC BY / CC BY-SA / DP) · Custo recorrente R$ 0
      </span>
      <span class="xr-dica-teclado">${dicaInteracao}</span>
    `;
  }

  private atualizarStatus(estado: 'carregando' | 'pronto' | 'fallback-galeria' | 'erro', detalhe?: string): void {
    if (!this.statusEl) return;
    if (estado === 'pronto') {
      this.statusEl.hidden = true;
      this.statusEl.textContent = '';
      return;
    }
    this.statusEl.hidden = false;
    this.statusEl.dataset.estado = estado;
    this.statusEl.textContent =
      detalhe || (estado === 'carregando' ? 'Carregando cena imersiva…' : 'Aviso do visualizador XR');

    if (estado === 'fallback-galeria') {
      const badge = this.dialog.querySelector<HTMLElement>('#xr-badge-modo');
      if (badge) badge.textContent = 'Câmara Panorâmica 3D · Fallback Local';
      window.setTimeout(() => {
        if (this.statusEl && this.statusEl.dataset.estado === 'fallback-galeria') {
          this.statusEl.hidden = true;
        }
      }, 4800);
    }
  }

  private atualizarHudFrame(yaw: number, hotspotsTela: HotspotProjetadoTela[], gazeProgresso: number): void {
    if (this.bussolaEl) {
      const deg = Math.round(((yaw % 360) + 360) % 360);
      this.bussolaEl.textContent = `${rotuloCardeal(deg)} · ${deg}°`;
    }

    // Atualiza anel radial do retículo Cardboard (circunferência 2*pi*14 ≈ 87.96)
    const circ = 87.96;
    const offset = circ * (1 - clamp(gazeProgresso, 0, 1));
    if (this.reticleEsqEl) this.reticleEsqEl.style.strokeDashoffset = offset.toFixed(1);
    if (this.reticleDirEl) this.reticleDirEl.style.strokeDashoffset = offset.toFixed(1);

    if (!this.hotspotsLayerEl) return;
    const chavesVivas = new Set<string>();

    for (const item of hotspotsTela) {
      const key = `${item.olho}:${item.hotspot.id}`;
      chavesVivas.add(key);
      let btn = this.hotspotNodes.get(key);
      if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'xr-hotspot-pin';
        if (item.hotspot.destinoAtrativoId || item.hotspot.destinoVistaId) {
          btn.classList.add('is-portal');
        }
        btn.innerHTML = `
          <span class="xr-hotspot-dot" aria-hidden="true"></span>
          <span class="xr-hotspot-label">${escapeHtml(item.hotspot.titulo)}</span>
        `;
        btn.setAttribute('aria-label', `Ponto informativo: ${item.hotspot.titulo}`);
        btn.addEventListener('pointerenter', () => {
          this.renderer?.pausarAutoDrift();
        });
        btn.addEventListener('focus', () => {
          this.renderer?.pausarAutoDrift();
        });
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          this.renderer?.pausarAutoDrift();
          this.ativarHotspot(item.hotspot, false);
        });
        this.hotspotsLayerEl.appendChild(btn);
        this.hotspotNodes.set(key, btn);
      }

      if (!item.visivel) {
        btn.hidden = true;
        continue;
      }
      btn.hidden = false;
      btn.style.transform = `translate3d(${item.x.toFixed(1)}px, ${item.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      btn.classList.toggle('is-gaze', item.dwellProgresso > 0.02);
      btn.classList.toggle('is-ativo', this.hotspotAtivo?.id === item.hotspot.id);
    }

    for (const [k, node] of this.hotspotNodes.entries()) {
      if (!chavesVivas.has(k)) {
        node.remove();
        this.hotspotNodes.delete(k);
      }
    }
  }

  private ativarHotspot(hs: HotspotXR, porGaze: boolean): void {
    // Se for um portal direto acionado por olhar no Cardboard ou se o usuário já clicou no cartão, navega
    if (porGaze && hs.destinoAtrativoId) {
      const alvo = ATRATIVOS_POR_ID.get(hs.destinoAtrativoId);
      if (alvo) {
        void this.trocarParaAtrativo(alvo);
        return;
      }
    }
    if (porGaze && hs.destinoVistaId) {
      void this.trocarVista(hs.destinoVistaId);
      return;
    }

    this.hotspotAtivo = hs;
    this.renderHotspotCard();
  }

  private renderHotspotCard(): void {
    if (!this.hotspotCardSlotEl) return;
    const hs = this.hotspotAtivo;
    if (!hs) {
      this.hotspotCardSlotEl.innerHTML = '';
      return;
    }

    const meta = [hs.direcaoCardeal, hs.distanciaTexto].filter(Boolean).join(' · ');
    const temSaltoAtr = Boolean(hs.destinoAtrativoId && ATRATIVOS_POR_ID.has(hs.destinoAtrativoId));
    const temSaltoVista = Boolean(hs.destinoVistaId);

    const cardMarkup = `
      <article class="xr-hotspot-card" role="region" aria-label="${escapeHtml(hs.titulo)}">
        <div class="xr-hotspot-card-head">
          <div>
            ${meta ? `<span class="xr-hotspot-meta">${escapeHtml(meta)}</span>` : ''}
            <h3>${escapeHtml(hs.titulo)}</h3>
          </div>
          <button type="button" class="xr-hotspot-close" data-fechar-hotspot aria-label="Fechar informação">
            ${uiIconSvg('close', 14)}
          </button>
        </div>
        <p>${escapeHtml(hs.texto)}</p>
        ${
          temSaltoAtr
            ? `<button type="button" class="xr-hotspot-acao" data-ir-atrativo="${escapeHtml(hs.destinoAtrativoId!)}">
                Ir agora para este ponto XR ${uiIconSvg('arrowRight', 13)}
              </button>`
            : temSaltoVista
              ? `<button type="button" class="xr-hotspot-acao" data-ir-vista="${escapeHtml(hs.destinoVistaId!)}">
                  Alternar vista agora ${uiIconSvg('arrowRight', 13)}
                </button>`
              : ''
        }
      </article>
    `;

    // No Modo Cardboard, espelha o cartão nos dois olhos para leitura confortável dentro do visor!
    this.hotspotCardSlotEl.innerHTML = this.modoCardboard
      ? `<div class="xr-hotspot-stereo-wrap"><div class="xr-hotspot-eye">${cardMarkup}</div><div class="xr-hotspot-eye">${cardMarkup}</div></div>`
      : cardMarkup;

    this.hotspotCardSlotEl.querySelectorAll('[data-fechar-hotspot]').forEach((b) => {
      b.addEventListener('click', () => {
        this.hotspotAtivo = null;
        this.renderHotspotCard();
      });
    });

    this.hotspotCardSlotEl.querySelectorAll<HTMLButtonElement>('[data-ir-atrativo]').forEach((b) => {
      b.addEventListener('click', () => {
        const dest = ATRATIVOS_POR_ID.get(b.dataset.irAtrativo || '');
        if (dest) void this.trocarParaAtrativo(dest);
      });
    });

    this.hotspotCardSlotEl.querySelectorAll<HTMLButtonElement>('[data-ir-vista]').forEach((b) => {
      b.addEventListener('click', () => {
        if (b.dataset.irVista) void this.trocarVista(b.dataset.irVista);
      });
    });
  }

  private async trocarParaAtrativo(novo: Atrativo): Promise<void> {
    this.atrativoAtual = novo;
    this.pontoAtual = resolverPontoXR(novo);
    this.vistaAtual = this.pontoAtual.vistas[0] || null;
    this.hotspotAtivo = null;
    this.renderHotspotCard();
    this.hotspotNodes.forEach((n) => n.remove());
    this.hotspotNodes.clear();

    if (this.onTrocarAtrativoNoMapa) {
      this.onTrocarAtrativoNoMapa(novo.id);
    }

    const vista = this.vistaAtual;
    if (!vista) return;

    this.atualizarCabecalhoEControles(novo, vista);
    if (this.audio.estaAtivo()) {
      this.audio.trocarPaisagem(vista.paisagemSonora);
    }
    if (this.renderer && this.renderer.temWebGL()) {
      await this.renderer.carregarVista(vista);
    } else {
      this.montarFallbackSemWebGL(vista);
    }
  }

  private async trocarVista(vistaId: string): Promise<void> {
    if (!this.pontoAtual || !this.atrativoAtual) return;
    const nova = this.pontoAtual.vistas.find((v) => v.id === vistaId);
    if (!nova) return;
    this.vistaAtual = nova;
    this.hotspotAtivo = null;
    this.renderHotspotCard();
    this.hotspotNodes.forEach((n) => n.remove());
    this.hotspotNodes.clear();
    this.atualizarCabecalhoEControles(this.atrativoAtual, nova);
    if (this.audio.estaAtivo()) {
      this.audio.trocarPaisagem(nova.paisagemSonora);
    }
    if (this.renderer && this.renderer.temWebGL()) {
      await this.renderer.carregarVista(nova);
    } else {
      this.montarFallbackSemWebGL(nova);
    }
  }

  private formatarSubtituloVista(atr: Atrativo, vista: VistaXR): string {
    return vista.titulo.toLowerCase().includes(atr.cidade.toLowerCase())
      ? vista.titulo
      : `${vista.titulo} · ${atr.cidade}`;
  }

  private atualizarCabecalhoEControles(atr: Atrativo, vista: VistaXR): void {
    const badge = this.dialog.querySelector<HTMLElement>('#xr-badge-modo');
    const tit = this.dialog.querySelector<HTMLElement>('#xr-titulo');
    const sub = this.dialog.querySelector<HTMLElement>('#xr-subtitulo');
    if (badge) badge.textContent = ROTULO_PROVEDOR[vista.provedor];
    if (tit) tit.textContent = atr.nome;
    if (sub) sub.textContent = this.formatarSubtituloVista(atr, vista);
    this.atualizarCreditoBar(vista);

    const vistasSlot = this.dialog.querySelector<HTMLElement>('#xr-vistas-troca');
    if (vistasSlot && this.pontoAtual) {
      const multi = this.pontoAtual.vistas.length > 1;
      vistasSlot.hidden = !multi;
      vistasSlot.innerHTML = multi
        ? this.pontoAtual.vistas
            .map(
              (v) => `
              <button
                type="button"
                class="xr-vista-pill ${v.id === vista.id ? 'is-active' : ''}"
                data-xr-vista="${escapeHtml(v.id)}"
              >
                ${escapeHtml(v.formato === 'equirectangular' ? 'Esfera 360°' : 'Mirante 3D')}
              </button>`,
            )
            .join('')
        : '';
      vistasSlot.querySelectorAll<HTMLButtonElement>('[data-xr-vista]').forEach((b) => {
        b.addEventListener('click', () => {
          if (b.dataset.xrVista && b.dataset.xrVista !== this.vistaAtual?.id) {
            void this.trocarVista(b.dataset.xrVista);
          }
        });
      });
    }

    this.dialog.querySelectorAll<HTMLButtonElement>('[data-xr-destino]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.xrDestino === atr.id);
    });
  }

  private vincularEventosToolbar(): void {
    this.dialog.querySelector('#btn-xr-fechar')?.addEventListener('click', () => this.fechar());

    const btnAudio = this.dialog.querySelector<HTMLButtonElement>('#btn-xr-audio');
    btnAudio?.addEventListener('click', async () => {
      if (!this.vistaAtual) return;
      if (this.audio.estaAtivo()) {
        this.audio.desativar();
        btnAudio.setAttribute('aria-pressed', 'false');
        btnAudio.classList.remove('is-active');
      } else {
        const ok = await this.audio.ativar(this.vistaAtual.paisagemSonora);
        btnAudio.setAttribute('aria-pressed', String(ok));
        btnAudio.classList.toggle('is-active', ok);
        if (ok) {
          this.onToast(`Áudio espacial 3D ativado (${ROTULO_PAISAGEM[this.vistaAtual.paisagemSonora]}). Use fones para efeito HRTF.`);
        } else {
          this.onToast('Áudio espacial indisponível neste navegador.');
        }
      }
    });

    const btnGiro = this.dialog.querySelector<HTMLButtonElement>('#btn-xr-giro');
    btnGiro?.addEventListener('click', async () => {
      await this.alternarGiroscopio(btnGiro);
    });

    const btnCardboard = this.dialog.querySelector<HTMLButtonElement>('#btn-xr-cardboard');
    btnCardboard?.addEventListener('click', async () => {
      await this.alternarModoCardboard(btnCardboard);
    });

    const btnWebXR = this.dialog.querySelector<HTMLButtonElement>('#btn-xr-webxr');
    btnWebXR?.addEventListener('click', async () => {
      if (!this.renderer) return;
      if (this.emSessaoWebXR) {
        await this.renderer.sairDeWebXR();
      } else {
        const ok = await this.renderer.entrarEmWebXR();
        if (!ok) {
          this.onToast('Não foi possível iniciar a sessão WebXR neste dispositivo.');
        }
      }
    });

    this.dialog.querySelector('#btn-xr-zoom-in')?.addEventListener('click', () => {
      this.renderer?.aplicarZoomFov(-8);
    });
    this.dialog.querySelector('#btn-xr-zoom-out')?.addEventListener('click', () => {
      this.renderer?.aplicarZoomFov(8);
    });
    this.dialog.querySelector('#btn-xr-reset')?.addEventListener('click', () => {
      if (this.vistaAtual && this.renderer) {
        this.renderer.definirCamera(
          this.vistaAtual.yawInicial ?? 0,
          this.vistaAtual.pitchInicial ?? 2,
          this.vistaAtual.fovInicial ?? 74,
        );
      }
    });

    this.dialog.querySelectorAll<HTMLButtonElement>('[data-xr-destino]').forEach((b) => {
      b.addEventListener('click', () => {
        const dest = ATRATIVOS_POR_ID.get(b.dataset.xrDestino || '');
        if (dest && dest.id !== this.atrativoAtual?.id) {
          void this.trocarParaAtrativo(dest);
        }
      });
    });

    this.dialog.querySelectorAll<HTMLButtonElement>('[data-xr-vista]').forEach((b) => {
      b.addEventListener('click', () => {
        if (b.dataset.xrVista && b.dataset.xrVista !== this.vistaAtual?.id) {
          void this.trocarVista(b.dataset.xrVista);
        }
      });
    });
  }

  private vincularEventosPalco(): void {
    const palco = this.dialog.querySelector<HTMLElement>('#xr-palco');
    if (!palco) return;

    palco.addEventListener('pointerdown', (ev) => {
      if ((ev.target as HTMLElement).closest('button, a, .xr-hotspot-card')) return;
      this.arrastando = true;
      this.ptrX = ev.clientX;
      this.ptrY = ev.clientY;
      palco.classList.add('is-dragging');
      try {
        palco.setPointerCapture(ev.pointerId);
      } catch {
        // silencioso
      }
    });

    palco.addEventListener('pointermove', (ev) => {
      if (!this.arrastando || !this.renderer) return;
      const dx = ev.clientX - this.ptrX;
      const dy = ev.clientY - this.ptrY;
      this.ptrX = ev.clientX;
      this.ptrY = ev.clientY;
      const sens = 0.22 * (this.renderer.obterEstadoCamera().fov / 74);
      this.renderer.aplicarDeltaArraste(-dx * sens, dy * sens);
    });

    const encerrarArraste = (ev: PointerEvent) => {
      if (!this.arrastando) return;
      this.arrastando = false;
      palco.classList.remove('is-dragging');
      try {
        palco.releasePointerCapture(ev.pointerId);
      } catch {
        // silencioso
      }
    };
    palco.addEventListener('pointerup', encerrarArraste);
    palco.addEventListener('pointercancel', encerrarArraste);

    palco.addEventListener(
      'wheel',
      (ev) => {
        if ((ev.target as HTMLElement).closest('.xr-hotspot-card')) return;
        ev.preventDefault();
        this.renderer?.aplicarZoomFov(ev.deltaY > 0 ? 4.5 : -4.5);
      },
      { passive: false },
    );

    // Pinch-to-zoom em telas sensíveis ao toque
    palco.addEventListener(
      'touchstart',
      (ev) => {
        if (ev.touches.length === 2) {
          this.pinchDist = Math.hypot(
            ev.touches[0].clientX - ev.touches[1].clientX,
            ev.touches[0].clientY - ev.touches[1].clientY,
          );
        }
      },
      { passive: true },
    );
    palco.addEventListener(
      'touchmove',
      (ev) => {
        if (ev.touches.length === 2 && this.pinchDist > 0) {
          const novaDist = Math.hypot(
            ev.touches[0].clientX - ev.touches[1].clientX,
            ev.touches[0].clientY - ev.touches[1].clientY,
          );
          const delta = (this.pinchDist - novaDist) * 0.14;
          this.pinchDist = novaDist;
          this.renderer?.aplicarZoomFov(delta);
        }
      },
      { passive: true },
    );
  }

  private async alternarGiroscopio(btn: HTMLButtonElement): Promise<void> {
    if (this.giroscopioAtivo) {
      this.desativarGiroscopio();
      btn.setAttribute('aria-pressed', 'false');
      btn.classList.remove('is-active');
      return;
    }

    // Fluxo explícito de permissão no iOS 13+ (DeviceOrientationEvent.requestPermission)
    const DevOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DevOrient?.requestPermission === 'function') {
      try {
        const perm = await DevOrient.requestPermission();
        if (perm !== 'granted') {
          this.onToast('Permissão de giroscópio recusada. Continue explorando arrastando com o dedo.');
          return;
        }
      } catch {
        this.onToast('Não foi possível solicitar o giroscópio neste navegador.');
        return;
      }
    }

    this.giroYawBase = null;
    this.camYawBase = this.renderer?.obterEstadoCamera().yaw ?? 0;

    let recebeuEvento = false;
    this.orientacaoHandler = (ev: DeviceOrientationEvent) => {
      if (ev.alpha === null || ev.beta === null || ev.gamma === null) return;
      recebeuEvento = true;
      const screenAngle =
        typeof window.screen?.orientation?.angle === 'number'
          ? window.screen.orientation.angle
          : ((window as unknown as { orientation?: number }).orientation ?? 0);
      const { yaw, pitch } = deviceOrientationToYawPitch(ev.alpha, ev.beta, ev.gamma, Number(screenAngle) || 0);
      if (this.giroYawBase === null) {
        this.giroYawBase = yaw;
      }
      const yawRel = normalizarAngulo180(this.camYawBase + (yaw - this.giroYawBase));
      this.renderer?.definirCamera(yawRel, pitch);
    };

    window.addEventListener('deviceorientation', this.orientacaoHandler, true);
    this.giroscopioAtivo = true;
    btn.setAttribute('aria-pressed', 'true');
    btn.classList.add('is-active');

    window.setTimeout(() => {
      if (this.giroscopioAtivo && !recebeuEvento) {
        this.onToast('Sensor de giroscópio indisponível neste aparelho; use mouse, toque ou setas do teclado.');
      }
    }, 1200);
  }

  private desativarGiroscopio(): void {
    this.giroscopioAtivo = false;
    this.giroYawBase = null;
    if (this.orientacaoHandler) {
      window.removeEventListener('deviceorientation', this.orientacaoHandler, true);
      this.orientacaoHandler = null;
    }
  }

  private async alternarModoCardboard(btn: HTMLButtonElement): Promise<void> {
    this.modoCardboard = !this.modoCardboard;
    const shell = this.dialog.querySelector<HTMLElement>('#xr-shell');
    if (shell) shell.dataset.cardboard = String(this.modoCardboard);
    btn.setAttribute('aria-pressed', String(this.modoCardboard));
    btn.classList.toggle('is-active', this.modoCardboard);
    const labelSpan = btn.querySelector('span:last-child');
    if (labelSpan) labelSpan.textContent = this.modoCardboard ? 'Sair de Óculos' : 'Modo Óculos';

    this.renderer?.definirModoCardboard(this.modoCardboard);
    this.renderHotspotCard();

    if (this.modoCardboard) {
      // Solicita tela cheia + Wake Lock de forma segura e opcional
      try {
        if (!document.fullscreenElement && typeof this.dialog.requestFullscreen === 'function') {
          await this.dialog.requestFullscreen();
        }
      } catch {
        // segue normalmente sem fullscreen
      }
      try {
        const wl = (navigator as unknown as { wakeLock?: { request(t: string): Promise<WakeLockSentinelLike> } }).wakeLock;
        if (wl) this.wakeLock = await wl.request('screen');
      } catch {
        // silencioso
      }
      this.onToast('Modo Óculos (Cardboard) ativo: fixe o retículo central por 1,5 s sobre um ponto para abri-lo.');
    } else {
      await this.liberarTelaCheiaEWakeLock();
    }
  }

  private async liberarTelaCheiaEWakeLock(): Promise<void> {
    if (this.wakeLock) {
      try {
        await this.wakeLock.release();
      } catch {
        // silencioso
      }
      this.wakeLock = null;
    }
    if (document.fullscreenElement === this.dialog) {
      try {
        await document.exitFullscreen();
      } catch {
        // silencioso
      }
    }
  }

  /**
   * Fallback gracioso 2D (zero erros de console!) caso o dispositivo esteja com WebGL desativado.
   */
  private montarFallbackSemWebGL(vista: VistaXR): void {
    if (this.canvasEl) this.canvasEl.hidden = true;
    const box = this.dialog.querySelector<HTMLElement>('#xr-fallback-2d');
    if (!box) return;
    box.hidden = false;

    const paineis = vista.paineisGaleria || [];
    const imgHtml =
      vista.formato === 'equirectangular' && vista.panoramaUrl
        ? `<div class="xr-2d-strip-wrap">
            <img src="${escapeHtml(vista.panoramaUrlFallback || vista.panoramaUrl)}" alt="${escapeHtml(vista.titulo)}" class="xr-2d-pano-img" />
          </div>`
        : `<div class="xr-2d-grid">
            ${paineis
              .map(
                (p) => `
                <figure class="xr-2d-card">
                  <img src="./${escapeHtml(p.arquivo)}" alt="${escapeHtml(p.legenda)}" loading="lazy" />
                  <figcaption>
                    <strong>${escapeHtml(p.titulo)}</strong>
                    <span>${escapeHtml(p.autor)} · ${escapeHtml(p.licenca)}</span>
                  </figcaption>
                </figure>`,
              )
              .join('')}
          </div>`;

    box.innerHTML = `
      <div class="xr-2d-inner">
        <p class="xr-2d-aviso">
          <strong>Modo Panorâmico 2D (WebGL desativado):</strong> seu navegador está sem WebGL ativo; exibindo a experiência em formato 2D leve com os mesmos pontos informativos e áudio espacial.
        </p>
        ${imgHtml}
        ${
          vista.hotspots.length > 0
            ? `<div class="xr-2d-hotspots">
                ${vista.hotspots
                  .map(
                    (hs) => `
                    <article class="xr-2d-hs">
                      <h3>${escapeHtml(hs.titulo)}</h3>
                      <p>${escapeHtml(hs.texto)}</p>
                    </article>`,
                  )
                  .join('')}
              </div>`
            : ''
        }
      </div>
    `;
    this.atualizarStatus('pronto');
  }

  private vincularEventosGlobais(): void {
    this.keydownHandler = (ev: KeyboardEvent) => {
      if (!this.dialog.open) return;
      if (ev.key === 'ArrowLeft' || ev.key === 'a' || ev.key === 'A') {
        ev.preventDefault();
        this.renderer?.aplicarDeltaArraste(-9, 0);
      } else if (ev.key === 'ArrowRight' || ev.key === 'd' || ev.key === 'D') {
        ev.preventDefault();
        this.renderer?.aplicarDeltaArraste(9, 0);
      } else if (ev.key === 'ArrowUp' || ev.key === 'w' || ev.key === 'W') {
        ev.preventDefault();
        this.renderer?.aplicarDeltaArraste(0, 6);
      } else if (ev.key === 'ArrowDown' || ev.key === 's' || ev.key === 'S') {
        ev.preventDefault();
        this.renderer?.aplicarDeltaArraste(0, -6);
      } else if (ev.key === '+' || ev.key === '=') {
        ev.preventDefault();
        this.renderer?.aplicarZoomFov(-6);
      } else if (ev.key === '-' || ev.key === '_') {
        ev.preventDefault();
        this.renderer?.aplicarZoomFov(6);
      } else if (ev.key === 'Home' && this.vistaAtual) {
        ev.preventDefault();
        this.renderer?.definirCamera(
          this.vistaAtual.yawInicial ?? 0,
          this.vistaAtual.pitchInicial ?? 2,
          this.vistaAtual.fovInicial ?? 74,
        );
      }
    };
    window.addEventListener('keydown', this.keydownHandler);

    this.resizeHandler = () => {
      this.renderer?.redimensionar();
    };
    window.addEventListener('resize', this.resizeHandler, { passive: true });

    this.closeHandler = () => {
      this.encerrarRecursosAtivos();
      this.restaurarFoco();
    };
    this.dialog.addEventListener('close', this.closeHandler);
  }

  private encerrarRecursosAtivos(): void {
    this.desativarGiroscopio();
    this.audio.destroy();
    void this.liberarTelaCheiaEWakeLock();

    if (this.keydownHandler) {
      window.removeEventListener('keydown', this.keydownHandler);
      this.keydownHandler = null;
    }
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }
    if (this.closeHandler) {
      this.dialog.removeEventListener('close', this.closeHandler);
      this.closeHandler = null;
    }

    if (this.renderer) {
      this.renderer.destroy();
      this.renderer = null;
    }

    this.hotspotNodes.clear();
    this.canvasEl = null;
    this.hotspotsLayerEl = null;
    this.hotspotCardSlotEl = null;
    this.statusEl = null;
    this.bussolaEl = null;
    this.creditoEl = null;
    this.reticleEsqEl = null;
    this.reticleDirEl = null;
  }
}
