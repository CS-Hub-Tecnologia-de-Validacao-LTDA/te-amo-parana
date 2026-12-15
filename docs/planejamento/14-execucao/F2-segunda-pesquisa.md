# F2. Segunda pesquisa para as 87 cidades no mínimo

Por quê: 87 das 329 cidades principais se sustentam em uma única pesquisa própria (`tipo: pesquisa`, `escopo: municipio`, `pertinencia: lugar`) mais o IBGE. A página dessas cidades depende de um trabalho só, muitas vezes técnico. A regra de entrada não muda; esta frente só procura e acrescenta.

A lista inicial, já dividida em 9 lotes por Núcleo Regional de Educação, está em [f2-lotes-87.csv](f2-lotes-87.csv).

| Lote | NREs | Cidades |
|---|---|---:|
| L1 | Maringá | 11 |
| L2 | Cascavel, Toledo, Foz do Iguaçu, Assis Chateaubriand | 10 |
| L3 | Ivaiporã, Pitanga, Apucarana | 9 |
| L4 | Cianorte, Umuarama | 10 |
| L5 | Cornélio Procópio, Jacarezinho, Wenceslau Braz, Ibaiti | 11 |
| L6 | Laranjeiras do Sul, Guarapuava, Pato Branco, Francisco Beltrão | 11 |
| L7 | Goioerê, Campo Mourão, Paranavaí, Loanda | 10 |
| L8 | Telêmaco Borba, Ponta Grossa, Irati, União da Vitória | 9 |
| L9 | Londrina, Área Metropolitana Sul, Área Metropolitana Norte | 6 |

## T2.1 Medir e travar

**Objetivo.** O número das 87 sai do script, nunca escrito à mão, e não pode subir sem aviso.

**Passos.**
1. Em `scripts/conferir-qualidade.mjs`, acrescentar ao resumo `principaisPorPesquisasLugar` (quantas principais têm 1, 2, 3, 4 e 5 ou mais pesquisas próprias com `pertinencia: lugar`) e `principaisUmaPesquisaLugar`. O indicador atual `cidadesPrincipaisUmaPesquisaPropria` (79, sem filtro de pertinência) continua.
2. Gerar a lista `09-principais-uma-pesquisa-lugar.csv` com as colunas de [f2-lotes-87.csv](f2-lotes-87.csv), menos `resultado_da_busca` e `pr`.
3. Acrescentar a linha na tabela da medição e no [placar](../placar.md).
4. Em `tests/numeros.test.mjs`, travar `principaisUmaPesquisaLugar <= 87`. A cada lote, o PR baixa a constante para o número novo (regra 14 permite mudar constante de contagem).

**Aceite.** `pnpm qualidade:check` mostra 87 na main de hoje; a lista gerada tem as mesmas 87 cidades de `f2-lotes-87.csv`.

## T2.2 a T2.10 Lotes L1 a L9

Um lote por PR, na ordem L1 a L9. A busca de um lote pode começar enquanto o PR do anterior está aberto; o PR de dados só abre depois que o anterior entrou.

**Passos, por cidade.**
1. Até 6 buscas por município (D10): BDTD, repositórios da UEL, UEM, UEPG, Unioeste, Unicentro, Unespar, UTFPR e UFPR, e revistas do estado.
2. Dar preferência a uma pesquisa de linha temática diferente de `linha_da_unica`.
3. Ler a página do trabalho (regra 1) e copiar o trecho que mostra que ele fala da cidade.
4. Entrar com crédito completo (regra 4), `tipo: pesquisa`, `escopo: municipio`, `pertinencia: lugar`, `linha` e `sublinha`.
5. Conferir também a linha da pesquisa que a cidade já tinha. Exemplo: em Astorga, um estudo de desigualdade e forma urbana está marcado como `patrimonio-fe`. Se a linha estiver errada, corrigir no mesmo PR e dizer na descrição.
6. Preencher `resultado_da_busca` em `f2-lotes-87.csv`: `nova: <autoria, ano>` ou `base mínima: <fontes tentadas>`.

**Aceite.**
- Toda cidade do lote tem `resultado_da_busca` preenchido.
- `principaisUmaPesquisaLugar` cai na medição pelo número de cidades com `nova`, e a constante do teste acompanha.
- A conferência 1 em 3 das pesquisas novas está gravada.
- Nenhuma cidade mudou de nível e nenhuma saiu.

**Conferência.** O segundo agente abre 1 em 3 das pesquisas novas e confere autoria, ano, link e o trecho. Uma cidade em "base mínima" sorteada tem as buscas refeitas pelo segundo agente.

## Pronto da frente

As 87 têm busca registrada. Cidade sem segunda pesquisa continua principal e fica como "base mínima" para a próxima rodada. Pedir indicação de pesquisa a autores ou universidades depende da D14 e não faz parte desta frente.
