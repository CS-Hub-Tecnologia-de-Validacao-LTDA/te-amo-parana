# Placar: como saber se estamos à frente

Estado: **atualizado em 16/12/2026** (após execução das Frentes 01–13, Higiene H1–H8, Unificação M1–M8, Plano 13c–15 e **Plano 17: P17.0, P17.1, P17.2/D21, P17.6, P17.7, P17.8A, P17.9 e P17.10**). Ponto de partida: 14/12/2026.

"Superar o que tem de melhor no estado em todos os aspectos" só vale se der para medir. Este placar traz o ponto de partida (14/12/2026), o valor real medido em 16/12/2026, a meta e como medir. Nenhum número entra aqui sem medição ou leitura direta na fonte.

| Aspecto | Partida (14/12/2026) | Medido (16/12/2026) | Meta | Referência | Como medir | Frente |
|---|---|---|---|---|---|---|
| Municípios com página, nível principal | 145 | **273** (critério único D21: ≥ 2 pesquisas próprias `lugar`) | manter rigor D21 | a medir | `resumo.cidades` | 01, P17.2 |
| Municípios com página, segundo nível (regional) | 0 | **72** (total **345/399 = 86,5%**; 54 em `sem-pesquisa-suficiente.csv`) | cobrir com honestidade de fonte | a medir | `resumo.cidadesRegionais` | 01b, P17.2 |
| Cidades que subiram do segundo nível ao principal | 0 | **1** (Antônio Olinto na Onda 8; reclassificação D21 em 16/12: 25 ao segundo nível e 32 saíram da rede) | crescer só com 2+ pesquisas próprias `lugar` | não se aplica | relatório de cada onda / D21 | 01b, 03, P17.2 |
| Municípios com texto de guia escolar | 37 | **345 de 345 (100%)** | todos os da rede | não têm | `leituras-cidades.json` | 02 |
| Municípios principais com menos de 2 trabalhos `pronto` (qualquer `tipo`) | 9 | **0** | 0 | não se aplica | `pnpm qualidade:check` (`eixos-escola.json`) | 02, 13c |
| Municípios principais com só 1 `pesquisa` `pronto` (`tipo` = `pesquisa`, qualquer escopo) | não medido | **0** (0 sem reserva regional; `cidades-uma-pesquisa.csv`) | 0 (travado em CI pela D21) | não se aplica | `pnpm qualidade:check` + CI | 13c, P17.2 |
| Municípios principais com só 1 `pesquisa` própria `pertinencia: lugar` (1/2/3/4/5+) | não medido | **0** (0 / 183 / 61 / 19 / 10; `09-principais-uma-pesquisa-lugar.csv`) | 0 (travado em CI pela D21) | não se aplica | `pnpm qualidade:check` + CI | 14 (F2), P17.2 |
| Referências distintas (obras) no acervo | não separado | **1.922 obras** (**1.561** `pesquisa` + 361 outras fontes; `1.252 pronto`, `10 restricao`, `482 complementar`, `178 conferir`; `205 nc`) | rigor na fonte | não têm | `resumoContagens.obras` / `porTipo` | 01, 13b, 13c, P17.2 |
| Vínculos obra×cidade (linhas em `porCidade` + recortes à parte em `porRecorte`) | 1.328 | **2.149 vínculos** (`1.326 pronto`, `10 restricao`, `609 complementar`, `204 conferir`; `228 nc`; `conf`: 2.136 `agente` / 17 `claude` / 0 `humano`) + **4 vínculos em recortes regionais** (`porRecorte`) | ampliar `conf: claude` e `humano` | não têm | `resumoContagens.vinculos` / `confPorGrau` | 01, 02, P17.1, P17.2 |
| Lugares com ponto no mapa | 322 | **335** (em 121 cidades; +13 museus municipais Mapa26 no Lote 7c) | registrar, sem meta de volume | a medir | `atrativos.json` | 01, 02 |
| Fichas com acessibilidade descrita por fonte | 17 (texto) / 0 estruturadas | **17 estruturadas com fonte** (18 descrições existentes; 0 placeholders genéricos) | 150 (cresce via Frente 03) | a medir | campo `acessibilidade` | 02, 04 |
| Fichas com foto de licença livre ou cedida | 122 | **134** (171 fotos totais; +12 Wikimedia Commons conferidas no Lote 7b) | 250 (cresce via cessões) | a medir | campo `fotoPrincipal` | 02 |
| Fichas com data real da última conferência | 0 | **147** (PRs #21–#45, Lote 7a e Lote 7c; demais sem data inventada) | todas | a medir | campo `conferidoEm` | 10 |
| Acessibilidade do site (critérios WCAG 2.1 AA em 11 páginas-tipo) | não medida | **Medida em `medicoes/a11y-2026-12-15.md` — 0 falhas de contraste** (Chrome headless: 4.308 elementos, mín. 5,82:1 padrão e 13,96:1 alto contraste; 16px, barra A/A+/A++, VLibras sob demanda, teclado no mapa, `/acessibilidade/`) | sem falha grave | Viaje Paraná/SETU têm barra + VLibras | frente 04 + Chrome CDP | 04, M8 |
| Idiomas | 1 | **3 (`pt-BR`, `en`, `es` — 136 páginas: capa, Sobre, 40 fichas e 26 rotas em EN/ES, com os mesmos totais do português e `translation pending` / `traducción pendiente` nos itens em português)** | 3 (pt, en, es), D4, P17.10 | Viaje Paraná tem GTranslate e material em en/es | páginas com `hreflang` | 05, P17.10 |
| Festas por cidade com fonte oficial | 12 | **318 festas em 165 cidades** (`/festas/` + bloco por cidade) | uma por cidade com fonte | Secretaria de Turismo tem calendário | `festas.json` | 06 |
| Dados para baixar | 0 | **4 arquivos abertos CC BY 4.0** (`lugares.csv`, `lugares.geojson`, `cidades.csv`, `referencias.csv` com coluna `tipo` + `/dados/` com `Dataset` JSON-LD) | conjunto completo, D5 | nenhum portal estadual oferece | `/dados/` | 07, M6c |
| Velocidade no celular (LCP 4G) | não medida | **8/8 páginas < 2,5 s** (652 ms a 2.496 ms; CLS ≤ 0,0155 — `medicoes/velocidade-2026-12-15.md`) | abaixo de 2,5 s nas 8 páginas | comparativo no Drive (`comparativo-2026-12-15.md`) | Chrome headless mobile 4G, 3 rodadas | 10 |
| Links de fonte quebrados (`404`/`410`) | não medido | **0,00%** (0 de 2.584 URLs únicas — `medicoes/links-2026-12-15.md`, zerado em P10a/P10b) | menos de 2% | não se aplica | frente 12, passo 7 | 12, 13c |
| Correções recebidas e aplicadas com crédito | 5 respostas em 14/12/2026 | **6 fichas com `confirmadoPor`** + `/quem-ajuda/` + canal `mailto:contato@ncs.org.br` + listas internas de prefeituras (313 portais / 182 e-mails) e autores (1.029 trabalhos) no Drive | crescer (envios mediante aprovação do Guilherme — Regra 17) | não têm | registro da frente 03 | 03 |
| Cidades principais com só 1 pesquisa própria (fora o IBGE) | não medido | **0** (`medicoes/qualidade-2026-12-16.md`; zerado por D21) | 0 | não se aplica | `pnpm qualidade:check` | 13, P17.2 |
| Trabalhos `pronto` sem `escopo` (não-IBGE / IBGE) | não medido | **0** / 0 | 0 | não se aplica | `pnpm qualidade:check` | 13 |
| Créditos com link que não leva ao trabalho, ou sem link (total / `pronto`) | não medido | **7** (**0** `pronto` — 7 publicações Museu SJP com 403) | 0 | não se aplica | `pnpm qualidade:check` | 13, 13c |
| Ocorrências de gênero adivinhado (`leituras-cidades` / `eixos-escola`) | não medido | **0 / 0** (zerado em M7, PR #100) | 0 | não se aplica | `pnpm qualidade:check` + CI | 13, M7 |
| Leituras que abrem com o IBGE | não medido | **0 de 345 (0,0%)** | no máximo 10% | os portais do estado abrem pelo histórico oficial | `pnpm qualidade:check` | 13 |
| NREs com prefixo `NRE ` / campos legados (`fase`, `papel`, `f`) | não medido | **0** / **0** (zerados em M2 e M5, PRs #93 e #96) | 0 | não se aplica | `pnpm qualidade:check` + CI | 13, M2, M5 |
| Uso do site | não medido | **Contador agregado sem cookies/PII** (`src/lib/usoNcs.ts` → Relato de Impacto NCS, D8) | acompanhamento contínuo | não se aplica | Relato de Impacto NCS | — |
| Alarme de lote do Claude (regra 25 / P17.9) | 0 | **1 lote passado no alarme** (L6 em #167: 11/11 `confere` em `leitura-claude-t2-7.csv`; alarme não marca restante da base como conferido) | 100% nas cidades do piloto (P17.4) | não se aplica | `trabalho/qualidade/*/leitura-claude-*.csv` | 15, P17.9 |
| Fichas já no ar lidas na fonte (`conf: claude` / `conf: humano`) | 0 | **17 `claude` / 0 `humano`** (de 2.149 vínculos na rede) | 100% nas cidades do piloto + amostra 60 fichas humanas | não se aplica | `pnpm qualidade:check` (`confPorGrau`) | P17.1, P17.4, P17.8 |
| Como citar, versão datada e metadados de DOI | não havia | **`/como-citar/`, `edicao.json` (2026.12), `CITATION.cff`, `.zenodo.json` no ar; DOI travado até leitura humana (P17.8)** | DOI publicado pelo Guilherme após P17.8 | Atlas RS tem ISBN; nenhum atlas estadual achado tem DOI de dados | repositório e site | 15, P2, P17.8 |
| Uso em sala de aula documentado | não medido | **protocolo e roteiro 6º–9º ano versionados (fev/2027, 4 metas — P17.6); nenhuma aula aplicada ainda** | 2 a 3 professores, 1 aula cada (modo A) | não se aplica | `docs/piloto/protocolo.md` | 15, P6, P17.6 |

## Regras do placar

- Número sem fonte não entra.
- Onde o crescimento depende de respostas externas (acessibilidade física de 150 fichas, novas fotografias cedidas, envio de e-mails a prefeituras/NREs/pesquisadores pela Regra 17) ou formalização jurídica (D11), o placar registra o valor real de hoje sem projeção artificial.
- Volume não é meta onde volume pode baixar a qualidade: lugares no mapa e pesquisas têm "registrar" ou "crescer", nunca um número a bater a qualquer custo.
