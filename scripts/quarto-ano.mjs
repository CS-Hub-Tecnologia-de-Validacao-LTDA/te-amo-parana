import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { renderSVG } from 'uqr';
import {
  BASE,
  IRMA_URL,
  SITE_URL,
  altFoto,
  jsonLdArtigo,
  rodapeInstitucionalHtml,
} from './seo-jsonld.mjs';

const referencias = {
  'História': 'Rosemeire Ferreira Lopes Pereira e Eliane Apª Candoti. Tropeirismo e os caminhos do Paraná. Aprende Mais Londrina, 2021',
  'Geografia': 'Andrea Zanon e Cristina Matos. Formação populacional do Paraná. Setembro de 2022',
};

function croqui(imagens, lugares) {
  const borda = JSON.parse(readFileSync('public/geo/contorno-parana.geojson', 'utf8'));
  const ponto = ([lng, lat]) => [Math.round((lng + 54.8) * 45.5), Math.round((-22.35 - lat) * 50)];
  const linha = borda.features[0].geometry.coordinates[0].map(ponto).join(' ');
  const pos = imagens.map(f => ponto(lugares.get(f.espaco).coords));
  return `<svg viewBox="0 0 320 246" role="img" aria-label="Paraná. Londrina fica a noroeste de Paranaguá." class="planta-ano">
    <polygon points="${linha}" fill="none" stroke="currentColor" stroke-width="2"/>
    <g fill="currentColor" font-family="system-ui,sans-serif" font-size="16">
      <text x="9" y="24" font-weight="bold">Paraná</text>
      <text x="296" y="22">N</text><path d="M302 29l-6 14 6-4 6 4z"/>
      ${pos.map(([x, y], j) => `<circle cx="${x}" cy="${y}" r="5"/><text x="${x - 10}" y="${y + 5}" text-anchor="end">${j ? 'Londrina' : 'Paranaguá'}</text>`).join('')}
      <text x="160" y="241" text-anchor="middle" font-size="13">Localização aproximada · Te Amo Paraná</text>
    </g></svg>`;
}

export async function quartoAno({ ler, h, fotos, lugares, publicar }) {
  const aulas = ler('quarto-ano');
  const n = i => String(i + 1).padStart(2, '0');
  const rotaRel = a => '/quarto-ano/' + a.slug + '/';
  const rota = a => BASE + rotaRel(a);
  for (const [i, a] of aulas.entries()) {
    const imagens = a.fotos.map(id => fotos.get(id));
    assert(imagens.length === 2 && imagens.every(f => f?.origem && f.licencaUrl));
    assert(referencias[a.tema] && a.escolhas[a.certa] && a.passos.length === 3);
    const proxima = aulas[(i + 1) % aulas.length];
    const url = SITE_URL + rotaRel(a);
    const urlSeguir = a.url.startsWith('/') ? BASE + a.url : a.url;
    const html = `<main id="edicao" class="quarto">
      <header class="folio">
        <a href="${BASE}/">← Te Amo Paraná</a><a href="${BASE}/escola/">Para a escola</a>
        <a href="${IRMA_URL}/">Te Amo Londrina ↗</a>
      </header>
      <nav class="abas-ano" aria-label="Atividades do 4º ano">
        ${aulas.map((b, k) => `<a href="${rota(b)}" ${i === k ? 'aria-current="page"' : ''}><small>${n(k)}</small> ${h(b.nome)}</a>`).join('')}
      </nav>
      <article>
        <div class="abertura-ano">
          <div><p class="numero">Caderno do 4º ano · ${a.tema} · ${n(i)}/${n(aulas.length - 1)}</p>
          <h1>${h(a.titulo)}</h1><p class="historia">${h(a.texto)}</p></div>
          <aside><b>Pista de viagem</b>${h(a.pista)}</aside>
        </div>
        <div class="dupla-ano">
          ${imagens.map((f, j) => `<figure>
            <a class="ampliar" href="${BASE}/lugar/${h(f.espaco)}/" aria-label="Ver lugar da imagem ${j ? 'B' : 'A'}. ${h(f.legenda)}">
              <img src="${BASE}/${h(f.arquivo)}" width="${f.largura}" height="${f.altura}" alt="${h(altFoto(f, lugares.get(f.espaco)))}" fetchpriority="high">
              <span>${j ? 'B' : 'A'}</span></a>
            <figcaption>${h(f.legenda)}
              <span class="credito">${h(f.dataTexto)} · <a href="${h(f.origem)}">${h(f.autor)}</a> · <a href="${h(f.licencaUrl)}">${h(f.licenca)}</a></span>
            </figcaption></figure>`).join('')}
        </div>
        <div class="oficina${a.slug === 'mudanca' ? ' com-mapa' : ''}">
          <section><h2>No seu caderno</h2><ol>${a.passos.map(p => `<li>${h(p)}</li>`).join('')}</ol>${a.slug === 'mudanca' ? croqui(imagens, lugares) : ''}</section>
          <section class="escolhas">
            <h2>${h(a.pergunta)}</h2>
            <div class="alternativas">${a.escolhas.map((e, k) => `<button type="button" aria-pressed="false" data-escolha="${a.certa === k ? 'sim' : 'nao'}">${h(e)}</button>`).join('')}</div>
            <span role="status" id="retorno"></span>
            <details id="descoberta"><summary>Conferir as pistas</summary>${h(a.resposta)}</details>
          </section>
        </div>
        ${a.slug === 'mudanca' ? '' : '<div class="pauta">Uma pergunta que quero investigar</div>'}
        <a class="seguir-ano" href="${h(urlSeguir)}">${h(a.explorar)} ↗</a>
        ${a.slug === 'memorias' ? `<section class="placa-londrina">
          <h2>Uma placa sem nome</h2>
          <p>Em Londrina, o Memorial do Pioneiro reúne uma lista de nomes. Também há uma homenagem aos povos indígenas e outra ao Pioneiro Desconhecido. O que muda quando a gente lê as três juntas?</p>
          <a href="${IRMA_URL}/memoria/memorial/">Ler as três histórias do Memorial →</a>
        </section>` : ''}
        <details class="para-prof"><summary>Para quem ensina · 45 min</summary>
          <p>${a.bncc ? `BNCC (${h(a.bncc)}) · Sequência municipal de Londrina: ${h(a.objetivo)}` : `BNCC · ${h(a.objetivo)}`}</p><p>${h(a.docente)}</p>
        </details>
        <footer class="autoria-ano">
          <div>Atividade do Te Amo Paraná (produto da Simprax cedido à NCS) inspirada na sequência da Secretaria Municipal de Educação de Londrina. ${h(referencias[a.tema])}, pp. ${h(a.paginas)} do PDF.
          <br>Imagens via Wikimedia Commons · <a href="${url}">${url.slice(8)}</a></div>
          <div class="cod-ano" role="img" aria-label="QR para abrir esta atividade">${renderSVG(url, { border: 4 })}</div>
        </footer>
      </article>
      <div class="acoes-ano">
        <a href="${BASE}/quarto-ano.pdf" download>Baixar as ${aulas.length} folhas (PDF)</a>
        <button type="button" id="imprimir-ano" hidden>Imprimir esta folha</button>
        <button type="button" id="enviar" hidden>Compartilhar</button>
        <span role="status" id="aviso-envio"></span>
      </div>
      <a class="proxima-ano" href="${rota(proxima)}">${i === aulas.length - 1 ? 'Voltar ao começo' : 'Próxima folha'} · ${h(proxima.titulo)} →</a>
      ${rodapeInstitucionalHtml(false)}
    </main>`;
    const jsonLd = jsonLdArtigo({
      titulo: a.titulo,
      descricao: a.texto,
      url,
      secaoNome: 'Para a escola',
      secaoUrl: `${SITE_URL}/escola/`,
      foto: imagens[0],
      lugar: lugares.get(imagens[0].espaco),
      tipo: 'LearningResource',
    });
    await publicar('quarto-ano', a.slug, '4º ano  /  ' + a.tema, a.titulo, a.texto, 'Caderno · ' + n(i), imagens[0], { html, jsonLd });
  }
}
