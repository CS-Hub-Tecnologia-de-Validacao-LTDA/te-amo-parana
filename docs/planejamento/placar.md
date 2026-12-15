# Placar: como saber se estamos à frente

Estado: **atualizado em 15/12/2026** (após execução integral das Frentes 01, 01b, 02, 03, 04, 05, 06, 07, 08, 09, 10, 11 e 12 — PRs #53 a #77). Ponto de partida: 14/12/2026.

"Superar o que tem de melhor no estado em todos os aspectos" só vale se der para medir. Este placar traz o ponto de partida (14/12/2026), o valor real medido em 15/12/2026, a meta e como medir. Nenhum número entra aqui sem medição ou leitura direta na fonte.

| Aspecto | Partida (14/12/2026) | Medido (15/12/2026) | Meta | Referência | Como medir | Frente |
|---|---|---|---|---|---|---|
| Municípios com página, nível principal | 145 | **357** | cerca de 300 | a medir | `resumo.cidades` | 01 |
| Municípios com página, segundo nível (regional) | 0 | **24** (total **381/399 = 95,5%**) | os restantes, até somar 380 a 399 | a medir | `resumo.cidadesRegionais` | 01b |
| Cidades que subiram do segundo nível ao principal | 0 | **0** (18 em `sem-pesquisa-suficiente.csv`) | crescer | não se aplica | relatório de cada onda | 01b, 03 |
| Municípios com texto de guia escolar | 37 | **381 de 381 (100%)** | todos os da rede | não têm | `leituras-cidades.json` | 02 |
| Municípios principais com menos de 2 pesquisas `pronto` | 9 | **0** | 0 | não se aplica | `eixos-escola.json`, `porCidade` | 02 |
| Pesquisas creditadas (vínculos obra×cidade; obras distintas: **1.883**, ver [13b](13b-numeros-do-site.md)) | 1.328 | **2.116** (`1.276 pronto`, `13 restricao`, `629 complementar`, `198 conferir`) | crescer a cada onda | não têm | `acervo-academico.json` | 01, 02 |
| Lugares com ponto no mapa | 322 | **322** (em 108 cidades) | registrar, sem meta de volume | a medir | `atrativos.json` | 01, 02 |
| Fichas com acessibilidade descrita por fonte | 17 (texto) / 0 estruturadas | **8 estruturadas com fonte** (17 descrições existentes) | 150 (cresce via Frente 03) | a medir | campo `acessibilidade` | 02, 04 |
| Fichas com foto de licença livre ou cedida | 122 | **122** (159 fotos totais) | 250 (cresce via cessões) | a medir | campo `fotoPrincipal` | 02 |
| Fichas com data real da última conferência | 0 | **126** (via PRs #21–#45; demais sem data inventada) | todas | a medir | campo `conferidoEm` | 10 |
| Acessibilidade do site (WCAG 2.1 AA nas 8 páginas-tipo) | não medida | **Medida em `medicoes/a11y-2026-12-14.md` — 0 falhas graves** (16px, contraste ≥4,5:1, barra A/A+/A++, alto contraste, VLibras sob demanda, teclado no mapa, `/acessibilidade/`) | sem falha grave | Viaje Paraná/SETU têm barra + VLibras | frente 04, passo 1 | 04 |
| Idiomas | 1 | **3 (`pt-BR`, `en`, `es` — 112 páginas, 40 fichas + 14 rotas + capa + Sobre)** | 3 (pt, en, es), D4 | Viaje Paraná tem GTranslate e material em en/es | páginas com `hreflang` | 05 |
| Festas por cidade com fonte oficial | 12 | **318 festas em 165 cidades** (`/festas/` + bloco por cidade) | uma por cidade com fonte | Secretaria de Turismo tem calendário | `festas.json` | 06 |
| Dados para baixar | 0 | **4 arquivos abertos CC BY 4.0** (`lugares.csv`, `lugares.geojson`, `cidades.csv`, `referencias.csv` + `/dados/` com `Dataset` JSON-LD) | conjunto completo, D5 | nenhum portal estadual oferece | `/dados/` | 07 |
| Velocidade no celular (LCP 4G) | não medida | **8/8 páginas < 2,5 s** (652 ms a 2.496 ms; CLS ≤ 0,0155 — `medicoes/velocidade-2026-12-15.md`) | abaixo de 2,5 s nas 8 páginas | comparativo no Drive (`comparativo-2026-12-15.md`) | Chrome headless mobile 4G, 3 rodadas | 10 |
| Links de fonte quebrados (`404`/`410`) | não medido | **1,45%** (36 de 2.489 URLs únicas — `medicoes/links-2026-12-15.md`) | menos de 2% | não se aplica | frente 12, passo 7 | 12 |
| Correções recebidas e aplicadas com crédito | 5 respostas em 14/12/2026 | **6 fichas com `confirmadoPor`** + `/quem-ajuda/` + canal `mailto:contato@ncs.org.br` + listas internas de prefeituras (313 portais / 182 e-mails) e autores (1.029 trabalhos) no Drive | crescer (envios mediante aprovação do Guilherme — Regra 17) | não têm | registro da frente 03 | 03 |
| Cidades principais com só 1 pesquisa própria (fora o IBGE) | não medido | **98** (`dados/qualidade-2026-12-15/01-…`) | diminuir a cada onda | não se aplica | frente 13, passo 20 | 13 |
| Trabalhos `pronto` sem `escopo` | não medido | **493** | 0 | não se aplica | frente 13, passo 20 | 13 |
| Créditos com link que não leva ao trabalho, ou sem link | não medido | **23** | 0 | não se aplica | frente 13, passo 20 | 13 |
| Frases de leitura com gênero adivinhado | não medido | **24** | 0 | não se aplica | frente 13, passo 20 | 13 |
| Leituras que abrem com o IBGE | não medido | **115 de 381 (30%)** | no máximo 10% | os portais do estado abrem pelo histórico oficial | frente 13, passo 20 | 13 |
| Uso do site | não medido | **Contador agregado sem cookies/PII** (`src/lib/usoNcs.ts` → Relato de Impacto NCS, D8) | acompanhamento contínuo | não se aplica | Relato de Impacto NCS | — |

## Regras do placar

- Número sem fonte não entra.
- Onde o crescimento depende de respostas externas (acessibilidade física de 150 fichas, novas fotografias cedidas, envio de e-mails a prefeituras/NREs/pesquisadores pela Regra 17) ou formalização jurídica (D11), o placar registra o valor real de hoje sem projeção artificial.
- Volume não é meta onde volume pode baixar a qualidade: lugares no mapa e pesquisas têm "registrar" ou "crescer", nunca um número a bater a qualquer custo.
