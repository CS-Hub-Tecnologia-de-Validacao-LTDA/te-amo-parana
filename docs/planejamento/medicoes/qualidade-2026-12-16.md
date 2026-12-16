# Medição de Qualidade dos Dados · 2026-12-16

Gerado por `node scripts/conferir-qualidade.mjs` sobre `src/data/`. Listas detalhadas em `trabalho/qualidade/2026-12-16/`.

| Indicador | Valor |
|---|---:|
| Cidades na rede (principais + regionais) | **377** (329 + 48) |
| Referências distintas (obras) / `tipo=pesquisa` | **2019** (**1626** pesquisas) |
| Vínculos obra×cidade em `eixos-escola.json` | **2250** (4 em recortes regionais) |
| Municípios principais com < 2 trabalhos `pronto` (qualquer `tipo`) | **0** |
| Municípios principais com só 1 `pesquisa` `pronto` (qualquer escopo / sem reserva regional) | **14** (**10** sem reserva) |
| Cidades da rede cuja primeira referência de aula não é `tipo=pesquisa` (`cidadesAulaNaoPesquisa`) | **52** |
| Cidades principais com ≤ 1 trabalho `pronto` próprio não-IBGE (Lista 01 / `cidades-uma-pesquisa.csv`) | **26** (**29** por `tipo=pesquisa`) |
| Principais com só 1 `pesquisa` própria `pertinencia: lugar` (`09-principais-uma-pesquisa-lugar.csv`; 1/2/3/4/5+) | **29** (29 / 206 / 64 / 20 / 10) |
| Candidatos técnicos para triagem de pertinência D13 (`pertinencia-candidatos.csv`) | **274** vínculos (**4** cidades finas; 0 sem `pertinencia`) |
| Valores distintos de linha temática no acervo (`patrimonio-fe` total / sem `sublinha`) | **9** (579 / 0) |
| Trabalhos `pronto` sem `escopo` — não-IBGE / IBGE (Lista 02a) | **0** / 0 |
| `pronto` com `escopo: municipio` sem citar município em `cr`/`pt` (Lista 02b) | **110** |
| Vínculos em URL usada em ≥ 3 cidades (Lista 02c) | **155** |
| Links a trocar ou ausentes — total / `pronto` (Lista 03) | **7** (0 `pronto`) |
| Ocorrências de gênero adivinhado em `leituras-cidades.json` / `eixos-escola.json` (Lista 04) | **0** / **0** |
| Leituras que abrem pelo IBGE (Lista 05) | **0** de 377 |
| Linhas com resumo `tx` repetido — total / mesma cidade (Lista 06) | **0** (0 na mesma cidade) |
| Cidades da rede sem lugar no mapa (Lista 07) | **256** |
| NREs distintos brutos / limpos / com prefixo `NRE ` | **32** / **32** / **0** |
| Grau de conferência por vínculo (`agente` / `claude` / `humano` — P17.1) | **2236** / **18** / **0** |
| Legibilidade das leituras (mediana / média pal. por frase · ≤20 · perguntas >25 — P17.5) | **32** / 33.7 (9 ≤ 20; 169 perg. > 25; 0 com aprofundada) |
| Campos legados (`f` / `l` / `eixos.fase` / `papel` / `cidade.fase` / `papeis` / `destaques.fase` / `faseLabel`) | 0 / 0 / 0 / 0 / 0 / 0 / 0 / 0 |
