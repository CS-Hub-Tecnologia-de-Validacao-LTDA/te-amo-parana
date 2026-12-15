# F3. Fechar a classificação do que já está no acervo

Por quê: o 13c criou os campos `pertinencia`, `escopo` e `linha`, mas ficaram restos. Enquanto eles existirem, as contagens da F2 e as leituras da F4 se apoiam em vínculos que ninguém leu.

## T3.1 As 37 pesquisas sem pertinência

**Objetivo.** 0 pesquisa `pronto` sem `pertinencia`. Hoje são 37 vínculos (36 obras, 32 cidades).

**Passos.**
1. Listar com `pnpm qualidade:check` (`pertinencia-candidatos.csv`, filtro "sem pertinencia").
2. Para cada vínculo, ler a página do trabalho e responder às 3 perguntas do P3 ([13c](../13c-plano-avaliacao-15-12.md), D13: conta se falar da cidade).
3. Gravar `lugar` ou `coleta`, com o trecho lido no CSV de conferência.

**Aceite.** A medição mostra 0 sem pertinência. Se alguma cidade passar a ter só 1 pesquisa `lugar`, ela entra na lista da F2; não muda de nível.

## T3.2 Lista 02b em 3 lotes

**Objetivo.** Cada um dos 143 trabalhos marcados como do município, sem citar o município no crédito ou no título, tem um veredito lido.

| Lote | Municípios | Vínculos |
|---|---|---:|
| T3.2a | A a F | 50 |
| T3.2b | G a O | 42 |
| T3.2c | P a Z | 51 |

**Passos.**
1. Ler o resumo ou o texto do trabalho.
2. Se fala do município, registrar o trecho na conferência e manter o `escopo`.
3. Se não fala, corrigir para `regiao` ou `estado`.

**Aceite.** A Lista 02b regenerada só tem casos com trecho registrado. A descrição diz quantos mantiveram e quantos mudaram de escopo. Uma mudança de escopo que deixe a cidade com 1 pesquisa própria vai para a F2; o nível não muda nesta tarefa.

## T3.3 Sublinhas de `patrimonio-fe` em 5 lotes

**Objetivo.** 0 vínculo de `patrimonio-fe` sem `sublinha`. Hoje são 577 de 728, como pede a D15.

| Lote | Eixos | Vínculos |
|---|---|---:|
| T3.3a | 1 a 4 | 88 |
| T3.3b | 5 | 129 |
| T3.3c | 6 (com os 4 do recorte Oeste) | 155 |
| T3.3d | 7 | 124 |
| T3.3e | 8 e 9 | 81 |

**Passos.**
1. Usar as sublinhas que já existem no acervo antes de criar uma nova.
2. Se o trabalho não é de fé nem de patrimônio, corrigir a `linha` e dizer quantos foram corrigidos na descrição.
3. Se uma sublinha passar de 50 prontos em 30 cidades, anotar em `notas/` como candidata a linha própria. Não criar linha nova: isso pede decisão registrada, como a D15.

**Aceite.** O número de `patrimonio-fe` sem sublinha cai a cada lote e chega a 0 no T3.3e.
