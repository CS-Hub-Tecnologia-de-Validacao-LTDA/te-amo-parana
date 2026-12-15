# 00 · Estado atual (15/12/2026)

## Números no ar

| Item | Valor | Onde está |
|---|---|---|
| Cidades na rede | **381 de 399 (95,5%)** | `src/data/rede-parana.json` (`357 principais` + `24 regionais`) |
| Cidades com lugar no mapa | **108** | `noMapa: true` em `rede-parana.json` |
| Cidades que entraram pelas pesquisas (nível principal sem mapa) | **249** | `noMapa: false`, `nivel` principal |
| Cidades no segundo nível (pesquisas da região) | **24** | `nivel: "regional"` em `rede-parana.json` ([01b](01b-segundo-nivel.md)) |
| Municípios fora da rede (lista transparente) | **18** | [dados/sem-pesquisa-suficiente.csv](dados/sem-pesquisa-suficiente.csv) |
| Cidades com texto de guia escolar e pergunta de estudo | **381 de 381 (100%)** | `src/data/leituras-cidades.json` (`{ texto, pergunta }`) |
| Lugares no mapa | **322** | `src/data/atrativos.json` + `atrativos-detalhes.json` |
| Fichas com acessibilidade estruturada com fonte | **8** (17 descrições de texto no acervo) | `acessibilidade` em `atrativos-detalhes.json` |
| Fichas com data real de conferência (`conferidoEm`) | **126** | `atrativos-detalhes.json` (PRs #21–#45) |
| Fichas com confirmação institucional (`confirmadoPor`) | **6** | `atrativos-detalhes.json` + `/quem-ajuda/` |
| Fichas com foto principal / total de fotos abertas | **122 / 159** | `src/data/fotos.json` |
| Referências distintas (obras) | **1.878** (`1.198 pronto`, `11 restricao`, `500 complementar`, `169 conferir`; `856` pri A, `191` nc) | `src/data/eixos-escola.json` + `acervo-academico.json` |
| Distribuição das 1.878 obras por `tipo` | **1.486** `pesquisa`, **313** `dado_oficial`, **42** `poder_publico`, **14** `noticia`, **12** `registro_inpi`, **9** `editorial_institucional`, **2** `norma` | `resumoContagens.porTipo` em `eixos-escola.json` |
| Vínculos obra×cidade (`porCidade`) + recortes (`porRecorte`) | **2.108** (`1.278 pronto`, `11 restricao`, `625 complementar`, `194 conferir`; `917` pri A, `214` nc) + **4** em recortes (`Oeste do Paraná`) | `src/data/eixos-escola.json` |
| Rotas e passeios imprimíveis | **26** (`14 estaduais` + `12 regionais`) | `src/data/roteiros.json` + `passeios.json` |
| Festas fixas anuais com fonte oficial | **318 festas em 165 cidades** | `src/data/festas.json` + `/festas/` |
| Páginas traduzidas (`/en/` e `/es/`) | **112 páginas** (40 fichas + 14 rotas + capa + Sobre × 2) | `src/data/i18n/` + `scripts/idiomas.mjs` |
| Conjuntos de dados abertos (CC BY 4.0) | **4 arquivos** (`lugares.csv`, `lugares.geojson`, `cidades.csv`, `referencias.csv`) | `/dados/` + `scripts/dados-abertos.mjs` |
| Eixos / territórios turísticos / NREs mapeados | **9 / 18 (399/399) / 32 (399/399)** | `src/data/territorios-oficiais.json` + `src/data/nre-municipios.json` |
| Mapa do Turismo Brasileiro 2026 (PR) | **166 municípios** | `src/data/mapa-turismo-2026.json` |
| "Minha cidade" | **399 municípios** | `src/components/MinhaCidade.ts` |

## Qualidade dos dados (15/12/2026, pós-M1–M8)

Medição gerada por `pnpm qualidade:check` (`scripts/conferir-qualidade.mjs`) sobre `src/data/`. Plano em [13-qualidade-dos-dados.md](13-qualidade-dos-dados.md), resumo em [medicoes/qualidade-2026-12-15.md](medicoes/qualidade-2026-12-15.md) e listas detalhadas em `trabalho/qualidade/2026-12-15/`.

| Item | Valor |
|---|---|
| Cidades principais com só 1 trabalho `pronto` próprio que não é do IBGE | **103** |
| Trabalhos `pronto` sem `escopo` (não-IBGE / IBGE) | **231** / 0 |
| `pronto` com `escopo: municipio` cujo crédito e ponto não citam o município | **108** |
| Vínculos em URL usada em ≥ 3 cidades | **155** |
| Créditos com link que não leva ao trabalho, ou sem link (total / `pronto`) | **7** (**0** `pronto` — zerado em P10a) |
| Ocorrências de gênero adivinhado (`leituras-cidades.json` / `eixos-escola.json`) | **0** / **0** (zerado em M7, PR #100) |
| Leituras que abrem com o IBGE | **155 de 381** |
| Linhas com resumo `tx` repetido (total / mesma cidade) | **87** (**0** na mesma cidade) |
| NREs distintos (brutos / limpos / com prefixo `NRE `) | **32** / **32** / **0** (zerado em M2, PR #93) |
| Campos legados (`f`, `fase`, `papel`, `papeis`, `faseLabel`, selos `"Fase 1"`) | **0** (zerado em M5, PR #96) |
| Cidades da rede sem lugar no mapa | **273** (93 no Mapa do Turismo 2026) |

## Páginas geradas no build

- **1.023 páginas indexáveis** (**1.476 HTML totais**), distribuídas em `<sitemapindex>` com 6 sub-sitemaps (`sitemap-cidades.xml`, `sitemap-lugares.xml`, `sitemap-rotas.xml`, `sitemap-eixos.xml`, `sitemap-idiomas.xml`, `sitemap-geral.xml`) + `sitemap-imagens.xml`.
- Hubs estaduais: `/`, `/lugares/`, `/passeios/`, `/bussola/`, `/atlas/`, `/escola/`, `/festas/`, `/dados/`, `/quem-ajuda/`, `/acessibilidade/`, `/agenda-2030/`, `/sobre/`, `/en/`, `/es/`.
- 381 páginas `/cidade/<slug>/` (com território oficial SETU, NRE oficial SEED-PR, selo Mapa do Turismo 2026 quando aplicável, linhas temáticas, bloco *"Para levar a turma"*, festas da cidade, folhas A4 imprimíveis com mapa SVG + QR e link *"Sugerir correção"*).
- 322 fichas `/lugar/<id>/`, 26 rotas imprimíveis `/passeios/<id>/`, 9 eixos `/eixo/<id>/` (com sequência geográfica leste → oeste), 18 territórios `/territorio/<slug>/`, 10 aulas `/aula/<id>/`, 5 cadernos `/quarto-ano/<slug>/`, 112 páginas `/en/` e `/es/`.
- Índice de busca global `dist/busca.json` (`2.333 itens`, `184,4 KB gz`).

## Como testar

- `pnpm check` — executa toda a cadeia abaixo em sequência:
  - `pnpm typecheck` (`tsc --noEmit`)
  - `pnpm test` (`97/97` testes unitários em 20 arquivos de `tests/`)
  - `pnpm build` (Vite + `scripts/edicao.mjs`, incluindo geração de `/dados/`, `/en/`, `/es/`, busca, eixos sob demanda e sitemaps)
  - `pnpm test:seo` (`12/12` testes pós-build em 3 arquivos: `tests/seo.test.mjs`, `tests/peso-bundle.test.mjs` e `tests/dados-abertos.test.mjs`)
- `pnpm qualidade:check` — geração offline das listas e do resumo em `docs/planejamento/medicoes/qualidade-AAAA-MM-DD.md` (`scripts/conferir-qualidade.mjs`).
- `pnpm links:check` — checagem manual de links externos (`scripts/conferir-links.mjs`, fora do CI).
- O CI `verificar` executa toda a cadeia acima em cada PR. Publicação automática pela Cloudflare Pages ao mesclar na `main`.
- No ar: `https://ncs.org.br/te-amo-parana/`.

## Material interno fora do repositório (Google Drive)

Pasta *"Team Olondrina — Expansão Paraná"* (somente arquivos novos adicionados — Regra 19; IDs internos mantidos fora do repositório público pela Regra 22):
- `comparativo-2026-12-15.md`: comparativo trimestral com portais do estado + Mapa do Turismo 2026.
- `contatos-institucionais-2026-12-15.csv`: 399 municípios conferidos nos portais `.pr.gov.br` (313 portais lidos, 182 com e-mail institucional direto, zero e-mails pessoais — Regra 22).
- `autores-por-cidade-2026-12-15.csv`: recorte filtrado de 1.029 trabalhos `pronto`/`restricao` não-IBGE em 381 cidades para apoio aos convites da Frente 03 (Regra 17; não representa o acervo completo).
