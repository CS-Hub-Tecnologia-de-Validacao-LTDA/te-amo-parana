# 13 · Qualidade dos dados depois das ondas

Estado: **concluída no ciclo de 15/12/2026 (passos 1 a 19 executados nos PRs #92–#125; medição contínua — passos 20 e 21 — ativa)**. Medição atualizada em [medicoes/qualidade-2026-12-15.md](medicoes/qualidade-2026-12-15.md), plano complementar em [13c-plano-avaliacao-15-12.md](13c-plano-avaliacao-15-12.md), listas geradas por `pnpm qualidade:check` em `trabalho/qualidade/2026-12-15/` e rascunhos D14 em `trabalho/pedidos/` (sem envios automáticos — Regra 17).

Os números mostrados no site (obras contra vínculos, cidades, "pesquisa regional" e o rótulo "referências universitárias") têm guia próprio em [13b-numeros-do-site.md](13b-numeros-do-site.md), da revisão do site de 15/12/2026.

Pedido do Guilherme, 15/12/2026: *"na perspectiva dos dados, Quais os próximos passos?"* e, em seguida, *"Construa o planejamento detalhado em cima de tudo que você identificou"*.

## Por que esta frente existe

As ondas 2 a 8 levaram a rede de 145 para 381 cidades em um dia. A cobertura e a coerência entre arquivos estão boas: as contagens por cidade batem com o acervo, o mapa bate com os lugares (108 cidades, 322 lugares), todas as 381 leituras têm pergunta, e nenhuma cidade principal tem menos de 2 trabalhos `pronto`. O risco mudou de lugar. Agora ele está na **precisão** de parte do que entrou depressa:

- muitas cidades principais se apoiam numa pesquisa própria só, e o IBGE completa a conta;
- há trabalhos marcados como sendo sobre o município que tratam do estado ou da região;
- quase metade dos `pronto` antigos não tem o campo `escopo`;
- alguns créditos apontam para uma lista ou uma busca, e não para o trabalho;
- há leituras que adivinham o gênero de quem pesquisou (regra 11);
- parte dos textos começa sempre do mesmo jeito, e alguns resumos se repetem entre cidades;
- restos das narrativas superadas (`fase`, `papel`, "Fase 1") continuam nos dados e aparecem no painel da escola;
- o mapa e as fichas não acompanharam a rede.

Nenhum desses pontos derruba o site hoje. Juntos, eles são o que separa "muitas cidades" de "a melhor referência sobre cada cidade".

## Objetivo

Cada cidade da rede apoiada por trabalhos que são de fato sobre ela, cada crédito levando ao próprio trabalho, cada texto nomeando sem adivinhar e sem fórmula, e os dados livres das narrativas superadas.

## Ponto de partida atualizado (15/12/2026, pós-M1–M8)

A medição corrente é gerada por `pnpm qualidade:check` (`scripts/conferir-qualidade.mjs`, leitura exclusiva de `src/data/`), com resumo em [medicoes/qualidade-2026-12-15.md](medicoes/qualidade-2026-12-15.md) e CSVs em `trabalho/qualidade/2026-12-15/`. As listas históricas originais da manhã de 15/12 (`como-gerar.py`, também leitura exclusiva de `src/data/`) seguem preservadas em [dados/qualidade-2026-12-15/](dados/qualidade-2026-12-15/). São listas **para conferir**, não para mudar em massa.

| # | Ponto | Pós-M8 (manhã 15/12) | Pós-13c/Lote 7 (PR #125) | Lista |
|---|---|---|---|---|
| 1 | Cidades principais com ≤ **1** trabalho `pronto` próprio não-IBGE | **98** | **66** (38 com 1 `pesquisa` `pronto`; D12 aplicada) | `01-cidades-principais-finas.csv` |
| 2a | Trabalhos `pronto` sem `escopo` (não-IBGE / IBGE) | **490** / 33 | **0 / 0** (travado em CI) | `02a-prontos-sem-escopo.csv` |
| 2b | `pronto` com `escopo: municipio` cujo crédito e ponto não citam o município | **84** | **143** (itens revisados com trecho lido em `trabalho/qualidade/`) | `02b-escopo-municipal-suspeito.csv` |
| 2c | Vínculos em URL usada em 3 ou mais cidades | **166** | **155** (escopo revisado) | `02c-mesmo-trabalho-em-varias-cidades.csv` |
| 3 | Créditos com link que não leva ao trabalho, ou sem link | **30** (**6** `pronto`) | **7** (**0** `pronto`, travado em CI) | `03-links-a-trocar.csv` |
| 3b | Links quebrados (`404`/`410`) | **36** de 2.489 (1,45%) | **0** de 2.584 (**0,00%**, P10b) | `../medicoes/links-2026-12-15.md` |
| 4 | Ocorrências de gênero adivinhado (`leituras-cidades.json` / `eixos-escola.json`) | **0 / 0** | **0 / 0** (travado em CI) | `04-leituras-genero.csv` |
| 5 | Leituras que abrem pelo IBGE | **155** de 381 | **0 de 377 (0,0%)** (travado em CI, PR #120) | `05-leituras-abertura-ibge.csv` |
| 6 | Linhas com resumo (`tx`) repetido (total / mesma cidade) | **87** (**0** na mesma cidade) | **0 (0 na mesma cidade)** (travado em CI, PR #121) | `06-resumos-repetidos.csv` |
| 7 | Cidades da rede sem lugar no mapa | **273** (93 no Mapa26) | **256** (80 no Mapa26; +13 museus no PR #124) | `07-cidades-sem-mapa.csv` |
| 8 | Cidades do segundo nível | **24** | **48** (D12; 22 em `sem-pesquisa-suficiente.csv`) | `08-cidades-regionais.csv` |
| 8b | Nomes de NRE com prefixo `"NRE "` em `src/data/nre-municipios.json` | **0** | **0** (32/32 limpos, travado em CI) | — |
| 9 | Restos das narrativas superadas nos dados (`fase`, `papel`, `f`, `l`) | **0** (`l` ainda em uso) | **0** (todos extintos, incl. `l` em P6, travado em CI) | — |

Exemplos concretos, para calibrar quem executa:

- **Japurá** tem como base municipal "Distribuição da leishmaniose tegumentar por imagens de sensoriamento remoto orbital, no Estado do Paraná" (Lima, 2002). Pelo resumo do próprio acervo, o estudo cobre Cianorte, Japurá e outros municípios: pela regra de [01b](01b-segundo-nivel.md), é `regiao`, não `municipio`. O outro trabalho, de Cella (2012), diz no título "um município do Sul do Brasil"; o resumo do acervo diz que é Japurá, e só abrir o artigo confirma.
- O contrário também acontece: em **Santo Inácio**, **Jussara** e **Rio Branco do Ivaí**, o título não cita a cidade, mas o resumo do acervo diz que o estudo foi feito ali. Esses provavelmente ficam como estão, depois de abrir o trabalho e conferir.
- **Iguaraçu** entra no nível principal com um estudo agronômico regional sobre lima ácida Tahiti.
- **Cambará**: "Como tema de leitura histórica, o autor examina…" — o texto deve usar o nome de quem pesquisou.
- **Tropeirismo e geodiversidade no Paraná** (Liccardo e Piekarz) aparece como `pronto` em Castro e Lapa e como `conferir` em Carambeí: o mesmo livro com papéis diferentes.

## O que a série Higiene já resolveu

A série Higiene H1 a H8 (PRs #78 a #87) foi conduzida pelo Guilherme em 15/12/2026 e é a referência para o código, os testes, o CI e o saneamento estrutural dos dados. Onde ela e esta frente tratam do mesmo ponto, vale a higiene. O que ela já fez e esta frente não repete:

- **H6 (#85):** tirou a entrada duplicada de Mandirituba (o acervo passou de 2.117 para 2.116), trocou 4 links de raiz da UEPG pelo item de cada trabalho, levou os estudos de "Oeste do Paraná" para a página do eixo 6, acertou `municipiosNaPagina` com os territórios oficiais (soma 399), cortou 54 ligações entre festas e pesquisas que não tratavam da festa (ficaram 21) e tirou "Fase 1" e "Fase 2" dos textos de lugares, rotas e traduções.
- **H7 (#86):** passou a barrar no CI o mesmo trabalho duas vezes na mesma cidade, territórios cuja soma não dê 399, menção a fases nos textos de lugares, rotas e traduções, palavras proibidas nas três línguas e links internos que não abrem; e tornou `scripts/conferir-links.mjs` testável.
- **H8 (#87):** levou `nre-municipios.json`, `territorios-oficiais.json` e `mapa-turismo-2026.json` para `src/data/`, criou `pnpm check` e `pnpm links:check` e passou o repositório a fim de linha LF.
- **H4 e H5 (#82, #84):** contagens do site lidas dos dados, sem número fixo no texto.

- **Unificação Metodológica M1–M8 (PRs #92 a #101):** concluiu os passos **1** (`scripts/conferir-qualidade.mjs` e `pnpm qualidade:check`), **2** (guardas permanentes em `tests/regras.test.mjs` e `tests/numeros.test.mjs`), **10** (zeradas 100% das ocorrências de Regra 11 e Regra 9 em `leituras-cidades.json`, `eixos-escola.json`, `ficha-estudos.json`, `atrativos.json` e `atrativos-detalhes.json`), **13 e 14** (extinção integral de `fase`, `papel`, `papeis`, `f`, `faseLabel` e 6 selos `"Fase 1"` em `atrativos.json`), **15b** (32/32 NREs limpos em `src/data/nre-municipios.json`), além de todos os 5 erros de [13b-numeros-do-site.md](13b-numeros-do-site.md).

O que permanece aberto nesta frente (revisão editorial e pesquisa): a revisão das 98 cidades finas (Lista 01), o `escopo` dos 490 `pronto` não-IBGE antigos (Lista 02a), os vereditos das Listas 02b e 02c, os 30 links ruins/ausentes (6 `pronto`, Lista 03), a reescrita gradual das aberturas pelo IBGE (Lista 05) e dos resumos repetidos (Lista 06), e novos lugares no mapa (Lista 07).

## Critério de pronto da frente

1. Cada uma das 98 cidades da lista 1 teve o seu trabalho próprio revisado por um agente que não o incluiu, com o trecho lido anotado; e o resultado foi aplicado conforme a decisão D12.
2. Nenhum `pronto` sem `escopo`.
3. Cada entrada das listas 2b e 2c tem um veredito registrado: confirma, passa a `regiao` ou passa a `complementar`.
4. Nenhum crédito `pronto` aponta para lista, busca ou Google Livros; nenhum crédito exibido fica sem link.
5. Nenhuma leitura com gênero adivinhado, e um teste no CI que barra a volta.
6. No máximo 1 em cada 10 leituras abre com o IBGE.
7. Nenhum resumo igual em cidades diferentes, salvo quando o trabalho é regional e o texto diz isso.
8. Nenhum campo `fase`, `papel` ou `f` nos dados, e o painel da escola sem "Fase".
9. As listas são geradas de novo, e os números entram em `medicoes/qualidade-AAAA-MM-DD.md` e no placar.

## Passos executáveis

Cada passo cabe num PR ou numa tarefa de agente. Os passos que mexem em `src/data/` seguem a regra 20 (um PR por arquivo de dados por vez) e o integrador da frente 12. Os que mexem em código podiam começar depois da série Higiene, concluída com o PR #87; cada um começa lendo o que a série mudou no mesmo arquivo e roda `pnpm check` antes do PR.

### A. Medir e travar

1. **Transformar as listas em checagem do repositório.** *Concluído no PR #92 (M1)*: `scripts/conferir-qualidade.mjs` (`pnpm qualidade:check`), gravando CSVs em `trabalho/qualidade/AAAA-MM-DD/` e resumo em `docs/planejamento/medicoes/`.
2. **Guardas no CI.** *Concluído nos PRs #92, #96 e #100*: `tests/regras.test.mjs`, `tests/numeros.test.mjs` e `tests/integridade.test.mjs` barram gênero adivinhado (Regra 11), jargão de processo (Regra 9), `pronto` sem `escopo` em cidade nova, links ruins em `pronto`, campos legados (`f`, `fase`, `papel`, `papeis`, `faseLabel`), prefixos `"NRE "` e rótulos indevidos do conjunto misto.

### B. A base de cada cidade

3. **Revisão das 98 cidades da lista 1.** Ordem: primeiro as 27 do Mapa do Turismo 2026, depois as 67 sem reserva regional, depois as demais. Para cada uma, um agente que não fez a onda abre o trabalho próprio e responde:
   - o objeto é o município? O nome aparece no corpo do trabalho, não só no título ou numa lista de municípios;
   - o resumo (`tx`) diz o que o trabalho diz;
   - veredito: `confirma`, `regiao`, `complementar` ou `erro`.

   Grava em `trabalho/qualidade/revisao-cidades-finas.json`: cidade, índice do trabalho, veredito, página ou seção lida, data. Regra 1: sem trecho lido, não há veredito. Um em cada três vereditos é conferido por um segundo agente (D10).
4. **Segundo trabalho próprio para as 98.** Em paralelo ao passo 3, até 6 buscas por município (D10), fora das fontes que as ondas 2 a 8 já esgotaram (BDTD, OASISBR, OpenAlex):
   - repositórios das estaduais: UEL, UEM, UEPG, Unioeste, Unicentro, UENP, Unespar;
   - repositórios da UTFPR, UFPR, UNILA e IFPR;
   - revistas regionais e anais de eventos das universidades;
   - publicações de museus e arquivos municipais.

   Documento de prefeitura entra como `complementar`, nunca como pesquisa. O que for achado entra pelo integrador, como numa onda.
5. **Escopo dos 493 `pronto` antigos (lista 2a).** Classificar cada um como `municipio` ou `regiao` pela regra de [01b](01b-segundo-nivel.md): é `municipio` quando o objeto é a cidade, e `regiao` quando o objeto é uma área maior que cita a cidade pelo nome no texto. Lotes por eixo, de 50 a 80 trabalhos, com o mesmo registro do passo 3.
6. **Vereditos das listas 2b e 2c.** A lista 2b tem 87 entradas e a 2c tem 142, sem sobreposição. Livro ou estudo estadual usado em várias cidades vira `regiao` onde cita a cidade no texto, e `complementar` onde não cita. Estudo feito na cidade, mas cujo título não a nomeia, continua `municipio`, depois de conferido no trabalho. Começar pelas cidades da lista 1, onde um veredito errado muda o nível da cidade.
7. **Aplicar a consequência por cidade.** Depois dos passos 3 a 6, rodar de novo os critérios do integrador (`scripts/onda/integrar.mjs`, função `integrarOnda`) em todas as cidades. A cidade que deixar de fechar o nível principal segue a **D12, decidida em 15/12/2026** (*"Segundo nível ou sai"*): passa ao segundo nível se fechar o critério de [01b](01b-segundo-nivel.md); se não fechar, sai da rede e entra em `dados/sem-pesquisa-suficiente.csv`, com o motivo, até uma onda nova achar pesquisa. Registrar cada mudança em `trabalho/qualidade/consequencias.csv` (cidade, nível antes, nível depois, motivo, data) e aplicar num PR de dados só para isso, depois que os passos 3 e 4 tiverem rodado para a cidade: ninguém sai da rede antes da busca do segundo trabalho.

### C. Links

8. **Os 30 da lista 3 (sendo 6 `pronto`).**
   - Listas de dissertações/publicações (`unicentro.br/ppgh/dissertacoes/`, `museu.sjp.pr.gov.br/publicacoes/`, `pge.uem.br/dissertacoes/`) e perfis (`escavador.com/sobre/`): achar a página ou o PDF de cada trabalho no repositório institucional ou na BDTD (`Guarapuava[22]` já substituído pelo handle real da Unicentro em M4).
   - Os 2 Google Livros: trocar pela página da editora ou do repositório. Se não houver, manter com a nota "livro impresso, sem versão aberta".
   - A página de busca (Sidalc) e raízes de site: trocar pelo registro do trabalho.
   - Os 8 sem link: achar o link. Se não houver depois de 6 buscas, o crédito sai da página pública e fica em `trabalho/`, porque a regra 4 pede link da página do trabalho.
9. **Os 36 quebrados.** Seguir a frente 12, passo 7: trocar só os que falharem em duas medições seguidas, preferindo `handle` ou DOI, que duram mais que um endereço de arquivo.

### D. Textos

10. **Gênero adivinhado (lista 4).** *Concluído no PR #100 (M7)*: zeradas 100% das ocorrências em `leituras-cidades.json` (31 em 28 cidades), `eixos-escola.json` (171 itens, incluindo `Ele`/`Ela` e `doutoranda`), `ficha-estudos.json` (61 itens) e `atrativos.json` (`stm-matriz-medianeira`), com guarda permanente no CI.
11. **Aberturas com o IBGE (lista 5 — 155 de 381).** A leitura passa a abrir pela pesquisa, que é o diferencial do site; o fato do IBGE vai para a segunda frase, ainda atribuído (regra 5). Lotes de 20 a 30 textos. Quem reescreve não inventa fato: cada frase continua com a mesma fonte. Meta: no máximo 38 leituras (10%) abrindo com o IBGE.
12. **Resumos repetidos (lista 6 — 87 linhas em cidades distintas).** Para cada cidade, o resumo diz o que o trabalho diz **sobre aquela cidade**. Se o trabalho só trata da região, o resumo usa a forma do segundo nível ("A pesquisa trata de…, região que inclui…") e o escopo vira `regiao` (passo 6).

### E. Restos das narrativas superadas

*Concluído nos PRs #93 (M2) e #96 (M5).*

13. **Tirar `fase` e `papel`** de `rede-parana.json` (e `papeis`, `destaques[].fase`, `faseLabel` e 6 selos `"Fase 1"` em `atrativos.json`). *Concluído no PR #96 (M5)*: ordenação em `scripts/onda/integrar.mjs` trocada para `eixo`, `territorio` e `nome`.
14. **Tirar o campo `f`** dos trabalhos em `eixos-escola.json` (e `eixos[].fase`). *Concluído no PR #96 (M5)*: `EscolaEixosModal.ts` exibe apenas eixo, linha temática e `tipo` revisado.
15. **`eixos[].cidades` em `rede-parana.json`**: *não aplicável* — conferido em disco que `rede-parana.json` não possui esse campo (apenas `numero` e `nome` em `eixos[]`).
15b. **Nomes dos NREs em `src/data/nre-municipios.json`.** *Concluído no PR #93 (M2)*: removidos os 10 prefixos `"NRE "` diretamente em `src/data/nre-municipios.json` (32/32 núcleos limpos) e adicionada guarda permanente em `tests/rede-gente.test.mjs`.
16. **Glossário do Norte**: os números do dia ficam apenas em [00-estado-atual.md](00-estado-atual.md). *Concluído.*

### F. Mapa e fichas

*Depois de B a D, porque lugar novo deve ir para cidade de base firme.*

17. **Lugares para as 273 cidades sem mapa (lista 7).** Ordem da lista: primeiro as 93 do Mapa do Turismo 2026, depois por número de trabalhos. De 1 a 3 lugares públicos por cidade, com fonte oficial e ponto do OpenStreetMap, seguindo as regras de lugar sensível. Cada lote é um PR próprio (Norte, item 4). Meta: registrar, sem número a bater (placar).
18. **Fotos, de 122 para 250.** Wikimedia Commons com licença livre primeiro. Cessão de fotos por museus e prefeituras depende de envio de e-mail, que é do Guilherme (regra 17).
19. **Acessibilidade descrita com fonte, de 8 para 150.** Só com fonte. Os pedidos às prefeituras usam os modelos de [modelos/mensagens-rede.md](modelos/mensagens-rede.md), e o envio é do Guilherme (regra 17).

### G. Contínuo

20. **Medição mensal**: `conferir-qualidade` e `conferir-links`, um arquivo em `medicoes/` e as linhas do placar atualizadas.
21. **Cidades regionais ao nível principal (lista 8)** e **os 18 de fora** (`dados/sem-pesquisa-suficiente.csv`): a cada onda nova, tentar as fontes do passo 4 antes das de sempre.

## Ordem

1. Passos 3, 4 e 8, em paralelo: só leitura e pesquisa, nada que mexa em código.
2. Passos 5, 6, 10, 11 e 12, um PR de dados por vez (regra 20).
3. Passo 7 (D12 decidida em 15/12/2026).
4. Passos 1, 2, 13, 14, 15 e 15b (a série Higiene já terminou).
5. Passos 17 a 19.
6. Passos 20 e 21, sempre.

## Riscos

- **A revisão pode tirar cidades da rede.** Das 98 cidades, 67 não têm reserva regional: se o único trabalho próprio cair, elas não fecham nem o segundo nível. A D12 aceita esse custo: quem não fecha nenhum nível sai da rede. Por isso o passo 4 roda junto com o passo 3, e nenhuma cidade sai antes da busca do segundo trabalho.
- **Confirmar sem ler.** O registro exige o trecho ou a página lida, e um em cada três vereditos passa por um segundo agente.
- **Reescrita que muda fato.** Cada frase reescrita mantém a mesma fonte; quem revisa o PR compara frase a frase (modelo [checklist-pr.md](modelos/checklist-pr.md)).
- **Desfazer a higiene sem querer.** Cada PR desta frente lê o que a série Higiene mudou no mesmo arquivo, roda `pnpm check` e não afrouxa nenhum teste que ela criou (regra 14).
- **As listas erram.** A lista 2b deixa de fora trabalhos que citam a cidade só no corpo, e a 2c inclui trabalhos regionais legítimos. Elas dizem onde olhar, nunca o que mudar.

## Dependências

- Frente 12: o integrador, as guardas e a medição de links.
- Frente 01b: a regra do que é região.
- Decisão D12 (decidida em 15/12/2026), para o passo 7.
- Série Higiene H1 a H8 (concluída, PR #87): base para os passos 1, 2, 13, 14, 15 e 15b.

## Como conferir no ar

- A página de Japurá não usa mais o estudo estadual como base municipal.
- A página de Cambará diz o nome de quem pesquisou.
- O painel da escola não mostra "Fase".
- `/dados/referencias.csv` tem `escopo` em todas as linhas `pronto`.
- O arquivo `medicoes/qualidade-AAAA-MM-DD.md` mais recente mostra as listas 2a, 3 e 4 zeradas.
