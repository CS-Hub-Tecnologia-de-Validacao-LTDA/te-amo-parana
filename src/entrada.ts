import { montarRetomada } from './lib/viagem';
import { tentarRecarregarPorNovaVersao } from './lib/chunkRecovery';
import { abreAtlas, lerEndereco, safeReplaceState } from './lib/destino';
import { BASE, semBase } from './lib/rotas';
import { registrarUsoNcs } from './lib/usoNcs';
import '@fontsource/fraunces/latin-700.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import './styles/capa.css';
import './styles/acessibilidade.css';
import './styles/passeios.css';
import { montarBarraAcessibilidade } from './lib/a11yBarra';
import { montarBuscaGlobal } from './components/BuscaGlobal';
import './styles/quarto-ano.css';

montarBarraAcessibilidade();
montarBuscaGlobal();

// Telemetria agregada sem cookies / sem PII para a NCS (somente sob ncs.org.br)
registrarUsoNcs('abriu', 'sessao');
const caminhoAtual = semBase(location.pathname);
if (caminhoAtual.startsWith('/escola') || caminhoAtual.startsWith('/agenda-2030')) {
  registrarUsoNcs('escola', caminhoAtual);
} else if (caminhoAtual.startsWith('/aula') || caminhoAtual.startsWith('/quarto-ano')) {
  registrarUsoNcs('aula', caminhoAtual);
}

const url = lerEndereco();
if (url.searchParams.get('foto') === 'cwb-passeio-ponte') {
  location.replace(BASE + '/lugar/cwb-passeio-publico/');
}
const retrato = document.querySelector<HTMLElement>('[data-retrato]');
const indice = document.querySelector<HTMLElement>('[data-lugares]');
if (retrato && abreAtlas(new URLSearchParams(location.search))) {
  try {
    if (history.state?.painel) sessionStorage.setItem('te-amo:reabrir', JSON.stringify({
      destino: url.href, painel: history.state.painel,
    }));
  } catch { /* a ficha continua acessível */ }
  location.replace(url.href);
} else if (document.getElementById('app') && abreAtlas(url.searchParams)) {
  registrarUsoNcs('explorou_mapa', 'sessao');
  try {
    const item = sessionStorage.getItem('te-amo:reabrir');
    sessionStorage.removeItem('te-amo:reabrir');
    const contexto = item && JSON.parse(item);
    if (contexto?.destino === location.href && typeof contexto.painel?.busca === 'string'
        && ['explorar', 'roteiros'].includes(contexto.painel.aba))
      safeReplaceState({ ...history.state, painel: contexto.painel });
  } catch { /* a ficha continua acessível */ }
  if (!document.querySelector('base')) {
    const base = document.createElement('base');
    base.href = BASE + '/';
    document.head.prepend(base);
  }
  document.getElementById('edicao')?.remove();
  document.querySelector<HTMLAnchorElement>('.pular-conteudo')?.setAttribute('href', '#painel-lateral');
  const app = document.getElementById('app')!;
  const ws = document.getElementById('workspace');
  if (ws) ws.setAttribute('role', 'main');
  if (!app.querySelector('h1')) {
    const h1 = document.createElement('h1');
    h1.className = 'sr-only';
    h1.textContent = 'Te Amo Paraná — Mapa Cultural e Turístico Interativo';
    app.prepend(h1);
  }
  const carregando = document.createElement('div');
  carregando.className = 'preparar-guia';
  carregando.setAttribute('role','status');
  carregando.textContent = document.title.split(' — ')[0];
  app.before(carregando);
  const recuperarEntrada = (evento: Event) => {
    if (tentarRecarregarPorNovaVersao()) evento.preventDefault();
  };
  window.addEventListener('vite:preloadError', recuperarEntrada);
  import('./main').finally(() => {
    window.removeEventListener('vite:preloadError', recuperarEntrada);
  }).catch(() => {
    const aviso = document.createElement('p');
    aviso.className = 'erro-carregar';
    aviso.textContent = 'Não foi possível carregar o guia. ';
    const tentar = document.createElement('a');
    tentar.href = location.href;
    tentar.textContent = 'Reabrir a página';
    aviso.append(tentar);
    carregando.remove();
    app.replaceWith(aviso);
  });
} else {
  document.getElementById('app')?.remove();
  const retomada = document.querySelector<HTMLElement>('.retomada');
  if (retomada) montarRetomada(retomada);
  const btnImprimirCidade = document.querySelector<HTMLButtonElement>('[data-imprimir-cidade]');
  if (btnImprimirCidade) {
    btnImprimirCidade.addEventListener('click', () => {
      registrarUsoNcs('plano_aula_impresso', caminhoAtual);
      window.print();
    });
  }
  const imprimir = document.getElementById('imprimir-ano');
  if (imprimir) {
    imprimir.hidden = false;
    imprimir.addEventListener('click', () => {
      registrarUsoNcs('plano_aula_impresso', caminhoAtual);
      window.print();
    });
    const retorno = document.getElementById('retorno')!;
    const pistas = document.querySelector<HTMLDetailsElement>('#descoberta')!;
    const opcoes = document.querySelectorAll<HTMLButtonElement>('[data-escolha]');
    opcoes.forEach(opcao => opcao.addEventListener('click', () => {
      opcoes.forEach(item => item.setAttribute('aria-pressed', String(item === opcao)));
      const certa = opcao.dataset.escolha === 'sim';
      retorno.textContent = certa ? 'Isso mesmo!' : 'Releia as pistas e tente outra vez.';
      pistas.open = certa;
      if (certa) registrarUsoNcs('quarto_ano_quiz_concluido', caminhoAtual);
    }));
  }
  if (retrato) {
    registrarUsoNcs('lugar', retrato.dataset.retrato);
    retrato.querySelectorAll<HTMLAnchorElement>('[data-gps-cta]').forEach(a => {
      a.addEventListener('click', () => registrarUsoNcs('rota_gps', retrato.dataset.retrato));
    });
  }
  if (retrato || indice) void import('./lugares').then(m => {
    if (retrato) m.abrirRetrato(retrato);
    if (indice) m.abrirIndice(indice);
  }).catch(() => tentarRecarregarPorNovaVersao());
  const festasEl = document.querySelector<HTMLElement>('[data-festas]');
  if (festasEl) void import('./festas').then(m => m.abrirFestas(festasEl))
    .catch(() => tentarRecarregarPorNovaVersao());
  const bussola = document.querySelector<HTMLElement>('[data-bussola]');
  if (bussola) {
    if (bussola.dataset.bussola === 'partida') registrarUsoNcs('bussola', semBase(location.pathname));
    void import('./bussola').then(m => m.abrirBussola(bussola))
      .catch(() => tentarRecarregarPorNovaVersao());
  }
  const atlas = document.querySelector<HTMLElement>('[data-colecao]');
  if (atlas) void import('./atlas').then(m=>m.abrirAtlas(atlas)).catch(()=>{
    if (tentarRecarregarPorNovaVersao()) return;
    atlas.querySelector('.at-instrucao')!.textContent='Não foi possível abrir o atlas. Tente recarregar a página.';
  });
  const bilhetes = document.querySelector<HTMLElement>('[data-passeios]');
  if (bilhetes) {
    if (bilhetes.dataset.passeios) registrarUsoNcs('passeio', bilhetes.dataset.passeios);
    void import('./passeios').then((m) => m.montarPasseios(bilhetes))
      .catch(() => tentarRecarregarPorNovaVersao());
  }
  const compartilhar = document.querySelector<HTMLButtonElement>('#enviar');
  const mensagem = document.getElementById('aviso-envio');
  if (compartilhar && mensagem && (navigator.share || navigator.clipboard)) {
    compartilhar.hidden = false;
    compartilhar.addEventListener('click',async()=>{
      const partilha = new URL(document.querySelector<HTMLLinkElement>('link[rel=canonical]')!.href);
      const percurso = retrato?.querySelector<HTMLElement>('[data-percurso]')?.dataset.percurso;
      if (percurso && percurso === url.searchParams.get('passeio')) partilha.searchParams.set('passeio', percurso);
      if (bussola) {
        const { temaAtivo, alvoAtivo } = bussola.dataset;
        if (temaAtivo && (alvoAtivo || temaAtivo !== 'tudo')) partilha.searchParams.set('tema', temaAtivo);
        if (alvoAtivo) partilha.searchParams.set('ver', alvoAtivo);
      }
      const link = partilha.href;
      try {
        if (navigator.share) await navigator.share({title: document.title, url:link});
        else {
          await navigator.clipboard.writeText(link);
          mensagem.textContent = 'Link copiado!';
        }
        registrarUsoNcs('compartilhou', caminhoAtual);
      } catch (e) {
        if (!(e instanceof Error && e.name === 'AbortError')) mensagem.textContent = link;
      }
    });
  }
}

document.addEventListener('click', (ev) => {
  const link = (ev.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[href^="https://ncs.org.br/"], a[href^="https://www.ncs.org.br/"]');
  if (!link) return;
  const path = new URL(link.href).pathname;
  if (!path.startsWith('/te-amo-parana')) {
    registrarUsoNcs('visitou_ncs', path);
  }
});

// Abre <details> fechados durante a impressão escolar (fichas de lugares e referências extras) e restaura depois.
let abertosNaImpressao: HTMLDetailsElement[] = [];
window.addEventListener('beforeprint', () => {
  abertosNaImpressao = [];
  document.querySelectorAll<HTMLDetailsElement>('#edicao details:not([open])').forEach((d) => {
    d.open = true;
    abertosNaImpressao.push(d);
  });
});
window.addEventListener('afterprint', () => {
  for (const d of abertosNaImpressao) d.open = false;
  abertosNaImpressao = [];
});

// Service Worker minimalista (apenas em HTTPS) para resiliência em escolas e redes 3G/4G rurais.
if (typeof window !== 'undefined' && location.protocol === 'https:' && 'serviceWorker' in navigator) {
  window.addEventListener(
    'load',
    () => {
      void navigator.serviceWorker.register(`${BASE}/sw.js`, { scope: `${BASE}/` }).catch(() => {});
    },
    { once: true },
  );
}
