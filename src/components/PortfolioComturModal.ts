import '../styles/modais.css';
import acervoAcademicoRaw from '../data/acervo-academico.json';
import fontesRaw from '../data/fontes.json';
import redeParanaRaw from '../data/rede-parana.json';
import {
  DEFINICAO_PESQUISA_REGIONAL,
  resumoCidadesRedeTexto,
  totalCidadesRede,
} from '../lib/segundoNivel';
import {
  ATRATIVOS,
  CIDADES_ORDENADAS,
  FOTOS,
  ODS_LISTA,
  POLITICA_FOTOS,
  REGIOES,
  ROTEIROS,
  urlWhatsAppEquipe,
} from '../data/catalogo';
import { escapeHtml, safeHttpsUrl } from '../lib/html';
import { contarFotosPorTipo, formatarFonteFotos } from '../lib/resumoFotos';
import { uiIconSvg } from '../lib/icones';
import { IRMA_URL, SITE_URL } from '../lib/rotas';
import { registrarUsoNcs } from '../lib/usoNcs';
import type { FonteReferencia } from '../types';

const FONTES = fontesRaw as unknown as FonteReferencia[];
interface TrabalhoAcademico {
  cidade: string;
  eixo?: string;
  prioridade?: string;
  situacao?: string;
  autoria: string;
  titulo: string;
  ano: string;
  instituicao: string;
  url: string;
  licenca: string;
  usoNaoComercial?: boolean;
  cuidado?: string;
}
const ACERVO_ACADEMICO = acervoAcademicoRaw as {
  totalObras: number;
  totalVinculos: number;
  totalVinculosRecorte?: number;
  totalCatalogado: number;
  obrasPorSituacao?: {
    pronto: number;
    restricao: number;
    complementar: number;
    conferir: number;
  };
  obrasPorTipo?: Record<string, number>;
  totalProntoTextoBase?: number;
  totalComplementar?: number;
  totalProntoComRestricao: number;
  totalConferirAntes: number;
  totalPrioridadeA: number;
  totalUsoNaoComercial?: number;
  cidadesCatalogadas: number;
  destaques: TrabalhoAcademico[];
};

export type AbaComtur = 'projeto' | 'agenda2030' | 'parceiros' | 'creditos' | 'colaborar';

export class PortfolioComturModal {
  private dialog: HTMLDialogElement;
  private abaAtiva: AbaComtur = 'projeto';
  private assuntoColaboracao = '';
  private onToast: (msg: string) => void;
  private onAbrirEscola?: (aba?: 'sequencias' | 'acervo') => void;
  private shellMontado = false;
  private nomeHostQr = '';
  private destinoQr = '';

  constructor(
    dialog: HTMLDialogElement,
    onToast: (msg: string) => void,
    onAbrirEscola?: (aba?: 'sequencias' | 'acervo') => void,
  ) {
    this.dialog = dialog;
    this.onToast = onToast;
    this.onAbrirEscola = onAbrirEscola;

    this.dialog.addEventListener('click', (ev) => {
      if (ev.target === this.dialog) this.fechar();
    });
  }

  public abrir(aba: AbaComtur = 'projeto', assuntoColaboracao = ''): void {
    this.assuntoColaboracao = assuntoColaboracao;
    if (!this.shellMontado) this.renderShell();
    this.selecionarAba(aba, false);
    if (!this.dialog.open) this.dialog.showModal();
  }

  public fechar(): void {
    if (this.dialog.open) this.dialog.close();
  }

  private selecionarAba(novaAba: AbaComtur, moverFoco = false): void {
    this.abaAtiva = novaAba;
    const tabs = Array.from(this.dialog.querySelectorAll<HTMLButtonElement>('[data-aba]'));
    tabs.forEach((t) => {
      const ativo = t.dataset.aba === novaAba;
      t.classList.toggle('is-active', ativo);
      t.setAttribute('aria-selected', String(ativo));
      t.tabIndex = ativo ? 0 : -1;
      if (ativo && moverFoco) t.focus();
    });
    const panel = this.dialog.querySelector<HTMLElement>('#panel-inst-conteudo');
    if (panel) {
      panel.setAttribute('aria-labelledby', `tab-inst-${novaAba}`);
      panel.scrollTop = 0;
    }
    this.renderConteudo();
  }

  private renderShell(): void {
    this.shellMontado = true;
    const abas: { id: AbaComtur; label: string }[] = [
      { id: 'projeto', label: 'Sobre & Governança' },
      { id: 'parceiros', label: 'Uso Público, Editais & Display QR' },
      { id: 'agenda2030', label: 'Agenda 2030 (ODS)' },
      { id: 'creditos', label: 'Fontes & Licenças' },
      { id: 'colaborar', label: 'Sugerir Lugar / Foto' },
    ];

    this.dialog.innerHTML = `
      <div class="dialog-card modal-comtur">
        <div class="modal-header">
          <div>
            <span class="modal-kicker">Bem Público Digital Aberto · ${totalCidadesRede(redeParanaRaw.resumo)} Cidades na Rede (${CIDADES_ORDENADAS.length} no Mapa) em ${REGIOES.length} Eixos · Produto Simprax cedido à NCS</span>
            <h2>Te Amo Paraná — Atlas &amp; Rede Estadual</h2>
          </div>
          <button type="button" class="modal-fechar" aria-label="Fechar janela institucional" data-fechar>
            ${uiIconSvg('close', 18)}
          </button>
        </div>

        <div class="friso-parana" aria-hidden="true"></div>

        <div class="comtur-tabs" role="tablist" aria-label="Seções do projeto institucional">
          ${abas
            .map(
              (t) => `
            <button
              type="button"
              role="tab"
              id="tab-inst-${t.id}"
              aria-controls="panel-inst-conteudo"
              aria-selected="${this.abaAtiva === t.id}"
              tabindex="${this.abaAtiva === t.id ? '0' : '-1'}"
              class="comtur-tab ${this.abaAtiva === t.id ? 'is-active' : ''}"
              data-aba="${t.id}"
            >
              ${t.label}
            </button>`,
            )
            .join('')}
        </div>

        <div class="modal-content comtur-body" id="panel-inst-conteudo" role="tabpanel" aria-labelledby="tab-inst-${this.abaAtiva}"></div>
      </div>
    `;

    this.dialog.querySelector('[data-fechar]')?.addEventListener('click', () => this.fechar());

    const tabs = Array.from(this.dialog.querySelectorAll<HTMLButtonElement>('[data-aba]'));
    tabs.forEach((btn, idx) => {
      btn.addEventListener('click', () => this.selecionarAba(btn.dataset.aba as AbaComtur));
      btn.addEventListener('keydown', (ev) => {
        if (ev.key === 'ArrowRight') {
          ev.preventDefault();
          this.selecionarAba(tabs[(idx + 1) % tabs.length].dataset.aba as AbaComtur, true);
        } else if (ev.key === 'ArrowLeft') {
          ev.preventDefault();
          this.selecionarAba(tabs[(idx - 1 + tabs.length) % tabs.length].dataset.aba as AbaComtur, true);
        } else if (ev.key === 'Home') {
          ev.preventDefault();
          this.selecionarAba(tabs[0].dataset.aba as AbaComtur, true);
        } else if (ev.key === 'End') {
          ev.preventDefault();
          this.selecionarAba(tabs[tabs.length - 1].dataset.aba as AbaComtur, true);
        }
      });
    });
  }

  private renderConteudo(): void {
    const body = this.dialog.querySelector<HTMLElement>('#panel-inst-conteudo');
    if (!body) return;

    const rotasEstaduais = ROTEIROS.filter((r) => r.escala === 'estadual').length;

    if (this.abaAtiva === 'projeto') {
      body.innerHTML = `
        <section class="comtur-hero">
          <p class="comtur-lead">
            <strong>Te Amo Paraná</strong> (<strong>ncs.org.br/te-amo-parana</strong>) é um produto da <strong>Simprax</strong> cedido gratuitamente à <strong>Nossa Comunidade Sustentável (NCS)</strong>: atlas educativo, cultural e turístico aberto com a escola como público principal, reunindo <strong>${totalCidadesRede(redeParanaRaw.resumo)} cidades na rede (${escapeHtml(resumoCidadesRedeTexto(redeParanaRaw.resumo))}) em ${REGIOES.length} eixos territoriais</strong> (${CIDADES_ORDENADAS.length} com lugares no mapa) — <strong>pensado para dialogar com</strong> a <strong>SETU-PR</strong>, o <strong>Viaje Paraná</strong> (Serviço Social Autônomo — Lei Estadual 21.355/2023), os <strong>Caminhos do Peabiru</strong> (Lei Estadual 21.046/2022 e Decreto 8.025/2024 — 84 municípios no decreto, 97 com adesão — AEN, 23/06/2025), as <strong>19 Instâncias de Governança Regional (IGRs) de turismo</strong> (AEN, 2023), o <strong>Sebrae/PR</strong>, a <strong>AMP</strong>, associações regionais, universidades, escolas e <strong>COMTURs</strong>. Nenhuma instituição pública apoiou ou validou formalmente o projeto até o momento.
          </p>
          <p class="comtur-nota-rede">
            <strong>Expansão contínua da pesquisa em todos os ${REGIOES.length} eixos (rede de ${totalCidadesRede(redeParanaRaw.resumo)} cidades — ${escapeHtml(resumoCidadesRedeTexto(redeParanaRaw.resumo))} —, ${CIDADES_ORDENADAS.length} delas com lugares no mapa, passando pelos 18 territórios turísticos do Decreto Estadual 10.256/2025; 27 Indicações Geográficas em junho de 2026 — AEN):</strong>
            ${escapeHtml(DEFINICAO_PESQUISA_REGIONAL)} Lugares no mapa entram como camada complementar, sempre com fonte pública e coordenada conferida no OpenStreetMap.
          </p>
          <div class="comtur-strip-editorial" aria-label="Indicadores do guia">
            <div class="strip-metric"><strong>${ATRATIVOS.length}</strong><span>Lugares mapeados</span></div>
            <div class="strip-metric"><strong>${CIDADES_ORDENADAS.length}</strong><span>Cidades no mapa (de ${totalCidadesRede(redeParanaRaw.resumo)} na rede)</span></div>
            <div class="strip-metric"><strong>${ROTEIROS.length}</strong><span>Rotas (${rotasEstaduais} estaduais)</span></div>
            <div class="strip-metric"><strong>${FOTOS.length}</strong><span>Fotos livres</span></div>
          </div>
        </section>

        <section class="comtur-secao">
          <h3>Governança &amp; Quem constrói o Te Amo Paraná</h3>
          <div class="parceiros-grid">
            <article class="parceiro-card">
              <span class="parceiro-tag">Tecnologia &amp; Cartografia Aberta</span>
              <h4>Simprax</h4>
              <p>Plataforma tecnológica (razão social <em>CS Hub Tecnologia de Validação Ltda.</em> — forma jurídica em atualização), motor cartográfico vetorial via MapLibre GL (OpenStreetMap), visão de satélite com ruas e camada 2D automática.</p>
              <a href="https://www.simprax.ai" target="_blank" rel="noopener noreferrer">simprax.ai ${uiIconSvg('external', 13)}</a>
            </article>
            <article class="parceiro-card">
              <span class="parceiro-tag">OSC · Uso Público Gratuito &amp; Editais</span>
              <h4>Nossa Comunidade Sustentável (NCS)</h4>
              <p>Organização da Sociedade Civil voltada ao uso público gratuito, articulação com escolas, conselhos municipais e editais MROSC (Lei 13.019/2014) alinhados à Agenda 2030 (termo escrito entre parceiros em formalização).</p>
              <a href="https://www.ncs.org.br" target="_blank" rel="noopener noreferrer">ncs.org.br ${uiIconSvg('external', 13)}</a>
            </article>
            <article class="parceiro-card">
              <span class="parceiro-tag">Metodologia nascida no Te Amo Londrina</span>
              <h4>Prof.ª Eliane Aparecida Candoti</h4>
              <p>Metodologia nascida no Te Amo Londrina, com a Prof.ª Eliane Aparecida Candoti, historiadora e educadora patrimonial ligada ao projeto irmão de Londrina (<em>Conhecer Londrina Digital</em> e <em>Caminhos da Memória</em>). Esta edição estadual ainda não foi lida nem conferida por ela; o acervo reúne ${ACERVO_ACADEMICO.totalObras.toLocaleString('pt-BR')} referências (${(ACERVO_ACADEMICO.obrasPorTipo?.pesquisa ?? 0).toLocaleString('pt-BR')} pesquisas e outras fontes públicas; ${ACERVO_ACADEMICO.totalVinculos.toLocaleString('pt-BR')} vínculos por cidade) de universidades públicas e privadas, do Paraná e de outros estados, além de documentos do IBGE, do INPI e de órgãos públicos.</p>
            </article>
          </div>
        </section>

        <section class="comtur-secao neutralidade-box">
          <h3>Rigor Documental, Ética Comunitária &amp; Independência Editorial</h3>
          <p>
            O <strong>Te Amo Paraná</strong> forma uma rede de atlas integrados com o <a href="${IRMA_URL}/" target="_blank" rel="noopener noreferrer">Te Amo Londrina (ncs.org.br/te-amo-londrina) ${uiIconSvg('external', 12)}</a>. Não pratica ranking pago, não cobra taxa de adesão, cita fontes nomeadas nas fichas, publica fotografias apenas com licença livre conferida (padrão TASL) e opera sem cookies de rastreamento (LGPD).
          </p>
          <p>
            <strong>Proteção ética &amp; devolução comunitária:</strong> nenhum endereço de terreiro ou casa de matriz africana, terra indígena/tekoha, comunidade quilombola, faxinal, propriedade particular rural, abrigo de migrantes, pintura rupestre, garimpo ou sítio arqueológico vulnerável é publicado. Qualquer comunidade tradicional ou associação cultural pode revisar, corrigir ou solicitar retirada imediata de sua menção.
            Rotas de <strong>memória negra e povos indígenas</strong> operam em modo leitura, museus públicos e acervos universitários — visitas a entidades, terreiros, quilombos ou terras indígenas dependem sempre de acordo prévio com a comunidade (e autorização da FUNAI quando aplicável).
          </p>
        </section>

        <section class="comtur-secao">
          <h3>Ativos práticos para Escolas, IGRs, COMTURs e Prefeituras</h3>
          <ul class="ativos-lista">
            <li><strong>Camada Para a Escola (ODS 4 · Leis 10.639/2003 &amp; 11.645/2008):</strong> sequências didáticas completas para os 9 eixos (fundamental e médio), 9 linhas temáticas norteadoras e o acervo de ${ACERVO_ACADEMICO.totalObras.toLocaleString('pt-BR')} referências (${(ACERVO_ACADEMICO.obrasPorTipo?.pesquisa ?? 0).toLocaleString('pt-BR')} pesquisas e outras fontes públicas; ${ACERVO_ACADEMICO.totalVinculos.toLocaleString('pt-BR')} vínculos por cidade) sem fins comerciais.</li>
            <li><strong>Mapa Vetorial + Visão de Satélite (e Modo 2D automático):</strong> malha oficial do IBGE, camadas opcionais das 10 Mesorregiões (divisão histórica IBGE anterior a 2017) e 6 Grandes Rios do Paraná.</li>
            <li><strong>Display QR Code imprimível (300 DPI em A5):</strong> escolas, secretarias de turismo, hotéis, CATs, museus e eventos geram aqui mesmo seu cartaz apontando para o Paraná, para um dos 9 eixos ou para uma rota específica.</li>
          </ul>
          <div class="comtur-cta-linha">
            <button type="button" class="btn-primario" data-abrir-escola-modal>Abrir Para a Escola &amp; 9 Eixos ${uiIconSvg('arrowRight', 14)}</button>
            <button type="button" class="btn-secundario" data-ir-aba="parceiros">Gerar Display QR e editais</button>
            <button type="button" class="btn-secundario" data-ir-aba="colaborar">Sugerir atualização ou foto</button>
          </div>
        </section>
      `;
    } else if (this.abaAtiva === 'parceiros') {
      const msgMidiaKit =
        'Olá! Conheci o atlas Te Amo Paraná (ncs.org.br/te-amo-parana) e gostaria de conversar sobre uso escolar, confirmação de dados municipais, Display QR ou editais via NCS.';
      body.innerHTML = `
        <section class="comtur-secao">
          <h3>Uso Público Gratuito, Editais (MROSC) e Display QR Code</h3>
          <p>
            O <strong>Te Amo Paraná</strong> funciona no navegador sem cadastro nem anúncios, cedido gratuitamente pela Simprax à OSC <strong>Nossa Comunidade Sustentável (NCS)</strong>, com separação clara entre uso público gratuito e fomento institucional sem interferência editorial:
          </p>

          <div class="apoiadores-slots">
            <article class="slot-card">
              <span class="slot-etiqueta">100% Gratuito · Sem custo para o município</span>
              <h4>Uso Gratuito por Escolas, Municípios &amp; Conselhos</h4>
              <p>Inclusão de referências municipais, atualização de fichas e uso de Displays QR em escolas, bibliotecas e Centros de Atendimento ao Turista são <strong>100% gratuitos</strong>, sem vínculo formal exigido.</p>
              <ul class="slot-entregas">
                <li>Envio de correções e fontes por e-mail (<a href="mailto:contato@ncs.org.br">contato@ncs.org.br</a>)</li>
                <li>Kit Display QR Code imprimível (A5 a 300 DPI) para escolas, museus e CATs</li>
                <li>Código aberto (MIT) e dados abertos (CC BY 4.0) em <code>/dados/</code></li>
              </ul>
            </article>
            <article class="slot-card">
              <span class="slot-etiqueta">Editais Públicos &amp; MROSC</span>
              <h4>Fomento Cultural &amp; Apoio Institucional via NCS</h4>
              <p>Novas etapas de pesquisa, tradução ou acessibilidade podem ser submetidas pela <strong>OSC NCS</strong> a editais públicos / MROSC (Lei 13.019/2014) ou apoio institucional sem interferência editorial nem espaço comercial (o acervo escolar e obras não comerciais permanecem livres de anúncios ou patrocinadores).</p>
              <ul class="slot-entregas">
                <li>Transparência pública de receitas e entregas no portal da NCS</li>
                <li>Métricas agregadas anônimas first-party (zero cookies, zero IP)</li>
                <li>Enquadramento unificado aos ODS 4, 8, 10, 11, 12, 15 e 17 da Agenda 2030</li>
              </ul>
            </article>
            <article class="slot-card">
              <span class="slot-etiqueta">Gratuito · Distribuição Local</span>
              <h4>Ponto Anfitrião (Escolas, Museus, CATs &amp; Espaços)</h4>
              <p>Qualquer escola, biblioteca, museu, parque, café ou evento no Paraná pode imprimir gratuitamente o Display QR Code apontando para o mapa estadual, um eixo ou uma rota.</p>
              <ul class="slot-entregas">
                <li>Display QR Code em alta resolução (1748×2480 px — A5 a 300 DPI, pronto para A5 ou A4)</li>
                <li>Link direto abrindo no eixo ou na rota da sua cidade</li>
                <li>Canal direto de correção por e-mail em <a href="mailto:contato@ncs.org.br">contato@ncs.org.br</a></li>
              </ul>
            </article>
          </div>
        </section>

        <section class="comtur-secao qr-builder-box">
          <div class="qr-builder-head">
            <div>
              <span class="slot-etiqueta">${uiIconSvg('qr', 13)} Alta resolução (1748×2480 px · A5 300 DPI / A4)</span>
              <h3>Gere agora o Display QR Code para sua cidade, recepção ou evento</h3>
              <p>Personalize com o nome do hotel, secretaria, parque ou congresso, escolha uma região ou rota de abertura e baixe em alta resolução.</p>
            </div>
          </div>

          <div class="qr-builder-grid">
            <div class="qr-builder-form">
              <label>
                <span>Nome do hotel, café, secretaria, CAT ou evento</span>
                <input type="text" id="qr-host-nome" maxlength="46" placeholder="Ex.: CAT Foz do Iguaçu · Hotel Centro Curitiba" value="${escapeHtml(this.nomeHostQr)}" />
              </label>
              <label>
                <span>Página de abertura ao escanear</span>
                <select id="qr-host-destino">
                  <option value="">Atlas do Paraná — ${CIDADES_ORDENADAS.length} cidades no mapa e ${REGIOES.length} eixos (${ATRATIVOS.length} lugares)</option>
                  <optgroup label="Abrir direto em um dos 9 Eixos do Paraná">
                    ${REGIOES.map(
                      (reg) =>
                        `<option value="regiao:${escapeHtml(reg.id)}" ${this.destinoQr === `regiao:${reg.id}` ? 'selected' : ''}>${escapeHtml(reg.nome)}</option>`,
                    ).join('')}
                  </optgroup>
                  <optgroup label="Abrir direto em uma Rota Temática">
                    ${ROTEIROS.map(
                      (r) =>
                        `<option value="roteiro:${escapeHtml(r.id)}" ${this.destinoQr === `roteiro:${r.id}` ? 'selected' : ''}>${r.escala === 'estadual' ? '[Estadual]' : '[Regional]'} ${escapeHtml(r.nome)}</option>`,
                    ).join('')}
                  </optgroup>
                </select>
              </label>
              <button type="button" class="btn-primario" id="btn-baixar-display-qr">
                ${uiIconSvg('qr', 15)} Baixar Display QR imprimível (PNG)
              </button>
              <p class="qr-builder-dica">Imprima em papel 180 g ou coloque em acrílico A5/A4 no balcão, CAT, elevador ou mesas.</p>
            </div>
            <div class="qr-builder-preview">
              <canvas id="canvas-display-qr" aria-label="Prévia do Display QR Code imprimível do Te Amo Paraná"></canvas>
            </div>
          </div>
        </section>

        <div class="apoiadores-contato">
          <div>
            <h4>Contato institucional, correções e fomento via NCS</h4>
            <p>Sugestões de correção, envio de pesquisas e contato institucional podem ser enviados diretamente para <a href="mailto:contato@ncs.org.br">contato@ncs.org.br</a> (<strong>NCS</strong> — <a href="https://www.ncs.org.br" target="_blank" rel="noopener noreferrer">ncs.org.br</a>) ou para a equipe técnica da <strong>Simprax</strong> (<a href="https://www.simprax.ai" target="_blank" rel="noopener noreferrer">simprax.ai</a>).</p>
          </div>
          <div class="apoiadores-links">
            <a class="btn-primario" href="mailto:contato@ncs.org.br?subject=${encodeURIComponent('Te Amo Paraná — Contato Institucional / Correção')}">
              E-mail institucional (contato@ncs.org.br)
            </a>
            <a class="btn-secundario" href="${escapeHtml(urlWhatsAppEquipe(msgMidiaKit))}" target="_blank" rel="noopener noreferrer">
              ${uiIconSvg('share', 15)} WhatsApp (43) 99671-9999
            </a>
            <a class="btn-secundario" href="https://www.ncs.org.br" target="_blank" rel="noopener noreferrer">
              Portal institucional NCS ${uiIconSvg('external', 13)}
            </a>
          </div>
        </div>
      `;

      this.bindGeradorQr(body);
    } else if (this.abaAtiva === 'agenda2030') {
      body.innerHTML = `
        <section class="comtur-secao">
          <h3>Alinhamento à Agenda 2030 (ONU) no Paraná</h3>
          <p>
            A conexão com os <strong>Objetivos de Desenvolvimento Sustentável (ODS)</strong> orienta a governança editorial do <strong>Te Amo Paraná</strong>, pensada para dialogar com projetos de extensão universitária e futuras chamadas públicas (sem vínculo formal vigente com órgãos ou editais), organizando indicadores territoriais sem sobrecarregar a experiência do viajante.
          </p>
          <div class="ods-cards-grid">
            ${ODS_LISTA.map((o) => {
              const qtd = ATRATIVOS.filter((a) => a.ods.includes(o.codigo)).length;
              return `
                <article class="ods-card-detail" style="--ods-cor: ${o.cor}">
                  <div class="ods-card-num" style="background: ${o.cor}; color: ${o.corTextoNoFundo}">ODS ${o.numero}</div>
                  <div>
                    <h4>${escapeHtml(o.titulo)}</h4>
                    <p class="ods-meta">${escapeHtml(o.metaTurismo)}</p>
                    <p>${escapeHtml(o.descricaoCurta)}</p>
                    <span class="ods-contagem" style="background: ${o.corFundoSuave || '#FAF5EB'}; color: ${o.corTextoClaro}">${qtd} lugares mapeados nos 9 eixos</span>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        </section>
      `;
    } else if (this.abaAtiva === 'creditos') {
      const agrupados = new Map<
        string,
        { autor: string; acervo: string; licenca: string; licencaUrl: string; qtd: number }
      >();
      for (const f of FOTOS) {
        const chave = `${f.autor.toLowerCase()}|${f.acervo.toLowerCase()}|${f.licenca}`;
        const atual = agrupados.get(chave);
        if (atual) atual.qtd++;
        else {
          agrupados.set(chave, {
            autor: f.autor,
            acervo: f.acervo,
            licenca: f.licenca,
            licencaUrl: f.licencaUrl,
            qtd: 1,
          });
        }
      }

      const comFoto = new Set(FOTOS.map((f) => f.espaco)).size;

      body.innerHTML = `
        <section class="comtur-secao">
          <h3>Páginas Públicas Consultadas, Referências e Base Cartográfica</h3>
          <ul class="fontes-lista">
            ${(() => {
              const fonteFotosDinamica = formatarFonteFotos(FOTOS);
              return FONTES.map((f) => {
                const u = safeHttpsUrl(f.url);
                const ehFotos = f.id === 'wikimedia-commons';
                const tit = ehFotos ? fonteFotosDinamica.titulo : f.titulo;
                const descFonte = ehFotos ? fonteFotosDinamica.descricao : f.descricao;
                return `
                  <li>
                    <strong>${escapeHtml(tit)}</strong> — <span>${escapeHtml(f.autoria)}</span>
                    <p>${escapeHtml(descFonte)} ${u ? `<a href="${escapeHtml(u)}" target="_blank" rel="noopener noreferrer">Acessar ${uiIconSvg('external', 12)}</a>` : ''}</p>
                  </li>`;
              }).join('');
            })()}
          </ul>
        </section>

        <section class="comtur-secao">
          <h3>Quem estudou este caminho — Acervo de Referências (${ACERVO_ACADEMICO.totalObras.toLocaleString('pt-BR')} obras · ${ACERVO_ACADEMICO.totalVinculos.toLocaleString('pt-BR')} vínculos)</h3>
          <p>
            A curadoria do Te Amo Paraná dialoga com um acervo de <strong>${ACERVO_ACADEMICO.totalObras.toLocaleString('pt-BR')} referências distintas (${(ACERVO_ACADEMICO.obrasPorTipo?.pesquisa ?? 0).toLocaleString('pt-BR')} pesquisas acadêmicas e científicas, além de IBGE, INPI, órgãos públicos, normas e imprensa; ${ACERVO_ACADEMICO.totalVinculos.toLocaleString('pt-BR')} vínculos por cidade${ACERVO_ACADEMICO.totalVinculosRecorte ? ` + ${ACERVO_ACADEMICO.totalVinculosRecorte} em recortes regionais` : ''})</strong> (${ACERVO_ACADEMICO.totalProntoTextoBase ?? 0} vínculos texto-base, ${ACERVO_ACADEMICO.totalComplementar ?? 0} leitura complementar, ${ACERVO_ACADEMICO.totalProntoComRestricao} com ressalva de dados e ${ACERVO_ACADEMICO.totalConferirAntes} em conferência, cobrindo ${ACERVO_ACADEMICO.cidadesCatalogadas} municípios (${escapeHtml(resumoCidadesRedeTexto(redeParanaRaw.resumo))}) e recortes regionais). Obras com licença não comercial (CC BY-NC / uso educacional) são exibidas exclusivamente na área não comercial <em>Para a escola</em>.
          </p>
          <p class="comtur-cta-linha">
            <button type="button" class="btn-secundario" data-abrir-escola-acervo>
              Explorar todas as ${ACERVO_ACADEMICO.totalObras.toLocaleString('pt-BR')} referências por cidade em Para a Escola ${uiIconSvg('arrowRight', 13)}
            </button>
          </p>
          <details class="acervo-academico-details">
            <summary>Ver ${ACERVO_ACADEMICO.destaques.filter((t) => !t.usoNaoComercial).length} pesquisas em destaque sem restrição comercial</summary>
            <ul class="fontes-lista acervo-academico-lista">
              ${ACERVO_ACADEMICO.destaques
                .filter((t) => !t.usoNaoComercial)
                .map((t) => {
                  const u = safeHttpsUrl(t.url);
                  return `
                    <li>
                      <strong>${escapeHtml(t.cidade)} · ${escapeHtml(t.titulo)}</strong>
                      <span>(${escapeHtml(t.ano)} · ${escapeHtml(t.autoria)} — ${escapeHtml(t.instituicao)})</span>
                      <p class="mono-inline">${escapeHtml(t.licenca)}${u ? ` · <a href="${escapeHtml(u)}" target="_blank" rel="noopener noreferrer">Ler trabalho ${uiIconSvg('external', 12)}</a>` : ''}</p>
                      ${t.cuidado ? `<p class="acervo-cuidado-inline"><strong>Cuidado de uso:</strong> ${escapeHtml(t.cuidado)}</p>` : ''}
                    </li>`;
                })
                .join('')}
            </ul>
          </details>
        </section>

        <section class="comtur-secao">
          <h3>Política de Imagens, Cobertura e Atribuição TASL</h3>
          <p>${escapeHtml(POLITICA_FOTOS)}</p>
          <div class="licencas-compromisso-nota">
            <strong>Compromisso de licenças conferidas (${FOTOS.length} fotos em ${comFoto} de ${ATRATIVOS.length} lugares):</strong> publicamos fotografias de licença aberta conferida no Wikimedia Commons (CC0 1.0, Domínio público, CC BY e CC BY-SA), com atribuição TASL completa${contarFotosPorTipo(FOTOS).cedidas > 0 ? `, e ${contarFotosPorTipo(FOTOS).cedidas} fotografias cedidas por escrito por quem as produziu, com crédito ao autor e registro da cessão na página Sobre` : ''}. Nos lugares ainda sem foto livre, exibimos a <strong>Placa Editorial</strong> com link para fotos no Google Maps e convite gratuito para fotógrafos locais, prefeituras e responsáveis cederem registros autorizados.
          </div>
          <div class="creditos-tabela-wrap">
            <table class="creditos-tabela">
              <thead>
                <tr>
                  <th>Fotógrafo(a)</th>
                  <th>Acervo</th>
                  <th>Licença (clicável)</th>
                  <th>Fotos</th>
                </tr>
              </thead>
              <tbody>
                ${Array.from(agrupados.values())
                  .sort((a, b) => b.qtd - a.qtd)
                  .map((c) => {
                    const licUrl = safeHttpsUrl(c.licencaUrl);
                    return `
                      <tr>
                        <td>${escapeHtml(c.autor)}</td>
                        <td>${escapeHtml(c.acervo)}</td>
                        <td>${licUrl ? `<a href="${escapeHtml(licUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.licenca)}</a>` : escapeHtml(c.licenca)}</td>
                        <td class="mono-inline">${c.qtd}</td>
                      </tr>`;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>
          <p class="creditos-codigo-nota">
            Projeto aberto (Simprax / razão social <em>CS Hub Tecnologia de Validação Ltda.</em> · código sob licença MIT · licença de uso público gratuito em formalização com a Nossa Comunidade Sustentável — NCS) com revisão documental transparente no
            <a href="https://github.com/CS-Hub-Tecnologia-de-Validacao-LTDA/te-amo-parana" target="_blank" rel="noopener noreferrer">repositório aberto no GitHub ${uiIconSvg('external', 12)}</a>.
          </p>
        </section>
      `;
    } else {
      body.innerHTML = `
        <section class="comtur-secao">
          <h3>Ajude a manter o Te Amo Paraná vivo e exato</h3>
          <p>
            Notou mudança de horário, reforma ou reabertura na sua cidade, representa um COMTUR/IGR ou quer ceder uma fotografia própria com crédito completo? Preencha abaixo e envie direto para nossa equipe editorial — sem cadastro.
          </p>

          <form class="colab-form" id="form-colaboracao">
            <label>
              <span>Tipo de contribuição</span>
              <select id="colab-tipo">
                <option value="Corrigir horário, obra, reabertura ou dado histórico">Corrigir horário, obra, reabertura ou dado histórico</option>
                <option value="Enviar foto própria autorizada (CC BY / CC BY-SA)">Enviar foto própria autorizada (CC BY / CC BY-SA)</option>
                <option value="Sugerir novo atrativo ou nova cidade paranaense">Sugerir novo atrativo ou nova cidade paranaense</option>
                <option value="Sugerir atualização ou indicação de acervo (COMTUR, IGR, universidade, escola ou comunidade)">Sugerir atualização ou indicação de acervo (COMTUR, IGR, universidade, escola ou comunidade)</option>
                <option value="Incluir ou atualizar espaço cultural/gastronômico (gratuito)">Incluir ou atualizar espaço cultural/gastronômico (gratuito)</option>
                <option value="Solicitar revisão ética ou remoção de ficha">Solicitar revisão ética ou remoção de ficha</option>
              </select>
            </label>
            <label>
              <span>Cidade e lugar / assunto</span>
              <input type="text" id="colab-assunto" required placeholder="Ex.: Morretes — Estrada da Graciosa; horário do Museu em Guarapuava..." value="${escapeHtml(this.assuntoColaboracao)}" />
            </label>
            <label>
              <span>Detalhes, endereço, fonte ou link da fotografia</span>
              <textarea id="colab-detalhes" rows="4" required placeholder="Informe cidade, endereço, horários conferidos, link de fonte oficial ou autoria e licença da fotografia."></textarea>
            </label>
            <label>
              <span>Seu nome / cidade ou instituição (opcional)</span>
              <input type="text" id="colab-autor" placeholder="Ex.: Maria Souza · Guia CADASTUR / Pesquisadora UEPG" />
            </label>
            <p class="creditos-codigo-nota">
              <strong>Privacidade (LGPD/ECA):</strong> o texto é montado localmente para envio voluntário no canal escolhido. Não envie dados pessoais, contatos particulares ou fotografias de menores.
            </p>

            <div class="colab-acoes">
              <button type="submit" class="btn-primario">${uiIconSvg('share', 15)} Enviar no WhatsApp (43) 99671-9999</button>
              <button type="button" class="btn-secundario" id="btn-enviar-email">Abrir no E-mail</button>
              <button type="button" class="btn-secundario" id="btn-copiar-sugestao">${uiIconSvg('copy', 15)} Copiar texto</button>
            </div>
            <p class="colab-status" id="colab-status" aria-live="polite"></p>
          </form>
        </section>
      `;

      this.bindFormularioColaboracao(body);
    }

    body.querySelectorAll<HTMLButtonElement>('[data-ir-aba]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const alvo = btn.dataset.irAba as AbaComtur;
        this.selecionarAba(alvo, true);
      });
    });

    body.querySelectorAll<HTMLButtonElement>('[data-abrir-escola-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.fechar();
        this.onAbrirEscola?.('sequencias');
      });
    });

    body.querySelectorAll<HTMLButtonElement>('[data-abrir-escola-acervo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.fechar();
        this.onAbrirEscola?.('acervo');
      });
    });
  }

  private bindGeradorQr(body: HTMLElement): void {
    const canvas = body.querySelector<HTMLCanvasElement>('#canvas-display-qr');
    const inputHost = body.querySelector<HTMLInputElement>('#qr-host-nome');
    const selectDestino = body.querySelector<HTMLSelectElement>('#qr-host-destino');
    const btnBaixar = body.querySelector<HTMLButtonElement>('#btn-baixar-display-qr');
    if (!canvas) return;

    const urlBase = `${SITE_URL}/`;

    let timer: number | undefined;
    let renderPendente: Promise<void> = Promise.resolve();

    const extrairDestino = () => {
      if (this.destinoQr.startsWith('roteiro:')) {
        return { roteiroId: this.destinoQr.slice(8), regiaoId: '' };
      }
      if (this.destinoQr.startsWith('regiao:')) {
        return { roteiroId: '', regiaoId: this.destinoQr.slice(7) };
      }
      return { roteiroId: '', regiaoId: '' };
    };

    const desenhar = (): Promise<void> => {
      const p = (async () => {
        try {
          const { renderizarDisplayQr } = await import('../lib/displayQr');
          const { roteiroId, regiaoId } = extrairDestino();
          await renderizarDisplayQr(canvas, {
            nomeEstabelecimento: this.nomeHostQr,
            roteiroId,
            regiaoId,
            urlBase,
          });
        } catch {
          this.onToast('Não foi possível carregar o gerador de Display QR agora. Verifique sua conexão.');
        }
      })();
      renderPendente = p;
      return p;
    };

    void desenhar();

    inputHost?.addEventListener('input', () => {
      this.nomeHostQr = inputHost.value;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void desenhar(), 90);
    });

    selectDestino?.addEventListener('change', () => {
      this.destinoQr = selectDestino.value;
      window.clearTimeout(timer);
      void desenhar();
    });

    btnBaixar?.addEventListener('click', async () => {
      window.clearTimeout(timer);
      await desenhar();
      await renderPendente;
      try {
        const { baixarDisplayQrPng } = await import('../lib/displayQr');
        const ok = await baixarDisplayQrPng(canvas, this.nomeHostQr);
        if (ok) registrarUsoNcs('display_qr', this.nomeHostQr || 'geral');
        this.onToast(ok ? 'Display QR imprimível (alta resolução) salvo em PNG!' : 'Não foi possível gerar o PNG do Display QR.');
      } catch {
        this.onToast('Não foi possível exportar o PNG agora. Verifique sua conexão.');
      }
    });
  }

  private bindFormularioColaboracao(body: HTMLElement): void {
    const form = body.querySelector<HTMLFormElement>('#form-colaboracao');
    const btnEmail = body.querySelector<HTMLButtonElement>('#btn-enviar-email');
    const btnCopiar = body.querySelector<HTMLButtonElement>('#btn-copiar-sugestao');
    const statusEl = body.querySelector<HTMLElement>('#colab-status');

    const montarTexto = () => {
      const tipo = body.querySelector<HTMLSelectElement>('#colab-tipo')?.value || '';
      const assunto = body.querySelector<HTMLInputElement>('#colab-assunto')?.value.trim() || '';
      const detalhes = body.querySelector<HTMLTextAreaElement>('#colab-detalhes')?.value.trim() || '';
      const autor = body.querySelector<HTMLInputElement>('#colab-autor')?.value.trim() || 'Não informado';
      return {
        assunto: `[Te Amo Paraná] ${assunto || tipo}`,
        texto: `Contribuição para o Guia Te Amo Paraná (ncs.org.br/te-amo-parana)\n\nTipo: ${tipo}\nCidade/Assunto: ${assunto}\nEnviado por: ${autor}\n\nDetalhes e fontes:\n${detalhes}`,
      };
    };

    form?.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (!form.reportValidity()) return;
      const { texto } = montarTexto();
      window.open(urlWhatsAppEquipe(texto), '_blank', 'noopener,noreferrer');
      if (statusEl) statusEl.textContent = 'Abrimos o WhatsApp da equipe editorial com sua contribuição pronta!';
    });

    btnEmail?.addEventListener('click', () => {
      if (form && !form.reportValidity()) return;
      const { assunto, texto } = montarTexto();
      window.location.href = `mailto:contato@ncs.org.br?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(texto)}`;
      if (statusEl) statusEl.textContent = 'Abrimos seu aplicativo de e-mail com a contribuição preenchida.';
    });

    btnCopiar?.addEventListener('click', async () => {
      if (form && !form.reportValidity()) return;
      const { texto } = montarTexto();
      try {
        await navigator.clipboard.writeText(texto);
        if (statusEl) statusEl.textContent = 'Texto copiado! Pode colar direto no WhatsApp ou e-mail.';
        this.onToast('Contribuição copiada para a área de transferência.');
      } catch {
        if (statusEl) statusEl.textContent = 'Não foi possível copiar automaticamente.';
      }
    });
  }
}
