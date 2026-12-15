# Comece aqui: execução do Norte "Profundidade e prova"

Versão de 15/12/2026. Este é o ponto de entrada para quem executa o plano 14 (o Gemini, a partir de agora). O porquê está em [../14-profundidade-e-prova.md](../14-profundidade-e-prova.md); aqui está o que fazer, em que ordem e como saber que ficou pronto.

Antes da primeira tarefa, leia nesta ordem: [../../NORTE.md](../../NORTE.md), [../regras.md](../regras.md) (25 regras; a 25 vale para os lotes L5 a L9 e T4.5 a T4.9, ver plano [15](../15-prova-publica.md)), [../decisoes.md](../decisoes.md) e este arquivo inteiro.

## O Norte em uma linha

Parar de crescer em número e fazer cada página provar o que diz: toda cidade principal com pelo menos 2 pesquisas próprias lidas, todo PR com o rastro do que mudou e de como foi conferido.

## Escopo

### Dentro

| Frente | O que entra | Arquivo |
|---|---|---|
| F1 | Rastro: modelo de descrição, guarda no CI, descrições dos PRs #117 a #119, conferência 1 em 3 do que o 13c gerou em lote | [F1-rastro.md](F1-rastro.md) |
| F2 | Segunda pesquisa própria para as 87 cidades principais que têm só uma | [F2-segunda-pesquisa.md](F2-segunda-pesquisa.md) |
| F3 | Fechar a classificação: 37 pesquisas sem pertinência, 143 da Lista 02b, 577 vínculos de `patrimonio-fe` sem sublinha | [F3-classificacao.md](F3-classificacao.md) |
| F4 | Leituras que cruzam as pesquisas, nas cidades que ganharem pesquisa na F2 | [F4-leituras.md](F4-leituras.md) |
| F5 | Nova busca para os 22 municípios fora da rede | [F5-fora-da-rede.md](F5-fora-da-rede.md) |
| F6 | Extras com fonte pública: lugar no mapa, fotos abertas e acessibilidade | [F6-extras.md](F6-extras.md) |

### Fora (não fazer nesta fase)

- Mudar a regra de entrada (01b: 2 prontos, 1 que não é IBGE). Subir a régua para 2 pesquisas próprias é decisão do Guilherme, ainda não tomada.
- Tirar cidade da rede ou mudar o nível de alguma por iniciativa própria. A F2 só acrescenta; a F5 só pode fazer entrar.
- Recursos novos no site (idiomas, festas, rotas, busca, desenho, PDF). Só correções que a própria tarefa exigir.
- Enviar qualquer mensagem, e-mail ou formulário (regra 17). Os rascunhos de `trabalho/pedidos/` ficam como rascunho.
- Instalar dependência ou afrouxar teste (regra 14).
- Contornar repositório que recusou acesso com cópia, cache ou espelho (regra 18).

## Bloqueios do Guilherme

| Decisão | O que ela trava aqui | O que fazer ao chegar nela |
|---|---|---|
| D11, termo Simprax–NCS | Qualquer texto que fale da relação Simprax–NCS; os pedidos aos 32 NREs (`trabalho/pedidos/nres-32.md`) | Fazer o resto da tarefa e parar ali (regra 23). Marcar a linha do quadro como "bloqueada D11". |
| D14, quem recebe os pedidos e quando | Envio dos pedidos de fotos, acessibilidade e segunda pesquisa (prefeituras, museus, autores) | Preparar o rascunho em `trabalho/pedidos/` e parar. Marcar "bloqueada D14". |
| Régua de entrada | Qualquer mudança no integrador que tire ou rebaixe cidade | Não fazer. Registrar a ideia em `notas/` para o Guilherme. |

## Ordem

A ordem respeita a regra 20: um PR por vez em cada arquivo de `src/data/`. Pesquisa e leitura podem andar em paralelo; o PR de dados entra um depois do outro.

1. **F1 primeiro**, porque protege o resto: T1.2 e T1.3 antes de qualquer PR de dados.
2. **T2.1** (medição das 87) antes do primeiro lote da F2, para que cada lote leia o número do script.
3. **T3.1** (37 sem pertinência), porque mexe na contagem que a F2 usa.
4. **F2, lotes L1 a L9**, intercalando com **T3.2** (02b) e **T3.3** (sublinhas) nos intervalos, sempre com a `main` atualizada.
5. **F4** acompanha a F2: a leitura de um lote entra logo depois do PR de dados daquele lote.
6. **F5** depois do L9.
7. **F6** por último, sem pressa e sem pedido enviado.

## Quadro de tarefas

Atualize a coluna "Estado" no mesmo PR que fechar a tarefa: `aberta`, `em PR #N`, `feita (#N)`, `bloqueada D11` ou `bloqueada D14`.

| ID | Tarefa | Toca em | Depende de | Estado |
|---|---|---|---|---|
| T1.1 | Modelo de descrição de PR de dados | `docs/planejamento/modelos/pr-dados.md` | — | feita (este PR) |
| T1.2 | Guarda no CI para a descrição de PR que mexe em `src/data/` | `.github/workflows/` | T1.1 | feita (#129) |
| T1.3 | Descrição dos PRs #117, #118 e #119 por comentário | GitHub (comentário no próprio repositório) | T1.1 | feita (comentários em #117, #118 e #119) |
| T1.4 | Conferência 1 em 3 das 43 pesquisas do P4b | `trabalho/qualidade/` | — | feita (#132) |
| T1.5 | Conferência 1 em 3 das 31 mudanças de nível da D12 | `trabalho/qualidade/` | — | feita (#131) |
| T2.1 | Medir principais por número de pesquisas próprias e travar no teste | `scripts/conferir-qualidade.mjs`, `tests/numeros.test.mjs` | — | feita (#130) |
| T2.2 a T2.10 | Lotes L1 a L9 da segunda pesquisa | `src/data/eixos-escola.json`, `acervo-academico.json` | T2.1, T3.1 | L1–L5 feitas (#135, #138, #141, #143, #150); L6–L9 abertas |
| T3.1 | 37 pesquisas sem pertinência | `src/data/eixos-escola.json` | — | feita (#134) |
| T3.2a–c | Lista 02b em 3 lotes (A–F, G–O, P–Z) | `src/data/eixos-escola.json` | T3.1 | T3.2a–b feitas (#137, #145); T3.2c aberta |
| T3.3a–e | Sublinhas de `patrimonio-fe` em 5 lotes por eixo | `src/data/eixos-escola.json` | T3.1 | T3.3a–c feitas (#140, #153, #154); T3.3d em PR; T3.3e aberta |
| T4.1 a T4.9 | Leituras das cidades de cada lote da F2 | `src/data/leituras-cidades.json` | lote da F2 | T4.1–T4.4 feitas (#136, #139, #142, #144); T4.5–T4.9 abertas |
| T5.1, T5.2 | Busca nos 22 fora, em 2 lotes | `docs/planejamento/dados/sem-pesquisa-suficiente.csv` e, se entrar, dados | L9 | aberta |
| T6.1 a T6.3 | Mapa, fotos e acessibilidade com fonte pública | `src/data/atrativos*.json`, `fotos.json` | F2 | aberta |

## Pronto para toda tarefa

Uma tarefa só está feita quando tudo isto vale:

1. **Uma tarefa, um PR.** Branch `n14/<id>-<assunto>`, título `N14 T2.3: …`.
2. **Descrição pelo modelo** [pr-dados.md](../modelos/pr-dados.md) (regra 24), escrita no corpo do PR. Um caminho de arquivo local não é descrição.
3. **Números lidos do script.** `pnpm qualidade:check` rodado antes e depois; os arquivos que ele gera vão no mesmo PR, e os números do corpo vêm deles.
4. **Conferência 1 em 3 (D10).** Para cada item novo ou mudado, um em cada três é aberto de novo na fonte por um segundo agente. Registro em `trabalho/qualidade/<data>/conferencia-<id>.csv` com as colunas `item, url_aberta, trecho_lido, veredito, agente`. Veredito: `confere`, `corrigido` ou `retirado`.
5. **Sorteio que qualquer um repete.** Ordene os itens pelo nome do município e pegue o 1º, o 4º, o 7º e assim por diante.
6. **`pnpm check` verde** local, CI `verificar` verde e publicação da Cloudflare concluída antes de mesclar.
7. **Sem conflito com outro PR** nos mesmos arquivos de `src/data/` (regra 20).
8. **Depois de mesclar:** 3 páginas das cidades tocadas abertas no ar com `?v=<data>`, e a linha do quadro atualizada.

## Fim da fase

A fase termina quando:

- as 87 cidades tiveram busca registrada em [f2-lotes-87.csv](f2-lotes-87.csv), com pesquisa nova ou com "base mínima" e as fontes tentadas;
- 0 pesquisa `pronto` sem `pertinencia`;
- a Lista 02b só tem casos lidos e explicados;
- 0 vínculo de `patrimonio-fe` sem `sublinha`;
- toda cidade que ganhou pesquisa tem a leitura reescrita pelo critério da F4;
- os 22 fora têm a busca de dezembro registrada;
- todo PR de dados desde a T1.2 passou pela guarda de descrição.

Ao terminar, atualize [../00-estado-atual.md](../00-estado-atual.md), [../placar.md](../placar.md) e a linha 14 de [../README.md](../README.md).
