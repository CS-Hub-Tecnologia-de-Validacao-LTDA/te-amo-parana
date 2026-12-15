# 05 · Inglês e espanhol

Estado: **concluída em 15/12/2026** (Decisão D4: tradução assistida por IA com conferência independente por retrotradução e aviso transparente em toda página traduzida).
- **Lista de 40 fichas prioritárias:** `docs/planejamento/dados/fichas-traduzir.csv` (destaques estaduais, fronteira Foz do Iguaçu e paradas de rotas estaduais).
- **Glossário fixo:** `docs/planejamento/modelos/glossario-idiomas.md`.
- **Arquivos i18n com detector de drift (`hashOriginal`):** `src/data/i18n/atrativos.{en,es}.json` (40 fichas) e `src/data/i18n/roteiros.{en,es}.json` (14 rotas estaduais).
- **Páginas estáticas geradas (`scripts/idiomas.mjs`):** 112 páginas indexáveis (`/en/`, `/es/`, `/en/sobre/`, `/es/sobre/`, 40 `/en/lugar/<id>/`, 40 `/es/lugar/<id>/`, 14 `/en/passeios/<id>/`, 14 `/es/passeios/<id>/`), `sitemap-idiomas.xml`, `hreflang` recíproco (`pt-BR`, `en`, `es`, `x-default`) e seletor de idioma exibido somente nas páginas traduzidas.
- **Testes:** `tests/idiomas.test.mjs` (valida cobertura 40+14, `hashOriginal` contra o PT atual e ausência de palavras proibidas da Regra 8 nos três idiomas) + conferência pós-build em `tests/seo.test.mjs`.

## Objetivo

Atender quem chega ao Paraná de fora, começando pelos lugares mais visitados, com tradução revisada e sem misturar idiomas na mesma página.

## Ponto de partida

Só português. O Viaje Paraná usa tradução automática (GTranslate) e tem revista e e-book em inglês e espanhol. A Secretaria de Turismo traduz o calendário de eventos.

## Critério de pronto da frente

- `/en/` e `/es/` com a página inicial, as 40 fichas mais visitadas, as rotas estaduais e a página "Sobre".
- Cada página traduzida tem `hreflang` para as outras versões e para o português.
- Nenhum texto traduzido inventa informação: a tradução é do texto em português, não da fonte original.
- Títulos de pesquisas, nomes de autores, nomes de lugares e citações ficam como estão na fonte. Ao lado do título, uma explicação curta no idioma, marcada como tradução livre.
- O seletor de idioma só aparece nas páginas que têm tradução.

## Passos executáveis

1. **Escolher as 40 fichas.** As fichas com `destaque`, as que estão nas rotas estaduais e as dos destinos de fronteira (Foz do Iguaçu e região). Lista em `dados/fichas-traduzir.csv`.
2. **Estrutura de dados.** Arquivos `src/data/i18n/atrativos.en.json` e `.es.json` só com os campos de texto (`nome`, `resumo`, `porQueVisitar`, `voceSabia`, `dicaPratica`, `horarios`), indexados pelo id. O que não tem tradução cai para o português com aviso "Texto em português".
3. **Glossário.** Termos fixos e como traduzir (eixo, rota, lugar, "Confirmar horários", nomes próprios que não se traduzem). Em `docs/planejamento/modelos/glossario-idiomas.md`.
4. **Traduzir.** Agente traduz a partir do português e do glossário. Um segundo agente, sem ver o primeiro, traduz de volta para o português e compara; diferença de sentido volta para revisão.
5. **Revisão por pessoa.** **Decisão do Guilherme**: quem revisa. Sem revisão, cada página traz a linha "Tradução automática revisada por IA; confira dados práticos no site oficial do lugar".
6. **Gerar as páginas.** `scripts/edicao.mjs` passa a gerar `/en/lugar/<id>/` e `/es/lugar/<id>/` para as fichas traduzidas, com `lang`, `hreflang`, título e descrição no idioma e entradas no `sitemap.xml`.
7. **Seletor de idioma.** No cabeçalho, só nas páginas com tradução.
8. **Rotas estaduais.** Mesma estrutura para `roteiros.json` (nome, subtítulo, descrição).
9. **Teste.** Toda ficha listada em `fichas-traduzir.csv` tem os dois idiomas e as palavras proibidas da regra 8 não aparecem em nenhum idioma (incluindo as traduções óbvias delas).

## Riscos

- **Tradução que muda um dado prático** (horário, gratuidade). Mitigação: passo 4 com volta ao português, e dados práticos sempre com "confirme no site oficial".
- **Manutenção dobrada.** Mitigação: só 40 fichas no começo; teste que avisa quando o texto em português mudou depois da tradução (guardar um hash do original).
- **SEO duplicado.** Mitigação: `hreflang` correto e `canonical` de cada idioma para si mesmo.

## Dependências

- Frente 04 (barra e cabeçalho) antes do seletor de idioma.
- Frente 10 (SEO) para conferir `hreflang`.

## Como conferir no ar

- `/en/lugar/<id>/` abre em inglês, com `lang="en"` e link para a versão em português.
- O `sitemap.xml` lista as três versões.
