// Componente de busca global única no cabeçalho de todas as páginas (Frente 08, passos 2, 3 e 6).
import { BASE } from '../lib/rotas';
import { escapeHtml } from '../lib/html';
import {
  buscarNoIndice,
  sugerirMunicipiosProximos,
  type IndiceBuscaPayload,
  type ItemBusca,
} from '../lib/buscaMotor';

let cacheIndice: IndiceBuscaPayload | null = null;
let promessaIndice: Promise<IndiceBuscaPayload> | null = null;

async function carregarIndice(): Promise<IndiceBuscaPayload> {
  if (cacheIndice) return cacheIndice;
  if (!promessaIndice) {
    promessaIndice = fetch(`${BASE}/busca.json`)
      .then((r) => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json() as Promise<IndiceBuscaPayload>;
      })
      .then(async (dados) => {
        if (dados.particionado && dados.trabalhosUrl) {
          try {
            const extra = (await (await fetch(dados.trabalhosUrl)).json()) as { itens?: ItemBusca[] };
            if (Array.isArray(extra.itens)) {
              dados.itens = [...dados.itens, ...extra.itens];
            }
          } catch {
            // Mantém busca principal funcionando mesmo se o chunk de trabalhos falhar
          }
        }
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
  const noMapa = Boolean(document.getElementById('app') && !document.getElementById('app')?.hidden);

  let ativoIdx = -1;

  const fechar = () => {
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
      painel.innerHTML = `<p class="busca-global-vazio">Busca indisponível no momento. <a href="${BASE}/lugares/">Abrir lista de lugares</a>.</p>`;
      painel.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      return;
    }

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
                const href = noMapa && it.tipo === 'lugar' && it.mapaUrl ? it.mapaUrl : it.url;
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

  input.addEventListener('focus', () => {
    void carregarIndice();
    if (input.value.trim().length >= 2) void renderizar();
  });

  input.addEventListener('input', () => {
    void renderizar();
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
