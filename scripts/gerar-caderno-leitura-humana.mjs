// Gerador determinístico do caderno imprimível da leitura humana independente (Plano 18, P18.4).
// Gera docs/leitura-humana/caderno.md e docs/leitura-humana/caderno.html (1 ficha por página no @media print,
// zero dependências externas, links clicáveis e campos para marcar sem depender do GitHub).
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCsvObjetos } from './avaliar-leitura-humana.mjs';

function escapeHtml(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function carregarBlocos(baseDir = 'docs/leitura-humana') {
  const lerCsv = (nome) => parseCsvObjetos(readFileSync(path.join(baseDir, nome), 'utf8'));
  return {
    principal: lerCsv('amostra-60-fichas.csv'),
    suplemento: lerCsv('suplemento-10-barreiras.csv'),
    reservas: lerCsv('reservas-substituicao.csv'),
  };
}

function renderBlocoMarkdown(tituloSecao, descricaoSecao, linhas) {
  const partes = [
    `## ${tituloSecao} (${linhas.length} fichas)`,
    '',
    descricaoSecao,
    '',
  ];
  for (const r of linhas) {
    partes.push(
      '---',
      '',
      `### ${r.id_amostra} · ${r.cidade} (${r.eixo} · ${r.nivel_cidade})`,
      '',
      `- **Tipo de fonte:** ${r.tipo_fonte} · **Uso não comercial (\`nc\`):** ${r.nc} · **Escopo no site:** \`${r.escopo_site}\` · **Pertinência no site:** \`${r.pertinencia_site}\``,
      `- **Página no site:** <${r.pagina_site}>`,
      `- **Fonte original:** <${r.fonte}>`,
      `- **Crédito publicado no site:** ${r.credito_site}`,
      `- **Resumo publicado no site (\`tx\`):** ${r.resumo_site}`,
      `- **Leitura da cidade no site:** ${r.leitura_cidade_site}`,
      '',
      '**Campos para conferência na fonte original:**',
      '',
      '| Critério | Marcar / anotar |',
      '|---|---|',
      '| `autoria` (todas as pessoas autoras na ordem da fonte) | `[ ] ok` · `[ ] divergente:` ________________________ |',
      '| `ano` (ano real de defesa ou publicação) | `[ ] ok` · `[ ] ano correto:` ______________________ |',
      '| `instituicao` (universidade, revista ou órgão) | `[ ] ok` · `[ ] correto:` __________________________ |',
      '| `pertinencia` (pela régua D13) | `[ ] lugar` · `[ ] regiao` · `[ ] coleta` · `[ ] tema` |',
      '| `resumo` (tudo no resumo existe na fonte, sem gênero adivinhado) | `[ ] ok` · `[ ] trecho a corrigir:` ________________ |',
      '| `leitura_cidade` (quando cita esta obra, confere e nomeia coautores) | `[ ] ok` · `[ ] nao_cita` · `[ ] corrigir:` ________ |',
      '| `nc` (restrição não comercial confere com a fonte) | `[ ] ok` · `[ ] ajustar nc:` _______________________ |',
      '| **Veredito final (`veredito`)** | `[ ] confere` · `[ ] corrigir` · `[ ] retirar` · `[ ] nao_lida` |',
      '| **Data (`lido_em`, AAAA-MM-DD)** | `____-__-__` |',
      '| **Observação curta (`observacao`)** | ____________________________________________________ |',
      '',
    );
  }
  return partes.join('\n');
}

export function gerarCadernoMarkdown({ baseDir = 'docs/leitura-humana' } = {}) {
  const { principal, suplemento, reservas } = carregarBlocos(baseDir);
  const total = principal.length + suplemento.length + reservas.length;

  const cab = [
    '# Caderno de Leitura Humana Independente · Te Amo Paraná',
    '',
    'Versão imprimível e offline gerada por `scripts/gerar-caderno-leitura-humana.mjs` a partir das planilhas oficiais deste diretório (`amostra-60-fichas.csv`, `suplemento-10-barreiras.csv` e `reservas-substituicao.csv`). **Este caderno não deve ser enviado por agentes: o convite e o encaminhamento são exclusivos do Guilherme (Regra 17).**',
    '',
    `Total de fichas neste caderno: **${total}** (**${principal.length}** amostra principal + **${suplemento.length}** suplemento de fontes com barreira + **${reservas.length}** reservas de substituição por eixo).`,
    '',
    '## Instruções rápidas (5 a 8 minutos por ficha)',
    '',
    '1. Abra os dois endereços de cada ficha: **Página no site** e **Fonte original**.',
    '2. Se a fonte original recusar acesso ou estiver fora do ar, **não use cópia, cache ou buscador (Regra 18)**: marque `nao_lida`, anote o motivo em `observacao` e substitua pela primeira reserva livre do mesmo eixo na Seção 3.',
    '3. Aplique a **régua da D13** para `pertinencia`:',
    '   - **`lugar`**: a obra descreve o município (território, história, população, economia, ambiente, escolas ou serviços como característica do lugar) e a conclusão fala do município.',
    '   - **`coleta`**: a obra estuda uma amostra de serviço ou propriedade (uma UBS, uma turma, um sítio, uma área de descarte, um rio como ponto de coleta) e a conclusão é geral.',
    '   - **`regiao`**: a obra estuda dois ou mais municípios juntos, mesmo que um deles seja o foco.',
    '   - Na dúvida, fica a escolha que afirma menos (`coleta` ou `regiao`), com o motivo anotado.',
    '4. **Nota sobre viés de seleção (Achado A8):** a amostra principal de 60 fichas exclui fontes com barreira automatizada; por isso, a taxa de erro do acervo inteiro tende a ser maior que a medida apenas nas 60 fichas. A Seção 2 reúne 10 fichas com barreira para leitura por quem tiver acesso humano ou institucional, e os resultados serão publicados em separado e em conjunto.',
    '5. Ao concluir, devolva a planilha preenchida (ou o caderno anotado) ao Guilherme. O cálculo final de taxa de erro, intervalo de 95% (Wilson), concordância com o Claude (kappa de Cohen) e trava pré-DOI (> 5%) é feito por `scripts/avaliar-leitura-humana.mjs`.',
    '',
  ].join('\n');

  return [
    cab,
    renderBlocoMarkdown(
      'Seção 1 · Amostra principal',
      'Sorteio estratificado e determinístico (semente `20261215`, 60 municípios distintos nos 9 eixos).',
      principal,
    ),
    renderBlocoMarkdown(
      'Seção 2 · Suplemento de fontes com barreira (Achado A8)',
      '10 fichas (semente `20261216`, 8 domínios distintos) excluídas da amostra principal por barreira de navegador/agregador, destinadas à leitura com acesso humano ou institucional.',
      suplemento,
    ),
    renderBlocoMarkdown(
      'Seção 3 · Reservas de substituição por eixo',
      '18 fichas reserva (2 por eixo territorial) para uso em ordem quando alguma fonte da Seção 1 ficar indisponível no dia da leitura (`veredito = nao_lida`).',
      reservas,
    ),
  ].join('\n');
}

function renderFichaHtml(r, secaoRotulo, indiceGlobal, totalGlobal) {
  const idAncora = escapeHtml(r.id_amostra.toLowerCase());
  return `<article class="ficha-pagina" id="${idAncora}" data-ficha-id="${escapeHtml(r.id_amostra)}">
    <header class="ficha-topo">
      <div class="ficha-id-bloco">
        <span class="ficha-tag">${escapeHtml(secaoRotulo)}</span>
        <span class="ficha-num">${indiceGlobal}/${totalGlobal}</span>
      </div>
      <h2>${escapeHtml(r.id_amostra)} · ${escapeHtml(r.cidade)}</h2>
      <p class="ficha-meta">${escapeHtml(r.eixo)} · Nível no site: <strong>${escapeHtml(r.nivel_cidade)}</strong> · Tipo: <strong>${escapeHtml(r.tipo_fonte)}</strong> · Uso não comercial (nc): <strong>${escapeHtml(r.nc)}</strong> · Escopo: <strong>${escapeHtml(r.escopo_site)}</strong> · Pertinência: <strong>${escapeHtml(r.pertinencia_site)}</strong></p>
    </header>

    <section class="ficha-links" aria-label="Endereços da ficha ${escapeHtml(r.id_amostra)}">
      <p><strong>Fonte original:</strong> <a href="${escapeHtml(r.fonte)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.fonte)}</a></p>
      <p><strong>Página no site:</strong> <a href="${escapeHtml(r.pagina_site)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.pagina_site)}</a></p>
    </section>

    <section class="ficha-conteudo" aria-label="Texto publicado no site">
      <p><strong>Crédito no site:</strong> ${escapeHtml(r.credito_site)}</p>
      <p><strong>Resumo no site (tx):</strong> ${escapeHtml(r.resumo_site)}</p>
      <p><strong>Leitura da cidade no site:</strong> ${escapeHtml(r.leitura_cidade_site)}</p>
    </section>

    <section class="ficha-marcacao" aria-label="Campos para conferência">
      <h3>Conferência na fonte original</h3>
      <table>
        <thead>
          <tr><th>Critério</th><th>Marcação e anotação</th></tr>
        </thead>
        <tbody>
          <tr><td><strong>autoria</strong> (todas as pessoas autoras na ordem)</td><td><span class="chk">&#9744;</span> ok &nbsp;&nbsp; <span class="chk">&#9744;</span> divergente: <span class="linha-curta"></span></td></tr>
          <tr><td><strong>ano</strong> (ano real de defesa ou publicação)</td><td><span class="chk">&#9744;</span> ok &nbsp;&nbsp; <span class="chk">&#9744;</span> ano correto: <span class="linha-curta"></span></td></tr>
          <tr><td><strong>instituicao</strong> (universidade, revista ou órgão)</td><td><span class="chk">&#9744;</span> ok &nbsp;&nbsp; <span class="chk">&#9744;</span> correta: <span class="linha-curta"></span></td></tr>
          <tr><td><strong>pertinencia</strong> (régua D13)</td><td><span class="chk">&#9744;</span> lugar &nbsp;&nbsp; <span class="chk">&#9744;</span> regiao &nbsp;&nbsp; <span class="chk">&#9744;</span> coleta &nbsp;&nbsp; <span class="chk">&#9744;</span> tema</td></tr>
          <tr><td><strong>resumo</strong> (sustentado na fonte, sem gênero adivinhado)</td><td><span class="chk">&#9744;</span> ok &nbsp;&nbsp; <span class="chk">&#9744;</span> trecho a corrigir: <span class="linha-curta"></span></td></tr>
          <tr><td><strong>leitura_cidade</strong> (confere e cita coautores)</td><td><span class="chk">&#9744;</span> ok &nbsp;&nbsp; <span class="chk">&#9744;</span> nao_cita &nbsp;&nbsp; <span class="chk">&#9744;</span> corrigir: <span class="linha-curta"></span></td></tr>
          <tr><td><strong>nc</strong> (uso não comercial confere com a fonte)</td><td><span class="chk">&#9744;</span> ok &nbsp;&nbsp; <span class="chk">&#9744;</span> ajustar nc: <span class="linha-curta"></span></td></tr>
          <tr class="destaque-veredito"><td><strong>Veredito final (veredito)</strong></td><td><span class="chk">&#9744;</span> <strong>confere</strong> &nbsp;&nbsp; <span class="chk">&#9744;</span> <strong>corrigir</strong> &nbsp;&nbsp; <span class="chk">&#9744;</span> <strong>retirar</strong> &nbsp;&nbsp; <span class="chk">&#9744;</span> <strong>nao_lida</strong></td></tr>
          <tr><td><strong>Data da leitura (lido_em)</strong></td><td>____ - __ - __ &nbsp;&nbsp; (AAAA-MM-DD)</td></tr>
          <tr><td><strong>Observação curta (observacao)</strong></td><td><div class="linha-obs"></div><div class="linha-obs"></div></td></tr>
        </tbody>
      </table>
    </section>
  </article>`;
}

export function gerarCadernoHtml({ baseDir = 'docs/leitura-humana' } = {}) {
  const { principal, suplemento, reservas } = carregarBlocos(baseDir);
  const todas = [
    ...principal.map((r) => ({ r, secao: 'Amostra principal (60 fichas)' })),
    ...suplemento.map((r) => ({ r, secao: 'Suplemento · fontes com barreira (10 fichas · A8)' })),
    ...reservas.map((r) => ({ r, secao: 'Reserva de substituição por eixo (18 fichas)' })),
  ];
  const total = todas.length;

  const indiceItens = todas
    .map(
      ({ r, secao }) =>
        `<li><a href="#${escapeHtml(r.id_amostra.toLowerCase())}"><strong>${escapeHtml(r.id_amostra)}</strong> · ${escapeHtml(r.cidade)}</a> <span>(${escapeHtml(r.eixo)} · ${escapeHtml(secao.split(' (')[0])})</span></li>`,
    )
    .join('\n        ');

  const fichasHtml = todas
    .map(({ r, secao }, idx) => renderFichaHtml(r, secao, idx + 1, total))
    .join('\n\n  ');

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Caderno de Leitura Humana Independente — Te Amo Paraná</title>
  <style>
    :root {
      --cor-principal: #0c3c33;
      --cor-texto: #1b2220;
      --cor-suave: #4a5753;
      --cor-borda: #c7d1ce;
      --cor-fundo: #f9faf9;
      --cor-destaque: #edf4f1;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
      font-size: 16px;
      line-height: 1.48;
      color: var(--cor-texto);
      background: #ffffff;
    }
    main { max-width: 920px; margin: 0 auto; }
    h1, h2, h3 { color: var(--cor-principal); margin-top: 0; }
    a { color: #0a4d3f; word-break: break-word; }
    .capa {
      border: 2px solid var(--cor-principal);
      border-radius: 10px;
      padding: 24px;
      background: var(--cor-fundo);
      margin-bottom: 24px;
    }
    .capa-selo {
      display: inline-block;
      font-size: 0.85rem;
      font-weight: 700;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: #ffffff;
      background: var(--cor-principal);
      padding: 4px 10px;
      border-radius: 4px;
      margin-bottom: 10px;
    }
    .aviso {
      border-left: 4px solid var(--cor-principal);
      background: var(--cor-destaque);
      padding: 12px 14px;
      margin: 14px 0;
    }
    .indice {
      border: 1px solid var(--cor-borda);
      border-radius: 8px;
      padding: 18px 22px;
      margin-bottom: 28px;
    }
    .indice ul {
      columns: 2;
      column-gap: 24px;
      padding-left: 18px;
      margin: 10px 0 0;
      font-size: 0.92rem;
    }
    .indice li { margin-bottom: 4px; break-inside: avoid; }
    .indice li span { color: var(--cor-suave); font-size: 0.84rem; }
    .ficha-pagina {
      border: 1px solid var(--cor-borda);
      border-radius: 8px;
      padding: 20px 22px;
      margin-bottom: 28px;
      background: #ffffff;
    }
    .ficha-topo { border-bottom: 2px solid var(--cor-principal); padding-bottom: 10px; margin-bottom: 12px; }
    .ficha-id-bloco { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 6px; font-size: 0.85rem; color: var(--cor-suave); }
    .ficha-tag { font-weight: 700; color: var(--cor-principal); text-transform: uppercase; letter-spacing: 0.02em; }
    .ficha-meta { margin: 4px 0 0; font-size: 0.9rem; color: var(--cor-suave); }
    .ficha-links { background: var(--cor-fundo); border: 1px solid var(--cor-borda); border-radius: 6px; padding: 10px 12px; margin-bottom: 12px; font-size: 0.92rem; }
    .ficha-links p { margin: 4px 0; }
    .ficha-conteudo p { margin: 8px 0; font-size: 0.94rem; }
    .ficha-marcacao { margin-top: 14px; }
    .ficha-marcacao h3 { font-size: 1rem; margin-bottom: 8px; }
    table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    th, td { border: 1px solid var(--cor-borda); padding: 7px 9px; text-align: left; vertical-align: top; }
    th { background: var(--cor-destaque); color: var(--cor-principal); }
    .destaque-veredito td { background: #f4f8f6; }
    .chk { font-size: 1.05rem; margin-right: 2px; }
    .linha-curta { display: inline-block; min-width: 170px; border-bottom: 1px solid #555; }
    .linha-obs { height: 22px; border-bottom: 1px solid #777; margin-top: 4px; }
    @page { size: A4; margin: 12mm; }
    @media print {
      body { padding: 0; font-size: 10pt; line-height: 1.35; color: #000000; }
      main { max-width: none; }
      a { color: #000000; text-decoration: underline; }
      .capa { border: 1.5pt solid #000; background: #fff; page-break-after: always; break-after: page; }
      .indice { display: none; }
      .ficha-pagina {
        border: 0.8pt solid #444;
        border-radius: 0;
        padding: 12px 14px;
        margin: 0;
        page-break-before: always;
        break-before: page;
        page-break-inside: avoid;
        break-inside: avoid;
      }
      .ficha-links, th, .destaque-veredito td, .aviso { background: #fff !important; }
      .ficha-meta, .ficha-links, .ficha-conteudo p, table { font-size: 9.2pt; }
      th, td { padding: 5px 7px; }
      .linha-curta { min-width: 130px; }
      .linha-obs { height: 18px; }
    }
  </style>
</head>
<body>
<main>
  <section class="capa">
    <span class="capa-selo">Te Amo Paraná · Leitura Humana Independente</span>
    <h1>Caderno de Conferência na Fonte Original (${total} fichas)</h1>
    <p>Este arquivo funciona sem internet para leitura local e sem conta no GitHub: basta clicar no link da fonte original em cada ficha ou imprimir o caderno (<strong>Ctrl+P / Salvar como PDF</strong> — formatado com <strong>1 ficha por página A4</strong>).</p>
    <ul>
      <li><strong>Seção 1 — Amostra principal:</strong> ${principal.length} fichas (60 municípios distintos, semente <code>20261215</code>).</li>
      <li><strong>Seção 2 — Suplemento de fontes com barreira:</strong> ${suplemento.length} fichas (semente <code>20261216</code>, 8 domínios distintos) para leitura por quem tiver acesso por navegador ou rede institucional.</li>
      <li><strong>Seção 3 — Reservas de substituição:</strong> ${reservas.length} fichas (2 por eixo territorial) caso alguma fonte da Seção 1 esteja indisponível no dia da leitura (<code>veredito = nao_lida</code>; nunca usar cópia ou cache — Regra 18).</li>
    </ul>
    <div class="aviso">
      <strong>Nota sobre viés de seleção (Achado A8):</strong> a amostra principal exclui agregadores com barreira automatizada e fontes bloqueadas na coleta por agentes. Por isso, a taxa de erro real do acervo inteiro tende a ser maior do que a medida apenas nas 60 fichas. Os resultados da amostra principal e do suplemento de barreiras serão publicados em separado e em conjunto.
    </div>
    <p><strong>Régua de pertinência (D13):</strong> <code>lugar</code> quando a obra descreve o município e conclui sobre ele; <code>coleta</code> quando estuda amostra isolada (UBS, turma, sítio, área de descarte, ponto de coleta) com conclusão geral; <code>regiao</code> quando estuda dois ou mais municípios juntos. Na dúvida, fica a escolha que afirma menos.</p>
    <p><strong>Encaminhamento (Regra 17):</strong> convite e devolução exclusivos com o Guilherme. O cálculo final (taxa de erro, intervalo de confiança de 95% de Wilson, kappa de Cohen contra a leitura do Claude e trava pré-DOI de 5%) é executado por <code>scripts/avaliar-leitura-humana.mjs</code>.</p>
  </section>

  <nav class="indice" aria-label="Índice rápido das fichas">
    <h2>Índice rápido (${total} fichas)</h2>
    <ul>
        ${indiceItens}
    </ul>
  </nav>

  ${fichasHtml}
</main>
</body>
</html>
`;
}

export function executarGeracaoCaderno({ baseDir = 'docs/leitura-humana' } = {}) {
  const md = gerarCadernoMarkdown({ baseDir });
  const html = gerarCadernoHtml({ baseDir });
  const mdPath = path.join(baseDir, 'caderno.md');
  const htmlPath = path.join(baseDir, 'caderno.html');
  writeFileSync(mdPath, md, 'utf8');
  writeFileSync(htmlPath, html, 'utf8');
  return { mdPath, htmlPath, mdBytes: Buffer.byteLength(md, 'utf8'), htmlBytes: Buffer.byteLength(html, 'utf8') };
}

const ehEntrypoint = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (ehEntrypoint) {
  const res = executarGeracaoCaderno();
  console.log(
    `Caderno da leitura humana gerado: ${res.mdPath} (${(res.mdBytes / 1024).toFixed(1)} KB) e ${res.htmlPath} (${(res.htmlBytes / 1024).toFixed(1)} KB).`,
  );
}
