# 12 · Base para executar em escala

Estado: concluída em 14/12/2026 (PR #53: formatação dos JSONs grandes com 0% de aumento no gzip; PR #54: integrador `scripts/onda/integrar.mjs`, testes-guarda `tests/regras.test.mjs`, pasta `trabalho/` e `scripts/conferir-links.mjs`). **Pré-requisito** cumprido.

## Por que esta frente existe

A revisão do plano em 14/12/2026 achou cinco pontos que quebram quando o trabalho passa de uma pessoa para muitos agentes ao mesmo tempo:

1. **Os maiores arquivos de dados são uma linha só.** `eixos-escola.json` (cerca de 1 MB), `atrativos-detalhes.json` e `ficha-estudos.json` são gravados sem quebra de linha. Dois PRs que mexem neles sempre dão conflito no Git, mesmo mexendo em cidades diferentes.
2. **O trabalho dos agentes some.** As entradas, as saídas e os scripts das ondas ficaram em `/home/user/expansao/`, dentro do contêiner da sessão. Quando o contêiner é reciclado, tudo isso se perde. A rodada de 13 municípios de 14/12/2026 (pasta `v19`) já se perdeu assim.
3. **O integrador não está no repositório.** Cada onda usou um script descartável (`gerar20.py`, `gerar25.py`, `gerar27.py`), com regras repetidas à mão.
4. **A cota de busca acaba no meio.** Nas ondas de 14/12/2026, a cota de buscas na web acabou com os agentes ainda trabalhando, e várias cidades ficaram com fontes fracas.
5. **Faltam testes gerais para as regras inegociáveis.** Hoje há testes para casos específicos (Salto Apucaraninha, Capela Santa Bárbara), mas nenhum que pegue qualquer quilombo, terreiro ou sambaqui com ponto no mapa, nem link quebrado.

## Objetivo

Deixar o repositório pronto para receber trabalho de muitos agentes sem conflito, sem perda e sem que uma regra inegociável dependa da memória de quem executa.

## Critério de pronto da frente

- Dois PRs de dados sobre cidades diferentes mesclam sem conflito.
- Toda onda tem entrada, saída, integração e relatório guardados no repositório.
- O integrador da frente 01 roda a partir do repositório e reproduz a onda 1.
- Testes gerais barram: lugar sensível com ponto, link sem `https`, palavra proibida em qualquer arquivo de dados, cidade com menos de 2 `pronto` entrando pela pesquisa.
- Existe uma checagem de links quebrados que roda fora do CI e abre uma lista de correção.

## Passos executáveis

1. **Formatar os dados com uma entrada por linha.** Gravar `eixos-escola.json`, `atrativos-detalhes.json` e `ficha-estudos.json` com quebra de linha por cidade ou por ficha (JSON com indentação), sem mudar o conteúdo. Medir o aumento de tamanho no `dist/` comprimido; se passar de 5%, manter a formatação só no repositório e compactar no build.
2. **Dividir por cidade (se o passo 1 não bastar).** `src/data/acervo/<slug-da-cidade>.json` e `src/data/leituras/<slug>.json`, juntados no build por um script. Cada cidade nova vira um arquivo novo, e PRs de ondas diferentes não se tocam.
3. **Pasta de trabalho versionada.** `trabalho/ondas/onda-N/` na raiz do repositório, fora do build: `entrada_*.json`, `agents/*.json`, `gerados.json`, `relatorio.md`. Ver [decisoes.md](decisoes.md), item D9, sobre deixar isso no repositório ou no Drive.
4. **Integrador no repositório.** `scripts/onda/integrar.mjs` com as checagens de [modelos/integrar-onda.md](modelos/integrar-onda.md), mais um teste que roda o integrador sobre um caso pequeno de exemplo.
5. **Fila de PRs de dados.** Regra: só um PR que mexe em `src/data/` aberto por vez por arquivo. Quem chega depois atualiza a sua branch a partir da `main` e roda o integrador de novo, em vez de resolver conflito à mão no JSON.
6. **Testes-guarda gerais** em `tests/regras.test.mjs`:
   - lugar cujo nome, resumo ou cuidado fale em quilombo, terra indígena, aldeia, tekoha, terreiro, sambaqui, sítio arqueológico, arte rupestre, faxinal ou assentamento precisa estar em `modoLeitura`, ou constar numa lista de exceções com o motivo escrito;
   - todo `u`, `url` e `linkOficial` em `src/data/` começa com `https://` e não tem `parana.pr.gov.br`;
   - as palavras proibidas da regra 8 não aparecem em nenhum arquivo de `src/data/` (hoje o teste olha só `src/**/*.ts` e `.css`);
   - toda cidade com `noMapa: false` tem 2 ou mais `pronto` do seu nível (sobre ela, no principal; sobre a região, no segundo nível, ver [01b](01b-segundo-nivel.md)) e texto em `leituras-cidades.json`.
7. **Checagem de links.** Script `scripts/conferir-links.mjs` que faz um pedido leve a cada link de fonte (com pausa entre pedidos e identificação genérica), e grava `trabalho/links/AAAA-MM-DD.csv` com os que falharam. Roda à mão ou numa rotina mensal, nunca no CI (o CI não deve depender de sites de terceiros). Link que falhar duas vezes seguidas vira item de correção.
8. **Orçamento de busca por agente.** No brief de cada onda, um limite de buscas por município (por exemplo, 6) e a ordem das fontes. O agente grava a saída cidade a cidade e, quando a cota acabar, para e escreve em `pendencias` onde parou. A onda seguinte começa por essas.
9. **Plano de volta atrás.** Cada PR de onda é um commit só (mesclagem com squash). Se a revisão do passo 6 da frente 01 achar erro depois de mesclado, reverte-se o PR inteiro e a onda volta para a fila, em vez de consertar item por item no ar.
10. **Mapa de arquivos por frente.** Tabela abaixo, para saber o que pode rodar em paralelo.

## Quem mexe em quê

| Arquivo | 01 | 02 | 04 | 05 | 06 | 07 | 08 | 09 | 10 |
|---|---|---|---|---|---|---|---|---|---|
| `src/data/eixos-escola.json` | ✔ | ✔ | | | ✔ | | | | ✔ |
| `src/data/rede-parana.json` | ✔ | | | | | | | | |
| `src/data/leituras-cidades.json` | ✔ | ✔ | | | | | | | |
| `src/data/atrativos*.json` | ✔ | ✔ | ✔ | | | | | | ✔ |
| `src/data/roteiros.json` | | ✔ | | ✔ | | | | | |
| `scripts/hubs.mjs` | | ✔ | | | ✔ | | ✔ | ✔ | ✔ |
| `scripts/edicao.mjs` | | | ✔ | ✔ | | ✔ | ✔ | | ✔ |
| `src/style.css` | | | ✔ | | | | ✔ | ✔ | |

Frentes que não dividem arquivo podem rodar juntas. As que dividem entram na fila do passo 5.

## Riscos

- **Formatar os JSON muda o tamanho e a ordem das chaves.** Mitigação: PR só de formatação, com teste que compara o conteúdo antes e depois.
- **Dividir por cidade quebra o painel da escola.** Mitigação: o build junta tudo no mesmo formato de hoje; o código do site não muda.
- **Exceções demais na lista do teste de lugares sensíveis.** Mitigação: cada exceção tem motivo escrito e passa pela revisão do Guilherme.

## Dependências

Nenhuma. Vem antes das ondas 3 em diante e antes de rodar as frentes 02, 06 e 10 em paralelo.

## Como conferir

- Abrir dois PRs de teste em cidades diferentes e ver os dois mesclarem sem conflito.
- Rodar o integrador sobre um caso de teste montado com 3 cidades da onda 1 (tiradas dos dados da `main`) e conferir que gera os mesmos registros. A saída original dos agentes da onda 1 não está no repositório e pode não existir mais.
