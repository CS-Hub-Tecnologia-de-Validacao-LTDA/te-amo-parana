import '../styles/modais.css';
import { ATRATIVOS_POR_ID, FOTOS, FOTOS_POR_ID, REGIOES, thumbDaFoto } from '../data/catalogo';
import { escapeHtml, safeHttpsUrl } from '../lib/html';
import { uiIconSvg } from '../lib/icones';
import type { Atrativo, FotoRegistro, RegiaoId } from '../types';

/**
 * Galeria Fotográfica Editorial em <dialog> amplo + Lightbox de alta resolução com atribuição TASL completa.
 * - Usa thumbnails WebP 280 px na grade (elimina rajada de 960 px) e delegação única de eventos.
 * - Escape no Lightbox retorna à grade sem fechar toda a Galeria.
 */
export class GaleriaModal {
  private dialog: HTMLDialogElement;
  private onIrParaAtrativo: (atrativo: Atrativo) => void;
  private onAbrirColaboracao: (assunto?: string) => void;
  private regiaoFiltro: RegiaoId | 'todas' = 'todas';
  private ultimoFiltroRenderizado: RegiaoId | 'todas' | null = null;
  private fotoAmpliada: FotoRegistro | null = null;
  private ultimoFotoIdFocado: string | null = null;
  private scrollSalvo = 0;
  private shellMontado = false;

  constructor(
    dialog: HTMLDialogElement,
    onIrParaAtrativo: (atrativo: Atrativo) => void,
    onAbrirColaboracao: (assunto?: string) => void,
    private readonly onAulaFoto: (fotoId: string) => void,
  ) {
    this.dialog = dialog;
    this.onIrParaAtrativo = onIrParaAtrativo;
    this.onAbrirColaboracao = onAbrirColaboracao;

    this.dialog.addEventListener('click', (ev) => {
      if (ev.target === this.dialog) this.fechar();
    });

    // Escape no Lightbox volta para a grade da Galeria em vez de fechar tudo
    this.dialog.addEventListener('cancel', (ev) => {
      if (this.fotoAmpliada) {
        ev.preventDefault();
        this.fotoAmpliada = null;
        this.atualizarVista();
      }
    });

    this.dialog.addEventListener('close', () => {
      this.fotoAmpliada = null;
    });
  }

  public abrir(fotoInicial: FotoRegistro | null = null): void {
    this.fotoAmpliada = fotoInicial;
    if (!this.shellMontado) this.montarShell();
    if (!this.dialog.open) this.dialog.showModal();
    this.atualizarVista();
  }

  public fechar(): void {
    this.fotoAmpliada = null;
    if (this.dialog.open) this.dialog.close();
  }

  private montarShell(): void {
    this.shellMontado = true;
    this.dialog.innerHTML = `
      <div class="dialog-card dialog-galeria" id="galeria-card-grade">
        <div class="modal-header">
          <div>
            <span class="modal-kicker">Acervo Aberto · ${FOTOS.length} Fotografias com Licenças Conferidas</span>
            <h2>Galeria do Paraná</h2>
          </div>
          <button type="button" class="modal-fechar" aria-label="Fechar galeria" data-fechar-galeria>
            ${uiIconSvg('close', 18)}
          </button>
        </div>

        <div class="galeria-barra-filtros" id="galeria-filtros" role="group" aria-label="Filtrar galeria por região">
          <button type="button" class="chip-mini is-active" aria-pressed="true" data-reg="todas">
            Todas (${FOTOS.length})
          </button>
          ${REGIOES.map((r) => {
            const qtd = FOTOS.filter((f) => ATRATIVOS_POR_ID.get(f.espaco)?.regiao === r.id).length;
            if (qtd === 0) return '';
            return `<button type="button" class="chip-mini" aria-pressed="false" data-reg="${r.id}">${escapeHtml(r.nomeCurto)} (${qtd})</button>`;
          }).join('')}
        </div>

        <div class="modal-content" id="galeria-scroll-area">
          <p class="galeria-intro">
            Explore os nove eixos. Abra uma fotografia para ver a autoria, consultar a licença ou montar uma atividade com outra imagem.
          </p>

          <div class="galeria-busca">
            <input type="search" id="galeria-busca" aria-label="Buscar fotografias" placeholder="Cidade, lugar, autoria ou ano" />
            <span role="status" id="galeria-total"></span>
          </div>
          <div class="galeria-prancha" id="galeria-prancha"></div>

          <div class="galeria-rodape-cta">
            <p>Quer somar fotografias próprias autorizadas (CC BY / CC BY-SA) das cidades, parques, mercados ou patrimônio do Paraná?</p>
            <button type="button" class="btn-secundario" id="btn-galeria-colaborar">Enviar fotografia com crédito</button>
          </div>
        </div>
      </div>

      <div class="dialog-card dialog-lightbox" id="galeria-card-lightbox" hidden></div>
    `;

    this.dialog.querySelector('[data-fechar-galeria]')?.addEventListener('click', () => this.fechar());
    this.dialog.querySelector('#btn-galeria-colaborar')?.addEventListener('click', () => {
      this.fechar();
      this.onAbrirColaboracao('Envio de fotografia para a Galeria do Te Amo Paraná');
    });

    const botoesFiltro = Array.from(this.dialog.querySelectorAll<HTMLButtonElement>('[data-reg]'));
    botoesFiltro.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.regiaoFiltro = btn.dataset.reg as RegiaoId | 'todas';
        botoesFiltro.forEach((b) => {
          const ativo = b.dataset.reg === this.regiaoFiltro;
          b.classList.toggle('is-active', ativo);
          b.setAttribute('aria-pressed', String(ativo));
        });
        this.renderizarGrade();
        btn.focus();
      });
    });

    this.dialog.querySelector('#galeria-busca')?.addEventListener('input', () => this.renderizarGrade());

    // Delegação única de eventos em #galeria-prancha (substitui ~312 listeners individuais!)
    const elPrancha = this.dialog.querySelector<HTMLElement>('#galeria-prancha');
    elPrancha?.addEventListener('click', (ev) => {
      const alvo = ev.target as HTMLElement | null;
      const btnAmpliar = alvo?.closest<HTMLButtonElement>('[data-ampliar]');
      if (btnAmpliar) {
        const id = btnAmpliar.dataset.ampliar || '';
        const f = FOTOS_POR_ID.get(id);
        if (f) {
          this.ultimoFotoIdFocado = id;
          this.fotoAmpliada = f;
          this.atualizarVista();
        }
        return;
      }
      const btnIr = alvo?.closest<HTMLButtonElement>('[data-ir-atrativo]');
      if (btnIr) {
        const a = ATRATIVOS_POR_ID.get(btnIr.dataset.irAtrativo || '');
        if (a) {
          this.fechar();
          this.onIrParaAtrativo(a);
        }
      }
    });

    elPrancha?.addEventListener(
      'error',
      (ev) => {
        const alvo = ev.target;
        if (alvo instanceof HTMLImageElement) {
          const btn = alvo.closest('.galeria-img-btn');
          if (btn) {
            btn.classList.add('is-broken');
            btn.innerHTML = `<span class="galeria-fallback-txt">Imagem indisponível</span>`;
          }
        }
      },
      true,
    );
  }

  private atualizarVista(): void {
    const elGrade = this.dialog.querySelector<HTMLElement>('#galeria-card-grade');
    const elLight = this.dialog.querySelector<HTMLElement>('#galeria-card-lightbox');
    const elScroll = this.dialog.querySelector<HTMLElement>('#galeria-scroll-area');
    if (!elGrade || !elLight) return;

    if (this.fotoAmpliada) {
      if (elScroll) this.scrollSalvo = elScroll.scrollTop;
      elGrade.hidden = true;
      elLight.hidden = false;
      this.renderizarLightbox(elLight, this.fotoAmpliada);
      elLight.querySelector<HTMLButtonElement>('[data-voltar-galeria]')?.focus();
    } else {
      elLight.hidden = true;
      elGrade.hidden = false;
      if (this.ultimoFiltroRenderizado !== this.regiaoFiltro) {
        this.renderizarGrade();
      }
      if (elScroll) elScroll.scrollTop = this.scrollSalvo;
      if (this.ultimoFotoIdFocado) {
        const alvo = this.dialog.querySelector<HTMLButtonElement>(
          `[data-ampliar="${CSS.escape(this.ultimoFotoIdFocado)}"]`,
        );
        alvo?.focus();
        this.ultimoFotoIdFocado = null;
      }
    }
  }

  private renderizarGrade(): void {
    const elPrancha = this.dialog.querySelector<HTMLElement>('#galeria-prancha');
    if (!elPrancha) return;
    this.ultimoFiltroRenderizado = this.regiaoFiltro;

    const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const consulta = this.dialog.querySelector<HTMLInputElement>('#galeria-busca')?.value || '';
    const termos = normalizar(consulta).split(/\s+/).filter(Boolean);
    const filtradas = FOTOS.filter((f) => {
      const a = ATRATIVOS_POR_ID.get(f.espaco);
      if (this.regiaoFiltro !== 'todas' && a?.regiao !== this.regiaoFiltro) return false;
      const indice = normalizar(`${a?.cidade} ${a?.nome} ${f.legenda} ${f.autor} ${f.dataTexto} ${f.licenca} ${f.epoca}`);
      return termos.every((termo) => indice.includes(termo));
    });
    const total = this.dialog.querySelector('#galeria-total');
    if (total) total.textContent = `${filtradas.length} de ${FOTOS.length}`;
    if (!filtradas.length) {
      elPrancha.innerHTML = '<p>Nenhuma foto encontrada. Confira o eixo selecionado ou altere a busca.</p>';
      return;
    }

    elPrancha.innerHTML = filtradas
      .map((f, idx) => {
        const a = ATRATIVOS_POR_ID.get(f.espaco);
        const retrato = f.altura > f.largura;
        const licUrl = safeHttpsUrl(f.licencaUrl);
        const origUrl = safeHttpsUrl(f.origem);
        const licHtml = licUrl
          ? `<a href="${escapeHtml(licUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(f.licenca)}</a>`
          : escapeHtml(f.licenca);
        const origHtml = origUrl
          ? ` · <a href="${escapeHtml(origUrl)}" target="_blank" rel="noopener noreferrer">Fonte</a>`
          : '';
        const modoLoading = idx < 4 ? 'eager' : 'lazy';
        const thumbSrc = thumbDaFoto(f);

        return `
          <article class="galeria-item ${retrato ? 'is-retrato' : ''}">
            <button type="button" class="galeria-img-btn" data-ampliar="${escapeHtml(f.id)}" aria-label="Ampliar: ${escapeHtml(f.legenda)}">
              <img
                src="./${escapeHtml(thumbSrc)}"
                alt="${escapeHtml(f.legenda)}"
                width="${f.largura}"
                height="${f.altura}"
                loading="${modoLoading}"
                decoding="async"
                style="object-position: ${escapeHtml(f.objectPosition || 'center center')}"
              />
            </button>
            <div class="galeria-item-info">
              <p class="galeria-legenda">${escapeHtml(f.legenda)}</p>
              <p class="galeria-credito">
                ${escapeHtml(f.autor)} · ${escapeHtml(f.dataTexto || f.acervo)} (${licHtml}${origHtml}) · <span title="${escapeHtml(f.alterada)}">adaptada</span>
              </p>
              ${
                a
                  ? `<button type="button" class="galeria-ver-mapa" data-ir-atrativo="${escapeHtml(a.id)}">
                      Ver ${escapeHtml(a.nomeCurto)} (${escapeHtml(a.cidade)}) no mapa ${uiIconSvg('arrowRight', 13)}
                    </button>`
                  : ''
              }
            </div>
          </article>
        `;
      })
      .join('');
  }

  private renderizarLightbox(elLight: HTMLElement, f: FotoRegistro): void {
    const a = ATRATIVOS_POR_ID.get(f.espaco);
    const licUrl = safeHttpsUrl(f.licencaUrl);
    const origUrl = safeHttpsUrl(f.origem);

    elLight.innerHTML = `
      <div class="modal-header">
        <button type="button" class="ficha-voltar" data-voltar-galeria>
          ${uiIconSvg('back', 16)} <span>Todas as fotos</span>
        </button>
        <button type="button" class="btn-secundario btn-sm" data-galeria-aula>Criar aula</button>
        <button type="button" class="modal-fechar" aria-label="Fechar ampliação" data-fechar-light>
          ${uiIconSvg('close', 18)}
        </button>
      </div>
      <div class="lightbox-palco">
        <img
          id="lightbox-img"
          src="./${escapeHtml(f.arquivo)}"
          alt="${escapeHtml(f.legenda)}"
          width="${f.largura}"
          height="${f.altura}"
          decoding="async"
        />
      </div>
      <div class="lightbox-legenda">
        <div>
          <h3>${escapeHtml(f.legenda)}</h3>
          <p class="mono-inline">
            Autoria: ${escapeHtml(f.autor)} · ${escapeHtml(f.dataTexto)} · ${escapeHtml(f.acervo)} ·
            ${licUrl ? `<a href="${escapeHtml(licUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(f.licenca)}</a>` : escapeHtml(f.licenca)}
            ${origUrl ? ` · <a href="${escapeHtml(origUrl)}" target="_blank" rel="noopener noreferrer">Fonte original ${uiIconSvg('external', 12)}</a>` : ''}
          </p>
          <p class="lightbox-alterada">${escapeHtml(f.alterada)}</p>
        </div>
        ${
          a
            ? `<button type="button" class="btn-primario btn-sm" data-ir-atrativo="${escapeHtml(a.id)}">
                Ver no mapa ${uiIconSvg('arrowRight', 14)}
              </button>`
            : ''
        }
      </div>
    `;

    elLight.querySelector<HTMLImageElement>('#lightbox-img')?.addEventListener('error', (ev) => {
      const alvo = ev.currentTarget as HTMLImageElement;
      const palco = alvo.closest('.lightbox-palco');
      if (palco) palco.innerHTML = `<p class="galeria-fallback-txt">Não foi possível carregar esta fotografia agora.</p>`;
    });

    elLight.querySelector('[data-galeria-aula]')?.addEventListener('click', () => {
      this.fechar();
      this.onAulaFoto(f.id);
    });
    elLight.querySelector('[data-fechar-light]')?.addEventListener('click', () => this.fechar());
    elLight.querySelector('[data-voltar-galeria]')?.addEventListener('click', () => {
      this.fotoAmpliada = null;
      this.atualizarVista();
    });
    elLight.querySelector<HTMLButtonElement>('[data-ir-atrativo]')?.addEventListener('click', (ev) => {
      const id = (ev.currentTarget as HTMLButtonElement).dataset.irAtrativo || '';
      const alvo = ATRATIVOS_POR_ID.get(id);
      if (alvo) {
        this.fechar();
        this.onIrParaAtrativo(alvo);
      }
    });
  }
}
