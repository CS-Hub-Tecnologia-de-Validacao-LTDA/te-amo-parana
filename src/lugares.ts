import { ligarFicha, lembrar, normalizar, relevancia } from './lib/viagem';
import { alternarCarimbo, carregarPassaporte, CHAVE_PASSAPORTE, dataRegistro, IDS_LEITURA } from './lib/passaporte';
import { safeReplaceState } from './lib/destino';
import { BASE } from './lib/rotas';
import { registrarUsoNcs } from './lib/usoNcs';

function carimbo(raiz: HTMLElement) {
  const botao = raiz.querySelector<HTMLButtonElement>('[data-carimbar]');
  if (!botao) return;
  const id = raiz.dataset.retrato!;
  const aviso = raiz.querySelector<HTMLElement>('.rt-passaporte [role=status]')!;
  const atualizar = () => {
    const data = dataRegistro(carregarPassaporte(), id);
    const leitura = IDS_LEITURA.has(id);
    botao.setAttribute('aria-pressed', String(!!data));
    botao.querySelector('span')!.textContent = leitura ? (data ? 'Desmarcar leitura' : 'Marcar como lido') : data ? 'Retirar carimbo' : 'Carimbar visita no passaporte';
    aviso.textContent = data ? (leitura ? 'Lido em ' : 'Visita em ') + data.split('-').reverse().join('/') : 'Salvo apenas neste navegador ao marcar.';
    return !!data;
  };
  atualizar();
  botao.hidden = false;
  botao.addEventListener('click', () => {
    const { salvo, carimbado } = alternarCarimbo(carregarPassaporte(), id);
    atualizar();
    if (salvo && carimbado) registrarUsoNcs('carimbo', id);
    if (!salvo) aviso.textContent = 'Seu navegador não permitiu salvar a alteração.';
  });
  window.addEventListener('pageshow', atualizar);
  window.addEventListener('storage', (ev) => {
    if (ev.key === null || ev.key === CHAVE_PASSAPORTE) atualizar();
  });
}

function album(raiz: HTMLElement) {
  const sala = raiz.querySelector<HTMLDialogElement>('.rt-sala');
  if (!sala || !sala.showModal) return;
  const imagens = [...raiz.querySelectorAll<HTMLElement>('.rt-album figure')];
  const selecao = raiz.querySelector<HTMLElement>('.rt-comandos');
  const visor = sala.querySelector('div')!;
  const n = imagens.length;
  let atual = n > 1 ? 1 : 0;
  function exibir(pos: number) {
    atual = (pos+n)%n;
    imagens.forEach((f, i) => f.hidden = i !== atual);
    const rotulo = (atual+1) + ' / ' + n;
    if (selecao) selecao.querySelector('span')!.textContent = rotulo;
    if (!sala?.open) return;
    const original = imagens[atual];
    const img = original.querySelector('img')!.cloneNode() as HTMLImageElement;
    img.loading = 'eager';
    visor.replaceChildren(img, original.querySelector('figcaption')!.cloneNode(true));
    const indice = sala.querySelector('[role=status]');
    if (indice) indice.textContent = rotulo;
  }
  const deVolta = () => {
    document.documentElement.classList.remove('rt-escuro');
    visor.replaceChildren();
  };
  sala.addEventListener('close', deVolta);
  sala.querySelector('button')!.addEventListener('click', () => sala.close());
  raiz.querySelectorAll('.rt-ampliar, [data-inteira]').forEach(a => a.addEventListener('click', e => {
    if (!(e instanceof MouseEvent) || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    sala.showModal();
    document.documentElement.classList.add('rt-escuro');
    exibir(a.hasAttribute('data-inteira') ? 0 : atual);
  }));
  if (!selecao) return;
  selecao.hidden = false;
  exibir(atual);
  raiz.querySelectorAll<HTMLElement>('[data-delta]').forEach(b => {
    b.addEventListener('click', () => exibir(atual+Number(b.dataset.delta)));
  });
  for (const area of [sala,raiz.querySelector<HTMLElement>('.rt-album')!]) {
    area.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        exibir(atual+(e.key === 'ArrowRight' ? 1 : -1));
      }
    });
    let inicio: Touch | undefined;
    area.addEventListener('touchstart', (e: TouchEvent) => {
      inicio = e.touches.length === 1 ? e.touches[0] : undefined;
    }, {passive:true});
    area.addEventListener('touchend', (e: TouchEvent) => {
      const fim = e.changedTouches[0];
      if (!inicio || !fim || (window.visualViewport?.scale || 1)>1.01) return;
      const dx = fim.clientX - inicio.clientX;
      if (Math.abs(dx)>55 && Math.abs(dx)>2*Math.abs(fim.clientY-inicio.clientY)) exibir(atual+(dx<0?1:-1));
      inicio = undefined;
    });
  }
}
export function abrirRetrato(raiz: HTMLElement) {
  // A imagem pode ter falhado ainda durante a leitura do HTML.
  const capa = raiz.querySelector<HTMLImageElement>('.rt-fundo')!;
  const ilustrar = () => {
    const alternativa = capa.dataset.gravura;
    if (!alternativa || capa.getAttribute('src') === alternativa) return;
    capa.src = alternativa;
    capa.alt = '';
    capa.closest('header')!.classList.add('rt-gravura');
    raiz.querySelector<HTMLElement>('.rt-rodape small')!.textContent = 'Ilustração temática · fotografia indisponível';
    raiz.querySelector<HTMLElement>('[data-inteira]')?.setAttribute('hidden', '');
  };
  if (capa.complete && !capa.naturalWidth) ilustrar();
  else capa.addEventListener('error', ilustrar, { once:true });
  const desejado = new URLSearchParams(location.search).get('passeio');
  const atual = raiz.querySelector<HTMLElement>('[data-percurso]')!;
  // Somente as paradas deste lugar, geradas na publicação, podem assumir a navegação.
  for (const t of raiz.querySelectorAll('template')) {
    const outro = t.content.querySelector<HTMLElement>('[data-percurso]');
    if (outro && outro.dataset.percurso === desejado) atual.replaceWith(outro);
    t.remove();
  }
  if (desejado && desejado === raiz.querySelector<HTMLElement>('[data-percurso]')?.dataset.percurso) {
    const voltar = raiz.querySelector<HTMLAnchorElement>('.rt-topo a')!;
    voltar.href = BASE + '/passeios/'+desejado+'/';
    voltar.textContent = '← Voltar ao passeio';
  }
  const id = raiz.dataset.retrato!;
  const passeio = desejado && desejado === raiz.querySelector<HTMLElement>('[data-percurso]')?.dataset.percurso ? desejado : undefined;
  ligarFicha(raiz, id, passeio || null, false);
  const nome = raiz.querySelector('h1')!.textContent!.trim();
  const guardar = () => lembrar({tipo:'lugar', id, passeio, nome});
  guardar();
  window.addEventListener('pageshow', e => { if (e.persisted) guardar(); });
  const origem = new URLSearchParams(location.search);
  if (origem.get('partida') && /^[a-z0-9_-]+$/.test(origem.get('partida')!)) {
    const voltar = raiz.querySelector<HTMLAnchorElement>('.rt-topo a')!;
    const params = new URLSearchParams({tema:origem.get('tema') || '', ver:id});
    voltar.href = BASE + '/bussola/' + origem.get('partida') + '/?' + params;
    voltar.textContent = '← Bússola';
  }
  carimbo(raiz);
  album(raiz);
}

const termos = normalizar;
export function abrirIndice(raiz: HTMLElement) {
  const form = raiz.querySelector('form')!;
  const busca = form.querySelector<HTMLInputElement>('input[name="busca"]') || form.querySelector('input')!;
  const selEixo = form.querySelector<HTMLSelectElement>('select[name="eixo"]');
  const selTerr = form.querySelector<HTMLSelectElement>('select[name="territorio"]');
  const selCat = form.querySelector<HTMLSelectElement>('select[name="categoria"]');
  const selMom = form.querySelector<HTMLSelectElement>('select[name="momento"]');
  const btnGratuito = form.querySelector<HTMLButtonElement>('[data-filtro-gratuito]');
  const btnAcess = form.querySelector<HTMLButtonElement>('[data-filtro-acessibilidade]');
  const sortear = raiz.querySelector<HTMLButtonElement>('[data-sortear]')!;
  const status = raiz.querySelector<HTMLElement>('[role=status]')!;
  const secoes = [...raiz.querySelectorAll<HTMLElement>('[data-grupo]')].map(grupo => ({
    grupo, links:[...grupo.querySelectorAll('a')].map(link=>({
      link, texto: termos([grupo.dataset.grupo, link.dataset.nome, link.textContent].join(' ')),
    })),
  }));
  let visiveis: HTMLAnchorElement[] = [];
  const url = new URL(location.href);
  busca.value = (url.searchParams.get('busca') || '').slice(0,90);
  if (selEixo) {
    selEixo.value = url.searchParams.get('eixo') || '';
    if (selEixo.selectedIndex < 0) selEixo.selectedIndex = 0;
  }
  if (selTerr) {
    selTerr.value = url.searchParams.get('territorio') || '';
    if (selTerr.selectedIndex < 0) selTerr.selectedIndex = 0;
  }
  if (selCat) {
    selCat.value = url.searchParams.get('categoria') || '';
    if (selCat.selectedIndex < 0) selCat.selectedIndex = 0;
  }
  if (selMom) {
    selMom.value = url.searchParams.get('momento') || '';
    if (selMom.selectedIndex < 0) selMom.selectedIndex = 0;
  }
  let filtroGratuito = url.searchParams.get('gratuito') === '1';
  let filtroAcess = url.searchParams.get('acessibilidade') === '1';
  const sincronizarChips = () => {
    btnGratuito?.setAttribute('aria-pressed', String(filtroGratuito));
    btnAcess?.setAttribute('aria-pressed', String(filtroAcess));
  };
  sincronizarChips();
  const ordem = secoes.map(({grupo})=>grupo);
  function aplicar() {
    visiveis = [];
    const palavras = termos(busca.value).split(/\s+/).filter(Boolean);
    const eixoVal = selEixo?.value || '';
    const terrVal = selTerr?.value || '';
    const catVal = selCat?.value || '';
    const momVal = selMom?.value || '';
    for (const {grupo, links} of secoes) {
      const inicio = visiveis.length;
      for (const {link,texto} of links) {
        const okEixo = !eixoVal || link.dataset.eixo === eixoVal;
        const okTerr = !terrVal || link.dataset.territorio === terrVal;
        const okCat = !catVal || link.dataset.categoria === catVal;
        const okMom = !momVal || (link.dataset.momentos || '').split(',').includes(momVal);
        const okGrat = !filtroGratuito || link.dataset.gratuito === '1';
        const okAcess = !filtroAcess || link.dataset.acessibilidade === '1';
        const okTxt = !palavras.length || palavras.every(p=>texto.includes(p));
        link.hidden = !(okEixo && okTerr && okCat && okMom && okGrat && okAcess && okTxt);
        if (!link.hidden) visiveis.push(link);
      }
      grupo.hidden = visiveis.length === inicio;
    }
    // Uma busca pelo nome inteiro deve encontrar o Museu Histórico antes de
    // outro museu que apenas pertença à região do Centro Histórico.
    const consulta = palavras.join(' ');
    const nota = (l: HTMLAnchorElement) => relevancia([termos(l.querySelector('strong')!.textContent || ''), termos(l.dataset.nome || '')], consulta, consulta);
    const primeiro = consulta ? visiveis.sort((a,b)=>nota(a)-nota(b))[0] : undefined;
    const destaque = primeiro && primeiro.closest<HTMLElement>('[data-grupo]');
    for (const {grupo,links} of secoes) {
      const ordemLinks = links.map(x=>x.link);
      if (grupo === destaque && primeiro) ordemLinks.unshift(...ordemLinks.splice(ordemLinks.indexOf(primeiro),1));
      if (grupo.querySelector('a') !== ordemLinks[0]) grupo.append(...ordemLinks);
    }
    const grupos = destaque ? [destaque,...ordem.filter(g=>g!==destaque)] : ordem;
    if (raiz.querySelector('[data-grupo]') !== grupos[0]) raiz.querySelector('footer')!.before(...grupos);
    const n = visiveis.length;
    status.textContent = n ? (n===1 ? '1 lugar' : n+' lugares') : 'Nada por aqui. Tente outro filtro ou abra Minha cidade (399 municípios).';
    sortear.hidden = !n;
    const params: Array<[string, string]> = [
      ['busca', busca.value],
      ['eixo', eixoVal],
      ['territorio', terrVal],
      ['categoria', catVal],
      ['momento', momVal],
      ['gratuito', filtroGratuito ? '1' : ''],
      ['acessibilidade', filtroAcess ? '1' : ''],
    ];
    for (const [k,v] of params) {
      if (v) url.searchParams.set(k,v);
      else url.searchParams.delete(k);
    }
    return url.href;
  }
  let urlTimer: number | null = null;
  const aplicarEUrl = (debounceUrl = false) => {
    const novoHref = aplicar();
    if (urlTimer !== null) {
      window.clearTimeout(urlTimer);
      urlTimer = null;
    }
    const gravar = () => {
      if (novoHref !== location.href) safeReplaceState(null, novoHref);
    };
    if (debounceUrl) {
      urlTimer = window.setTimeout(() => {
        urlTimer = null;
        gravar();
      }, 250);
    } else {
      gravar();
    }
  };
  btnGratuito?.addEventListener('click', () => {
    filtroGratuito = !filtroGratuito;
    sincronizarChips();
    aplicarEUrl(false);
  });
  btnAcess?.addEventListener('click', () => {
    filtroAcess = !filtroAcess;
    sincronizarChips();
    aplicarEUrl(false);
  });
  form.hidden = false;
  form.addEventListener('input', () => aplicarEUrl(true));
  form.addEventListener('change', () => aplicarEUrl(false));
  form.addEventListener('submit',e=>e.preventDefault());
  form.addEventListener('reset',()=> {
    filtroGratuito = false;
    filtroAcess = false;
    sincronizarChips();
    requestAnimationFrame(() => aplicarEUrl(false));
  });
  sortear.addEventListener('click',()=>visiveis[Math.floor(Math.random()*visiveis.length)]?.click());
  aplicarEUrl(false);
}
