import '../styles/xr.css';
import { ATRATIVOS_POR_ID } from '../data/catalogo';
import { escapeHtml, safeHttpsUrl } from '../lib/html';
import { uiIconSvg } from '../lib/icones';
import type { Atrativo } from '../types';
import { AudioEspacialXR } from './audioEspacial';
import { obterMenuEstadualXR, obterPilotosXR, resolverPontoXR } from './catalogoXR';
import { clamp, deviceOrientationToYawPitch, normalizarAngulo180, rotuloCardeal } from './math3d';
import { type HotspotProjetadoTela, RendererWebGLXR } from './rendererWebGL';
import type { HotspotXR, PontoXR, VistaXR } from './types';

interface WakeLockSentinelLike {
  readonly released?: boolean;
  release(): Promise<void>;
  addEventListener?(type: 'release', listener: () => void): void;
}

interface PinEstadoDOM {
  el: HTMLButtonElement;
  x: number;
  y: number;
  visivel: boolean;
  gaze: boolean;
  ativo: boolean;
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

function formatarBadgeModo(vista: VistaXR): string {
  if (vista.formato === 'cilindrico') {
    return vista.provedor === 'autoral-r2'
      ? 'Panorama Curvo 3D · Cloudflare R2'
      : 'Panorama Curvo 3D · Wikimedia Commons';
  }
  return ROTULO_PROVEDOR[vista.provedor];
}

/**
 * Modal interativo XR / 360° / Cardboard / WebXR (`<dialog>` Top Layer).
 * - 100% lazy-loaded (0 B no boot).
 * - HUD com dirty-checking real (0 escritas DOM/frame em idle).
 * - Sem contenção com MapLibre/Ficha ao navegar no XR (sincronização deferida ao fechar).
 * - Acessibilidade completa (foco imediato, Esc em 2 níveis, zero duplicação A11y em Cardboard, touch >= 40px).
 */
export class XrModal {
  private dialog: HTMLDialogElement;
  private onToast: (msg: string) => void;
  private onAoFechar?: (atrativoFinalId: string | null, mudouAtrativo: boolean) => void;

  private renderer: RendererWebGLXR | null = null;
  private audio = new AudioEspacialXR();

  private atrativoInicialId: string | null = null;
  private atrativoAtual: Atrativo | null = null;
  private pontoAtual: PontoXR | null = null;
  private vistaAtual: VistaXR | null = null;
  private hotspotAtivo: HotspotXR | null = null;

  private modoCardboard = false;
  private giroscopioAtivo = false;
  private giroYawBase: number | null = null;
  private camYawBase = 0;
  private ultimoGiroYaw = Number.NaN;
  private ultimoGiroPitch = Number.NaN;
  private webxrDisponivel = false;
  private emSessaoWebXR = false;
  private wakeLock: WakeLockSentinelLike | null = null;
  private elementoRetornoFoco: HTMLElement | null = null;

  // Referências DOM e caches de dirty-checking
  private canvasEl: HTMLCanvasElement | null = null;
  private hotspotsLayerEl: HTMLElement | null = null;
  private hotspotCardSlotEl: HTMLElement | null = null;
  private statusEl: HTMLElement | null = null;
  private bussolaEl: HTMLElement | null = null;
  private creditoEl: HTMLElement | null = null;
  private reticleEsqEl: SVGCircleElement | null = null;
  private reticleDirEl: SVGCircleElement | null = null;
  private pinEstados: PinEstadoDOM[] = [];
  private ultimoDegBussola = -1;
  private ultimoOffsetReticle = -1;

  // Timers e guarda de sessão (zero timer órfão ou leak pós-await!)
  private sessaoSeq = 0;
  private statusTimer: number | null = null;
  private giroTimer: number | null = null;

  // Eventos para desmontagem limpa
  private arrastando = false;
  private ptrX = 0;
  private ptrY = 0;
  private pinchDist = 0;
  private orientacaoHandler: ((ev: DeviceOrientationEvent) => void) | null = null;
  private keydownHandler: ((ev: KeyboardEvent) => void) | null = null;
  private cancelHandler: ((ev: Event) => void) | null = null;
  private closeHandler: (() => void) | null = null;
  private fullscreenHandler: (() => void) | null = null;
  private visibilityHandler: (() => void) | null = null;

  constructor(
    dialog: HTMLDialogElement,
    onToast: (msg: string) => void,
    onAoFechar?: (atrativoFinalId: string | null, mudouAtrativo: boolean) => void,
  ) {
    this.dialog = dialog;
    this.onToast = onToast;
    this.onAoFechar = onAoFechar;
  }

  public async abrir(atrativo: Atrativo): Promise<void> {
    if (atrativo.modoLeitura) return;
    if (document.activeElement instanceof HTMLElement) {
      this.elementoRetornoFoco = document.activeElement;
    }

    this.encerrarRecursosAtivos();
    const seq = ++this.sessaoSeq;
    this.atrativoInicialId = atrativo.id;
    this.atrativoAtual = atrativo;
    this.pontoAtual = resolverPontoXR(atrativo);
    this.vistaAtual = this.pontoAtual.vistas[0] || null;
    this.hotspotAtivo = null;
    this.modoCardboard = false;
    this.giroscopioAtivo = false;
    this.ultimoDegBussola = -1;
    this.ultimoOffsetReticle = -1;

    this.renderEstrutura();
    if (!this.dialog.open) {
      this.dialog.showModal();
    }

    // Oculta o palco do MapLibre de fundo enquanto o modal fullscreen opaco cobre 100% da tela
    this.alternarVisibilidadeFundo(false);

    // Move o foco imediatamente após abrir o modal (não bloqueia aguardando textura 4K!)
    window.requestAnimationFrame(() => {
      this.dialog.querySelector<HTMLButtonElement>('#btn-xr-fechar')?.focus({ preventScroll: true });
    });

    this.vincularEventosGlobais();

    void RendererWebGLXR.suportaWebXR().then((ok) => {
      if (seq !== this.sessaoSeq || !this.dialog.open) return;
      this.webxrDisponivel = ok;
      const btnVr = this.dialog.querySelector<HTMLButtonElement>('#btn-xr-webxr');
      if (btnVr) {
        btnVr.hidden = !ok;
        btnVr.setAttribute('aria-pressed', String(this.emSessaoWebXR));
      }
    });

    if (this.canvasEl && this.vistaAtual) {
      this.renderer = new RendererWebGLXR(this.canvasEl, {
        onStatusCarregamento: (estado, detalhe) => this.atualizarStatus(estado, detalhe),
        onCameraAtualizada: (yaw, pitch, hotspotsTela, _gazeAlvoId, gazeProg) => {
          this.audio.atualizarOrientacao(yaw, pitch);
          this.atualizarHudFrame(yaw, hotspotsTela, gazeProg);
        },
        onGazeAtivarHotspot: (hs, emWebXR) => this.ativarHotspot(hs, true, emWebXR),
        onSessaoWebXRMudou: (ativa) => {
          this.emSessaoWebXR = ativa;
          const btnVr = this.dialog.querySelector<HTMLButtonElement>('#btn-xr-webxr');
          if (btnVr) {
            btnVr.textContent = ativa ? 'Sair de VR' : 'Entrar em VR';
            btnVr.setAttribute('aria-pressed', String(ativa));
          }
        },
        onContextoPerdidoDefinitivo: () => {
          if (seq !== this.sessaoSeq || !this.dialog.open || !this.vistaAtual) return;
          if (this.renderer) {
            this.renderer.destroy();
            this.renderer = null;
          }
          this.montarFallbackSemWebGL(this.vistaAtual);
        },
      });

      if (this.renderer.temWebGL()) {
        this.reconstruirPinsHotspots();
        await this.renderer.carregarVista(this.vistaAtual);
      } else {
        this.montarFallbackSemWebGL(this.vistaAtual);
      }
    }
  }

  public fechar(): void {
    if (this.dialog.open) {
      this.dialog.close();
    } else {
      this.finalizarFechamento();
    }
  }

  private finalizarFechamento(): void {
    const idFinal = this.atrativoAtual?.id || null;
    const mudou = Boolean(idFinal && this.atrativoInicialId && idFinal !== this.atrativoInicialId);

    this.encerrarRecursosAtivos();
    this.alternarVisibilidadeFundo(true);
    this.dialog.innerHTML = '';

    if (this.onAoFechar) {
      this.onAoFechar(idFinal, mudou);
    }

    this.restaurarFoco(mudou);
    this.atrativoInicialId = null;
    this.atrativoAtual = null;
    this.pontoAtual = null;
    this.vistaAtual = null;
  }

  private alternarVisibilidadeFundo(visivel: boolean): void {
    const mapaPalco = document.getElementById('mapa-palco');
    if (mapaPalco) {
      mapaPalco.style.visibility = visivel ? '' : 'hidden';
    }
  }

  private restaurarFoco(mudouAtrativo: boolean): void {
    const dest = this.elementoRetornoFoco;
    this.elementoRetornoFoco = null;
    if (!mudouAtrativo && dest && dest.isConnected && !dest.closest('[inert]')) {
      dest.focus();
      return;
    }
    const fallback =
      document.querySelector<HTMLElement>('#ficha-drawer [data-abrir-xr]') ||
      document.querySelector<HTMLElement>('#ficha-drawer [data-fechar]') ||
      document.querySelector<HTMLElement>('#btn-toggle-sheet') ||
      document.querySelector<HTMLElement>('#tab-explorar');
    if (fallback && !fallback.closest('[inert]')) {
      fallback.focus();
    }
  }

  private formatarSubtituloVista(atr: Atrativo, vista: VistaXR): string {
    return vista.titulo.toLowerCase().includes(atr.cidade.toLowerCase())
      ? vista.titulo
      : `${vista.titulo} · ${atr.cidade}`;
  }

  private renderEstrutura(): void {
    const atr = this.atrativoAtual;
    const ponto = this.pontoAtual;
    const vista = this.vistaAtual;
    if (!atr || !ponto || !vista) return;

    const pilotos = obterPilotosXR();
    const menuPR = obterMenuEstadualXR();
    const temGiro = typeof window !== 'undefined' && 'DeviceOrientationEvent' in window;
    const multiVistas = ponto.vistas.length > 1;

    const pilotosHtml = pilotos
      .map((p) => {
        const ativo = p.atrativoId === atr.id;
        const dot = p.formato === 'equirectangular'
          ? '<span class="xr-dot-360" aria-hidden="true"></span>'
          : p.formato === 'cilindrico'
            ? '<span class="xr-dot-cil" aria-hidden="true"></span>'
            : '';
        return `<button type="button" class="xr-piloto-pill${ativo ? ' is-active' : ''}" aria-pressed="${ativo}" data-xr-destino="${escapeHtml(p.atrativoId)}">${dot}${escapeHtml(p.rotulo)}</button>`;
      })
      .join('');

    const optHtml = (lista: typeof menuPR.esferas360) =>
      lista
        .map(
          (it) =>
            `<option value="${escapeHtml(it.atrativoId)}"${it.atrativoId === atr.id ? ' selected' : ''}>${escapeHtml(it.rotulo)}</option>`,
        )
        .join('');
    const jaNoMenu =
      menuPR.esferas360.some((x) => x.atrativoId === atr.id) ||
      menuPR.panoramasCurvos.some((x) => x.atrativoId === atr.id) ||
      menuPR.cidadesMirante3D.some((x) => x.atrativoId === atr.id);
    const optAtualExtra = jaNoMenu
      ? ''
      : `<optgroup label="Local atual"><option value="${escapeHtml(atr.id)}" selected>${escapeHtml(atr.cidade)} — ${escapeHtml(atr.nomeCurto)}</option></optgroup>`;

    const seletorEstadualHtml =
      `<select class="xr-seletor-pr" id="xr-seletor-pr" aria-label="Escolher entre panoramas 360°, curvos 3D e todas as cidades visitáveis do Paraná">` +
      optAtualExtra +
      `<optgroup label="Esferas 360° Reais (${menuPR.esferas360.length})">${optHtml(menuPR.esferas360)}</optgroup>` +
      `<optgroup label="Panoramas Curvos 3D · 180°–260° (${menuPR.panoramasCurvos.length})">${optHtml(menuPR.panoramasCurvos)}</optgroup>` +
      `<optgroup label="Mirantes 3D · Demais Cidades (${menuPR.cidadesMirante3D.length})">${optHtml(menuPR.cidadesMirante3D)}</optgroup>` +
      `</select>`;

    const vistasHtml = multiVistas ? this.montarHtmlVistas(ponto, vista) : '';

    this.dialog.innerHTML =
      `<div class="xr-shell" id="xr-shell" data-cardboard="false">` +
      `<div class="xr-palco" id="xr-palco">` +
      `<canvas class="xr-canvas" id="xr-canvas" aria-label="Visualizador imersivo 360° e 3D de ${escapeHtml(atr.nome)}"></canvas>` +
      `<div class="xr-fallback-2d" id="xr-fallback-2d" hidden></div>` +
      `<div class="xr-cardboard-overlay" id="xr-cardboard-overlay" aria-hidden="true">` +
      `<div class="xr-cardboard-divisor"></div>` +
      `<div class="xr-reticle xr-reticle-esq"><svg viewBox="0 0 40 40" width="36" height="36"><circle class="xr-reticle-base" cx="20" cy="20" r="14"/><circle class="xr-reticle-prog" id="xr-reticle-prog-esq" cx="20" cy="20" r="14"/><circle class="xr-reticle-ponto" cx="20" cy="20" r="2.5"/></svg></div>` +
      `<div class="xr-reticle xr-reticle-dir"><svg viewBox="0 0 40 40" width="36" height="36"><circle class="xr-reticle-base" cx="20" cy="20" r="14"/><circle class="xr-reticle-prog" id="xr-reticle-prog-dir" cx="20" cy="20" r="14"/><circle class="xr-reticle-ponto" cx="20" cy="20" r="2.5"/></svg></div>` +
      `</div>` +
      `<div class="xr-hotspots-layer" id="xr-hotspots-layer" aria-label="Pontos informativos da cena 360°"></div>` +
      `<div class="xr-hotspot-card-slot" id="xr-hotspot-card-slot" aria-live="polite"></div>` +
      `<div class="xr-status-pill" id="xr-status-pill" role="status" aria-live="polite" hidden></div>` +
      `</div>` +
      `<header class="xr-topbar">` +
      `<div class="xr-identidade">` +
      `<span class="xr-badge-modo" id="xr-badge-modo">${escapeHtml(formatarBadgeModo(vista))}</span>` +
      `<h2 class="xr-titulo" id="xr-titulo">${escapeHtml(atr.nome)}</h2>` +
      `<p class="xr-subtitulo" id="xr-subtitulo">${escapeHtml(this.formatarSubtituloVista(atr, vista))}</p>` +
      `</div>` +
      `<div class="xr-controles" role="toolbar" aria-label="Controles de imersão XR">` +
      `<button type="button" class="xr-btn" id="btn-xr-audio" aria-pressed="false" title="Ativar ou silenciar áudio espacial 3D (${escapeHtml(ROTULO_PAISAGEM[vista.paisagemSonora])})"><span class="xr-btn-ico" aria-hidden="true">${uiIconSvg('audio', 15)}</span><span>Som 3D</span></button>` +
      (temGiro
        ? `<button type="button" class="xr-btn" id="btn-xr-giro" aria-pressed="false" title="Usar giroscópio do celular para olhar ao redor"><span class="xr-btn-ico" aria-hidden="true">${uiIconSvg('compass', 15)}</span><span>Giroscópio</span></button>`
        : '') +
      `<button type="button" class="xr-btn xr-btn-cardboard" id="btn-xr-cardboard" aria-pressed="false" title="Modo Óculos de Celular (tela dividida estereoscópica + seleção por olhar de 1,5 s)"><span class="xr-btn-ico" aria-hidden="true">${uiIconSvg('vr360', 15)}</span><span>Modo Óculos</span></button>` +
      `<button type="button" class="xr-btn xr-btn-vr-destaque" id="btn-xr-webxr" aria-pressed="false"${this.webxrDisponivel ? '' : ' hidden'} title="Entrar em Realidade Virtual estereoscópica 6DoF (Meta Quest, Pico, Vision Pro)">Entrar em VR</button>` +
      `<button type="button" class="xr-btn xr-btn-fechar" id="btn-xr-fechar" aria-label="Fechar visualizador 360° e VR">${uiIconSvg('close', 16)}<span class="xr-fechar-txt">Fechar</span></button>` +
      `</div>` +
      `</header>` +
      `<footer class="xr-bottombar">` +
      `<div class="xr-nav-row">` +
      seletorEstadualHtml +
      `<div class="xr-pilotos" role="navigation" aria-label="Destinos em destaque do Paraná">${pilotosHtml}</div>` +
      `<div class="xr-vistas-troca" id="xr-vistas-troca" role="group" aria-label="Alternar vista deste local"${multiVistas ? '' : ' hidden'}>${vistasHtml}</div>` +
      `<div class="xr-camera-tools" role="group" aria-label="Controles de câmera e zoom">` +
      `<span class="xr-bussola mono-inline" id="xr-bussola" title="Direção da câmera">N · 0°</span>` +
      `<button type="button" class="xr-mini-btn" id="btn-xr-zoom-in" aria-label="Aproximar (zoom +)" title="Aproximar">+</button>` +
      `<button type="button" class="xr-mini-btn" id="btn-xr-zoom-out" aria-label="Afastar (zoom -)" title="Afastar">−</button>` +
      `<button type="button" class="xr-mini-btn" id="btn-xr-reset" aria-label="Recentralizar câmera" title="Recentralizar">⟲</button>` +
      `</div>` +
      `</div>` +
      `<div class="xr-credito-bar" id="xr-credito-bar"></div>` +
      `</footer>` +
      `</div>`;

    this.canvasEl = this.dialog.querySelector<HTMLCanvasElement>('#xr-canvas');
    this.hotspotsLayerEl = this.dialog.querySelector<HTMLElement>('#xr-hotspots-layer');
    this.hotspotCardSlotEl = this.dialog.querySelector<HTMLElement>('#xr-hotspot-card-slot');
    this.statusEl = this.dialog.querySelector<HTMLElement>('#xr-status-pill');
    this.bussolaEl = this.dialog.querySelector<HTMLElement>('#xr-bussola');
    this.creditoEl = this.dialog.querySelector<HTMLElement>('#xr-credito-bar');
    this.reticleEsqEl = this.dialog.querySelector<SVGCircleElement>('#xr-reticle-prog-esq');
    this.reticleDirEl = this.dialog.querySelector<SVGCircleElement>('#xr-reticle-prog-dir');

    this.pinEstados = [];
    this.atualizarCreditoBar(vista);
    this.vincularEventosToolbar();
    this.vincularEventosPalco();
  }

  private montarHtmlVistas(ponto: PontoXR, vistaAtiva: VistaXR): string {
    return ponto.vistas
      .map((v) => {
        const ativo = v.id === vistaAtiva.id;
        const rot = v.formato === 'equirectangular' ? 'Esfera 360°' : v.formato === 'cilindrico' ? 'Panorama 3D' : 'Mirante 3D';
        return `<button type="button" class="xr-vista-pill${ativo ? ' is-active' : ''}" aria-pressed="${ativo}" data-xr-vista="${escapeHtml(v.id)}">${escapeHtml(rot)}</button>`;
      })
      .join('');
  }

  private reconstruirPinsHotspots(): void {
    if (!this.hotspotsLayerEl) return;
    this.hotspotsLayerEl.innerHTML = '';
    this.pinEstados = [];

    const hotspots = this.vistaAtual?.hotspots || [];
    const olhos: Array<'unico' | 'esquerdo' | 'direito'> = this.modoCardboard
      ? ['esquerdo', 'direito']
      : ['unico'];

    // Mesma ordem determinística de hotspotsTelaCache (lookup por índice O(1), 0 strings no pan!)
    for (const hs of hotspots) {
      for (const olho of olhos) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `xr-hotspot-pin${hs.destinoAtrativoId || hs.destinoVistaId ? ' is-portal' : ''}`;
        btn.hidden = true;
        btn.dataset.hsId = hs.id;
        if (olho === 'direito') {
          btn.setAttribute('aria-hidden', 'true');
          btn.tabIndex = -1;
        } else {
          btn.setAttribute('aria-label', `Ponto informativo: ${hs.titulo}`);
        }
        btn.innerHTML = `<span class="xr-hotspot-dot" aria-hidden="true"></span><span class="xr-hotspot-label">${escapeHtml(hs.titulo)}</span>`;
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          this.ativarHotspot(hs, false, false);
        });
        this.hotspotsLayerEl.appendChild(btn);
        this.pinEstados.push({
          el: btn,
          x: -9999,
          y: -9999,
          visivel: false,
          gaze: false,
          ativo: false,
        });
      }
    }
  }

  private atualizarCreditoBar(vista: VistaXR): void {
    if (!this.creditoEl) return;
    const dica = 'Arraste ou use as setas do teclado para girar 360° · +/- para zoom · Esc para sair.';

    if (vista.credito) {
      const c = vista.credito;
      const licUrl = safeHttpsUrl(c.licencaUrl);
      const origUrl = safeHttpsUrl(c.origemUrl);
      const prefixo = vista.formato === 'cilindrico' ? 'Crédito do panorama:' : 'Crédito 360°:';
      this.creditoEl.innerHTML =
        `<span class="xr-credito-texto"><strong>${prefixo}</strong> ${escapeHtml(c.autor)}${c.dataCaptura ? ` (${escapeHtml(c.dataCaptura)})` : ''} · ` +
        `${licUrl ? `<a href="${escapeHtml(licUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.licenca)}</a>` : escapeHtml(c.licenca)}` +
        `${origUrl ? ` · <a href="${escapeHtml(origUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.origemLabel)} ${uiIconSvg('external', 11)}</a>` : ''}</span>` +
        `<span class="xr-dica-teclado">${dica}</span>`;
      return;
    }

    const paineis = vista.paineisGaleria || [];
    const autores = [...new Set(paineis.map((p) => p.autor))].slice(0, 3).join(', ');
    this.creditoEl.innerHTML =
      `<span class="xr-credito-texto"><strong>Acervo aberto local (${paineis.length} painéis 3D):</strong> ` +
      `${autores ? `${escapeHtml(autores)}${paineis.length > 3 ? ' e colaboradores' : ''}` : 'Acervo Te Amo Paraná'} · Licenças livres (CC BY / CC BY-SA / DP) · Custo recorrente R$ 0</span>` +
      `<span class="xr-dica-teclado">${dica}</span>`;
  }

  private cancelarStatusTimer(): void {
    if (this.statusTimer !== null) {
      window.clearTimeout(this.statusTimer);
      this.statusTimer = null;
    }
  }

  private atualizarStatus(estado: 'carregando' | 'pronto' | 'fallback-galeria' | 'erro', detalhe?: string): void {
    this.cancelarStatusTimer();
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
      this.statusTimer = window.setTimeout(() => {
        this.statusTimer = null;
        if (this.statusEl && this.statusEl.dataset.estado === 'fallback-galeria') {
          this.statusEl.hidden = true;
        }
      }, 4800);
    }
  }

  private atualizarHudFrame(
    yaw: number,
    hotspotsTela: readonly HotspotProjetadoTela[],
    gazeProgresso: number,
  ): void {
    // 1. Dirty-check da bússola (só muta DOM se o grau inteiro mudar)
    const deg = Math.round(((yaw % 360) + 360) % 360);
    if (this.bussolaEl && deg !== this.ultimoDegBussola) {
      this.ultimoDegBussola = deg;
      this.bussolaEl.textContent = `${rotuloCardeal(deg)} · ${deg}°`;
    }

    // 2. Dirty-check dos retículos Cardboard (0 escritas fora do modo Cardboard!)
    if (this.modoCardboard) {
      const offset = Math.round(87.96 * (1 - clamp(gazeProgresso, 0, 1)) * 2) / 2;
      if (offset !== this.ultimoOffsetReticle) {
        this.ultimoOffsetReticle = offset;
        const val = offset.toFixed(1);
        if (this.reticleEsqEl) this.reticleEsqEl.style.strokeDashoffset = val;
        if (this.reticleDirEl) this.reticleDirEl.style.strokeDashoffset = val;
      }
    }

    // 3. Atualiza somente os pins pré-alocados por índice O(1) (0 alocação de strings durante pan!)
    const ativoId = this.hotspotAtivo?.id || null;
    for (let i = 0; i < hotspotsTela.length; i++) {
      const item = hotspotsTela[i];
      const st = this.pinEstados[i];
      if (!st) continue;

      if (st.visivel !== item.visivel) {
        st.visivel = item.visivel;
        st.el.hidden = !item.visivel;
      }
      if (!item.visivel) continue;

      const nx = Math.round(item.x * 10) / 10;
      const ny = Math.round(item.y * 10) / 10;
      if (nx !== st.x || ny !== st.y) {
        st.x = nx;
        st.y = ny;
        st.el.style.transform = `translate3d(${nx}px,${ny}px,0) translate(-50%,-50%)`;
      }

      const gaze = item.dwellProgresso > 0.02;
      if (gaze !== st.gaze) {
        st.gaze = gaze;
        st.el.classList.toggle('is-gaze', gaze);
      }

      const ehAtivo = ativoId === item.hotspot.id;
      if (ehAtivo !== st.ativo) {
        st.ativo = ehAtivo;
        st.el.classList.toggle('is-ativo', ehAtivo);
      }
    }
  }

  private ativarHotspot(hs: HotspotXR, porGazeOuVR: boolean, emWebXR: boolean): void {
    if (porGazeOuVR && hs.destinoAtrativoId) {
      const alvo = ATRATIVOS_POR_ID.get(hs.destinoAtrativoId);
      if (alvo && !alvo.modoLeitura) {
        void this.trocarParaAtrativo(alvo);
        return;
      }
    }
    if (porGazeOuVR && hs.destinoVistaId) {
      void this.trocarVista(hs.destinoVistaId);
      return;
    }

    this.hotspotAtivo = hs;
    if (emWebXR || this.emSessaoWebXR) {
      this.renderer?.mostrarCartaoEmVR(hs);
      return;
    }
    this.renderHotspotCard();
    this.renderer?.solicitarFrame();
  }

  private fecharHotspotCard(devolverFoco = false): void {
    const idAnterior = this.hotspotAtivo?.id;
    this.hotspotAtivo = null;
    this.renderer?.mostrarCartaoEmVR(null);
    this.renderHotspotCard();
    this.renderer?.solicitarFrame();
    if (devolverFoco) {
      const idSeg = idAnterior && typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(idAnterior) : idAnterior;
      const pin = idSeg
        ? this.hotspotsLayerEl?.querySelector<HTMLButtonElement>(
            `.xr-hotspot-pin[data-hs-id="${idSeg}"]:not([aria-hidden="true"])`,
          )
        : null;
      if (pin && !pin.hidden) {
        pin.focus();
      } else {
        this.dialog.querySelector<HTMLButtonElement>('#btn-xr-fechar')?.focus();
      }
    }
  }

  private renderHotspotCard(): void {
    if (!this.hotspotCardSlotEl) return;
    const hs = this.hotspotAtivo;
    if (!hs) {
      this.hotspotCardSlotEl.innerHTML = '';
      return;
    }

    const meta = [hs.direcaoCardeal, hs.distanciaTexto].filter(Boolean).join(' · ');
    const destAtr = hs.destinoAtrativoId ? ATRATIVOS_POR_ID.get(hs.destinoAtrativoId) : undefined;
    const temSaltoAtr = Boolean(destAtr && !destAtr.modoLeitura);
    const temSaltoVista = Boolean(hs.destinoVistaId);

    const cardMarkup =
      `<article class="xr-hotspot-card" role="region" aria-label="${escapeHtml(hs.titulo)}">` +
      `<div class="xr-hotspot-card-head"><div>${meta ? `<span class="xr-hotspot-meta">${escapeHtml(meta)}</span>` : ''}<h3>${escapeHtml(hs.titulo)}</h3></div>` +
      `<button type="button" class="xr-hotspot-close" data-fechar-hotspot aria-label="Fechar informação">${uiIconSvg('close', 14)}</button></div>` +
      `<p>${escapeHtml(hs.texto)}</p>` +
      (temSaltoAtr
        ? `<button type="button" class="xr-hotspot-acao" data-ir-atrativo="${escapeHtml(hs.destinoAtrativoId!)}">Ir agora para este ponto XR ${uiIconSvg('arrowRight', 13)}</button>`
        : temSaltoVista
          ? `<button type="button" class="xr-hotspot-acao" data-ir-vista="${escapeHtml(hs.destinoVistaId!)}">Alternar vista agora ${uiIconSvg('arrowRight', 13)}</button>`
          : '') +
      `</article>`;

    // No Modo Cardboard, olho direito é estritamente espelho visual (aria-hidden + inert -> 0 duplicação A11y!)
    this.hotspotCardSlotEl.innerHTML = this.modoCardboard
      ? `<div class="xr-hotspot-stereo-wrap"><div class="xr-hotspot-eye">${cardMarkup}</div><div class="xr-hotspot-eye" aria-hidden="true" inert>${cardMarkup}</div></div>`
      : cardMarkup;

    this.hotspotCardSlotEl.querySelectorAll('[data-fechar-hotspot]').forEach((b) => {
      b.addEventListener('click', () => this.fecharHotspotCard(true));
    });
    this.hotspotCardSlotEl.querySelectorAll<HTMLButtonElement>('[data-ir-atrativo]').forEach((b) => {
      b.addEventListener('click', () => {
        const dest = ATRATIVOS_POR_ID.get(b.dataset.irAtrativo || '');
        if (dest && !dest.modoLeitura) void this.trocarParaAtrativo(dest);
      });
    });
    this.hotspotCardSlotEl.querySelectorAll<HTMLButtonElement>('[data-ir-vista]').forEach((b) => {
      b.addEventListener('click', () => {
        if (b.dataset.irVista) void this.trocarVista(b.dataset.irVista);
      });
    });
  }

  private async trocarParaAtrativo(novo: Atrativo): Promise<void> {
    if (novo.modoLeitura) return;
    this.atrativoAtual = novo;
    this.pontoAtual = resolverPontoXR(novo);
    this.vistaAtual = this.pontoAtual.vistas[0] || null;
    this.hotspotAtivo = null;
    this.ultimoDegBussola = -1;
    this.renderHotspotCard();

    const vista = this.vistaAtual;
    if (!vista) return;

    this.atualizarCabecalhoEControles(novo, vista, false);
    if (this.audio.estaAtivo()) {
      this.audio.trocarPaisagem(vista.paisagemSonora);
    }
    if (this.renderer && this.renderer.temWebGL()) {
      this.reconstruirPinsHotspots();
      await this.renderer.carregarVista(vista);
    } else {
      this.montarFallbackSemWebGL(vista);
    }
  }

  private async trocarVista(vistaId: string, preservarFocoVista = false): Promise<void> {
    if (!this.pontoAtual || !this.atrativoAtual) return;
    const nova = this.pontoAtual.vistas.find((v) => v.id === vistaId);
    if (!nova) return;
    this.vistaAtual = nova;
    this.hotspotAtivo = null;
    this.ultimoDegBussola = -1;
    this.renderHotspotCard();
    this.atualizarCabecalhoEControles(this.atrativoAtual, nova, preservarFocoVista);
    if (this.audio.estaAtivo()) {
      this.audio.trocarPaisagem(nova.paisagemSonora);
    }
    if (this.renderer && this.renderer.temWebGL()) {
      this.reconstruirPinsHotspots();
      await this.renderer.carregarVista(nova);
    } else {
      this.montarFallbackSemWebGL(nova);
    }
  }

  private atualizarCabecalhoEControles(atr: Atrativo, vista: VistaXR, preservarFocoVista: boolean): void {
    const badge = this.dialog.querySelector<HTMLElement>('#xr-badge-modo');
    const tit = this.dialog.querySelector<HTMLElement>('#xr-titulo');
    const sub = this.dialog.querySelector<HTMLElement>('#xr-subtitulo');
    if (badge) badge.textContent = formatarBadgeModo(vista);
    if (tit) tit.textContent = atr.nome;
    if (sub) sub.textContent = this.formatarSubtituloVista(atr, vista);
    this.atualizarCreditoBar(vista);

    const sel = this.dialog.querySelector<HTMLSelectElement>('#xr-seletor-pr');
    if (sel && sel.value !== atr.id) {
      if (Array.from(sel.options).some((o) => o.value === atr.id)) {
        sel.value = atr.id;
      }
    }

    const vistasSlot = this.dialog.querySelector<HTMLElement>('#xr-vistas-troca');
    if (vistasSlot && this.pontoAtual) {
      const multi = this.pontoAtual.vistas.length > 1;
      vistasSlot.hidden = !multi;
      // Atualiza em place se os botões já correspondem às mesmas vistas (preserva foco do teclado!)
      const botoesAtuais = Array.from(vistasSlot.querySelectorAll<HTMLButtonElement>('[data-xr-vista]'));
      const mesmosIds =
        multi &&
        botoesAtuais.length === this.pontoAtual.vistas.length &&
        botoesAtuais.every((b, i) => b.dataset.xrVista === this.pontoAtual!.vistas[i].id);

      if (mesmosIds) {
        for (const b of botoesAtuais) {
          const ativo = b.dataset.xrVista === vista.id;
          b.classList.toggle('is-active', ativo);
          b.setAttribute('aria-pressed', String(ativo));
        }
      } else {
        vistasSlot.innerHTML = multi ? this.montarHtmlVistas(this.pontoAtual, vista) : '';
        vistasSlot.querySelectorAll<HTMLButtonElement>('[data-xr-vista]').forEach((b) => {
          b.addEventListener('click', () => {
            if (b.dataset.xrVista && b.dataset.xrVista !== this.vistaAtual?.id) {
              void this.trocarVista(b.dataset.xrVista, true);
            }
          });
        });
      }
      if (preservarFocoVista) {
        const vSeg = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(vista.id) : vista.id;
        vistasSlot.querySelector<HTMLButtonElement>(`[data-xr-vista="${vSeg}"]`)?.focus();
      }
    }

    this.dialog.querySelectorAll<HTMLButtonElement>('[data-xr-destino]').forEach((b) => {
      const ativo = b.dataset.xrDestino === atr.id;
      b.classList.toggle('is-active', ativo);
      b.setAttribute('aria-pressed', String(ativo));
    });
  }

  private vincularEventosToolbar(): void {
    this.dialog.querySelector('#btn-xr-fechar')?.addEventListener('click', () => this.fechar());

    const btnAudio = this.dialog.querySelector<HTMLButtonElement>('#btn-xr-audio');
    btnAudio?.addEventListener('click', async () => {
      if (!this.vistaAtual) return;
      const seq = this.sessaoSeq;
      const paisagem = this.vistaAtual.paisagemSonora;
      if (this.audio.estaAtivo()) {
        this.audio.desativar();
        btnAudio.setAttribute('aria-pressed', 'false');
        btnAudio.classList.remove('is-active');
      } else {
        const ok = await this.audio.ativar(paisagem);
        if (seq !== this.sessaoSeq || !this.dialog.open) {
          if (ok) this.audio.desativar();
          return;
        }
        btnAudio.setAttribute('aria-pressed', String(ok));
        btnAudio.classList.toggle('is-active', ok);
        if (ok) {
          this.onToast(`Áudio espacial 3D ativado (${ROTULO_PAISAGEM[paisagem]}). Use fones para efeito HRTF.`);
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

    this.dialog.querySelector('#btn-xr-zoom-in')?.addEventListener('click', () => this.renderer?.aplicarZoomFov(-8));
    this.dialog.querySelector('#btn-xr-zoom-out')?.addEventListener('click', () => this.renderer?.aplicarZoomFov(8));
    this.dialog.querySelector('#btn-xr-reset')?.addEventListener('click', () => {
      if (this.vistaAtual && this.renderer) {
        this.renderer.definirCamera(
          this.vistaAtual.yawInicial ?? 0,
          this.vistaAtual.pitchInicial ?? 2,
          this.vistaAtual.fovInicial ?? 74,
          0,
        );
      }
    });

    this.dialog.querySelector<HTMLSelectElement>('#xr-seletor-pr')?.addEventListener('change', (ev) => {
      const id = (ev.currentTarget as HTMLSelectElement).value;
      const dest = ATRATIVOS_POR_ID.get(id);
      if (dest && !dest.modoLeitura && dest.id !== this.atrativoAtual?.id) {
        void this.trocarParaAtrativo(dest);
      }
    });

    this.dialog.querySelectorAll<HTMLButtonElement>('[data-xr-destino]').forEach((b) => {
      b.addEventListener('click', () => {
        const dest = ATRATIVOS_POR_ID.get(b.dataset.xrDestino || '');
        if (dest && !dest.modoLeitura && dest.id !== this.atrativoAtual?.id) {
          void this.trocarParaAtrativo(dest);
        }
      });
    });

    this.dialog.querySelectorAll<HTMLButtonElement>('[data-xr-vista]').forEach((b) => {
      b.addEventListener('click', () => {
        if (b.dataset.xrVista && b.dataset.xrVista !== this.vistaAtual?.id) {
          void this.trocarVista(b.dataset.xrVista, true);
        }
      });
    });
  }

  private vincularEventosPalco(): void {
    const palco = this.dialog.querySelector<HTMLElement>('#xr-palco');
    if (!palco) return;

    palco.addEventListener('pointerdown', (ev) => {
      if ((ev.target as HTMLElement).closest('button, a, .xr-hotspot-card, .xr-fallback-2d')) return;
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
      const sens = 0.22 * (this.renderer.obterFov() / 74);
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
        if ((ev.target as HTMLElement).closest('.xr-hotspot-card, .xr-fallback-2d')) return;
        ev.preventDefault();
        this.renderer?.aplicarZoomFov(ev.deltaY > 0 ? 4.5 : -4.5);
      },
      { passive: false },
    );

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
      this.desativarGiroscopio(btn);
      return;
    }

    const seq = this.sessaoSeq;
    const DevOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DevOrient?.requestPermission === 'function') {
      try {
        const perm = await DevOrient.requestPermission();
        if (seq !== this.sessaoSeq || !this.dialog.open) return;
        if (perm !== 'granted') {
          this.onToast('Permissão de giroscópio recusada. Continue explorando arrastando com o dedo.');
          return;
        }
      } catch {
        if (seq !== this.sessaoSeq || !this.dialog.open) return;
        this.onToast('Não foi possível solicitar o giroscópio neste navegador.');
        return;
      }
    }

    if (seq !== this.sessaoSeq || !this.dialog.open) return;

    this.giroYawBase = null;
    this.ultimoGiroYaw = Number.NaN;
    this.ultimoGiroPitch = Number.NaN;
    this.camYawBase = this.renderer?.obterYaw() ?? 0;

    let recebeuEvento = false;
    this.orientacaoHandler = (ev: DeviceOrientationEvent) => {
      if (ev.alpha === null || ev.beta === null || ev.gamma === null) return;
      recebeuEvento = true;
      const screenAngle =
        typeof window.screen?.orientation?.angle === 'number'
          ? window.screen.orientation.angle
          : ((window as unknown as { orientation?: number }).orientation ?? 0);
      const { yaw, pitch, roll } = deviceOrientationToYawPitch(ev.alpha, ev.beta, ev.gamma, Number(screenAngle) || 0);
      if (this.giroYawBase === null) this.giroYawBase = yaw;
      const yawRel = normalizarAngulo180(this.camYawBase + (yaw - this.giroYawBase));

      // Deadzone de 0,08° permite o render on-demand dormir com o celular apoiado na mesa!
      if (
        !Number.isNaN(this.ultimoGiroYaw) &&
        Math.abs(yawRel - this.ultimoGiroYaw) < 0.08 &&
        Math.abs(pitch - this.ultimoGiroPitch) < 0.08
      ) {
        return;
      }
      this.ultimoGiroYaw = yawRel;
      this.ultimoGiroPitch = pitch;
      this.renderer?.definirCamera(yawRel, pitch, undefined, this.modoCardboard ? roll : 0);
    };

    window.addEventListener('deviceorientation', this.orientacaoHandler, true);
    this.giroscopioAtivo = true;
    btn.setAttribute('aria-pressed', 'true');
    btn.classList.add('is-active');

    if (this.giroTimer !== null) window.clearTimeout(this.giroTimer);
    this.giroTimer = window.setTimeout(() => {
      this.giroTimer = null;
      if (this.giroscopioAtivo && !recebeuEvento) {
        // Desativa completamente em desktops sem sensor (zero listener órfão nem botão travado aceso!)
        this.desativarGiroscopio(btn);
        this.onToast('Sensor de giroscópio indisponível neste aparelho; use mouse, toque ou setas do teclado.');
      }
    }, 1200);
  }

  private desativarGiroscopio(btn?: HTMLButtonElement | null): void {
    this.giroscopioAtivo = false;
    this.giroYawBase = null;
    if (this.giroTimer !== null) {
      window.clearTimeout(this.giroTimer);
      this.giroTimer = null;
    }
    if (this.orientacaoHandler) {
      window.removeEventListener('deviceorientation', this.orientacaoHandler, true);
      this.orientacaoHandler = null;
    }
    const alvo = btn || this.dialog.querySelector<HTMLButtonElement>('#btn-xr-giro');
    if (alvo) {
      alvo.setAttribute('aria-pressed', 'false');
      alvo.classList.remove('is-active');
    }
  }

  private async solicitarWakeLock(seqEsperado = this.sessaoSeq): Promise<void> {
    try {
      const wl = (navigator as unknown as { wakeLock?: { request(t: string): Promise<WakeLockSentinelLike> } }).wakeLock;
      if (wl && (!this.wakeLock || this.wakeLock.released)) {
        const sentinel = await wl.request('screen');
        if (seqEsperado !== this.sessaoSeq || !this.dialog.open || !this.modoCardboard) {
          void sentinel.release().catch(() => {});
          return;
        }
        this.wakeLock = sentinel;
        sentinel.addEventListener?.('release', () => {
          if (this.wakeLock === sentinel) this.wakeLock = null;
        });
      }
    } catch {
      // silencioso
    }
  }

  private async alternarModoCardboard(btn: HTMLButtonElement): Promise<void> {
    const seq = this.sessaoSeq;
    this.modoCardboard = !this.modoCardboard;
    this.ultimoOffsetReticle = -1;
    const shell = this.dialog.querySelector<HTMLElement>('#xr-shell');
    if (shell) shell.dataset.cardboard = String(this.modoCardboard);
    btn.setAttribute('aria-pressed', String(this.modoCardboard));
    btn.classList.toggle('is-active', this.modoCardboard);
    const labelSpan = btn.querySelector('span:last-child');
    if (labelSpan) labelSpan.textContent = this.modoCardboard ? 'Sair de Óculos' : 'Modo Óculos';

    this.reconstruirPinsHotspots();
    this.renderer?.definirModoCardboard(this.modoCardboard);
    this.renderHotspotCard();

    if (this.modoCardboard) {
      try {
        if (!document.fullscreenElement && typeof this.dialog.requestFullscreen === 'function') {
          await this.dialog.requestFullscreen();
        }
      } catch {
        // segue normalmente sem fullscreen
      }
      if (seq !== this.sessaoSeq || !this.dialog.open || !this.modoCardboard) {
        await this.liberarTelaCheiaEWakeLock();
        return;
      }
      await this.solicitarWakeLock(seq);
      if (seq !== this.sessaoSeq || !this.dialog.open || !this.modoCardboard) return;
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

  private montarHtmlGrid2D(vista: VistaXR): string {
    const paineis = vista.paineisGaleria || [];
    return `<div class="xr-2d-grid">${paineis
      .map(
        (p) =>
          `<figure class="xr-2d-card"><img src="./${escapeHtml(p.arquivo)}" alt="${escapeHtml(p.legenda)}" loading="lazy"/><figcaption><strong>${escapeHtml(p.titulo)}</strong><span>${escapeHtml(p.autor)} · ${escapeHtml(p.licenca)}</span></figcaption></figure>`,
      )
      .join('')}</div>`;
  }

  private montarFallbackSemWebGL(vista: VistaXR): void {
    if (this.canvasEl) this.canvasEl.hidden = true;
    const box = this.dialog.querySelector<HTMLElement>('#xr-fallback-2d');
    if (!box) return;
    box.hidden = false;

    const url2d = safeHttpsUrl(vista.panoramaUrlMobile) || safeHttpsUrl(vista.panoramaUrlFallback) || safeHttpsUrl(vista.panoramaUrl);
    const midiaHtml =
      (vista.formato === 'equirectangular' || vista.formato === 'cilindrico') && url2d
        ? `<div class="xr-2d-strip-wrap" id="xr-2d-midia-slot"><img src="${escapeHtml(url2d)}" alt="${escapeHtml(vista.titulo)}" class="xr-2d-pano-img" id="xr-2d-pano-img"/></div>`
        : `<div id="xr-2d-midia-slot">${this.montarHtmlGrid2D(vista)}</div>`;

    const hsHtml =
      vista.hotspots.length > 0
        ? `<div class="xr-2d-hotspots">${vista.hotspots
            .map((hs) => `<article class="xr-2d-hs"><h3>${escapeHtml(hs.titulo)}</h3><p>${escapeHtml(hs.texto)}</p></article>`)
            .join('')}</div>`
        : '';

    box.innerHTML =
      `<div class="xr-2d-inner">` +
      `<p class="xr-2d-aviso"><strong>Modo Panorâmico 2D (WebGL desativado):</strong> seu navegador está sem WebGL ativo; exibindo a experiência em formato 2D leve com os mesmos pontos informativos e áudio espacial.</p>` +
      `${midiaHtml}${hsHtml}</div>`;

    // Se a imagem remota 360° falhar offline no Fallback 2D, troca imediatamente pela grade local!
    const imgPano = box.querySelector<HTMLImageElement>('#xr-2d-pano-img');
    imgPano?.addEventListener('error', () => {
      const slot = box.querySelector<HTMLElement>('#xr-2d-midia-slot');
      if (slot) slot.outerHTML = this.montarHtmlGrid2D(vista);
    });

    this.atualizarStatus('pronto');
  }

  private vincularEventosGlobais(): void {
    this.keydownHandler = (ev: KeyboardEvent) => {
      if (!this.dialog.open) return;
      // Nunca sequestra atalhos do navegador/SO (Ctrl+=/- zoom de acessibilidade, Ctrl+A, Alt+Seta)
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (!this.renderer?.temWebGL()) return;
      const tag = (ev.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (ev.key === 'ArrowLeft' || ev.key === 'a' || ev.key === 'A') {
        ev.preventDefault();
        this.renderer.aplicarDeltaArraste(-9, 0);
      } else if (ev.key === 'ArrowRight' || ev.key === 'd' || ev.key === 'D') {
        ev.preventDefault();
        this.renderer.aplicarDeltaArraste(9, 0);
      } else if (ev.key === 'ArrowUp' || ev.key === 'w' || ev.key === 'W') {
        ev.preventDefault();
        this.renderer.aplicarDeltaArraste(0, 6);
      } else if (ev.key === 'ArrowDown' || ev.key === 's' || ev.key === 'S') {
        ev.preventDefault();
        this.renderer.aplicarDeltaArraste(0, -6);
      } else if (ev.key === '+' || ev.key === '=') {
        ev.preventDefault();
        this.renderer.aplicarZoomFov(-6);
      } else if (ev.key === '-' || ev.key === '_') {
        ev.preventDefault();
        this.renderer.aplicarZoomFov(6);
      } else if (ev.key === 'Home' && this.vistaAtual) {
        ev.preventDefault();
        this.renderer.definirCamera(
          this.vistaAtual.yawInicial ?? 0,
          this.vistaAtual.pitchInicial ?? 2,
          this.vistaAtual.fovInicial ?? 74,
          0,
        );
      }
    };
    window.addEventListener('keydown', this.keydownHandler);

    // Esc fecha primeiro o cartão de hotspot aberto; no segundo Esc fecha o modal XR
    this.cancelHandler = (ev: Event) => {
      if (this.hotspotAtivo) {
        ev.preventDefault();
        this.fecharHotspotCard(true);
      }
    };
    this.dialog.addEventListener('cancel', this.cancelHandler);

    this.closeHandler = () => {
      this.finalizarFechamento();
    };
    this.dialog.addEventListener('close', this.closeHandler);

    this.fullscreenHandler = () => {
      this.renderer?.redimensionar();
    };
    document.addEventListener('fullscreenchange', this.fullscreenHandler);

    this.visibilityHandler = () => {
      if (document.visibilityState === 'visible' && this.modoCardboard && this.dialog.open) {
        void this.solicitarWakeLock();
      }
    };
    document.addEventListener('visibilitychange', this.visibilityHandler);
  }

  private encerrarRecursosAtivos(): void {
    this.sessaoSeq++;
    this.cancelarStatusTimer();
    this.desativarGiroscopio();
    this.audio.destroy();
    void this.liberarTelaCheiaEWakeLock();

    if (this.keydownHandler) {
      window.removeEventListener('keydown', this.keydownHandler);
      this.keydownHandler = null;
    }
    if (this.cancelHandler) {
      this.dialog.removeEventListener('cancel', this.cancelHandler);
      this.cancelHandler = null;
    }
    if (this.closeHandler) {
      this.dialog.removeEventListener('close', this.closeHandler);
      this.closeHandler = null;
    }
    if (this.fullscreenHandler) {
      document.removeEventListener('fullscreenchange', this.fullscreenHandler);
      this.fullscreenHandler = null;
    }
    if (this.visibilityHandler) {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }

    if (this.renderer) {
      this.renderer.destroy();
      this.renderer = null;
    }

    this.pinEstados = [];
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
