import { IDS_LEITURA } from '../lib/passaporte';
import { BASE } from '../lib/rotas';
import '../styles/modais.css';
import { ATRATIVOS, ATRATIVOS_POR_ID, CATEGORIAS_POR_ID, REGIOES, ROTEIROS } from '../data/catalogo';
import {
  type FormatoPostal,
  compartilharOuBaixarPostal,
  renderizarCartaoPostal,
} from '../lib/cartaoPostal';
import { escapeHtml } from '../lib/html';
import { uiIconSvg } from '../lib/icones';
import { seloCarimboSvg } from '../lib/selos';
import { nivelViajante } from '../lib/passaporte';
import type { Atrativo, EstadoPassaporte } from '../types';

const NOMES_CURTOS_SELO_ROTA: Record<string, string> = {
  'linha-do-cafe-catedrais': 'Eixo 5 · Norte do Café',
  'caminho-das-tropas': 'Eixo 2 · Caminho das Tropas',
  'porto-serra-do-mar': 'Eixo 1 · Porto & Serra do Mar',
  'caminhos-do-peabiru-leitura': 'Eixo 3 · Caminhos do Peabiru',
  'aguas-e-geopatrimonio': 'Águas & Geopatrimônio',
  'terra-de-todas-as-gentes': 'Terra de Todas as Gentes',
  'memoria-negra-parana': 'Memória Negra no PR',
  'povos-indigenas-acervos': 'Povos Indígenas & Acervos',
  'rota-do-oeste-br277': 'Travessia da BR-277',
  'sabores-vinho-cafe-malte': 'Sabores: Vinho, Café & Malte',
  'fe-e-arquitetura-parana': 'Fé & Arquitetura Sacra',
};

export class PassaporteModal {
  private dialog: HTMLDialogElement;
  private onSelecionarAtrativo: (atrativo: Atrativo) => void;
  private onAbrirParceiros: () => void;
  private onToast: (msg: string) => void;
  private remetente = '';
  private mensagem = '';
  private formato: FormatoPostal = 'postal';

  constructor(
    dialog: HTMLDialogElement,
    onSelecionarAtrativo: (atrativo: Atrativo) => void,
    onAbrirParceiros: () => void,
    onToast: (msg: string) => void,
  ) {
    this.dialog = dialog;
    this.onSelecionarAtrativo = onSelecionarAtrativo;
    this.onAbrirParceiros = onAbrirParceiros;
    this.onToast = onToast;

    this.dialog.addEventListener('click', (ev) => {
      if (ev.target === this.dialog) this.fechar();
    });
  }

  public abrir(estado: EstadoPassaporte): void {
    this.render(estado);
    if (!this.dialog.open) this.dialog.showModal();
  }

  public fechar(): void {
    if (this.dialog.open) this.dialog.close();
  }

  private render(estado: EstadoPassaporte): void {
    const visitadosIds = Object.keys(estado.visitados).filter((id) => ATRATIVOS_POR_ID.has(id));
    const cidadesVisitadas = new Set(
      visitadosIds.map((id) => ATRATIVOS_POR_ID.get(id)?.cidade).filter(Boolean),
    );
    const total = ATRATIVOS.length - IDS_LEITURA.size;
    const lidos = Object.entries(estado.leituras || {}).filter(([id]) => IDS_LEITURA.has(id));
    const leiturasHtml = `<section class="pass-leituras">
      <h4>Leituras · ${lidos.length} de ${IDS_LEITURA.size}</h4>
      ${lidos.length ? lidos.map(([id, data]) => `<a href="${BASE}/lugar/${escapeHtml(id)}/">
        ${escapeHtml(ATRATIVOS_POR_ID.get(id)!.nomeCurto)} · ${escapeHtml(data.split('-').reverse().join('/'))}</a>`).join('')
        : '<p>Nas fichas de leitura, escolha “Marcar como lido”.</p>'}
    </section>`;
    const pct = total > 0 ? Math.round((visitadosIds.length / total) * 100) : 0;
    const nivel = nivelViajante(visitadosIds.length, total);

    const rotasEstaduais = ROTEIROS.filter((r) => r.escala === 'estadual' && !r.somenteLeitura);
    const selosRotas = rotasEstaduais.map((r) => {
      const cidadesNaRota = new Set<string>();
      for (const pid of r.paradas) {
        if (estado.visitados[pid]) {
          const cid = ATRATIVOS_POR_ID.get(pid)?.cidade;
          if (cid) cidadesNaRota.add(cid);
        }
      }
      return {
        nome: NOMES_CURTOS_SELO_ROTA[r.id] || r.nome,
        tituloCompleto: r.nome,
        cor: r.cor,
        desbloqueado: cidadesNaRota.size >= 2,
        cidadesCarimbadas: cidadesNaRota.size,
        totalCidades: r.cidades.length,
      };
    });
    const rotasDesbloqueadas = selosRotas.filter((s) => s.desbloqueado).length;

    const progressoRegioes = REGIOES.map((r) => {
      const daRegiao = ATRATIVOS.filter((a) => !a.modoLeitura && a.regiao === r.id);
      if (!daRegiao.length) return '';
      const feitos = daRegiao.filter((a) => Boolean(estado.visitados[a.id])).length;
      const p = daRegiao.length ? Math.round((feitos / daRegiao.length) * 100) : 0;
      return `
        <div class="pass-regiao-item">
          <div class="pass-regiao-topo">
            <span>${escapeHtml(r.nomeCurto)}</span>
            <strong class="mono-inline">${feitos}/${daRegiao.length}</strong>
          </div>
          <div class="pass-barra"><span style="width:${p}%; background:${r.cor}"></span></div>
        </div>
      `;
    }).join('');

    const carimbosHtml =
      visitadosIds.length > 0
        ? visitadosIds
            .map((id) => {
              const a = ATRATIVOS_POR_ID.get(id)!;
              const cat = CATEGORIAS_POR_ID.get(a.categoria);
              const dataIso = estado.visitados[id];
              return `
                <button type="button" class="pass-carimbo-card" data-abrir-atrativo="${escapeHtml(a.id)}" title="Ver ${escapeHtml(a.nome)} (${escapeHtml(a.cidade)}) no mapa">
                  ${seloCarimboSvg(a.id, a.categoria, cat?.cor || '#1B5E42', a.nomeCurto, dataIso, a.cidade)}
                </button>
              `;
            })
            .join('')
        : `
          <div class="pass-vazio">
            <p><strong>Nenhum carimbo ainda.</strong> Abra um lugar de visita no mapa e toque em <strong>Carimbar visita no Passaporte</strong> para colecionar selos do Paraná no seu navegador — sem login.</p>
          </div>
        `;

    this.dialog.innerHTML = `
      <div class="dialog-card modal-passaporte">
        <div class="modal-header">
          <div>
            <span class="modal-kicker">Caderno Pessoal · Sem Cadastro · ${cidadesVisitadas.size} ${cidadesVisitadas.size === 1 ? 'cidade' : 'cidades'}</span>
            <h2>Passaporte Paraná</h2>
          </div>
          <button type="button" class="modal-fechar" aria-label="Fechar passaporte" data-fechar>
            ${uiIconSvg('close', 18)}
          </button>
        </div>

        <div class="friso-parana" aria-hidden="true"></div>

        <div class="modal-content">
          <div class="pass-resumo-banner">
            <div>
              <span class="pass-nivel-label">Seu título de viagem</span>
              <h3>${escapeHtml(nivel.titulo)}</h3>
              <p>${escapeHtml(nivel.descricao)}</p>
            </div>
            <div class="pass-placar">
              <strong class="mono-inline">${visitadosIds.length}<span>/${total}</span></strong>
              <small>${pct}% · ${rotasDesbloqueadas}/${rotasEstaduais.length} rotas</small>
            </div>
          </div>

          <section class="pass-secao">
            <h4>Progresso nos ${REGIOES.length} eixos do Paraná</h4>
            <div class="pass-regioes-grid">${progressoRegioes}</div>
          </section>

          <section class="pass-secao">
            <h4>Selos de Rotas Estaduais (${rotasDesbloqueadas}/${rotasEstaduais.length} — carimbe 2+ cidades na mesma rota)</h4>
            <div class="pass-rotas-selos">
              ${selosRotas
                .map(
                  (s) => `
                <div class="pass-rota-selo ${s.desbloqueado ? 'is-unlocked' : ''}" style="--rota-cor: ${s.cor}" title="${escapeHtml(s.tituloCompleto)}">
                  <span class="pass-rota-dot" aria-hidden="true"></span>
                  <span class="pass-rota-nome">${escapeHtml(s.nome)}</span>
                  <span class="mono-inline pass-rota-cont">${s.cidadesCarimbadas}/${s.totalCidades} cid.</span>
                </div>`,
                )
                .join('')}
            </div>
          </section>

          <section class="pass-secao">
            ${leiturasHtml}
          <h4>Carimbos colecionados (${visitadosIds.length})</h4>
            <div class="pass-carimbos-grid">${carimbosHtml}</div>
          </section>

          <section class="pass-secao pass-postal-box">
            <div class="pass-postal-topo">
              <div>
                <h4>Cartão-Postal &amp; Stories do Paraná</h4>
                <p class="pass-postal-intro">
                  Monte sua lembrança com fotos reais dos lugares visitados, selo da Araucária e carimbos inclinados — pronta para WhatsApp, Instagram Stories ou impressão.
                </p>
              </div>
              <div class="postal-formato-toggle" role="group" aria-label="Formato do cartão-postal">
                <button type="button" class="chip-mini ${this.formato === 'postal' ? 'is-active' : ''}" aria-pressed="${this.formato === 'postal'}" data-formato="postal">
                  Cartão 3:2
                </button>
                <button type="button" class="chip-mini ${this.formato === 'stories' ? 'is-active' : ''}" aria-pressed="${this.formato === 'stories'}" data-formato="stories">
                  Stories 9:16
                </button>
              </div>
            </div>

            <div class="pass-postal-form">
              <label>
                <span>Seu nome ou assinatura</span>
                <input type="text" id="postal-remetente" maxlength="40" placeholder="Ex.: Ana viajando pelo Paraná" value="${escapeHtml(this.remetente)}" />
              </label>
              <label>
                <span>Mensagem do cartão-postal</span>
                <input type="text" id="postal-mensagem" maxlength="140" placeholder="Ex.: De Curitiba e Vila Velha às Cataratas do Iguaçu!" value="${escapeHtml(this.mensagem)}" />
              </label>
            </div>
            <p class="pass-postal-intro">
              <strong>Privacidade (LGPD/ECA):</strong> o cartão-postal é gerado integralmente no seu navegador, sem envio ao servidor. Em atividades escolares, não informe nome completo nem dados de contato de menores.
            </p>
            <div class="pass-postal-preview-wrap ${this.formato === 'stories' ? 'is-stories' : ''}" id="postal-preview-wrap">
              <canvas id="canvas-cartao-postal" aria-label="Prévia do cartão-postal digital do Paraná"></canvas>
            </div>
            <div class="pass-postal-acoes">
              <button type="button" class="btn-secundario" id="btn-baixar-postal">
                Baixar PNG
              </button>
              <button type="button" class="btn-primario" id="btn-compartilhar-postal">
                ${uiIconSvg('share', 16)} Compartilhar ${this.formato === 'stories' ? 'nos Stories' : 'postal'}
              </button>
            </div>
          </section>

          <div class="pass-anfitrioes-nota">
            <p>
              <strong>Rede de Pontos Anfitriões no Paraná:</strong> aberta gratuitamente a hotéis, cafés, museus, parques, IGRs e COMTURs em todo o estado para distribuir o guia via QR Code.
            </p>
            <button type="button" class="link-editorial-sutil" id="btn-credenciar-anfitriao">
              Quer gerar o Display QR para sua cidade ou recepção? ${uiIconSvg('arrowRight', 13)}
            </button>
          </div>
        </div>
      </div>
    `;

    const canvas = this.dialog.querySelector<HTMLCanvasElement>('#canvas-cartao-postal');
    const previewWrap = this.dialog.querySelector<HTMLElement>('#postal-preview-wrap');
    const inputRemetente = this.dialog.querySelector<HTMLInputElement>('#postal-remetente');
    const inputMensagem = this.dialog.querySelector<HTMLInputElement>('#postal-mensagem');
    const btnShare = this.dialog.querySelector<HTMLButtonElement>('#btn-compartilhar-postal');

    let timerDesenho: number | undefined;
    let renderPendente: Promise<void> = Promise.resolve();

    const desenharAgora = (): Promise<void> => {
      if (!canvas) return Promise.resolve();
      const p = renderizarCartaoPostal(canvas, {
        remetente: this.remetente,
        mensagem: this.mensagem,
        visitados: estado.visitados,
        formato: this.formato,
      });
      renderPendente = p;
      return p;
    };

    const redesenharDebounced = () => {
      this.remetente = inputRemetente?.value || '';
      this.mensagem = inputMensagem?.value || '';
      window.clearTimeout(timerDesenho);
      timerDesenho = window.setTimeout(() => void desenharAgora(), 70);
    };

    void desenharAgora();
    inputRemetente?.addEventListener('input', redesenharDebounced);
    inputMensagem?.addEventListener('input', redesenharDebounced);

    const btnsFormato = Array.from(this.dialog.querySelectorAll<HTMLButtonElement>('[data-formato]'));
    btnsFormato.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.formato = (btn.dataset.formato as FormatoPostal) || 'postal';
        btnsFormato.forEach((b) => {
          const ativo = b.dataset.formato === this.formato;
          b.classList.toggle('is-active', ativo);
          b.setAttribute('aria-pressed', String(ativo));
        });
        previewWrap?.classList.toggle('is-stories', this.formato === 'stories');
        if (btnShare) {
          btnShare.innerHTML = `${uiIconSvg('share', 16)} Compartilhar ${this.formato === 'stories' ? 'nos Stories' : 'postal'}`;
        }
        window.clearTimeout(timerDesenho);
        void desenharAgora();
      });
    });

    this.dialog.querySelector('#btn-baixar-postal')?.addEventListener('click', async () => {
      if (!canvas) return;
      window.clearTimeout(timerDesenho);
      await desenharAgora();
      await renderPendente;
      const msg = await compartilharOuBaixarPostal(canvas, 'baixar', this.formato);
      this.onToast(msg);
    });

    btnShare?.addEventListener('click', async () => {
      if (!canvas) return;
      window.clearTimeout(timerDesenho);
      await desenharAgora();
      await renderPendente;
      const msg = await compartilharOuBaixarPostal(canvas, 'compartilhar', this.formato);
      this.onToast(msg);
    });

    this.dialog.querySelector('#btn-credenciar-anfitriao')?.addEventListener('click', () => {
      this.fechar();
      this.onAbrirParceiros();
    });

    this.dialog.querySelector('[data-fechar]')?.addEventListener('click', () => this.fechar());
    this.dialog.querySelectorAll<HTMLButtonElement>('[data-abrir-atrativo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const a = ATRATIVOS_POR_ID.get(btn.dataset.abrirAtrativo || '');
        if (a) {
          this.fechar();
          this.onSelecionarAtrativo(a);
        }
      });
    });
  }
}
