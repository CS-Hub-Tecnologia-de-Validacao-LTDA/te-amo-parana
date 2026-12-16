// Componente de busca global única no cabeçalho de todas as páginas (Frente 08, passos 2, 3 e 6).
import { BASE } from '../lib/rotas.ts';
import { escapeHtml } from '../lib/html.ts';
import {
  DEFINICAO_PESQUISA_REGIONAL,
  DEFINICAO_PESQUISA_REGIONAL_EN,
  DEFINICAO_PESQUISA_REGIONAL_ES,
} from '../lib/segundoNivel.ts';
import {
  buscarNoIndice,
  hrefBuscaSeguro,
  sugerirMunicipiosProximos,
  type IndiceBuscaPayload,
  type ItemBusca,
  type TipoItemBusca,
} from '../lib/buscaMotor.ts';

const FETCH_TIMEOUT_MS = 8_000;
const DEBOUNCE_INPUT_MS = 130;

type IdiomaBusca = 'pt' | 'en' | 'es';

const TEXTOS_BUSCA: Record<
  IdiomaBusca,
  {
    label: string;
    placeholder: string;
    resultadosLabel: string;
    indisponivel: string;
    abrirLista: string;
    nenhumStatus: string;
    nadaPara: string;
    abrirMinhaCidade: string;
    voceQuisDizer: string;
    encontrados: (n: number) => string;
    grupos: Record<TipoItemBusca, string>;
  }
> = {
  pt: {
    label: 'Buscar cidade, lugar, rota ou referência no Paraná',
    placeholder: 'Buscar cidade, lugar, rota ou referência…',
    resultadosLabel: 'Resultados da busca',
    indisponivel: 'Busca indisponível no momento.',
    abrirLista: 'Abrir lista de lugares',
    nenhumStatus: 'Nenhum resultado encontrado.',
    nadaPara: 'Nada encontrado para',
    abrirMinhaCidade: 'Abrir Minha cidade (todos os 399 municípios) →',
    voceQuisDizer: 'Você quis dizer:',
    encontrados: (n) => `${n} ${n === 1 ? 'resultado encontrado' : 'resultados encontrados'}. Use as setas para navegar.`,
    grupos: { cidade: 'Cidades', lugar: 'Lugares', rota: 'Rotas e passeios', festa: 'Festas', trabalho: 'Referências' },
  },
  en: {
    label: 'Search city, place, route or reference in Paraná',
    placeholder: 'Search city, place, route or reference…',
    resultadosLabel: 'Search results',
    indisponivel: 'Search is unavailable right now.',
    abrirLista: 'Open list of places',
    nenhumStatus: 'No results found.',
    nadaPara: 'No results for',
    abrirMinhaCidade: 'Open My City (all 399 municipalities, PT) →',
    voceQuisDizer: 'Did you mean:',
    encontrados: (n) => `${n} ${n === 1 ? 'result found' : 'results found'}. Use arrow keys to navigate.`,
    grupos: { cidade: 'Cities', lugar: 'Places', rota: 'Routes', festa: 'Festivals', trabalho: 'References' },
  },
  es: {
    label: 'Buscar ciudad, lugar, ruta o referencia en Paraná',
    placeholder: 'Buscar ciudad, lugar, ruta o referencia…',
    resultadosLabel: 'Resultados de búsqueda',
    indisponivel: 'Búsqueda no disponible en este momento.',
    abrirLista: 'Abrir lista de lugares',
    nenhumStatus: 'Ningún resultado encontrado.',
    nadaPara: 'Nada encontrado para',
    abrirMinhaCidade: 'Abrir Mi ciudad (los 399 municipios, PT) →',
    voceQuisDizer: 'Quizás quiso decir:',
    encontrados: (n) => `${n} ${n === 1 ? 'resultado encontrado' : 'resultados encontrados'}. Use las flechas para navegar.`,
    grupos: { cidade: 'Ciudades', lugar: 'Lugares', rota: 'Rutas', festa: 'Fiestas', trabalho: 'Referencias' },
  },
};

function idiomaBuscaAtual(): IdiomaBusca {
  if (typeof document === 'undefined') return 'pt';
  const lang = (document.documentElement?.lang || 'pt-BR').toLowerCase();
  if (lang.startsWith('en')) return 'en';
  if (lang.startsWith('es')) return 'es';
  return 'pt';
}

let cacheIndice: IndiceBuscaPayload | null = null;
let promessaIndice: Promise<IndiceBuscaPayload> | null = null;
let promessaTrabalhos: Promise<boolean> | null = null;
const ouvintesTrabalhos = new Set<() => void>();

export function resetarCacheBusca(): void {
  cacheIndice = null;
  promessaIndice = null;
  promessaTrabalhos = null;
  ouvintesTrabalhos.clear();
}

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
    return cacheIndice;
  }
  if (!promessaIndice) {
    promessaIndice = fetchJsonComTimeout<IndiceBuscaPayload>(`${BASE}/busca.json`)
      .then((dados) => {
        cacheIndice = dados;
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

  const idioma = idiomaBuscaAtual();
  const txt = TEXTOS_BUSCA[idioma];
  const wrap = document.createElement('div');
  wrap.className = 'busca-global';
  wrap.setAttribute('role', 'search');
  wrap.innerHTML = `
    <label class="sr-only" for="busca-global-input">${escapeHtml(txt.label)}</label>
    <input
      type="search"
      id="busca-global-input"
      class="busca-global-input"
      role="combobox"
      placeholder="${escapeHtml(txt.placeholder)}"
      autocomplete="off"
      aria-expanded="false"
      aria-controls="busca-global-resultados"
      aria-autocomplete="list"
    />
    <span class="sr-only" id="busca-global-status" role="status" aria-live="polite"></span>
    <div id="busca-global-resultados" class="busca-global-painel" hidden role="listbox" aria-label="${escapeHtml(txt.resultadosLabel)}"></div>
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

  const limparActiveDescendant = () => {
    if (typeof input.removeAttribute === 'function') input.removeAttribute('aria-activedescendant');
    else input.setAttribute('aria-activedescendant', '');
  };

  const fechar = () => {
    renderSeq++;
    cancelarDebounce();
    painel.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    limparActiveDescendant();
    ativoIdx = -1;
  };

  const linksAtuais = () => [...painel.querySelectorAll<HTMLAnchorElement>('a[role="option"]')];

  const atualizarFocoOpcao = () => {
    const links = linksAtuais();
    let ativoId = '';
    links.forEach((a, i) => {
      const sel = i === ativoIdx;
      a.setAttribute('aria-selected', String(sel));
      a.classList.toggle('is-focado', sel);
      if (sel) {
        if (a.id) ativoId = a.id;
        a.scrollIntoView({ block: 'nearest' });
      }
    });
    if (ativoId) input.setAttribute('aria-activedescendant', ativoId);
    else limparActiveDescendant();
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
      painel.innerHTML = `<p class="busca-global-vazio">${escapeHtml(txt.indisponivel)} <a href="${BASE}/lugares/">${escapeHtml(txt.abrirLista)}</a>.</p>`;
      painel.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      return;
    }

    if (seq !== renderSeq || input.value.trim() !== q) return;
    if (q.length >= 3 && indice.particionado) {
      carregarTrabalhosEmSegundoPlano(indice);
    }

    const noMapa = estaNoMapa();
    const { total, grupos } = buscarNoIndice(indice.itens, q, 5);
    ativoIdx = -1;
    limparActiveDescendant();
    let optSeq = 0;

    if (total === 0) {
      const sugestoes = sugerirMunicipiosProximos(indice.municipios || [], q, 3);
      status.textContent = txt.nenhumStatus;
      painel.innerHTML = `
        <div class="busca-global-vazio">
          <p>${escapeHtml(txt.nadaPara)} <strong>${escapeHtml(q)}</strong>.</p>
          <p><a id="busca-global-opt-${optSeq++}" role="option" aria-selected="false" href="${BASE}/?cidade=">${escapeHtml(txt.abrirMinhaCidade)}</a></p>
          ${
            sugestoes.length
              ? `<p class="busca-global-sugestoes">${escapeHtml(txt.voceQuisDizer)} ${sugestoes
                  .map(
                    (s) =>
                      `<a id="busca-global-opt-${optSeq++}" role="option" aria-selected="false" href="${BASE}/?cidade=${s.id}">${escapeHtml(s.nome)}</a>`,
                  )
                  .join(' · ')}</p>`
              : ''
          }
        </div>
      `;
    } else {
      status.textContent = txt.encontrados(total);
      painel.innerHTML = grupos
        .map(
          (g) => `
          <div class="busca-global-grupo">
            <div class="busca-global-grupo-titulo">${escapeHtml(txt.grupos[g.tipo] || g.rotulo)}</div>
            ${g.itens
              .map((it) => {
                const candidato = noMapa && it.tipo === 'lugar' && it.mapaUrl ? it.mapaUrl : it.url;
                const href = hrefBuscaSeguro(candidato, BASE) || `${BASE}/lugares/`;
                const tituloRegional = it.regional
                  ? idioma === 'en'
                    ? DEFINICAO_PESQUISA_REGIONAL_EN
                    : idioma === 'es'
                      ? DEFINICAO_PESQUISA_REGIONAL_ES
                      : DEFINICAO_PESQUISA_REGIONAL
                  : '';
                return `<a id="busca-global-opt-${optSeq++}" role="option" aria-selected="false" class="busca-global-item" href="${escapeHtml(href)}"${tituloRegional ? ` title="${escapeHtml(tituloRegional)}"` : ''}>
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
