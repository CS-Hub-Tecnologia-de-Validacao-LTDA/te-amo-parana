import '../styles/modais.css';
import eixosEscolaRaw from '../data/eixos-escola.json';
import redeParanaRaw from '../data/rede-parana.json';
import { ROTEIROS_POR_ID } from '../data/catalogo';
import { BASE } from '../lib/rotas';
import { escapeHtml, safeHttpsUrl } from '../lib/html';
import {
  DEFINICAO_PESQUISA_REGIONAL,
  ehCidadeRegional,
  resumoCidadesRedeTexto,
  totalCidadesRede,
} from '../lib/segundoNivel';
import { uiIconSvg } from '../lib/icones';
import { ORDEM_TIPOS_OBRA, ROTULO_TIPO_OBRA, type TipoObra } from '../lib/tipoObra';
import { ORDEM_LINHAS_TEMATICAS, nomeLinhaTematica, type LinhaTematicaId } from '../lib/linhasTematicas';
import type { RegiaoId } from '../types';

import { renderAula, type EscolhaAula } from './Aulas';

export type AbaEscola = 'aulas' | 'sequencias' | 'rede' | 'acervo' | 'linhas' | 'calendario';

interface PassoDidatico {
  etapa: string;
  texto: string;
}

interface VersaoDidatica {
  publico: string;
  passos: PassoDidatico[];
}

interface EixoPedagogico {
  numero: number;
  id: string;
  regiaoId: RegiaoId | null; // null: eixo da rede ainda sem lugares no mapa
  cidadesRede?: string[]; // cidades novas da rede (acervo; ainda sem lugares no mapa)
  statusSequencia: string;
  nome: string;
  cidades: string[];
  rotasIds: string[];
  perguntaNorteadora: string;
  fundamental: VersaoDidatica;
  medio: VersaoDidatica;
  leisTransversais: string;
}

interface LinhaTematica {
  id: string;
  nome: string;
  pergunta: string;
  nota: string;
}

interface FestaRegistro {
  id: string;
  cidade: string;
  nome: string;
  mes: number | null;
  periodo: string;
  oQueCelebra: string;
  linha: string;
  fonte: { label: string; url: string; lidoEm: string };
  aviso?: string;
}

const MESES_CURTOS = ['', 'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

let cacheFestas: FestaRegistro[] | null = null;
let promessaFestas: Promise<FestaRegistro[]> | null = null;

function carregarFestasLazy(): Promise<FestaRegistro[]> {
  if (cacheFestas) return Promise.resolve(cacheFestas);
  if (!promessaFestas) {
    promessaFestas = import('../data/festas.json')
      .then((mod) => {
        cacheFestas = (mod.default || mod) as unknown as FestaRegistro[];
        return cacheFestas;
      })
      .catch((err) => {
        promessaFestas = null;
        throw err;
      });
  }
  return promessaFestas;
}

export type { TipoObra };

export interface TrabalhoCidadeEscola {
  e: string; // Eixo
  p: string; // Prioridade A/B/C
  linha: LinhaTematicaId; // Linha temática canônica
  sublinha?: string; // Detalhe preservado da linha temática
  pt: string; // Ponto
  s: 'pronto' | 'restricao' | 'complementar' | 'conferir';
  cr: string; // Linha de crédito
  u: string; // Link
  nc: boolean; // Uso não comercial
  us?: string; // Nota especial de uso (quando difere da regra padrão)
  tx?: string; // Texto-base (pronto, complementar e restricao; nunca em conferir)
  cu?: string; // Cuidados de uso e ética (somente avisos públicos)
  escopo?: 'municipio' | 'regiao';
  recorte?: string;
  tipo?: TipoObra;
}

export interface RecorteAcervoEscola {
  eixo: number;
  cidadesCitadas?: string[];
  itens: TrabalhoCidadeEscola[];
}

export interface DadosEixosEscola {
  versao: string;
  resumoContagens: {
    vinculos: number;
    vinculosRecorte?: number;
    obras: number;
    pronto: number;
    restricao: number;
    complementar: number;
    conferir: number;
    priA: number;
    nc: number;
    obrasPorSituacao?: {
      pronto: number;
      restricao: number;
      complementar: number;
      conferir: number;
    };
    porTipo?: Record<string, number>;
  };
  regrasPublicacao: string[];
  linhasTematicas: LinhaTematica[];
  eixos: EixoPedagogico[];
  calendarioFestas?: FestaRegistro[];
  cidadesContagem?: Record<string, number>;
  eixoPorCidade?: Record<string, number>;
  recortesContagem?: Record<string, number>;
  eixoPorRecorte?: Record<string, number>;
  todasLinhas?: string[];
  todosAnos?: string[];
  porCidade: Record<string, TrabalhoCidadeEscola[]>;
  porRecorte?: Record<string, RecorteAcervoEscola>;
}

const DADOS = eixosEscolaRaw as unknown as DadosEixosEscola;

function extrairAnoCredito(cr: string): string {
  const m = /\b(19\d{2}|20[0-2]\d)\b/.exec(cr);
  return m ? m[1] : '';
}

const TEM_POR_CIDADE_EMBUTIDO = Object.keys(DADOS.porCidade || {}).length > 0;
const CIDADES_CONTAGEM: Record<string, number> =
  DADOS.cidadesContagem ||
  Object.fromEntries(Object.entries(DADOS.porCidade || {}).map(([k, v]) => [k, v.length]));
const RECORTES_CONTAGEM: Record<string, number> =
  DADOS.recortesContagem ||
  Object.fromEntries(Object.entries(DADOS.porRecorte || {}).map(([k, v]) => [k, (v?.itens || []).length]));
const MUNICIPIOS_ACERVO = Object.keys(CIDADES_CONTAGEM).sort((a, b) => a.localeCompare(b, 'pt-BR'));
const RECORTES_ACERVO = Object.keys(RECORTES_CONTAGEM).sort((a, b) => a.localeCompare(b, 'pt-BR'));
const TODAS_CHAVES_ACERVO = [...MUNICIPIOS_ACERVO, ...RECORTES_ACERVO];
const TODOS_ITENS_EMBUTIDOS = [
  ...Object.values(DADOS.porCidade || {}).flat(),
  ...Object.values(DADOS.porRecorte || {}).flatMap((r) => r?.itens || []),
];
const TODAS_LINHAS_ACERVO: string[] = ORDEM_LINHAS_TEMATICAS.filter((id) => {
  if (DADOS.todasLinhas?.length) return DADOS.todasLinhas.includes(id);
  return TODOS_ITENS_EMBUTIDOS.some((i) => i.linha === id);
});
const TODOS_ANOS_ACERVO: string[] =
  DADOS.todosAnos ||
  [...new Set(TODOS_ITENS_EMBUTIDOS.map((i) => extrairAnoCredito(i.cr)).filter(Boolean))].sort(
    (a, b) => b.localeCompare(a),
  );

const cachePorEixo = new Map<number, Record<string, TrabalhoCidadeEscola[]>>();
const promessasPorEixo = new Map<number, Promise<Record<string, TrabalhoCidadeEscola[]>>>();

function carregarEixoJson(numero: number): Promise<Record<string, TrabalhoCidadeEscola[]>> {
  const cached = cachePorEixo.get(numero);
  if (cached) return Promise.resolve(cached);
  let prom = promessasPorEixo.get(numero);
  if (!prom) {
    prom = fetch(`${BASE}/dados/eixos/eixo-${numero}.json`)
      .then((r) => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json() as Promise<Record<string, TrabalhoCidadeEscola[]>>;
      })
      .then((mapa) => {
        cachePorEixo.set(numero, mapa);
        return mapa;
      })
      .catch((err) => {
        promessasPorEixo.delete(numero);
        throw err;
      });
    promessasPorEixo.set(numero, prom);
  }
  return prom;
}

async function obterMapaEstudosParaFiltro(filtro: string): Promise<Record<string, TrabalhoCidadeEscola[]>> {
  if (TEM_POR_CIDADE_EMBUTIDO) {
    const mapa: Record<string, TrabalhoCidadeEscola[]> = { ...DADOS.porCidade };
    for (const [rec, dadosRec] of Object.entries(DADOS.porRecorte || {})) {
      mapa[rec] = dadosRec?.itens || [];
    }
    return mapa;
  }
  const eixoObj = DADOS.eixos.find((e) => e.id === filtro);
  if (eixoObj) {
    return carregarEixoJson(eixoObj.numero);
  }
  if (filtro !== 'todas') {
    const num = DADOS.eixoPorCidade?.[filtro] || DADOS.eixoPorRecorte?.[filtro] || 1;
    return carregarEixoJson(num);
  }
  const mapas = await Promise.all(DADOS.eixos.map((e) => carregarEixoJson(e.numero)));
  const combinado: Record<string, TrabalhoCidadeEscola[]> = {};
  for (const m of mapas) Object.assign(combinado, m);
  return combinado;
}

interface CidadeRede {
  nome: string;
  eixo: number;
  territorio: string;
  noMapa: boolean;
  trabalhos: number;
  nivel?: 'principal' | 'regional';
}

interface DadosRedeParana {
  versao: string;
  resumo: { cidades: number; cidadesRegionais?: number; eixos: number; territorios: number; cidadesNoMapa: number };
  eixos: Array<{ numero: number; nome: string }>;
  fonteTerritorios: { titulo: string; url: string; norma: string; consultadoEm: string; nota: string };
  territorios: Array<{ nome: string; municipiosNaPagina: number; cidadesDaRede: string[]; situacao?: string }>;
  cidades: CidadeRede[];
}

const REDE = redeParanaRaw as unknown as DadosRedeParana;

function normalizarBusca(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

// Pré-normalização O(1) em WeakMap: evita normalizar 570 strings a cada tecla digitada!
const INDICE_BUSCA_ACERVO = new WeakMap<TrabalhoCidadeEscola, string>();
function obterIndiceBuscaItem(cid: string, item: TrabalhoCidadeEscola): string {
  let cached = INDICE_BUSCA_ACERVO.get(item);
  if (cached === undefined) {
    cached = normalizarBusca(`${cid} ${item.pt} ${nomeLinhaTematica(item.linha)} ${item.sublinha || ''} ${item.cr} ${item.tx || ''}`);
    INDICE_BUSCA_ACERVO.set(item, cached);
  }
  return cached;
}

export class EscolaEixosModal {
  private dialog: HTMLDialogElement;
  private onVerEixoNoMapa: (regiaoId: RegiaoId) => void;
  private onAtivarRota: (rotaId: string) => void;
  private onAbrirColaboracao: (assunto: string) => void;
  private shellMontado = false;

  private escolhaAula: EscolhaAula = {};
  private abaAtiva: AbaEscola = 'sequencias';
  private eixoAtivoId: string = 'eixo-5-norte-cafe';
  private nivelAtivo: 'fundamental' | 'medio' = 'fundamental';
  private cidadeFiltro = this.eixoAtivoId;
  private situacaoFiltro: 'prontos' | 'complementar' | 'conferir' | 'todos' = 'todos';
  private linhaFiltro = 'todas';
  private tipoFiltro = 'todos';
  private anoFiltro = 'todos';
  private buscaAcervo = '';
  private renderAbaSeq = 0;

  constructor(
    dialog: HTMLDialogElement,
    onVerEixoNoMapa: (regiaoId: RegiaoId) => void,
    onAtivarRota: (rotaId: string) => void,
    onAbrirColaboracao: (assunto: string) => void,
  ) {
    this.dialog = dialog;
    this.onVerEixoNoMapa = onVerEixoNoMapa;
    this.onAtivarRota = onAtivarRota;
    this.onAbrirColaboracao = onAbrirColaboracao;

    this.dialog.addEventListener('click', (ev) => {
      if (ev.target === this.dialog) this.fechar();
    });
  }

  public abrir(opts?: { aba?: AbaEscola; cidade?: string; eixoId?: string; aula?: EscolhaAula }): void {
    if (opts?.aula) this.escolhaAula = opts.aula;
    if (opts?.aba) this.abaAtiva = opts.aba;
    if (opts?.cidade) {
      this.buscaAcervo = '';
      this.situacaoFiltro = 'todos';
      this.cidadeFiltro = CIDADES_CONTAGEM[opts.cidade] ? opts.cidade : 'todas';
    }
    if (opts?.eixoId && DADOS.eixos.some((e) => e.id === opts.eixoId)) {
      this.eixoAtivoId = opts.eixoId;
      if (!opts.cidade) this.cidadeFiltro = opts.eixoId;
    }
    if (!this.shellMontado) this.renderShell();
    this.selecionarAba(this.abaAtiva, false);
    if (!this.dialog.open) this.dialog.showModal();
  }

  public fechar(): void {
    if (this.dialog.open) this.dialog.close();
  }

  private selecionarAba(nova: AbaEscola, moverFoco = false): void {
    this.abaAtiva = nova;
    const tabs = Array.from(this.dialog.querySelectorAll<HTMLButtonElement>('[data-aba-escola]'));
    tabs.forEach((t) => {
      const ativo = t.dataset.abaEscola === nova;
      t.classList.toggle('is-active', ativo);
      t.setAttribute('aria-selected', String(ativo));
      t.tabIndex = ativo ? 0 : -1;
      if (ativo && moverFoco) t.focus();
    });
    const panel = this.dialog.querySelector<HTMLElement>('#panel-escola-conteudo');
    if (panel) {
      panel.setAttribute('aria-labelledby', `tab-escola-${nova}`);
      panel.scrollTop = 0;
    }
    this.renderConteudo();
  }

  private renderShell(): void {
    this.shellMontado = true;
    const abas: Array<{ id: AbaEscola; label: string }> = [
      { id: 'aulas', label: 'Aulas com fotos' },
      { id: 'sequencias', label: `${DADOS.eixos.length} eixos` },
      { id: 'rede', label: 'Rede e territórios' },
      { id: 'acervo', label: `Acervo (${DADOS.resumoContagens.obras})` },
      { id: 'linhas', label: 'Temas e regras' },
      { id: 'calendario', label: 'Calendário' },
    ];

    this.dialog.innerHTML = `
      <div class="dialog-card modal-comtur modal-escola">
        <div class="modal-header">
          <div>
            <span class="modal-kicker">Para a Escola · ODS 4 · Leis 10.639/2003 &amp; 11.645/2008 · Sem fins comerciais</span>
            <h2>Aprender o Paraná — ${DADOS.eixos.length} Eixos &amp; ${totalCidadesRede(REDE.resumo)} Cidades</h2>
          </div>
          <button type="button" class="modal-fechar" aria-label="Fechar janela Para a Escola" data-fechar>
            ${uiIconSvg('close', 18)}
          </button>
        </div>

        <div class="friso-parana" aria-hidden="true"></div>

        <div class="comtur-tabs" role="tablist" aria-label="Seções pedagógicas do Atlas">
          ${abas
            .map(
              (t) => `
            <button
              type="button"
              role="tab"
              id="tab-escola-${t.id}"
              aria-controls="panel-escola-conteudo"
              aria-selected="${this.abaAtiva === t.id}"
              tabindex="${this.abaAtiva === t.id ? '0' : '-1'}"
              class="comtur-tab ${this.abaAtiva === t.id ? 'is-active' : ''}"
              data-aba-escola="${t.id}"
            >
              ${t.label}
            </button>`,
            )
            .join('')}
        </div>

        <div class="modal-content comtur-body" id="panel-escola-conteudo" role="tabpanel" aria-labelledby="tab-escola-${this.abaAtiva}"></div>
      </div>
    `;

    this.dialog.querySelector('[data-fechar]')?.addEventListener('click', () => this.fechar());
    const tabs = Array.from(this.dialog.querySelectorAll<HTMLButtonElement>('[data-aba-escola]'));
    tabs.forEach((btn, idx) => {
      btn.addEventListener('click', () => this.selecionarAba(btn.dataset.abaEscola as AbaEscola));
      btn.addEventListener('keydown', (ev) => {
        if (ev.key === 'ArrowRight') {
          ev.preventDefault();
          this.selecionarAba(tabs[(idx + 1) % tabs.length].dataset.abaEscola as AbaEscola, true);
        } else if (ev.key === 'ArrowLeft') {
          ev.preventDefault();
          this.selecionarAba(tabs[(idx - 1 + tabs.length) % tabs.length].dataset.abaEscola as AbaEscola, true);
        } else if (ev.key === 'Home') {
          ev.preventDefault();
          this.selecionarAba(tabs[0].dataset.abaEscola as AbaEscola, true);
        } else if (ev.key === 'End') {
          ev.preventDefault();
          this.selecionarAba(tabs[tabs.length - 1].dataset.abaEscola as AbaEscola, true);
        }
      });
    });
  }

  private renderConteudo(seletorFoco?: string): void {
    const body = this.dialog.querySelector<HTMLElement>('#panel-escola-conteudo');
    if (!body) return;

    if (this.abaAtiva === 'aulas') {
      renderAula(body, this.escolhaAula, (op) => { this.escolhaAula = op; });
    } else if (this.abaAtiva === 'sequencias') {
      const eixo = DADOS.eixos.find((e) => e.id === this.eixoAtivoId) || DADOS.eixos[0];
      const versao = this.nivelAtivo === 'fundamental' ? eixo.fundamental : eixo.medio;
      const cidadesEixoNoMapa = REDE.cidades
        .filter((c) => c.eixo === eixo.numero && c.noMapa)
        .map((c) => c.nome);
      const cidadesEixoSemMapa = REDE.cidades
        .filter((c) => c.eixo === eixo.numero && !c.noMapa)
        .map((c) => c.nome);

      const sequenciaPronta = versao.passos.length > 0;
      const rotasButtons = eixo.rotasIds
        .map((rid) => {
          const rot = ROTEIROS_POR_ID.get(rid);
          if (!rot) return '';
          return `<button type="button" class="btn-secundario" data-ativar-rota="${escapeHtml(rid)}">${uiIconSvg('route', 14)} Traçar rota: ${escapeHtml(rot.nome)}</button>`;
        })
        .join('');

      body.innerHTML = `
        <section class="comtur-secao">
          <p class="comtur-lead">
            A escola é o público principal do <strong>Te Amo Paraná</strong>: aprender o estado em aula, em saída de campo ou por visita virtual 2D — numa <strong>rede de ${totalCidadesRede(REDE.resumo)} cidades (${escapeHtml(resumoCidadesRedeTexto(REDE.resumo))}) em ${DADOS.eixos.length} eixos</strong>, em expansão contínua rumo aos 399 municípios. O mapa tem lugares em <strong>${REDE.resumo.cidadesNoMapa} cidades</strong>; as demais entraram pelas pesquisas, com página própria e acervo creditado. Os ${DADOS.eixos.length} eixos têm sequência didática completa para o fundamental e o médio, com saída de campo em lugares do mapa ou leitura escolar. Lugar no mapa é um extra, nunca condição para a cidade entrar.
          </p>

          <div class="escola-eixos-pills" role="group" aria-label="Selecionar um dos ${DADOS.eixos.length} eixos territoriais">
            ${DADOS.eixos
              .map(
                (e) => `
              <button
                type="button"
                class="escola-eixo-pill ${e.id === eixo.id ? 'is-active' : ''}"
                aria-pressed="${e.id === eixo.id}"
                data-eixo-id="${escapeHtml(e.id)}"
              >
                <span class="mono-inline">Eixo ${e.numero}</span>
                <strong>${escapeHtml(e.nome.replace(/^Eixo \d+ — /, ''))}</strong>
              </button>`,
              )
              .join('')}
          </div>

          <article class="escola-sequencia-card">
            <div class="escola-seq-topo">
              <div>
                <span class="slot-etiqueta">Eixo ${eixo.numero} · ${escapeHtml(eixo.statusSequencia)}</span>
                <h3>${escapeHtml(eixo.nome)}</h3>
                ${cidadesEixoNoMapa.length ? `<p class="escola-cidades-linha"><strong>Cidades do eixo no mapa (${cidadesEixoNoMapa.length}):</strong> ${escapeHtml(cidadesEixoNoMapa.join(' · '))}</p>` : ''}
                ${cidadesEixoSemMapa.length ? `<p class="escola-cidades-linha"><strong>Cidades do eixo com página pelas referências, sem lugar no mapa (${cidadesEixoSemMapa.length}):</strong> ${escapeHtml(cidadesEixoSemMapa.join(' · '))}</p>` : ''}
              </div>
              <div class="escola-nivel-toggle" role="group" aria-label="Alternar etapa escolar">
                <button
                  type="button"
                  class="escola-nivel-btn ${this.nivelAtivo === 'fundamental' ? 'is-active' : ''}"
                  aria-pressed="${this.nivelAtivo === 'fundamental'}"
                  data-nivel="fundamental"
                >Fundamental (6º–9º)</button>
                <button
                  type="button"
                  class="escola-nivel-btn ${this.nivelAtivo === 'medio' ? 'is-active' : ''}"
                  aria-pressed="${this.nivelAtivo === 'medio'}"
                  data-nivel="medio"
                >Ensino Médio</button>
              </div>
            </div>

            <blockquote class="escola-pergunta-box">
              <span>Pergunta norteadora</span>
              <p>“${escapeHtml(eixo.perguntaNorteadora)}”</p>
            </blockquote>

            <h4 class="escola-etapa-subtitulo">${escapeHtml(versao.publico)}</h4>
            ${
              sequenciaPronta
                ? ''
                : `<p class="escola-vazio">A sequência didática deste eixo está em preparação. Enquanto isso, a turma pode usar o acervo de pesquisas das cidades do eixo, sempre com crédito à autoria.</p>`
            }
            <ol class="escola-passos-lista" ${sequenciaPronta ? '' : 'hidden'}>
              ${versao.passos
                .map(
                  (p) => `
                <li>
                  <strong>${escapeHtml(p.etapa)}</strong>
                  <p>${escapeHtml(p.texto)}</p>
                </li>`,
                )
                .join('')}
            </ol>

            <div class="escola-leis-box">
              <strong>Leis 10.639/2003 e 11.645/2008 &amp; Proteção LGPD/ECA:</strong>
              <p>${escapeHtml(eixo.leisTransversais)} Produções estudantis são sempre anônimas (sem nomes pessoais nem fotografias de menores).</p>
            </div>

            <div class="escola-seq-acoes">
              ${
                eixo.regiaoId
                  ? `<button type="button" class="btn-primario" data-ver-eixo-mapa="${escapeHtml(eixo.regiaoId)}">
                ${uiIconSvg('compass', 14)} Ver eixo no mapa
              </button>`
                  : ''
              }
              ${rotasButtons}
              <button type="button" class="btn-secundario" data-ir-acervo-eixo="${escapeHtml(eixo.id)}">
                Pesquisar neste eixo
              </button>
            </div>
          </article>
        </section>
      `;

      body.querySelectorAll<HTMLButtonElement>('[data-eixo-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const eid = btn.dataset.eixoId || '';
          this.eixoAtivoId = eid;
          this.renderConteudo(`[data-eixo-id="${CSS.escape(eid)}"]`);
        });
      });
      body.querySelectorAll<HTMLButtonElement>('[data-nivel]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const niv = btn.dataset.nivel as 'fundamental' | 'medio';
          this.nivelAtivo = niv;
          this.renderConteudo(`[data-nivel="${CSS.escape(niv)}"]`);
        });
      });
      body.querySelector<HTMLButtonElement>('[data-ver-eixo-mapa]')?.addEventListener('click', (ev) => {
        const rid = (ev.currentTarget as HTMLButtonElement).dataset.verEixoMapa as RegiaoId;
        this.fechar();
        this.onVerEixoNoMapa(rid);
      });
      body.querySelectorAll<HTMLButtonElement>('[data-ativar-rota]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rid = btn.dataset.ativarRota!;
          this.fechar();
          this.onAtivarRota(rid);
        });
      });
      body.querySelector<HTMLButtonElement>('[data-ir-acervo-eixo]')?.addEventListener('click', (ev) => {
        const c = (ev.currentTarget as HTMLButtonElement).dataset.irAcervoEixo || 'todas';
        this.cidadeFiltro = c;
        this.buscaAcervo = '';
        this.situacaoFiltro = 'todos';
        this.selecionarAba('acervo', false);
      });

      if (seletorFoco) {
        body.querySelector<HTMLElement>(seletorFoco)?.focus({ preventScroll: true });
      }
    } else if (this.abaAtiva === 'rede') {
      this.renderRede(body);
    } else if (this.abaAtiva === 'acervo') {
      const abaSeq = ++this.renderAbaSeq;
      const todasChaves = TODAS_CHAVES_ACERVO;
      const municipios = MUNICIPIOS_ACERVO;
      const recortes = RECORTES_ACERVO;
      const c = DADOS.resumoContagens;
      const todasLinhas = TODAS_LINHAS_ACERVO;
      const todosAnos = TODOS_ANOS_ACERVO;

      body.innerHTML = `
        <section class="comtur-secao">
          <div class="escola-acervo-nota">
            <p>
              <strong>Acervo educativo sem fins comerciais (${c.obras.toLocaleString('pt-BR')} obras distintas — ${(c.porTipo?.pesquisa ?? 0).toLocaleString('pt-BR')} pesquisas e outras fontes públicas; ${c.vinculos.toLocaleString('pt-BR')} vínculos por cidade${c.vinculosRecorte ? ` + ${c.vinculosRecorte} em recortes regionais` : ''}):</strong>
              ${c.pronto} vínculos prontos + ${c.complementar} leituras complementares + ${c.restricao} prontos com ressalva de dados + ${c.conferir} em conferência.
              Uma obra pode aparecer em mais de uma cidade. Consulte os créditos de cada registro e abra a fonte quando houver link.
              Regra geral de uso: <em>resumo com crédito obrigatório; trecho longo, figura ou foto só com autorização da autoria</em>.
              <strong>Londrina</strong> integra a base própria do <a href="https://ncs.org.br/te-amo-londrina/" target="_blank" rel="noopener noreferrer">Te Amo Londrina</a> e da Prof.ª Eliane Candoti.
            </p>
          </div>

          <div class="escola-filtros-bar">
            <label>
              <span>Eixo, cidade ou recorte</span>
              <select id="escola-cidade-select">
                <option value="todas" ${this.cidadeFiltro === 'todas' ? 'selected' : ''}>Todas (${municipios.length} municípios${recortes.length ? ` + ${recortes.length} recorte${recortes.length > 1 ? 's' : ''}` : ''})</option>
                <optgroup label="Eixos do atlas">
                  ${DADOS.eixos.map((e) => `<option value="${escapeHtml(e.id)}" ${this.cidadeFiltro === e.id ? 'selected' : ''}>${escapeHtml(e.nome)}</option>`).join('')}
                </optgroup>
                <optgroup label="${municipios.length} municípios catalogados">
                  ${municipios
                    .map(
                      (cid) =>
                        `<option value="${escapeHtml(cid)}" ${this.cidadeFiltro === cid ? 'selected' : ''}>${escapeHtml(cid)} (${CIDADES_CONTAGEM[cid]})</option>`,
                    )
                    .join('')}
                </optgroup>
                ${
                  recortes.length
                    ? `<optgroup label="Recortes regionais">
                        ${recortes
                          .map(
                            (rec) =>
                              `<option value="${escapeHtml(rec)}" ${this.cidadeFiltro === rec ? 'selected' : ''}>${escapeHtml(rec)} — estudos regionais (${RECORTES_CONTAGEM[rec]})</option>`,
                          )
                          .join('')}
                      </optgroup>`
                    : ''
                }
              </select>
            </label>
            <label>
              <span>Situação</span>
              <select id="escola-sit-select">
                <option value="prontos" ${this.situacaoFiltro === 'prontos' ? 'selected' : ''}>Texto-base, com ou sem ressalva (${c.pronto + c.restricao})</option>
                <option value="complementar" ${this.situacaoFiltro === 'complementar' ? 'selected' : ''}>Leitura complementar (${c.complementar})</option>
                <option value="conferir" ${this.situacaoFiltro === 'conferir' ? 'selected' : ''}>Em conferência (${c.conferir})</option>
                <option value="todos" ${this.situacaoFiltro === 'todos' ? 'selected' : ''}>Todos (${c.vinculos} vínculos)</option>
              </select>
            </label>
            <label>
              <span>Linha temática</span>
              <select id="escola-linha-select">
                <option value="todas" ${this.linhaFiltro === 'todas' ? 'selected' : ''}>Todas as linhas (${todasLinhas.length})</option>
                ${todasLinhas.map((id) => `<option value="${escapeHtml(id)}" ${this.linhaFiltro === id ? 'selected' : ''}>${escapeHtml(nomeLinhaTematica(id))}</option>`).join('')}
              </select>
            </label>
            <label>
              <span>Tipo de fonte</span>
              <select id="escola-tipo-select">
                <option value="todos" ${this.tipoFiltro === 'todos' ? 'selected' : ''}>Todos os tipos (${c.obras})</option>
                ${ORDEM_TIPOS_OBRA.map((t) => `<option value="${t}" ${this.tipoFiltro === t ? 'selected' : ''}>${escapeHtml(ROTULO_TIPO_OBRA[t])}${c.porTipo?.[t] ? ` (${c.porTipo[t]})` : ''}</option>`).join('')}
              </select>
            </label>
            <label>
              <span>Ano</span>
              <select id="escola-ano-select">
                <option value="todos" ${this.anoFiltro === 'todos' ? 'selected' : ''}>Todos os anos</option>
                ${todosAnos.map((a) => `<option value="${a}" ${this.anoFiltro === a ? 'selected' : ''}>${a}</option>`).join('')}
              </select>
            </label>
            <label class="escola-busca-wrap">
              <span>Buscar tema, autor ou ponto</span>
              <input type="search" id="escola-busca-input" placeholder="Ex.: Congada, café, Kaingang..." value="${escapeHtml(this.buscaAcervo)}" />
            </label>
          </div>

          <div id="escola-acervo-lista" class="escola-acervo-lista"></div>
        </section>
      `;

      let listaSeq = 0;
      const renderLista = (pagina = 0) => {
        const container = body.querySelector<HTMLElement>('#escola-acervo-lista');
        if (!container) return;
        const seq = ++listaSeq;
        if (!TEM_POR_CIDADE_EMBUTIDO) {
          container.innerHTML = `<p class="escola-vazio" role="status" aria-live="polite">Carregando registros do acervo…</p>`;
        }
        void obterMapaEstudosParaFiltro(this.cidadeFiltro)
          .then((mapaEstudos) => {
            if (seq !== listaSeq || abaSeq !== this.renderAbaSeq || !container.isConnected) return;
            const termos = normalizarBusca(this.buscaAcervo.trim()).split(/\s+/).filter(Boolean);

            const pares: Array<{ cidade: string; item: TrabalhoCidadeEscola }> = [];
            const eixo = DADOS.eixos.find((e) => e.id === this.cidadeFiltro);
            const alvoCidades = eixo
              ? todasChaves.filter((cid) => eixo.cidades.includes(cid) || eixo.cidadesRede?.includes(cid) || Boolean(mapaEstudos[cid]))
              : this.cidadeFiltro === 'todas'
                ? todasChaves
                : [this.cidadeFiltro];

            for (const cid of alvoCidades) {
              for (const item of mapaEstudos[cid] || []) {
                if (this.situacaoFiltro === 'prontos' && item.s !== 'pronto' && item.s !== 'restricao') continue;
                if (this.situacaoFiltro === 'complementar' && item.s !== 'complementar') continue;
                if (this.situacaoFiltro === 'conferir' && item.s !== 'conferir') continue;
                if (this.linhaFiltro !== 'todas' && item.linha !== this.linhaFiltro) continue;
                if (this.tipoFiltro !== 'todos' && item.tipo !== this.tipoFiltro) continue;
                if (this.anoFiltro !== 'todos' && extrairAnoCredito(item.cr) !== this.anoFiltro) continue;
                if (!termos.every((t) => obterIndiceBuscaItem(cid, item).includes(t))) continue;
                pares.push({ cidade: cid, item });
              }
            }

            const limite = 60;
            const inicio = pagina * limite;
            const visiveis = pares.slice(inicio, inicio + limite);

            if (visiveis.length === 0) {
              container.innerHTML = `<p class="escola-vazio" role="status" aria-live="polite">Nenhum registro encontrado com esses filtros. Tente outra cidade ou limpe a busca.</p>`;
              return;
            }

            const badgeSit = (s: TrabalhoCidadeEscola['s']) => {
              if (s === 'pronto') return '<span class="escola-badge is-ok">Pronto</span>';
              if (s === 'restricao') return '<span class="escola-badge is-warn">Pronto, com ressalva</span>';
              if (s === 'complementar') return '<span class="escola-badge is-comp">Leitura complementar</span>';
              return '<span class="escola-badge is-hold">Em conferência</span>';
            };

            container.innerHTML = `
              <nav class="acervo-paginas" aria-label="Páginas do acervo">
                <span class="escola-contagem mono-inline" tabindex="-1" role="status" aria-live="polite">${inicio + 1}–${inicio + visiveis.length} de ${pares.length} registros</span>
                ${pares.length > limite ? `
                  <button type="button" class="btn-secundario btn-sm" data-pagina="${pagina - 1}" ${pagina ? '' : 'disabled'}>Anterior</button>
                  <button type="button" class="btn-secundario btn-sm" data-pagina="${pagina + 1}" ${inicio + limite < pares.length ? '' : 'disabled'}>Próxima</button>
                ` : ''}
              </nav>
              ${visiveis
                .map(({ cidade, item }) => {
                  const linkSeguro = safeHttpsUrl(item.u);
                  const notaUso = item.us ? `${escapeHtml(item.us)}${linkSeguro ? ' · ' : ''}` : '';
                  return `
                    <article class="escola-trabalho-card">
                      <div class="escola-trabalho-meta">
                        <span class="escola-cidade-pill">${escapeHtml(cidade)}</span>
                        <span class="mono-inline">${escapeHtml(item.e)} · ${escapeHtml(nomeLinhaTematica(item.linha))}${item.tipo ? ` · ${escapeHtml(ROTULO_TIPO_OBRA[item.tipo])}` : ''}</span>
                        ${badgeSit(item.s)}
                        ${item.nc ? '<span class="escola-badge is-nc">Uso não comercial</span>' : ''}
                      </div>
                      ${item.pt ? `<p class="escola-ponto-tag"><strong>Recorte:</strong> ${escapeHtml(item.pt)}${item.sublinha ? ` · <em>${escapeHtml(item.sublinha)}</em>` : ''}</p>` : ''}
                      ${
                        item.s === 'conferir'
                          ? `<p class="escola-aviso-conferir"><em>Em conferência:</em> consulte o original antes de usar nomes, datas e números.</p>`
                          : item.tx
                            ? `<p class="escola-resumo-tx">${escapeHtml(item.tx)}</p>`
                            : ''
                      }
                      ${item.cu ? `<p class="escola-cuidado-box"><strong>Cuidados de uso e ética:</strong> ${escapeHtml(item.cu)}</p>` : ''}
                      <footer class="escola-credito-pe">
                        <span><strong>Crédito:</strong> ${escapeHtml(item.cr)}</span>
                        ${
                          notaUso || linkSeguro
                            ? `<span class="escola-uso-pe">${notaUso}${linkSeguro ? `<a href="${escapeHtml(linkSeguro)}" target="_blank" rel="noopener noreferrer">Abrir fonte ${uiIconSvg('external', 12)}</a>` : ''}</span>`
                            : ''
                        }
                      </footer>
                    </article>
                  `;
                })
                .join('')}
            `;
            container.querySelectorAll<HTMLButtonElement>('[data-pagina]').forEach((btn) => {
              btn.addEventListener('click', () => {
                renderLista(Number(btn.dataset.pagina));
                container.scrollIntoView({ block: 'start' });
                container.querySelector<HTMLElement>('[role=status]')?.focus({ preventScroll: true });
              });
            });
          })
          .catch(() => {
            if (seq !== listaSeq || abaSeq !== this.renderAbaSeq || !container.isConnected) return;
            container.innerHTML = `<p class="escola-vazio" role="status" aria-live="polite">Não foi possível carregar o acervo offline. Acesse também <a href="${BASE}/escola/">Para a escola</a>.</p>`;
          });
      };

      renderLista();
      body.querySelector<HTMLSelectElement>('#escola-cidade-select')?.addEventListener('change', (ev) => {
        this.cidadeFiltro = (ev.currentTarget as HTMLSelectElement).value;
        renderLista();
      });
      body.querySelector<HTMLSelectElement>('#escola-sit-select')?.addEventListener('change', (ev) => {
        this.situacaoFiltro = (ev.currentTarget as HTMLSelectElement).value as typeof this.situacaoFiltro;
        renderLista();
      });
      body.querySelector<HTMLSelectElement>('#escola-linha-select')?.addEventListener('change', (ev) => {
        this.linhaFiltro = (ev.currentTarget as HTMLSelectElement).value;
        renderLista();
      });
      body.querySelector<HTMLSelectElement>('#escola-tipo-select')?.addEventListener('change', (ev) => {
        this.tipoFiltro = (ev.currentTarget as HTMLSelectElement).value;
        renderLista();
      });
      body.querySelector<HTMLSelectElement>('#escola-ano-select')?.addEventListener('change', (ev) => {
        this.anoFiltro = (ev.currentTarget as HTMLSelectElement).value;
        renderLista();
      });
      let buscaTimer: number | undefined;
      body.querySelector<HTMLInputElement>('#escola-busca-input')?.addEventListener('input', (ev) => {
        this.buscaAcervo = (ev.currentTarget as HTMLInputElement).value;
        window.clearTimeout(buscaTimer);
        buscaTimer = window.setTimeout(renderLista, 140);
      });
    } else if (this.abaAtiva === 'linhas') {
      body.innerHTML = `
        <section class="comtur-secao">
          <h3>${DADOS.linhasTematicas.length} Linhas Temáticas &amp; Perguntas Norteadoras</h3>
          <div class="escola-linhas-grid">
            ${DADOS.linhasTematicas
              .map(
                (l) => `
              <article class="escola-linha-card">
                <h4>${escapeHtml(l.nome)}</h4>
                <p class="escola-linha-perg">“${escapeHtml(l.pergunta)}”</p>
                <p>${escapeHtml(l.nota)}</p>
              </article>`,
              )
              .join('')}
          </div>
        </section>

        <section class="comtur-secao neutralidade-box">
          <h3>Regras de Publicação, Licenças e Proteção Escolar</h3>
          <ul class="ativos-lista">
            ${DADOS.regrasPublicacao.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
          </ul>
        </section>
      `;
    } else {
      const abaSeq = ++this.renderAbaSeq;
      body.innerHTML = `
        <section class="comtur-secao" id="escola-calendario-slot">
          <p class="escola-vazio" role="status" aria-live="polite">Carregando calendário de festas…</p>
        </section>

        <section class="comtur-secao neutralidade-box">
          <h3>Chamada Aberta a Professores, Pesquisadores e Comunidades</h3>
          <p>
            Quer sugerir uma sequência didática, corrigir uma fonte ou apontar um trabalho acadêmico de sua universidade ou município? Envie sem cadastro — nenhuma instituição ou entidade é citada como apoiadora sem acordo formal por escrito.
          </p>
          <div class="comtur-cta-linha">
            <button type="button" class="btn-primario" id="btn-escola-colaborar">
              Enviar sugestão pedagógica ou correção ${uiIconSvg('arrowRight', 14)}
            </button>
          </div>
        </section>
      `;

      body.querySelector<HTMLButtonElement>('#btn-escola-colaborar')?.addEventListener('click', () => {
        this.fechar();
        this.onAbrirColaboracao('Contribuição pedagógica / Para a Escola (Te Amo Paraná)');
      });

      void carregarFestasLazy()
        .then((festasLista) => {
          if (abaSeq !== this.renderAbaSeq || this.abaAtiva !== 'calendario') return;
          const slot = body.querySelector<HTMLElement>('#escola-calendario-slot');
          if (!slot || !slot.isConnected) return;
          slot.innerHTML = `
            <h3>Calendário de Festas Fixas (${festasLista.length} registros · confirme datas anuais com cada município)</h3>
            <p><a class="hub-btn-sec" href="${BASE}/festas/">Abrir calendário completo por mês, eixo e território →</a></p>
            <div class="creditos-tabela-wrap">
              <table class="creditos-tabela">
                <thead>
                  <tr>
                    <th>Mês</th>
                    <th>Festa / Manifestação</th>
                    <th>Cidade · Linha</th>
                    <th>O que celebra e fonte</th>
                  </tr>
                </thead>
                <tbody>
                  ${festasLista
                    .slice(0, 60)
                    .map(
                      (f) => `
                    <tr>
                      <td class="mono-inline"><strong>${escapeHtml(f.mes ? MESES_CURTOS[f.mes] : 'A confirmar')}</strong></td>
                      <td><strong>${escapeHtml(f.nome)}</strong></td>
                      <td>${escapeHtml(f.cidade)} <small>(${escapeHtml(f.linha)})</small></td>
                      <td>${escapeHtml(f.oQueCelebra)}${f.aviso ? ` <strong>${escapeHtml(f.aviso)}</strong>` : ''}</td>
                    </tr>`,
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          `;
        })
        .catch(() => {
          if (abaSeq !== this.renderAbaSeq || this.abaAtiva !== 'calendario') return;
          const slot = body.querySelector<HTMLElement>('#escola-calendario-slot');
          if (slot && slot.isConnected) {
            slot.innerHTML = `<p class="escola-vazio" role="status" aria-live="polite">Calendário indisponível offline. <a href="${BASE}/festas/">Abrir página de festas</a>.</p>`;
          }
        });
    }
  }

  private renderRede(body: HTMLElement): void {
    const ft = REDE.fonteTerritorios;
    const linkFonte = safeHttpsUrl(ft.url);
    const porEixo = REDE.eixos.map((e) => ({ ...e, cidades: REDE.cidades.filter((c) => c.eixo === e.numero) }));
    const cartaoCidade = (c: CidadeRede) => `
      <li>
        <strong>${escapeHtml(c.nome)}${ehCidadeRegional(c) ? ' <small class="mono-inline">(pesquisa regional)</small>' : ''}</strong>
        <span class="mono-inline">${ehCidadeRegional(c) ? 'Pesquisa regional' : c.noMapa ? 'Com lugares no mapa' : 'Entrada pelas pesquisas'}</span>
        <small>${escapeHtml(c.territorio)} · ${c.noMapa ? 'lugares no mapa e acervo' : ehCidadeRegional(c) ? 'acervo regional com citação no texto' : 'acervo de referências; ainda sem lugar no mapa'}${c.trabalhos ? ` · ${c.trabalhos} referências` : ''}</small>
        ${c.trabalhos ? `<button type="button" class="btn-link-acervo" data-rede-acervo="${escapeHtml(c.nome)}">Ver referências</button>` : ''}
      </li>`;

    body.innerHTML = `
      <section class="comtur-secao">
        <p class="comtur-lead">
          A rede tem <strong>${escapeHtml(resumoCidadesRedeTexto(REDE.resumo))} em ${REDE.resumo.eixos} eixos</strong> (${REDE.resumo.cidadesNoMapa} com lugares no mapa) e passa pelos <strong>${REDE.resumo.territorios} territórios turísticos</strong> do Estado. A cobertura amplia-se continuamente em todos os eixos rumo aos 399 municípios: cada cidade entra pelas pesquisas feitas sobre ela ou pelas pesquisas da sua região. Londrina tem base própria no <a href="https://ncs.org.br/te-amo-londrina/" target="_blank" rel="noopener noreferrer">Te Amo Londrina</a>.
        </p>
        <ul class="ativos-lista">
          <li><strong>Pesquisa própria (${REDE.resumo.cidades} cidades):</strong> município com base própria lida sobre o lugar (ao menos uma pesquisa acadêmica sobre a cidade acompanhada de outra pesquisa própria ou ficha oficial do IBGE), com texto de guia escolar e crédito a cada trabalho.</li>
          <li><strong>Pesquisa regional (${REDE.resumo.cidadesRegionais || 0} cidades):</strong> ${escapeHtml(DEFINICAO_PESQUISA_REGIONAL)}</li>
          <li><strong>Lugares no mapa:</strong> extra adicionado com fonte oficial e ponto conferido no OpenStreetMap, sem condicionar a entrada da cidade na rede.</li>
        </ul>
      </section>

      ${porEixo
        .map(
          (e) => `
        <section class="comtur-secao">
          <h3>Eixo ${e.numero} · ${escapeHtml(e.nome)} <small>(${e.cidades.length} cidades)</small></h3>
          <ul class="escola-rede-lista">${e.cidades.map(cartaoCidade).join('')}</ul>
        </section>`,
        )
        .join('')}

      <section class="comtur-secao neutralidade-box">
        <h3>Os ${REDE.resumo.territorios} territórios turísticos e as cidades da rede</h3>
        <p>${escapeHtml(ft.nota)}</p>
        <div class="creditos-tabela-wrap">
          <table class="creditos-tabela">
            <thead>
              <tr>
                <th>Território</th>
                <th>Municípios na página oficial</th>
                <th>Cidades da rede</th>
              </tr>
            </thead>
            <tbody>
              ${REDE.territorios
                .map(
                  (t) => `
                <tr>
                  <td><strong>${escapeHtml(t.nome)}</strong>${t.situacao ? ` <small>(${escapeHtml(t.situacao)})</small>` : ''}</td>
                  <td class="mono-inline">${t.municipiosNaPagina}</td>
                  <td>${escapeHtml(t.cidadesDaRede.join(' · '))}</td>
                </tr>`,
                )
                .join('')}
            </tbody>
          </table>
        </div>
        <p class="escola-credito-pe">
          <span><strong>Fonte:</strong> ${escapeHtml(ft.titulo)} · ${escapeHtml(ft.norma)} · consultada em ${escapeHtml(ft.consultadoEm)}</span>
          ${linkFonte ? `<span class="escola-uso-pe"><a href="${escapeHtml(linkFonte)}" target="_blank" rel="noopener noreferrer">Abrir página oficial ${uiIconSvg('external', 12)}</a></span>` : ''}
        </p>
      </section>
    `;

    body.querySelectorAll<HTMLButtonElement>('[data-rede-acervo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = btn.dataset.redeAcervo || 'todas';
        this.cidadeFiltro = CIDADES_CONTAGEM[c] ? c : 'todas';
        this.buscaAcervo = '';
        this.situacaoFiltro = 'todos';
        this.selecionarAba('acervo', false);
      });
    });
  }
}
