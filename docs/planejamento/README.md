# Planejamento do Te Amo Paraná

Versão 2 · 14/12/2026 · rede no ar com 145 cidades, 322 lugares em 108 cidades, 1328 referências acadêmicas, 21 rotas e 9 eixos.

Esta pasta guarda o plano para levar o Te Amo Paraná a ser a melhor referência pública sobre o Paraná, em cobertura e em qualidade. Ela foi escrita para ser executada em escala, por pessoas ou por agentes de IA, frente por frente. Nada aqui foi implementado ainda, salvo onde o texto diz "já no ar".

## A aposta

O Te Amo Paraná conta cada cidade pelo que se pesquisou sobre ela. Nenhum portal de turismo do estado faz isso. O comparativo de 14/12/2026 (frente 10) mostrou que o site já está à frente do Viaje Paraná e da Secretaria de Turismo em detalhe das fichas, créditos, pesquisas e mapa, e atrás em acessibilidade do site, idiomas, agenda e material para baixar.

## Como ler

| Nº | Frente | Arquivo | Prioridade | Depende de |
|---|---|---|---|---|
| 00 | Estado atual e números de partida | [00-estado-atual.md](00-estado-atual.md) | referência | — |
| 01 | Cobertura pelas pesquisas até as 399 cidades | [01-cobertura-ondas.md](01-cobertura-ondas.md) | alta | 00 |
| 01b | Segundo nível: a cidade pelas pesquisas da região (decidido em 14/12/2026) | [01b-segundo-nivel.md](01b-segundo-nivel.md) | alta | 12 |
| 02 | Profundidade por cidade: texto, eixos e roteiros | [02-profundidade-cidades.md](02-profundidade-cidades.md) | alta | 01 em andamento |
| 03 | Rede de gente: pesquisadores, NREs e prefeituras | [03-rede-de-gente.md](03-rede-de-gente.md) | média (antes da volta às aulas) | 02, decisões D6 e D7 |
| 04 | Acessibilidade do site e VLibras | [04-acessibilidade.md](04-acessibilidade.md) | alta | — |
| 05 | Inglês e espanhol | [05-idiomas.md](05-idiomas.md) | média | 04 |
| 06 | Festas por cidade | [06-festas-por-cidade.md](06-festas-por-cidade.md) | média | 01 |
| 07 | Dados abertos | [07-dados-abertos.md](07-dados-abertos.md) | escolha do Guilherme | 02 |
| 08 | Busca e filtros | [08-busca-filtros.md](08-busca-filtros.md) | alta | — |
| 09 | PDF imprimível das rotas e das cidades | [09-pdf-rotas.md](09-pdf-rotas.md) | média | — |
| 10 | Velocidade, SEO e comparativo contínuo | [10-velocidade-seo-comparativo.md](10-velocidade-seo-comparativo.md) | alta | — |
| 11 | Pendências herdadas das rodadas anteriores | [11-pendencias-herdadas.md](11-pendencias-herdadas.md) | alta | — |
| 12 | Base para executar em escala | [12-base-para-escala.md](12-base-para-escala.md) | **primeiro** | — |
| — | Decisões do Guilherme, abertas e tomadas | [decisoes.md](decisoes.md) | obrigatória | — |
| — | Placar: como saber se estamos à frente | [placar.md](placar.md) | referência | — |
| — | Regras inegociáveis para quem executa | [regras.md](regras.md) | obrigatória | — |
| — | Modelos de brief, PR e relatório | [modelos/](modelos/) | obrigatória | — |
| — | Lista dos 254 municípios fora da rede | [dados/municipios-fora-da-rede.csv](dados/municipios-fora-da-rede.csv) | dado | — |

## Ordem sugerida

1. Antes de tudo: ler [regras.md](regras.md) e [decisoes.md](decisoes.md). Valem para todas as frentes.
2. Primeiro: frente 12 (base para escala). Sem ela, frentes em paralelo dão conflito nos dados e o trabalho dos agentes se perde.
3. Ao mesmo tempo que a 12, porque não tocam os mesmos arquivos: frente 11 (pendências), frente 01 onda 2, frente 04 (parte técnica), frente 10 passo 1 (medir).
4. Com a 12 pronta: ondas 3 e 4 da frente 01, frente 02 nas 145 cidades já no ar, frentes 08 e 09.
5. Com a 12 pronta: o PR de código do segundo nível (frente 01b), e daí em diante cada onda roda nos dois níveis. Antes da onda 5, o Guilherme fecha a meta e as datas (D2).
6. Depois das decisões: frentes 05, 06, 07 e 03.

Para saber o que pode rodar junto, veja a tabela "Quem mexe em quê" na frente 12.

## Decisões que são do Guilherme

Todas estão em [decisoes.md](decisoes.md), com opções, sugestão e o que cada uma trava. A D1 (como chegar a quase todo o estado) já foi decidida: segundo nível.

## Modelos

- [modelos/brief-onda.md](modelos/brief-onda.md): o texto que cada agente de pesquisa recebe numa onda.
- [modelos/integrar-onda.md](modelos/integrar-onda.md): as checagens para juntar a pesquisa aos dados do site.
- [modelos/checklist-pr.md](modelos/checklist-pr.md): o que conferir antes e depois de cada PR.
- [modelos/relatorio-onda.md](modelos/relatorio-onda.md): o registro de cada onda.

## Como cada frente está escrita

Todas seguem o mesmo molde: **objetivo**, **critério de pronto**, **passos executáveis** (numerados, cada um cabe num PR ou numa tarefa de agente), **riscos**, **dependências** e **como conferir no ar**.

## Como atualizar este plano

- Uma frente terminada ganha, no topo do arquivo, a linha `Estado: concluída em DD/MM/AAAA (PR #N)`.
- Números de partida mudam só em [00-estado-atual.md](00-estado-atual.md).
- Mudança de rumo do Guilherme entra no arquivo da frente, com a data e as palavras dele.

## O que mudou na versão 2 (14/12/2026)

Revisão do plano a pedido do Guilherme ("Lapide esse planejamento"). Principais mudanças:

- **Frente 12 nova**, antes das ondas: os maiores arquivos de dados são uma linha só e dariam conflito em PRs paralelos; o trabalho dos agentes ficava fora do repositório e se perdia; faltavam testes gerais para lugares sensíveis, links e palavras proibidas; a cota de busca acabava no meio das ondas.
- **Meta de cobertura honesta**: o critério atual leva a cerca de 300 cidades; chegar a quase todo o estado depende da decisão D1.
- **[decisoes.md](decisoes.md)** e **[placar.md](placar.md)** novos.
- **Fatos corrigidos**: Londrina não tem nenhuma entrada no acervo por cidade (não é falta de pesquisa); Fazenda Rio Grande tem 18 trabalhos, nenhum `pronto`; o painel da escola já carrega sob demanda, e o peso da página inicial está em `atrativos.json`.
- **Ordem explícita** entre a mudança de formato de `leituras-cidades.json` (frente 02) e o integrador (frente 01).
- Limite de erro na revisão das ondas, plano de volta atrás, prioridade aos municípios do Mapa do Turismo e às sedes de NRE, títulos de pesquisa sem tradução, regras 20 a 23.

### Atualização de 14/12/2026, 19h

O Guilherme escolheu o **segundo nível** para chegar a quase todo o estado. Frente nova [01b-segundo-nivel.md](01b-segundo-nivel.md); frente 01, decisões, placar e modelos ajustados.
