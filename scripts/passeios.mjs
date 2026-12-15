import { preparar } from './lugares.mjs';
import { mapaRotaSvg } from './mapa-svg.mjs';
import assert from 'node:assert/strict';
import { renderSVG } from 'uqr';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { ehPesquisaParaAula } from '../src/lib/tipoObra.ts';
import {
  BASE,
  IRMA_URL,
  SITE_URL,
  altFoto,
  jsonLdColecao,
  jsonLdPasseio,
  rodapeInstitucionalHtml,
} from './seo-jsonld.mjs';

const seta = '<svg aria-hidden="true" class="bil-flecha" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13 13 3M4 3h9v9"/></svg>';
const numero = n => String(n).padStart(2, '0');
const endereco = id => BASE + '/passeios/' + id + '/';

function gravura(cafe) {
  const desenho = cafe ? `<ellipse cx="122" cy="122" rx="78" ry="15"/>
    <path d="M69 64q0 53 51 54t51-54M171 73q35-13 23 11t-34 15"/>
    <ellipse cx="120" cy="64" rx="51" ry="11"/><ellipse cx="120" cy="67" rx="39" ry="6" fill="currentColor"/>
    <path d="M103 48c-22-21 11-16 0-34m15 35c-17-22 18-23 5-40m11 39c-7-16 15-13 8-27M79 81q4 17 18 24"/>`
    : `<ellipse cx="120" cy="122" rx="76" ry="13"/><path d="M46 79q15 48 74 47t74-47zM60 90h120M70 99h100"/>
    <path d="M56 77q9-36 49-12c5-36 46-9 51 4q11-20 28 8M79 76q17-21 30 0m2-10q20-21 33 8m-22-32 49-29m-36 34 49-22M65 49q-10-9 0-24m18 21q-14-15-1-30"/>`;
  return `<svg class="gravura-mesa" viewBox="0 0 240 152" role="img" aria-label="Ilustração de ${cafe ? 'uma xícara de café' : 'uma tigela à mesa'}">
    <g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${desenho}
    <path d="M33 44v14m-7-7h14m159 55v18m-9-9h18M195 40v10m-5-5h10"/></g></svg>`;
}

const imgPasseioCache = new Map();
const miniPasseioCache = new Map();

async function miniatura(f, limite = 440) {
  const chave = `${f.arquivo}:${limite}`;
  let prom = miniPasseioCache.get(chave);
  if (prom) return prom;
  prom = (async () => {
    let imgProm = imgPasseioCache.get(f.arquivo);
    if (!imgProm) {
      imgProm = loadImage('public/' + f.arquivo);
      imgPasseioCache.set(f.arquivo, imgProm);
    }
    const img = await imgProm;
    const w = Math.min(limite, img.width), altura = Math.round(w * img.height / img.width);
    const c = createCanvas(w, altura);
    c.getContext('2d').drawImage(img, 0, 0, w, altura);
    const dados = await c.encode('webp', 80);
    const nome = '/previas/p-' + createHash('sha256').update(dados).digest('hex').slice(0, 14) + '.webp';
    writeFileSync('dist' + nome, dados);
    return BASE + nome;
  })();
  miniPasseioCache.set(chave, prom);
  return prom;
}

export async function postal({ a, fotosAqui, nota }, h) {
  const f = fotosAqui[0];
  assert(a.resumo && (f ? f.espaco === a.id : nota), a.id);
  const chamada = nota ? `<span class="bil-letra">${h(nota)}</span>` : '';
  const folha = f ? `<figure>
    <img loading="lazy" decoding="async" src="${await miniatura(f, 360)}" width="${f.largura}" height="${f.altura}" alt="${h(altFoto(f, a))}">
    <figcaption>${chamada}
      <a href="${h(f.origem)}" target="_blank" rel="noopener">${h(f.autor)}</a> · <a href="${h(f.licencaUrl)}" target="_blank" rel="noopener">${h(f.licenca)}</a> · miniatura
    </figcaption>
  </figure>` : `<div class="bil-pauta">${chamada}</div>`;
  return `<div class="bil-postal">${folha}<p>${h(a.resumo)}</p></div>`;
}

export async function passeios(ctx) {
  const { ler, h, fotos, lugares, publicar, ld, dominio, local } = ctx;
  const listaPreparada = ctx.preparados || preparar(ctx);
  const fichas = new Map(listaPreparada.map(t => [t.id, t]));
  const cidade = ld ? 'Paraná' : 'Londrina';
  const ponte = IRMA_URL;
  const rotas = new Map(ler('roteiros').map(r => [r.id, r]));
  const detalhes = ld ? {} : ler('atrativos-detalhes');
  const eixosEscola = ld ? null : ler('eixos-escola');
  const escolhas = ler('passeios');
  const dataGeracao =
    typeof ctx.lastmod === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(ctx.lastmod)
      ? ctx.lastmod.split('-').reverse().join('/')
      : new Date().toISOString().slice(0, 10).split('-').reverse().join('/');
  const pesquisaParada = (a) => {
    const listaBruta = eixosEscola?.porCidade?.[a.cidade] || [];
    const pesquisas = listaBruta.filter((it) => (it.s === 'pronto' || it.s === 'restricao') && ehPesquisaParaAula(it));
    if (!pesquisas.length) return null;
    const direto = pesquisas.find((it) => it.pt && a.nomeCurto && it.pt.toLowerCase().includes(a.nomeCurto.toLowerCase().slice(0, 8)));
    const escolhido =
      direto ||
      pesquisas.find((it) => it.escopo === 'municipio') ||
      pesquisas.find((it) => it.escopo !== 'regiao') ||
      pesquisas[0];
    if (!escolhido?.cr) return null;
    const texto = escolhido.cr.split(/\.\s+/)[0] + (escolhido.cr.match(/\(\d{4}\)/)?.[0] ? ' ' + escolhido.cr.match(/\(\d{4}\)/)[0] : '');
    return { texto, url: escolhido.u || '', tipo: escolhido.tipo || '' };
  };
  assert.deepEqual(new Set(escolhas.map(x => x.id)), new Set(rotas.keys()));
  const grupos = [...new Set(escolhas.map(x => x.grupo))];
  const cabeca = (lista = false) => `<header class="bil-topo">
    <a href="${lista ? BASE + '/' : BASE + '/passeios/'}">← ${lista ? 'Te Amo ' + local : 'Todos os passeios'}</a>
    <a href="${ponte}/passeios/">Te Amo ${cidade} ${seta}</a></header>`;
  const papel = (x, n) => `<span class="bil-num">${ld ? 'LD' : 'PR'} · ${numero(n + 1)}</span><span>${h(x.tempo)}</span>`;
  const credito = f => f ? `<small class="credito"><a href="${h(f.origem)}" target="_blank" rel="noopener">${h(f.autor)}</a> · <a href="${h(f.licencaUrl)}" target="_blank" rel="noopener">${h(f.licenca)}</a> · recorte</small>` : '<small class="credito">Ilustração · Te Amo ' + local + '</small>';
  const postais = new Map();
  for (const id of new Set([...rotas.values()].flatMap(r => r.paradas))) {
    postais.set(id, await postal(fichas.get(id), h));
  }
  const cartoes = [];
  for (const [i, x] of escolhas.entries()) {
    const r = rotas.get(x.id), f = x.capa ? fotos.get(x.capa) : null;
    assert(!x.capa || (f && r.paradas.includes(f.espaco)), x.id);
    const pontos = r.paradas.map(id => lugares.get(id));
    assert(pontos.every(Boolean));
    const estudo = !!(r.somenteLeitura || pontos.some(a => a.modoLeitura));
    const acervo = estudo || ['povos-indigenas-acervos', 'memoria-negra-parana', 'rota-negra-e-indigena'].includes(r.id);
    assert(!estudo || x.grupo === 'Com a turma');
    const chave = h(r.id), path = endereco(r.id), pathRel = '/passeios/' + r.id + '/';
    const foto = src => f ? `<img src="${h(src)}" width="${f.largura}" height="${f.altura}" alt="${h(altFoto(f, lugares.get(f.espaco)))}" ${src === BASE + '/' + f.arquivo || i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'}>` : gravura(x.id === 'rota-cafes-especiais');
    const termos = [r.nome, r.modo, x.convite, x.grupo, ...pontos.flatMap(a => [a.cidade, a.nome, a.nomeCurto])].filter(Boolean).join(' ');
    cartoes.push(`<article data-bilhete="${chave}" data-grupo="${h(x.grupo)}" data-busca="${h(termos)}">
      <a class="bil-cartao" href="${path}">
        <div class="bil-mini">${foto(f ? await miniatura(f) : '')}</div>
        <div class="bil-dados">
          <div class="bil-talao">${papel(x, i)}</div>
          <h2>${h(x.titulo)}</h2>
          <span>${r.paradas.length} ${estudo ? 'leituras' : 'paradas'}<span class="bil-favorito" hidden> · Guardado</span> →</span>
        </div>
      </a>${credito(f)}
    </article>`);
    const nota = estudo ? 'Percurso para estudar pelo acervo. A sequência no mapa não indica uma trilha nem uma rota de visitação.' :
      acervo ? 'Comece pelos acervos públicos. Combine qualquer visita com os responsáveis e respeite os limites de acesso das comunidades.' :
      r.id === 'porto-serra-do-mar' ? 'As ilhas exigem travessias de barco. Confirme os embarques e o acesso antes de sair.' :
      'Duração sugerida. Confirme os horários e o acesso de cada lugar antes de sair.';
    const outro = escolhas[(i + 1) % escolhas.length];
    const html = `<main id="edicao" class="bilhete" data-passeios="${chave}">
      ${cabeca()}
      <article class="bil-guia">
        <div class="bil-frente">
          <figure>
            <div class="bil-foto">${foto(f ? BASE + '/' + f.arquivo : '')}</div>
            <figcaption>${f ? `<a href="${BASE}/lugar/${h(f.espaco)}/">${h(lugares.get(f.espaco).nomeCurto.replace('Hist.', 'Histórico'))} ${seta}</a>` : ''}${credito(f)}</figcaption>
          </figure>
          <header>
            <div class="bil-talao">${papel(x, i)}</div>
            <h1>${h(x.titulo)}</h1>
            <p>${h(x.convite)}</p>
            <div class="bil-comandos">
              <a class="bil-abrir" href="${BASE}/?roteiro=${chave}">${estudo ? 'Mapa do acervo' : 'Abrir no mapa'} ${seta}</a>
              <button type="button" hidden data-guardar aria-pressed="false">Guardar passeio</button>
            </div>
            <span class="bil-retorno" role="status"></span>
            <a data-continuar hidden></a><small data-seguinte></small>
            <a class="bil-salvos" href="${BASE}/passeios/#guardados">Ver guardados neste navegador →</a>
          </header>
        </div>
        <section class="bil-corpo">
          <div class="bil-info">
            <h2>${estudo ? 'Para pesquisar' : 'O percurso'}</h2>
            <p>${h(estudo ? r.duracao : r.modo)}</p>
            ${!acervo ? `<p>${h(r.distanciaAprox)}</p>` : ''}
            <p class="bil-nota">${h(nota)}</p>
            <span data-resumo-passaporte hidden></span>
            <div class="bil-acoes">
              ${f ? `<a class="bil-atlas" href="${BASE}/atlas/#${h(f.id)}">Abrir no atlas</a>` : ''}
              <button hidden id="enviar" type="button">Compartilhar</button>
              <button hidden data-imprimir type="button">Imprimir ou salvar PDF</button>
              <span id="aviso-envio" role="status"></span>
            </div>
          </div>
          <div class="bil-itinerario">
            <div class="bil-modo">
              <span>${numero(pontos.length)} ${estudo ? 'leituras' : 'paradas'}</span>
              <label><input type="checkbox" aria-controls="paradas"> Álbum ilustrado</label>
            </div>
            <ol id="paradas" aria-label="${estudo ? 'Lugares de estudo' : 'Paradas do passeio'}">
              ${pontos.map((a, k) => {
                const det = detalhes[a.id] || {};
                const pesq = pesquisaParada(a);
                const horarioTxt = estudo ? 'Somente leitura e pesquisa' : (a.horarios || 'Confirmar horários com a prefeitura antes de ir');
                return `<li data-ponto="${h(a.id)}" data-nome="${h(a.nomeCurto)}">
                <a href="${BASE}/lugar/${h(a.id)}/?passeio=${chave}">
                  <span class="bil-seq">${numero(k + 1)}</span>
                  <span>${a.cidade ? `<small>${h(a.cidade)}</small>` : ''}${h(a.nome)}
                    <b hidden data-carimbo>Carimbado</b>
                  </span>
                  <span class="bil-seta" aria-hidden="true">${seta}</span>
                </a>
                ${postais.get(a.id)}
                <div class="bil-ficha-print">
                  ${det.porQueVisitar ? `<p><strong>O que observar:</strong> ${h(det.porQueVisitar)}</p>` : ''}
                  <p><strong>Horários:</strong> ${h(horarioTxt)}. Confirme horários antes de ir.</p>
                  ${pesq ? `<p data-pesquisa-parada data-pesquisa-parada-tipo="${h(pesq.tipo)}"${pesq.url ? ` data-pesquisa-parada-url="${h(pesq.url)}"` : ''}><strong>Pesquisa relacionada:</strong> ${h(pesq.texto)}</p>` : ''}
                </div>
              </li>`;
              }).join('')}
            </ol>
          </div>
        </section>
        <figure class="bil-mapa-print" data-mapa-impressao>
          ${mapaRotaSvg(pontos, { titulo: x.titulo, somenteLeitura: estudo })}
          <figcaption>${estudo ? 'Leituras em ordem sugerida (sem pontos de acesso no mapa).' : `Mapa simplificado das ${pontos.length} paradas no Paraná. Gerado em ${dataGeracao}; confirme horários antes de ir.`}</figcaption>
        </figure>
        <aside class="bil-linhas"><span>${h(x.pergunta)}</span></aside>
        <footer class="bil-papel"><div>Te Amo ${local} · ${r.paradas.length} ${estudo ? 'leituras' : 'paradas'} · NCS · impresso de ${dominio.slice(8) + pathRel}<br>Confirme horários e condições de acesso antes de ir.</div>
          <div role="img" aria-label="Abrir este passeio">${renderSVG(dominio + pathRel, { border: 4 })}</div>
        </footer>
      </article>
      <nav class="bil-outros" aria-label="Mais caminhos">
        <a href="${ponte}/passeios/${x.irma}/"><span>Te Amo ${cidade}</span>${h(x.outra)} ${seta}</a>
        ${['povos-indigenas-acervos', 'memoria-negra-parana'].includes(r.id) ? `<a href="${ponte}/memoria/memorial/"><span>Memorial do Pioneiro · Londrina</span>Quem ficou fora da lista? ${seta}</a>` : ''}
        <a href="${endereco(outro.id)}"><span>Te Amo ${local}</span>${h(outro.titulo)} →</a>
      </nav>
      ${rodapeInstitucionalHtml(false)}
    </main>`;
    const jsonLd = jsonLdPasseio({ r, x, pontos, foto: f, url: `${SITE_URL}/passeios/${r.id}/` });
    await publicar('passeios', r.id, 'Passeios  /  ' + local, x.titulo, x.convite, x.tempo, f, { html, jsonLd });
  }
  const titulo = ld ? 'Um tempo em Londrina' : 'Um tempo no Paraná';
  const descricaoIndice = 'Escolha entre ' + escolhas.length + ' roteiros pelo Paraná, abra cada parada e leve o passeio impresso ou no celular. Atlas gratuito da NCS.';
  const html = `<main id="edicao" class="bilhete" data-passeios="">
    ${cabeca(true)}
    <div class="bil-inicio">
      <div><p>${numero(escolhas.length)} roteiros · Te Amo ${local}</p><h1>Quanto tempo<br> você tem?</h1><a class="ir-bussola" href="${BASE}/bussola/">Escolher pelo ponto de partida →</a></div>
      <img src="${BASE}/carimbo.svg" alt="" width="125" height="125">
    </div>
    <section class="bil-filtro" hidden aria-label="Escolher passeio">
      <div role="group" aria-label="Duração ou tipo">
        ${['Todos', ...grupos, 'Guardados'].map((g, i) => `<button type="button" data-grupo="${h(g)}" aria-pressed="${i === 0}">${h(g)}</button>`).join('')}
      </div>
      <div class="bil-busca">
        <input type="search" autocomplete="off" aria-label="Buscar passeios por lugar ou tema" placeholder="${ld ? 'Lago, café, museu…' : 'Cidade, lugar ou tema…'}">
        <span role="status" id="quantos"></span>
      </div>
      <p hidden class="bil-vazio"></p>
    </section>
    <div class="bil-lista">${cartoes.join('')}</div>
    <a class="bil-ponte" href="${BASE}/atlas/">Escolher pelo atlas fotográfico →</a>
    <a class="bil-ponte" href="${ponte}/passeios/">Ver os passeios do Te Amo ${cidade} ${seta}</a>
    ${rodapeInstitucionalHtml(false)}
  </main>`;
  const jsonLdIndice = jsonLdColecao({
    titulo,
    descricao: descricaoIndice,
    url: `${SITE_URL}/passeios/`,
    itens: escolhas.map(x => ({ nome: x.titulo, url: `${SITE_URL}/passeios/${x.id}/` })),
  });
  await publicar('passeios', '', 'Roteiros  /  ' + local, titulo, descricaoIndice, escolhas.length + ' roteiros', fotos.get(escolhas[0].capa), { html, jsonLd: jsonLdIndice });
}
