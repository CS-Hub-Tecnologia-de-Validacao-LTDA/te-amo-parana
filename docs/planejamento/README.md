# Planejamento do Te Amo Paraná

Versão 1 · 14/12/2026 · rede no ar com 145 cidades, 322 lugares em 108 cidades, 1328 referências acadêmicas, 21 rotas e 9 eixos.

Esta pasta guarda o plano para levar o Te Amo Paraná a ser a melhor referência pública sobre o Paraná, em cobertura e em qualidade. Ela foi escrita para ser executada em escala, por pessoas ou por agentes de IA, frente por frente. Nada aqui foi implementado ainda, salvo onde o texto diz "já no ar".

## A aposta

O Te Amo Paraná conta cada cidade pelo que se pesquisou sobre ela. Nenhum portal de turismo do estado faz isso. O comparativo de 14/12/2026 (frente 10) mostrou que o site já está à frente do Viaje Paraná e da Secretaria de Turismo em detalhe das fichas, créditos, pesquisas e mapa, e atrás em acessibilidade do site, idiomas, agenda e material para baixar.

## Como ler

| Nº | Frente | Arquivo | Prioridade | Depende de |
|---|---|---|---|---|
| 00 | Estado atual e números de partida | [00-estado-atual.md](00-estado-atual.md) | referência | — |
| 01 | Cobertura pelas pesquisas até as 399 cidades | [01-cobertura-ondas.md](01-cobertura-ondas.md) | alta | 00 |
| 02 | Profundidade por cidade: texto, eixos e roteiros | [02-profundidade-cidades.md](02-profundidade-cidades.md) | alta | 01 em andamento |
| 03 | Rede de gente: pesquisadores, NREs e prefeituras | [03-rede-de-gente.md](03-rede-de-gente.md) | média (janeiro) | 02, decisão do Guilherme |
| 04 | Acessibilidade do site e VLibras | [04-acessibilidade.md](04-acessibilidade.md) | alta | — |
| 05 | Inglês e espanhol | [05-idiomas.md](05-idiomas.md) | média | 04 |
| 06 | Festas por cidade | [06-festas-por-cidade.md](06-festas-por-cidade.md) | média | 01 |
| 07 | Dados abertos | [07-dados-abertos.md](07-dados-abertos.md) | escolha do Guilherme | 02 |
| 08 | Busca e filtros | [08-busca-filtros.md](08-busca-filtros.md) | alta | — |
| 09 | PDF imprimível das rotas e das cidades | [09-pdf-rotas.md](09-pdf-rotas.md) | média | — |
| 10 | Velocidade, SEO e comparativo contínuo | [10-velocidade-seo-comparativo.md](10-velocidade-seo-comparativo.md) | alta | — |
| 11 | Pendências herdadas das rodadas anteriores | [11-pendencias-herdadas.md](11-pendencias-herdadas.md) | alta | — |
| — | Regras inegociáveis para quem executa | [regras.md](regras.md) | obrigatória | — |
| — | Modelos de brief, PR e relatório | [modelos/](modelos/) | obrigatória | — |
| — | Lista dos 254 municípios fora da rede | [dados/municipios-fora-da-rede.csv](dados/municipios-fora-da-rede.csv) | dado | — |

## Ordem sugerida

1. Antes de tudo: ler [regras.md](regras.md). Vale para todas as frentes.
2. Em paralelo, desde já: frente 11 (pendências), frente 01 onda 2, frente 04 (parte técnica), frente 08.
3. Em seguida: frente 02 nas 145 cidades já no ar, frente 10 (medição), frente 09.
4. Depois das decisões do Guilherme: frentes 05, 06, 07.
5. Janeiro, com as escolas de volta: frente 03.

## Decisões que são do Guilherme

Cada arquivo marca com **Decisão do Guilherme** o que não deve ser feito sem a palavra dele. As principais:

- Instalar o VLibras (código externo do governo federal) — frente 04.
- Publicar em inglês e espanhol e com qual tradução — frente 05.
- Abrir os dados e com qual licença — frente 07.
- Contatar pesquisadores, NREs e prefeituras, e com qual texto — frente 03.
- Relação com o programa Turismo na Escola da Secretaria de Turismo — frente 03.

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
