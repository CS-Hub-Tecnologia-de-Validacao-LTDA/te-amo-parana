import { ligarFicha, lembrar, normalizar, relevancia } from './lib/viagem';
import { lerEndereco, linkDoGuia, safePushState, safeReplaceState } from './lib/destino';
import { BASE, SITE_URL } from './lib/rotas';
import { registrarUsoNcs } from './lib/usoNcs';
import './maplibre-minimal.css';
import './style.css';
import './styles/caderno.css';
import { FichaAtrativo } from './components/FichaAtrativo';
import { ehErroDeChunk, tentarRecarregarPorNovaVersao } from './lib/chunkRecovery';

// Recupera automaticamente de cache de HTML antigo após novo deploy (chunk hash substituído no Cloudflare Pages)
window.addEventListener('vite:preloadError', (ev) => {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  if (tentarRecarregarPorNovaVersao()) {
    ev.preventDefault();
  }
});

import { MapaInterativo } from './components/MapaInterativo';
import type { AbaComtur } from './components/PortfolioComturModal';
import {
  ATRATIVOS,
  ATRATIVOS_COM_FOTO,
  ATRATIVOS_IDS,
  ATRATIVOS_POR_ID,
  FOTOS_POR_ID,
  CATEGORIAS,
  CATEGORIAS_POR_ID,
  REGIOES,
  REGIOES_POR_ID,
  ROTEIROS,
  fotoDoAtrativo,
  thumbDaFoto,
  urlRoteiroGoogleMaps,
  urlWhatsAppTexto,
} from './data/catalogo';
import { distanciaKm, formatarDistancia } from './lib/geo';
import { escapeHtml } from './lib/html';
import { ehModoLeitura } from './lib/modoLeitura';
import { temInfoAcessibilidadeComFonte } from './lib/acessibilidadeLocal';
import { type UiIconNome, iconeCategoriaSvg, marcaParanaSvg, uiIconSvg } from './lib/icones';
import { alternarCarimbo, carregarPassaporte, CHAVE_PASSAPORTE, dataRegistro, IDS_LEITURA } from './lib/passaporte';
import { carregarDetalhesAtrativos } from './data/detalhesLazy';
import type { Atrativo, CategoriaId, EstadoPassaporte, FotoRegistro, MomentoTag, RegiaoId, Roteiro } from './types';

type AbaPainel = 'explorar' | 'roteiros';
type EscalaFiltro = 'todos' | 'estadual' | 'regional';

interface EstadoApp {
  abaPainel: AbaPainel;
  filtroEscalaRoteiro: EscalaFiltro;
  busca: string;
  categoriaAtiva: CategoriaId | 'todas';
  regiaoAtiva: RegiaoId | 'todas';
  momentoAtivo: MomentoTag | 'todos';
  comInfoAcessibilidade: boolean;
  ordenarPorDistancia: boolean;
  coordsUsuario: [number, number] | null;
  roteiroAtivoId: string | null;
  atrativoSelecionadoId: string | null;
  passaporte: EstadoPassaporte;
  sheetExpandidoMobile: boolean;
  painelRecolhidoDesktop: boolean;
  modoSatelite: boolean;
}

const MOMENTOS_OPCOES: Array<{ id: MomentoTag; label: string; icone: UiIconNome }> = [
  { id: 'gratuito', label: 'Gratuito', icone: 'free' },
  { id: 'domingo', label: 'Domingo', icone: 'sun' },
  { id: 'noite', label: 'À noite', icone: 'moon' },
  { id: 'criancas', label: 'Com crianças', icone: 'kids' },
  { id: 'chuva', label: 'Dia de chuva', icone: 'rain' },
  { id: 'por-do-sol', label: 'Pôr do sol', icone: 'sunset' },
];

const LIMITE_AUTO_RECOLHER_SIDEBAR = 1560;

const estado: EstadoApp = {
  abaPainel: 'explorar',
  filtroEscalaRoteiro: 'todos',
  busca: '',
  categoriaAtiva: 'todas',
  regiaoAtiva: 'todas',
  momentoAtivo: 'todos',
  comInfoAcessibilidade: false,
  ordenarPorDistancia: false,
  coordsUsuario: null,
  roteiroAtivoId: null,
  atrativoSelecionadoId: null,
  passaporte: carregarPassaporte(ATRATIVOS_IDS),
  sheetExpandidoMobile: false,
  painelRecolhidoDesktop: false,
  modoSatelite: false,
};

// Elementos do DOM
// O atlas só aparece depois que seu CSS chega e antes de medir o mapa.
document.querySelector('.preparar-guia')?.remove();
document.getElementById('app')!.hidden = false;
const elWorkspace = document.getElementById('workspace')!;
elWorkspace.setAttribute('role', 'main');
const elBarraRegioes = document.getElementById('barra-regioes')!;
const elPainelLateral = document.getElementById('painel-lateral')!;
const elPainelConteudo = document.getElementById('painel-conteudo')!;
const elBtnReabrirPainel = document.getElementById('btn-reabrir-painel') as HTMLButtonElement;
const elMapaPalco = document.getElementById('mapa-palco')!;
const elMapaContainer = document.getElementById('mapa-container')!;
const elMapaControles = document.getElementById('mapa-controles-stack')!;
const elRoteiroBanner = document.getElementById('roteiro-banner')!;
const elFichaDrawer = document.getElementById('ficha-drawer')!;
const elDialogEscola = document.getElementById('dialog-escola') as HTMLDialogElement;
const elDialogPassaporte = document.getElementById('dialog-passaporte') as HTMLDialogElement;
const elDialogComtur = document.getElementById('dialog-comtur') as HTMLDialogElement;
const elDialogGaleria = document.getElementById('dialog-galeria') as HTMLDialogElement;
const elDialogXr = document.getElementById('dialog-xr') as HTMLDialogElement;
const elContadorPassaporte = document.getElementById('contador-passaporte')!;
const elMobileSheetLabel = document.getElementById('mobile-sheet-label')!;
const elBtnToggleSheet = document.getElementById('btn-toggle-sheet') as HTMLButtonElement;
const elToast = document.getElementById('toast')!;
const travessia = document.getElementById('travessia') as HTMLDialogElement;

let listaMobileRenderizada = false;

// Injeta ícones SVG autorais no shell estático
document.getElementById('brand-mark-slot')!.innerHTML = marcaParanaSvg(32);
document.getElementById('pass-icone-slot')!.innerHTML = uiIconSvg('passport', 16);
document.getElementById('ico-gps')!.innerHTML = uiIconSvg('gps', 15);
document.getElementById('ico-compass')!.innerHTML = uiIconSvg('compass', 15);
document.getElementById('ico-satelite')!.innerHTML = uiIconSvg('satellite', 15);
document.getElementById('ico-layers')!.innerHTML = uiIconSvg('layers', 15);
document.getElementById('ico-recolher')!.innerHTML = uiIconSvg('back', 15);
document.getElementById('ico-reabrir')!.innerHTML = uiIconSvg('list', 15);
document.getElementById('ico-viagem')!.innerHTML = uiIconSvg('route', 17);
document.getElementById('tab-roteiros')!.textContent = `Roteiros (${ROTEIROS.length})`;

// Toast no Top Layer via Popover API
let toastTimer: number | undefined;
function mostrarToast(msg: string): void {
  if (!msg) return;
  elToast.textContent = msg;
  const temPopover = typeof elToast.showPopover === 'function';
  if (temPopover) {
    try {
      if (elToast.matches(':popover-open')) elToast.hidePopover();
      elToast.showPopover();
    } catch {
      // fallback de classe
    }
  }
  elToast.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    elToast.classList.remove('is-visible');
    if (temPopover) {
      try {
        if (elToast.matches(':popover-open')) elToast.hidePopover();
      } catch {
        // silencioso
      }
    }
  }, 3400);
}

// Estado unificado da sidebar flutuante no desktop com `inert` e `aria-hidden` reais
function isSidebarVisivelDesktop(): boolean {
  if (window.innerWidth < 960) return false;
  return (
    !elPainelLateral.classList.contains('is-collapsed-desktop') &&
    !elPainelLateral.classList.contains('is-auto-hidden')
  );
}

function sincronizarEstadoSidebar(): void {
  const isDesktop = window.innerWidth >= 960;
  const fichaAberta = ficha.estaAberta();

  if (!isDesktop) {
    elPainelLateral.classList.remove('is-auto-hidden');
    elWorkspace.classList.remove('is-sidebar-visivel');
    elBtnReabrirPainel.hidden = true;
    // Em mobile, só aplica inert se ficha estiver aberta (FichaAtrativo gerencia mobile trap)
    if (!fichaAberta) {
      elPainelLateral.inert = false;
      elPainelLateral.removeAttribute('aria-hidden');
    }
    return;
  }

  const deveAutoOcultar = fichaAberta && window.innerWidth < LIMITE_AUTO_RECOLHER_SIDEBAR;
  elPainelLateral.classList.toggle('is-auto-hidden', deveAutoOcultar);
  elPainelLateral.classList.toggle('is-collapsed-desktop', estado.painelRecolhidoDesktop);

  const visivel = isSidebarVisivelDesktop();
  elWorkspace.classList.toggle('is-sidebar-visivel', visivel);
  elBtnReabrirPainel.hidden = visivel;
  elPainelLateral.inert = !visivel;
  elPainelLateral.setAttribute('aria-hidden', String(!visivel));
}

// Lazy loaders com proteção single-flight + sequenciador compartilhado + try/catch offline
let modalSeq = 0;
let escolaModalPromise: Promise<import('./components/EscolaEixosModal').EscolaEixosModal> | null = null;
let passaporteModalPromise: Promise<import('./components/PassaporteModal').PassaporteModal> | null = null;
let comturModalPromise: Promise<import('./components/PortfolioComturModal').PortfolioComturModal> | null = null;
let galeriaModalPromise: Promise<import('./components/GaleriaModal').GaleriaModal> | null = null;
let xrModalPromise: Promise<import('./xr/xrModal').XrModal> | null = null;

function abrirAulaFoto(primeira: string) {
  void abrirEscola({ aba: 'aulas', aula: { id: 'livre', primeira } });
}

async function abrirEscola(opts?: {
  aula?: import('./components/Aulas').EscolhaAula;
  aba?: import('./components/EscolaEixosModal').AbaEscola;
  cidade?: string;
  eixoId?: RegiaoId;
}): Promise<void> {
  const seq = ++modalSeq;
  try {
    if (!escolaModalPromise) {
      escolaModalPromise = import('./components/EscolaEixosModal').then(
        ({ EscolaEixosModal }) =>
          new EscolaEixosModal(
            elDialogEscola,
            (regiaoId) => {
              estado.roteiroAtivoId = null;
              estado.regiaoAtiva = regiaoId;
              estado.abaPainel = 'explorar';
              atualizarAbasPainelUI();
              renderizarBarraRegioes();
              montarAbaExplorar();
              sincronizarMapa();
              const reg = REGIOES_POR_ID.get(regiaoId);
              if (reg) mapa.voarParaRegiao(reg, ficha.estaAberta());
              atualizarUrl(true);
            },
            (rotaId) => {
              estado.abaPainel = 'roteiros';
              atualizarAbasPainelUI();
              ativarRoteiro(rotaId, true);
            },
            (assunto) => void abrirSobre('colaborar', assunto),
          ),
      );
    }
    const inst = await escolaModalPromise;
    if (seq !== modalSeq) return;
    registrarUsoNcs(opts?.aula ? 'aula' : 'escola', opts?.aula ? (opts.aula.id || 'modal-aula') : 'modal-escola');
    inst.abrir(opts);
  } catch (err) {
    escolaModalPromise = null;
    if (ehErroDeChunk(err) && tentarRecarregarPorNovaVersao()) return;
    mostrarToast('Não foi possível abrir a área Para a escola offline. Verifique sua conexão e tente novamente.');
  }
}

async function abrirPassaporte(): Promise<void> {
  const seq = ++modalSeq;
  try {
    if (!passaporteModalPromise) {
      passaporteModalPromise = import('./components/PassaporteModal').then(
        ({ PassaporteModal }) =>
          new PassaporteModal(
            elDialogPassaporte,
            (atrativo) => selecionarAtrativo(atrativo, true),
            () => void abrirSobre('parceiros'),
            mostrarToast,
          ),
      );
    }
    const inst = await passaporteModalPromise;
    if (seq !== modalSeq) return;
    inst.abrir(estado.passaporte);
  } catch (err) {
    passaporteModalPromise = null;
    if (ehErroDeChunk(err) && tentarRecarregarPorNovaVersao()) return;
    mostrarToast('Não foi possível abrir o Passaporte offline. Verifique sua conexão e tente novamente.');
  }
}

async function abrirSobre(aba: AbaComtur = 'projeto', assunto = ''): Promise<void> {
  const seq = ++modalSeq;
  try {
    if (!comturModalPromise) {
      comturModalPromise = import('./components/PortfolioComturModal').then(
        ({ PortfolioComturModal }) =>
          new PortfolioComturModal(elDialogComtur, mostrarToast, (abaEscola = 'sequencias') =>
            void abrirEscola({ aba: abaEscola }),
          ),
      );
    }
    const inst = await comturModalPromise;
    if (seq !== modalSeq) return;
    inst.abrir(aba, assunto);
  } catch (err) {
    comturModalPromise = null;
    if (ehErroDeChunk(err) && tentarRecarregarPorNovaVersao()) return;
    mostrarToast('Não foi possível abrir esta janela offline. Verifique sua conexão e tente novamente.');
  }
}

async function abrirGaleria(fotoInicial: FotoRegistro | null = null, ensaio?: string): Promise<void> {
  const seq = ++modalSeq;
  try {
    if (!galeriaModalPromise) {
      galeriaModalPromise = import('./components/GaleriaModal').then(
        ({ GaleriaModal }) =>
          new GaleriaModal(
            elDialogGaleria,
            (atrativo) => selecionarAtrativo(atrativo, true),
            (assunto) => void abrirSobre('colaborar', assunto || ''),
            abrirAulaFoto,
          ),
      );
    }
    const inst = await galeriaModalPromise;
    if (seq !== modalSeq) return;
    inst.abrir(fotoInicial, ensaio);
  } catch (err) {
    galeriaModalPromise = null;
    if (ehErroDeChunk(err) && tentarRecarregarPorNovaVersao()) return;
    mostrarToast('Não foi possível abrir a Galeria offline. Verifique sua conexão e tente novamente.');
  }
}

async function abrirXR(atrativo: Atrativo): Promise<void> {
  if (atrativo.modoLeitura) {
    mostrarToast('Este ponto opera em modo leitura e pesquisa, sem tour 360° aberto.');
    return;
  }

  const seq = ++modalSeq;
  let inst: import('./xr/xrModal').XrModal;
  try {
    if (!xrModalPromise) {
      xrModalPromise = import('./xr/xrModal').then(
        ({ XrModal }) =>
          new XrModal(elDialogXr, mostrarToast, (atrativoFinalId, mudouAtrativo) => {
            if (mudouAtrativo && atrativoFinalId && atrativoFinalId !== estado.atrativoSelecionadoId) {
              const dest = ATRATIVOS_POR_ID.get(atrativoFinalId);
              if (dest) selecionarAtrativo(dest, false, false);
            }
            atualizarUrl(false);
          }),
      );
    }
    inst = await xrModalPromise;
  } catch (err) {
    xrModalPromise = null;
    if (ehErroDeChunk(err) && tentarRecarregarPorNovaVersao()) return;
    mostrarToast('Não foi possível baixar o motor 360° / VR. Verifique sua conexão e tente novamente.');
    return;
  }

  if (seq !== modalSeq) return;
  try {
    await inst.abrir(atrativo);
  } catch {
    mostrarToast('Não foi possível iniciar o visualizador 360° neste navegador.');
  }
}

function sincronizarControlesSatelite(ativo: boolean): void {
  estado.modoSatelite = ativo;
  elMapaPalco.classList.toggle('is-satelite', ativo);
  const btnSat = document.getElementById('btn-satelite') as HTMLButtonElement | null;
  if (btnSat) {
    btnSat.classList.toggle('is-active', ativo);
    btnSat.setAttribute('aria-pressed', String(ativo));
    btnSat.title = ativo
      ? 'Voltar ao Mapa Atlas do Paraná'
      : 'Alternar para Visão de Satélite com rodovias, ruas e nomes';
  }
}

const mapa = new MapaInterativo({
  container: elMapaContainer,
  onSelecionarAtrativo: (atrativo) => selecionarAtrativo(atrativo, true),
  isSidebarVisivelDesktop,
  onAviso: mostrarToast,
  onSateliteAlterado: (ativo) => {
    sincronizarControlesSatelite(ativo);
    atualizarUrl(false);
  },
  onErroCamada: (camada) => {
    const id = camada === 'mesorregioes' ? 'chk-mesorregioes' : 'chk-rios';
    const chk = document.getElementById(id) as HTMLInputElement | null;
    if (chk) chk.checked = false;
  },
});

function fecharFichaLimpa(atualizarHistorico = true, sincronizar = true): void {
  estado.atrativoSelecionadoId = null;
  elMapaControles.classList.remove('is-shifted');
  elMapaPalco.classList.remove('is-ficha-aberta');
  elPainelLateral.classList.remove('is-auto-hidden');
  // Libera `inert` da sidebar ANTES de ficha.fechar() devolver o foco!
  if (window.innerWidth >= 960 && !estado.painelRecolhidoDesktop) {
    elPainelLateral.inert = false;
    elPainelLateral.setAttribute('aria-hidden', 'false');
  }
  ficha.fechar();
  sincronizarEstadoSidebar();
  atualizarSelecaoCards();
  if (sincronizar) sincronizarMapa();
  if (painelAnterior) {
    const anterior = painelAnterior;
    painelAnterior = undefined;
    if (atualizarHistorico && anterior.aba === estado.abaPainel && anterior.regiao === estado.regiaoAtiva)
      restaurarPainel(anterior);
  }
  if (atualizarHistorico) atualizarUrl(false);
}

const ficha = new FichaAtrativo(elFichaDrawer, {
  onFechar: () => fecharFichaLimpa(true),
  onAlternarCarimbo: (atrativoId) => {
    const res = alternarCarimbo(carregarPassaporte(ATRATIVOS_IDS), atrativoId);
    if (!res.salvo) {
      mostrarToast('O navegador não permitiu salvar a alteração.');
      return;
    }
    estado.passaporte = res.estado;
    const atrativo = ATRATIVOS_POR_ID.get(atrativoId);
    ficha.atualizarEstadoCarimbo(res.carimbado, dataRegistro(res.estado, atrativoId));
    atualizarContadorPassaporte();
    sincronizarMapa();
    if (!IDS_LEITURA.has(atrativoId)) atualizarCarimboCardInPlace(atrativoId, res.carimbado);
    if (estado.abaPainel === 'roteiros') renderizarAbaRoteiros();
    if (IDS_LEITURA.has(atrativoId)) {
      mostrarToast(res.carimbado ? 'Leitura registrada.' : 'Marcação de leitura retirada.');
      return;
    }
    mostrarToast(
      res.carimbado
        ? `Carimbo adicionado: ${atrativo?.nomeCurto || 'Lugar visitado'}!`
        : `Carimbo removido de ${atrativo?.nomeCurto || 'atrativo'}.`,
    );
  },
  onAbrirXR: (atrativo) => {
    void abrirXR(atrativo);
  },
  onAbrirColaboracao: (assunto) => {
    void abrirSobre('colaborar', assunto || '');
  },
  onAbrirAgenda2030: () => {
    void abrirSobre('agenda2030');
  },
  onAulaFoto: abrirAulaFoto,
  onAbrirEscola: (cidade, eixoId) => {
    void abrirEscola({ aba: cidade === 'Londrina' ? 'sequencias' : 'acervo', cidade, eixoId });
  },
  onAbrirLightbox: (foto) => {
    void abrirGaleria(foto);
  },
  onToast: mostrarToast,
});

function roteiroAtivo(): Roteiro | null {
  if (!estado.roteiroAtivoId) return null;
  return ROTEIROS.find((r) => r.id === estado.roteiroAtivoId) || null;
}

const normalizarTexto = normalizar;

const INDICE_BUSCA = new Map<string, string>(
  ATRATIVOS.map((a) => [
    a.id,
    normalizarTexto(
      `${a.nome} ${a.nomeCurto} ${a.cidade} ${REGIOES_POR_ID.get(a.regiao)?.nome || ''} ${a.subtipo || ''} ${a.imperdivel || ''} ${a.resumo} ${ehModoLeitura(a) ? '' : a.endereco} ${a.seloEspecial || ''} ${a.faixaPreco || ''}`,
    ),
  ]),
);

const ORDEM_REGIOES_VITRINE: RegiaoId[] = [
  'eixo-5-norte-cafe',
  'eixo-2-tropas-campos',
  'eixo-1-porto-serra',
  'eixo-7-grande-curitiba',
  'eixo-6-oeste-fronteira',
  'eixo-4-araucaria-iguacu',
  'eixo-8-noroeste',
  'eixo-9-vale-ivai',
  'eixo-3-peabiru',
];

function intercalarPorRegiao(lista: Atrativo[]): Atrativo[] {
  const filas = new Map<RegiaoId, Atrativo[]>();
  for (const r of ORDEM_REGIOES_VITRINE) filas.set(r, []);
  for (const a of lista) {
    const f = filas.get(a.regiao);
    if (f) f.push(a);
  }
  const saida: Atrativo[] = [];
  let adicionou = true;
  while (adicionou) {
    adicionou = false;
    for (const r of ORDEM_REGIOES_VITRINE) {
      const f = filas.get(r);
      if (f && f.length > 0) {
        saida.push(f.shift()!);
        adicionou = true;
      }
    }
  }
  return saida;
}

let idsComInfoAcessibilidade: Set<string> | null = null;
let desejaInfoAcessibilidade = false;
let acessFiltroSeq = 0;
async function carregarIdsInfoAcessibilidade(): Promise<Set<string>> {
  if (idsComInfoAcessibilidade) return idsComInfoAcessibilidade;
  const det = await carregarDetalhesAtrativos();
  idsComInfoAcessibilidade = new Set(
    Object.entries(det)
      .filter(([, d]) => temInfoAcessibilidadeComFonte(d))
      .map(([id]) => id),
  );
  return idsComInfoAcessibilidade;
}

function filtrarAtrativos(): Atrativo[] {
  const termo = normalizarTexto(estado.busca.trim());
  const notas = new Map<string, number>();
  const lista = ATRATIVOS.filter((a) => {
    if (a.modoLeitura && (estado.ordenarPorDistancia || estado.momentoAtivo !== 'todos')) return false;
    if (estado.categoriaAtiva !== 'todas' && a.categoria !== estado.categoriaAtiva) return false;
    if (estado.regiaoAtiva !== 'todas' && a.regiao !== estado.regiaoAtiva) return false;
    if (estado.momentoAtivo !== 'todos' && !a.momentos.includes(estado.momentoAtivo)) return false;
    if (estado.comInfoAcessibilidade && idsComInfoAcessibilidade && !idsComInfoAcessibilidade.has(a.id)) return false;
    if (termo) {
      const alvo = INDICE_BUSCA.get(a.id) || '';
      const nota = relevancia([normalizar(a.nome), normalizar(a.nomeCurto)], alvo, termo);
      if (nota < 0) return false;
      notas.set(a.id, nota);
    }
    return true;
  });

  if (estado.ordenarPorDistancia && estado.coordsUsuario) {
    const origem = estado.coordsUsuario;
    const distOuInf = (a: Atrativo) =>
      ehModoLeitura(a) || !Array.isArray(a.coords) ? Number.POSITIVE_INFINITY : distanciaKm(origem, a.coords);
    return [...lista].sort((a, b) => distOuInf(a) - distOuInf(b));
  }

  // Usa Set O(1) pré-computado em vez de scan linear de FOTOS dentro do sort
  if (!termo) {
    const ordenado = [...lista].sort((a, b) => {
      const score = (x: Atrativo) => (ATRATIVOS_COM_FOTO.has(x.id) ? 2 : 0) + (x.destaque ? 3 : 0);
      return score(b) - score(a);
    });
    // Quando exibindo o estado inteiro (Todas), intercala destaques entre os 9 eixos na primeira dobra!
    if (estado.regiaoAtiva === 'todas') {
      return intercalarPorRegiao(ordenado);
    }
    return ordenado;
  }

  return lista.sort((a,b) => notas.get(a.id)! - notas.get(b.id)!);
}

function sincronizarMapa(): void {
  const roteiro = roteiroAtivo();
  const visiveis = roteiro ? ATRATIVOS : filtrarAtrativos();
  mapa.atualizarMarcadores(visiveis.filter(a => !a.modoLeitura), estado.passaporte.visitados, roteiro,
    IDS_LEITURA.has(estado.atrativoSelecionadoId || '') ? null : estado.atrativoSelecionadoId);
  renderizarBannerRoteiro(roteiro);
}

// A busca e a posição da lista permanecem no histórico desta aba, fora dos links.
function painelAtual() {
  return {
    busca: estado.busca, categoria: estado.categoriaAtiva, momento: estado.momentoAtivo,
    foco: document.activeElement?.closest<HTMLElement>('[data-card-id]')?.dataset.cardId,
    regiao: estado.regiaoAtiva, aba: estado.abaPainel, expandido: estado.sheetExpandidoMobile,
    meio: elPainelLateral.classList.contains('is-meio'), topo: elPainelConteudo.scrollTop,
  };
}
let painelAnterior: ReturnType<typeof painelAtual> | undefined;

function restaurarPainel(painel: ReturnType<typeof painelAtual>) {
  estado.busca = painel.busca;
  estado.categoriaAtiva = painel.categoria;
  estado.momentoAtivo = painel.momento;
  estado.regiaoAtiva = painel.regiao;
  estado.abaPainel = painel.aba;
  definirSheetMobile(painel.expandido, painel.meio);
  atualizarAbasPainelUI();
  renderizarBarraRegioes();
  if (painel.aba === 'explorar') montarAbaExplorar();
  else renderizarAbaRoteiros();
  elPainelConteudo.scrollTop = painel.topo;
  if (painel.foco && ATRATIVOS_POR_ID.has(painel.foco)) {
    elPainelConteudo.querySelector<HTMLElement>(`[data-card-id="${CSS.escape(painel.foco)}"]`)?.focus({preventScroll:true});
  }
  sincronizarMapa();
}

function selecionarAtrativo(atrativo: Atrativo, voar = true, empurrarHistorico = true): void {
  if (empurrarHistorico && !estado.atrativoSelecionadoId) {
    painelAnterior = painelAtual();
    safeReplaceState({ ...history.state, painel: painelAnterior });
  }
  estado.atrativoSelecionadoId = atrativo.id;
  if (window.innerWidth < 960) {
    definirSheetMobile(false);
  }
  elMapaControles.classList.add('is-shifted');
  elMapaPalco.classList.add('is-ficha-aberta');
  const dataCarimbo = dataRegistro(estado.passaporte, atrativo.id);
  ficha.abrir(atrativo, Boolean(dataCarimbo), dataCarimbo, estado.coordsUsuario);
  const elMapaLive = document.getElementById('mapa-live');
  if (elMapaLive) {
    elMapaLive.textContent = `Ficha aberta: ${atrativo.nome}, ${atrativo.cidade}.`;
  }
  sincronizarEstadoSidebar();
  atualizarSelecaoCards();
  sincronizarMapa();
  if (voar && !atrativo.modoLeitura) mapa.voarParaAtrativo(atrativo, true);
  atualizarUrl(empurrarHistorico);
  // Persista antes de um eventual reload. O Firefox pode perder history.state
  // durante a troca do HTML da história pelo mapa.
  if (painelAnterior) {
    try {
      sessionStorage.setItem('te-amo:reabrir', JSON.stringify({
        destino: lerEndereco().href, painel: painelAnterior,
      }));
    } catch { /* a ficha continua disponível */ }
  }
  const passeio = roteiroAtivo()?.paradas.includes(atrativo.id) ? estado.roteiroAtivoId : null;
  ligarFicha(elFichaDrawer, atrativo.id, passeio, true);
  lembrar({tipo:'lugar', id:atrativo.id, passeio:passeio || undefined, nome:atrativo.nomeCurto});
  if (painelAnterior) {
    for (const link of elFichaDrawer.querySelectorAll<HTMLAnchorElement>('.rede-irma, .ler-historia')) {
      link.addEventListener('click', () => {
        try { sessionStorage.setItem('te-amo:painel:' + atrativo.id, JSON.stringify(painelAnterior)); } catch { /* opcional */ }
      });
    }
  }
}

function ativarRoteiro(roteiroId: string | null, atualizarHist = true): void {
  estado.roteiroAtivoId = roteiroId;
  const r = roteiroAtivo();
  if (r) {
    estado.categoriaAtiva = 'todas';
    estado.regiaoAtiva = 'todas';
    estado.momentoAtivo = 'todos';
    estado.busca = '';
    if (window.innerWidth < 960) {
      definirSheetMobile(false);
    }
    sincronizarMapa();
    mapa.enquadrarRoteiro(r, ficha.estaAberta());
    mostrarToast(`Rota ativa: ${r.nome} (${r.paradas.length} paradas)`);
  } else {
    sincronizarMapa();
  }
  renderizarBarraRegioes();
  if (estado.abaPainel === 'roteiros') {
    renderizarAbaRoteiros();
    if (r) {
      window.requestAnimationFrame(() => {
        const cardAtivo = elPainelConteudo.querySelector<HTMLElement>('.roteiro-card.is-active');
        if (cardAtivo) {
          cardAtivo.scrollIntoView({ block: 'nearest' });
        }
      });
    }
  } else {
    montarAbaExplorar();
  }
  if (atualizarHist) atualizarUrl(true);
}

async function solicitarLocalizacaoUsuario(): Promise<void> {
  mostrarToast('Localizando sua posição...');
  const res = await mapa.centralizarUsuario();
  if (res.coords) {
    estado.coordsUsuario = res.coords;
    estado.ordenarPorDistancia = true;
    if (estado.abaPainel !== 'explorar' || estado.roteiroAtivoId) {
      estado.abaPainel = 'explorar';
      atualizarAbasPainelUI();
      ativarRoteiro(null, false);
      atualizarUrl(false);
    }
    if (window.innerWidth < 960) definirSheetMobile(true, true);
    atualizarChipsExplorar();
    atualizarListaExplorarSeAtiva();
    sincronizarMapa();
  }
  mostrarToast(res.mensagem);
}

function atualizarContadorPassaporte(): void {
  const qtd = Object.keys(estado.passaporte.visitados).filter((id) => ATRATIVOS_POR_ID.has(id)).length;
  elContadorPassaporte.textContent = String(qtd);
}

function atualizarSelecaoCards(): void {
  elPainelConteudo.querySelectorAll<HTMLButtonElement>('[data-card-id]').forEach((btn) => {
    btn.classList.toggle('is-selected', btn.dataset.cardId === estado.atrativoSelecionadoId);
  });
}

function atualizarCarimboCardInPlace(atrativoId: string, carimbado: boolean): void {
  if (estado.abaPainel !== 'explorar') return;
  const card = elPainelConteudo.querySelector<HTMLButtonElement>(`[data-card-id="${CSS.escape(atrativoId)}"]`);
  if (!card) return;
  const thumb = card.querySelector<HTMLElement>('.atrativo-thumb');
  if (!thumb) return;
  const existente = thumb.querySelector('.thumb-carimbo');
  if (carimbado && !existente) {
    thumb.insertAdjacentHTML(
      'beforeend',
      `<span class="thumb-carimbo" title="Carimbado no Passaporte">${uiIconSvg('check', 12)}</span>`,
    );
  } else if (!carimbado && existente) {
    existente.remove();
  }
}

function definirSheetMobile(expandido: boolean, meio = false): void {
  if (!expandido || meio) elPainelLateral.classList.remove('is-buscando');
  elPainelLateral.classList.toggle('is-meio', expandido && meio);
  estado.sheetExpandidoMobile = expandido;
  elPainelLateral.classList.toggle('is-expanded', expandido);
  elBtnToggleSheet.setAttribute('aria-expanded', String(expandido));
  // Renderiza a lista Explorar no mobile somente quando o usuário abre a gaveta (0 rajada de imagens no boot!)
  if (expandido && !listaMobileRenderizada && estado.abaPainel === 'explorar') {
    listaMobileRenderizada = true;
    atualizarListaExplorarSeAtiva();
  }
}

function renderizarBarraRegioes(): void {
  elBarraRegioes.innerHTML = `
    <button
      type="button"
      class="regiao-pill ${estado.regiaoAtiva === 'todas' && !estado.roteiroAtivoId ? 'is-active' : ''}"
      aria-pressed="${estado.regiaoAtiva === 'todas' && !estado.roteiroAtivoId}"
      data-regiao="todas"
      title="Ver todos os ${ATRATIVOS.length} lugares nos ${REGIOES.length} eixos do Paraná"
    >
      Todas (${ATRATIVOS.length})
    </button>
    ${REGIOES.map((r) => {
      const ativo = estado.regiaoAtiva === r.id;
      return `
        <button
          type="button"
          class="regiao-pill ${ativo ? 'is-active' : ''}"
          aria-pressed="${ativo}"
          data-regiao="${r.id}"
          title="${escapeHtml(r.nome)}"
          aria-label="${escapeHtml(r.nome)}"
          style="--reg-cor: ${r.cor}"
        >
          <span class="regiao-dot" style="background:${r.cor}" aria-hidden="true"></span>
          ${escapeHtml(r.nomePill || r.nomeCurto)}
        </button>`;
    }).join('')}
  `;

  elBarraRegioes.querySelectorAll<HTMLButtonElement>('[data-regiao]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.regiao as RegiaoId | 'todas';
      estado.roteiroAtivoId = null;
      estado.regiaoAtiva = id;
      estado.abaPainel = 'explorar';
      atualizarAbasPainelUI();
      renderizarBarraRegioes();
      montarAbaExplorar();
      sincronizarMapa();
      atualizarUrl(false);
      if (id === 'todas') {
        mapa.resetarVisao(ficha.estaAberta());
      } else {
        const reg = REGIOES_POR_ID.get(id);
        if (reg) mapa.voarParaRegiao(reg, ficha.estaAberta());
      }
    });
  });
}

function renderizarBannerRoteiro(roteiro: Roteiro | null): void {
  if (!roteiro) {
    elRoteiroBanner.hidden = true;
    elRoteiroBanner.innerHTML = '';
    return;
  }
  elRoteiroBanner.hidden = false;
  elRoteiroBanner.style.setProperty('--rot-cor', roteiro.cor);
  elRoteiroBanner.innerHTML = `
    <div class="roteiro-banner-info">
      <span class="roteiro-banner-kicker">${roteiro.paradas.length} paradas · ${escapeHtml(roteiro.distanciaAprox)} · ${escapeHtml(roteiro.duracao)}</span>
      <a class="roteiro-bilhete" href="${BASE}/passeios/${escapeHtml(roteiro.id)}/"><strong>${escapeHtml(roteiro.nome)}</strong><span>Ver paradas e imprimir</span></a>
    </div>
    <button type="button" class="roteiro-banner-sair" id="btn-limpar-roteiro" aria-label="Sair do roteiro ativo">
      ${uiIconSvg('close', 14)} Limpar
    </button>
  `;
  elRoteiroBanner.querySelector('#btn-limpar-roteiro')?.addEventListener('click', () => ativarRoteiro(null));
}

function atualizarAbasPainelUI(): void {
  const tabs = document.querySelectorAll<HTMLButtonElement>('[data-painel-tab]');
  tabs.forEach((btn) => {
    const ativo = btn.dataset.painelTab === estado.abaPainel;
    btn.classList.toggle('is-active', ativo);
    btn.setAttribute('aria-selected', String(ativo));
    btn.tabIndex = ativo ? 0 : -1;
  });
  elPainelConteudo.setAttribute('aria-labelledby', `tab-${estado.abaPainel}`);
}

function formatarRegiaoCard(cidade: string, regiaoCurta: string): string {
  if (cidade === 'Curitiba' && regiaoCurta === 'Grande Curitiba') return 'Eixo 7';
  if (cidade === 'Peabiru' && regiaoCurta.includes('Peabiru')) return 'Eixo 3 (Leitura)';
  return regiaoCurta;
}

function montarAbaExplorar(): void {
  elPainelConteudo.innerHTML = `
    <div class="explorar-filtros">
      <label class="busca-wrap">
        <span class="sr-only">Buscar cidades e lugares no Paraná</span>
        <span class="busca-icone" aria-hidden="true">${uiIconSvg('search', 15)}</span>
        <input type="search" id="input-busca" autocomplete="off" placeholder="Buscar cidade, parque, museu, café..." />
      </label>

      <button class="rede-municipio" type="button" id="btn-municipios">${uiIconSvg('pin',15)} Minha cidade · 399 municípios ${uiIconSvg('arrowRight',14)}</button>
      <div class="filtros-cat" id="filtros-cat" role="group" aria-label="Filtrar por categoria"></div>
      <div class="filtros-momento" id="filtros-momento" role="group" aria-label="Filtrar por momento ou proximidade"></div>
      <div id="regiao-resumo-slot"></div>
    </div>

    <div class="lista-meta" id="lista-meta" aria-live="polite"></div>
    <div class="atrativos-lista" id="atrativos-lista"></div>
  `;

  const inputBusca = elPainelConteudo.querySelector<HTMLInputElement>('#input-busca')!;
  inputBusca.value = estado.busca;
  inputBusca.addEventListener('focus', () => {
    elPainelLateral.classList.add('is-buscando');
    if (window.innerWidth < 960) definirSheetMobile(true);
  });

  let debounceLista: number | undefined;
  let debounceMapa: number | undefined;
  inputBusca.addEventListener('input', () => {
    estado.busca = inputBusca.value;
    if (estado.roteiroAtivoId) {
      estado.roteiroAtivoId = null;
      renderizarBarraRegioes();
      atualizarUrl(false);
    }
    window.clearTimeout(debounceLista);
    debounceLista = window.setTimeout(() => atualizarListaExplorarSeAtiva(), 85);
    window.clearTimeout(debounceMapa);
    debounceMapa = window.setTimeout(() => sincronizarMapa(), 150);
  });

  const elLista = elPainelConteudo.querySelector<HTMLElement>('#atrativos-lista')!;
  elLista.addEventListener('click', (ev) => {
    const btnCard = (ev.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-card-id]');
    if (!btnCard) return;
    const a = ATRATIVOS_POR_ID.get(btnCard.dataset.cardId || '');
    if (a) selecionarAtrativo(a, true);
  });

  elLista.addEventListener(
    'error',
    (ev) => {
      const alvo = ev.target;
      if (!(alvo instanceof HTMLImageElement)) return;
      const box = alvo.closest<HTMLElement>('.atrativo-thumb');
      if (!box) return;
      const cat = (box.dataset.thumbCat as CategoriaId) || 'patrimonio';
      box.classList.add('is-monograma');
      alvo.remove();
      box.insertAdjacentHTML('afterbegin', `<span class="atrativo-thumb-icone">${iconeCategoriaSvg(cat, 24)}</span>`);
    },
    true,
  );

  atualizarChipsExplorar();
  atualizarListaExplorarSeAtiva();
}

function atualizarChipsExplorar(): void {
  const elCat = elPainelConteudo.querySelector<HTMLElement>('#filtros-cat');
  const elMom = elPainelConteudo.querySelector<HTMLElement>('#filtros-momento');
  const elReg = elPainelConteudo.querySelector<HTMLElement>('#regiao-resumo-slot');
  if (!elCat || !elMom || !elReg) return;

  elCat.innerHTML = `
    <button type="button" class="chip-cat ${estado.categoriaAtiva === 'todas' ? 'is-active' : ''}" aria-pressed="${estado.categoriaAtiva === 'todas'}" data-cat="todas">
      Tudo
    </button>
    ${CATEGORIAS.map((c) => {
      const ativo = estado.categoriaAtiva === c.id;
      return `
        <button type="button" class="chip-cat ${ativo ? 'is-active' : ''}" aria-pressed="${ativo}" data-cat="${c.id}" style="--chip-cor: ${c.cor}">
          ${iconeCategoriaSvg(c.id, 13)} ${escapeHtml(c.nomeCurto)}
        </button>`;
    }).join('')}
  `;

  elMom.innerHTML = `
    <button type="button" class="chip-momento ${estado.ordenarPorDistancia ? 'is-active' : ''}" aria-pressed="${estado.ordenarPorDistancia}" data-ordenar-dist>
      ${uiIconSvg('gps', 13)} Perto de mim
    </button>
    ${MOMENTOS_OPCOES.map((m) => {
      const ativo = estado.momentoAtivo === m.id;
      return `
        <button type="button" class="chip-momento ${ativo ? 'is-active' : ''}" aria-pressed="${ativo}" data-momento="${m.id}">
          ${uiIconSvg(m.icone, 13)} ${escapeHtml(m.label)}
        </button>`;
    }).join('')}
    <button type="button" class="chip-momento ${estado.comInfoAcessibilidade ? 'is-active' : ''}" aria-pressed="${estado.comInfoAcessibilidade}" data-info-acessibilidade>
      Com informação de acessibilidade
    </button>
  `;

  const regiaoObj = estado.regiaoAtiva !== 'todas' ? REGIOES_POR_ID.get(estado.regiaoAtiva) : null;
  elReg.innerHTML = regiaoObj
    ? `
      <div class="regiao-resumo-box">
        <div class="regiao-resumo-topo">
          <strong>${escapeHtml(regiaoObj.nome)}</strong>
          <button type="button" data-limpar-regiao>Ver todas as regiões</button>
        </div>
        <p>${escapeHtml(regiaoObj.resumo)}</p>
      </div>`
    : '';

  elCat.querySelectorAll<HTMLButtonElement>('[data-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      estado.categoriaAtiva = btn.dataset.cat as CategoriaId | 'todas';
      const limpouRota = Boolean(estado.roteiroAtivoId);
      estado.roteiroAtivoId = null;
      if (limpouRota) renderizarBarraRegioes();
      atualizarChipsExplorar();
      atualizarListaExplorarSeAtiva();
      sincronizarMapa();
      atualizarUrl(false);
    });
  });

  elMom.querySelectorAll<HTMLButtonElement>('[data-momento]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.momento as MomentoTag;
      estado.momentoAtivo = estado.momentoAtivo === val ? 'todos' : val;
      const limpouRota = Boolean(estado.roteiroAtivoId);
      estado.roteiroAtivoId = null;
      if (limpouRota) renderizarBarraRegioes();
      atualizarChipsExplorar();
      atualizarListaExplorarSeAtiva();
      sincronizarMapa();
      atualizarUrl(false);
    });
  });

  elMom.querySelector('[data-info-acessibilidade]')?.addEventListener('click', () => {
    const proximo = !desejaInfoAcessibilidade;
    desejaInfoAcessibilidade = proximo;
    const seq = ++acessFiltroSeq;
    if (proximo && !idsComInfoAcessibilidade) {
      void carregarIdsInfoAcessibilidade()
        .then(() => {
          if (seq !== acessFiltroSeq || !desejaInfoAcessibilidade || estado.roteiroAtivoId) return;
          estado.comInfoAcessibilidade = true;
          atualizarChipsExplorar();
          atualizarListaExplorarSeAtiva();
          sincronizarMapa();
        })
        .catch((err) => {
          if (seq !== acessFiltroSeq) return;
          desejaInfoAcessibilidade = false;
          estado.comInfoAcessibilidade = false;
          if (ehErroDeChunk(err) && tentarRecarregarPorNovaVersao()) return;
          mostrarToast('Não foi possível carregar o filtro de acessibilidade offline.');
        });
      return;
    }
    estado.comInfoAcessibilidade = proximo;
    atualizarChipsExplorar();
    atualizarListaExplorarSeAtiva();
    sincronizarMapa();
  });

  elMom.querySelector('[data-ordenar-dist]')?.addEventListener('click', () => {
    if (!estado.coordsUsuario) {
      void solicitarLocalizacaoUsuario();
      return;
    }
    estado.ordenarPorDistancia = !estado.ordenarPorDistancia;
    atualizarChipsExplorar();
    atualizarListaExplorarSeAtiva();
  });

  elReg.querySelector('[data-limpar-regiao]')?.addEventListener('click', () => {
    estado.regiaoAtiva = 'todas';
    renderizarBarraRegioes();
    atualizarChipsExplorar();
    atualizarListaExplorarSeAtiva();
    sincronizarMapa();
    mapa.resetarVisao(ficha.estaAberta());
    atualizarUrl(false);
  });
}

function atualizarListaExplorarSeAtiva(): void {
  if (estado.abaPainel !== 'explorar') return;
  const elMeta = elPainelConteudo.querySelector<HTMLElement>('#lista-meta');
  const elLista = elPainelConteudo.querySelector<HTMLElement>('#atrativos-lista');
  if (!elMeta || !elLista) return;

  const filtrados = filtrarAtrativos();
  elMobileSheetLabel.textContent = `Explorar ${filtrados.length} de ${ATRATIVOS.length} lugares`;

  // No mobile recolhido, evita injetar 108 <img> atrás do mapa (elimina rajada de downloads no boot mobile!)
  if (window.innerWidth < 960 && !estado.sheetExpandidoMobile && !listaMobileRenderizada) {
    elLista.innerHTML = '';
    return;
  }
  listaMobileRenderizada = true;

  const temFiltro =
    estado.ordenarPorDistancia || Boolean(estado.busca.trim()) ||
    estado.categoriaAtiva !== 'todas' ||
    estado.regiaoAtiva !== 'todas' ||
    estado.momentoAtivo !== 'todos' ||
    estado.comInfoAcessibilidade;

  elMeta.innerHTML = `
    <span><strong>${filtrados.length}</strong> ${filtrados.length === 1 ? 'lugar' : 'lugares'}${estado.ordenarPorDistancia ? ' · por proximidade' : ''}</span>
    ${
      temFiltro
        ? '<button type="button" class="link-limpar" id="btn-limpar-filtros">Limpar filtros</button>'
        : '<button type="button" class="link-limpar" id="btn-sugerir-lugar">+ Sugerir lugar</button>'
    }
  `;

  elLista.innerHTML =
    filtrados.length > 0
      ? filtrados
          .map((a) => {
            const cat = CATEGORIAS_POR_ID.get(a.categoria);
            const reg = REGIOES_POR_ID.get(a.regiao);
            const foto = fotoDoAtrativo(a);
            const carimbado = Boolean(estado.passaporte.visitados[a.id]);
            const cor = cat?.cor || '#1B5E42';
            const corClara = cat?.corClara || '#E9F3EE';
            const dist = estado.coordsUsuario && !ehModoLeitura(a) && Array.isArray(a.coords)
              ? formatarDistancia(distanciaKm(estado.coordsUsuario, a.coords))
              : null;
            const regRotulo = formatarRegiaoCard(a.cidade, reg?.nomeCurto || a.regiao);

            return `
              <button type="button" class="atrativo-card ${estado.atrativoSelecionadoId === a.id ? 'is-selected' : ''}" data-card-id="${escapeHtml(a.id)}">
                <div class="atrativo-thumb ${foto ? '' : 'is-monograma'}" data-thumb-cat="${a.categoria}" style="--cat-cor: ${cor}; --cat-clara: ${corClara}">
                  ${
                    foto
                      ? `<img src="./${escapeHtml(thumbDaFoto(foto))}" alt="" width="72" height="72" loading="lazy" decoding="async" style="object-position: ${escapeHtml(foto.objectPosition || 'center center')}" />`
                      : `<span class="atrativo-thumb-icone">${iconeCategoriaSvg(a.categoria, 24)}</span>`
                  }
                  ${carimbado ? `<span class="thumb-carimbo" title="Carimbado no Passaporte">${uiIconSvg('check', 12)}</span>` : ''}
                </div>
                <div class="atrativo-card-body">
                  <div class="atrativo-card-top">
                    <span class="card-cat-dot" style="background: ${cor}" aria-hidden="true"></span>
                    <span class="card-cidade">${escapeHtml(a.cidade)}</span>
                    <span class="card-regiao">· ${escapeHtml(regRotulo)}</span>
                    ${dist ? `<span class="card-dist mono-inline">· ${escapeHtml(dist)}</span>` : ''}
                  </div>
                  <h3>${escapeHtml(a.nomeCurto)}</h3>
                  <p>${escapeHtml(a.resumo)}</p>
                  <div class="atrativo-card-foot">
                    <span>${a.modoLeitura ? 'Somente leitura' : escapeHtml(a.subtipo || a.acesso)}</span>
                    ${
                      a.faixaPreco && a.faixaPreco !== (a.subtipo || a.acesso)
                        ? `<span class="card-preco-badge mono-inline">· ${escapeHtml(a.faixaPreco)}</span>`
                        : ''
                    }
                    <span>· ${a.modoLeitura ? 'Acervo' : escapeHtml(a.tempoVisita)}</span>
                  </div>
                </div>
              </button>
            `;
          })
          .join('')
      : `<div class="lista-vazia">
          <p>Tente um nome mais curto ou retire um dos filtros.</p>
          <button type="button" class="btn-secundario" id="btn-reset-vazio">Mostrar todos os ${ATRATIVOS.length} lugares</button>
        </div>`;

  const limparTodosFiltros = () => {
    estado.ordenarPorDistancia = false;
    estado.busca = '';
    estado.categoriaAtiva = 'todas';
    estado.regiaoAtiva = 'todas';
    estado.momentoAtivo = 'todos';
    estado.comInfoAcessibilidade = false;
    estado.roteiroAtivoId = null;
    renderizarBarraRegioes();
    montarAbaExplorar();
    sincronizarMapa();
    mapa.resetarVisao(ficha.estaAberta());
    atualizarUrl(false);
  };

  elMeta.querySelector('#btn-limpar-filtros')?.addEventListener('click', limparTodosFiltros);
  elLista.querySelector('#btn-reset-vazio')?.addEventListener('click', limparTodosFiltros);
  elMeta.querySelector('#btn-sugerir-lugar')?.addEventListener('click', () => {
    void abrirSobre('colaborar', 'Sugestão de novo lugar ou cidade no Paraná');
  });
}

function renderizarAbaRoteiros(): void {
  const estaduaisQtd = ROTEIROS.filter((r) => r.escala === 'estadual').length;
  const regionaisQtd = ROTEIROS.filter((r) => r.escala === 'regional').length;
  const filtrados =
    estado.filtroEscalaRoteiro === 'todos'
      ? ROTEIROS
      : ROTEIROS.filter((r) => r.escala === estado.filtroEscalaRoteiro);

  elMobileSheetLabel.textContent = `${ROTEIROS.length} rotas prontas pelo Paraná`;

  elPainelConteudo.innerHTML = `
    <div class="roteiros-intro">
      <a href="${BASE}/passeios/" class="roteiro-bilhetes">Escolher pelo tempo disponível</a>
      <p>Uma tarde por perto ou uma viagem pelo estado? Escolha um percurso para ver suas paradas.</p>
      <div class="roteiros-escala-filtros" role="group" aria-label="Filtrar por escala da rota">
        <button type="button" class="chip-mini ${estado.filtroEscalaRoteiro === 'todos' ? 'is-active' : ''}" aria-pressed="${estado.filtroEscalaRoteiro === 'todos'}" data-escala="todos">
          Todas (${ROTEIROS.length})
        </button>
        <button type="button" class="chip-mini ${estado.filtroEscalaRoteiro === 'estadual' ? 'is-active' : ''}" aria-pressed="${estado.filtroEscalaRoteiro === 'estadual'}" data-escala="estadual">
          Estaduais (${estaduaisQtd})
        </button>
        <button type="button" class="chip-mini ${estado.filtroEscalaRoteiro === 'regional' ? 'is-active' : ''}" aria-pressed="${estado.filtroEscalaRoteiro === 'regional'}" data-escala="regional">
          Regionais (${regionaisQtd})
        </button>
      </div>
    </div>
    <div class="roteiros-lista">
      ${filtrados.map((r) => {
        const ativo = estado.roteiroAtivoId === r.id;
        const capa = r.paradas.map(id => ATRATIVOS_POR_ID.get(id)).map(a => a && fotoDoAtrativo(a)).find(Boolean);
        const estudo = r.somenteLeitura || r.paradas.some((id) => ATRATIVOS_POR_ID.get(id)?.modoLeitura);
        const urlMaps = estudo ? null : urlRoteiroGoogleMaps(r);
        const concluidas = r.paradas.filter((id) => Boolean(dataRegistro(estado.passaporte, id))).length;
        const ehEstadual = r.escala === 'estadual';
        const etiquetaEscala = ehEstadual
          ? `Rota Estadual · ${r.cidades.length} cidades`
          : r.cidades.length > 1
            ? `Circuito Regional · ${r.cidades.length} cidades`
            : `Circuito · ${r.cidades[0] || 'Regional'}`;

        return `
          <article class="roteiro-card ${ativo ? 'is-active' : ''}" style="--rot-cor: ${r.cor}">
            ${capa ? `<button class="rota-capa" type="button" data-capa="${escapeHtml(capa.id)}" aria-label="Ver foto e créditos. ${escapeHtml(capa.legenda)}">
              <img loading="lazy" src="./${escapeHtml(capa.arquivo)}" alt="${escapeHtml(capa.legenda)}" />
              <span>${escapeHtml(capa.autor)} · ${escapeHtml(capa.licenca)} · adaptada</span>
            </button>` : ''}
            <div class="roteiro-topo-badges">
              <span class="roteiro-escala-badge ${ehEstadual ? 'is-estadual' : 'is-regional'}">${escapeHtml(etiquetaEscala)}</span>
            </div>
            <div class="roteiro-meta-linha mono-inline">
              <span>${escapeHtml(r.duracao)}</span>
              <span>· ${escapeHtml(r.distanciaAprox)}</span>
            </div>
            <h3>${escapeHtml(r.nome)}</h3>
            <a class="roteiro-folha" href="${BASE}/passeios/${escapeHtml(r.id)}/">Ver paradas e imprimir</a>
            <p class="roteiro-sub">${escapeHtml(r.subtitulo)}</p>
            <p class="roteiro-desc">${escapeHtml(r.descricao)}</p>
            ${
              ativo && r.avisoPratico
                ? `<p class="roteiro-aviso-box">${escapeHtml(r.avisoPratico)}</p>`
                : ''
            }
            <div class="roteiro-foot">
              <span class="roteiro-prog mono-inline">${urlMaps ? `${concluidas}/${r.paradas.length} carimbadas` : `Estudo · ${r.paradas.length} paradas`}</span>
              <div class="roteiro-btns">
                <button
                  type="button"
                  class="btn-icone-discreto"
                  data-share-roteiro="${escapeHtml(r.id)}"
                  title="Compartilhar roteiro (WhatsApp ou menu do dispositivo)"
                  aria-label="Compartilhar roteiro ${escapeHtml(r.nome)}"
                >
                  ${uiIconSvg('share', 15)}
                </button>
                ${urlMaps ? `<a
                  class="btn-icone-discreto"
                  href="${escapeHtml(urlMaps)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Abrir sequência no Google Maps"
                  aria-label="Abrir rota de ${escapeHtml(r.nome)} no Google Maps"
                >
                  ${uiIconSvg('route', 15)}
                </a>` : ''}
                <button type="button" class="${ativo ? 'btn-secundario' : 'btn-primario'} btn-sm" data-roteiro-btn="${escapeHtml(r.id)}">
                  ${ativo ? 'Ocultar' : estudo ? 'Abrir leituras' : 'Traçar no mapa'}
                </button>
              </div>
            </div>
            ${
              ativo
                ? `<ol class="roteiro-paradas">
                    ${r.paradas
                      .map((id, idx) => {
                        const p = ATRATIVOS_POR_ID.get(id);
                        if (!p) return '';
                        const ok = Boolean(dataRegistro(estado.passaporte, id));
                        return `
                          <li>
                            <button type="button" data-ir-parada="${escapeHtml(p.id)}">
                              <span class="parada-num mono-inline">${idx + 1}</span>
                              <span class="parada-nome">${escapeHtml(p.nomeCurto)}${r.cidades.length > 1 ? ` <small class="parada-cid">· ${escapeHtml(p.cidade)}</small>` : ''}</span>
                              ${ok ? `<span class="parada-ok" aria-label="${p.modoLeitura ? 'Lido' : 'Carimbado'}">${uiIconSvg('check', 14)}</span>` : ''}
                            </button>
                          </li>`;
                      })
                      .join('')}
                  </ol>`
                : ''
            }
          </article>
        `;
      }).join('')}
    </div>
  `;

  elPainelConteudo.querySelectorAll<HTMLButtonElement>('[data-escala]').forEach((btn) => {
    btn.addEventListener('click', () => {
      estado.filtroEscalaRoteiro = (btn.dataset.escala as EscalaFiltro) || 'todos';
      renderizarAbaRoteiros();
    });
  });

  elPainelConteudo.querySelectorAll<HTMLButtonElement>('[data-share-roteiro]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const r = ROTEIROS.find((x) => x.id === btn.dataset.shareRoteiro);
      if (!r) return;
      const urlRoteiro = `${SITE_URL}/passeios/${encodeURIComponent(r.id)}/`;
      const textoShare = `Rota no Te Amo Paraná: ${r.nome} (${r.duracao}, ${r.distanciaAprox}) — ${r.subtitulo} ${urlRoteiro}`;
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share({
            title: `${r.nome} — Te Amo Paraná`,
            text: `${r.nome} (${r.duracao}, ${r.distanciaAprox}) — ${r.subtitulo}`,
            url: urlRoteiro,
          });
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
        }
      }
      window.open(urlWhatsAppTexto(textoShare), '_blank', 'noopener,noreferrer');
    });
  });

  elPainelConteudo.querySelectorAll<HTMLButtonElement>('[data-roteiro-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.roteiroBtn || '';
      ativarRoteiro(estado.roteiroAtivoId === id ? null : id);
    });
  });

  elPainelConteudo.querySelectorAll<HTMLButtonElement>('[data-ir-parada]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const a = ATRATIVOS_POR_ID.get(btn.dataset.irParada || '');
      if (a) selecionarAtrativo(a, true);
    });
  });
}

function atualizarUrl(empurrarHistorico: boolean): void {
  const url = lerEndereco();
  if (url.searchParams.get('lugar') !== estado.atrativoSelecionadoId) {
    url.searchParams.delete('dePasseio');
    url.searchParams.delete('deMapa');
    url.searchParams.delete('retomarMapa');
    url.searchParams.delete('daHistoria');
  }
  if (estado.atrativoSelecionadoId) url.searchParams.set('mapa','1');
  for (const chave of ['aula','a','b','nivel','escola','cidade','municipio']) url.searchParams.delete(chave);
  if (estado.atrativoSelecionadoId) url.searchParams.set('lugar', estado.atrativoSelecionadoId);
  else url.searchParams.delete('lugar');

  if (estado.roteiroAtivoId) url.searchParams.set('roteiro', estado.roteiroAtivoId);
  else url.searchParams.delete('roteiro');

  if (estado.regiaoAtiva !== 'todas') url.searchParams.set('regiao', estado.regiaoAtiva);
  else url.searchParams.delete('regiao');

  if (estado.modoSatelite) url.searchParams.set('satelite', '1');
  else url.searchParams.delete('satelite');

  if (!elDialogXr.open) url.searchParams.delete('xr');

  const destino = linkDoGuia(url).href;
  if (destino === window.location.href) return;
  const payload = {
    lugar: estado.atrativoSelecionadoId,
    roteiro: estado.roteiroAtivoId,
    regiao: estado.regiaoAtiva,
  };
  const dados = { ...payload, painel: painelAnterior || painelAtual() };
  if (empurrarHistorico) safePushState(dados, destino);
  else safeReplaceState(dados, destino);
}

function inicializarEventosGlobais(): void {
  const tabsPainel = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-painel-tab]'));
  const ativarAbaPainel = (aba: AbaPainel, focar = false) => {
    estado.abaPainel = aba;
    atualizarAbasPainelUI();
    if (aba === 'explorar') {
      if (window.innerWidth < 960) listaMobileRenderizada = true;
      montarAbaExplorar();
    } else {
      renderizarAbaRoteiros();
    }
    if (focar) {
      document.getElementById(`tab-${aba}`)?.focus();
    }
    if (window.innerWidth < 960 && !estado.sheetExpandidoMobile) {
      definirSheetMobile(true);
    }
  };

  tabsPainel.forEach((btn, idx) => {
    btn.addEventListener('click', () => ativarAbaPainel(btn.dataset.painelTab as AbaPainel));
    btn.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        ativarAbaPainel(tabsPainel[(idx + 1) % tabsPainel.length].dataset.painelTab as AbaPainel, true);
      } else if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        ativarAbaPainel(
          tabsPainel[(idx - 1 + tabsPainel.length) % tabsPainel.length].dataset.painelTab as AbaPainel,
          true,
        );
      } else if (ev.key === 'Home') {
        ev.preventDefault();
        ativarAbaPainel(tabsPainel[0].dataset.painelTab as AbaPainel, true);
      } else if (ev.key === 'End') {
        ev.preventDefault();
        ativarAbaPainel(tabsPainel[tabsPainel.length - 1].dataset.painelTab as AbaPainel, true);
      }
    });
  });

  // Recolher / reabrir painel flutuante no desktop mantendo `inert` sincronizado
  document.getElementById('btn-recolher-painel')?.addEventListener('click', () => {
    estado.painelRecolhidoDesktop = true;
    sincronizarEstadoSidebar();
    elBtnReabrirPainel.focus();
  });

  elBtnReabrirPainel.addEventListener('click', () => {
    estado.painelRecolhidoDesktop = false;
    elPainelLateral.classList.remove('is-collapsed-desktop', 'is-auto-hidden');
    elWorkspace.classList.add('is-sidebar-visivel');
    elBtnReabrirPainel.hidden = true;
    elPainelLateral.inert = false;
    elPainelLateral.setAttribute('aria-hidden', 'false');
    document.getElementById(`tab-${estado.abaPainel}`)?.focus();
  });

  let resizeRaf: number | null = null;
  window.addEventListener('resize', () => {
    if (resizeRaf !== null) return;
    resizeRaf = window.requestAnimationFrame(() => {
      resizeRaf = null;
      if (window.innerWidth >= 960 && !listaMobileRenderizada && estado.abaPainel === 'explorar') {
        listaMobileRenderizada = true;
        atualizarListaExplorarSeAtiva();
      }
      ficha.sincronizarViewport();
      sincronizarEstadoSidebar();
    });
  });

  const procurar = document.getElementById('btn-buscar')!;
  procurar.addEventListener('click', () => {
    if (ficha.estaAberta()) {
      fecharFichaLimpa(false);
      atualizarUrl(false);
    }
    estado.painelRecolhidoDesktop = false;
    sincronizarEstadoSidebar();
    ativarAbaPainel('explorar');
    definirSheetMobile(true);
    elPainelConteudo.scrollTop = 0;
    document.getElementById('input-busca')?.focus({preventScroll:true});
  });
  let touchStartY = 0;
  let ignorarProximoClick = false;

  elBtnToggleSheet.addEventListener('click', () => {
    if (ignorarProximoClick) {
      ignorarProximoClick = false;
      return;
    }
    const meio = elPainelLateral.classList.contains('is-meio');
    definirSheetMobile(!estado.sheetExpandidoMobile || meio, !estado.sheetExpandidoMobile);
  });

  elBtnToggleSheet.addEventListener(
    'touchstart',
    (ev) => {
      touchStartY = ev.touches[0]?.clientY || 0;
    },
    { passive: true },
  );

  elBtnToggleSheet.addEventListener(
    'touchend',
    (ev) => {
      const dy = (ev.changedTouches[0]?.clientY || 0) - touchStartY;
      if (Math.abs(dy) > 30) {
        ignorarProximoClick = true;
        const meio = elPainelLateral.classList.contains('is-meio');
        if (dy < 0) definirSheetMobile(true, !estado.sheetExpandidoMobile);
        else definirSheetMobile(estado.sheetExpandidoMobile && !meio, true);
        window.setTimeout(() => {
          ignorarProximoClick = false;
        }, 320);
      }
    },
    { passive: true },
  );

  // Topbar Home: evita dupla chamada síncrona a sincronizarMapa()
  document.getElementById('btn-reset-home')?.addEventListener('click', () => {
    estado.regiaoAtiva = 'todas';
    estado.categoriaAtiva = 'todas';
    estado.momentoAtivo = 'todos';
    estado.comInfoAcessibilidade = false;
    estado.ordenarPorDistancia = false;
    desejaInfoAcessibilidade = false;
    acessFiltroSeq++;
    estado.busca = '';
    estado.roteiroAtivoId = null;
    fecharFichaLimpa(false, false);
    renderizarBarraRegioes();
    estado.abaPainel = 'explorar';
    atualizarAbasPainelUI();
    montarAbaExplorar();
    sincronizarMapa();
    mapa.resetarVisao(false);
    atualizarUrl(false);
  });

  document.getElementById('btn-abrir-escola')?.addEventListener('click', () => void abrirEscola({ aba: 'aulas' }));
  const botaoGaleria = document.getElementById('btn-abrir-galeria');
  botaoGaleria?.insertAdjacentHTML('afterbegin', uiIconSvg('camera', 18));
  botaoGaleria?.addEventListener('click', () => void abrirGaleria(null));
  document.getElementById('btn-abrir-passaporte')?.addEventListener('click', () => void abrirPassaporte());
  document.getElementById('btn-abrir-sobre')?.addEventListener('click', () => void abrirSobre('projeto'));

  document.getElementById('btn-onde-estou')?.addEventListener('click', () => {
    void solicitarLocalizacaoUsuario();
  });

  document.getElementById('btn-ver-tudo')?.addEventListener('click', () => {
    mapa.resetarVisao(ficha.estaAberta());
  });

  // Alternador Atlas do Paraná <-> Visão de Satélite com ruas e nomes por cima
  const btnSatelite = document.getElementById('btn-satelite') as HTMLButtonElement | null;
  const aplicarEstadoSateliteUI = (ativo: boolean, notificar = false) => {
    const aplicou = mapa.alternarSatelite(ativo);
    if (!aplicou) return;
    sincronizarControlesSatelite(ativo);
    if (notificar) {
      mostrarToast(
        ativo
          ? 'Visão de Satélite ativada — rodovias, ruas e nomes sobre imagens Esri.'
          : 'Mapa Atlas do Paraná ativado.',
      );
    }
  };
  btnSatelite?.addEventListener('click', () => {
    aplicarEstadoSateliteUI(!estado.modoSatelite, true);
    atualizarUrl(false);
  });

  if (lerEndereco().searchParams.get('satelite') === '1') {
    aplicarEstadoSateliteUI(true, false);
  }

  // Popover de Camadas Cartográficas (Mesorregiões IBGE + Grandes Rios do Paraná)
  const btnCamadas = document.getElementById('btn-camadas') as HTMLButtonElement;
  const popoverCamadas = document.getElementById('popover-camadas') as HTMLElement;
  btnCamadas.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const abrir = popoverCamadas.hidden;
    popoverCamadas.hidden = !abrir;
    btnCamadas.setAttribute('aria-expanded', String(abrir));
  });
  popoverCamadas.addEventListener('click', e => {
    if ((e.target as Element).closest('a,button')) {
      popoverCamadas.hidden = true;
      btnCamadas.setAttribute('aria-expanded', 'false');
    }
  });
  document.addEventListener('click', (ev) => {
    if (!popoverCamadas.hidden && !popoverCamadas.contains(ev.target as Node) && ev.target !== btnCamadas) {
      popoverCamadas.hidden = true;
      btnCamadas.setAttribute('aria-expanded', 'false');
    }
  });

  const chkMeso = document.getElementById('chk-mesorregioes') as HTMLInputElement;
  const chkRios = document.getElementById('chk-rios') as HTMLInputElement;
  chkMeso.addEventListener('change', () => mapa.alternarMesorregioes(chkMeso.checked));
  chkRios.addEventListener('change', () => mapa.alternarRios(chkRios.checked));

  // Boas-vindas opcionais na 1ª visita
  const params = lerEndereco().searchParams;
  elPainelConteudo.addEventListener('click', ev => {
    const capa = (ev.target as HTMLElement).closest<HTMLButtonElement>('[data-capa]');
    if (capa) void abrirGaleria(FOTOS_POR_ID.get(capa.dataset.capa || '') || null);
  });
  const abreAlbum = params.has('foto') || params.has('olhares') || params.has('galeria');
  if (abreAlbum && !params.has('lugar') && !params.has('aula') && !params.has('roteiro')) {
    void abrirGaleria(FOTOS_POR_ID.get(params.get('foto') || '') || null, params.get('olhares') || undefined);
  }
  const temDeepLink = abreAlbum ||
    params.has('lugar') || params.has('roteiro') || params.has('regiao') || params.has('aula') || params.get('escola') === '1';
  async function abrirMinhaCidade(id?: string) {
    const seq = ++modalSeq;
    try {
      const abrir = await import('./components/MinhaCidade');
      if (seq !== modalSeq) return;
      abrir.mostrarCidades(document.getElementById('minha-cidade') as HTMLDialogElement, (a) => {
        travessia.close();
        selecionarAtrativo(a, true);
      }, (aula) => {
        travessia.close();
        void abrirEscola({ aba: 'aulas', aula });
      }, id);
    } catch (err) {
      if (ehErroDeChunk(err) && tentarRecarregarPorNovaVersao()) return;
      mostrarToast('Não foi possível abrir Minha cidade offline. Verifique sua conexão e tente novamente.');
    }
  }
  elPainelConteudo.addEventListener('click', (ev) => {
    if ((ev.target as HTMLElement).closest('#btn-municipios')) void abrirMinhaCidade();
  });
  if (params.has('cidade') && !temDeepLink) void abrirMinhaCidade(params.get('cidade') || undefined);
  let abrirViagem: ((slug?: string, verso?: boolean) => void) | undefined;
  async function viajar(slug?: string) {
    try {
      const { montarTravessia } = await import('./components/Travessia');
      abrirViagem ??= montarTravessia(travessia, {
        lugar: (a) => selecionarAtrativo(a, true),
        galeria: (f, ensaio) => void abrirGaleria(f, ensaio),
        aula: (aula) => void abrirEscola({ aba: 'aulas', aula }),
        municipios: () => void abrirMinhaCidade(),
      });
      if (!document.querySelector('dialog[open]')) abrirViagem(slug, params.get('verso') === '1' && !!slug);
    } catch {
      mostrarToast('A viagem fotográfica precisa de conexão. O mapa continua disponível.');
    }
  }
  document.getElementById('btn-viagem')?.addEventListener('click', () => void viajar());
  if (!temDeepLink && !params.has('cidade') && !params.has('mapa') && !params.has('origem') && !params.has('satelite') &&
      params.has('viagem')) {
    void viajar(params.get('viagem') || undefined);
  }

  // Botão Voltar do navegador sincroniza ?lugar=, ?roteiro=, ?regiao= e ?satelite= (limpando IDs inválidos!)
  window.addEventListener('popstate', evento => {
    const p = lerEndereco().searchParams;
    const lugarId = p.get('lugar');
    const roteiroId = p.get('roteiro');
    const regiaoId = p.get('regiao') as RegiaoId | null;
    const sateliteParam = p.get('satelite') === '1';

    if (sateliteParam !== estado.modoSatelite) {
      aplicarEstadoSateliteUI(sateliteParam, false);
    }

    const roteiroValido = roteiroId && ROTEIROS.some((r) => r.id === roteiroId) ? roteiroId : null;
    if (roteiroValido !== estado.roteiroAtivoId) {
      if (roteiroValido) {
        estado.abaPainel = 'roteiros';
        atualizarAbasPainelUI();
        ativarRoteiro(roteiroValido, false);
      } else if (estado.roteiroAtivoId) {
        ativarRoteiro(null, false);
      }
    }

    const regiaoValida = regiaoId && REGIOES_POR_ID.has(regiaoId) ? regiaoId : 'todas';
    if (!roteiroValido && regiaoValida !== estado.regiaoAtiva) {
      estado.regiaoAtiva = regiaoValida;
      estado.abaPainel = 'explorar';
      atualizarAbasPainelUI();
      renderizarBarraRegioes();
      montarAbaExplorar();
      sincronizarMapa();
      if (regiaoValida === 'todas') mapa.resetarVisao(ficha.estaAberta());
      else {
        const reg = REGIOES_POR_ID.get(regiaoValida);
        if (reg) mapa.voarParaRegiao(reg, ficha.estaAberta());
      }
    }

    const lugarValido = lugarId ? ATRATIVOS_POR_ID.get(lugarId) ?? null : null;
    if (!lugarValido && ficha.estaAberta()) {
      fecharFichaLimpa(false);
    } else if (lugarValido && lugarValido.id !== estado.atrativoSelecionadoId) {
      painelAnterior = evento.state?.painel;
      selecionarAtrativo(lugarValido, true, false);
    }
    if (evento.state?.painel) {
      if (!ficha.estaAberta()) restaurarPainel(evento.state.painel);
      else painelAnterior = evento.state.painel;
    }
  });

  // Escape em pilha (devolvendo foco ao botão de Camadas quando fechado)
  window.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape' || travessia.open || document.querySelector('#minha-cidade[open]')) return;
    if (elDialogEscola.open || elDialogPassaporte.open || elDialogComtur.open || elDialogGaleria.open || elDialogXr.open) return;
    if (!popoverCamadas.hidden) {
      const focoNoPopover = popoverCamadas.contains(document.activeElement);
      popoverCamadas.hidden = true;
      btnCamadas.setAttribute('aria-expanded', 'false');
      if (focoNoPopover) btnCamadas.focus();
      return;
    }
    if (ficha.estaAberta()) {
      fecharFichaLimpa(true);
      return;
    }

  });
}

function aplicarDeepLinksIniciais(): void {
  const params = lerEndereco().searchParams;
  const roteiroParam = params.get('roteiro');
  const regiaoParam = params.get('regiao') as RegiaoId | null;
  const lugarParam = params.get('lugar');
  const origemParam = params.get('origem');

  if (roteiroParam && ROTEIROS.some((r) => r.id === roteiroParam)) {
    estado.abaPainel = 'roteiros';
    atualizarAbasPainelUI();
    ativarRoteiro(roteiroParam, false);
  } else if (regiaoParam && REGIOES_POR_ID.has(regiaoParam)) {
    estado.regiaoAtiva = regiaoParam;
    renderizarBarraRegioes();
    montarAbaExplorar();
    sincronizarMapa();
    const reg = REGIOES_POR_ID.get(regiaoParam);
    if (reg) mapa.voarParaRegiao(reg, false);
  }

  if (lugarParam) {
    painelAnterior = history.state?.painel;
    if (params.get('retomarMapa') === '1' || params.get('daHistoria') === '1') {
      try {
        const k = 'te-amo:painel:' + lugarParam;
        const painel = JSON.parse(sessionStorage.getItem(k) || 'null');
        if (painel && typeof painel.busca === 'string' && ['explorar', 'roteiros'].includes(painel.aba)) {
          painelAnterior = painel;
          estado.abaPainel = painel.aba;
          estado.regiaoAtiva = painel.regiao;
        }
        sessionStorage.removeItem(k);
      } catch { /* o passeio continua na URL */ }
    }
    const a = ATRATIVOS_POR_ID.get(lugarParam);
    if (a) {
      selecionarAtrativo(a, true, false);
      if (params.get('xr') === '1' && !a.modoLeitura) {
        void abrirXR(a);
      }
    }
  }

  if (params.has('aula')) {
    void abrirEscola({ aba: 'aulas', aula: {
      id: params.get('aula') || undefined,
      primeira: params.get('a') || undefined,
      segunda: params.get('b') || undefined,
      medio: params.get('nivel') === 'medio',
      municipio: params.get('municipio') || undefined,
    } });
  } else if (params.get('escola') === '1') {
    void abrirEscola({ aba: 'sequencias' });
  }

  if (origemParam) {
    const nomeLimpo = origemParam
      .replace(/[^a-zA-Z0-9-]/g, ' ')
      .replace(/-/g, ' ')
      .trim()
      .slice(0, 42);
    if (nomeLimpo && !roteiroParam) {
      const formatado = nomeLimpo.replace(/\b\w/g, (l) => l.toUpperCase());
      mostrarToast(`Bem-vindo(a) ao Te Amo Paraná · via ${formatado}`);
    }
  }
}

// Boot (evento explorou_mapa já registrado por entrada.ts antes do import dinâmico)
atualizarContadorPassaporte();
renderizarBarraRegioes();
montarAbaExplorar();
sincronizarMapa();
inicializarEventosGlobais();
sincronizarEstadoSidebar();
aplicarDeepLinksIniciais();

function atualizarRegistros() {
  estado.passaporte = carregarPassaporte(ATRATIVOS_IDS);
  atualizarContadorPassaporte();
  const id = estado.atrativoSelecionadoId;
  if (id) {
    const data = dataRegistro(estado.passaporte, id);
    ficha.atualizarEstadoCarimbo(!!data, data);
  }
  if (estado.abaPainel === 'explorar') atualizarListaExplorarSeAtiva();
  else renderizarAbaRoteiros();
  sincronizarMapa();
}
window.addEventListener('pageshow', e => { if (e.persisted) atualizarRegistros(); });
window.addEventListener('storage', (ev) => {
  if (ev.key === null || ev.key === CHAVE_PASSAPORTE) atualizarRegistros();
});
