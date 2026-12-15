// Componente de busca global única no cabeçalho de todas as páginas (Frente 08, passos 2, 3 e 6).
import { BASE } from '../lib/rotas';
import { escapeHtml } from '../lib/html';
import {
  buscarNoIndice,
  hrefBuscaSeguro,
  sugerirMunicipiosProximos,
  type IndiceBuscaPayload,
  type ItemBusca,
} from '../lib/buscaMotor';

const FETCH_TIMEOUT_MS = 8_000;
const DEBOUNCE_INPUT_MS = 130;

let cacheIndice: IndiceBuscaPayload | null = null;
let promessaIndice: Promise<IndiceBuscaPayload> | null = null;
let promessaTrabalhos: Promise<boolean> | null = null;
const ouvintesTrabalhos = new Set<() => void>();

async function fetchJsonComTimeout<T>(url: string, timeoutMs = FETCH_TIMEOUT_MS): Promise<T> {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    const r = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return (await r.json()) as T;
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

function carregarTrabalhosEmSegundoPlano(dados: IndiceBuscaPayload): void {
  if (!dados.particionado || !dados.trabalhosUrl || promessaTrabalhos) return;
  const urlSegura = hrefBuscaSeguro(dados.trabalhosUrl, BASE);
  if (!urlSegura) return;
  promessaTrabalhos = fetchJsonComTimeout<{ itens?: ItemBusca[] }>(urlSegura)
    .then((extra) => {
      if (Array.isArray(extra.itens) && extra.itens.length) {
        dados.itens = [...dados.itens, ...extra.itens];
        dados.particionado = false;
        for (const cb of ouvintesTrabalhos) cb();
        return true;
      }
      return false;
    })
    .catch(() => {
      promessaTrabalhos = null;
      return false;
    });
}

async function carregarIndice(): Promise<IndiceBuscaPayload> {
  if (cacheIndice) {
    carregarTrabalhosEmSegundoPlano(cacheIndice);
    return cacheIndice;
  }
  if (!promessaIndice) {
    promessaIndice = fetchJsonComTimeout<IndiceBuscaPayload>(`${BASE}/busca.json`)
      .then((dados) => {
        cacheIndice = dados;
        carregarTrabalhosEmSegundoPlano(dados);
        return dados;
      })
      .catch((err) => {
        promessaIndice = null;
        throw err;
      });
  }
  return promessaIndice;
}

function estaNoMapa(): boolean {
  const app = document.getElementById('app');
  return Boolean(app && !app.hidden);
}

export function montarBuscaGlobal(): void {
  if (typeof document === 'undefined') return;
  const barra = document.querySelector<HTMLElement>('.barra-a11y');
  if (!barra || barra.querySelector('.busca-global')) return;

  const wrap = document.createElement('div');
  wrap.className = 'busca-global';
  wrap.setAttribute('role', 'search');
  wrap.innerHTML = `
    <label class="sr-only" for="busca-global-input">Buscar cidade, lugar, rota ou pesquisa no Paraná</label>
    <input
      type="search"
      id="busca-global-input"
      class="busca-global-input"
      placeholder="Buscar cidade, lugar, rota ou pesquisa…"
      autocomplete="off"
      aria-expanded="false"
      aria-controls="busca-global-resultados"
      aria-autocomplete="list"
    />
    <span class="sr-only" id="busca-global-status" role="status" aria-live="polite"></span>
    <div id="busca-global-resultados" class="busca-global-painel" hidden role="listbox" aria-label="Resultados da busca"></div>
  `;
  barra.prepend(wrap);

  const input = wrap.querySelector<HTMLInputElement>('#busca-global-input')!;
  const painel = wrap.querySelector<HTMLElement>('#busca-global-resultados')!;
  const status = wrap.querySelector<HTMLElement>('#busca-global-status')!;

  let ativoIdx = -1;
  let renderSeq = 0;
  let debounceTimer: number | null = null;

  const cancelarDebounce = () => {
    if (debounceTimer !== null) {
      window.clearTimeout(debounceTimer);
      debounceTimer = null;
    }
  };

  const fechar = () => {
    renderSeq++;
    cancelarDebounce();
    painel.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    ativoIdx = -1;
  };

  const linksAtuais = () => [...painel.querySelectorAll<HTMLAnchorElement>('a[role="option"]')];

  const atualizarFocoOpcao = () => {
    const links = linksAtuais();
    links.forEach((a, i) => {
      const sel = i === ativoIdx;
      a.setAttribute('aria-selected', String(sel));
      a.classList.toggle('is-focado', sel);
      if (sel) a.scrollIntoView({ block: 'nearest' });
    });
  };

  const renderizar = async () => {
    const seq = ++renderSeq;
    const q = input.value.trim();
    if (q.length < 2) {
      fechar();
      status.textContent = '';
      return;
    }
    let indice: IndiceBuscaPayload;
    try {
      indice = await carregarIndice();
    } catch {
      if (seq !== renderSeq || input.value.trim() !== q) return;
      painel.innerHTML = `<p class="busca-global-vazio">Busca indisponível no momento. <a href="${BASE}/lugares/">Abrir lista de lugares</a>.</p>`;
      painel.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      return;
    }

    if (seq !== renderSeq || input.value.trim() !== q) return;

    const noMapa = estaNoMapa();
    const { total, grupos } = buscarNoIndice(indice.itens, q, 5);
    ativoIdx = -1;

    if (total === 0) {
      const sugestoes = sugerirMunicipiosProximos(indice.municipios || [], q, 3);
      status.textContent = 'Nenhum resultado encontrado.';
      painel.innerHTML = `
        <div class="busca-global-vazio">
          <p>Nada encontrado para <strong>${escapeHtml(q)}</strong>.</p>
          <p><a role="option" aria-selected="false" href="${BASE}/?cidade=">Abrir Minha cidade (todos os 399 municípios) →</a></p>
          ${
            sugestoes.length
              ? `<p class="busca-global-sugestoes">Você quis dizer: ${sugestoes
                  .map(
                    (s) =>
                      `<a role="option" aria-selected="false" href="${BASE}/?cidade=${s.id}">${escapeHtml(s.nome)}</a>`,
                  )
                  .join(' · ')}</p>`
              : ''
          }
        </div>
      `;
    } else {
      status.textContent = `${total} ${total === 1 ? 'resultado encontrado' : 'resultados encontrados'}. Use as setas para navegar.`;
      painel.innerHTML = grupos
        .map(
          (g) => `
          <div class="busca-global-grupo">
            <div class="busca-global-grupo-titulo">${escapeHtml(g.rotulo)}</div>
            ${g.itens
              .map((it) => {
                const candidato = noMapa && it.tipo === 'lugar' && it.mapaUrl ? it.mapaUrl : it.url;
                const href = hrefBuscaSeguro(candidato, BASE) || `${BASE}/lugares/`;
                return `<a role="option" aria-selected="false" class="busca-global-item" href="${escapeHtml(href)}">
                  <strong>${escapeHtml(it.titulo)}</strong>
                  ${it.cidade ? `<small>${escapeHtml(it.cidade)}</small>` : ''}
                </a>`;
              })
              .join('')}
          </div>`,
        )
        .join('');
    }
    painel.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  };

  ouvintesTrabalhos.add(() => {
    if (!painel.hidden && input.value.trim().length >= 2) {
      void renderizar();
    }
  });

  input.addEventListener('focus', () => {
    void carregarIndice();
    if (input.value.trim().length >= 2) void renderizar();
  });

  input.addEventListener('input', () => {
    cancelarDebounce();
    if (input.value.trim().length < 2) {
      fechar();
      status.textContent = '';
      return;
    }
    debounceTimer = window.setTimeout(() => {
      debounceTimer = null;
      void renderizar();
    }, DEBOUNCE_INPUT_MS);
  });

  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      fechar();
      return;
    }
    if (painel.hidden) return;
    const links = linksAtuais();
    if (!links.length) return;
    if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      ativoIdx = (ativoIdx + 1) % links.length;
      atualizarFocoOpcao();
    } else if (ev.key === 'ArrowUp') {
      ev.preventDefault();
      ativoIdx = (ativoIdx - 1 + links.length) % links.length;
      atualizarFocoOpcao();
    } else if (ev.key === 'Enter' && ativoIdx >= 0 && links[ativoIdx]) {
      ev.preventDefault();
      links[ativoIdx].click();
    }
  });

  document.addEventListener('click', (ev) => {
    if (!wrap.contains(ev.target as Node)) fechar();
  });
}
