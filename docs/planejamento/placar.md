# Placar: como saber se estamos à frente

Estado: **atualizado em 15/12/2026** (após execução integral das Frentes 01–13, série Higiene H1–H8, Unificação Metodológica M1–M8 e Plano 13c Lotes 1–7 — PRs #53 a #125). Ponto de partida: 14/12/2026.

"Superar o que tem de melhor no estado em todos os aspectos" só vale se der para medir. Este placar traz o ponto de partida (14/12/2026), o valor real medido em 15/12/2026, a meta e como medir. Nenhum número entra aqui sem medição ou leitura direta na fonte.

| Aspecto | Partida (14/12/2026) | Medido (15/12/2026) | Meta | Referência | Como medir | Frente |
|---|---|---|---|---|---|---|
| Municípios com página, nível principal | 145 | **329** | cerca de 300 | a medir | `resumo.cidades` | 01 |
| Municípios com página, segundo nível (regional) | 0 | **48** (total **377/399 = 94,5%**) | os restantes, até somar 380 a 399 | a medir | `resumo.cidadesRegionais` | 01b |
| Cidades que subiram do segundo nível ao principal | 0 | **1** (Antônio Olinto; 22 em `sem-pesquisa-suficiente.csv`) | crescer | não se aplica | relatório de cada onda | 01b, 03 |
| Municípios com texto de guia escolar | 37 | **377 de 377 (100%)** | todos os da rede | não têm | `leituras-cidades.json` | 02 |
| Municípios principais com menos de 2 trabalhos `pronto` (qualquer `tipo`) | 9 | **0** | 0 | não se aplica | `pnpm qualidade:check` (`eixos-escola.json`) | 02, 13c |
| Municípios principais com só 1 `pesquisa` `pronto` (`tipo` = `pesquisa`, qualquer escopo) | não medido | **20** (15 sem reserva regional; `cidades-uma-pesquisa.csv`) | diminuir; a cidade que não fechar segue a D12 | não se aplica | `pnpm qualidade:check` + CI | 13c |
| Municípios principais com só 1 `pesquisa` própria `pertinencia: lugar` (1/2/3/4/5+) | não medido | **40** (40 / 195 / 64 / 20 / 10; `09-principais-uma-pesquisa-lugar.csv`) | diminuir a cada lote (F2) | não se aplica | `pnpm qualidade:check` + CI | 14 (F2) |
| Referências distintas (obras) no acervo | não separado | **2.008 obras** (**1.615** `pesquisa` + 393 outras fontes; `1.334 pronto`, `10 restricao`, `482 complementar`, `182 conferir`; `209 nc`) | crescer com rigor | não têm | `resumoContagens.obras` / `porTipo` | 01, 13b, 13c |
| Vínculos obra×cidade (linhas em `porCidade` + recortes à parte em `porRecorte`) | 1.328 | **2.239 vínculos** (`1.408 pronto`, `10 restricao`, `612 complementar`, `209 conferir`; `232 nc`) + **4 vínculos em recortes regionais** (`porRecorte`) | crescer a cada onda | não têm | `resumoContagens.vinculos` / `vinculosRecorte` | 01, 02, 13b, 13c |
| Lugares com ponto no mapa | 322 | **335** (em 121 cidades; +13 museus municipais Mapa26 no Lote 7c) | registrar, sem meta de volume | a medir | `atrativos.json` | 01, 02 |
| Fichas com acessibilidade descrita por fonte | 17 (texto) / 0 estruturadas | **17 estruturadas com fonte** (18 descrições existentes; 0 placeholders genéricos) | 150 (cresce via Frente 03) | a medir | campo `acessibilidade` | 02, 04 |
| Fichas com foto de licença livre ou cedida | 122 | **134** (171 fotos totais; +12 Wikimedia Commons conferidas no Lote 7b) | 250 (cresce via cessões) | a medir | campo `fotoPrincipal` | 02 |
| Fichas com data real da última conferência | 0 | **147** (PRs #21–#45, Lote 7a e Lote 7c; demais sem data inventada) | todas | a medir | campo `conferidoEm` | 10 |
| Acessibilidade do site (critérios WCAG 2.1 AA em 11 páginas-tipo) | não medida | **Medida em `medicoes/a11y-2026-12-15.md` — 0 falhas de contraste** (Chrome headless: 4.308 elementos, mín. 5,82:1 padrão e 13,96:1 alto contraste; 16px, barra A/A+/A++, VLibras sob demanda, teclado no mapa, `/acessibilidade/`) | sem falha grave | Viaje Paraná/SETU têm barra + VLibras | frente 04 + Chrome CDP | 04, M8 |
| Idiomas | 1 | **3 (`pt-BR`, `en`, `es` — 112 páginas, 40 fichas + 14 rotas + capa + Sobre)** | 3 (pt, en, es), D4 | Viaje Paraná tem GTranslate e material em en/es | páginas com `hreflang` | 05 |
| Festas por cidade com fonte oficial | 12 | **318 festas em 165 cidades** (`/festas/` + bloco por cidade) | uma por cidade com fonte | Secretaria de Turismo tem calendário | `festas.json` | 06 |
| Dados para baixar | 0 | **4 arquivos abertos CC BY 4.0** (`lugares.csv`, `lugares.geojson`, `cidades.csv`, `referencias.csv` com coluna `tipo` + `/dados/` com `Dataset` JSON-LD) | conjunto completo, D5 | nenhum portal estadual oferece | `/dados/` | 07, M6c |
| Velocidade no celular (LCP 4G) | não medida | **8/8 páginas < 2,5 s** (652 ms a 2.496 ms; CLS ≤ 0,0155 — `medicoes/velocidade-2026-12-15.md`) | abaixo de 2,5 s nas 8 páginas | comparativo no Drive (`comparativo-2026-12-15.md`) | Chrome headless mobile 4G, 3 rodadas | 10 |
| Links de fonte quebrados (`404`/`410`) | não medido | **0,00%** (0 de 2.584 URLs únicas — `medicoes/links-2026-12-15.md`, zerado em P10a/P10b) | menos de 2% | não se aplica | frente 12, passo 7 | 12, 13c |
| Correções recebidas e aplicadas com crédito | 5 respostas em 14/12/2026 | **6 fichas com `confirmadoPor`** + `/quem-ajuda/` + canal `mailto:contato@ncs.org.br` + listas internas de prefeituras (313 portais / 182 e-mails) e autores (1.029 trabalhos) no Drive | crescer (envios mediante aprovação do Guilherme — Regra 17) | não têm | registro da frente 03 | 03 |
| Cidades principais com só 1 pesquisa própria (fora o IBGE) | não medido | **35** (`medicoes/qualidade-2026-12-15.md`) | diminuir a cada onda | não se aplica | `pnpm qualidade:check` | 13 |
| Trabalhos `pronto` sem `escopo` (não-IBGE / IBGE) | não medido | **0** / 0 | 0 | não se aplica | `pnpm qualidade:check` | 13 |
| Créditos com link que não leva ao trabalho, ou sem link (total / `pronto`) | não medido | **7** (**0** `pronto` — 7 publicações Museu SJP com 403) | 0 | não se aplica | `pnpm qualidade:check` | 13, 13c |
| Ocorrências de gênero adivinhado (`leituras-cidades` / `eixos-escola`) | não medido | **0 / 0** (zerado em M7, PR #100) | 0 | não se aplica | `pnpm qualidade:check` + CI | 13, M7 |
| Leituras que abrem com o IBGE | não medido | **0 de 377 (0,0%)** | no máximo 10% | os portais do estado abrem pelo histórico oficial | `pnpm qualidade:check` | 13 |
| NREs com prefixo `NRE ` / campos legados (`fase`, `papel`, `f`) | não medido | **0** / **0** (zerados em M2 e M5, PRs #93 e #96) | 0 | não se aplica | `pnpm qualidade:check` + CI | 13, M2, M5 |
| Uso do site | não medido | **Contador agregado sem cookies/PII** (`src/lib/usoNcs.ts` → Relato de Impacto NCS, D8) | acompanhamento contínuo | não se aplica | Relato de Impacto NCS | — |
| Lotes mesclados com leitura do Claude (regra 25) | 0 | **0 de 5** (L5 a L9) | 5 de 5, cada um com 5 fichas `confere` | não se aplica | `trabalho/qualidade/*/leitura-claude-*.csv` | 15, P1 |
| Fichas já no ar lidas na fonte, amostra retroativa L1–L4 | 0 | **0 de 20** | 20, erros corrigidos e listados na errata | não se aplica | `leitura-claude-retro-l1-l4.csv` | 15, P1 |
| Como citar, versão datada e metadados de DOI | não havia | **ausentes** | `/como-citar/`, `edicao.json`, `CITATION.cff`, `.zenodo.json` no ar; DOI publicado pelo Guilherme | Atlas RS tem ISBN; nenhum atlas estadual achado tem DOI de dados | repositório e site | 15, P2 |
| Uso em sala de aula documentado | não medido | **nenhum registro** | ao menos 1 aula com ficha de observação do professor (modo A) | não se aplica | `docs/piloto/` | 15, P6 |

## Regras do placar

- Número sem fonte não entra.
- Onde o crescimento depende de respostas externas (acessibilidade física de 150 fichas, novas fotografias cedidas, envio de e-mails a prefeituras/NREs/pesquisadores pela Regra 17) ou formalização jurídica (D11), o placar registra o valor real de hoje sem projeção artificial.
- Volume não é meta onde volume pode baixar a qualidade: lugares no mapa e pesquisas têm "registrar" ou "crescer", nunca um número a bater a qualquer custo.
