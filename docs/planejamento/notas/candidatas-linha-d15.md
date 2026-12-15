# Candidatas a nova linha temática — Decisão D15 (fechamento T3.3e)

Data da medição: 15/12/2026 (ao fechar o lote `T3.3e`, com **0** vínculos de `patrimonio-fe` sem `sublinha`).
Regra de referência: [decisoes.md](../decisoes.md) (**D15**) e [F3-classificacao.md](../14-execucao/F3-classificacao.md) (passo 3: anotar qualquer sublinha que ultrapasse **50 vínculos `pronto` em 30 ou mais cidades**, **sem criar linha nova** antes de decisão registrada pelo Guilherme).

## Síntese executiva

Após classificar todos os **575 vínculos** de `patrimonio-fe` que estavam sem `sublinha` (movendo os vínculos de outros recortes temáticos para suas linhas canônicas em `src/lib/linhasTematicas.ts`), restam **571 vínculos** em `patrimonio-fe`, **100% com `sublinha` preenchida**.

Nenhuma linha nova foi criada. Pelos números medidos abaixo, há **dois recortes** que merecem decisão explícita do Guilherme na próxima revisão taxonômica:

1. **`História local e formação municipal`** — cruza o piso da D15 no total de `pronto` (**202 vínculos `pronto` em 194 cidades**), mas **189** deles são fichas `dado_oficial` da Biblioteca do IBGE e apenas **12** são `pesquisa` acadêmica em **12 cidades**. Por isso, isoladamente não parece justificar uma 10ª linha temática própria (é o lastro documental oficial da formação dos municípios dentro de `patrimonio-fe`).
2. **Família temática `História urbana e planejamento`** — isoladamente, o rótulo principal soma **44 vínculos `pronto` em 37 cidades** (todos `pesquisa`), logo abaixo de 50; porém, somado às variantes legadas equivalentes já existentes no acervo (`História urbana, espaços públicos e planejamento`, `História urbana, planejamento e gestão municipal` e `Patrimônio urbano`), o conjunto atinge **59 vínculos `pronto` (todos `pesquisa`) em 50 cidades** (87 vínculos no total), ultrapassando com folga o piso D15 (**>= 50 `pronto` em >= 30 cidades**) e compondo a candidata mais consistente a eventual 10ª linha temática se o Guilherme aprovar.

## Distribuição completa das sublinhas de `patrimonio-fe`

| Sublinha | Vínculos totais | `pronto` (todos) | Cidades (`pronto`) | `pronto` (`pesquisa`) | Cidades (`pesquisa`) | Cruza piso D15 (>=50 / >=30)? |
|---|---:|---:|---:|---:|---:|---|
| História local e formação municipal | 228 | 202 | 194 | 12 | 12 | Sim (puxado por IBGE `dado_oficial`) |
| Fé e patrimônio | 103 | 44 | 33 | 39 | 28 | Não |
| História urbana e planejamento | 71 | 44 | 37 | 44 | 37 | Não |
| Gestão pública e políticas sociais | 38 | 27 | 24 | 27 | 24 | Não |
| Saúde coletiva e território | 27 | 27 | 27 | 27 | 27 | Não |
| Memória coletiva e cultura popular | 24 | 11 | 9 | 11 | 9 | Não |
| Arquitetura e patrimônio cultural | 24 | 8 | 7 | 8 | 7 | Não |
| História urbana, espaços públicos e planejamento | 6 | 6 | 6 | 6 | 6 | Não |
| Formação administrativa e história local | 5 | 5 | 5 | 0 | 0 | Não |
| História urbana, planejamento e gestão municipal | 5 | 5 | 4 | 5 | 4 | Não |
| Fé, patrimônio e natureza | 6 | 4 | 4 | 4 | 4 | Não |
| Patrimônio urbano | 4 | 4 | 4 | 4 | 4 | Não |
| Memória da saúde | 4 | 2 | 1 | 2 | 1 | Não |
| Saúde coletiva, proteção social e território | 2 | 2 | 2 | 2 | 2 | Não |
| História local | 4 | 1 | 1 | 0 | 0 | Não |
| Fé e natureza | 1 | 1 | 1 | 1 | 1 | Não |
| cultura popular e oralidade | 1 | 1 | 1 | 1 | 1 | Não |
| Benzedeiras, Lei Municipal nº 1401/2010 e ofício tradicional de saúde popular | 1 | 1 | 1 | 1 | 1 | Não |
| Memória coletiva e história local | 1 | 1 | 1 | 1 | 1 | Não |
| toponímia | 1 | 1 | 1 | 1 | 1 | Não |
| Religiosidade católica, toponímia e memória local | 1 | 1 | 1 | 1 | 1 | Não |
| Origens coloniais | 3 | 0 | 0 | 0 | 0 | Não |
| Fé e imigrações | 2 | 0 | 0 | 0 | 0 | Não |
| Memória do trabalho e do carvão | 2 | 0 | 0 | 0 | 0 | Não |
| Calendário cultural | 1 | 0 | 0 | 0 | 0 | Não |
| História da cidade | 1 | 0 | 0 | 0 | 0 | Não |
| Patrimônio militar colonial | 1 | 0 | 0 | 0 | 0 | Não |
| História urbana | 1 | 0 | 0 | 0 | 0 | Não |
| Fé e sabores | 1 | 0 | 0 | 0 | 0 | Não |
| Fé, imigrações e natureza | 1 | 0 | 0 | 0 | 0 | Não |
| Patrimônio documental | 1 | 0 | 0 | 0 | 0 | Não |

## Agrupamentos de sublinhas legadas para acompanhamento

| Família de sublinhas | Sublinhas incluídas | Total | `pronto` (todos) | Cidades (`pronto`) | `pronto` (`pesquisa`) | Situação frente à D15 |
|---|---|---:|---:|---:|---:|---|
| História urbana e planejamento | `História urbana e planejamento`, `História urbana, espaços públicos e planejamento`, `História urbana, planejamento e gestão municipal`, `Patrimônio urbano`, `História urbana` | 87 | **59** | **50** | **59** | **Candidata D15** (cruza >=50 `pronto` em >=30 cidades só com `pesquisa`) |
| Saúde coletiva e território | `Saúde coletiva e território`, `Memória da saúde`, `Saúde coletiva, proteção social e território` | 33 | 31 | 30 | 31 | Abaixo de 50 (acompanhar após lotes L6–L9) |

## Próximo passo (decisão humana)

- Manter as **9 linhas canônicas** atuais de `src/lib/linhasTematicas.ts` até decisão registrada do Guilherme sobre: (a) eventual promoção da família `História urbana e planejamento` a 10ª linha, e (b) padronização das variantes legadas de sublinha que ainda coexistem no acervo anterior ao Plano 14.
