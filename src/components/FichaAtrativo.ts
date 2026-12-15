import { memoriaDaFicha } from '../lib/memoria';
import { BASE, IRMA_URL, SITE_URL } from '../lib/rotas';
import { registrarUsoNcs } from '../lib/usoNcs';
import {
  CATEGORIAS_POR_ID,
  ODS_POR_CODIGO,
  REGIOES_POR_ID,
  todasFotosDoAtrativo,
  urlComoChegar,
  urlWhatsAppEquipe,
  urlWhatsAppTexto,
} from '../data/catalogo';
import { distanciaKm, formatarCoordsDms, formatarDistancia } from '../lib/geo';
import { escapeHtml, safeHttpsUrl } from '../lib/html';
import { ehModoLeitura } from '../lib/modoLeitura';
import { formatarAcessibilidadeTexto } from '../lib/acessibilidadeLocal';
import { textoConferidoEm, textoConfirmadoPor, urlSugerirCorrecaoLugar } from '../lib/conferidoEm';
import { iconeCategoriaSvg, uiIconSvg, vinhetaCartograficaSvg } from '../lib/icones';
import { carregarDetalhesAtrativos, obterDetalhesEmCache } from '../data/detalhesLazy';
import type { Atrativo, AtrativoDetalhe, FotoRegistro, RegiaoId } from '../types';

export interface CallbacksFicha {
  onFechar: () => void;
  onAlternarCarimbo: (atrativoId: string) => void;
  onAbrirXR: (atrativo: Atrativo) => void;
  onAbrirColaboracao: (assuntoInicial?: string) => void;
  onAbrirAgenda2030: () => void;
  onAulaFoto: (fotoId: string) => void;
  onAbrirEscola: (cidade: string, eixoId: RegiaoId) => void;
  onAbrirLightbox: (foto: FotoRegistro) => void;
  onToast: (msg: string) => void;
}

// Lookup mínimo (0 B do motor XR no boot) apenas para distinguir visualmente o selo "360° real", "Panorama 3D" ou "Mirante 3D"
const IDS_PILOTO_360_REAL = new Set(['foz-cataratas-iguacu', 'pgu-centro-historico']);
const IDS_PILOTO_CILINDRICO = new Set([
  'pgu-ilha-do-mel',
  'ant-centro-pilar',
  'mrt-estrada-graciosa',
  'mrt-centro-nhundiaquara',
  'grq-superagui-salto-morato',
  'tbg-canion-guartela',
  'gpv-parque-do-lago',
  'lnd-catedral-londrina',
  'mga-catedral-maringa',
  'foz-usina-itaipu',
  'fbl-torre-concatedral',
  'cwb-parque-barigui',
  'cwb-parque-tangua',
]);

interface EstudoFichaItem {
  pt: string;
  tx?: string;
  cr: string;
  u: string;
  nc: boolean;
  cu?: string;
}

// Cache em memória dos estudos lazy (0 bytes no boot inicial; 0 ms nas fichas seguintes!)
let cacheEstudos: Record<string, EstudoFichaItem[]> | null = null;
let promessaEstudos: Promise<Record<string, EstudoFichaItem[]>> | null = null;

function carregarEstudosFicha(): Promise<Record<string, EstudoFichaItem[]>> {
  if (cacheEstudos) return Promise.resolve(cacheEstudos);
  if (!promessaEstudos) {
    promessaEstudos = import('../data/ficha-estudos.json')
      .then((mod) => {
        cacheEstudos = (mod.default || mod) as unknown as Record<string, EstudoFichaItem[]>;
        return cacheEstudos;
      })
      .catch((err) => {
        promessaEstudos = null;
        throw err;
      });
  }
  return promessaEstudos;
}

function formatarCidadeRegiao(cidade: string, regiaoCurta: string): string {
  if (cidade === 'Curitiba' && regiaoCurta === 'Grande Curitiba') return 'Curitiba · Eixo 7';
  if (cidade === 'Peabiru' && regiaoCurta.includes('Peabiru')) return 'Peabiru · Eixo 3 (Leitura)';
  return `${cidade} · ${regiaoCurta}`;
}

function renderBlocoDetalhes(d: AtrativoDetalhe, modoLeitura = false): string {
  const ac = formatarAcessibilidadeTexto(d);
  const temFonteAcess = ac.temFonte;
  const textoAcess = ac.partes.join(' ');
  const jaPedeConfirmar = /confirm|consult/i.test(textoAcess);
  const dataFmt = ac.data ? `, ${ac.data.split('-').reverse().join('/')}` : '';
  const htmlAcess = temFonteAcess
    ? `${escapeHtml(textoAcess)} <em>(fonte: ${escapeHtml(ac.fonte)}${escapeHtml(dataFmt)})</em>`
    : textoAcess
      ? jaPedeConfirmar
        ? `${escapeHtml(textoAcess)}`
        : `${escapeHtml(textoAcess)} — confirmar condições de acesso antes de ir.`
      : 'Confirmar condições de acesso antes de ir.';

  return `
    ${
      d.porQueVisitar
        ? `<section class="ficha-secao">
            <h3>${modoLeitura ? 'Por que estudar' : 'Por que ir'}</h3>
            <p>${escapeHtml(d.porQueVisitar)}</p>
          </section>`
        : ''
    }

    <section class="ficha-secao ficha-nota-editorial">
      <h3>História do lugar</h3>
      <p>${escapeHtml(d.voceSabia || '')}</p>
      ${
        d.depoimento
          ? `<blockquote class="ficha-depoimento">
              “${escapeHtml(d.depoimento.texto)}”
              <footer>— ${escapeHtml(d.depoimento.autoria)}</footer>
            </blockquote>`
          : ''
      }
      ${
        d.fontes && d.fontes.length > 0
          ? `<div class="ficha-fontes-pe">
              <span class="ficha-fontes-label">Fontes e créditos desta ficha:</span>
              <ul>
                ${d.fontes
                  .map((ft) => {
                    const u = safeHttpsUrl(ft.url);
                    return `<li>${escapeHtml(ft.label)}${u ? ` · <a href="${escapeHtml(u)}" target="_blank" rel="noopener noreferrer">acessar ${uiIconSvg('external', 11)}</a>` : ''}</li>`;
                  })
                  .join('')}
              </ul>
            </div>`
          : ''
      }
    </section>

    <section class="ficha-secao">
      <h3>Dica prática</h3>
      <p>${escapeHtml(d.dicaPratica || '')}</p>
      <p class="ficha-acessibilidade ${temFonteAcess ? 'is-conferida' : 'is-nao-conferida'}">
        <strong>Acessibilidade:</strong> ${htmlAcess}
      </p>
      <p class="ficha-conferido-em" data-conferido-em>
        <strong>Conferência da ficha:</strong> ${escapeHtml(textoConferidoEm(d))}
      </p>
      ${
        textoConfirmadoPor(d)
          ? `<p class="ficha-confirmado-por" data-confirmado-por>
              ${escapeHtml(textoConfirmadoPor(d))} <a href="${BASE}/quem-ajuda/">Quem ajuda →</a>
            </p>`
          : ''
      }
    </section>
  `;
}

export class FichaAtrativo {
  private container: HTMLElement;
  private callbacks: CallbacksFicha;
  private atrativoAtual: Atrativo | null = null;
  private fotoIndex = 0;
  private renderSeq = 0;
  private estudosTimer: number | null = null;
  private elementoRetornoFoco: HTMLElement | null = null;

  constructor(container: HTMLElement, callbacks: CallbacksFicha) {
    this.container = container;
    this.callbacks = callbacks;
    this.container.inert = true;
  }

  private aplicarFocusTrapMobile(ativo: boolean): void {
    const isMobile = window.innerWidth < 960;
    const travar = ativo && isMobile;
    // Em desktop, #painel-lateral.inert é controlado exclusivamente por main.ts (sincronizarEstadoSidebar)
    const seletores = isMobile ? ['.topbar', '#mapa-palco', '#painel-lateral'] : ['.topbar', '#mapa-palco'];
    for (const sel of seletores) {
      const el = document.querySelector<HTMLElement>(sel);
      if (el) el.inert = travar;
    }
  }

  public abrir(
    atrativo: Atrativo,
    carimbado: boolean,
    dataCarimbo?: string,
    coordsUsuario?: [number, number] | null,
  ): void {
    if (!this.atrativoAtual && document.activeElement instanceof HTMLElement) {
      this.elementoRetornoFoco = document.activeElement;
    }
    this.atrativoAtual = atrativo;
    this.fotoIndex = 0;
    this.render(carimbado, dataCarimbo, coordsUsuario || null);
    this.container.inert = false;
    this.container.classList.add('is-open');
    this.container.setAttribute('aria-hidden', 'false');
    this.aplicarFocusTrapMobile(true);
    this.container.scrollTop = 0;
    const seletorFechar = window.innerWidth < 960 ? '.ficha-voltar-mobile' : '.ficha-fechar-desktop';
    // O botão precisa estar visível e fora do estado inert antes de receber o foco.
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
      if (this.atrativoAtual !== atrativo || this.container.contains(document.activeElement)) return;
      this.container.querySelector<HTMLButtonElement>(seletorFechar)?.focus({ preventScroll: true });
    }));
  }

  public atualizarEstadoCarimbo(carimbado: boolean, dataCarimbo?: string): void {
    if (!this.atrativoAtual) return;
    const btn = this.container.querySelector<HTMLButtonElement>('[data-carimbar]');
    if (!btn) return;
    btn.classList.toggle('is-carimbado', carimbado);
    btn.setAttribute('aria-pressed', String(carimbado));
    const dataTxt = dataCarimbo ? ` (${escapeHtml(dataCarimbo.split('-').reverse().join('/'))})` : '';
    const ehLeitura = Boolean(this.atrativoAtual.modoLeitura);
    btn.innerHTML = `
      ${uiIconSvg(carimbado ? 'check' : 'passport', 17)}
      <span>${
        carimbado
          ? ehLeitura
            ? `Lido${dataTxt} · Desmarcar`
            : `Carimbado no Passaporte${dataTxt}`
          : ehLeitura
            ? 'Marcar como lido'
            : 'Carimbar visita no Passaporte'
      }</span>
    `;
  }

  public fechar(): void {
    if (!this.atrativoAtual) return;
    this.renderSeq += 1;
    if (this.estudosTimer !== null) {
      window.clearTimeout(this.estudosTimer);
      this.estudosTimer = null;
    }
    this.atrativoAtual = null;
    this.container.classList.remove('is-open');
    this.container.setAttribute('aria-hidden', 'true');
    this.container.inert = true;
    this.aplicarFocusTrapMobile(false);

    const destino = this.elementoRetornoFoco;
    const destinoFocavel =
      destino && destino.isConnected && !destino.closest('[inert]') && destino.offsetParent !== null;

    if (destinoFocavel) {
      destino.focus();
    } else {
      const fallback =
        window.innerWidth < 960
          ? document.querySelector<HTMLElement>('#btn-toggle-sheet')
          : document.querySelector<HTMLElement>('#tab-explorar') ||
            document.querySelector<HTMLElement>('#btn-reabrir-painel');
      if (fallback && !fallback.closest('[inert]')) {
        fallback.focus();
      }
    }
    this.elementoRetornoFoco = null;
  }

  public sincronizarViewport(): void {
    this.aplicarFocusTrapMobile(this.atrativoAtual !== null);
  }

  public estaAberta(): boolean {
    return this.atrativoAtual !== null;
  }

  private montarCreditoHtml(foto: FotoRegistro): string {
    const licUrl = safeHttpsUrl(foto.licencaUrl);
    const origUrl = safeHttpsUrl(foto.origem);
    const licencaHtml = licUrl
      ? `<a href="${escapeHtml(licUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(foto.licenca)}</a>`
      : escapeHtml(foto.licenca);
    const origemHtml = origUrl
      ? ` · <a href="${escapeHtml(origUrl)}" target="_blank" rel="noopener noreferrer">Fonte</a>`
      : '';
    return `Foto: ${escapeHtml(foto.autor)} · ${licencaHtml}${origemHtml} · <button type="button" class="credito-detalhe-btn" data-zoom-foto title="${escapeHtml(foto.alterada)}">adaptada</button>`;
  }

  private render(
    carimbado: boolean,
    dataCarimbo: string | undefined,
    coordsUsuario: [number, number] | null,
  ): void {
    const a = this.atrativoAtual;
    if (!a) return;

    const seq = ++this.renderSeq;
    if (this.estudosTimer !== null) {
      window.clearTimeout(this.estudosTimer);
      this.estudosTimer = null;
    }

    const cacheDet = obterDetalhesEmCache();
    const detalheEmCache: AtrativoDetalhe | null = cacheDet ? cacheDet[a.id] || {} : null;
    const cat = CATEGORIAS_POR_ID.get(a.categoria);
    const regiao = REGIOES_POR_ID.get(a.regiao);
    const fotos = todasFotosDoAtrativo(a);
    const fotoAtiva = fotos[this.fotoIndex];
    const cor = cat?.cor || '#1B5E42';
    const leitura = ehModoLeitura(a);
    const dist = !leitura && coordsUsuario && Array.isArray(a.coords)
      ? formatarDistancia(distanciaKm(coordsUsuario, a.coords))
      : null;

    const urlMapsFotos = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${a.nome}, ${a.cidade} - PR`)}`;
    const urlEnviarFotoWa = urlWhatsAppEquipe(
      `Olá! Quero enviar uma foto própria autorizada de "${a.nome} (${a.cidade})" para publicação gratuita com crédito no guia Te Amo Paraná (ncs.org.br/te-amo-parana).`,
    );

    const montarVinhetaEditorialHtml = () => `
      <div class="ficha-vinheta-canvas">
        ${vinhetaCartograficaSvg(a, cor, a.subtipo || cat?.nome || 'Paraná')}
      </div>
      <div class="ficha-vinheta-bar">
        ${
          a.modoLeitura
            ? `<span class="vinheta-acao-nota">Referência territorial em modo leitura</span>`
            : `<a href="${escapeHtml(urlMapsFotos)}" target="_blank" rel="noopener noreferrer" class="vinheta-acao-link">
                ${uiIconSvg('camera', 13)} Ver fotos no Google Maps
              </a>`
        }
        <a href="${escapeHtml(urlEnviarFotoWa)}" target="_blank" rel="noopener noreferrer" class="vinheta-acao-link">
          ${a.modoLeitura ? 'Sugerir atualização / foto autorizada' : 'Enviar foto do local'}
        </a>
      </div>
    `;

    const eGastronomia = a.categoria === 'sabores' || a.categoria === 'boemia';
    const temMultiplasFotos = fotos.length > 1;
    const panelRoleAttrs = temMultiplasFotos
      ? ` role="tabpanel" aria-labelledby="ficha-foto-tab-${this.fotoIndex}"`
      : '';

    const blocoMidia = fotoAtiva
      ? `
        <div class="ficha-hero">
          <div id="ficha-foto-painel" class="ficha-hero-painel"${panelRoleAttrs}>
            <button type="button" class="ficha-hero-zoom" data-zoom-foto aria-label="Ampliar fotografia e ver detalhes de autoria">
              <img
                id="ficha-img-ativa"
                src="${BASE}/${escapeHtml(fotoAtiva.arquivo)}"
                alt="${escapeHtml(fotoAtiva.legenda)}"
                width="${fotoAtiva.largura}"
                height="${fotoAtiva.altura}"
                decoding="async"
                fetchpriority="high"
                style="object-position: ${escapeHtml(fotoAtiva.objectPosition || 'center center')}"
              />
            </button>
          </div>
          <div class="ficha-hero-grad"></div>
          ${
            temMultiplasFotos
              ? `<div class="ficha-foto-controles" role="group" aria-label="Controles de fotografias do local">
                  <button type="button" class="ficha-foto-nav" data-foto-dir="-1" aria-label="Foto anterior">${uiIconSvg('back', 14)}</button>
                  <div class="ficha-foto-dots" role="tablist" aria-label="Selecionar fotografia">
                    ${fotos
                      .map(
                        (f, idx) => `
                      <button
                        type="button"
                        role="tab"
                        id="ficha-foto-tab-${idx}"
                        aria-controls="ficha-foto-painel"
                        aria-selected="${idx === this.fotoIndex}"
                        tabindex="${idx === this.fotoIndex ? '0' : '-1'}"
                        class="ficha-foto-tab ${idx === this.fotoIndex ? 'is-active' : ''}"
                        data-foto-idx="${idx}"
                        aria-label="Foto ${idx + 1} de ${fotos.length}: ${escapeHtml(f.legenda)}"
                      >
                        ${idx + 1}
                      </button>`,
                      )
                      .join('')}
                  </div>
                  <button type="button" class="ficha-foto-nav" data-foto-dir="1" aria-label="Próxima foto">${uiIconSvg('forward', 14)}</button>
                </div>`
              : ''
          }
          <div class="ficha-foto-credito" id="ficha-foto-credito">
            ${this.montarCreditoHtml(fotoAtiva)}
          </div>
        </div>
      `
      : `
        <div class="ficha-hero ficha-hero-vinheta">
          ${montarVinhetaEditorialHtml()}
        </div>
      `;

    const odsResumo = a.ods
      .map((codigo) => {
        const ods = ODS_POR_CODIGO.get(codigo);
        return ods ? `ODS ${ods.numero}` : '';
      })
      .filter(Boolean)
      .join(', ');

    const urlCompartilhar = `${SITE_URL}/lugar/${encodeURIComponent(a.id)}/`;
    const textoShare = `Olha esse lugar em ${a.cidade} (PR): ${a.nome} — ${a.resumo} ${urlCompartilhar}`;

    const linkOficialSeguro = safeHttpsUrl(a.linkOficial);
    const linkLondrinaSeguro = safeHttpsUrl(a.linkTeAmoLondrina);
    const dataTxt = dataCarimbo ? ` (${escapeHtml(dataCarimbo.split('-').reverse().join('/'))})` : '';
    const coordsTexto = leitura || !Array.isArray(a.coords) ? 'Modo leitura · referência territorial' : formatarCoordsDms(a.coords);

    const situacaoHtml = detalheEmCache?.situacaoConferencia
      ? `<div class="ficha-situacao-alerta" role="note">
          <strong>Situação / aviso de acesso:</strong> ${escapeHtml(detalheEmCache.situacaoConferencia)}
        </div>`
      : '';

    const blocoNavegacao = a.modoLeitura
      ? `<div class="ficha-modo-leitura-box" role="note">
          <strong>Modo leitura e pesquisa:</strong> este ponto não exibe rota de navegação GPS por proteção ambiental, patrimonial, de propriedade privada ou comunitária.
        </div>`
      : `<div class="ficha-rotas-externas" aria-label="Abrir rota no aplicativo de GPS">
          <a class="btn-chegar" href="${escapeHtml(urlComoChegar(a, 'google'))}" target="_blank" rel="noopener noreferrer">
            ${uiIconSvg('route', 15)} Como chegar (Maps)
          </a>
          <a class="btn-chegar-sec" href="${escapeHtml(urlComoChegar(a, 'waze'))}" target="_blank" rel="noopener noreferrer">
            Waze
          </a>
          <a class="btn-chegar-sec" href="${escapeHtml(urlComoChegar(a, 'osm'))}" target="_blank" rel="noopener noreferrer">
            OSM
          </a>
        </div>`;

    this.container.innerHTML = `
      <div class="ficha-shell">
        <div class="friso-parana" aria-hidden="true"></div>
        <div class="ficha-barra-topo">
          <button type="button" class="ficha-voltar ficha-voltar-mobile" data-fechar aria-label="Voltar ao mapa">
            ${uiIconSvg('back', 16)}
            <span>Mapa</span>
          </button>
          <span class="ficha-topo-regiao-desktop mono-inline">
            ${escapeHtml(coordsTexto)}
          </span>
          <div class="ficha-topo-acoes">
            <button
              type="button"
              class="btn-icone-discreto"
              data-compartilhar
              title="Compartilhar lugar (WhatsApp ou menu do dispositivo)"
              aria-label="Compartilhar este lugar"
            >
              ${uiIconSvg('share', 16)}
            </button>
            <button
              type="button"
              class="btn-icone-discreto"
              data-copiar-link
              title="Copiar link direto deste lugar"
              aria-label="Copiar link deste lugar"
            >
              ${uiIconSvg('copy', 16)}
            </button>
            <button type="button" class="btn-icone-discreto ficha-fechar-desktop" data-fechar aria-label="Fechar ficha">
              ${uiIconSvg('close', 16)}
            </button>
          </div>
        </div>

        ${blocoMidia}

        <div class="ficha-body">
          <div class="ficha-meta-linha">
            <span class="ficha-meta-item ficha-cat-tag" style="color: ${cor}">
              ${iconeCategoriaSvg(a.categoria, 14)} ${escapeHtml(a.subtipo || cat?.nome || a.categoria)}
            </span>
            <span class="ficha-meta-item ficha-cidade-tag">${escapeHtml(formatarCidadeRegiao(a.cidade, regiao?.nomeCurto || a.regiao))}</span>
            ${a.faixaPreco ? `<span class="ficha-meta-item ficha-preco-tag mono-inline">${escapeHtml(a.faixaPreco)}</span>` : ''}
            ${a.seloEspecial ? `<span class="selo-editorial">${escapeHtml(a.seloEspecial)}</span>` : ''}
            ${dist && !a.modoLeitura ? `<span class="ficha-meta-item meta-dist">a ${escapeHtml(dist)}</span>` : ''}
          </div>

          <h2 class="ficha-titulo">${escapeHtml(a.nome)}</h2>
          ${memoriaDaFicha(a.id) ? `<a class="ler-memoria" href="${memoriaDaFicha(a.id)}">Ler a memória deste lugar</a>` : ''}
          <p class="ficha-sub">
            <span>${escapeHtml(leitura ? `${a.cidade}, PR · referência documental (modo leitura)` : a.endereco)}</span>
            ${a.anoMarco ? `<span class="mono-inline ficha-ano-marco"> · ${escapeHtml(a.anoMarco)}</span>` : ''}
          </p>

          <div class="ficha-grade-pratica">
            <div class="info-item">
              <span class="info-label">${uiIconSvg('clock', 13)} Horários</span>
              <strong>${escapeHtml(a.horarios)}</strong>
            </div>
            <div class="info-item">
              <span class="info-label">${uiIconSvg('ticket', 13)} Acesso e duração</span>
              <strong>${a.modoLeitura ? 'Modo leitura · sem visitação livre' : `${escapeHtml(a.acesso)} · ${escapeHtml(a.tempoVisita)}`}</strong>
            </div>
          </div>
          <p class="ficha-resumo">${escapeHtml(a.resumo)}</p>
          <a class="ler-memoria ler-historia" href="${BASE}/lugar/${escapeHtml(a.id)}/">Abrir a história deste lugar →</a>
          ${linkLondrinaSeguro ? `<a class="rede-irma" href="${escapeHtml(linkLondrinaSeguro)}">
            ${uiIconSvg('route', 22)}<span><b>Te Amo Londrina · Atlas municipal</b>Continuar nesta ficha em Londrina</span> ${uiIconSvg('arrowRight', 18)}
          </a>` : ''}

          <div id="ficha-situacao-slot">${situacaoHtml}</div>

          <div class="ficha-acoes-primarias">
            <button
              type="button"
              class="btn-carimbar ${carimbado ? 'is-carimbado' : ''}"
              aria-pressed="${carimbado}"
              data-carimbar
            >
              ${uiIconSvg(carimbado ? 'check' : 'passport', 17)}
              <span>${
                carimbado
                  ? a.modoLeitura
                    ? `Lido${dataTxt} · Desmarcar`
                    : `Carimbado no Passaporte${dataTxt}`
                  : a.modoLeitura
                    ? 'Marcar como lido'
                    : 'Carimbar visita no Passaporte'
              }</span>
            </button>

            ${
              a.modoLeitura
                ? ''
                : `<button
                    type="button"
                    class="btn-explorar-xr ${IDS_PILOTO_360_REAL.has(a.id) ? 'is-360-real' : IDS_PILOTO_CILINDRICO.has(a.id) ? 'is-cilindrico' : ''}"
                    data-abrir-xr
                    aria-label="Explorar ${escapeHtml(a.nome)} em 360 graus, Modo Óculos ou Realidade Virtual"
                  >
                    ${uiIconSvg('vr360', 17)}
                    <span>Explorar em 360° / VR</span>
                    <em class="btn-xr-tag">${IDS_PILOTO_360_REAL.has(a.id) ? '360° real' : IDS_PILOTO_CILINDRICO.has(a.id) ? 'Panorama 3D' : 'Mirante 3D'}</em>
                  </button>`
            }

            ${blocoNavegacao}
          </div>



          ${
            a.imperdivel
              ? `<section class="ficha-imperdivel" style="--imp-cor: ${cor}">
                  <span class="imperdivel-label">${uiIconSvg(eGastronomia ? 'utensils' : 'pin', 13)} ${eGastronomia ? 'O que provar' : 'Em destaque'}</span>
                  <p>${escapeHtml(a.imperdivel)}</p>
                </section>`
              : ''
          }

          <div id="ficha-detalhes-slot">
            ${detalheEmCache ? renderBlocoDetalhes(detalheEmCache, Boolean(a.modoLeitura)) : '<p class="ficha-estudar-carregando">Carregando histórico e fontes desta ficha…</p>'}
          </div>

          <section class="ficha-secao ficha-estudar-aqui" id="ficha-estudar-slot" aria-label="O que estudar aqui">
            <div class="ficha-estudar-head">
              <h3>O que estudar em ${escapeHtml(a.cidade)}</h3>
              <button type="button" class="link-editorial-sutil" data-abrir-escola>
                Abrir Para a escola ${uiIconSvg('arrowRight', 12)}
              </button>
            </div>
            ${fotoAtiva ? '<button type="button" class="btn-secundario btn-sm aula-ficha-btn" data-aula-foto>Criar aula com esta foto</button>' : ''}
            <div class="ficha-estudar-corpo" id="ficha-estudar-corpo">
              <p class="ficha-estudar-carregando">Carregando leituras de pesquisa para ${escapeHtml(a.cidade)}…</p>
            </div>
          </section>

          <section class="ficha-rodape-links">
            ${
              linkOficialSeguro
                ? `<a href="${escapeHtml(linkOficialSeguro)}" target="_blank" rel="noopener noreferrer">Site / agenda oficial ${uiIconSvg('external', 13)}</a>`
                : ''
            }
            ${
              odsResumo
                ? `<button type="button" class="link-editorial-sutil" data-ver-ods>
                    Alinhado à Agenda 2030 (${escapeHtml(odsResumo)}) ${uiIconSvg('arrowRight', 13)}
                  </button>`
                : ''
            }
            ${
              a.curadoria === 'curadoria-editorial'
                ? `<div class="ficha-curadoria-nota">
                    <p><strong>Curadoria editorial independente</strong> · Sem ranking pago nem taxa de adesão.</p>
                    <button type="button" class="ficha-curadoria-btn" data-sou-responsavel>
                      É responsável por este espaço ou comunidade? Envie foto autorizada, atualização ou pedido de ajuste gratuitamente ${uiIconSvg('arrowRight', 12)}
                    </button>
                  </div>`
                : ''
            }
            <a class="link-editorial-sutil" data-sugerir-correcao href="${escapeHtml(urlSugerirCorrecaoLugar(a.nome, a.id))}">
              Sugerir correção por e-mail ${uiIconSvg('arrowRight', 13)}
            </a>
            <button type="button" class="link-editorial-sutil" data-sugerir-melhoria>
              ${fotoAtiva ? 'Notou horário desatualizado? Sugira correção' : 'Tem foto livre ou autorizada deste lugar? Envie com crédito'}
            </button>
          </section>
        </div>
      </div>
    `;

    // Hidrata detalhes lazy (101 KB raw -> ~35 KB gzip, cacheado em RAM após o 1º clique)
    if (!detalheEmCache) {
      void carregarDetalhesAtrativos()
        .then((mapa) => {
          if (this.renderSeq !== seq) return;
          const det = mapa[a.id] || {};
          const slotDet = this.container.querySelector<HTMLElement>('#ficha-detalhes-slot');
          const slotSit = this.container.querySelector<HTMLElement>('#ficha-situacao-slot');
          if (slotSit && slotSit.isConnected && det.situacaoConferencia) {
            slotSit.innerHTML = `<div class="ficha-situacao-alerta" role="note"><strong>Situação / aviso de acesso:</strong> ${escapeHtml(det.situacaoConferencia)}</div>`;
          }
          if (slotDet && slotDet.isConnected) {
            slotDet.innerHTML = renderBlocoDetalhes(det, Boolean(a.modoLeitura));
          }
        })
        .catch(() => {
          if (this.renderSeq !== seq) return;
          const slotDet = this.container.querySelector<HTMLElement>('#ficha-detalhes-slot');
          if (slotDet && slotDet.isConnected) {
            slotDet.innerHTML = '<p class="ficha-estudar-nota">Detalhes históricos indisponíveis offline no momento.</p>';
          }
        });
    }

    // Carrega o bloco leve "O que estudar aqui" (ficha-estudos.json ~15 KB gzip, SEM modais.css!)
    // Somente após o flyTo estabilizar (420 ms), preservando 60fps durante a animação da câmera!
    const alvoCidade = a.cidade;
    const ehComercial = Boolean(a.comercial);
    const slotCorpo = this.container.querySelector<HTMLElement>('#ficha-estudar-corpo');
    if (slotCorpo) {
      if (alvoCidade === 'Londrina') {
        slotCorpo.innerHTML = `
          <p class="ficha-estudar-nota">
            Conheça a cidade que deu origem ao projeto no
            <a href="${IRMA_URL}/?viagem=estacao" target="_blank" rel="noopener noreferrer">Te Amo Londrina</a>
            e a sequência didática do <strong>Eixo 5 (Norte do Café)</strong> em <em>Para a escola</em>.
          </p>
        `;
      } else {
        const preencherEstudos = (dados: Record<string, EstudoFichaItem[]>) => {
          if (this.renderSeq !== seq || !slotCorpo.isConnected) return;
          const brutos = dados[alvoCidade] || [];
          const termos = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/);
          const cidade = termos(alvoCidade);
          const chaves = new Set(termos(a.nome).filter((t) => t.length > 3 && !cidade.includes(t)));
          // O recorte do estudo pesa mais que uma menção solta na bibliografia.
          const peso = (t: EstudoFichaItem) => {
            const ponto = termos(t.pt);
            const credito = termos(t.cr);
            return [...chaves].reduce((s, k) => s + (ponto.includes(k) ? 3 : credito.includes(k) ? 1 : 0), 0);
          };
          const lista = brutos.filter((t) => !ehComercial || !t.nc)
            .sort((x, y) => peso(y) - peso(x)).slice(0, 3);
          if (lista.length === 0) {
            slotCorpo.innerHTML = `
              <p class="ficha-estudar-nota">
                ${
                  ehComercial
                    ? 'Trabalhos de licença não comercial ficam disponíveis exclusivamente na aba educativa <em>Para a escola</em> (sem conteúdo comercial).'
                    : 'Confira o levantamento bibliográfico e as sequências didáticas completas na aba <em>Para a escola</em>.'
                }
              </p>
            `;
            return;
          }
          slotCorpo.innerHTML = `
            <ul class="ficha-estudar-lista">
              ${lista
                .map((t) => {
                  const u = safeHttpsUrl(t.u);
                  return `
                    <li>
                      <strong>${escapeHtml(t.pt)}</strong>
                      ${t.tx ? `<p>${escapeHtml(t.tx)}</p>` : ''}
                      <span class="ficha-estudar-cred">
                        Crédito: ${escapeHtml(t.cr)}${u ? ` · <a href="${escapeHtml(u)}" target="_blank" rel="noopener noreferrer">ler ${uiIconSvg('external', 11)}</a>` : ''}
                      </span>
                      ${t.cu ? `<span class="ficha-estudar-cuidado">Cuidado de uso: ${escapeHtml(t.cu)}</span>` : ''}
                    </li>`;
                })
                .join('')}
            </ul>
          `;
        };

        if (cacheEstudos) {
          preencherEstudos(cacheEstudos);
        } else {
          this.estudosTimer = window.setTimeout(() => {
            this.estudosTimer = null;
            if (this.renderSeq !== seq || !slotCorpo.isConnected) return;
            void carregarEstudosFicha()
              .then(preencherEstudos)
              .catch(() => {
                if (this.renderSeq === seq && slotCorpo.isConnected) {
                  slotCorpo.innerHTML = `<p class="ficha-estudar-nota">Leituras disponíveis na aba <em>Para a escola</em>.</p>`;
                }
              });
          }, 420);
        }
      }
    }

    const img = this.container.querySelector<HTMLImageElement>('#ficha-img-ativa');
    const painelFoto = this.container.querySelector<HTMLElement>('#ficha-foto-painel');
    const zoomBtn = painelFoto?.querySelector<HTMLButtonElement>('.ficha-hero-zoom') || null;
    img?.addEventListener('error', () => {
      if (!painelFoto) return;
      if (zoomBtn) zoomBtn.hidden = true;
      let fallback = painelFoto.querySelector<HTMLElement>('.ficha-hero-fallback');
      if (!fallback) {
        fallback = document.createElement('div');
        fallback.className = 'ficha-hero-fallback ficha-hero-vinheta';
        fallback.innerHTML = montarVinhetaEditorialHtml();
        painelFoto.appendChild(fallback);
      } else {
        fallback.hidden = false;
      }
    });

    this.container.querySelector('[data-sou-responsavel]')?.addEventListener('click', () => {
      this.callbacks.onAbrirColaboracao(`Responsável por: ${a.nome}`);
    });

    this.container.querySelectorAll<HTMLButtonElement>('[data-fechar]').forEach((btn) => {
      btn.addEventListener('click', () => this.callbacks.onFechar());
    });

    this.container.querySelector('[data-carimbar]')?.addEventListener('click', () => {
      this.callbacks.onAlternarCarimbo(a.id);
    });

    this.container.querySelector('[data-abrir-xr]')?.addEventListener('click', () => {
      this.callbacks.onAbrirXR(a);
    });

    this.container.querySelector('[data-compartilhar]')?.addEventListener('click', async () => {
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share({
            title: `${a.nome} (${a.cidade}) — Te Amo Paraná`,
            text: `${a.nome} — ${a.resumo}`,
            url: urlCompartilhar,
          });
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
        }
      }
      window.open(urlWhatsAppTexto(textoShare), '_blank', 'noopener,noreferrer');
    });

    this.container.querySelectorAll('.btn-chegar').forEach((el) => {
      el.addEventListener('click', () => registrarUsoNcs('rota_gps', a.id));
    });

    this.container.querySelector('[data-copiar-link]')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(urlCompartilhar);
        this.callbacks.onToast('Link direto copiado! Pronto para colar no WhatsApp.');
      } catch {
        this.callbacks.onToast('Não foi possível copiar automaticamente.');
      }
    });

    const ligarZoomButtons = () => {
      this.container.querySelectorAll('[data-zoom-foto]').forEach((el) => {
        el.addEventListener('click', () => {
          const atual = fotos[this.fotoIndex];
          if (atual) this.callbacks.onAbrirLightbox(atual);
        });
      });
    };
    ligarZoomButtons();

    this.container.querySelector('[data-ver-ods]')?.addEventListener('click', () => {
      this.callbacks.onAbrirAgenda2030();
    });

    if (fotoAtiva) {
      this.container.querySelector('[data-aula-foto]')?.addEventListener('click', () => {
        const atual = fotos[this.fotoIndex] || fotoAtiva;
        this.callbacks.onAulaFoto(atual.id);
      });
    }
    this.container.querySelector('[data-abrir-escola]')?.addEventListener('click', () => {
      this.callbacks.onAbrirEscola(a.cidade, a.regiao);
    });

    this.container.querySelector('[data-sugerir-melhoria]')?.addEventListener('click', () => {
      this.callbacks.onAbrirColaboracao(
        fotoAtiva ? `Atualização sobre: ${a.nome}` : `Envio de fotografia livre para: ${a.nome}`,
      );
    });

    const tabsFoto = Array.from(this.container.querySelectorAll<HTMLButtonElement>('[data-foto-idx]'));
    const trocarFoto = (novoIdx: number, moverFoco = false) => {
      const idx = (novoIdx + fotos.length) % fotos.length;
      const nova = fotos[idx];
      if (!nova) return;
      this.fotoIndex = idx;
      if (painelFoto && temMultiplasFotos) {
        painelFoto.setAttribute('aria-labelledby', `ficha-foto-tab-${idx}`);
      }
      const fallback = painelFoto?.querySelector<HTMLElement>('.ficha-hero-fallback');
      if (fallback) fallback.hidden = true;
      if (zoomBtn) zoomBtn.hidden = false;
      if (img) {
        img.src = `${BASE}/${nova.arquivo}`;
        img.alt = nova.legenda;
        img.width = nova.largura;
        img.height = nova.altura;
        img.style.objectPosition = nova.objectPosition || 'center center';
      }
      const credEl = this.container.querySelector('#ficha-foto-credito');
      if (credEl) {
        credEl.innerHTML = this.montarCreditoHtml(nova);
        credEl.querySelector('[data-zoom-foto]')?.addEventListener('click', () => {
          this.callbacks.onAbrirLightbox(nova);
        });
      }
      tabsFoto.forEach((t, i) => {
        const ativo = i === idx;
        t.classList.toggle('is-active', ativo);
        t.setAttribute('aria-selected', String(ativo));
        t.tabIndex = ativo ? 0 : -1;
        if (ativo && moverFoco) t.focus();
      });
    };

    tabsFoto.forEach((btn, idx) => {
      btn.addEventListener('click', () => trocarFoto(idx));
      btn.addEventListener('keydown', (ev) => {
        if (ev.key === 'ArrowRight') {
          ev.preventDefault();
          trocarFoto(idx + 1, true);
        } else if (ev.key === 'ArrowLeft') {
          ev.preventDefault();
          trocarFoto(idx - 1, true);
        } else if (ev.key === 'Home') {
          ev.preventDefault();
          trocarFoto(0, true);
        } else if (ev.key === 'End') {
          ev.preventDefault();
          trocarFoto(fotos.length - 1, true);
        }
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>('[data-foto-dir]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dir = Number(btn.dataset.fotoDir || 1);
        trocarFoto(this.fotoIndex + dir);
      });
    });
  }
}
