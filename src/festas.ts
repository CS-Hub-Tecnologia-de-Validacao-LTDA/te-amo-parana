// Filtros sincronizados por URL na página /festas/ (Frente 06, passo 6 — reaproveita padrão da Frente 08).
import { safeReplaceState } from './lib/destino';

function normalizar(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function abrirFestas(raiz: HTMLElement): void {
  const buscaEl = raiz.querySelector<HTMLInputElement>('[data-festas-busca]');
  const mesEl = raiz.querySelector<HTMLSelectElement>('[data-festas-mes]');
  const eixoEl = raiz.querySelector<HTMLSelectElement>('[data-festas-eixo]');
  const terrEl = raiz.querySelector<HTMLSelectElement>('[data-festas-territorio]');
  const limparEl = raiz.querySelector<HTMLButtonElement>('[data-festas-limpar]');
  const statusEl = raiz.querySelector<HTMLElement>('[data-festas-status]');
  const cards = Array.from(raiz.querySelectorAll<HTMLElement>('[data-festa-card]'));
  const grupos = Array.from(raiz.querySelectorAll<HTMLElement>('[data-festa-grupo]'));
  if (!cards.length) return;

  const params = new URLSearchParams(location.search);
  if (buscaEl && params.get('busca')) buscaEl.value = params.get('busca') || '';
  if (mesEl && params.get('mes')) mesEl.value = params.get('mes') || '';
  if (eixoEl && params.get('eixo')) eixoEl.value = params.get('eixo') || '';
  if (terrEl && params.get('territorio')) terrEl.value = params.get('territorio') || '';

  let urlTimer: number | null = null;
  const sincronizarUrlAgora = () => {
    const mes = mesEl?.value || '';
    const eixo = eixoEl?.value || '';
    const terr = terrEl?.value || '';
    const p = new URLSearchParams();
    if (buscaEl?.value.trim()) p.set('busca', buscaEl.value.trim());
    if (mes) p.set('mes', mes);
    if (eixo) p.set('eixo', eixo);
    if (terr) p.set('territorio', terr);
    const qs = p.toString();
    safeReplaceState(null, qs ? `${location.pathname}?${qs}` : location.pathname);
  };

  const aplicar = (sincronizarUrl: boolean, debounceUrl = false) => {
    const q = normalizar(buscaEl?.value || '');
    const mes = mesEl?.value || '';
    const eixo = eixoEl?.value || '';
    const terr = terrEl?.value || '';

    let visiveis = 0;
    for (const card of cards) {
      const okBusca = !q || (card.dataset.busca || '').includes(q);
      const okMes = !mes || card.dataset.mes === mes;
      const okEixo = !eixo || card.dataset.eixo === eixo;
      const okTerr = !terr || card.dataset.territorio === terr;
      const ok = okBusca && okMes && okEixo && okTerr;
      card.hidden = !ok;
      if (ok) visiveis++;
    }

    for (const g of grupos) {
      const algum = g.querySelector('[data-festa-card]:not([hidden])');
      g.hidden = !algum;
    }

    if (statusEl) {
      statusEl.textContent =
        visiveis === cards.length
          ? `${cards.length} festas fixas registradas no Paraná.`
          : `${visiveis} de ${cards.length} festas correspondem aos filtros.`;
    }

    if (sincronizarUrl) {
      if (urlTimer !== null) {
        window.clearTimeout(urlTimer);
        urlTimer = null;
      }
      if (debounceUrl) {
        urlTimer = window.setTimeout(() => {
          urlTimer = null;
          sincronizarUrlAgora();
        }, 250);
      } else {
        sincronizarUrlAgora();
      }
    }
  };

  raiz.querySelector<HTMLFormElement>('.hub-filtros')?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    aplicar(true);
  });
  buscaEl?.addEventListener('input', () => aplicar(true, true));
  mesEl?.addEventListener('change', () => aplicar(true));
  eixoEl?.addEventListener('change', () => aplicar(true));
  terrEl?.addEventListener('change', () => aplicar(true));
  limparEl?.addEventListener('click', () => {
    if (buscaEl) buscaEl.value = '';
    if (mesEl) mesEl.value = '';
    if (eixoEl) eixoEl.value = '';
    if (terrEl) terrEl.value = '';
    aplicar(true);
  });

  aplicar(false);
}
