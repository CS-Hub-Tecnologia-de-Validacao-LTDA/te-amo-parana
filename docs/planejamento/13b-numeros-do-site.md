# 13b. Números do site: um número para cada coisa

Estado: **concluída em 15/12/2026 (PRs #92 a #101 — Unificação Metodológica M1–M8)**. Todos os 5 erros sinalizados na rodada 10 foram corrigidos nos dados, templates, modais, traduções EN/ES, dados abertos (`/dados/referencias.csv`) e travados por guardas permanentes em `tests/numeros.test.mjs`, `tests/regras.test.mjs` e `tests/dados-abertos.test.mjs`.

Pedido do Guilherme, 15/12/2026: *"Sinaliza todos esses erros grosseiros e norteia a correção no te amo Paraná"*.

Esta página é um anexo da [frente 13](13-qualidade-dos-dados.md) e segue o [NORTE](../NORTE.md) e a série Higiene H1 a H8. Cada erro traz a causa, o número certo, onde mexer e o critério de pronto.

## Resumo

| # | Erro visto no site | Causa | Resultado aplicado (PRs #92–#99) |
|---|---|---|---|
| 1 | Trabalhos aparecem como 2.116, 2.117, 1.328 e 1.199 | 2.116 conta vínculos obra×cidade (e incluía 4 vínculos de recorte), não obras; 2.117, 1.328 e 1.199 eram números escritos à mão e antigos | **1.882 obras distintas** (após canonização de 27 espelhos e separação de capítulos de coletânea), ligadas a 381 cidades por **2.112 vínculos obra×cidade** + **4 vínculos em recortes regionais** (`porRecorte`, `13c` P8) |
| 2 | Cidades: 381 na capa, 145 no Sobre, 359 + 22 na exportação | 145 era texto à mão antigo; 359 + 22 contava escopo das linhas, não o nível da cidade | **381 = 357 no nível principal + 24 no segundo nível**, unificado em PT/EN/ES, JSON-LD, `llms.txt` e modais (PRs #93–#94 / M2–M3) |
| 2b | "Pesquisa regional" sem explicação | A definição só aparecia na página da cidade | Frase fixa única `DEFINICAO_PESQUISA_REGIONAL` (+ EN/ES) em `src/lib/segundoNivel.ts`, exibida em todas as superfícies (PR #94 / M3) |
| 3 | "Referências universitárias" e "trabalhos acadêmicos" cobriam IBGE, INPI, prefeituras, normas e notícias | O rótulo nasceu quando o acervo só tinha pesquisa | Campo revisado `tipo` (7 valores) em 100% dos 2.116 vínculos: **1.490 `pesquisa`**, **313 `dado_oficial`**, **42 `poder_publico`**, **14 `noticia`**, **12 `registro_inpi`**, **9 `editorial_institucional`**, **2 `norma`**; rótulos PT/EN/ES, filtro e `referencias.csv` unificados (PRs #97–#99 / M6a–M6c) |
| 4 | Sobre: "Sul do Paraná ... a ser implementado em 2025" | Nota copiada da página oficial em 2025 e não relida | Releitura registrada em **15/12/2026** sem ano caduco em `rede-parana.json` e `fontes.json` (PR #93 / M2) |
| 5 | Sobre e README: "60 fps em GPU" | Afirmação sem medição | Removido de `PortfolioComturModal.ts`, `fontes.json` e `README.md`, travado por guarda em `tests/numeros.test.mjs` (PR #93 / M2) |

A exportação usada pela revisão como "fonte certa" (`autores-por-cidade-2026-12-15.csv`, 1.029 linhas, 942 a 955 obras conforme a regra de contagem) é a lista filtrada da frente 03: só trabalhos `pronto` e `restricao` que não são do IBGE. Ela serve para contato com autores e não é o acervo inteiro, por isso não é o número a mostrar.

## Erro 1. Quantos trabalhos

**Causa.** O integrador (`scripts/onda/integrar.mjs`, linhas 409 a 420 e 452) conta cada linha de `eixos-escola.json`, `porCidade`. Uma obra que trata de 4 cidades vira 4 linhas. Esse total (2.116) vai para `resumoContagens.total` e `acervo-academico.json`, `totalCatalogado`, e o site o lê como se fosse o número de obras. Os outros números não vêm dos dados:

- `index.html`, linha 281: "Para a Escola (2117 estudos)", escrito à mão antes da Higiene H6, que tirou uma duplicata e levou o acervo a 2.116.
- `src/data/fontes.json`, item `rede-academica-pr`: título "Levantamento de 1199 Trabalhos Catalogados" e descrição "1328 registros ... nas 145 cidades ... 1130 prontos", de antes das ondas.

**Número certo e regra.** Uma obra é uma URL de fonte, sem `http`/`https`, sem `?` e `#` e sem barra final; sem URL, conta o crédito. Na `main` de hoje: **1.883 obras**, **2.116 vínculos**, 8 vínculos sem URL. O site diz "1.883 referências" (ou "obras") e, quando falar de cidades, "ligadas a 381 cidades". O número de vínculos só aparece onde a conta é por cidade (o painel da escola por cidade e `referencias.csv`, que tem uma linha por vínculo).

Os números por situação (`pronto` 1.276, `complementar` 629, `conferir` 198, `restricao` 13) também são vínculos. Ao trocar a contagem, cada um ganha a versão por obra, e o texto diz qual é qual.

**Onde mexer.**

1. `scripts/onda/integrar.mjs`: calcular também `obras` (regra acima) e gravar em `resumoContagens.obras` e `acervo-academico.json` (`totalObras`), mantendo `total` como vínculos com o nome trocado para `vinculos` no mesmo PR, para ninguém mais ler um pelo outro.
2. Trocar quem mostra o total por `obras`: `scripts/hubs.mjs` linhas 435 a 444, 494, 605 e 663; `scripts/idiomas.mjs` linha 364; `scripts/edicao.mjs` linha 251; `src/components/EscolaEixosModal.ts` linha 316; `src/components/PortfolioComturModal.ts` linhas 418 a 424.
3. `index.html` linha 281: tirar o número escrito à mão. Ou o link fica sem número, ou o número entra no build pela mesma fonte.
4. `src/data/fontes.json`, `rede-academica-pr`: título e descrição sem números, ou com números gerados no build. O texto descreve o acervo, não o conta.
5. `scripts/dados-abertos.mjs` linha 267: "Catálogo completo de N referências" passa a "N vínculos entre M obras e as cidades".
6. [placar](placar.md), linha "Pesquisas creditadas": trocar para duas linhas, obras e vínculos.

**Critério de pronto.**

- Nenhum número de trabalhos escrito à mão em `index.html`, `src/` ou `scripts/` (busca por `\b\d{3,4}\s*(estudos|trabalhos|referências|registros)` vazia, fora dos dados de cada obra).
- Capa, `/escola/`, `/sobre/`, portfólio, traduções e `/dados/` mostram o mesmo número de obras.
- Teste novo no CI: recalcula as obras a partir de `porCidade` e compara com `resumoContagens.obras` e `acervo-academico.json`.

## Erro 2. Quantas cidades

**Causa.**

- 381 (357 + 24) vem de `rede-parana.json`, campo `nivel` de cada cidade, e é o número que o NORTE manda usar.
- 145 está escrito à mão em `src/data/fontes.json` (`rede-academica-pr`), que o Sobre lista em "Fontes e referências institucionais" (`scripts/hubs.mjs`, linhas 705 a 707). Também em `src/styles/modais.css` linha 1227, só como comentário.
- 359 + 22 é a exportação contando cidades que têm pelo menos uma linha com escopo `municipio`. As 2 cidades de diferença são Antônio Olinto e Prado Ferreira: cada uma tem **um** trabalho próprio `pronto` e dois regionais. Com um trabalho próprio só, elas ficam no segundo nível pela regra do [01b](01b-segundo-nivel.md). Então os dados estão certos e a exportação mediu outra coisa. Não há decisão a tomar aqui.

**Número certo.** 381 cidades na rede: 357 no nível principal e 24 no segundo nível. Fonte única: `rede-parana.json`, `resumo`, calculado pelo integrador.

**"Pesquisa regional".** Hoje a explicação só está em `src/lib/segundoNivel.ts` (`avisoSegundoNivelTexto`), usada na página da cidade, e no painel da escola. A capa, o Sobre, a busca (`scripts/indice-busca.mjs` linha 40), o mapa (`src/components/MinhaCidade.ts` linha 57) e o `llms.txt` (`scripts/edicao.mjs` linha 285) mostram o rótulo sem dizer o que é.

Frase única, em `segundoNivel.ts`, usada em todos esses lugares: *"Pesquisa regional: ainda não achamos estudo só sobre esta cidade; a página reúne pesquisas sobre a região que a citam pelo nome."* (ajustar o texto se ele preferir; o que importa é haver um só).

**Onde mexer.**

1. `src/data/fontes.json`, `rede-academica-pr`: tirar 145 (mesmo passo do erro 1, item 4).
2. `src/styles/modais.css` linha 1227: comentário sem número.
3. `src/lib/segundoNivel.ts`: exportar a frase; capa, Sobre (`scripts/hubs.mjs` linha 663) e painel da escola mostram a frase uma vez, junto do "24 pela pesquisa regional". Na busca e no mapa, o rótulo vira link ou dica com a mesma frase.
4. Exportação da frente 03 (`autores-por-cidade`): coluna `nivel` vem de `rede-parana.json` (já vem) e o cabeçalho do arquivo diz que é filtrada. Quem contar cidades por ela usa `nivel`, não `escopo`.

**Critério de pronto.**

- Nenhum "145" ligado a cidades em `src/`, `scripts/` e `index.html`.
- Capa, Sobre, `/escola/`, `/dados/` e as três línguas dizem 381, 357 e 24, lidos de `resumo`.
- A frase de "pesquisa regional" aparece igual onde o rótulo aparece; teste no CI compara.

## Erro 3. "Referências universitárias"

**Causa.** O acervo tem pesquisa de universidade e revista, e também dados do IBGE, registros do INPI, planos e páginas de prefeituras, decretos e leis, e notícias da Agência Estadual. O rótulo "universitárias" e "trabalhos acadêmicos" vem de quando só havia pesquisa. Aparece em `scripts/hubs.mjs` linhas 437, 444, 494 e 663; `scripts/idiomas.mjs` linha 135 ("estudios universitarios"); `src/components/PortfolioComturModal.ts` linha 420 ("universidades públicas e privadas"); `scripts/dados-abertos.mjs` linha 267 ("referências acadêmicas"); `src/data/fontes.json` (`rede-academica-pr`).

**Tamanho (estimativa por regra simples, não dado do site).** Das 1.883 obras: 1.503 pesquisa, 312 IBGE, 43 poder público, 12 normas legais, 11 INPI, 2 notícias. A lista dos 380 que não são pesquisa está em [`dados/qualidade-2026-12-15/fontes-que-nao-sao-pesquisa.csv`](dados/qualidade-2026-12-15/fontes-que-nao-sao-pesquisa.csv), gerada por `como-gerar-tipos.py`. A regra erra nas bordas (editoras comerciais e revistas de prefeitura caem em "pesquisa"); serve para orientar a revisão.

**Regra.**

- "Referências" (ou "obras") é o nome do conjunto inteiro.
- "Pesquisas" ou "estudos" só para obras de tipo pesquisa.
- Nenhum texto do site usa "universitárias" para o conjunto. "Acadêmicas" só com o número das pesquisas.

**Onde mexer.**

1. Dado: campo `tipo` em cada obra de `porCidade` (`pesquisa`, `dado_oficial`, `poder_publico`, `norma`, `registro_inpi`, `noticia`), preenchido a partir do CSV e conferido à mão nas bordas. Um PR só para esse campo (regra 20).
2. Integrador: contar obras por `tipo`.
3. Textos: trocar os rótulos nos arquivos acima. Onde couber, "1.883 referências, das quais 1.503 pesquisas" (com os números do dia).
4. `referencias.csv` em `/dados/`: coluna `tipo`.

**Critério de pronto.**

- Toda obra com `tipo`; teste no CI barra obra sem `tipo`.
- Nenhum "universitárias", "trabalhos acadêmicos" ou "estudios universitarios" descrevendo o conjunto (lista de exceções com data, como na frente 13, passo 1).
- Número de pesquisas e de referências vem do integrador.

## Erro 4. "A ser implementado em 2025"

**Causa.** A nota sobre o território Sul do Paraná foi copiada da página oficial de territórios turísticos e não foi relida. Está em `src/data/rede-parana.json` linha 58 (`nota`) e `src/data/fontes.json` linha 78.

**Número certo.** O que a página oficial disser no dia da leitura, com a data ("Em 15/12/2026, a página oficial ..."). Se a página não disser se foi implantado, o texto diz só que a página lista o território, sem ano.

**Critério de pronto.** As duas notas releem a fonte e trazem a data da leitura; nenhum ano no futuro do passado.

## Erro 5. "60 fps em GPU"

**Causa.** Frase de propaganda técnica sem medição, em `src/components/PortfolioComturModal.ts` linha 205, `src/data/fontes.json` linha 31 e `README.md` linha 25. Fere a regra 1 ("Fake é inadmissível"). Os comentários de código que citam 60 fps não aparecem no site e ficam.

**Onde mexer.** Tirar a frase dos três lugares, ou trocar por uma medição registrada em `medicoes/` (aparelho, página, ferramenta, data). A medição de velocidade que existe (`medicoes/velocidade-2026-12-15.md`) mede carregamento, não quadros por segundo.

**Critério de pronto.** Nenhum "fps" em texto mostrado ao público sem link para a medição.

## Guarda para não voltar

Um teste novo, `tests/numeros.test.mjs`, junto da série Higiene H7:

1. Recalcula obras, vínculos e cidades (principal, segundo nível) a partir dos dados e compara com `resumoContagens`, `acervo-academico.json` e `rede-parana.json`, `resumo`.
2. Procura números de obras e cidades escritos à mão em `index.html`, `src/**/*.ts`, `scripts/*.mjs` e `src/data/fontes.json`.
3. Procura os rótulos do erro 3 descrevendo o conjunto.
4. Procura "fps" em texto público.

Os casos de hoje entram numa lista de exceções com data, que só pode diminuir.

## Ordem sugerida

1. Erros 4 e 5 (texto, um PR pequeno).
2. Erro 1, itens 3 e 4, e erro 2, itens 1 e 2: tirar os números escritos à mão (um PR).
3. Erro 1, itens 1, 2, 5 e 6: contagem por obra no integrador e nos textos (um PR de código, depois um de dados rodando o integrador).
4. Erro 2, item 3: a frase de "pesquisa regional" (um PR).
5. Erro 3: campo `tipo` (PR de dados) e rótulos (PR de código).
6. A guarda acima entra no primeiro PR e cresce a cada passo.

## Como conferir no ar

Depois de cada PR, abrir capa, `/escola/`, `/sobre/`, uma página de cidade do segundo nível, `/dados/`, `/en/` e `/es/`, e ver o mesmo número de obras e de cidades em todas, com "pesquisa regional" explicado.
