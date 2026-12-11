import '../styles/modais.css';
import acervoAcademicoRaw from '../data/acervo-academico.json';
import fontesRaw from '../data/fontes.json';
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
import { uiIconSvg } from '../lib/icones';
import type { FonteReferencia } from '../types';

const FONTES = fontesRaw as unknown as FonteReferencia[];
interface TrabalhoAcademico {
  cidade: string;
  autoria: string;
  titulo: string;
  ano: string;
  tipo: string;
  instituicao: string;
  url: string;
  licenca: string;
}
const ACERVO_ACADEMICO = acervoAcademicoRaw as {
  totalCatalogado: number;
  totalPrioridadeA: number;
  cidadesCatalogadas: number;
  destaques: TrabalhoAcademico[];
};

export type AbaComtur = 'projeto' | 'agenda2030' | 'parceiros' | 'creditos' | 'colaborar';

export class PortfolioComturModal {
  private dialog: HTMLDialogElement;
  private abaAtiva: AbaComtur = 'projeto';
  private assuntoColaboracao = '';
  private onToast: (msg: string) => void;
  private shellMontado = false;
  private nomeHostQr = '';
  private destinoQr = '';

  constructor(dialog: HTMLDialogElement, onToast: (msg: string) => void) {
    this.dialog = dialog;
    this.onToast = onToast;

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
      { id: 'parceiros', label: 'Parcerias & QR Code' },
      { id: 'agenda2030', label: 'Agenda 2030 (ODS)' },
      { id: 'creditos', label: 'Fontes & Licenças' },
      { id: 'colaborar', label: 'Sugerir Lugar / Foto' },
    ];

    this.dialog.innerHTML = `
      <div class="dialog-card modal-comtur">
        <div class="modal-header">
          <div>
            <span class="modal-kicker">Bem Público Digital Aberto · Edição Fundadora (Fase 1) · Paraná</span>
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
            <strong>Edição Fundadora (Fase 1)</strong> do atlas turístico e patrimonial aberto em <strong>teamoparana.com.br</strong>, integrando os <strong>10 maiores municípios-polo</strong> e <strong>4 cidades-ponte históricas</strong> (${CIDADES_ORDENADAS.length} cidades) em 6 grandes eixos territoriais — proposto em diálogo aberto com a <strong>SETU-PR</strong> (programa <em>18 Territórios, Um Só Destino</em>), o <strong>Viaje Paraná</strong> (Serviço Social Autônomo — Lei Estadual 21.355/2023), a rota estadual <strong>Caminhos do Peabiru</strong> (SEPL/SETU, 97 municípios), as <strong>18 IGRs (CEPATUR)</strong>, o <strong>Sebrae/PR</strong>, a <strong>AMP</strong>, associações regionais (<strong>ASSOMEC, AMEPAR, AMUSEP, AMCG, AMOCENTRO, AMCESPAR, AMOP</strong>) e os <strong>COMTURs</strong>.
          </p>
          <p class="comtur-nota-fase">
            <strong>Expansão colaborativa (Fase 2 — 7 Eixos Estaduais, 32 cidades):</strong> arquitetura aberta pronta para receber em co-curadoria verificada as 18 cidades do rol ampliado — <em>Paranaguá, Antonina, Morretes e Guaraqueçaba (Litoral); Palmeira e Tibagi (Campos Gerais); Peabiru e Campo Mourão; São Mateus do Sul, União da Vitória e Bituruna (Vale do Iguaçu); Rolândia, Mandaguari e Jacarezinho (Norte/Rota do Rosário); Toledo, Guaíra, Marechal Cândido Rondon e Francisco Beltrão (Oeste/Sudoeste)</em> — além das <strong>mais de 27 Indicações Geográficas do Paraná (2026)</strong>.
          </p>
          <div class="comtur-strip-editorial" aria-label="Indicadores do guia">
            <div class="strip-metric"><strong>${ATRATIVOS.length}</strong><span>Lugares verificados</span></div>
            <div class="strip-metric"><strong>${CIDADES_ORDENADAS.length}</strong><span>Cidades (Fase 1)</span></div>
            <div class="strip-metric"><strong>${ROTEIROS.length}</strong><span>Rotas (${rotasEstaduais} estaduais)</span></div>
            <div class="strip-metric"><strong>${FOTOS.length}</strong><span>Fotos livres</span></div>
          </div>
        </section>

        <section class="comtur-secao">
          <h3>Governança &amp; Quem assina o Te Amo Paraná</h3>
          <div class="parceiros-grid">
            <article class="parceiro-card">
              <span class="parceiro-tag">Tecnologia &amp; Cartografia Aberta</span>
              <h4>Simprax</h4>
              <p>Detentora da plataforma tecnológica (razão social <em>CS Hub Tecnologia de Validação Ltda.</em>), do motor cartográfico vetorial 60 fps em GPU (OpenStreetMap), da visão de satélite com ruas e da validação de boas práticas baseada em evidências.</p>
              <a href="https://www.simprax.ai" target="_blank" rel="noopener noreferrer">simprax.ai ${uiIconSvg('external', 13)}</a>
            </article>
            <article class="parceiro-card">
              <span class="parceiro-tag">OSC · Uso Público Gratuito &amp; Editais</span>
              <h4>Nossa Comunidade Sustentável (NCS)</h4>
              <p>Organização da Sociedade Civil que recebe a licença de uso gratuito de interesse público para articulação com editais MROSC (Lei 13.019/2014), conselhos municipais, escolas e projetos alinhados à Agenda 2030.</p>
              <a href="https://www.ncs.org.br" target="_blank" rel="noopener noreferrer">ncs.org.br ${uiIconSvg('external', 13)}</a>
            </article>
            <article class="parceiro-card">
              <span class="parceiro-tag">Parceria Metodológica Fundadora</span>
              <h4>Prof.ª Eliane Aparecida Candoti</h4>
              <p>Historiadora, educadora patrimonial e referência fundadora da metodologia nascida em Londrina (<em>Conhecer Londrina Digital</em> e <em>Caminhos da Memória</em>), referenciada na produção acadêmica e aberta à extensão e co-curadoria em rede com pesquisadores das 11 instituições públicas de ensino superior com presença no Paraná (UEL, UEM, UEPG, UNICENTRO, UNIOESTE, UENP, UNESPAR, UFPR, UTFPR, UNILA e IFPR).</p>
            </article>
          </div>
        </section>

        <section class="comtur-secao neutralidade-box">
          <h3>Rigor Factual, Ética Comunitária &amp; Independência Editorial</h3>
          <p>
            O <strong>Te Amo Paraná</strong> nasce como projeto autônomo irmão do <a href="https://teamolondrina.com.br/" target="_blank" rel="noopener noreferrer">Te Amo Londrina (teamolondrina.com.br) ${uiIconSvg('external', 12)}</a>. Não pratica ranking pago, não cobra taxa de adesão e ancora sua <strong>validação de boas práticas baseada em evidências</strong> em critérios verificáveis: fontes primárias datadas, coordenadas OSM conferidas, licenças abertas TASL no Wikimedia Commons, avisos reais de obras/fechamentos e privacidade zero-cookie (LGPD).
          </p>
          <p>
            <strong>Proteção ética &amp; cláusula de devolução:</strong> nenhum endereço de terreiro ou casa de matriz africana, terra indígena/tekoha, família quilombola, faxinal, residência privada em colônia, abrigo de migrantes ou sítio arqueológico vulnerável é publicado. Qualquer comunidade tradicional ou associação cultural pode revisar, corrigir ou solicitar retirada imediata de sua menção a qualquer momento. Rotas de memória negra e indígena priorizam marcos públicos, museus e arquivos universitários e apoiam iniciativas locais existentes (<em>Rota Afro Curitibana</em>, <em>Linha Preta</em>, <em>Rota das Catedrais</em> e <em>Visit Iguassu</em>).
          </p>
        </section>

        <section class="comtur-secao">
          <h3>Ativos práticos para IGRs, COMTURs, Prefeituras e Trade</h3>
          <ul class="ativos-lista">
            <li><strong>Mapa Vetorial + Visão de Satélite (e Modo 2D automático):</strong> malha oficial do IBGE, camadas opcionais das 10 Mesorregiões e 6 Grandes Rios do Paraná (incluindo o curso completo do Rio Iguaçu) e imagem aérea com rodovias e ruas legíveis.</li>
            <li><strong>Integração real entre cidades:</strong> ${rotasEstaduais} Rotas Estaduais cruzando os três planaltos (Linha do Café &amp; Catedrais, Caminho das Tropas, Geopatrimônio, Terra de Todas as Gentes, Memória Negra, Povos Indígenas, Travessia BR-277, Sabores e Fé) + 7 Circuitos Regionais.</li>
            <li><strong>Display QR Code imprimível (300 DPI em A5):</strong> secretarias de turismo, hotéis, CATs, rodoviárias, museus e eventos geram aqui mesmo seu cartaz apontando para o Paraná, para uma região ou para uma rota específica.</li>
          </ul>
          <div class="comtur-cta-linha">
            <button type="button" class="btn-primario" data-ir-aba="parceiros">Gerar Display QR e ver trilhas de parceria ${uiIconSvg('arrowRight', 14)}</button>
            <button type="button" class="btn-secundario" data-ir-aba="colaborar">Sugerir atualização ou foto</button>
          </div>
        </section>
      `;
    } else if (this.abaAtiva === 'parceiros') {
      const msgMidiaKit =
        'Olá! Conheci o atlas Te Amo Paraná (teamoparana.com.br) e gostaria de conversar sobre parceria institucional, IGR/COMTUR, Ponto Anfitrião ou apoio ESG.';
      body.innerHTML = `
        <section class="comtur-secao">
          <h3>Três trilhas transparentes para Setor Público, Editais (MROSC) e Iniciativa Privada</h3>
          <p>
            O <strong>Te Amo Paraná</strong> funciona no navegador sem baixar aplicativo e separa com clareza jurídica o uso público gratuito, o fomento via editais e o patrocínio privado ESG:
          </p>

          <div class="apoiadores-slots">
            <article class="slot-card">
              <span class="slot-etiqueta">100% Gratuito · Sem ônus ao erário</span>
              <h4>Adesão de Municípios, IGRs &amp; COMTURs</h4>
              <p>Inclusão de novos municípios, atualização de fichas e uso de Displays QR nos CATs são <strong>gratuitos e sem ônus financeiro ou licitação</strong> para prefeituras e conselhos.</p>
              <ul class="slot-entregas">
                <li>Co-curadoria aberta de novos pontos e rotas intermunicipais</li>
                <li>Kit QR Code oficial para Centros de Atendimento ao Turista</li>
                <li>Código aberto (MIT) replicável como guia municipal autônomo</li>
              </ul>
            </article>
            <article class="slot-card">
              <span class="slot-etiqueta">Editais, MROSC &amp; Apoio ESG</span>
              <h4>Fomento Cultural &amp; Patrocínio de Rota</h4>
              <p>Projetos de expansão territorial ou pesquisa podem ser fomentados via editais públicos / MROSC (Lei 13.019/2014) pela <strong>OSC NCS</strong> ou patrocínio ESG privado, sem interferência editorial.</p>
              <ul class="slot-entregas">
                <li>Assinatura institucional transparente na rota apoiada e displays</li>
                <li>Métricas agregadas privacy-first (Cloudflare Web Analytics, zero cookies)</li>
                <li>Enquadramento direto aos ODS 8, 10, 11, 12 e 15 da Agenda 2030</li>
              </ul>
            </article>
            <article class="slot-card">
              <span class="slot-etiqueta">Gratuito · Distribuição Local</span>
              <h4>Ponto Anfitrião (Hotéis, Museus &amp; Cafés)</h4>
              <p>Aberto gratuitamente a meios de hospedagem, cafés, restaurantes, parques, museus e organizadores de congressos em qualquer cidade paranaense.</p>
              <ul class="slot-entregas">
                <li>Display QR Code imprimível (300 DPI em A5 — gere logo abaixo)</li>
                <li>Link direto já abrindo na região ou rota da sua cidade</li>
                <li>Envio gratuito de correções de horários e foto autoral</li>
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
                  <option value="">Atlas do Paraná — Fase 1 (${ATRATIVOS.length} lugares)</option>
                  <optgroup label="Abrir direto em uma Região do Paraná">
                    ${REGIOES.map(
                      (reg) =>
                        `<option value="regiao:${escapeHtml(reg.id)}" ${this.destinoQr === `regiao:${reg.id}` ? 'selected' : ''}>Região: ${escapeHtml(reg.nome)}</option>`,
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
            <h4>Alinhe parcerias institucionais, pesquisa universitária ou patrocínio</h4>
            <p>Articulação aberta com a <strong>NCS</strong> (<a href="https://www.ncs.org.br" target="_blank" rel="noopener noreferrer">ncs.org.br</a> — editais e uso público) e a <strong>Simprax</strong> (<a href="https://www.simprax.ai" target="_blank" rel="noopener noreferrer">simprax.ai</a> — plataforma).</p>
          </div>
          <div class="apoiadores-links">
            <a class="btn-primario" href="${escapeHtml(urlWhatsAppEquipe(msgMidiaKit))}" target="_blank" rel="noopener noreferrer">
              ${uiIconSvg('share', 15)} WhatsApp (43) 99671-9999
            </a>
            <a class="btn-secundario" href="mailto:contato@simprax.ai?subject=${encodeURIComponent('Parceria Te Amo Paraná — Institucional / Ponto Anfitrião')}">
              E-mail técnico (Simprax)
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
            A conexão com os <strong>Objetivos de Desenvolvimento Sustentável (ODS)</strong> orienta a governança do <strong>Te Amo Paraná</strong>, apoia projetos de extensão universitária e editais públicos (SETU-PR, PNAB, Lei de Incentivo, Sebrae/PR) e organiza indicadores territoriais sem sobrecarregar a experiência do viajante.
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
                    <span class="ods-contagem" style="background: ${o.corFundoSuave || '#FAF5EB'}; color: ${o.corTextoClaro}">${qtd} lugares mapeados na Fase 1</span>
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
          <h3>Fontes Primárias, Referências e Base Cartográfica</h3>
          <ul class="fontes-lista">
            ${FONTES.map((f) => {
              const u = safeHttpsUrl(f.url);
              return `
                <li>
                  <strong>${escapeHtml(f.titulo)}</strong> — <span>${escapeHtml(f.autoria)}</span>
                  <p>${escapeHtml(f.descricao)} ${u ? `<a href="${escapeHtml(u)}" target="_blank" rel="noopener noreferrer">Acessar ${uiIconSvg('external', 12)}</a>` : ''}</p>
                </li>`;
            }).join('')}
          </ul>
        </section>

        <section class="comtur-secao">
          <h3>Quem estudou este caminho — Acervo Acadêmico (${ACERVO_ACADEMICO.totalCatalogado} trabalhos catalogados)</h3>
          <p>
            A curadoria do Te Amo Paraná dialoga com um levantamento de <strong>${ACERVO_ACADEMICO.totalCatalogado} teses, dissertações, artigos, cadernos técnicos do INPI e cartilhas verificados</strong> (${ACERVO_ACADEMICO.totalPrioridadeA} de prioridade A, cobrindo ${ACERVO_ACADEMICO.cidadesCatalogadas} cidades paranaenses) das 11 instituições públicas de ensino superior com presença no Paraná (UEL, UEM, UEPG, UNICENTRO, UNIOESTE, UENP, UNESPAR, UFPR, UTFPR, UNILA e IFPR). Abaixo, uma seleção de trabalhos de acesso aberto por cidade com crédito direto:
          </p>
          <details class="acervo-academico-details">
            <summary>Ver ${ACERVO_ACADEMICO.destaques.length} trabalhos prioritários por cidade (referência, universidade e link)</summary>
            <ul class="fontes-lista acervo-academico-lista">
              ${ACERVO_ACADEMICO.destaques
                .map((t) => {
                  const u = safeHttpsUrl(t.url);
                  return `
                    <li>
                      <strong>${escapeHtml(t.cidade)} · ${escapeHtml(t.titulo)}</strong>
                      <span>(${escapeHtml(t.ano)} · ${escapeHtml(t.autoria)} — ${escapeHtml(t.instituicao)})</span>
                      <p class="mono-inline">${escapeHtml(t.licenca)}${u ? ` · <a href="${escapeHtml(u)}" target="_blank" rel="noopener noreferrer">Ler trabalho ${uiIconSvg('external', 12)}</a>` : ''}</p>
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
            <strong>Compromisso de licenças conferidas (${FOTOS.length} fotos abertas em ${comFoto} de ${ATRATIVOS.length} lugares):</strong> publicamos exclusivamente fotografias de licença aberta conferida na API do Wikimedia Commons (CC0 1.0, Domínio público, CC BY e CC BY-SA), com atribuição TASL completa. Nos lugares ainda sem foto livre, exibimos a <strong>Placa Editorial</strong> com link para fotos no Google Maps e convite gratuito para fotógrafos locais, prefeituras e responsáveis cederem registros autorizados.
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
            Projeto aberto (Simprax / razão social <em>CS Hub Tecnologia de Validação Ltda.</em> · código sob licença MIT · uso gratuito de interesse público pela NCS) com revisão documental transparente no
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
                <option value="Propor co-curadoria com COMTUR, IGR, universidade ou comunidade">Propor co-curadoria com COMTUR, IGR, universidade ou comunidade</option>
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
              <textarea id="colab-detalhes" rows="4" required placeholder="Informe cidade, endereço, horários verificados, link de fonte oficial ou autoria e licença da fotografia."></textarea>
            </label>
            <label>
              <span>Seu nome / cidade ou instituição (opcional)</span>
              <input type="text" id="colab-autor" placeholder="Ex.: Maria Souza · Guia CADASTUR / Pesquisadora UEPG" />
            </label>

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
  }

  private bindGeradorQr(body: HTMLElement): void {
    const canvas = body.querySelector<HTMLCanvasElement>('#canvas-display-qr');
    const inputHost = body.querySelector<HTMLInputElement>('#qr-host-nome');
    const selectDestino = body.querySelector<HTMLSelectElement>('#qr-host-destino');
    const btnBaixar = body.querySelector<HTMLButtonElement>('#btn-baixar-display-qr');
    if (!canvas) return;

    const urlBase =
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname.endsWith('.pages.dev')
        ? 'https://teamoparana.com.br/'
        : `${window.location.origin}${window.location.pathname}`;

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
        texto: `Contribuição para o Guia Te Amo Paraná (teamoparana.com.br)\n\nTipo: ${tipo}\nCidade/Assunto: ${assunto}\nEnviado por: ${autor}\n\nDetalhes e fontes:\n${detalhes}`,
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
      window.location.href = `mailto:contato@simprax.ai?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(texto)}`;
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
