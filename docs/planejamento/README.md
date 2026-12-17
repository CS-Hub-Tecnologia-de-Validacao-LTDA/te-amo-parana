# Planejamento do Te Amo Paraná

Versão 5 · 16/12/2026 · **Planos 01–18 concluídos no escopo técnico** (PRs #53 a #199): **328 de 399 cidades na rede** (`250 principais` sob critério único D21 + `78 regionais`; `71` em `sem-pesquisa-suficiente.csv` com `/cidades-em-pesquisa/` e 301), **335 lugares em 121 cidades no mapa** (`119` na rede + `2` em `/cidades-em-pesquisa/`), **1.862 obras distintas** (**1.516 pesquisas** + 346 outras fontes públicas; **2.089 vínculos** por cidade + 4 em recortes regionais), **26 rotas**, **313 festas em 165 cidades**, **3 idiomas** (`136 páginas` EN/ES com os mesmos totais do português e suporte a `leituraAprofundada`), **dados abertos CC BY 4.0** (`/dados/`), **acessibilidade (critérios WCAG 2.1 AA + contraste medido + VLibras sob demanda)** e **LCP < 2,5 s em 8/8 páginas no 4G**.

Esta pasta guarda o plano para levar o Te Amo Paraná a ser referência pública sobre o Paraná, em rigor e uso escolar. O rumo do projeto, as palavras com sentido fixo e as narrativas superadas estão em [../NORTE.md](../NORTE.md); leia antes de tudo. Desde 17/12/2026 (D22): piloto no NRE de Londrina e todo o conteúdo marcado como revisado por agente até a revisão humana (regras 26 e 27; resumo em [../../AGENTS.md](../../AGENTS.md)). **Estado do Plano 18 em [18-execucao/README.md](18-execucao/README.md) e pendências para o piloto em [../piloto/README.md](../piloto/README.md).** Os números correntes ficam em [00-estado-atual.md](00-estado-atual.md) e no [placar.md](placar.md).

## A aposta

O Te Amo Paraná conta cada cidade pelo que se pesquisou sobre ela. Nenhum portal de turismo do estado faz isso. O comparativo de 14/12/2026 (frente 10) apontou lacunas em acessibilidade do site, idiomas, agenda e dados para baixar — lacunas cobertas em 14–15/12/2026 pelas frentes 04, 05, 06 e 07 (ver [placar.md](placar.md) e [10-velocidade-seo-comparativo.md](10-velocidade-seo-comparativo.md)).

## Como ler

| Nº | Frente | Arquivo | Estado (16/12/2026) | PRs |
|---|---|---|---|---|
| — | Norte: o rumo, as palavras com sentido fixo e o que foi superado | [../NORTE.md](../NORTE.md) | **ativo** | — |
| 00 | Estado atual e números consolidados | [00-estado-atual.md](00-estado-atual.md) | **atualizado (16/12/2026, pós-Plano 18)** | #77, #101, #199 |
| 01 | Cobertura pelas pesquisas até as 399 cidades | [01-cobertura-ondas.md](01-cobertura-ondas.md) | **concluída (328/399 = 82,2% sob D21)** | #46, #67–#74, #191, #195 |
| 01b | Segundo nível: a cidade pelas pesquisas da região | [01b-segundo-nivel.md](01b-segundo-nivel.md) | **concluída (78 cidades regionais sob D21)** | #56, #67–#74, #191, #195 |
| 02 | Profundidade por cidade: texto, eixos e roteiros | [02-profundidade-cidades.md](02-profundidade-cidades.md) | **concluída (328/328 textos, 0 perguntas > 25 pal., 26 rotas)** | #62–#65, #196 |
| 03 | Rede de gente: pesquisadores, NREs e prefeituras | [03-rede-de-gente.md](03-rede-de-gente.md) | **canais e bases concluídos (10 `confirmadoPor`; envios aguardam Regra 17)** | #61, #73, #192, #198 |
| 04 | Acessibilidade do site e VLibras | [04-acessibilidade.md](04-acessibilidade.md) | **concluída (critérios WCAG 2.1 AA, contraste real medido, VLibras sob demanda)** | #57, #58, #89, #101 |
| 05 | Inglês e espanhol | [05-idiomas.md](05-idiomas.md) | **concluída (136 páginas EN/ES + hreflang + `leituraAprofundada`)** | #75, #84, #99, #190, #196 |
| 06 | Festas por cidade | [06-festas-por-cidade.md](06-festas-por-cidade.md) | **concluída (313 festas em 165 cidades)** | #66, #85 |
| 07 | Dados abertos | [07-dados-abertos.md](07-dados-abertos.md) | **concluída (`/dados/` CC BY 4.0 + `tipo` + Dataset JSON-LD)** | #76, #93, #99 |
| 08 | Busca e filtros | [08-busca-filtros.md](08-busca-filtros.md) | **concluída (`busca.json` + filtros URL + filtro `tipo`)** | #58, #99 |
| 09 | PDF imprimível das rotas e das cidades | [09-pdf-rotas.md](09-pdf-rotas.md) | **concluída (26 rotas + 328 cidades A4 + SVG + QR + `quarto-ano.pdf` canônico)** | #59, #62, #93 |
| 10 | Velocidade, SEO e comparativo contínuo | [10-velocidade-seo-comparativo.md](10-velocidade-seo-comparativo.md) | **concluída (8/8 LCP < 2,5 s, sitemapindex, Mapa Turismo 2026)** | #60–#62 |
| 11 | Pendências herdadas das rodadas anteriores | [11-pendencias-herdadas.md](11-pendencias-herdadas.md) | **concluída (18/18 itens fechados + legados JSON removidos em M5)** | #55, #96 |
| 12 | Base para executar em escala | [12-base-para-escala.md](12-base-para-escala.md) | **concluída (integrador, guardas, mapa de 2.370 URLs)** | #53, #54, #77, #194 |
| 13 | Qualidade dos dados depois das ondas: base de cada cidade, escopo, links, textos e restos das narrativas superadas | [13-qualidade-dos-dados.md](13-qualidade-dos-dados.md) | **concluída (triagem integral D13/02b/02c + D21 + ordem das aulas)** | #81–#101, #191, #195 |
| 13b | Números do site: um número para cada coisa (obras, vínculos, cidades, rótulos, Erros 1–5) | [13b-numeros-do-site.md](13b-numeros-do-site.md) | **concluída (Erros 1 a 5 resolvidos e travados no CI)** | #91–#99, #101 |
| 13c | Plano depois da avaliação de 15/12/2026: tipo nas contagens, rótulo da aula, pertinência, linhas temáticas, aviso regional, recorte Oeste e números da capa | [13c-plano-avaliacao-15-12.md](13c-plano-avaliacao-15-12.md) | **concluída (lotes 1 a 7, PRs #104 a #124)** | #102–#124 |
| 14 | Profundidade e prova: segunda pesquisa nas cidades no mínimo, rastro em todo PR, classificação completa e leituras que cruzam pesquisas | [14-profundidade-e-prova.md](14-profundidade-e-prova.md) · execução em [14-execucao/](14-execucao/README.md) | **superada na fila pelo Plano 17/18 (parou crescimento por volume)** | #125–#167 |
| 15 | Prova pública: leitura do Claude antes de mesclar (regra 25), como citar, versão datada, metadados de DOI, erratas, artigo de metodologia, leitura humana final, piloto em escola e SETU por último | [15-prova-publica.md](15-prova-publica.md) · execução em [15-execucao/](15-execucao/README.md) | **base técnica concluída; leitura humana e piloto aguardam Guilherme** | #158–#197 |
| 16 | Rodada noturna de 15 para 16/12/2026: lotes N0 a N14 em ordem, critério de pronto, conferência do Claude e a lista do que é "praticamente pronto" | [16-rodada-noturna.md](16-rodada-noturna.md) | **encerrada pela prioridade do Plano 17** | #160–#167 |
| 17 | Rumo ao piloto: grau de conferência por ficha, critério único de cidade principal (D21), cidades do piloto 100% conferidas, leituras para o 6º ao 9º ano, protocolo com metas e leitura humana antes do DOI. **Passa à frente dos lotes restantes dos planos 14 a 16** | [17-rumo-ao-piloto.md](17-rumo-ao-piloto.md) | **P17.0–P17.3, P17.5–P17.7, P17.9–P17.10 feitos; P17.4 e P17.8 aguardam Guilherme** | #167, #184–#197 |
| 18 | Preparar o piloto em blocos grandes: kit das candidatas, mapa das fontes, triagem completa da D13 com régua dos casos limítrofes, leituras do 6º ao 9º ano e pacote da leitura humana. Continua o plano 17 | [18-preparar-o-piloto.md](18-preparar-o-piloto.md) · [18-execucao/](18-execucao/README.md) | **concluído (P18.1–P18.5)** | #193–#197, #199 |
| — | Decisões do Guilherme, abertas e tomadas | [decisoes.md](decisoes.md) | **D1–D10, D12, D13, D15–D18 e D21 decididas; D11, D14, D19 e D20 com Guilherme** | #53, #83, #191 |
| — | Placar: como saber se estamos à frente | [placar.md](placar.md) | **atualizado com medições reais (16/12/2026)** | #77, #101, #199 |
| — | Regras inegociáveis para quem executa | [regras.md](regras.md) | **ativa (guardas no CI)** | #54, #101, #186 |
| — | Modelos de brief, PR, relatório, mensagens e glossário | [modelos/](modelos/) | **completos (6 modelos)** | #73, #75, #101 |
| — | Dados auxiliares de planejamento (`sem-pesquisa-suficiente.csv` com 71 municípios, dicionário, listas da frente 13; bases oficiais promovidas para `src/data/`) | [dados/](dados/) | **completos** | #62–#76, #191, #195 |

## Ordem executada e próximos passos (16/12/2026)

1. **Concluído (14–16/12/2026):** Norte único, Regras e Decisões (D1–D10, D12–D13, D15–D18, D21); Frentes 01–13, Higiene H1–H8, Unificação Metodológica M1–M8, Planos 13b–15, tarefas técnicas do Plano 17 (P17.0–P17.3, P17.5–P17.7, P17.9–P17.10) e **Plano 18 completo (P18.1–P18.5, PRs #194–#199)**.
2. **Próximos passos (com o Guilherme — ver [../piloto/README.md](../piloto/README.md)):** escolher de 5 a 10 cidades em `docs/piloto/cidades-candidatas.md` (destrava P17.4 — conferência 100% pelo Claude), encaminhar o caderno da leitura humana (`docs/leitura-humana/caderno.html`) à Prof.ª Eliane (destrava P17.8 e DOI D19), assinar o termo Simprax–NCS (D11) e convidar 2 ou 3 professores para aplicar o piloto Modo A em fevereiro de 2027.

## Decisões que são do Guilherme

Todas estão em [decisoes.md](decisoes.md), com opções, escolha aplicada e o que cada uma trava. **D1 a D10 e D12 já foram decididas**; apenas **D11** (termo jurídico Simprax–NCS) e envios externos de e-mail (Regra 17) permanecem sob ação direta do Guilherme.

## Modelos

- [modelos/brief-onda.md](modelos/brief-onda.md): o texto que cada agente de pesquisa recebe numa onda.
- [modelos/integrar-onda.md](modelos/integrar-onda.md): as checagens para juntar a pesquisa aos dados do site.
- [modelos/checklist-pr.md](modelos/checklist-pr.md): o que conferir antes e depois de cada PR.
- [modelos/relatorio-onda.md](modelos/relatorio-onda.md): o registro de cada onda.
- [modelos/glossario-idiomas.md](modelos/glossario-idiomas.md): glossário trilíngue (PT/EN/ES) e termos proibidos (Regra 8).
- [modelos/mensagens-rede.md](modelos/mensagens-rede.md): modelos de rascunho para prefeituras, NREs e pesquisadores (sujeitos à Regra 17).

## Como cada frente está escrita

Todas seguem o mesmo molde: **objetivo**, **critério de pronto**, **passos executáveis** (numerados, cada um cabe num PR ou numa tarefa de agente), **riscos**, **dependências** e **como conferir no ar**.

## Como atualizar este plano

- Uma frente terminada ganha, no topo do arquivo, a linha `Estado: concluída em DD/MM/AAAA (PR #N)`.
- Números de partida mudam só em [00-estado-atual.md](00-estado-atual.md).
- Mudança de rumo do Guilherme entra no arquivo da frente, com a data e as palavras dele.

## O que mudou na versão 2 (14/12/2026)

Revisão do plano a pedido do Guilherme ("Lapide esse planejamento"). Principais mudanças:

- **Frente 12 nova**, antes das ondas: os maiores arquivos de dados são uma linha só e dariam conflito em PRs paralelos; o trabalho dos agentes ficava fora do repositório e se perdia; faltavam testes gerais para lugares sensíveis, links e palavras proibidas; a cota de busca acabava no meio das ondas.
- **Meta de cobertura honesta**: o critério atual leva a cerca de 300 cidades; chegar a quase todo o estado dependia da decisão D1, tomada às 19h do mesmo dia (segundo nível).
- **[decisoes.md](decisoes.md)** e **[placar.md](placar.md)** novos.
- **Fatos corrigidos (nota histórica de 14/12):** à época, Londrina ainda não tinha entradas em `porCidade` (resolvido posteriormente na Frente 02 — hoje tem 3 trabalhos `pronto`); Fazenda Rio Grande tinha 18 trabalhos sem `pronto`; o painel da escola já carregava sob demanda.
- **Ordem explícita** entre a mudança de formato de `leituras-cidades.json` (frente 02) e o integrador (frente 01).
- Limite de erro na revisão das ondas, plano de volta atrás, prioridade aos municípios do Mapa do Turismo e às sedes de NRE, títulos de pesquisa sem tradução, regras 20 a 23.

### Atualização de 14/12/2026, 19h

O Guilherme escolheu o **segundo nível** para chegar a quase todo o estado. Frente nova [01b-segundo-nivel.md](01b-segundo-nivel.md); frente 01, decisões, placar e modelos ajustados.

### Atualização de 14/12/2026, noite: pente fino

A pedido do Guilherme ("faça agora um pente fino no planejamento e na documentação como um todo para que não se mantenham narrativas conflitantes"), toda a documentação foi relida:

- **[../NORTE.md](../NORTE.md) novo**: o rumo em nove pontos, com as palavras dele, o sentido fixo de `pronto` e das outras marcas, e a tabela de narrativas superadas.
- **README da raiz**: endereço canônico `ncs.org.br/te-amo-parana` no lugar do domínio antigo; "fases" por eixo trocadas pelas ondas de pesquisa em dois níveis; contagem das pesquisas com o vocabulário do acervo.
- **Relatório de sondagem de 11/12/2026** marcado como registro histórico (7 eixos, numeração antiga).
- **Frentes 01, 02 e 12** ajustadas ao segundo nível; ordem entre a onda 2 e a frente 12 explicitada; regra 21 alinhada à decisão D9, que segue aberta.
- **Frente 11, item 18**: textos do site que ainda falam em "fases" e em "10 maiores cidades", para um PR de site.

## O que mudou em 15/12/2026, 9h

Leitura dos dados depois das ondas 2 a 8, a pedido do Guilherme (*"na perspectiva dos dados, Quais os próximos passos?"* e *"Construa o planejamento detalhado em cima de tudo que você identificou"*):

- **Frente 13 nova**: qualidade dos dados. A cobertura está boa; o trabalho agora é a precisão (98 cidades principais com uma só pesquisa própria, 493 `pronto` sem escopo, 23 links que não levam ao trabalho, 24 frases com gênero adivinhado, 115 leituras que abrem com o IBGE, restos de `fase` e `papel`).
- **Listas para conferir** em [dados/qualidade-2026-12-15/](dados/qualidade-2026-12-15/).
- **D12**: o que fazer com cidade principal que perder a base na revisão. Decidida às 9h04: *"Segundo nível ou sai"*.
- **Norte**: os números do dia saíram do glossário e ficam só em `00-estado-atual.md`.

## O que mudou em 15/12/2026, 9h45

Pedido do Guilherme: *"Reavalia o que tem entrado no te amo Paraná e unificar as suas considerações para o novo Norte de higiene"*.

- **Norte**: a série Higiene H1 a H8 (PRs #78 a #87) passa a ser a referência para código, testes, CI e saneamento estrutural dos dados; onde um plano e ela tratarem do mesmo ponto, vale a higiene.
- **Frente 13** alinhada: seção nova com o que a higiene já resolveu (Mandirituba, links da UEPG, "Oeste do Paraná", territórios, festas, fases nos textos, bases oficiais em `src/data/`, novas guardas no CI). Os passos de código não esperam mais nada.
- **Listas** geradas de novo na `main` `eba1fc9`: lista 2c caiu de 146 para 142, lista 6 de 40 para 39 resumos, lista 3 subiu para 24 (a regra passou a pegar link para a raiz de um site, o mesmo tipo que a H6 corrigiu na UEPG).
- **Números**: placar com 2.116 referências (629 `complementar`); frente 06 com as 21 ligações entre festas e pesquisas que ficaram depois da H6.

