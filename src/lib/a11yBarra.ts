// Barra persistente de acessibilidade (Frente 04, passos 3 e 6 — decisão D3: VLibras sob demanda).
import { BASE } from './rotas.ts';
import { safeStorageGet, safeStorageSet } from './html.ts';

const CHAVE_STORAGE = 'te-amo-parana-a11y';
const VLIBRAS_TIMEOUT_MS = 10_000;

export interface PrefsA11y {
  contraste: boolean;
  fonte: 0 | 1 | 2;
}

type IdiomaUi = 'pt' | 'en' | 'es';
type EstadoVLibras = 'idle' | 'loading' | 'ready';

const TEXTOS_A11Y: Record<
  IdiomaUi,
  {
    contrasteOn: string;
    contrasteOff: string;
    fonte0: string;
    fonte1: string;
    fonte2: string;
    vlibrasOffline: string;
    vlibrasCarregando: string;
    vlibrasTimeout: string;
    vlibrasPronto: string;
    vlibrasErro: string;
    vlibrasIndisponivel: string;
  }
> = {
  pt: {
    contrasteOn: 'Alto contraste ativado.',
    contrasteOff: 'Alto contraste desativado.',
    fonte0: 'Tamanho de fonte padrão.',
    fonte1: 'Fonte ampliada (A+).',
    fonte2: 'Fonte extra ampliada (A++).',
    vlibrasOffline: 'Sem conexão no momento para carregar o VLibras.',
    vlibrasCarregando: 'Carregando tradutor VLibras sob demanda...',
    vlibrasTimeout: 'Tempo esgotado ao carregar o VLibras. Tente novamente.',
    vlibrasPronto: 'VLibras carregado. Use o botão azul na lateral direita.',
    vlibrasErro: 'Não foi possível iniciar o VLibras neste navegador.',
    vlibrasIndisponivel: 'VLibras indisponível no momento.',
  },
  en: {
    contrasteOn: 'High contrast enabled.',
    contrasteOff: 'High contrast disabled.',
    fonte0: 'Default font size.',
    fonte1: 'Larger font size (A+).',
    fonte2: 'Extra large font size (A++).',
    vlibrasOffline: 'Offline: unable to load VLibras right now.',
    vlibrasCarregando: 'Loading VLibras sign language translator on demand...',
    vlibrasTimeout: 'Timed out loading VLibras. Please try again.',
    vlibrasPronto: 'VLibras loaded. Use the blue button on the right side.',
    vlibrasErro: 'Could not start VLibras in this browser.',
    vlibrasIndisponivel: 'VLibras is unavailable right now.',
  },
  es: {
    contrasteOn: 'Alto contraste activado.',
    contrasteOff: 'Alto contraste desactivado.',
    fonte0: 'Tamaño de fuente estándar.',
    fonte1: 'Fuente ampliada (A+).',
    fonte2: 'Fuente extra ampliada (A++).',
    vlibrasOffline: 'Sin conexión en este momento para cargar VLibras.',
    vlibrasCarregando: 'Cargando traductor VLibras bajo demanda...',
    vlibrasTimeout: 'Tiempo agotado al cargar VLibras. Intente nuevamente.',
    vlibrasPronto: 'VLibras cargado. Use el botón azul en el lateral derecho.',
    vlibrasErro: 'No fue posible iniciar VLibras en este navegador.',
    vlibrasIndisponivel: 'VLibras no disponible en este momento.',
  },
};

function idiomaDocumento(): IdiomaUi {
  if (typeof document === 'undefined') return 'pt';
  const lang = (document.documentElement?.lang || 'pt-BR').toLowerCase();
  if (lang.startsWith('en')) return 'en';
  if (lang.startsWith('es')) return 'es';
  return 'pt';
}

let vlibrasEstado: EstadoVLibras = 'idle';

export function resetarEstadoVLibras(): void {
  vlibrasEstado = 'idle';
}

export function obterEstadoVLibras(): EstadoVLibras {
  return vlibrasEstado;
}

export function carregarPrefsA11y(): PrefsA11y {
  try {
    const raw = safeStorageGet('local', CHAVE_STORAGE);
    if (!raw) return { contraste: false, fonte: 0 };
    const parsed = JSON.parse(raw) as Partial<PrefsA11y>;
    const fonte = parsed.fonte === 1 || parsed.fonte === 2 ? parsed.fonte : 0;
    return { contraste: Boolean(parsed.contraste), fonte };
  } catch {
    return { contraste: false, fonte: 0 };
  }
}

export function salvarPrefsA11y(prefs: PrefsA11y): void {
  safeStorageSet('local', CHAVE_STORAGE, JSON.stringify(prefs));
}

export function aplicarPrefsNoDocumento(prefs: PrefsA11y): void {
  if (typeof document === 'undefined') return;
  const html = document.documentElement;
  html.classList.toggle('a11y-contraste', prefs.contraste);
  html.classList.toggle('a11y-fonte-1', prefs.fonte === 1);
  html.classList.toggle('a11y-fonte-2', prefs.fonte === 2);
}

function carregarVLibrasSobDemanda(statusEl: HTMLElement | null, btn: HTMLButtonElement): void {
  const txt = TEXTOS_A11Y[idiomaDocumento()];
  if (vlibrasEstado === 'ready') {
    const acesso = document.querySelector<HTMLElement>('[vw-access-button]');
    acesso?.click();
    return;
  }
  if (vlibrasEstado === 'loading') return;

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    btn.setAttribute('aria-pressed', 'false');
    if (statusEl) statusEl.textContent = txt.vlibrasOffline;
    return;
  }

  vlibrasEstado = 'loading';
  btn.setAttribute('aria-pressed', 'true');
  if (statusEl) statusEl.textContent = txt.vlibrasCarregando;

  if (!document.querySelector('[vw]')) {
    const wrap = document.createElement('div');
    wrap.setAttribute('vw', '');
    wrap.className = 'enabled';
    wrap.innerHTML =
      '<div vw-access-button class="active"></div><div vw-plugin-wrapper><div class="vw-plugin-top-wrapper"></div></div>';
    document.body.appendChild(wrap);
  }

  for (const antigo of document.querySelectorAll('script[data-vlibras-script]')) {
    antigo.remove();
  }

  const script = document.createElement('script');
  script.dataset.vlibrasScript = '1';
  script.src = 'https://vlibras.gov.br/app/vlibras-plugin.js';
  script.async = true;
  script.referrerPolicy = 'no-referrer';

  let encerrado = false;
  const falhar = (mensagem: string) => {
    if (encerrado) return;
    encerrado = true;
    clearTimeout(timer);
    if (vlibrasEstado !== 'ready') {
      vlibrasEstado = 'idle';
      btn.setAttribute('aria-pressed', 'false');
    }
    script.remove();
    if (statusEl) statusEl.textContent = mensagem;
  };

  const timer = setTimeout(() => {
    falhar(txt.vlibrasTimeout);
  }, VLIBRAS_TIMEOUT_MS);

  script.onload = () => {
    if (encerrado) return;
    encerrado = true;
    clearTimeout(timer);
    try {
      const w = window as unknown as { VLibras?: { Widget: new (url: string) => unknown } };
      if (w.VLibras?.Widget) {
        new w.VLibras.Widget('https://vlibras.gov.br/app');
        vlibrasEstado = 'ready';
        if (statusEl) statusEl.textContent = txt.vlibrasPronto;
      } else {
        vlibrasEstado = 'idle';
        btn.setAttribute('aria-pressed', 'false');
        script.remove();
        if (statusEl) statusEl.textContent = txt.vlibrasErro;
      }
    } catch {
      vlibrasEstado = 'idle';
      btn.setAttribute('aria-pressed', 'false');
      script.remove();
      if (statusEl) statusEl.textContent = txt.vlibrasErro;
    }
  };

  script.onerror = () => {
    falhar(txt.vlibrasIndisponivel);
  };

  document.head.appendChild(script);
}

export function montarBarraAcessibilidade(): void {
  if (typeof document === 'undefined') return;
  let prefs = carregarPrefsA11y();
  aplicarPrefsNoDocumento(prefs);

  let barra = document.querySelector<HTMLElement>('.barra-a11y');
  if (!barra) {
    barra = document.createElement('nav');
    barra.className = 'barra-a11y';
    barra.setAttribute('aria-label', 'Recursos de acessibilidade');
    barra.innerHTML = `
      <div class="barra-a11y-grupo" role="group" aria-label="Tamanho da fonte">
        <button type="button" data-a11y-fonte="0" aria-label="Fonte tamanho padrão" aria-pressed="true">A</button>
        <button type="button" data-a11y-fonte="1" aria-label="Aumentar fonte (nível 1)" aria-pressed="false">A+</button>
        <button type="button" data-a11y-fonte="2" aria-label="Aumentar fonte (nível 2)" aria-pressed="false">A++</button>
      </div>
      <button type="button" data-a11y-contraste aria-pressed="false">Alto contraste</button>
      <button type="button" data-a11y-libras aria-pressed="false" title="Carregar tradutor oficial VLibras sob demanda">Libras</button>
      <a href="${BASE}/acessibilidade/">Acessibilidade</a>
      <span class="barra-a11y-status" role="status" aria-live="polite"></span>
    `;
    const pular = document.querySelector('.pular-conteudo');
    if (pular) pular.after(barra);
    else document.body.prepend(barra);
  }

  const statusEl = barra.querySelector<HTMLElement>('.barra-a11y-status');
  const btnContraste = barra.querySelector<HTMLButtonElement>('[data-a11y-contraste]');
  const btnLibras = barra.querySelector<HTMLButtonElement>('[data-a11y-libras]');
  const botoesFonte = [...barra.querySelectorAll<HTMLButtonElement>('[data-a11y-fonte]')];

  const sincronizar = () => {
    aplicarPrefsNoDocumento(prefs);
    btnContraste?.setAttribute('aria-pressed', String(prefs.contraste));
    for (const b of botoesFonte) {
      b.setAttribute('aria-pressed', String(Number(b.dataset.a11yFonte) === prefs.fonte));
    }
  };

  sincronizar();

  if (barra.dataset.a11yLigada === '1') return;
  barra.dataset.a11yLigada = '1';

  btnContraste?.addEventListener('click', () => {
    prefs = { ...prefs, contraste: !prefs.contraste };
    salvarPrefsA11y(prefs);
    sincronizar();
    const txt = TEXTOS_A11Y[idiomaDocumento()];
    if (statusEl) statusEl.textContent = prefs.contraste ? txt.contrasteOn : txt.contrasteOff;
  });

  for (const b of botoesFonte) {
    b.addEventListener('click', () => {
      const nivel = Number(b.dataset.a11yFonte);
      prefs = { ...prefs, fonte: nivel === 1 || nivel === 2 ? nivel : 0 };
      salvarPrefsA11y(prefs);
      sincronizar();
      const txt = TEXTOS_A11Y[idiomaDocumento()];
      if (statusEl) {
        statusEl.textContent = prefs.fonte === 0 ? txt.fonte0 : prefs.fonte === 1 ? txt.fonte1 : txt.fonte2;
      }
    });
  }

  btnLibras?.addEventListener('click', () => {
    carregarVLibrasSobDemanda(statusEl, btnLibras);
  });

  window.addEventListener('storage', (ev) => {
    if (ev.key === CHAVE_STORAGE) {
      prefs = carregarPrefsA11y();
      sincronizar();
    }
  });
}
