import { montarRetomada } from './lib/viagem';
import { tentarRecarregarPorNovaVersao } from './lib/chunkRecovery';
import { abreAtlas, lerEndereco } from './lib/destino';
import '@fontsource/fraunces/latin-700.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import './styles/capa.css';
import './styles/passeios.css';
import { montarPasseios } from './passeios';
import './styles/quarto-ano.css';

// As páginas de compartilhamento já chegam com título, foto e texto no HTML.
// Só o atlas usa o motor de mapas. As capas e as histórias funcionam sem ele.
const url = lerEndereco();
if (url.searchParams.get('foto') === 'cwb-passeio-ponte') {
  location.replace('/lugar/cwb-passeio-publico/');
}
const retrato = document.querySelector<HTMLElement>('[data-retrato]');
const indice = document.querySelector<HTMLElement>('[data-lugares]');
// Os QR com filtros, roteiros ativos ou modo 2D continuam abrindo o guia completo.
if (retrato && abreAtlas(new URLSearchParams(location.search))) {
  // A troca pelo HTML do mapa cria uma nova entrada sem history.state.
  // Transporte o painel pela própria aba, nunca pela URL compartilhada.
  try {
    if (history.state?.painel) sessionStorage.setItem('te-amo:reabrir', JSON.stringify({
      destino: url.href, painel: history.state.painel,
    }));
  } catch { /* a ficha continua acessível */ }
  location.replace(url.href);
} else if (document.getElementById('app') && abreAtlas(url.searchParams)) {
  try {
    const item = sessionStorage.getItem('te-amo:reabrir');
    sessionStorage.removeItem('te-amo:reabrir');
    const contexto = item && JSON.parse(item);
    if (contexto?.destino === location.href && typeof contexto.painel?.busca === 'string'
        && ['explorar', 'roteiros'].includes(contexto.painel.aba))
      history.replaceState({ ...history.state, painel: contexto.painel }, '');
  } catch { /* a ficha continua acessível */ }
  // Mesmo partindo de /?mapa=1, fotos e arquivos relativos continuam na raiz
  // ao usar pushState para endereços como /lugar/museu-historico/.
  if (!document.querySelector('base')) {
    const base = document.createElement('base');
    base.href = '/';
    document.head.prepend(base);
  }
  document.getElementById('edicao')?.remove();
  const app = document.getElementById('app')!;
  const carregando = document.createElement('div');
  carregando.className = 'preparar-guia';
  carregando.setAttribute('role','status');
  carregando.textContent = document.title.split(' — ')[0];
  app.before(carregando);
  // O primeiro módulo também pode ter mudado entre duas publicações.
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
  const imprimir = document.getElementById('imprimir-ano');
  if (imprimir) {
    imprimir.hidden = false;
    imprimir.addEventListener('click', () => window.print());
    const retorno = document.getElementById('retorno')!;
    const pistas = document.querySelector<HTMLDetailsElement>('#descoberta')!;
    const opcoes = document.querySelectorAll<HTMLButtonElement>('[data-escolha]');
    opcoes.forEach(opcao => opcao.addEventListener('click', () => {
      opcoes.forEach(item => item.setAttribute('aria-pressed', String(item === opcao)));
      const certa = opcao.dataset.escolha === 'sim';
      retorno.textContent = certa ? 'Isso mesmo!' : 'Releia as pistas e tente outra vez.';
      pistas.open = certa;
    }));
  }
  if (retrato || indice) void import('./lugares').then(m => {
    if (retrato) m.abrirRetrato(retrato);
    if (indice) m.abrirIndice(indice);
  }).catch(() => tentarRecarregarPorNovaVersao());
  const bussola = document.querySelector<HTMLElement>('[data-bussola]');
  if (bussola) void import('./bussola').then(m => m.abrirBussola(bussola))
    .catch(() => tentarRecarregarPorNovaVersao());
  const atlas = document.querySelector<HTMLElement>('[data-colecao]');
  if (atlas) void import('./atlas').then(m=>m.abrirAtlas(atlas)).catch(()=>{
    if (tentarRecarregarPorNovaVersao()) return;
    atlas.querySelector('.at-instrucao')!.textContent='Não foi possível abrir o atlas. Tente recarregar a página.';
  });
  const bilhetes = document.querySelector<HTMLElement>('[data-passeios]');
  if (bilhetes) montarPasseios(bilhetes);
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
      } catch (e) {
        if (!(e instanceof Error && e.name === 'AbortError')) mensagem.textContent = link;
      }
    });
  }
}
