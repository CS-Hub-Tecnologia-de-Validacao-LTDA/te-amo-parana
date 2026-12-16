# 00 · Estado atual (16/12/2026)

## Números no ar

| Item | Valor | Onde está |
|---|---|---|
| Cidades na rede | **328 de 399 (82,2%)** | `src/data/rede-parana.json` (`250 principais` sob D21 + `78 regionais`) |
| Cidades com lugar no mapa | **121** em `atrativos.json` (**119** na rede: `111` principais + `8` regionais; `2` em `/cidades-em-pesquisa/`) | `atrativos.json` + `noMapa: true` em `rede-parana.json` |
| Cidades que entraram pelas pesquisas (sem lugar no mapa) | **209** (`139` principais + `70` regionais) | `noMapa: false` em `rede-parana.json` |
| Cidades no segundo nível (pesquisas da região) | **78** | `nivel: "regional"` em `rede-parana.json` ([01b](01b-segundo-nivel.md)) |
| Municípios fora da rede (lista transparente + 301) | **71** | [dados/sem-pesquisa-suficiente.csv](dados/sem-pesquisa-suficiente.csv) + `/cidades-em-pesquisa/` + `public/_redirects` |
| Cidades com texto de guia escolar e pergunta de estudo | **328 de 328 (100%)** (`15` candidatas reescritas para 6º–9º ano com `leituraAprofundada`; `0` perguntas > 25 palavras) | `src/data/leituras-cidades.json` (`{ texto, pergunta, leituraAprofundada? }`) |
| Lugares no mapa | **335** | `src/data/atrativos.json` + `atrativos-detalhes.json` |
| Fichas com acessibilidade estruturada com fonte | **21** (0 placeholders genéricos) | `acessibilidade` em `atrativos-detalhes.json` |
| Fichas com data real de conferência (`conferidoEm`) | **151** | `atrativos-detalhes.json` (PRs #21–#45, #122, #124, #192 e #198) |
| Fichas com confirmação institucional (`confirmadoPor`) | **10** | `atrativos-detalhes.json` + `/quem-ajuda/` |
| Fichas com foto principal / total de fotos abertas | **134 / 171** | `src/data/fotos.json` |
| Referências distintas (obras) | **1.862** (`1.196 pronto`, `10 restricao`, `481 complementar`, `175 conferir`; `886` pri A, `203` nc) | `src/data/eixos-escola.json` + `acervo-academico.json` |
| Distribuição das 1.862 obras por `tipo` | **1.516** `pesquisa`, **267** `dado_oficial`, **42** `poder_publico`, **14** `noticia`, **12** `registro_inpi`, **9** `editorial_institucional`, **2** `norma` | `resumoContagens.porTipo` em `eixos-escola.json` |
| Vínculos obra×cidade (`porCidade`) + recortes (`porRecorte`) | **2.089** (`1.270 pronto`, `10 restricao`, `608 complementar`, `201 conferir`; `948` pri A, `226` nc; `conf` incl. recortes: `2.071 agente` / `22 claude` / `0 humano`) + **4** em recortes (`Oeste do Paraná`) | `src/data/eixos-escola.json` |
| Linhas temáticas canônicas (D15 / P6) | **9** (fechadas em `src/lib/linhasTematicas.ts`; 0 campo legado `l`) | `src/data/eixos-escola.json` |
| Rotas e passeios imprimíveis | **26** (`14 estaduais` + `12 regionais`) | `src/data/roteiros.json` + `passeios.json` |
| Festas fixas anuais com fonte oficial | **313 festas em 165 cidades** | `src/data/festas.json` + `/festas/` |
| Páginas em inglês e espanhol (`/en/` e `/es/`) | **136 páginas** (capa, Sobre, 40 fichas e 26 rotas × 2; todos os 335 lugares listados nas capas EN/ES com `translation pending` / `traducción pendiente` nos itens em português; suporte a `leituraAprofundada` em PT/EN/ES) | `src/data/i18n/` + `scripts/idiomas.mjs` |
| Conjuntos de dados abertos (CC BY 4.0) | **4 arquivos** (`lugares.csv`, `lugares.geojson`, `cidades.csv`, `referencias.csv` com `tipo`, `linha`, `sublinha`, `escopo` e `pertinencia`) | `/dados/` + `scripts/dados-abertos.mjs` |
| Eixos / territórios turísticos / NREs mapeados | **9 / 18 (399/399) / 32 (399/399)** | `src/data/territorios-oficiais.json` + `src/data/nre-municipios.json` |
| Mapa do Turismo Brasileiro 2026 (PR) | **166 municípios** | `src/data/mapa-turismo-2026.json` |
| "Minha cidade" | **399 municípios** | `src/components/MinhaCidade.ts` |

## Qualidade dos dados (16/12/2026, pós-Plano 18 P18.1–P18.5)

Medição gerada por `pnpm qualidade:check` (`scripts/conferir-qualidade.mjs`) sobre `src/data/`. Planos em [17-rumo-ao-piloto.md](17-rumo-ao-piloto.md) e [18-preparar-o-piloto.md](18-preparar-o-piloto.md), resumo em [medicoes/qualidade-2026-12-16.md](medicoes/qualidade-2026-12-16.md), mapa de acesso às 2.370 URLs em [medicoes/fontes-acesso-2026-12-16.md](medicoes/fontes-acesso-2026-12-16.md) e listas detalhadas em `trabalho/qualidade/2026-12-16/`.

| Item | Valor |
|---|---|
| Municípios principais com < 2 trabalhos `pronto` (qualquer `tipo`) | **0** |
| Municípios principais com só 1 `pesquisa` `pronto` (qualquer escopo / sem reserva regional) | **0** (**0** sem reserva; travado em CI pela D21) |
| Principais com só 1 `pesquisa` própria `pertinencia: lugar` (1/2/3/4/5+) | **0** (`0 / 168 / 54 / 18 / 10`; travado em CI pela D21) |
| Cidades da rede cuja 1ª referência de aula não é `tipo=pesquisa` (`cidadesAulaNaoPesquisa`) | **0** (zerado em P18.2; travado em CI) |
| Cidades principais com ≤ 1 trabalho `pronto` próprio não-IBGE (Lista 01) | **0** (**0** por `tipo=pesquisa`) |
| Vínculos sem decisão nas listas D13 + 02b + 02c (`triagem-p18-2.csv`) | **0** (463/463 decididos; travado em CI) |
| Trabalhos `pronto` sem `escopo` (não-IBGE / IBGE — Lista 02a) | **0** / **0** (zerado no Lote 5b, travado em CI) |
| Vínculos `pesquisa` `pronto` sem `pertinencia` (dúvidas bloqueadas — P3) | **0** |
| Valores distintos de linha temática no acervo (P6 / D15) | **9** canônicas (`patrimonio-fe`: 522 total / 0 sem `sublinha`) |
| Mapa de acesso de todas as 2.370 URLs (`fontes-acesso.csv`, P18.1) | **1.661** `abre` (70,1%) · **380** `redireciona` (16,0%) · **323** `barreira` (13,6%) · **6** `quebrado` (0,3%) |
| Créditos com link que não leva ao trabalho, ou sem link (total / `pronto` — Lista 03) | **7** (**0** `pronto` — zerado em P10a) |
| Ocorrências de gênero adivinhado (`leituras-cidades.json` / `eixos-escola.json` — Lista 04) | **0** / **0** (travado em CI) |
| Leituras que abrem com o IBGE (Lista 05 / P9) | **0 de 328 (0,0%)** (travado em CI) |
| Legibilidade: 15 candidatas ao piloto vs. restante (313 cidades) | candidatas: média **16,6** pal./frase (**15/15 ≤ 20**); restante: média **33,7** (**6 ≤ 20**); **0** perguntas > 25 palavras (travado em CI) |
| Linhas com resumo `tx` repetido (total / mesma cidade — Lista 06) | **0** (**0** na mesma cidade — travado em CI) |
| NREs distintos (brutos / limpos / com prefixo `NRE `) | **32** / **32** / **0** (travado em CI) |
| Campos legados (`f`, `l`, `fase`, `papel`, `papeis`, `faseLabel`, selos `"Fase 1"`) | **0** (travado em CI) |
| Cidades da rede sem lugar no mapa (Lista 07) | **209** |

## Páginas geradas no build

- **1.023 páginas indexáveis** (**1.475 HTML totais**), distribuídas em `<sitemapindex>` com 6 sub-sitemaps (`sitemap-cidades.xml`, `sitemap-lugares.xml`, `sitemap-rotas.xml`, `sitemap-eixos.xml`, `sitemap-idiomas.xml`, `sitemap-geral.xml`) + `sitemap-imagens.xml` (171 fotos).
- Hubs estaduais: `/`, `/lugares/`, `/passeios/`, `/bussola/`, `/atlas/`, `/escola/`, `/cidades-em-pesquisa/`, `/festas/`, `/dados/`, `/quem-ajuda/`, `/acessibilidade/`, `/agenda-2030/`, `/como-citar/`, `/errata/`, `/sobre/`, `/en/`, `/es/`.
- **328 páginas `/cidade/<slug>/`** (com território oficial SETU, NRE oficial SEED-PR, selo Mapa do Turismo 2026 quando aplicável, 9 linhas temáticas canônicas, bloco *"Para levar a turma"* só sobre `pesquisa` pertinente, seção *"Para professores e ensino médio"* nas 15 candidatas com `leituraAprofundada`, aviso regional único no segundo nível, festas da cidade, folhas A4 imprimíveis com mapa SVG + QR e link *"Sugerir correção"*), além de **71 redirecionamentos 301** em `public/_redirects` para `/cidades-em-pesquisa/#<slug>`.
- 335 fichas `/lugar/<id>/`, 26 rotas imprimíveis `/passeios/<id>/`, 9 eixos `/eixo/<id>/` (com sequência geográfica leste → oeste e recorte regional `Oeste do Paraná` no Eixo 6), 18 territórios `/territorio/<slug>/`, 10 aulas `/aula/<id>/`, 5 cadernos `/quarto-ano/<slug>/`, 136 páginas `/en/` e `/es/`.
- Índice de busca global `dist/busca.json` (`2.283 itens`, `58,0 KB gz`, particionado).

## Como testar

- `pnpm check` — executa toda a cadeia abaixo em sequência:
  - `pnpm typecheck` (`tsc --noEmit`)
  - `pnpm test` (`118/118` testes unitários em 23 arquivos de `tests/`)
  - `pnpm build` (Vite + `scripts/edicao.mjs`, incluindo geração de `/dados/`, `/en/`, `/es/`, `/cidades-em-pesquisa/`, busca, eixos sob demanda, metas dinâmicas da capa e sitemaps)
  - `pnpm test:seo` (`19/19` testes pós-build em 3 arquivos: `tests/seo.test.mjs`, `tests/peso-bundle.test.mjs` e `tests/dados-abertos.test.mjs`)
- `pnpm qualidade:check` — geração offline das listas e do resumo em `docs/planejamento/medicoes/qualidade-AAAA-MM-DD.md` (`scripts/conferir-qualidade.mjs`).
- `pnpm links:check` — checagem manual de links externos (`scripts/conferir-links.mjs`, fora do CI).
- O CI `verificar` executa toda a cadeia acima em cada PR (**137/137 testes verdes**). Publicação automática pela Cloudflare Pages ao mesclar na `main`.
- No ar: `https://ncs.org.br/te-amo-parana/`.

## Pedidos institucionais preparados (D14 / Regra 17) e material interno (Google Drive)

- Lotes de rascunhos prontos em `trabalho/pedidos/` (`prefeituras-mapa26.md`, `museus-acessibilidade.md`, `nres-32.md`, `pesquisadores-lote4.md`) — **nenhum envio executado automaticamente** (aguardam D14 e, para órgãos estaduais, D11).
- Pacote da leitura humana pronto para encaminhamento pelo Guilherme em `docs/leitura-humana/` (amostra de 60 fichas, suplemento de 10 fontes com barreira, 18 reservas, roteiro e caderno imprimível `caderno.md` / `caderno.html` com 1 ficha por página A4).
- Pasta interna no Google Drive *"Team Olondrina — Expansão Paraná"* (somente arquivos novos adicionados — Regra 19; IDs internos e e-mails institucionais mantidos fora do repositório público pela Regra 22):
  - `comparativo-2026-12-15.md`: comparativo trimestral com portais do estado + Mapa do Turismo 2026.
  - `contatos-institucionais-2026-12-15.csv`: 399 municípios conferidos nos portais `.pr.gov.br` (313 portais lidos, 182 com e-mail institucional direto, zero e-mails pessoais — Regra 22).
  - `autores-por-cidade-2026-12-15.csv`: recorte de trabalhos `pronto`/`restricao` não-IBGE para apoio aos convites da Frente 03 (Regra 17; não representa o acervo completo).
