# 01b · Segundo nível: a cidade pelas pesquisas da região

Estado: **atualizado em 16/12/2026 sob a decisão D21 (Plano 17, P17.2)** (código no PR #56; atualizado no PR #191 para o critério único de cidade principal com 2 ou mais pesquisas próprias `pronto` `pertinencia: "lugar"`, somando **72 municípios regionais** com aviso fixo, título específico e contagem separada em `resumo.cidadesRegionais`).

## Por que existe

Com o critério da [frente 01](01-cobertura-ondas.md) (2 pesquisas lidas sobre o próprio município), as ondas chegam a cerca de 300 cidades. Muitos municípios pequenos não têm pesquisa só sobre eles, mas aparecem em pesquisas sobre a sua região. O segundo nível dá a esses municípios uma página própria sem fingir que há mais pesquisa do que há.

## Os dois níveis

| | Nível principal | Segundo nível (regional) |
|---|---|---|
| Entra quando | **2 ou mais pesquisas próprias `pronto` com `escopo: "municipio"` e `pertinencia: "lugar"`** (critério único **D21**). IBGE (`dado_oficial`), `registro_inpi`, `poder_publico`, `noticia`, `editorial_institucional`, `norma`, pesquisas regionais e pesquisas `coleta` ficam no acervo com crédito, mas **não contam** para o mínimo do nível principal | Não fecha o nível principal sob D21, mas tem pelo menos 1 `pesquisa` `pronto` com `escopo: "regiao"` e `pertinencia: "lugar"` que **cita o município pelo nome no texto** (não só na lista da região), somando ao menos 2 trabalhos `pronto` válidos com outra pesquisa (própria ou regional) ou ficha oficial do IBGE |
| O que é "região" | — | microrregião ou região imediata do IBGE, bacia hidrográfica, território turístico oficial, área de um NRE, ou um recorte que o próprio trabalho define (por exemplo, "os municípios do Vale do Ivaí") |
| O que a página diz | "O que as pesquisas contam" | "O que as pesquisas sobre a região contam", com o aviso abaixo |
| Texto da cidade | o que as pesquisas dizem da cidade | só o que as pesquisas dizem da região e, quando houver, o trecho que fala do município, atribuído a quem escreveu |
| Contagem no site | conta em "cidades" | conta à parte, em "cidades pela pesquisa regional" |

## O aviso na página

Fixo, no topo da seção de pesquisas, em palavras simples:

> Ainda não encontramos uma pesquisa feita só sobre <Cidade>. Os trabalhos abaixo estudam a região de que <Cidade> faz parte e citam o município. Se você conhece uma pesquisa sobre <Cidade>, conte para a gente.

O "conte para a gente" liga ao canal de correção da [frente 03](03-rede-de-gente.md), quando ele existir; antes disso, a frase termina em "faz parte e citam o município."

## Regras do segundo nível

1. **Nunca transferir um achado da região para a cidade.** Se a pesquisa diz "a região do Vale do Ivaí foi colonizada por…", o texto da cidade diz "segundo X, a região de que <Cidade> faz parte…". Nada de "<Cidade> foi colonizada por…" sem que o trabalho diga isso do município.
2. **O município tem de aparecer no texto do trabalho.** Lista de municípios no título, no resumo ou numa tabela não basta. O agente grava o trecho (até 2 frases) onde o município aparece, como prova, no campo de pendências da saída; o trecho não vai para o site.
3. **O IBGE Cidades pode compor o par no segundo nível** (junto a pelo menos 1 pesquisa regional `pertinencia: "lugar"`), mas nunca os dois; no nível principal (D21), o IBGE permanece no acervo como fonte oficial, mas **não conta** para o mínimo de 2 pesquisas próprias `lugar`.
4. **Lugar no mapa** segue as mesmas regras do nível principal (regras 6 e 7). Um lugar com fonte não muda o nível; só pesquisa muda.
5. **Subir de nível.** Quando a cidade reunir **2 ou mais pesquisas próprias `pronto` com `escopo: "municipio"` e `pertinencia: "lugar"`** (D21), passa ao nível principal: o aviso sai, o texto é reescrito a partir das pesquisas próprias e os trabalhos regionais continuam listados abaixo, como contexto.
6. **Pesquisa técnica (D13, 15/12/2026).** Nos dois níveis, um trabalho de saúde, agrárias ou engenharia só conta se falar da cidade (território, população ou ambiente). Se a cidade for só o lugar de coleta ou de experimento, o trabalho fica no acervo com crédito, mas não conta. Critério em [13c](13c-plano-avaliacao-15-12.md), P3.
7. **Mesmo cuidado com temas sensíveis.** Pesquisas regionais tratam muito de terras indígenas, faxinais e conflitos agrários; a regra 7 vale igual.

## O que muda nos dados

- `rede-parana.json`: campo novo `nivel` em cada cidade, com valor `"principal"` ou `"regional"`. Ausente vale `"principal"` (as 145 de hoje não mudam).
- Trabalhos em `eixos-escola.json` (`porCidade`): campo novo `escopo`, com valor `"municipio"` ou `"regiao"`, e, quando `"regiao"`, `recorte` com o nome da região como o trabalho a define.
- `resumo` ganha `cidadesRegionais` ao lado de `cidades`.
- Testes novos (guarda permanente em `tests/regras.test.mjs`): toda cidade `"principal"` tem **2 ou mais pesquisas próprias `pronto` com `escopo: "municipio"` e `pertinencia: "lugar"`** (critério único D21; IBGE, dado oficial, pesquisa regional e `coleta` não contam); toda cidade `"regional"` tem ao menos 2 trabalhos `pronto` válidos sendo pelo menos 1 `pesquisa` de pertinência `lugar` com `escopo: "regiao"` (somada a outra pesquisa ou ficha oficial do IBGE); a página de cidade `"regional"` exibe o aviso fixo (ajustado factualmente quando há 0 ou 1 pesquisa própria).

## O que muda nas páginas

- `/cidade/<slug>/`: título da seção e aviso conforme o nível.
- `/escola/` e página inicial: "N cidades com pesquisa própria e M pela pesquisa regional". Nunca somar as duas num número só sem dizer.
- Mapa e "Minha cidade": a cidade regional aparece, com a mesma marca visual discreta (por exemplo, "pesquisa regional" ao lado do nome).
- SEO: a página regional entra no `sitemap.xml` normalmente; o título é "<Cidade> (PR): a região nas pesquisas", para não prometer o que não tem.

## Como entra nas ondas

- Cada onda pesquisa primeiro o nível principal. Só se o município não fechar, o mesmo agente tenta o segundo nível, na mesma tarefa, dentro do limite de buscas (frente 12, passo 8).
- Uma pesquisa regional boa serve a vários municípios. O integrador reaproveita o trabalho já lido para todas as cidades que ele cita no texto, desde que o trecho de cada uma tenha sido gravado.
- As ondas 5 a 7 (regiões sem nenhuma referência vista) passam a mirar os dois níveis desde o início.
- Os municípios que não fecharem nenhum dos dois ficam em `dados/sem-pesquisa-suficiente.csv` para a frente 03.

## Ordem de execução

1. PR de código (sem cidade nova): campos `nivel`, `escopo`, `recorte`, `cidadesRegionais`; aviso na página; contagem separada; testes. Junto com a frente 12, depois da reformatação dos JSON.
2. Atualizar o [brief da onda](modelos/brief-onda.md) e o [modelo de integração](modelos/integrar-onda.md) para gravar `escopo`, `recorte` e o trecho de prova.
3. Primeira leva regional: os municípios das ondas 2 e 3 que não fecharam o nível principal.
4. Daí em diante, cada onda já roda nos dois níveis.

## Riscos

- **O segundo nível virar o caminho fácil.** Mitigação: o agente só tenta o regional depois de esgotar o próprio município, e o relatório da onda mostra quantos entraram em cada nível. Se o regional passar da metade de uma onda numa região com universidade perto, revisar a busca.
- **Leitor entender que a pesquisa é sobre a cidade.** Mitigação: aviso fixo, título diferente e contagem separada.
- **Trabalho regional que cita o município de passagem.** Mitigação: regra 2 (trecho gravado) e a revisão de 1 em 3 da frente 01, passo 6, que confere também o trecho.

## Como conferir no ar

- Abrir 3 páginas de cidade regional e conferir aviso, título e que nenhuma frase atribui à cidade o que a pesquisa diz da região.
- `/escola/` mostra as duas contagens separadas.
