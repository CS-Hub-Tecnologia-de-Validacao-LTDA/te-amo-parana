# 06 · Festas por cidade

Estado: concluída (PR #66 — 15/12/2026): `src/data/festas.json` publicado com **318 festas fixas em 165 cidades** (migrando as 12 entradas anteriores em 1 festa por cidade + extração de 181 páginas municipais e 29 notícias oficiais do Viaje Paraná/SETU abertas ao vivo em 15/12/2026, com 75 festas ligadas a pesquisas do acervo; a Higiene H6, PR #85, manteve as 21 ligações que tratam da festa e tirou as outras 54), bloco `"Festas da cidade"` nas páginas `/cidade/<slug>/`, painel escolar lendo `festas.json`, página `/festas/` filtrável por busca, mês, eixo e território (com URL sincronizada e indexada em `busca.json`) e teste `tests/festas.test.mjs` que falha o build se houver `edicao.fim` vencida.

## Objetivo

Cada cidade da rede mostra as suas festas fixas (as que acontecem todo ano), com mês, o que se celebra e o link para a fonte oficial, e o site tem um calendário anual do Paraná para a escola planejar saídas e aulas.

## Ponto de partida

- Existe um calendário de 12 festas em `src/data/eixos-escola.json` (`calendarioFestas`), mostrado só no painel da escola (`src/components/EscolaEixosModal.ts`). Ele já traz um caso que mostra o cuidado necessário: a Festa da Uva de Colombo de fevereiro de 2027 foi cancelada pela prefeitura em 23/11/2026.
- A Secretaria de Turismo tem um calendário de eventos com cadastro de organizadores e filtros por tipo, sem filtro por município.
- O Te Amo Paraná não é uma agenda de eventos e não deve tentar ser.

## Decisão de escopo

O site registra **festas fixas**, com mês e significado, e manda para o calendário oficial para datas do ano. Não publica data exata de uma edição a menos que a fonte oficial do ano a confirme, e retira a data quando a edição passa.

## Critério de pronto da frente

- Arquivo `src/data/festas.json` com pelo menos uma festa fixa para 150 cidades, cada uma com fonte oficial lida.
- Página da cidade mostra "Festas da cidade" quando houver.
- Página `/festas/` com o calendário do ano por mês, filtrável por eixo e território.
- Nenhuma festa com data de edição vencida no ar (teste).

## Passos executáveis

1. **Formato.** `festas.json`: lista de `{id, cidade, nome, mes, periodo, oQueCelebra, linha, fonte:{label,url,lidoEm}, edicao?:{inicio,fim,fonte}, aviso?}`. `mes` é o mês habitual; `edicao` só quando a fonte do ano confirma; `aviso` para cancelamento ou mudança.
2. **Migrar as 12 festas atuais** de `calendarioFestas` para o formato novo, separando as linhas que juntam duas cidades ("Mandaguari / Rolândia") em uma festa por cidade. O painel da escola passa a ler de `festas.json`.
3. **Levantar festas por cidade.** Agente lê, para cada cidade da rede, o site oficial da prefeitura e o calendário da Secretaria de Turismo, e grava festas fixas com fonte. Festa religiosa e festa de comunidade tradicional entram com o significado contado pela fonte, atribuído (regra 5). Lotes de 15 cidades.
4. **Ligar às pesquisas.** Quando um trabalho do acervo trata da festa, o campo `linha` e um link para o trabalho entram na festa.
5. **Bloco na página da cidade.** `scripts/hubs.mjs` mostra "Festas da cidade" com mês, nome, o que se celebra e "Confira a data deste ano no site da prefeitura".
6. **Página `/festas/`.** Gerada no build, por mês, com filtro por eixo e território e link para cada cidade.
7. **Teste de validade.** Falha o build se houver `edicao.fim` anterior à data do build. Assim nenhuma data vencida fica no ar.
8. **Revisão anual.** Rotina em janeiro: reler as fontes das festas com `edicao` e de todas as que têm `aviso`.

## Riscos

- **Data errada leva uma turma a uma festa que não acontece.** Mitigação: sem data exata por padrão; teste de validade; aviso de cancelamento.
- **Festas de comunidades tradicionais** (congadas, festas indígenas, de terreiro). Mitigação: só o que a fonte pública conta, atribuído, sem endereço de comunidade (regra 7).
- **Parecer agenda oficial.** Mitigação: o texto manda sempre para a fonte oficial.

## Dependências

- Frente 01: as cidades novas entram no levantamento em lotes seguintes.
- Frente 08: os filtros de `/festas/` reaproveitam os filtros gerais.

## Como conferir no ar

- `/festas/` lista as festas por mês e os filtros funcionam.
- A página de uma cidade com festa mostra o bloco e o link da fonte.
