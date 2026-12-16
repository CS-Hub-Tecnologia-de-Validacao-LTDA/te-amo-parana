import municipios from '../data/municipios.json';
import aulas from '../data/aulas.json';
import { ATRATIVOS_POR_ID, DOMINIO_OFICIAL, FOTOS, FOTOS_POR_ID } from '../data/catalogo';
import { BASE } from '../lib/rotas';
import { registrarUsoNcs } from '../lib/usoNcs';
import { escapeHtml as h, safeHttpsUrl } from '../lib/html';
import { renderSVG } from 'uqr';
import type { FotoRegistro } from '../types';
import '../styles/aulas.css';

export type EscolhaAula = { id?: string; primeira?: string; segunda?: string; medio?: boolean; municipio?: string };
type Aula = typeof aulas[number];

const cidade = (f: FotoRegistro) => ATRATIVOS_POR_ID.get(f.espaco)!.cidade;
const porCidade = [...FOTOS].sort((a, b) => cidade(a).localeCompare(cidade(b), 'pt-BR'));
const externa = (nome: string, url: string) =>
  `<a href="${h(safeHttpsUrl(url) || '#')}" target="_blank" rel="noopener noreferrer">${h(nome)}</a>`;
const especial = 'livre';
const baseAtlas = DOMINIO_OFICIAL;

function foto(f: FotoRegistro, indice: number) {
  const a = ATRATIVOS_POR_ID.get(f.espaco)!;
  return `<figure class="aula-foto">
    <div class="aula-moldura"><img src="${h(f.arquivo)}" alt="${h(f.legenda)}" />
      <span>${indice ? 'B' : 'A'}</span></div>
    <figcaption>
      <strong>${h(a.cidade)} · ${h(f.dataTexto)}</strong>
      <span>${h(f.legenda)}</span>
      <small>${externa(f.autor, f.origem)} / Wikimedia Commons · ${externa(f.licenca, f.licencaUrl)}</small>
      <a class="aula-tela" href="?lugar=${encodeURIComponent(a.id)}" target="_blank" rel="noopener">Abrir ficha de ${h(a.nomeCurto)}</a>
    </figcaption></figure>`;
}

function propostaLivre(fotos: FotoRegistro[]): Aula {
  const lugares = [...new Set(fotos.map((f) => f.espaco))].map((id) => ATRATIVOS_POR_ID.get(id)!);
  return {
    id: especial, tema: 'Leitura de imagens', titulo: 'O que mudou de uma imagem para a outra?',
    fotos: fotos.map((f) => f.id),
    contexto: 'Trate as fotografias como documentos. Verifique lugar, autoria e data antes de atribuir uma diferença ao passar do tempo.',
    ver: 'Escolha um detalhe de cada foto. Escreva uma frase sobre o que consegue ver e outra sobre o que imagina ter acontecido.',
    fundamental: 'Leia as fichas dos lugares. Que informação ajudou você a entender o detalhe escolhido? Indique a fonte.',
    medio: 'Investigue a escolha do enquadramento. Que interpretação ele favorece? Confronte a hipótese com uma fonte citada na ficha.',
    produto: 'Escreva uma legenda comparativa com uma evidência de cada imagem e uma pergunta que ficou em aberto.',
    fontes: lugares.map((a) => ({ nome: a.nomeCurto + ' · ' + a.cidade, url: baseAtlas + '/?lugar=' + encodeURIComponent(a.id) })),
  };
}

function parPersonalizado(op: EscolhaAula): FotoRegistro[] {
  const a = FOTOS_POR_ID.get(op.primeira || '') || FOTOS[0];
  const b = FOTOS_POR_ID.get(op.segunda || '');
  const outra = (f: FotoRegistro) => f.id !== a.id;
  return [a, b && outra(b) ? b : FOTOS.find((f) => outra(f) && f.espaco === a.espaco)
    || FOTOS.find((f) => outra(f) && cidade(f) === cidade(a)) || FOTOS.find(outra)!];
}

function seletor(f: FotoRegistro, outra: FotoRegistro, i: number): string {
  return `<label>Foto ${i ? 'B' : 'A'}<select data-foto="${i}">
    ${porCidade.map((v) => `<option value="${h(v.id)}" ${v.id === f.id ? 'selected' : ''} ${v.id === outra.id ? 'disabled' : ''}>
      ${h(cidade(v))} · ${h(v.legenda)} (${h(v.dataTexto)})</option>`).join('')}
    </select></label>`;
}

export function renderAula(body: HTMLElement, escolha: EscolhaAula, guardar: (op: EscolhaAula) => void) {
  const livre = escolha.id === especial;
  const par = parPersonalizado(escolha);
  const aula = livre ? propostaLivre(par) : aulas.find((a) => a.id === escolha.id) || aulas[0];
  const cidadeLocal = livre && municipios.find((m) => String(m.id) === escolha.municipio);
  if (cidadeLocal) {
    aula.tema = 'Minha cidade · Paraná';
    aula.titulo = `Como contar a história de ${cidadeLocal.nome}?`;
    aula.contexto = `Use as duas imagens como referência. Em ${cidadeLocal.nome}, escolha um lugar conhecido que você gostaria de registrar. Faça um esboço de memória.`;
    aula.ver = 'Compare seu desenho com cada foto. O que aparece em comum? Aponte uma diferença e explique por que ela importa.';
    aula.fundamental = 'Converse com alguém que conhece o lugar. O que mudou desde a primeira vez que essa pessoa passou por lá? Registre o relato sem identificar a pessoa.';
    aula.medio = 'Compare uma memória local com um documento datado. De quem é cada ponto de vista? Qual voz sobre o lugar ainda não foi ouvida?';
    aula.produto = 'Escreva uma legenda para o seu desenho. Indique o lugar, uma fonte e o que ainda falta descobrir. Não inclua endereços pessoais.';
  }
  const fotos = aula.fotos.map((id) => FOTOS_POR_ID.get(id)!);
  const op = { id: aula.id, municipio: cidadeLocal ? String(cidadeLocal.id) : undefined, primeira: fotos[0].id, segunda: fotos[1].id, medio: !!escolha.medio };
  guardar(op);
  const url = new URL(baseAtlas + '/');
  if (livre) url.searchParams.set('aula', aula.id);
  else url.pathname = BASE + '/aula/' + aula.id + '/';
  if (livre) {
    url.searchParams.set('a', op.primeira);
    url.searchParams.set('b', op.segunda);
    if (op.municipio) url.searchParams.set('municipio', op.municipio);
  }
  if (op.medio) url.searchParams.set('nivel', 'medio');
  const etapas = [['Observar', aula.ver], ['Investigar', op.medio ? aula.medio : aula.fundamental], ['Produzir', aula.produto]];
  const nivel = op.medio ? 'Ensino Médio' : 'Anos finais do Ensino Fundamental';
  body.innerHTML = `<section class="aula">
    <div class="aula-tela aula-controles">
      <label>Escolha uma aula<select data-proposta>
        ${aulas.map((a) => `<option value="${h(a.id)}" ${a === aula ? 'selected' : ''}>${h(a.tema)} · ${h(a.titulo)}</option>`).join('')}
        <option value="livre" ${livre ? 'selected' : ''}>Montar meu par de fotos</option>
      </select></label>
      <label>Turma<select data-turma><option value="ef">Fundamental · anos finais</option><option value="em" ${op.medio ? 'selected' : ''}>Ensino Médio</option></select></label>
      ${livre ? fotos.map((f, i) => seletor(f, fotos[1-i], i)).join('') : ''}
    </div>
    <div class="aula-tela aula-acoes">
      <button type="button" class="btn-primario" data-imprimir>Imprimir ou salvar PDF</button>
      <button type="button" class="btn-secundario" data-copiar>Copiar link</button>
      ${livre ? '' : '<button type="button" class="link-editorial-sutil" data-personalizar>Trocar as fotos</button>'}
      <a class="aula-caderno" href="${BASE}/quarto-ano/rotulo/">4º ano · História e Geografia →</a>
      <a class="aula-caderno" href="./aulas-com-fotos.pdf" download="Te-Amo-Parana-Aulas.pdf">Baixar o caderno de aulas (PDF — 9 aulas; a aula do Passeio Público abre nesta página)</a>
      <span role="status" class="aula-status"></span>
    </div>
    <article class="aula-folha">
      <div class="aula-identificacao">Nome ______________________________________ &nbsp; Turma __________ &nbsp; Data ___/___/_____</div>
      <div class="aula-linha">Te Amo Paraná &nbsp; / &nbsp; ${h(aula.tema)} &nbsp; / &nbsp; ${nivel}</div>
      <h3>${h(aula.titulo)}</h3>
      <div class="aula-par">${fotos.map(foto).join('')}</div>
      <p class="aula-contexto">${h(aula.contexto)}</p>
      <ol>${etapas.map(([acao, texto]) => `<li><strong>${acao}</strong> ${h(texto)}<div class="aula-resposta"></div></li>`).join('')}</ol>
      <footer><div class="aula-fontes">
        <b>Fontes da atividade</b>${aula.fontes.map((f) => externa(f.nome, f.url)).join('')}
        <small>Fotografias redimensionadas em WebP. Créditos, licenças e originais no link da aula.</small>
        <a class="aula-endereco" href="${h(url.href)}">${h(url.href)}</a>
      </div><div class="aula-qr" role="img" aria-label="Código QR para reabrir esta aula">${renderSVG(url.href,{border:4})}</div></footer>
    </article>
  </section>`;
  const alterar = (v: EscolhaAula, foco: string) => {
    renderAula(body, { ...op, ...v }, guardar);
    body.scrollTop = 0;
    body.querySelector<HTMLElement>(foco)?.focus({ preventScroll: true });
  };
  body.querySelectorAll('select').forEach((el) => el.addEventListener('change', () => {
    if (el.hasAttribute('data-proposta')) alterar({id:el.value}, '[data-proposta]');
    else if (el.hasAttribute('data-turma')) alterar({medio:el.value === 'em'}, '[data-turma]');
    else alterar(el.dataset.foto === '0' ? {primeira:el.value} : {segunda:el.value}, `[data-foto="${el.dataset.foto}"]`);
  }));
  body.querySelector('[data-personalizar]')?.addEventListener('click', () => alterar({id:especial}, '[data-foto="0"]'));
  const status = body.querySelector<HTMLElement>('.aula-status')!;
  body.querySelector('[data-copiar]')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(url.href);
      status.textContent = 'Link copiado.';
    } catch {
      const input = document.createElement('input');
      input.readOnly = true;
      input.value = url.href;
      input.setAttribute('aria-label','Link da aula para copiar');
      status.replaceChildren(input);
      input.select();
    }
  });
  body.querySelector('[data-imprimir]')?.addEventListener('click', async () => {
    const folha = body.querySelector<HTMLElement>('.aula-folha')!;
    try {
      await Promise.all([...folha.querySelectorAll('img')].map((img) => img.decode()));
    } catch {
      status.textContent = 'Confira sua conexão. Falta carregar uma das fotos.';
      return;
    }
    if (folha.isConnected && folha.closest('dialog[open]')) {
      registrarUsoNcs('plano_aula_impresso', op.id || 'aula');
      window.print();
    }
  });
}
