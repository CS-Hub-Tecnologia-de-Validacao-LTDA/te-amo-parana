# Norte do Te Amo Paraná

Versão de 17/12/2026. Este é o texto que orienta todos os outros. Se um documento do repositório, um texto do site ou um dado disser outra coisa, vale o que está aqui, e o outro texto deve ser corrigido ou marcado como superado no mesmo PR que o encontrar.

## Em uma frase

O Te Amo Paraná conta cada município do Paraná pelo que se pesquisou sobre ele, para a escola, com crédito a cada pesquisa e sem nada inventado.

## O que já está decidido

Cada linha traz as palavras do Guilherme. A lista completa, com datas, está em [planejamento/decisoes.md](planejamento/decisoes.md).

1. **Para quem.** A escola é o público principal: professores e estudantes do fundamental e do médio. Turismo, cultura e o público em geral vêm junto, sem mudar esse centro.
2. **O que nos faz diferentes.** As pesquisas, lidas e creditadas. "Decida pelo que nos faz ser diferentes. Pesquisas? Então segue nessa."
3. **Até onde.** Quase todo o estado: "eu quero cobrir praticamente todo o estado." A meta é uma página para cada um dos 399 municípios, em dois níveis:
   - **nível principal (D21)**: a cidade entra com **2 ou mais pesquisas próprias `pronto` com `escopo: "municipio"` e `pertinencia: "lugar"`** (IBGE, dado oficial, pesquisa regional e `coleta` não contam para o mínimo);
   - **segundo nível**: a cidade que ainda não fecha esse mínimo entra pelas pesquisas da sua região, com aviso claro na página. "Segundo nível". Regras em [planejamento/01b-segundo-nivel.md](planejamento/01b-segundo-nivel.md).
4. **Como uma cidade entra.** Pela pesquisa, nunca pelo mapa. "Entrar pelas pesquisas". Lugar no mapa é um extra que vem depois, em PR separado, só com fonte e ponto confiável.
5. **Verdade.** "Fake é inadmissível." Só entra o que foi lido numa fonte aberta. Sem fonte, o texto diz o que conferir antes de ir. As 27 regras estão em [planejamento/regras.md](planejamento/regras.md).
6. **Ambição.** "Vamos superar o que tem de melhor no estado hoje. Em todos os aspectos." Cada aspecto tem número de hoje, meta e forma de medir no [placar](planejamento/placar.md), incluindo onde ainda estamos atrás.
7. **Como o trabalho anda.** O plano fica versionado neste repositório, e a execução em escala fica com o Guilherme: "em vez de você implementar, faz os planejamentos e deixa isso versionado no repositório". A ordem das frentes está em [planejamento/README.md](planejamento/README.md).
8. **Quem é quem.** "Simprax dona da tecnologia. NCS recebe a tecnologia para uso gratuito. Prof. Eliane parceira fundamental." O termo escrito entre Simprax e NCS ainda está em formalização (decisão D11). Nenhuma prefeitura, universidade ou órgão público apoiou ou validou o projeto; o site não afirma parceria com ninguém.
9. **Revisado por agente até a revisão humana (D22).** Todo o conteúdo, inclusive o das cidades do NRE de Londrina, aparece no site como revisado por agente, com uma faixa em todas as páginas, até o ok da Prof.ª Eliane: *"Vamos deixar tudo com a sinalização, foi revisado por agente [...] aí depois que a Eliane der o ok pra gente, a gente toca"*. Regra 26.
10. **Onde é o piloto (D22).** O piloto analisa os 19 municípios do NRE de Londrina, com aulas em Londrina, Cambé, Ibiporã, Rolândia e Tamarana: *"fecha o escopo do que vai ser analisado no piloto, né? Que vai ser aquelas ali alinhadas ao NR de Londrina"*. Regra 27.
11. **Onde está no ar.** `https://ncs.org.br/te-amo-parana/` é o endereço canônico (os testes barram o domínio antigo nas páginas geradas). O projeto irmão de Londrina está em `https://ncs.org.br/te-amo-londrina/`.

## Fase atual: profundidade e prova

Com 328 dos 399 municípios na rede sob o critério único D21 (`250` no nível principal + `78` no segundo nível regional) e os 71 restantes registrados com motivo em `sem-pesquisa-suficiente.csv` (com página pública `/cidades-em-pesquisa/` e redirecionamento 301), o projeto concluiu o [plano 18](planejamento/18-preparar-o-piloto.md) — triagem completa da D13, ordem das aulas com 100% abrindo por pesquisa, kit das 15 candidatas com leituras reescritas para o 6º–9º ano, 0 perguntas acima de 25 palavras e caderno imprimível da leitura humana — e aguarda as decisões e envios do Guilherme para iniciar a conferência integral (P17.4) e o piloto de fevereiro de 2027 ([plano 17](planejamento/17-rumo-ao-piloto.md)).

Desde 15/12/2026 à noite, a fase ganhou a prova pública: o projeto quer ser referência nacional, e para isso precisa poder ser citado e conferido por quem é de fora. O plano está em [planejamento/15-prova-publica.md](planejamento/15-prova-publica.md): alarme de lote do Claude em 5 fichas antes de mesclar (regra 25 — que não marca o lote inteiro como conferido; se achar erro, volta e lê 10 fichas novas, conforme Plano 17, P17.9), página de como citar, versão datada dos dados, metadados de DOI (aguardando a leitura humana antes da publicação), erratas, rascunho do artigo de metodologia e leitura humana.

Rodada noturna de 15 para 16/12/2026: a ordem dos lotes que faltam, o critério de pronto de cada um e a lista do que é "praticamente pronto" estão em [planejamento/16-rodada-noturna.md](planejamento/16-rodada-noturna.md). D11, D14, D19, D20, a leitura humana e o envio de e-mails ficam fora da noite.

Retificação de 15/12/2026, noite: a primeira leitura do alarme (regra 25) nas leituras de cidade achou coautores omitidos em artigos. A coautoria completa (T15.17) passa à frente dos lotes novos; o resto do Norte fica como está.

Análise de 16/12/2026, manhã: a base ainda não sustenta o piloto em escola. O plano [planejamento/17-rumo-ao-piloto.md](planejamento/17-rumo-ao-piloto.md) passa à frente dos lotes restantes: para de crescer, marca o grau de conferência de cada ficha, aplica um critério único de cidade principal (2 pesquisas próprias `lugar`), confere 100% das cidades do piloto e prepara o piloto de fevereiro de 2027 com metas fixadas antes.

Tarde de 16/12/2026: com o critério D21 aplicado (#191), o trabalho segue em cinco blocos grandes no [plano 18](planejamento/18-preparar-o-piloto.md), que prepara tudo para as cidades candidatas sem escolher por ele.

Manhã de 17/12/2026, decisão D22: o escopo do piloto está fechado no NRE de Londrina (19 municípios; aulas em Londrina, Cambé, Ibiporã, Rolândia e Tamarana), e o site inteiro passa a dizer que foi revisado por agente e ainda não passou por revisão humana (PR #204). O que vem agora é conferir na fonte as fichas dessas 19 cidades (lote 1 com 83 fichas, lote 2 com 68) e esperar a leitura da Prof.ª Eliane. A lista de 15 candidatas do plano 18 vira registro histórico.

## O que ainda é do Guilherme

As decisões técnicas D2 a D10 foram delegadas pelo Guilherme em 14/12/2026 (*"minha regra é que você decide tudo por boas práticas e espelhando os cases de sucesso"*) e estão registradas em [planejamento/decisoes.md](planejamento/decisoes.md). Em 15/12/2026 ele decidiu a D12: cidade principal que perder a base na revisão da frente 13 passa ao segundo nível ou sai da rede (*"Segundo nível ou sai"*). No mesmo dia decidiu a D13: pesquisa de saúde, agrárias ou engenharia só conta como base da cidade quando fala da cidade (território, população ou ambiente), e não quando a cidade é só lugar de coleta; o critério está em [planejamento/13c-plano-avaliacao-15-12.md](planejamento/13c-plano-avaliacao-15-12.md), P3. Em 17/12/2026 decidiu a D22: piloto no NRE de Londrina e todo o conteúdo marcado como revisado por agente até a revisão humana (regras 26 e 27). Seguem sob ação direta dele a assinatura do termo jurídico Simprax–NCS (D11), qualquer envio externo de e-mail (regra 17), o pedido de leitura à Prof.ª Eliane e a decisão de tirar a faixa de aviso depois do ok dela.

A série Higiene H1 a H8 (PRs #78 a #87) e a rodada de Unificação Metodológica e Narrativa M1 a M8 (PRs #92 a #101), concluídas em 15/12/2026, são a referência para o código, os testes, o CI, a taxonomia do acervo e o saneamento estrutural dos dados. Onde elas e um plano tratarem do mesmo ponto, valem a higiene e a unificação, e o plano se ajusta no mesmo PR que notar a diferença. Todo PR novo roda `pnpm check` e não afrouxa as guardas que elas criaram.

## Palavras com um sentido só

Os números de cada palavra mudam a cada onda e ficam só em [planejamento/00-estado-atual.md](planejamento/00-estado-atual.md) e no [placar](planejamento/placar.md).

| Palavra | Sentido |
|---|---|
| `pronto` | Trabalho com `s: "pronto"` em `eixos-escola.json`: lido, e o objeto é o município (ou a região, no segundo nível). É o que conta para uma cidade entrar e o que sustenta o texto. |
| `complementar` | Leitura a mais, com crédito. Não conta para a entrada. |
| `conferir` | Ainda não lido o bastante. Não aparece como base de texto. |
| `restricao` | Dados divergentes entre fontes; aparece com ressalva. |
| Cidade da rede | Município com página própria (`rede-parana.json`). |
| Cidade no mapa | Cidade da rede com pelo menos um lugar com ponto (`noMapa: true`). |
| Nível principal / segundo nível | Ver item 3 acima. |
| Onda | Um lote de municípios pesquisados, revisados e integrados num PR (frente 01). Substitui a antiga ideia de "fases" por eixo. |
| Revisada por agente | Nível de toda ficha sem `conf`: lida por agente na coleta inicial. É o que o site diz de todo o conteúdo enquanto a faixa de aviso estiver no ar (regra 26). |
| Conferida na fonte por agente | Ficha com `conf: "claude"`: releitura independente na fonte (regra 25). Ainda não é revisão humana. |
| Conferida na fonte por pessoa | Ficha com `conf: "humano"`, com nome de quem leu e data. Única que conta como revisão humana. |
| Conferido | Nunca sozinho no site: sempre com "por agente" ou "por pessoa". As palavras proibidas estão na regra 8. |
| Piloto | Os 19 municípios do NRE de Londrina (D22, regra 27); aulas em 5 deles. |

Os números de partida ficam só em [planejamento/00-estado-atual.md](planejamento/00-estado-atual.md).

## Narrativas superadas

Estas ideias aparecem em textos antigos. Não valem mais.

| Dizia | Onde aparecia | Vale agora |
|---|---|---|
| "Implantação por fases": Fase 1 nos Eixos 5 e 2, Fases 2 a 4 nos outros | README antigo; no site, painel "Para a escola", portfólio para COMTURs, selo das páginas de eixo e campos `fase`/`papel`/`f`/`faseLabel` nos dados | A rede cresce por ondas de pesquisa em todos os eixos (frente 01). Os textos do site foram tratados na [frente 11](planejamento/11-pendencias-herdadas.md), item 18, e na Higiene H6. No PR #96 (M5), foram removidos todos os campos legados (`fase`, `papel`, `papeis`, `f`, `faseLabel` e os 6 selos `"Fase 1"` em `atrativos.json`), com guardas permanentes em `tests/regras.test.mjs` e `tests/integridade.test.mjs` |
| "2.116 trabalhos acadêmicos" / "referências universitárias" para o acervo inteiro | Hubs, modais, `llms.txt`, EN/ES, `dados-abertos.mjs` e `fontes.json` antigos | **Obras distintas** (deduplicadas por URL canônica/capítulo) são separadas de **vínculos obra×cidade**, e o conjunto misto recebe o rótulo **referências**, com a taxonomia fechada `tipo` (7 valores) distinguindo **pesquisas** de IBGE, INPI, órgãos públicos, normas, notícias e editoriais institucionais (PRs #95, #97, #98 e #99; ver [13b](planejamento/13b-numeros-do-site.md)) |
| "As 10 maiores cidades são as portas de entrada; as demais entram como trechos ou paradas" | No site, painel "Para a escola" | Cada município entra pelas próprias pesquisas ou pelas da região |
| Cidade nova entra "com um lugar de leitura por cidade" | README antigo ("Rede ampliada") | Lugar no mapa é extra; a cidade entra pela pesquisa |
| "Domínio oficial: teamoparana.com.br" | README antigo | `https://ncs.org.br/te-amo-parana/` |
| 32 cidades em 7 eixos, com "Norte Verde", "Oeste" e "Sudoeste" como eixos separados | [relatorio-sondagem-xr.md](relatorio-sondagem-xr.md) (11/12/2026) | 9 eixos (lista abaixo); o relatório fica como registro daquele dia |
| "1130 prontos" | README antigo | Contagem antiga, por vínculo. Os números de hoje (obras, vínculos e `tipo`) estão em [00-estado-atual.md](planejamento/00-estado-atual.md) e no [placar](planejamento/placar.md), lidos do `pnpm qualidade:check` |
| "Ondas 2 e 3 podem rodar juntas" | Frente 01, versão 2 | A pesquisa de ondas diferentes pode correr junto; a integração entra em fila, um PR por arquivo de dados (regra 20) |
| Chegar a quase todo o estado "depende da decisão D1" | Plano, versão 2 | D1 decidida em 14/12/2026: segundo nível |
| Listas de pendências "das 79 cidades" | Drive, rodadas de 11/12/2026 | Registro histórico; o que ainda vale está na frente 11 |
| "Passou na regra 25 = lote conferido" / "todas as fichas conferidas na fonte" | Textos anteriores ao Plano 17 (15/12/2026) | A regra 25 é um **alarme de lote** (5 fichas na 1ª rodada; 10 novas se voltar). Passar no alarme não marca o restante do lote como conferido; o grau real de conferência fica registrado por ficha (Plano 17, P17.1 e P17.9) |
| "Piloto nas 15 cidades candidatas" / "o projeto escolhe as cidades do piloto" | Plano 18 e `docs/piloto/cidades-candidatas.md` (16/12/2026) | D22 (17/12/2026): piloto no NRE de Londrina, 19 municípios, aulas em 5. A lista de candidatas fica como registro do dia |
| "Fichas conferidas" sem dizer por quem / "pesquisa conferida" como selo do acervo inteiro | Site e textos anteriores ao PR #204 | Todo o conteúdo é **revisado por agente**; "conferida na fonte" só com "por agente" ou "por pessoa" (regra 26) |
| "Nível principal fecha com 1 pesquisa própria + 1 ficha do IBGE" (Opção A antiga) | `01b-segundo-nivel.md`, `NORTE.md` e `integrar.mjs` anteriores ao Plano 17 | Critério único **D21** (Plano 17, P17.2): cidade principal exige **2 ou mais pesquisas próprias `pronto` com `escopo: "municipio"` e `pertinencia: "lugar"`** (IBGE, dado oficial, pesquisa regional e `coleta` não contam para o mínimo); quem não fecha desce ao segundo nível ou sai para `sem-pesquisa-suficiente.csv` (D12) |

## Os 9 eixos atuais

1. Porto e Serra do Mar
2. Caminho das Tropas e Campos Gerais
3. Caminhos do Peabiru
4. Araucária, Erva-Mate e Vale do Iguaçu
5. Norte do Café e da Ferrovia
6. Oeste, Lago e Fronteira (com o Sudoeste)
7. Grande Curitiba, a Encruzilhada
8. Noroeste: Arenito, Colonização e Rio Paraná
9. Centro: Vale do Ivaí

## Como manter este Norte

- Decisão nova do Guilherme entra em [decisoes.md](planejamento/decisoes.md), com data e palavras dele. Se ela muda o rumo, muda também este documento, no mesmo PR.
- Quem achar um texto que contradiz o Norte corrige no mesmo PR ou acrescenta uma linha em "Narrativas superadas".
- Este documento não traz contagens além das do glossário; números mudam em `00-estado-atual.md`.
