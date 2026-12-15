# F1. Rastro de cada mudança

Por quê: os PRs #117, #118 e #119 mudaram o acervo e o nível de cidades, e a descrição de cada um é só um caminho de arquivo local. Sem rastro, ninguém consegue saber depois o que mudou nem como foi conferido. Esta frente vem antes das outras porque protege todas elas.

## T1.1 Modelo de descrição de PR de dados

Feita neste PR: [../modelos/pr-dados.md](../modelos/pr-dados.md).

## T1.2 Guarda no CI para a descrição

**Objetivo.** Um PR que mexe em `src/data/` não passa no CI sem as quatro partes da regra 24.

**Passos.**
1. Criar `.github/workflows/descricao-pr.yml`, disparado em `pull_request` (`opened`, `edited`, `synchronize`) com filtro `paths: ['src/data/**']`.
2. O passo lê `github.event.pull_request.body` por variável de ambiente (nunca interpolado direto no comando) e falha se faltar qualquer um dos títulos `## O que mudou`, `## Números`, `## Como foi conferido` e `## O que ficou de fora`, ou se o corpo tiver menos de 400 caracteres, ou se começar com `C:\` ou `/home/`.
3. Nenhuma dependência nova: usar só `node` ou `bash` do próprio runner.

**Aceite.** Um PR de teste sem descrição falha nesse passo; o mesmo PR com o modelo preenchido passa. Os dois links de execução vão na descrição do PR da T1.2. O PR de teste é fechado sem mesclar.

**Conferência.** Abrir os dois logs e confirmar a mensagem de erro no primeiro e o passo verde no segundo.

## T1.3 Descrição dos PRs #117, #118 e #119

**Objetivo.** Quem abrir o histórico entende o que cada um mudou.

**Passos.**
1. Para cada PR, escrever um comentário no próprio PR com as quatro partes do modelo.
2. Fontes: o diff do PR, `trabalho/ondas/p4b-segunda-pesquisa-finas.json` (#117), `trabalho/qualidade/consequencias.csv` (#118 e #119) e a medição `docs/planejamento/medicoes/qualidade-2026-12-15.md`.
3. Números mínimos:
   - #117: 43 pesquisas novas, em quantas cidades, e o que ficou adiado.
   - #118: a regra que o integrador passou a aplicar.
   - #119: 350 cidades mantidas, 26 rebaixadas a regional, 4 fora da rede e 1 promovida, com os nomes das 31.

**Aceite.** Os três comentários existem e não citam caminho local.

**Conferência.** Os números dos comentários batem com `consequencias.csv` (contagem da coluna `acao`) e com o JSON do P4b.

## T1.4 Conferência 1 em 3 das 43 pesquisas do P4b

**Objetivo.** Saber se o lote que entrou mais rápido no 13c bate com a fonte.

**Passos.**
1. Ordenar as 43 obras de `trabalho/ondas/p4b-segunda-pesquisa-finas.json` pelo município e pegar a 1ª, a 4ª, a 7ª e assim por diante (15 obras).
2. Abrir cada página de origem e conferir autoria, título, ano, instituição e se o trabalho fala do município (as 3 perguntas do P3 no 13c).
3. Barbosa Ferraz e Rebouças já foram conferidas em 15/12 e contam se caírem no sorteio.

**Aceite.** `trabalho/qualidade/<data>/conferencia-t1-4.csv` com 15 linhas e veredito em todas. Se houver erro, a correção entra em PR de dados separado, citando esta tarefa.

## T1.5 Conferência 1 em 3 das 31 mudanças de nível da D12

**Objetivo.** Confirmar que as 26 rebaixadas, as 4 que saíram e a 1 promovida seguiram a regra.

**Passos.**
1. Filtrar `consequencias.csv` pelas linhas com `acao` diferente de `manter` (31), ordenar pelo município e sortear 1 em 3 (11).
2. Para cada uma, recontar no `eixos-escola.json` atual as pesquisas `pronto` com `escopo: municipio` e `pertinencia: lugar`, e comparar com o nível no site.

**Aceite.** `trabalho/qualidade/<data>/conferencia-t1-5.csv` com 11 linhas. Um nível errado não é corrigido nesta tarefa: vira nota para o Guilherme, porque mudar nível está fora do escopo.
