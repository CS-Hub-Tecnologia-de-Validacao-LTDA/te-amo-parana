import municipios from '../data/municipios.json';
import redeParana from '../data/rede-parana.json';
import { ATRATIVOS, fotoDoAtrativo, thumbDaFoto } from '../data/catalogo';
import { escapeHtml as h } from '../lib/html';
import { BASE, IRMA_URL } from '../lib/rotas';
import { ehCidadeRegional } from '../lib/segundoNivel';
import type { Atrativo } from '../types';
import type { EscolhaAula } from './Aulas';
import '../styles/municipios.css';

const nomes = new Map(municipios.map((m) => [m.nome, m]));
const normal = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const ordem = [...municipios].sort((a,b) => a.nome.localeCompare(b.nome,'pt-BR'));
const padrao = '4113700';
const naRedePorNome = new Map<string, { nivel?: string }>(
  redeParana.cidades.map((c) => [c.nome, c as { nivel?: string }]),
);
export function mostrarCidades(
  d: HTMLDialogElement,
  abrir: (lugar: Atrativo) => void,
  aula: (op: EscolhaAula) => void,
  id?: string,
) {
  d.innerHTML = `<section class="mun-corpo">
    <button type="button" data-sair class="btn-secundario">Voltar</button>
    <div class="mun-kicker">Te Amo Paraná · 399 municípios</div>
    <h2>De onde você olha?</h2>
    <label>Busque seu município<input type="search" placeholder="Digite o nome da cidade" autocomplete="off" /></label>
    <select aria-label="Municípios do Paraná"></select>
    <div class="mun-resultado" aria-live="polite"></div>
    <footer>Divisões regionais do <a href="https://servicodados.ibge.gov.br/api/v1/localidades/estados/41/municipios" target="_blank" rel="noopener">IBGE</a>. As sugestões seguem a região geográfica, sem estimar distância ou condições de viagem.</footer>
  </section>`;
  const input = d.querySelector('input')!;
  const select = d.querySelector('select')!;
  const painel = d.querySelector<HTMLElement>('.mun-resultado')!;
  const render = () => {
    const m = municipios.find((c) => String(c.id) === select.value);
    if (!m) { painel.textContent = 'Nenhum município encontrado. Revise a grafia ou limpe a busca.'; return; }
    const locais = ATRATIVOS.filter((a) => a.cidade === m.nome);
    const ordemLocal = (a: Atrativo) => {
      const c = nomes.get(a.cidade);
      if (a.cidade === m.nome) return 0;
      if (c?.imediata === m.imediata) return 1;
      if (c?.intermediaria === m.intermediaria) return 2;
      return 3;
    };
    const lista = ATRATIVOS.filter((a) => !a.modoLeitura && a.curadoria === 'patrimonio-publico' && fotoDoAtrativo(a))
      .sort((a,b) => ordemLocal(a) - ordemLocal(b));
    const primeira = lista[0];
    const segunda = lista.find((a) => a.cidade !== primeira.cidade) || lista[1];
    const dupla = [primeira,segunda];
    const ficha = locais.find((a) => !a.modoLeitura) || locais[0];
    const legenda = (a: Atrativo) => ['No município','Mesma região imediata','Mesma região intermediária','Comparação estadual'][ordemLocal(a)];
    const cidRede = naRedePorNome.get(m.nome);
    const ehRegional = ehCidadeRegional(cidRede);
    painel.innerHTML = `
      <h3>${h(m.nome)}${ehRegional ? ' <small class="mono-inline">(pesquisa regional)</small>' : ''}</h3>
      <p>${ficha?.modoLeitura ? 'Acervo local para leitura e pesquisa, sem indicação de visita.' : locais.length ? `${locais.length} ${locais.length === 1 ? 'lugar no atlas' : 'lugares no atlas'}.` : (cidRede ? (ehRegional ? 'Ainda sem lugar no mapa; o município entra pelas pesquisas sobre a sua região.' : 'Ainda sem lugar no mapa, mas a cidade já tem pesquisas catalogadas no atlas.') : 'Ainda sem ficha local. Compare sua cidade com as imagens da rede.')}
      Região imediata de ${h(m.imediata)}.</p>
      ${m.id === 4113700 ? `<p>Foi em Londrina que nasceu a proposta de ler a cidade com a professora Eliane Candoti. <a href="${IRMA_URL}/?viagem=estacao">Conheça o Te Amo Londrina</a>.</p>` : ''}
      <div class="mun-par">${dupla.map((a,i) => `<button type="button" data-local="${i}">
        <img src="./${h(thumbDaFoto(fotoDoAtrativo(a)!))}" alt="${h(fotoDoAtrativo(a)!.legenda)}" />
        <small>${legenda(a)}</small><b>${h(a.cidade)}</b>${h(a.nomeCurto)}<span class="mun-credito">${h(fotoDoAtrativo(a)!.autor)} · ${h(fotoDoAtrativo(a)!.licenca)}</span></button>`).join('')}</div>
      <div class="mun-botoes"><button type="button" class="btn-primario" data-estudar>Investigar ${h(m.nome)} em aula</button>
      ${ficha ? '<button type="button" data-mapa-local class="btn-secundario">' + (ficha.modoLeitura ? 'Ler sobre o município' : 'Abrir ficha local') + '</button>' : ''}
      <a href="${BASE}/bussola/${normal(m.nome).replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')}/">Passeios a partir de ${h(m.nome)} →</a>
      ${cidRede && !locais.length ? `<a href="${BASE}/cidade/${normal(m.nome).replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')}/">${ehRegional ? `Pesquisas sobre a região de ${h(m.nome)}` : `Pesquisas sobre ${h(m.nome)}`} →</a>` : ''}
      <a href="?cidade=${m.id}" target="_blank" rel="noopener">Link desta seleção</a></div>`;
    painel.querySelectorAll<HTMLButtonElement>('[data-local]').forEach((btn,i) => {
      btn.onclick = () => { d.close(); abrir(dupla[i]); };
    });
    painel.querySelector('[data-mapa-local]')?.addEventListener('click', () => { d.close(); abrir(ficha); });
    painel.querySelector('[data-estudar]')!.addEventListener('click', () => {
      d.close();
      aula({id:'livre', municipio:String(m.id), primeira:fotoDoAtrativo(primeira)!.id, segunda:fotoDoAtrativo(segunda)!.id});
    });
  };
  const filtrar = (inicio?: string) => {
    const q = normal(input.value);
    const opcoes = ordem.filter((m) => normal(m.nome).includes(q))
      .sort((a,b) => Number(normal(b.nome) === q) - Number(normal(a.nome) === q) ||
        Number(normal(b.nome).startsWith(q)) - Number(normal(a.nome).startsWith(q)));
    select.replaceChildren(...opcoes.map((m) => new Option(m.nome,String(m.id))));
    if (inicio) select.value = municipios.some((m) => String(m.id) === inicio) ? inicio : padrao;
    select.disabled = !opcoes.length;
    render();
  };
  d.querySelector('[data-sair]')!.addEventListener('click', () => d.close());
  select.onchange = render;
  input.oninput = () => filtrar();
  filtrar(id || padrao);
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
