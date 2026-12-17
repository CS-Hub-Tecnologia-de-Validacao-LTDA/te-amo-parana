import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { renderSVG } from 'uqr';
import { cidadeSlug } from './bussola.mjs';
import { mapaRotaSvg } from './mapa-svg.mjs';
import {
  DEFINICAO_PESQUISA_REGIONAL,
  avisoSegundoNivelTexto,
  ehCidadeRegional,
  resumoCidadesRedeTexto,
  tituloSecaoPesquisas,
  tituloSeoCidade,
  urlSugerirPesquisaCidade,
} from '../src/lib/segundoNivel.ts';
import { formatarDataBr, urlSugerirCorrecaoCidade } from '../src/lib/conferidoEm.ts';
import { rotuloConf } from '../src/lib/revisao.ts';
import { ehModoLeitura } from '../src/lib/modoLeitura.ts';
import { rotuloTipoObra, selecionarPesquisaParaAula } from '../src/lib/tipoObra.ts';
import { nomeLinhaTematica } from '../src/lib/linhasTematicas.ts';
import { formatarFonteFotos, textoFotosPorTipo } from '../src/lib/resumoFotos.ts';
import { renderSecaoLeituraAprofundada } from '../src/lib/leituraAprofundada.ts';
import { parseCsvLine } from './conferir-links.mjs';
import {
  BASE,
  IRMA_URL,
  L2D_URL,
  NCS_URL,
  SITE_URL,
  altFoto,
  jsonLdArtigo,
  jsonLdCidade,
  jsonLdColecao,
  jsonLdDataset,
  jsonLdPaginaSimples,
  rodapeInstitucionalHtml,
} from './seo-jsonld.mjs';

function linkSeguro(u) {
  return (
    typeof u === 'string' &&
    /^https:\/\/[^/\s]/.test(u) &&
    !/^https:\/\/(?:[^/]+\.)?parana\.pr\.gov\.br(?:\/|$)/i.test(u)
  );
}

function cssHub() {
  const conteudo = readFileSync('src/styles/hub.css', 'utf8');
  const caminho = '/assets/hub-' + createHash('sha256').update(conteudo).digest('hex').slice(0, 12) + '.css';
  writeFileSync('dist' + caminho, conteudo);
  return BASE + caminho;
}

function topoHub() {
  return `<nav class="hub-topo" aria-label="Navegação do Te Amo Paraná">
    <a href="${BASE}/">← Te Amo Paraná</a>
    <div class="hub-topo-links">
      <a href="${BASE}/lugares/">Lugares</a>
      <a href="${BASE}/passeios/">Passeios</a>
      <a href="${BASE}/festas/">Festas</a>
      <a href="${BASE}/bussola/">Bússola</a>
      <a href="${BASE}/escola/">Escola</a>
      <a href="${BASE}/dados/">Dados</a>
      <a href="${BASE}/agenda-2030/">Agenda 2030</a>
      <a href="${BASE}/sobre/">Sobre</a>
    </div>
  </nav>`;
}

function cardLugar(a, foto, h) {
  const leitura = ehModoLeitura(a);
  return `<article class="hub-card">
    ${foto ? `<img loading="lazy" decoding="async" src="${BASE}/${h(foto.arquivo)}" alt="${h(altFoto(foto, a))}" width="${foto.largura}" height="${foto.altura}" />` : ''}
    <small>${h(a.cidade)} · ${h(leitura ? 'Somente leitura' : (a.subtipo || a.acesso))}</small>
    <h3>${h(a.nome)}</h3>
    <p>${h(a.resumo)}</p>
    <a class="hub-card-link" href="${BASE}/lugar/${h(a.id)}/">Conhecer ${h(a.nomeCurto)} →</a>
  </article>`;
}

export async function gerarHubs({ ler, h, fotos, lugares, publicar, dadosAbertos = null, lastmod = '' }) {
  const estilo = cssHub();
  const dataBuildBr = /^\d{4}-\d{2}-\d{2}$/.test(lastmod) ? formatarDataBr(lastmod) : formatarDataBr(new Date().toISOString().slice(0, 10));
  const atrativos = ler('atrativos');
  const regioes = ler('regioes');
  const roteiros = ler('roteiros');
  const ods = ler('ods');
  const fontes = ler('fontes');
  const travessia = ler('travessia');
  const olhares = ler('olhares');
  const aulas = ler('aulas');
  const quartoAnoDados = ler('quarto-ano');
  const redeParana = ler('rede-parana');
  const leiturasCidades = ler('leituras-cidades');
  const eixosEscola = ler('eixos-escola');
  const municipios = ler('municipios');
  const festas = ler('festas');
  const mapaTurismoRaw = ler('mapa-turismo-2026');
  const mapaTurismoSet = new Set(mapaTurismoRaw.municipios || []);
  const terrOficiais = ler('territorios-oficiais').municipios;
  const nreMunicipios = ler('nre-municipios').municipios || {};
  const festasPorCidade = new Map();
  for (const f of festas) {
    if (!festasPorCidade.has(f.cidade)) festasPorCidade.set(f.cidade, []);
    festasPorCidade.get(f.cidade).push(f);
  }
  const MESES_NOMES = ['', 'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

  const fotoPrincipal = a => (a.fotoPrincipal ? fotos.get(a.fotoPrincipal) : undefined);
  const regiaoPorNumero = new Map(regioes.map(r => [r.eixoNumero, r]));
  const eixoEscolaPorNumero = new Map(eixosEscola.eixos.map(e => [e.numero, e]));
  const ibgePorNome = new Map(municipios.map(m => [m.nome, m.id]));
  const municipioPorNome = new Map(municipios.map(m => [m.nome, m]));

  // Índices pré-computados O(N) para eliminar scans O(N^2) no loop das 381 cidades
  const atrativosPorCidade = new Map();
  for (const a of atrativos) {
    let arr = atrativosPorCidade.get(a.cidade);
    if (!arr) { arr = []; atrativosPorCidade.set(a.cidade, arr); }
    arr.push(a);
  }
  const rotasPorCidade = new Map();
  for (const r of roteiros) {
    for (const cNome of r.cidades || []) {
      let arr = rotasPorCidade.get(cNome);
      if (!arr) { arr = []; rotasPorCidade.set(cNome, arr); }
      arr.push(r);
    }
  }
  const cidadesPorTerritorio = new Map();
  for (const c of redeParana.cidades) {
    let arr = cidadesPorTerritorio.get(c.territorio);
    if (!arr) { arr = []; cidadesPorTerritorio.set(c.territorio, arr); }
    arr.push(c);
  }
  for (const arr of cidadesPorTerritorio.values()) {
    arr.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }

  // 1. Hubs de Cidade (/cidade/<slug>/) — lugares + território SETU + eixo + roteiros + estudos universitários (não comercial)
  for (const cid of redeParana.cidades) {
    const slug = cidadeSlug(cid.nome);
    const reg = regiaoPorNumero.get(cid.eixo);
    const terrSlug = cidadeSlug(cid.territorio);
    const locaisCidade = atrativosPorCidade.get(cid.nome) || [];
    const locaisVisitaveis = locaisCidade.filter(a => !ehModoLeitura(a));
    const temVisita = locaisVisitaveis.length > 0;
    const rotasCidade = rotasPorCidade.get(cid.nome) || [];
    const estudos = eixosEscola.porCidade[cid.nome] || [];
    const estudosPublicaveis = estudos.filter(i => i.s === 'pronto' || i.s === 'restricao');
    const ibge = ibgePorNome.get(cid.nome);
    const capa = locaisCidade.map(fotoPrincipal).find(Boolean) || fotos.get('pg-buraco-padre-cach');
    const url = `${SITE_URL}/cidade/${slug}/`;
    const leituraCidade = leiturasCidades[cid.nome] || '';
    const textoLeitura = typeof leituraCidade === 'string' ? leituraCidade : leituraCidade?.texto || '';
    const leituraAprofundada = typeof leituraCidade === 'object' && leituraCidade?.leituraAprofundada ? leituraCidade.leituraAprofundada : '';
    const perguntaCidade = typeof leituraCidade === 'object' && leituraCidade?.pergunta ? leituraCidade.pergunta : '';
    const semLugar = locaisCidade.length === 0;
    const regional = ehCidadeRegional(cid);
    const qtdPesquisasProprias = estudosPublicaveis.filter(
      i => i.tipo === 'pesquisa' && i.escopo === 'municipio' && i.pertinencia !== 'coleta',
    ).length;
    const noMapaTurismo = mapaTurismoSet.has(cid.nome);
    const nreInfo = nreMunicipios[cid.nome] || null;
    const nreNomeLimpo = nreInfo?.nre ? String(nreInfo.nre).replace(/^NRE\s+/i, '').trim() : '';
    const contagemLinhas = new Map();
    for (const it of estudos) {
      if (it.linha) contagemLinhas.set(it.linha, (contagemLinhas.get(it.linha) || 0) + 1);
    }
    const linhasPrincipais = [...contagemLinhas.entries()]
      .map(([idLinha, qtd]) => ({ idLinha, nomeLinha: nomeLinhaTematica(idLinha, 'pt'), qtd }))
      .sort((a, b) => b.qtd - a.qtd || a.nomeLinha.localeCompare(b.nomeLinha, 'pt-BR'))
      .slice(0, 3);
    const lugarTurma = locaisCidade.find(a => !a.modoLeitura) || locaisCidade[0] || null;
    const selecaoTurma = selecionarPesquisaParaAula(estudosPublicaveis);
    const estudoTurma = selecaoTurma?.item || null;
    const rotuloEstudoTurma = selecaoTurma?.rotulo || '';
    const perguntaTurma = perguntaCidade || (eixoEscolaPorNumero.get(cid.eixo)?.perguntaNorteadora || '');
    const vizinhasTerritorio = (cidadesPorTerritorio.get(cid.territorio) || [])
      .filter(c => c.nome !== cid.nome);
    const descBase = regional
      ? `${cid.nome} (PR): o que as pesquisas sobre a região contam (${estudos.length} referências) no ${reg.nomeCurto}, território ${cid.territorio}.`
      : semLugar
        ? `O que estudar sobre ${cid.nome} (PR): ${estudos.length} referências no ${reg.nomeCurto}, território ${cid.territorio}.`
        : `O que ver e estudar em ${cid.nome} (PR): ${locaisCidade.length} ${locaisCidade.length === 1 ? 'lugar' : 'lugares'} no ${reg.nomeCurto}, território ${cid.territorio}${estudos.length ? ` e ${estudos.length} referências` : ''}.`;
    const desc = textoLeitura && textoLeitura.length >= 80
      ? `${cid.nome} (PR): ${textoLeitura}`
      : descBase;

    const papelLabel = regional
      ? 'Pesquisa regional'
      : temVisita
        ? 'Mapa e pesquisas'
        : locaisCidade.length > 0
          ? 'Leitura e pesquisas'
          : 'Entrada pelas pesquisas';

    const blocoLondrina = cid.nome === 'Londrina'
      ? `<section aria-label="Guias dedicados a Londrina">
          <h2>Explore Londrina em profundidade</h2>
          <p>Além das fichas estaduais abaixo, Londrina conta com dois projetos dedicados no ecossistema da NCS: o guia municipal completo e o passeio histórico ilustrado em três épocas. A base de estudos sobre Londrina fica no Te Amo Londrina; esta página mostra só as referências do acervo estadual.</p>
          <div class="hub-acoes">
            <a class="hub-btn" href="${IRMA_URL}/">Abrir Te Amo Londrina (121 lugares) ↗</a>
            <a class="hub-btn-sec" href="${L2D_URL}">Passear no Londrina 2D ↗</a>
          </div>
        </section>`
      : '';

    const estudosPendentes = estudos.filter(i => i.s !== 'pronto' && i.s !== 'restricao');
    const renderItemPub = (it) => `<li>
              <strong>${h(it.pt || nomeLinhaTematica(it.linha, 'pt'))}${it.tipo ? ` · ${h(rotuloTipoObra(it.tipo, 'pt'))}` : ''}${it.escopo === 'regiao' && it.recorte ? ` · recorte regional: ${h(it.recorte)}` : ''}${it.nc ? ' · Uso não comercial' : ''}${it.conf === 'claude' || it.conf === 'humano' ? ` · <span class="hub-conf-selo" data-conf="${h(it.conf)}">${h(rotuloConf(it.conf))}</span>` : ''}</strong>
              <span>${it.tx ? h(it.tx) + ' ' : ''}${h(it.cr)}${it.cu ? ' <em>Nota: ' + h(it.cu) + '</em>' : ''}${linkSeguro(it.u) ? ` <a href="${h(it.u)}" target="_blank" rel="noopener noreferrer">Consultar fonte ↗</a>` : ''}</span>
            </li>`;
    const renderItemPend = (it) => `<li>
              <strong>${h(it.pt || nomeLinhaTematica(it.linha, 'pt'))}${it.tipo ? ` · ${h(rotuloTipoObra(it.tipo, 'pt'))}` : ''} (${it.s === 'conferir' ? 'em conferência' : 'complementar'})${it.nc ? ' · Uso não comercial' : ''}</strong>
              <span>${h(it.cr)}${linkSeguro(it.u) ? ` <a href="${h(it.u)}" target="_blank" rel="noopener noreferrer">Referência ↗</a>` : ''}</span>
            </li>`;
    const extrasPub = estudosPublicaveis.slice(12);
    const extrasPend = estudosPendentes.slice(8);
    const totalOcultos = extrasPub.length + extrasPend.length;

    const blocoEstudos = estudos.length
      ? `<section aria-label="Acervo educativo de ${h(cid.nome)}">
          <h2>Acervo de referências e leitura escolar (${estudos.length} ${estudos.length === 1 ? 'referência' : 'referências'})</h2>
          <p>Seleção catalogada para uso exclusivamente educativo e não comercial, sem venda, anúncio ou patrocinador. Itens em conferência exibem apenas a referência bibliográfica até a conclusão da leitura.</p>
          <ul class="hub-lista">
            ${estudosPublicaveis.slice(0, 12).map(renderItemPub).join('')}
            ${estudosPendentes.slice(0, 8).map(renderItemPend).join('')}
          </ul>
          ${totalOcultos > 0 ? `<details class="hub-mais-refs" data-todas-referencias>
            <summary>Ver mais ${totalOcultos} ${totalOcultos === 1 ? 'referência' : 'referências'} de ${h(cid.nome)} (total: ${estudos.length})</summary>
            <ul class="hub-lista">
              ${extrasPub.map(renderItemPub).join('')}
              ${extrasPend.map(renderItemPend).join('')}
            </ul>
          </details>` : ''}
          <p class="hub-somente-tela"><a class="hub-btn-sec" href="${BASE}/escola/">Abrir módulo escolar e acervo estadual →</a></p>
        </section>`
      : '';

    const html = `<main id="edicao" class="hub-ncs">
      ${topoHub()}
      <header class="hub-cabeca">
        <span class="hub-selo">${h(papelLabel)} · ${h(reg.nomeCurto)} · ${h(cid.territorio)}</span>
        <h1>${h(cid.nome)}, Paraná</h1>
        <p class="hub-lead">${h(cid.nome)} integra o <a href="${BASE}/eixo/${h(reg.id)}/">${h(reg.nome)}</a>. ${semLugar ? `A cidade entra no atlas gratuito da NCS pelas pesquisas: são ${estudos.length} referências catalogadas e ainda nenhum lugar no mapa.` : !temVisita ? `${locaisCidade.length === 1 ? 'Há 1 registro em modo leitura' : `São ${locaisCidade.length} registros em modo leitura`}${estudos.length ? ` e ${estudos.length} referências catalogadas` : ''} no atlas gratuito da NCS (sem pontos de acesso livre no mapa).` : `${locaisCidade.length === 1 ? 'Há 1 lugar registrado' : `São ${locaisCidade.length} lugares registrados`} (${locaisVisitaveis.length} no mapa)${estudos.length ? ` e ${estudos.length} referências catalogadas` : ''} no atlas gratuito da NCS.`}</p>
        <p class="hub-aviso" data-territorio-oficial><strong>Território turístico:</strong> <a href="${BASE}/territorio/${h(terrSlug)}/">${h(cid.territorio)}</a> (Secretaria de Turismo do Paraná, Decreto Estadual nº 10.256/2025).${nreNomeLimpo ? ` <span data-nre-cidade><strong>Núcleo Regional de Educação (NRE):</strong> ${linkSeguro(nreInfo?.url) ? `<a href="${h(nreInfo.url)}" target="_blank" rel="noopener noreferrer">NRE ${h(nreNomeLimpo)} ↗</a>` : `NRE ${h(nreNomeLimpo)}`} (SEED-PR).</span>` : ''}${noMapaTurismo ? ` <strong data-mapa-turismo>Integra o Mapa do Turismo Brasileiro 2026</strong> (<a href="https://www.mapa.turismo.gov.br/" target="_blank" rel="noopener noreferrer">Ministério do Turismo ↗</a>, conferido em 15/12/2026).` : ''}</p>
        <div class="hub-acoes">
          ${ibge ? `<a class="hub-btn" href="${BASE}/?cidade=${ibge}">Abrir ${h(cid.nome)} ${temVisita ? 'no mapa' : 'no atlas'}</a>` : `<a class="hub-btn" href="${BASE}/?mapa=1">Abrir mapa do Paraná</a>`}
          <a class="hub-btn-sec" href="${BASE}/bussola/${h(slug)}/">Bússola saindo de ${h(cid.nome)}</a>
          <a class="hub-btn-sec" href="${BASE}/eixo/${h(reg.id)}/">Ver ${h(reg.nomeCurto)}</a>
          <button type="button" class="hub-btn-sec" data-imprimir-cidade>Imprimir ou salvar PDF</button>
          <a class="hub-btn-sec" data-sugerir-correcao href="${h(urlSugerirCorrecaoCidade(cid.nome))}">Sugerir correção</a>
        </div>
      </header>
      ${blocoLondrina}
      ${leituraCidade || regional ? `<section aria-label="${h(tituloSecaoPesquisas(cid.nome, regional))}">
        <h2>${h(tituloSecaoPesquisas(cid.nome, regional))}</h2>
        ${regional ? `<p class="hub-aviso" role="note" data-aviso-regional>${h(avisoSegundoNivelTexto(cid.nome, qtdPesquisasProprias))} Se você conhece uma pesquisa sobre ${h(cid.nome)}, <a href="${h(urlSugerirPesquisaCidade(cid.nome))}">conte para a gente</a>.</p>` : ''}
        ${textoLeitura ? `<p>${h(textoLeitura)}</p>` : ''}
        ${renderSecaoLeituraAprofundada(leituraAprofundada, 'pt', h)}
      </section>` : ''}
      ${linhasPrincipais.length ? `<section data-linhas-tematicas aria-label="Linhas temáticas nas pesquisas de ${h(cid.nome)}">
        <h2>Linhas temáticas em destaque</h2>
        <div class="hub-links-conteudo">
          ${linhasPrincipais.map(({ nomeLinha, qtd }) => `<a href="${BASE}/eixo/${h(reg.id)}/">${h(nomeLinha)} (${qtd})</a>`).join('')}
        </div>
      </section>` : ''}
      ${(perguntaTurma || lugarTurma || estudoTurma) ? `<section data-para-levar-turma aria-label="Para levar a turma em ${h(cid.nome)}">
        <h2>Para levar a turma</h2>
        <ul class="hub-lista">
          ${lugarTurma ? `<li><strong>Lugar em destaque</strong><span><a href="${BASE}/lugar/${h(lugarTurma.id)}/">${h(lugarTurma.nome)}</a>${lugarTurma.modoLeitura ? ' (somente leitura e pesquisa)' : ''}</span></li>` : ''}
          ${estudoTurma ? `<li data-estudo-turma data-estudo-turma-tipo="${h(estudoTurma.tipo || '')}"${linkSeguro(estudoTurma.u) ? ` data-estudo-turma-url="${h(estudoTurma.u)}"` : ''}><strong>${h(rotuloEstudoTurma)}</strong><span>${h(estudoTurma.cr)}${linkSeguro(estudoTurma.u) ? ` <a href="${h(estudoTurma.u)}" target="_blank" rel="noopener noreferrer">Consultar fonte ↗</a>` : ''}</span></li>` : ''}
          ${perguntaTurma ? `<li><strong>Pergunta de estudo</strong><span>${h(perguntaTurma)}</span></li>` : ''}
        </ul>
      </section>` : ''}
      ${semLugar ? '' : `<section aria-label="Lugares em ${h(cid.nome)}">
        <h2>Lugares em ${h(cid.nome)} (${locaisCidade.length})</h2>
        <div class="hub-grid">${locaisCidade.map(a => cardLugar(a, fotoPrincipal(a), h)).join('')}</div>
      </section>`}
      ${rotasCidade.length ? `<section aria-label="Roteiros que passam por ${h(cid.nome)}">
        <h2>Passeios e roteiros com ${h(cid.nome)}</h2>
        <ul class="hub-lista">
          ${rotasCidade.map(r => `<li><a href="${BASE}/passeios/${h(r.id)}/">${h(r.nome)}</a><span>${h(r.subtitulo)} · ${r.paradas.length} ${r.somenteLeitura ? 'leituras' : 'paradas'} · ${h(r.duracao)}</span></li>`).join('')}
        </ul>
      </section>` : ''}
      ${(() => {
        const fc = festasPorCidade.get(cid.nome) || [];
        if (!fc.length) return '';
        return `<section data-festas-cidade aria-label="Festas da cidade em ${h(cid.nome)}">
        <h2>Festas da cidade (${fc.length})</h2>
        <p>Festas fixas anuais com fonte oficial. Confira a data deste ano no site da prefeitura ou no <a href="https://www.turismo.pr.gov.br/calendario-eventos" target="_blank" rel="noopener noreferrer">calendário oficial da Secretaria de Turismo do Paraná ↗</a>.</p>
        <ul class="hub-lista">
          ${fc.map(f => `<li><strong>${h(f.mes ? MESES_NOMES[f.mes] : 'Anual')} · ${h(f.nome)}</strong><span>${h(f.oQueCelebra)}${linkSeguro(f.fonte?.url) ? ` <a href="${h(f.fonte.url)}" target="_blank" rel="noopener noreferrer">${h(f.fonte.label)} ↗</a>` : ''}${linkSeguro(f.pesquisa?.u) ? ` · <a href="${h(f.pesquisa.u)}" target="_blank" rel="noopener noreferrer">Pesquisa: ${h(f.pesquisa.cr)} ↗</a>` : ''}${f.aviso ? `<span class="hub-festa-aviso">${h(f.aviso)}</span>` : ''}</span></li>`).join('')}
        </ul>
        <p class="hub-somente-tela"><a class="hub-btn-sec" href="${BASE}/festas/">Ver calendário estadual completo de festas →</a></p>
      </section>`;
      })()}
      ${blocoEstudos}
      ${vizinhasTerritorio.length ? `<section class="hub-somente-tela" aria-label="Outras cidades no território ${h(cid.territorio)}">
        <h2>Outras cidades em ${h(cid.territorio)}</h2>
        <div class="hub-rodape-links">
          ${vizinhasTerritorio.slice(0, 16).map(v => `<a href="${BASE}/cidade/${h(cidadeSlug(v.nome))}/">${h(v.nome)}</a>`).join('')}
          <a href="${BASE}/territorio/${h(terrSlug)}/">Ver todo o território →</a>
        </div>
      </section>` : ''}
      <section class="hub-impressao-rodape" data-qr-cidade aria-label="Versão para impressão e código QR">
        ${!perguntaTurma && perguntaCidade ? `<p class="hub-aviso"><strong>Pergunta de estudo para a turma:</strong> ${h(perguntaCidade)}</p>` : ''}
        ${temVisita ? `<div class="hub-mapa-print" data-mapa-cidade>${mapaRotaSvg(locaisCidade, { titulo: cid.nome, somenteLeitura: false, desenharLinha: false })}</div>` : ''}
        <div class="hub-qr-bloco">
          <div>
            <strong>Te Amo Paraná · ${h(cid.nome)}</strong><br />
            <span>${h(url.slice(8))}</span><br />
            <span>Atualizado em ${h(dataBuildBr)} · Confirme horários e condições de acesso antes de ir.</span>
          </div>
          <div class="hub-qr-svg" role="img" aria-label="Código QR para abrir ${h(cid.nome)} no Te Amo Paraná">${renderSVG(url, { border: 4 })}</div>
        </div>
      </section>
      ${rodapeInstitucionalHtml()}
    </main>`;

    const jsonLd = jsonLdCidade({
      cid,
      reg,
      desc,
      url,
      locaisCidade,
    });
    await publicar('cidade', slug, 'Cidades  /  Paraná', tituloSeoCidade(cid.nome, regional, semLugar), desc, `${cid.territorio}`, capa, {
      html,
      estilo,
      jsonLd,
      chamada: cid.nome,
    });
  }

  // 2. 9 Hubs de Eixo Territorial (/eixo/<regiaoId>/)
  for (const r of regioes) {
    const locaisEixo = atrativos.filter(a => a.regiao === r.id);
    const cidadesEixo = redeParana.cidades.filter(c => c.eixo === r.eixoNumero);
    const cidadesSequenciaLeitura = [...cidadesEixo].sort((a, b) => {
      const ma = municipioPorNome.get(a.nome);
      const mb = municipioPorNome.get(b.nome);
      const la = Array.isArray(ma?.centro) ? ma.centro[0] : 0;
      const lb = Array.isArray(mb?.centro) ? mb.centro[0] : 0;
      return lb - la || a.nome.localeCompare(b.nome, 'pt-BR');
    });
    const semMapaEixo = cidadesSequenciaLeitura.filter(c => !c.noMapa);
    const seq = eixoEscolaPorNumero.get(r.eixoNumero);
    const rotasEixo = (seq?.rotasIds || []).map(id => roteiros.find(x => x.id === id)).filter(Boolean);
    const recortesEixo = Object.entries(eixosEscola.porRecorte || {}).filter(([, rec]) => rec?.eixo === r.eixoNumero);
    const capa = locaisEixo.map(fotoPrincipal).find(Boolean) || fotos.get('pg-buraco-padre-cach');
    const url = `${SITE_URL}/eixo/${r.id}/`;
    const desc = `${r.resumo} Reúne ${locaisEixo.length} lugares em ${cidadesEixo.length} cidades do Paraná com sequência didática gratuita da NCS.`;

    const html = `<main id="edicao" class="hub-ncs">
      ${topoHub()}
      <header class="hub-cabeca">
        <span class="hub-selo">Eixo ${r.eixoNumero}${r.modoLeitura ? ' · Modo leitura' : ''} · ${cidadesEixo.length} cidades · ${locaisEixo.length} lugares</span>
        <h1>${h(r.nome)}</h1>
        <p class="hub-lead">${h(r.resumo)}</p>
        <div class="hub-acoes">
          <a class="hub-btn" href="${BASE}/?regiao=${h(r.id)}">Ver eixo no mapa</a>
          <a class="hub-btn-sec" href="${BASE}/escola/">Sequências didáticas dos 9 eixos</a>
        </div>
      </header>
      ${seq ? `<section data-sequencia-didatica aria-label="Pergunta norteadora e sequência didática">
        <h2>Em aula: pergunta norteadora e sequência didática</h2>
        <p><strong>${h(seq.perguntaNorteadora)}</strong></p>
        <p>${h(seq.leisTransversais)}</p>
        ${seq.fundamental?.passos?.length ? `<details open class="hub-seq-nivel">
          <summary><strong>Ensino Fundamental</strong> — ${h(seq.fundamental.publico)}</summary>
          <ol class="hub-lista">
            ${seq.fundamental.passos.map(p => `<li><strong>${h(p.etapa)}</strong><span>${h(p.texto)}</span></li>`).join('')}
          </ol>
        </details>` : ''}
        ${seq.medio?.passos?.length ? `<details class="hub-seq-nivel">
          <summary><strong>Ensino Médio</strong> — ${h(seq.medio.publico)}</summary>
          <ol class="hub-lista">
            ${seq.medio.passos.map(p => `<li><strong>${h(p.etapa)}</strong><span>${h(p.texto)}</span></li>`).join('')}
          </ol>
        </details>` : ''}
      </section>` : ''}
      ${recortesEixo.length ? recortesEixo.map(([nomeRec, rec]) => `<section data-recorte-regional aria-label="Estudos de recorte regional: ${h(nomeRec)}">
        <h2>Estudos de recorte regional — ${h(nomeRec)} (${(rec.itens || []).length})</h2>
        <p>Referências supramunicipais organizadas à parte dos vínculos por cidade${rec.cidadesCitadas?.length ? ` (citam: ${h(rec.cidadesCitadas.join(', '))})` : ''}.</p>
        <ul class="hub-lista">
          ${(rec.itens || []).map(it => `<li>
            <strong>${h(it.pt || nomeLinhaTematica(it.linha, 'pt'))}${it.tipo ? ` · ${h(rotuloTipoObra(it.tipo, 'pt'))}` : ''}${it.s !== 'pronto' ? ` (${it.s === 'conferir' ? 'em conferência' : 'complementar'})` : ''}${it.nc ? ' · Uso não comercial' : ''}</strong>
            <span>${it.s === 'pronto' && it.tx ? h(it.tx) + ' ' : ''}${h(it.cr)}${linkSeguro(it.u) ? ` <a href="${h(it.u)}" target="_blank" rel="noopener noreferrer">Consultar fonte ↗</a>` : ''}</span>
          </li>`).join('')}
        </ul>
      </section>`).join('') : ''}
      <section aria-label="Cidades do eixo">
        <h2>Cidades deste eixo (${cidadesEixo.length})</h2>
        <div class="hub-links-conteudo">
          ${cidadesEixo.map(c => `<a href="${BASE}/cidade/${h(cidadeSlug(c.nome))}/">${h(c.nome)}</a>`).join('')}
        </div>
      </section>
      <section data-sequencia-leitura aria-label="Sequência geográfica de leitura do eixo">
        <h2>Sequência de leitura do eixo (leste → oeste${semMapaEixo.length ? `, incluindo ${semMapaEixo.length} cidades de entrada pelas pesquisas` : ''})</h2>
        <p>Percurso de leitura escolar ordenado geograficamente por todas as cidades deste eixo — sem exigir visita presencial nem criar pontos no mapa para temas sensíveis.${cidadesSequenciaLeitura.some(ehCidadeRegional) ? ` ${h(DEFINICAO_PESQUISA_REGIONAL)}` : ''}</p>
        <ol class="hub-lista">
          ${cidadesSequenciaLeitura.map((c, idx) => `<li><a href="${BASE}/cidade/${h(cidadeSlug(c.nome))}/">${String(idx + 1).padStart(2, '0')} · ${h(c.nome)}</a><span>${ehCidadeRegional(c) ? 'Pesquisa regional' : c.noMapa ? 'Mapa e pesquisas' : 'Somente leitura (entrada pelas pesquisas)'} · ${h(c.territorio)}</span></li>`).join('')}
        </ol>
      </section>
      ${rotasEixo.length ? `<section aria-label="Roteiros do eixo">
        <h2>Roteiros do eixo</h2>
        <ul class="hub-lista">
          ${rotasEixo.map(rt => `<li><a href="${BASE}/passeios/${h(rt.id)}/">${h(rt.nome)}</a><span>${h(rt.subtitulo)} · ${rt.paradas.length} ${rt.somenteLeitura ? 'leituras' : 'paradas'}</span></li>`).join('')}
        </ul>
      </section>` : ''}
      <section aria-label="Lugares do eixo">
        <h2>Lugares mapeados (${locaisEixo.length})</h2>
        <div class="hub-grid">${locaisEixo.map(a => cardLugar(a, fotoPrincipal(a), h)).join('')}</div>
      </section>
      <section class="hub-somente-tela" aria-label="Outros eixos do Paraná">
        <h2>Os 9 eixos do Paraná</h2>
        <div class="hub-rodape-links">${regioes.filter(x => x.id !== r.id).map(x => `<a href="${BASE}/eixo/${h(x.id)}/">${h(x.nomeCurto)}</a>`).join('')}</div>
      </section>
      ${rodapeInstitucionalHtml()}
    </main>`;

    const jsonLd = jsonLdColecao({
      titulo: r.nomeCurto,
      descricao: desc,
      url,
      secaoPai: ['Lugares', `${SITE_URL}/lugares/`],
      itens: locaisEixo.map(a => ({ nome: a.nome, url: `${SITE_URL}/lugar/${a.id}/` })),
    });
    await publicar('eixo', r.id, 'Eixos  /  Paraná', `${r.nomeCurto} no Paraná`, desc, `${cidadesEixo.length} cidades · ${locaisEixo.length} lugares`, capa, {
      html,
      estilo,
      jsonLd,
      chamada: r.nomeCurto,
    });
  }

  // 3. 18 Hubs de Território Turístico Oficial SETU (/territorio/<slug>/)
  for (const t of redeParana.territorios) {
    const slug = cidadeSlug(t.nome);
    const cidadesSet = new Set(t.cidadesDaRede);
    const locaisTerr = atrativos.filter(a => cidadesSet.has(a.cidade));
    const capa = locaisTerr.map(fotoPrincipal).find(Boolean) || fotos.get('pg-buraco-padre-cach');
    const url = `${SITE_URL}/territorio/${slug}/`;
    const desc = `Território turístico ${t.nome} (${redeParana.fonteTerritorios.norma}): ${t.municipiosNaPagina} municípios na página oficial da SETU, com ${t.cidadesDaRede.length} cidades e ${locaisTerr.length} lugares no atlas.`;

    const html = `<main id="edicao" class="hub-ncs">
      ${topoHub()}
      <header class="hub-cabeca">
        <span class="hub-selo">Território Turístico do Paraná · ${h(redeParana.fonteTerritorios.norma)}</span>
        <h1>${h(t.nome)}</h1>
        <p class="hub-lead">Um dos 18 territórios listados na página oficial <a href="${h(redeParana.fonteTerritorios.url)}" target="_blank" rel="noopener noreferrer">${h(redeParana.fonteTerritorios.titulo)} ↗</a>, reunindo ${t.municipiosNaPagina} municípios na fonte estadual e ${t.cidadesDaRede.length} ${t.cidadesDaRede.length === 1 ? 'cidade mapeada' : 'cidades mapeadas'} nesta rede.${t.situacao ? ` Nota da fonte: ${h(t.situacao)}.` : ''}</p>
        <div class="hub-acoes">
          <a class="hub-btn" href="${BASE}/lugares/">Ver todos os ${atrativos.length} lugares</a>
          <a class="hub-btn-sec" href="${BASE}/sobre/">Fontes e recorte territorial</a>
        </div>
      </header>
      <section aria-label="Cidades da rede neste território">
        <h2>Cidades da rede em ${h(t.nome)} (${t.cidadesDaRede.length})</h2>
        <div class="hub-links-conteudo">
          ${t.cidadesDaRede.map(nome => `<a href="${BASE}/cidade/${h(cidadeSlug(nome))}/">${h(nome)}</a>`).join('')}
        </div>
      </section>
      <section aria-label="Lugares mapeados no território">
        <h2>Lugares mapeados (${locaisTerr.length})</h2>
        <div class="hub-grid">${locaisTerr.map(a => cardLugar(a, fotoPrincipal(a), h)).join('')}</div>
      </section>
      <section class="hub-somente-tela" aria-label="Os 18 territórios turísticos do Paraná">
        <h2>Outros territórios turísticos do Paraná</h2>
        <div class="hub-rodape-links">${redeParana.territorios.filter(x => x.nome !== t.nome).map(x => `<a href="${BASE}/territorio/${h(cidadeSlug(x.nome))}/">${h(x.nome)}</a>`).join('')}</div>
      </section>
      ${rodapeInstitucionalHtml()}
    </main>`;

    const jsonLd = jsonLdColecao({
      titulo: `Território ${t.nome}`,
      descricao: desc,
      url,
      secaoPai: ['Lugares', `${SITE_URL}/lugares/`],
      itens: locaisTerr.map(a => ({ nome: a.nome, url: `${SITE_URL}/lugar/${a.id}/` })),
    });
    await publicar('territorio', slug, 'Territórios  /  Paraná', `${t.nome}: turismo no Paraná`, desc, `${t.municipiosNaPagina} municípios (SETU)`, capa, {
      html,
      estilo,
      jsonLd,
      chamada: t.nome,
    });
  }

  // 4. Hub /escola/ (9 sequências BNCC, 10 aulas com fotos, 5 cadernos 4º ano, acervo de estudos, PDFs)
  {
    const url = `${SITE_URL}/escola/`;
    const capa = fotos.get('cwb-passeio-1900') || fotos.get('pg-buraco-padre-cach');
    const totalObras = eixosEscola.resumoContagens.obras;
    const totalVinculos = eixosEscola.resumoContagens.vinculos;
    const totalPesquisas = eixosEscola.resumoContagens.porTipo?.pesquisa ?? 0;
    const totalObrasBr = totalObras.toLocaleString('pt-BR');
    const totalVinculosBr = totalVinculos.toLocaleString('pt-BR');
    const totalPesquisasBr = totalPesquisas.toLocaleString('pt-BR');
    const desc = `Materiais gratuitos para escolas do Paraná (ODS 4): 9 sequências didáticas, 10 aulas com fotos, 5 folhas do 4º ano, PDFs imprimíveis e ${totalObras} referências (${totalPesquisas} pesquisas e outras fontes públicas).`;

    const html = `<main id="edicao" class="hub-ncs">
      ${topoHub()}
      <header class="hub-cabeca">
        <span class="hub-selo">Educação Pública · ODS 4 · Uso Não Comercial</span>
        <h1>Para a escola: o Paraná em aula</h1>
        <p class="hub-lead">Sequências didáticas dos 9 eixos, 10 aulas com fotografias em licença aberta, 5 folhas do Caderno do 4º Ano e ${totalObrasBr} referências (${totalPesquisasBr} pesquisas acadêmicas e científicas, além de IBGE, INPI, órgãos públicos, normas e imprensa; ${totalVinculosBr} vínculos por cidade) organizadas por município — sem cadastro, sem anúncios e sem exposição de estudantes (LGPD e ECA).</p>
        <div class="hub-acoes">
          <a class="hub-btn" href="${BASE}/?escola=1">Abrir módulo interativo escolar</a>
          <a class="hub-btn-sec" href="${BASE}/aulas-com-fotos.pdf" download>Baixar caderno de aulas (PDF)</a>
          <a class="hub-btn-sec" href="${BASE}/quarto-ano.pdf" download>Baixar 4º ano (PDF)</a>
        </div>
      </header>
      <section aria-label="Dez aulas com fotografias">
        <h2>10 aulas com fotografias (Fundamental e Médio)</h2>
        <div class="hub-grid">
          ${aulas.map(a => {
            const f = fotos.get(a.fotos[0]);
            return `<article class="hub-card">
              ${f ? `<img loading="lazy" decoding="async" src="${BASE}/${h(f.arquivo)}" alt="${h(altFoto(f, lugares.get(f.espaco)))}" width="${f.largura}" height="${f.altura}" />` : ''}
              <small>${h(a.tema)}</small>
              <h3>${h(a.titulo)}</h3>
              <p>${h(a.contexto)}</p>
              <a class="hub-card-link" href="${BASE}/aula/${h(a.id)}/">Abrir aula completa →</a>
            </article>`;
          }).join('')}
        </div>
      </section>
      <section aria-label="Caderno do 4º ano">
        <h2>Caderno do 4º ano — 5 atividades imprimíveis</h2>
        <ul class="hub-lista">
          ${quartoAnoDados.map(q => `<li><a href="${BASE}/quarto-ano/${h(q.slug)}/">${h(q.titulo)}</a><span>${h(q.tema)} · ${h(q.texto)}</span></li>`).join('')}
        </ul>
      </section>
      <section aria-label="Sequências didáticas dos 9 eixos">
        <h2>Sequências didáticas nos 9 eixos territoriais</h2>
        <ul class="hub-lista">
          ${eixosEscola.eixos.map(e => `<li><a href="${BASE}/eixo/${h(e.regiaoId)}/">${h(e.nome)}</a><span><strong>Pergunta norteadora:</strong> ${h(e.perguntaNorteadora)} · ${h(e.leisTransversais)}</span></li>`).join('')}
        </ul>
      </section>
      <section aria-label="${eixosEscola.linhasTematicas.length} linhas temáticas canônicas">
        <h2>${eixosEscola.linhasTematicas.length} linhas temáticas canônicas (incluindo Leis 10.639/2003 e 11.645/2008)</h2>
        <ul class="hub-lista">
          ${eixosEscola.linhasTematicas.map(l => `<li><strong>${h(l.nome)}</strong><span>${h(l.pergunta)} ${h(l.nota)}</span></li>`).join('')}
        </ul>
      </section>
      <section aria-label="Regras éticas de publicação">
        <h2>Regras de publicação, LGPD e proteção de comunidades</h2>
        <ul class="hub-lista">
          ${eixosEscola.regrasPublicacao.map(regra => `<li><span>${h(regra)}</span></li>`).join('')}
        </ul>
      </section>
      <section data-turismo-na-escola aria-label="Material complementar público estadual">
        <h2>Material complementar: Turismo na Escola (SETU-PR)</h2>
        <p>Professoras e professores da rede estadual podem usar as fichas municipais, as 10 aulas com fotografias e as referências do Te Amo Paraná em complemento ao programa oficial <strong>Turismo na Escola</strong>, instituído pelo Decreto Estadual nº 12.550/2026 pela Secretaria do Turismo do Paraná (SETU), que oferece Caderno do Professor, Cartilha do Aluno e curso online gratuito na Escola de Gestão (<a href="https://www.ead.pr.gov.br/course/view.php?id=3203" target="_blank" rel="noopener noreferrer">Curso Turismo na Escola — Escola de Gestão PR ↗</a>). O Te Amo Paraná é um atlas independente e gratuito mantido pela NCS, sem vínculo formal ou institucional com a SETU.</p>
      </section>
      <section aria-label="${totalObras} referências por cidade">
        <h2>Explorar o acervo por cidade (${h(resumoCidadesRedeTexto(redeParana.resumo))})</h2>
        <p>${h(DEFINICAO_PESQUISA_REGIONAL)}</p>
        <div class="hub-rodape-links">
          ${redeParana.cidades.map(c => `<a href="${BASE}/cidade/${h(cidadeSlug(c.nome))}/">${h(c.nome)}${ehCidadeRegional(c) ? ' (pesquisa regional)' : ''}${c.trabalhos ? ` (${c.trabalhos})` : ''}${c.nome === 'Londrina' ? ' · acervo completo no Te Amo Londrina' : ''}</a>`).join('')}
        </div>
      </section>
      ${rodapeInstitucionalHtml()}
    </main>`;

    const jsonLd = jsonLdPaginaSimples({
      titulo: 'Para a Escola — O Paraná em Aula',
      descricao: desc,
      url,
      tipo: 'LearningResource',
    });
    await publicar('escola', '', 'Educação  /  ODS 4', 'Para a escola: o Paraná em aula', desc, `ODS 4 · 9 eixos · ${totalObras} obras`, capa, {
      html,
      estilo,
      jsonLd,
      chamada: 'O Paraná em aula',
    });
  }

  // 4b. Hub /festas/ — Calendário anual de festas fixas por mês, filtrável por eixo e território (Frente 06)
  {
    const url = `${SITE_URL}/festas/`;
    const capa = fotos.get('pgu-centro-historico-foto') || fotos.get('pg-buraco-padre-cach');
    const redePorNome = new Map(redeParana.cidades.map(c => [c.nome, c]));
    const cidadesComFesta = new Set(festas.map(f => f.cidade)).size;
    const desc = `Calendário anual de ${festas.length} festas fixas em ${cidadesComFesta} cidades do Paraná, com fonte oficial e filtros por mês, eixo e território turístico.`;
    const normBusca = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

    const gruposMes = [
      ...Array.from({ length: 12 }, (_, i) => ({ chave: String(i + 1), titulo: MESES_NOMES[i + 1], itens: festas.filter(f => f.mes === i + 1) })),
      { chave: '0', titulo: 'Anuais — confirmar mês na fonte oficial', itens: festas.filter(f => !f.mes) },
    ].filter(g => g.itens.length > 0);

    const html = `<main id="edicao" class="hub-ncs" data-festas>
      ${topoHub()}
      <header class="hub-cabeca">
        <span class="hub-selo">Calendário Anual · ${festas.length} festas fixas · ${cidadesComFesta} cidades</span>
        <h1>Festas fixas do Paraná por mês e cidade</h1>
        <p class="hub-lead">Registro de celebrações anuais com fonte oficial para apoiar o planejamento escolar e cultural. O Te Amo Paraná não é agenda comercial de eventos: confirme sempre datas exatas de cada edição no site da prefeitura ou no <a href="https://www.turismo.pr.gov.br/calendario-eventos" target="_blank" rel="noopener noreferrer">calendário da Secretaria de Turismo do Paraná ↗</a>.</p>
      </header>
      <section aria-label="Filtrar festas por busca, mês, eixo e território">
        <form class="hub-filtros">
          <label>Buscar festa ou cidade
            <input type="search" data-festas-busca placeholder="Ex.: tainha, carneiro, Lapa, Colombo..." />
          </label>
          <label>Mês habitual
            <select data-festas-mes>
              <option value="">Todos os meses</option>
              ${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}">${MESES_NOMES[i + 1]}</option>`).join('')}
              <option value="0">Mês a confirmar na fonte</option>
            </select>
          </label>
          <label>Eixo territorial
            <select data-festas-eixo>
              <option value="">Todos os eixos</option>
              ${regioes.map(r => `<option value="${r.eixoNumero}">${h(r.nomeCurto)}</option>`).join('')}
            </select>
          </label>
          <label>Território turístico (SETU)
            <select data-festas-territorio>
              <option value="">Todos os territórios</option>
              ${redeParana.territorios.map(t => `<option value="${h(t.nome)}">${h(t.nome)}</option>`).join('')}
            </select>
          </label>
          <div class="hub-filtros-rodape">
            <span data-festas-status role="status" aria-live="polite">${festas.length} festas fixas registradas no Paraná.</span>
            <button type="button" class="hub-btn-sec" data-festas-limpar>Limpar filtros</button>
          </div>
        </form>
      </section>
      ${gruposMes.map(g => `<section data-festa-grupo aria-label="Festas em ${h(g.titulo)}">
        <h2>${h(g.titulo)} (${g.itens.length})</h2>
        <ul class="hub-lista">
          ${g.itens.map(f => {
            const cidRede = redePorNome.get(f.cidade);
            const terr = cidRede?.territorio || terrOficiais[f.cidade] || '';
            const eixoNum = cidRede?.eixo || f.eixo || '';
            const cidLink = cidRede ? `<a href="${BASE}/cidade/${h(cidadeSlug(f.cidade))}/">${h(f.cidade)}</a>` : h(f.cidade);
            const buscaTxt = normBusca(`${f.nome} ${f.cidade} ${terr} ${f.linha} ${f.oQueCelebra}`);
            return `<li id="${h(f.id)}" data-festa-card data-mes="${f.mes || 0}" data-eixo="${eixoNum}" data-territorio="${h(terr)}" data-busca="${h(buscaTxt)}">
              <strong>${h(f.nome)} — ${cidLink}${terr ? ` · ${h(terr)}` : ''}</strong>
              <span>${h(f.periodo)} · <em>${h(f.linha)}</em>. ${h(f.oQueCelebra)} Confira a data deste ano na fonte oficial: <a href="${h(f.fonte.url)}" target="_blank" rel="noopener noreferrer">${h(f.fonte.label)} ↗</a>.${f.pesquisa?.u ? ` <a href="${h(f.pesquisa.u)}" target="_blank" rel="noopener noreferrer">Pesquisa: ${h(f.pesquisa.cr)} ↗</a>` : ''}${f.aviso ? `<span class="hub-festa-aviso">${h(f.aviso)}</span>` : ''}</span>
            </li>`;
          }).join('')}
        </ul>
      </section>`).join('')}
      ${rodapeInstitucionalHtml()}
    </main>`;

    const jsonLd = jsonLdColecao({
      titulo: 'Festas fixas do Paraná',
      descricao: desc,
      url,
      itens: festas.slice(0, 80).map(f => ({ nome: `${f.nome} (${f.cidade})`, url: `${url}#${f.id}` })),
    });
    await publicar('festas', '', 'Calendário Cultural  /  Paraná', 'Festas fixas do Paraná por cidade e mês', desc, `${festas.length} festas · ${cidadesComFesta} cidades`, capa, {
      html,
      estilo,
      jsonLd,
      chamada: 'Festas do Paraná',
    });
  }

  // 5. Hub /agenda-2030/ (7 ODS: 4, 8, 10, 11, 12, 15 e 17)
  {
    const url = `${SITE_URL}/agenda-2030/`;
    const capa = fotos.get('foz-cataratas-garganta') || fotos.get('pg-buraco-padre-cach');
    const desc = `Agenda 2030 no Te Amo Paraná (7 ODS): ${atrativos.length} lugares, ${redeParana.resumo.cidades} cidades com pesquisa própria e ${redeParana.resumo.cidadesRegionais || 0} cobertas por estudos regionais no acervo.`;

    const html = `<main id="edicao" class="hub-ncs">
      ${topoHub()}
      <header class="hub-cabeca">
        <span class="hub-selo">Agenda 2030 da ONU · Relato de impacto da NCS</span>
        <h1>Agenda 2030 no Paraná</h1>
        <p class="hub-lead">Cada eixo territorial, ficha histórica e atividade escolar do Te Amo Paraná liga educação pública de qualidade, patrimônio, economia criativa e biodiversidade, em um projeto gratuito e sem fins lucrativos.</p>
        <div class="hub-acoes">
          <a class="hub-btn" href="${NCS_URL}agenda-2030">Agenda 2030 no portal da NCS ↗</a>
          <a class="hub-btn-sec" href="${NCS_URL}relato-de-impacto">Relato público de impacto ↗</a>
        </div>
      </header>
      <section aria-label="Objetivos de Desenvolvimento Sustentável">
        <h2>7 ODS estruturantes do atlas</h2>
        <div class="hub-grid">
          ${ods.map(o => {
            const relacionados = atrativos.filter(a => a.ods.includes(o.codigo));
            const notaQtd = o.codigo === 'ODS17'
              ? `Cessão gratuita Simprax → NCS; rede de ${resumoCidadesRedeTexto(redeParana.resumo)}, sem vínculo formal com órgãos públicos`
              : `${relacionados.length} lugares mapeados no Paraná`;
            return `<article class="hub-card" id="ods-${o.numero}" style="--card-cor:${h(o.cor)}">
              <span class="hub-ods-badge" style="background:${h(o.cor)}">ODS ${o.numero}</span>
              <h3>${h(o.titulo)}</h3>
              <small>${h(o.metaTurismo)} <a href="https://brasil.un.org/pt-br/sdgs/${o.numero}" rel="noopener">Ver na ONU Brasil ↗</a></small>
              <p>${h(o.descricaoCurta)}</p>
              <p><strong>${h(notaQtd)}</strong></p>
              ${relacionados.length ? `<a class="hub-card-link" href="${BASE}/lugar/${h(relacionados[0].id)}/">Exemplo: ${h(relacionados[0].nomeCurto)} (${h(relacionados[0].cidade)}) →</a>` : `<a class="hub-card-link" href="${BASE}/sobre/">Ver governança aberta →</a>`}
            </article>`;
          }).join('')}
        </div>
      </section>
      ${rodapeInstitucionalHtml()}
    </main>`;

    const jsonLd = jsonLdPaginaSimples({
      titulo: 'Agenda 2030 no Paraná — ODS e Relato de Impacto da NCS',
      descricao: desc,
      url,
    });
    await publicar('agenda-2030', '', 'Agenda 2030  /  NCS', 'Agenda 2030 no Paraná', desc, 'ODS 4, 8, 10, 11, 12, 15 e 17', capa, {
      html,
      estilo,
      jsonLd,
    });
  }

  // 6. Hub /sobre/
  {
    const url = `${SITE_URL}/sobre/`;
    const capa = fotos.get('pgu-centro-historico-foto') || fotos.get('pg-buraco-padre-cach');
    const cidadesMapaAtrativos = new Set(atrativos.map((a) => a.cidade)).size;
    const desc = `Te Amo Paraná (Simprax → NCS): ${atrativos.length} lugares em ${cidadesMapaAtrativos} cidades no mapa, rede de ${resumoCidadesRedeTexto(redeParana.resumo)}.`;
    const todosVinculosSobre = [
      ...Object.values(eixosEscola.porCidade || {}).flat(),
      ...Object.values(eixosEscola.porRecorte || {}).flatMap((r) => r?.itens || []),
    ];
    const confContagem = { agente: 0, claude: 0, humano: 0 };
    for (const v of todosVinculosSobre) {
      const g = v.conf === 'humano' ? 'humano' : v.conf === 'claude' ? 'claude' : 'agente';
      confContagem[g]++;
    }

    const html = `<main id="edicao" class="hub-ncs">
      ${topoHub()}
      <header class="hub-cabeca">
        <span class="hub-selo">Bem Público Digital · Código Aberto · Zero Rastreamento</span>
        <h1>Sobre o Te Amo Paraná</h1>
        <p class="hub-lead">Um produto da <strong>Simprax</strong> cedido gratuitamente à <strong>Nossa Comunidade Sustentável (NCS)</strong>, estruturado em ${regioes.length} eixos, ${redeParana.resumo.territorios} territórios turísticos oficiais (SETU), ${h(resumoCidadesRedeTexto(redeParana.resumo))} (${redeParana.resumo.cidadesNoMapa} com lugares no mapa), ${atrativos.length} lugares, ${textoFotosPorTipo(fotos.values())} e ${eixosEscola.resumoContagens.obras.toLocaleString('pt-BR')} referências (${(eixosEscola.resumoContagens.porTipo?.pesquisa ?? 0).toLocaleString('pt-BR')} pesquisas e outras fontes públicas; ${eixosEscola.resumoContagens.vinculos.toLocaleString('pt-BR')} vínculos por cidade) para a escola. ${h(DEFINICAO_PESQUISA_REGIONAL)}</p>
        <div class="hub-acoes">
          <a class="hub-btn" href="${NCS_URL}">Conhecer a NCS ↗</a>
          <a class="hub-btn-sec" href="${NCS_URL}transparencia">Transparência e Estatuto ↗</a>
          <a class="hub-btn-sec" href="mailto:contato@ncs.org.br">contato@ncs.org.br</a>
        </div>
      </header>
      <section aria-label="Realização e curadoria">
        <h2>Realização e metodologia</h2>
        <div class="hub-grid">
          <article class="hub-card" style="--card-cor:#244acb">
            <small>OSC · Interesse Público &amp; Agenda 2030</small>
            <h3>Nossa Comunidade Sustentável (NCS)</h3>
            <p>Organização da Sociedade Civil sediada em Londrina (CNPJ 57.498.583/0001-40) que recebe o atlas gratuitamente, hospeda a edição em <code>ncs.org.br/te-amo-parana/</code> e publica contagens agregadas no relato de impacto.</p>
            <a class="hub-card-link" href="${NCS_URL}sobre">Conheça a NCS →</a>
          </article>
          <article class="hub-card" style="--card-cor:#0c3c33">
            <small>Tecnologia &amp; Cartografia Aberta</small>
            <h3>Simprax</h3>
            <p>Engenharia de software, cartografia sobre dados abertos (IBGE e OpenStreetMap), visores imersivos 360° com mídias de licença aberta e cessão gratuita contínua sob licença MIT.</p>
            <a class="hub-card-link" href="https://github.com/CS-Hub-Tecnologia-de-Validacao-LTDA/te-amo-parana" target="_blank" rel="noopener noreferrer">Código aberto no GitHub ↗</a>
          </article>
          <article class="hub-card" style="--card-cor:#7C4716">
            <small>Metodologia nascida no Te Amo Londrina</small>
            <h3>Prof.ª Eliane Aparecida Candoti</h3>
            <p>A metodologia nasceu no guia irmão <a href="${IRMA_URL}/">Te Amo Londrina</a>, com a Prof.ª Eliane Aparecida Candoti. Esta edição estadual ainda não passou por leitura ou revisão dela.</p>
            <a class="hub-card-link" href="${BASE}/escola/">Ver área escolar →</a>
          </article>
        </div>
      </section>
      <section aria-label="Ética territorial, neutralidade e LGPD">
        <h2>Ética territorial, neutralidade e privacidade (LGPD/ECA)</h2>
        <p>O Te Amo Paraná é gratuito, sem anúncios, sem ranking pago e sem coleta de dados pessoais. Terras indígenas, comunidades quilombolas, comunidades faxinalenses, sítios arqueológicos vulneráveis e áreas particulares operam em <strong>modo leitura</strong>, sem publicação de coordenadas de acesso.</p>
        <p>Para prestação de contas no <a href="${NCS_URL}relato-de-impacto">Relato de Impacto da NCS</a>, a edição web registra apenas contagens agregadas de eventos de uso no próprio domínio <code>ncs.org.br</code>, enviadas sem cookies e sem <code>Referer</code>, sem contas e sem armazenamento de endereço IP.</p>
        <ul class="hub-lista">
          <li><strong>Preferências no seu navegador</strong><span>Alto contraste, tamanho de fonte, carimbos do Passaporte e estado do caderno escolar ficam salvos localmente em <code>localStorage</code>/<code>sessionStorage</code> do próprio aparelho e nunca são enviados a servidores.</span></li>
          <li><strong>Localização sob clique</strong><span>A função <em>Perto de mim</em> usa a API de geolocalização do navegador apenas quando você clica e calcula distâncias localmente no aparelho.</span></li>
          <li><strong>Serviços externos sob demanda</strong><span>O tradutor oficial VLibras, os mapas externos (OpenFreeMap, OpenStreetMap e visão de satélite Esri ArcGIS), as mídias abertas 360° (Wikimedia) e o envio voluntário por WhatsApp (<code>wa.me</code>) só são requisitados quando você abre ou clica no recurso correspondente — sem Google Fonts nem rastreadores de terceiros.</span></li>
          <li><strong>Proteção a crianças e adolescentes (ECA)</strong><span>Produções escolares, cartões-postais e sugestões de correção dispensam cadastro; orientamos nunca inserir nomes completos, contatos particulares ou imagens de menores.</span></li>
        </ul>
      </section>
      <section aria-label="Graus de conferência das fichas" data-graus-conferencia>
        <h2>Graus de conferência das fichas</h2>
        <p>Todo o conteúdo do atlas foi revisado por agente de inteligência artificial, com leitura nas fontes públicas.${confContagem.humano === 0 ? ' Nenhum vínculo passou ainda por revisão humana.' : ''} Para quem consulta ou cita o atlas, cada vínculo em <code>referencias.csv</code> registra o grau real de conferência; no site, as fichas reabertas na fonte recebem a marca <strong>Conferida na fonte por agente</strong>:</p>
        <ul class="hub-lista">
          <li><strong>Revisada por agente, leitura inicial (<code>agente</code> · ${confContagem.agente.toLocaleString('pt-BR')} vínculos)</strong><span>Resumo e metadados levantados inicialmente em repositórios abertos por agente automatizado, ainda sem releitura independente na fonte.</span></li>
          <li><strong>Conferida na fonte por agente, em releitura independente (<code>claude</code> · ${confContagem.claude.toLocaleString('pt-BR')} vínculos)</strong><span>Obra reaberta diretamente na fonte original por um segundo agente independente (autoria completa, ano, instituição, escopo, pertinência e resumo), com registro público em <code>trabalho/qualidade/</code>.</span></li>
          <li><strong>Conferida na fonte por pessoa (<code>humano</code> · ${confContagem.humano.toLocaleString('pt-BR')} vínculos)</strong><span>Obra aberta e revisada na fonte por pessoa especialista independente, com planilha pública de vereditos.</span></li>
        </ul>
      </section>
      ${(() => {
        const cedidas = [...fotos.values()].filter((f) => f.cessao);
        if (!cedidas.length) return '';
        const porQuem = new Map();
        for (const f of cedidas) {
          const k = f.cessao.quem;
          if (!porQuem.has(k)) porQuem.set(k, { cessao: f.cessao, autores: new Set(), fotos: [] });
          porQuem.get(k).autores.add(f.autor);
          porQuem.get(k).fotos.push(f);
        }
        const dataBr = (iso) => iso.split('-').reverse().join('/');
        return `<section id="fotos-cedidas" aria-label="Fotos cedidas">
        <h2>Fotos cedidas (${cedidas.length})</h2>
        <p>Além das fotografias de licença aberta do Wikimedia Commons, o atlas publica fotos cedidas por escrito por quem as produziu, sempre com o crédito do autor. Fotos cedidas não entram nos dados abertos e não podem ser reutilizadas fora do atlas sem falar com quem as cedeu.</p>
        <ul class="hub-lista">
          ${[...porQuem.values()]
            .map((g) => `<li><strong>${h(g.cessao.quem)} · ${g.fotos.length} ${g.fotos.length === 1 ? 'foto' : 'fotos'}</strong><span>Crédito: ${h([...g.autores].join(', '))}. Cessão registrada em ${h(dataBr(g.cessao.data))}: ${h(g.cessao.como)}. Lugares: ${[...new Set(g.fotos.map((f) => f.espaco))].map((id) => `<a href="${BASE}/lugar/${h(id)}/">${h(atrativos.find((a) => a.id === id)?.nomeCurto || id)}</a>`).join(', ')}.</span></li>`)
            .join('')}
        </ul>
      </section>`;
      })()}
      <section aria-label="Fontes e referências">
        <h2>Fontes e referências institucionais (${fontes.length})</h2>
        <ul class="hub-lista">
          ${(() => {
            const fonteFotosDinamica = formatarFonteFotos(fotos.values());
            return fontes
              .map((f) => {
                const ehFotos = f.id === 'wikimedia-commons';
                const tit = ehFotos ? fonteFotosDinamica.titulo : f.titulo;
                const descFonte = ehFotos ? fonteFotosDinamica.descricao : f.descricao;
                return `<li${ehFotos ? ' data-acervo-fotos' : ''}><strong>${h(tit)}</strong><span>${h(f.autoria)} — ${h(descFonte)}${linkSeguro(f.url) ? ` <a href="${h(f.url)}" target="_blank" rel="noopener noreferrer">Fonte ↗</a>` : ''}</span></li>`;
              })
              .join('');
          })()}
        </ul>
      </section>
      ${rodapeInstitucionalHtml()}
    </main>`;

    const jsonLd = jsonLdPaginaSimples({
      titulo: 'Sobre o Te Amo Paraná — Produto Simprax cedido à NCS',
      descricao: desc,
      url,
      tipo: 'AboutPage',
    });
    await publicar('sobre', '', 'Institucional  /  NCS', 'Sobre o Te Amo Paraná', desc, 'Simprax cedido à NCS', capa, {
      html,
      estilo,
      jsonLd,
    });
  }

  // 6b. Hub /acessibilidade/ (Frente 04, passo 7)
  {
    const url = `${SITE_URL}/acessibilidade/`;
    const capa = fotos.get('pgu-centro-historico-foto') || fotos.get('pg-buraco-padre-cach');
    const desc = 'Recursos de acessibilidade do Te Amo Paraná: alto contraste, aumento de texto, teclado, VLibras sob demanda e informações de acesso dos lugares.';
    const det = ler('atrativos-detalhes');
    const comFonte = Object.values(det).filter(d => (d.acessibilidade && typeof d.acessibilidade === 'object' && d.acessibilidade.fonte) || d.acessibilidadeFonte).length;

    const html = `<main id="edicao" class="hub-ncs">
      ${topoHub()}
      <header class="hub-cabeca">
        <span class="hub-selo">Acessibilidade · Critérios WCAG 2.1 AA · Leitura e Teclado</span>
        <h1>Acessibilidade no Te Amo Paraná</h1>
        <p class="hub-lead">Este guia foi construído para ser lido com teclado, leitor de tela, alto contraste, fonte ampliada e tradutor VLibras sob demanda — em celular ou computador, sem exigir cadastro.</p>
        <div class="hub-acoes">
          <a class="hub-btn" href="${BASE}/lugares/">Ver todos os lugares em lista</a>
          <a class="hub-btn-sec" href="mailto:contato@ncs.org.br?subject=${encodeURIComponent('Acessibilidade — Te Amo Paraná')}">Pedir ajuda ou sugerir melhoria</a>
        </div>
      </header>
      <section aria-label="Recursos de navegação do site">
        <h2>Recursos disponíveis em todas as páginas</h2>
        <ul class="hub-lista">
          <li><strong>Pular para o conteúdo</strong><span>Ao pressionar Tab no topo de qualquer página, o primeiro link leva direto ao conteúdo principal.</span></li>
          <li><strong>Alto contraste e tamanho de fonte (A, A+, A++)</strong><span>A barra no topo ajusta o contraste e o tamanho do texto, lembrando sua escolha entre todas as páginas do guia. O site também respeita as preferências do sistema (<code>prefers-contrast</code> e <code>prefers-reduced-motion</code>).</span></li>
          <li><strong>Tradução em Libras (VLibras sob demanda)</strong><span>O botão <em>Libras</em> na barra carrega o widget oficial do governo federal somente quando você clicar, evitando peso extra para quem não precisa.</span></li>
          <li><strong>Mapa acessível por teclado e lista alternativa</strong><span>No mapa interativo, foque o mapa com Tab e use as setas ← e → para percorrer os lugares visíveis (Enter abre a ficha). Quem preferir pode usar o link <em>Ver estes lugares em lista</em> ou abrir <a href="${BASE}/lugares/">a lista completa de lugares</a>.</span></li>
        </ul>
      </section>
      <section aria-label="Acessibilidade física dos lugares">
        <h2>Informações de acessibilidade dos lugares</h2>
        <p>Hoje ${comFonte} fichas trazem informações de acessibilidade descritas a partir de fonte oficial ou resposta escrita do próprio espaço. Onde não há fonte conferida, o guia avisa claramente para confirmar as condições de acesso antes de ir — nunca presumimos acessibilidade sem fonte.</p>
      </section>
      <section aria-label="Como pedir ajuda ou corrigir">
        <h2>Encontrou alguma barreira?</h2>
        <p>Escreva para <a href="mailto:contato@ncs.org.br?subject=${encodeURIComponent('Relato de acessibilidade — Te Amo Paraná')}">contato@ncs.org.br</a> informando o endereço da página e a dificuldade encontrada.</p>
      </section>
      ${rodapeInstitucionalHtml()}
    </main>`;

    const jsonLd = jsonLdPaginaSimples({
      titulo: 'Acessibilidade no Te Amo Paraná',
      descricao: desc,
      url,
      tipo: 'WebPage',
    });
    await publicar('acessibilidade', '', 'Acessibilidade  /  NCS', 'Acessibilidade no Te Amo Paraná', desc, 'Critérios WCAG 2.1 AA · Teclado · Libras', capa, {
      html,
      estilo,
      jsonLd,
    });
  }

  // 6c. Hub /quem-ajuda/ (Frente 03, passo 7 — confirmações institucionais sem logotipos e sem alegar vínculo formal)
  {
    const url = `${SITE_URL}/quem-ajuda/`;
    const capa = fotos.get('pgu-centro-historico-foto') || fotos.get('pg-buraco-padre-cach');
    const det = ler('atrativos-detalhes');
    const porOrgao = new Map();
    for (const [id, d] of Object.entries(det)) {
      if (!d?.confirmadoPor?.quem) continue;
      const a = lugares.get(id);
      if (!a) continue;
      const chave = d.confirmadoPor.quem;
      if (!porOrgao.has(chave)) {
        porOrgao.set(chave, { quem: chave, data: d.confirmadoPor.data || '', itens: [] });
      }
      const grp = porOrgao.get(chave);
      if (d.confirmadoPor.data && d.confirmadoPor.data > grp.data) grp.data = d.confirmadoPor.data;
      grp.itens.push({ id, nome: a.nome, cidade: a.cidade, data: d.confirmadoPor.data || '' });
    }
    const listaOrgaos = [...porOrgao.values()].sort((a, b) => (b.data || '').localeCompare(a.data || '') || a.quem.localeCompare(b.quem, 'pt-BR'));
    const totalFichasConf = listaOrgaos.reduce((s, g) => s + g.itens.length, 0);
    const desc = `Órgãos públicos, museus, parques e equipes locais que confirmaram informações de ${totalFichasConf} fichas do Te Amo Paraná com crédito e data.`;

    const html = `<main id="edicao" class="hub-ncs" data-quem-ajuda>
      ${topoHub()}
      <header class="hub-cabeca">
        <span class="hub-selo">Rede de Gente · ${listaOrgaos.length} instituições · ${totalFichasConf} fichas confirmadas</span>
        <h1>Quem ajuda a manter o Te Amo Paraná exato</h1>
        <p class="hub-lead">Museus, parques, secretarias municipais e órgãos públicos que responderam a consultas ou confirmaram informações práticas das fichas abaixo. Cada confirmação entra com crédito nominal da instituição e data — sem logotipos institucionais e sem vínculo formal de gestão com qualquer órgão público.</p>
        <div class="hub-acoes">
          <a class="hub-btn" href="mailto:contato@ncs.org.br?subject=${encodeURIComponent('Confirmar ou corrigir dados — Te Amo Paraná')}">Confirmar dados ou sugerir correção</a>
          <a class="hub-btn-sec" href="${BASE}/sobre/">Sobre o atlas e governança</a>
        </div>
      </header>
      <section aria-label="Instituições e espaços que confirmaram informações">
        <h2>Confirmações registradas (${listaOrgaos.length})</h2>
        <ul class="hub-lista">
          ${listaOrgaos.map(g => {
            const dataBr = formatarDataBr(g.data);
            const links = g.itens.map(it => `<a href="${BASE}/lugar/${h(it.id)}/">${h(it.nome)} (${h(it.cidade)})</a>`).join(' · ');
            return `<li>
              <strong>${h(g.quem)}${dataBr ? ` — ${h(dataBr)}` : ''}</strong>
              <span>Informação confirmada para: ${links}.</span>
            </li>`;
          }).join('')}
        </ul>
      </section>
      <section aria-label="Como colaborar">
        <h2>Como participar com a sua cidade, escola ou pesquisa</h2>
        <p>Responsáveis por museus, parques, secretarias municipais, Núcleos Regionais de Educação (NREs) e autoras e autores de pesquisas acadêmicas podem enviar correções, atualizações de acesso ou novas referências abertas para <a href="mailto:contato@ncs.org.br?subject=${encodeURIComponent('Colaboração — Te Amo Paraná')}">contato@ncs.org.br</a>. Toda confirmação aceita é publicada com crédito à instituição ou autoria e data.</p>
      </section>
      ${rodapeInstitucionalHtml()}
    </main>`;

    const jsonLd = jsonLdPaginaSimples({
      titulo: 'Quem ajuda — Te Amo Paraná',
      descricao: desc,
      url,
      tipo: 'WebPage',
    });
    await publicar('quem-ajuda', '', 'Rede  /  NCS', 'Quem ajuda no Te Amo Paraná', desc, `${listaOrgaos.length} instituições · ${totalFichasConf} fichas`, capa, {
      html,
      estilo,
      jsonLd,
      chamada: 'Quem ajuda',
    });
  }

  // 6d. Hub /dados/ (Frente 07 · Decisão D5: dados abertos CC BY 4.0 + Dataset JSON-LD)
  if (dadosAbertos) {
    const url = `${SITE_URL}/dados/`;
    const capa = fotos.get('pg-buraco-padre-cach') || fotos.get('pgu-centro-historico-foto');
    const dataBr = formatarDataBr(dadosAbertos.versao) || dadosAbertos.versao;
    const desc = `Dados abertos do Te Amo Paraná em CSV e GeoJSON (${dadosAbertos.totalLugares} lugares, ${dadosAbertos.totalCidades} cidades, ${dadosAbertos.totalObras} obras / ${dadosAbertos.totalReferencias} vínculos), CC BY 4.0.`;

    const html = `<main id="edicao" class="hub-ncs" data-dados-abertos>
      ${topoHub()}
      <header class="hub-cabeca">
        <span class="hub-selo">Dados Abertos · ${h(dadosAbertos.licenca)} · Versão ${h(dataBr)}</span>
        <h1>Dados abertos do Te Amo Paraná</h1>
        <p class="hub-lead">Planilhas CSV e camada geográfica GeoJSON geradas automaticamente no build a partir dos mesmos arquivos do site, sob licença <a href="${h(dadosAbertos.licencaUrl)}" target="_blank" rel="noopener noreferrer">Creative Commons Atribuição 4.0 (CC BY 4.0) ↗</a>, para escolas, universidades, jornalistas e gestores públicos.</p>
        <div class="hub-aviso" role="note">
          <strong>Regras éticas e exceções de licença:</strong> (1) As fotografias possuem licenças próprias (Wikimedia Commons, domínio público ou cessões por escrito) e <strong>não</strong> entram neste pacote. (2) Lugares em <em>modo leitura</em> (terras indígenas, quilombos, faxinais, sítios arqueológicos e áreas privadas restritas) <strong>não</strong> levam coordenadas no CSV e não aparecem no GeoJSON. (3) Obras marcadas como não comerciais preservam essa restrição na coluna <code>uso_nao_comercial</code>.
        </div>
      </header>
      <section aria-label="Arquivos para baixar">
        <h2>Arquivos disponíveis (versão ${h(dataBr)})</h2>
        <div class="hub-grid">
          ${dadosAbertos.arquivos.map((arq) => `<article class="hub-card">
            <small>${h(arq.formato)} · ${(arq.bytes / 1024).toFixed(1)} KB · ${arq.linhas.toLocaleString('pt-BR')} registros</small>
            <h3>${h(arq.nome)}</h3>
            <p>${h(arq.descricao)}</p>
            <p><small>Licença: ${h(arq.licenca)} · Versão: ${h(dadosAbertos.versao)}</small></p>
            <a class="hub-card-link" href="${BASE}${h(arq.caminho)}" download>Baixar ${h(arq.nome)} ↓</a>
          </article>`).join('')}
        </div>
      </section>
      <section aria-label="Como citar este conjunto de dados">
        <h2>Como citar</h2>
        <p class="hub-aviso">NOSSA COMUNIDADE SUSTENTÁVEL (NCS); SIMPRAX. <em>Te Amo Paraná: conjunto de dados abertos</em>. Edição ${h(dadosAbertos.edicao)}, versão de ${h(dataBr)}. Londrina: NCS, ${h(dadosAbertos.versao.slice(0, 4))}. Licença CC BY 4.0. Disponível em: <code>${h(url)}</code>. Acesso em: ${h(dataBr)}.</p>
        <p>Outros formatos (APA), como citar uma cidade ou uma ficha e a lista de correções feitas depois da publicação estão em <a href="${BASE}/como-citar/">Como citar</a> e em <a href="${BASE}/errata/">Erratas</a>. O dicionário de colunas, tipos e origens está no repositório aberto em <a href="https://github.com/CS-Hub-Tecnologia-de-Validacao-LTDA/te-amo-parana/blob/main/docs/planejamento/dados/dicionario.md" target="_blank" rel="noopener noreferrer">docs/planejamento/dados/dicionario.md ↗</a>.</p>
      </section>
      <section aria-label="Últimas versões publicadas">
        <h2>Últimas versões publicadas</h2>
        <ul class="hub-lista">
          ${dadosAbertos.historico.map((v) => `<li><strong>${h(v.versao)}</strong><span>${h(v.nota)}</span></li>`).join('')}
        </ul>
      </section>
      ${rodapeInstitucionalHtml()}
    </main>`;

    const jsonLd = jsonLdDataset({
      titulo: 'Te Amo Paraná — Dados Abertos (Lugares, Cidades e Referências)',
      descricao: desc,
      url,
      versao: dadosAbertos.versao,
      edicao: dadosAbertos.edicao,
      licencaUrl: dadosAbertos.licencaUrl,
      arquivos: dadosAbertos.arquivos,
    });
    await publicar('dados', '', 'Dados Abertos  /  CC BY 4.0', 'Dados abertos do Te Amo Paraná (CSV e GeoJSON)', desc, `CC BY 4.0 · ${dadosAbertos.totalLugares} lugares · ${dadosAbertos.totalCidades} cidades`, capa, {
      html,
      estilo,
      jsonLd,
      chamada: 'Dados abertos',
    });
  }

  // 6e. Hub /como-citar/ (plano 15, P2)
  {
    const url = `${SITE_URL}/como-citar/`;
    const capa = fotos.get('pg-buraco-padre-cach') || fotos.get('pgu-centro-historico-foto');
    const ed = ler('edicao');
    const ano = (dadosAbertos?.versao || ed.inicio).slice(0, 4);
    const versaoBr = formatarDataBr(dadosAbertos?.versao || ed.inicio) || ed.inicio;
    const desc = `Como citar o Te Amo Paraná, seus dados abertos e cada página de cidade, em ABNT e APA. Edição ${ed.edicao}.`;
    const html = `<main id="edicao" class="hub-ncs">
      ${topoHub()}
      <header class="hub-cabeca">
        <span class="hub-selo">Como citar · Edição ${h(ed.edicao)}</span>
        <h1>Como citar o Te Amo Paraná</h1>
        <p class="hub-lead">O Te Amo Paraná reúne pesquisas feitas por outras pessoas. Quando usar uma informação daqui, cite a obra original pelos seus autores e cite o Te Amo Paraná como o lugar onde você a encontrou.</p>
      </header>
      <section aria-label="O site e os dados">
        <h2>O site e o conjunto de dados</h2>
        <h3>ABNT</h3>
        <p class="hub-aviso">NOSSA COMUNIDADE SUSTENTÁVEL (NCS); SIMPRAX. <em>Te Amo Paraná: atlas cultural e turístico do Paraná</em>. Edição ${h(ed.edicao)}. Londrina: NCS, ${h(ano)}. Disponível em: <code>${h(SITE_URL)}/</code>. Acesso em: dia mês ano.</p>
        <p class="hub-aviso">NOSSA COMUNIDADE SUSTENTÁVEL (NCS); SIMPRAX. <em>Te Amo Paraná: conjunto de dados abertos</em>. Edição ${h(ed.edicao)}, versão de ${h(versaoBr)}. Londrina: NCS, ${h(ano)}. Licença CC BY 4.0. Disponível em: <code>${h(SITE_URL)}/dados/</code>. Acesso em: dia mês ano.</p>
        <h3>APA</h3>
        <p class="hub-aviso">Nossa Comunidade Sustentável &amp; Simprax. (${h(ano)}). <em>Te Amo Paraná: Conjunto de dados abertos</em> (Edição ${h(ed.edicao)}) [Conjunto de dados]. ${h(SITE_URL)}/dados/</p>
        <p>${h(ed.nota)}</p>
      </section>
      <section aria-label="Uma cidade ou uma ficha">
        <h2>Uma página de cidade ou de lugar</h2>
        <p class="hub-aviso">NOSSA COMUNIDADE SUSTENTÁVEL (NCS); SIMPRAX. Nome da cidade. In: <em>Te Amo Paraná: atlas cultural e turístico do Paraná</em>. Edição ${h(ed.edicao)}. Londrina: NCS, ${h(ano)}. Disponível em: endereço da página. Acesso em: dia mês ano.</p>
        <p>Cada página mostra a data em que foi revisada por agente; nenhuma passou ainda por revisão humana. Use essa data junto da citação: o conteúdo pode mudar em edições seguintes, e as correções ficam em <a href="${BASE}/errata/">Erratas</a>.</p>
      </section>
      <section aria-label="A obra original">
        <h2>A pesquisa original</h2>
        <p>Toda ficha de pesquisa traz autoria, ano, instituição e o link da fonte. Para citar o que a pesquisa diz, abra a fonte e cite a obra pelos seus autores, nas normas que a sua escola ou revista pede. Obras marcadas como de uso não comercial mantêm essa restrição.</p>
      </section>
      <section aria-label="Arquivos de citação">
        <h2>Arquivos de citação no repositório</h2>
        <p>O repositório aberto traz <a href="https://github.com/CS-Hub-Tecnologia-de-Validacao-LTDA/te-amo-parana/blob/main/CITATION.cff" target="_blank" rel="noopener noreferrer">CITATION.cff ↗</a>, que o GitHub usa para oferecer a citação pronta.</p>
      </section>
      ${rodapeInstitucionalHtml()}
    </main>`;
    const jsonLd = jsonLdPaginaSimples({ titulo: 'Como citar o Te Amo Paraná', descricao: desc, url });
    await publicar('como-citar', '', 'Como citar  /  ABNT e APA', 'Como citar o Te Amo Paraná', desc, `Edição ${ed.edicao}`, capa, {
      html,
      estilo,
      jsonLd,
      chamada: 'Como citar',
    });
  }

  // 6f. Hub /errata/ (plano 15, P2)
  {
    const url = `${SITE_URL}/errata/`;
    const capa = fotos.get('pg-buraco-padre-cach') || fotos.get('pgu-centro-historico-foto');
    const erratas = ler('erratas');
    const rotulos = { credito: 'Crédito e autoria', escopo: 'Escopo da pesquisa', licenca: 'Licença', linha: 'Linha temática', pertinencia: 'Pertinência', retirada: 'Obra retirada', conteudo: 'Conteúdo e acesso' };
    const itens = [...erratas.itens].sort((a, b) => b.data.localeCompare(a.data));
    const desc = `Erratas do Te Amo Paraná: ${itens.length} correções de crédito, escopo, licença e linha temática feitas depois da publicação, com data.`;
    const html = `<main id="edicao" class="hub-ncs">
      ${topoHub()}
      <header class="hub-cabeca">
        <span class="hub-selo">Erratas · ${itens.length} correções</span>
        <h1>Erratas</h1>
        <p class="hub-lead">${h(erratas.politica)}</p>
      </header>
      <section aria-label="Correções publicadas">
        <h2>Correções publicadas</h2>
        <ul class="hub-lista">
          ${itens.map((e) => `<li><strong>${h(formatarDataBr(e.data) || e.data)} · ${h(rotulos[e.tipo] || e.tipo)}</strong><span>${h(e.texto)}${e.cidades?.length ? ` <em>(${e.cidades.length === 1 ? 'Município' : 'Municípios'}: ${h(e.cidades.join(', '))}.)</em>` : ''} <a href="https://github.com/CS-Hub-Tecnologia-de-Validacao-LTDA/te-amo-parana/pull/${Number(e.pr)}" target="_blank" rel="noopener noreferrer">Mudança no repositório ↗</a></span></li>`).join('')}
        </ul>
      </section>
      <section aria-label="Achou um erro">
        <h2>Achou um erro?</h2>
        <p>Cada página de cidade tem o link para sugerir correção. Toda correção aceita depois da publicação entra nesta lista.</p>
      </section>
      ${rodapeInstitucionalHtml()}
    </main>`;
    const jsonLd = jsonLdPaginaSimples({ titulo: 'Erratas do Te Amo Paraná', descricao: desc, url });
    await publicar('errata', '', 'Erratas  /  Correções', 'Erratas do Te Amo Paraná', desc, `${itens.length} correções`, capa, {
      html,
      estilo,
      jsonLd,
      chamada: 'Erratas',
    });
  }

  // 6g. Hub /cidades-em-pesquisa/ (Plano 18, P18.2 — destino dos 301 de municípios sem pesquisa suficiente, sem jargão de processo)
  {
    const limparMotivoPublico = (motivoBruto) => {
      let s = String(motivoBruto || '').replace(/\s+/g, ' ').trim();
      s = s
        .replace(/Reclassifica[çc][ãa]o\s+D\d+(?:\/D\d+)*\s*\([^)]*\)\s*:\s*/gi, '')
        .replace(/Segue fora\s*\([^)]*\)\s*:\s*/gi, 'Ainda sem base suficiente: ')
        .replace(/Segue fora\s*:\s*/gi, 'Ainda sem base suficiente: ')
        .replace(/ap[óo]s\s+triagem\s+[^;]+/gi, '')
        .replace(/,\s*nc:\s*true\s*\/\s*/gi, ', ')
        .replace(/,\s*nc:\s*true\s*:/gi, ':')
        .replace(/,\s*nc:\s*true\b/gi, '')
        .replace(/\bnc:\s*true\s*[:/]?\s*/gi, '')
        .replace(/sem\s+coordenadas\s+pela\s+Regra\s+7/gi, 'sem publicação de coordenadas por proteção territorial')
        .replace(/\(\s*Regra\s+\d+\s*\)/gi, '(acesso bloqueado na origem)')
        .replace(/Regra\s+\d+/gi, 'acesso bloqueado na origem')
        .replace(/a\s+reavaliar\s+D\d+\s+lugar\s+vs\s+coleta/gi, 'em revisão de pertinência')
        .replace(/\b(?:D12|D13|D21|P17\.\d+|P18\.\d+|N\d+|T\d+\.\d+|02b|02c)\b/gi, '')
        .replace(/;\s*aguarda\s+[^;.]*$/gi, '')
        .replace(/;\s*pronta\s+para\s+(?:entrar|entrada)[^;.]*$/gi, '; estudos localizados ainda em revisão de catálogo')
        .replace(/\bnem\s+segundo\s+n[ií]vel\s+regional\b/gi, 'nem critério regional')
        .replace(/\b(?:via\s+integrador|desbloqueio\s+de\s+src\/data\/|lote\s+p[óo]s-[^\s;.,]+|lote\s+de\s+integra[çc][ãa]o[^\s;.,]*|segundo\s+n[ií]vel)\b/gi, 'revisão de catálogo')
        .replace(/\bIBGE\s+DTB\b/gi, 'IBGE')
        .replace(/\bpesquisas\s+pr[óo]prias\s+lugar\b/gi, 'pesquisas próprias sobre o município')
        .replace(/\bpesquisa\s+pr[óo]pria\s+lugar\b/gi, 'pesquisa própria sobre o município')
        .replace(/\bpesquisa\s+pr[óo]pria\s+municipal\s+lugar\b/gi, 'pesquisa própria sobre o município')
        .replace(/\bpesquisa\s+municipal\s+ou\s+regional\s+lugar\b/gi, 'pesquisa sobre o município ou regional pertinente')
        .replace(/\bpesquisas\s+regionais\s+lugar\b/gi, 'pesquisas regionais pertinentes')
        .replace(/\bregional\s+lugar\b/gi, 'pesquisa regional pertinente')
        .replace(/\bmunicipal\s+lugar\b/gi, 'pesquisa sobre o município')
        .replace(/\bintermunicipal\s+lugar\b/gi, 'pesquisa intermunicipal pertinente')
        .replace(/\b(tese|artigo|cap[ií]tulo)\s+pr[óo]pri[oa]\s+lugar\b/gi, '$1 sobre o município')
        .replace(/\bcoleta\b/gi, 'estudo técnico de coleta')
        .replace(/\s+;/g, ';')
        .replace(/\s*;\s*;/g, ';')
        .replace(/\s{2,}/g, ' ')
        .replace(/^[:;,\s-]+/, '')
        .trim();
      if (!s) return 'Ainda não há duas pesquisas abertas sobre o município nem pesquisa regional pertinente catalogada.';
      return s.charAt(0).toUpperCase() + s.slice(1).replace(/\.?$/, '.');
    };

    const csvSemPesqPath = 'docs/planejamento/dados/sem-pesquisa-suficiente.csv';
    const linhasSemPesq = readFileSync(csvSemPesqPath, 'utf8')
      .replace(/\r/g, '')
      .split('\n')
      .filter((l) => l.trim())
      .slice(1)
      .map((l) => {
        const [municipio, eixo, territorio, nre, , motivo] = parseCsvLine(l);
        return {
          municipio: (municipio || '').trim(),
          slug: cidadeSlug(municipio || ''),
          eixo: (eixo || '').trim(),
          territorio: (territorio || '').trim(),
          nre: (nre || '').trim(),
          motivoPublico: limparMotivoPublico(motivo),
        };
      })
      .filter((x) => x.municipio)
      .sort((a, b) => a.municipio.localeCompare(b.municipio, 'pt-BR'));

    const url = `${SITE_URL}/cidades-em-pesquisa/`;
    const capa = fotos.get('pgu-centro-historico-foto') || fotos.get('pg-buraco-padre-cach');
    const desc = `Municípios do Paraná que ainda não reúnem pesquisa própria ou regional suficiente para página própria no Te Amo Paraná (${linhasSemPesq.length} cidades).`;

    const html = `<main id="edicao" class="hub-ncs" data-cidades-em-pesquisa>
      ${topoHub()}
      <header class="hub-cabeca">
        <span class="hub-selo">Transparência do acervo · ${linhasSemPesq.length} municípios</span>
        <h1>Municípios ainda sem pesquisa suficiente</h1>
        <p class="hub-lead">Estes municípios do Paraná ainda não têm pesquisa própria ou regional suficiente em acesso aberto para manter uma página dedicada no atlas.</p>
        <div class="hub-acoes">
          <a class="hub-btn" href="mailto:contato@ncs.org.br?subject=${encodeURIComponent('Indicar pesquisa sobre município do Paraná — Te Amo Paraná')}">Indicar uma pesquisa por e-mail</a>
          <a class="hub-btn-sec" href="${BASE}/escola/">Ver cidades já publicadas</a>
        </div>
      </header>
      <section aria-label="Lista de municípios sem pesquisa suficiente">
        <h2>Lista completa (${linhasSemPesq.length} municípios)</h2>
        <ul class="hub-lista">
          ${linhasSemPesq
            .map(
              (m) => `<li id="${h(m.slug)}" data-municipio-sem-pesquisa="${h(m.slug)}">
            <strong>${h(m.municipio)}</strong>
            <span>Eixo ${h(m.eixo)} · ${h(m.territorio)}${m.nre ? ` · NRE ${h(m.nre)}` : ''} — ${h(m.motivoPublico)} <a href="${h(urlSugerirPesquisaCidade(m.municipio))}">Sugerir pesquisa ↗</a></span>
          </li>`,
            )
            .join('')}
        </ul>
      </section>
      ${rodapeInstitucionalHtml()}
    </main>`;

    const jsonLd = jsonLdPaginaSimples({
      titulo: 'Municípios ainda sem pesquisa suficiente — Te Amo Paraná',
      descricao: desc,
      url,
      tipo: 'WebPage',
    });
    await publicar('cidades-em-pesquisa', '', 'Transparência  /  NCS', 'Municípios ainda sem pesquisa suficiente', desc, `${linhasSemPesq.length} municípios`, capa, {
      html,
      estilo,
      jsonLd,
      chamada: 'Cidades em pesquisa',
    });
  }

  // 7. Promover 10 /aula/<id>/ de stubs SPA para páginas SSG ricas (LearningResource)
  for (const [idx, a] of aulas.entries()) {
    const prox = aulas[(idx + 1) % aulas.length];
    const ant = aulas[(idx - 1 + aulas.length) % aulas.length];
    const imgs = a.fotos.map(id => fotos.get(id));
    const url = `${SITE_URL}/aula/${a.id}/`;
    const desc = `${a.tema}: ${a.contexto}`;

    const html = `<main id="edicao" class="hub-ncs">
      ${topoHub()}
      <header class="hub-cabeca">
        <span class="hub-selo">Aula com fotos · ${String(idx + 1).padStart(2, '0')} / ${String(aulas.length).padStart(2, '0')} · ${h(a.tema)}</span>
        <h1>${h(a.titulo)}</h1>
        <p class="hub-lead">${h(a.contexto)}</p>
        <div class="hub-acoes">
          <a class="hub-btn" href="${BASE}/?aula=${h(a.id)}">Abrir em modo apresentação</a>
          <a class="hub-btn-sec" href="${BASE}/aulas-com-fotos.pdf" download>Baixar caderno (PDF)</a>
          <a class="hub-btn-sec" href="${BASE}/escola/">Todas as 10 aulas</a>
        </div>
      </header>
      <div class="hub-diptico">
        ${imgs.map((f, j) => {
          const lug = lugares.get(f.espaco);
          return `<figure>
            <a href="${BASE}/lugar/${h(f.espaco)}/"><img ${j === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} src="${BASE}/${h(f.arquivo)}" alt="${h(altFoto(f, lug))}" width="${f.largura}" height="${f.altura}" /></a>
            <figcaption><strong>Imagem ${j === 0 ? 'A' : 'B'} · <a href="${BASE}/lugar/${h(f.espaco)}/">${h(lug.nome)} (${h(lug.cidade)})</a></strong><br />${h(f.dataTexto)} · ${h(f.legenda)}<br /><a href="${h(f.origem)}" target="_blank" rel="noopener noreferrer">${h(f.autor)}</a> · <a href="${h(f.licencaUrl)}" target="_blank" rel="noopener noreferrer">${h(f.licenca)}</a></figcaption>
          </figure>`;
        }).join('')}
      </div>
      <section aria-label="Etapas da aula">
        <h2>Roteiro didático</h2>
        <ul class="hub-lista">
          <li><strong>1. Observar as fotografias</strong><span>${h(a.ver)}</span></li>
          <li><strong>2. Ensino Fundamental</strong><span>${h(a.fundamental)}</span></li>
          <li><strong>3. Ensino Médio</strong><span>${h(a.medio)}</span></li>
          <li><strong>4. Produção da turma</strong><span>${h(a.produto)}</span></li>
        </ul>
      </section>
      <section aria-label="Fontes da aula">
        <h2>Fontes públicas para consulta</h2>
        <ul class="hub-lista">
          ${a.fontes.map(f => `<li><a href="${h(f.url)}" target="_blank" rel="noopener noreferrer">${h(f.nome)} ↗</a></li>`).join('')}
        </ul>
      </section>
      <nav class="hub-nav-seq" aria-label="Outras aulas com fotos">
        <a href="${BASE}/aula/${h(ant.id)}/">← ${h(ant.titulo)}</a>
        <a href="${BASE}/aula/${h(prox.id)}/">${h(prox.titulo)} →</a>
      </nav>
      ${rodapeInstitucionalHtml()}
    </main>`;

    const jsonLd = jsonLdArtigo({
      titulo: a.titulo,
      descricao: desc,
      url,
      secaoNome: 'Para a escola',
      secaoUrl: `${SITE_URL}/escola/`,
      foto: imgs[0],
      lugar: lugares.get(imgs[0].espaco),
      tipo: 'LearningResource',
    });
    await publicar('aula', a.id, 'Para a escola', a.titulo, desc, a.tema, imgs[0], { html, estilo, jsonLd });
  }

  // 8. Promover 14 /viagem/<slug>/ (+ /verso/) de stubs para SSG completos
  for (const [idx, e] of travessia.entries()) {
    const prox = travessia[(idx + 1) % travessia.length];
    const ant = travessia[(idx - 1 + travessia.length) % travessia.length];
    for (const id of [e.foto, e.outra].filter(Boolean)) {
      const verso = id !== e.foto;
      const f = fotos.get(id);
      const a = lugares.get(f.espaco);
      const assunto = verso ? a.nomeCurto : e.assunto;
      const titulo = `${e.titulo || a.cidade} · ${assunto}`;
      const texto = verso ? e.reverso : e.texto;
      const url = `${SITE_URL}/viagem/${e.slug}/${verso ? 'verso/' : ''}`;
      const outroLado = e.outra
        ? (verso
            ? `<a class="hub-btn-sec" href="${BASE}/viagem/${h(e.slug)}/">${h(e.depois || 'Ver primeira foto')}</a>`
            : `<a class="hub-btn-sec" href="${BASE}/viagem/${h(e.slug)}/verso/">${h(e.antes || 'Virar fotografia')}</a>`)
        : '';

      const html = `<main id="edicao" class="hub-ncs">
        ${topoHub()}
        <header class="hub-cabeca">
          <span class="hub-selo">Viagem fotográfica · ${String(idx + 1).padStart(2, '0')} / ${String(travessia.length).padStart(2, '0')} · Do cais aos trilhos</span>
          <h1>${h(titulo)}</h1>
          <p class="hub-lead">${h(texto)}</p>
          <div class="hub-acoes">
            <a class="hub-btn" href="${BASE}/?viagem=${h(e.slug)}${verso ? '&verso=1' : ''}">Abrir em tela cheia com trilha sonora</a>
            <a class="hub-btn-sec" href="${BASE}/lugar/${h(a.id)}/">Ver ficha de ${h(a.nomeCurto)}</a>
            ${outroLado}
          </div>
        </header>
        <figure class="hub-foto-grande">
          <img fetchpriority="high" src="${BASE}/${h(f.arquivo)}" alt="${h(altFoto(f, a))}" width="${f.largura}" height="${f.altura}" />
          <figcaption><strong>${h(f.dataTexto)}</strong> · ${h(f.legenda)} · <a href="${h(f.origem)}" target="_blank" rel="noopener noreferrer">${h(f.autor)}</a> · <a href="${h(f.licencaUrl)}" target="_blank" rel="noopener noreferrer">${h(f.licenca)}</a> · ${h(f.alterada)}</figcaption>
        </figure>
        <nav class="hub-nav-seq" aria-label="Sequência da viagem fotográfica">
          <a href="${BASE}/viagem/${h(ant.slug)}/">← ${h(ant.titulo || lugares.get(fotos.get(ant.foto).espaco).cidade)}</a>
          <a href="${BASE}/viagem/${h(prox.slug)}/">${h(prox.titulo || lugares.get(fotos.get(prox.foto).espaco).cidade)} →</a>
        </nav>
        ${rodapeInstitucionalHtml()}
      </main>`;

      const jsonLd = jsonLdArtigo({
        titulo,
        descricao: texto,
        url,
        secaoNome: 'Viagem fotográfica',
        secaoUrl: `${SITE_URL}/viagem/${travessia[0].slug}/`,
        foto: f,
        lugar: a,
      });
      await publicar('viagem', e.slug, 'Do cais aos trilhos', titulo, texto, assunto, f, {
        verso,
        html,
        estilo,
        jsonLd,
        chamada: e.titulo || a.cidade,
      });
    }
  }

  // 9. Promover 8 /olhares/<slug>/ de stubs para dípticos SSG completos
  for (const [idx, par] of olhares.entries()) {
    const prox = olhares[(idx + 1) % olhares.length];
    const ant = olhares[(idx - 1 + olhares.length) % olhares.length];
    const [imgPr, imgLd] = par.imagens;
    const fPr = fotos.get(imgPr.id);
    const aPr = lugares.get(fPr.espaco);
    const url = `${SITE_URL}/olhares/${par.slug}/`;
    const desc = `${par.pergunta} Compare fotografias abertas de ${imgPr.cidade} e ${imgLd.cidade} no ensaio Dois Olhares (Te Amo Paraná e Te Amo Londrina).`;

    const html = `<main id="edicao" class="hub-ncs">
      ${topoHub()}
      <header class="hub-cabeca">
        <span class="hub-selo">Dois olhares · ${String(idx + 1).padStart(2, '0')} / ${String(olhares.length).padStart(2, '0')} · ${h(imgPr.cidade)} e ${h(imgLd.cidade)}</span>
        <h1>${h(par.titulo)}</h1>
        <p class="hub-lead">${h(par.pergunta)}</p>
        <div class="hub-acoes">
          <a class="hub-btn" href="${BASE}/?olhares=${h(par.slug)}">Abrir díptico na galeria</a>
          <a class="hub-btn-sec" href="${IRMA_URL}/olhares/${h(par.slug)}/">Ver no Te Amo Londrina ↗</a>
        </div>
      </header>
      <div class="hub-diptico">
        <figure>
          <a href="${BASE}/lugar/${h(imgPr.espaco)}/"><img fetchpriority="high" src="${BASE}/${h(imgPr.arquivo)}" width="${fPr.largura}" height="${fPr.altura}" alt="${h(altFoto(fPr, aPr))}" /></a>
          <figcaption><strong>${h(imgPr.cidade)} · <a href="${BASE}/lugar/${h(imgPr.espaco)}/">${h(imgPr.nome)}</a></strong><br />${h(imgPr.legenda)}<br /><a href="${h(imgPr.origem)}" target="_blank" rel="noopener noreferrer">${h(imgPr.autor)}</a> · <a href="${h(imgPr.licencaUrl)}" target="_blank" rel="noopener noreferrer">${h(imgPr.licenca)}</a></figcaption>
        </figure>
        <figure>
          <a href="${IRMA_URL}/lugar/${h(imgLd.espaco)}/"><img loading="lazy" src="${IRMA_URL}/${h(imgLd.arquivo)}" width="${imgLd.largura || 960}" height="${imgLd.altura || 640}" alt="${h(imgLd.legenda)}" /></a>
          <figcaption><strong>${h(imgLd.cidade)} · <a href="${IRMA_URL}/lugar/${h(imgLd.espaco)}/">${h(imgLd.nome)} ↗</a></strong><br />${h(imgLd.legenda)}<br /><a href="${h(imgLd.origem)}" target="_blank" rel="noopener noreferrer">${h(imgLd.autor)}</a> · <a href="${h(imgLd.licencaUrl)}" target="_blank" rel="noopener noreferrer">${h(imgLd.licenca)}</a></figcaption>
        </figure>
      </div>
      <nav class="hub-nav-seq" aria-label="Mais dípticos Dois Olhares">
        <a href="${BASE}/olhares/${h(ant.slug)}/">← ${h(ant.titulo)}</a>
        <a href="${BASE}/olhares/${h(prox.slug)}/">${h(prox.titulo)} →</a>
      </nav>
      ${rodapeInstitucionalHtml()}
    </main>`;

    const jsonLd = jsonLdArtigo({
      titulo: par.titulo,
      descricao: desc,
      url,
      secaoNome: 'Dois olhares',
      secaoUrl: `${SITE_URL}/olhares/${olhares[0].slug}/`,
      foto: fPr,
      lugar: aPr,
    });
    await publicar('olhares', par.slug, 'Dois olhares', par.titulo, desc, `${imgPr.cidade} e ${imgLd.cidade}`, fPr, {
      html,
      estilo,
      jsonLd,
    });
  }
}
