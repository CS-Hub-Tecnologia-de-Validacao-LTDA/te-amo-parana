# Modelo: alarme de lote do Claude antes de mesclar (regra 25)

Um arquivo por tarefa: `trabalho/qualidade/<AAAA-MM-DD>/leitura-claude-<tarefa>.csv`, com `<tarefa>` em minúsculas e sem ponto (exemplo: `leitura-claude-t2-6.csv` para a T2.6).

> **Função de alarme, não de controle total (Plano 17, P17.9):** 5 fichas sorteadas funcionam como **alarme de lote** para barrar lotes com erro grosseiro. Passar no alarme **não** marca o lote nem as fichas não lidas como conferidas na fonte (com 10% de erro real, uma amostra de 5 passa 59% das vezes; com 20%, passa 33%). Somente as fichas efetivamente abertas e registradas com veredito `confere` recebem o grau `conf: "claude"`.

## Como sortear

1. Liste as fichas novas ou alteradas pelo PR (cidade + título), em ordem alfabética de cidade e depois de título.
2. Use como semente os 8 primeiros caracteres do SHA do último commit do PR, lidos como número hexadecimal.
3. Na **1ª rodada**, sorteie **5 posições** com `semente mod N`, `(semente × 31 + 7) mod N` e assim por diante, pulando repetidas. Registre a semente no arquivo.
4. Se o alarme disparar (1 ou mais `corrigir`/`retirar`), o lote volta para correção e a **2ª rodada** (`rodada = 2`) exige **10 fichas novas** sorteadas (ou todas as fichas restantes do lote quando o lote tiver menos de 10 fichas novas), além da rechecagem da ficha corrigida.
5. Se uma fonte recusar acesso (regra 18), pegue a próxima posição do sorteio e anote o bloqueio na coluna `observacao` da ficha substituída (com veredito `nao_lida`, que não conta para o mínimo).

## Colunas

| Coluna | O que vai |
|---|---|
| `tarefa` | T2.6, T4.5 etc. |
| `semente` | número usado no sorteio |
| `cidade` | nome do município |
| `titulo` | título da obra como está no site |
| `fonte` | endereço onde a obra foi aberta |
| `autoria` | `ok` ou o que está errado; confere todas as pessoas autoras da fonte, não só a primeira |
| `ano` | `ok` ou o certo |
| `instituicao` | `ok` ou a certa |
| `pertinencia` | `lugar`, `regiao` ou `coleta`, como a leitura da obra mostrou |
| `resumo` | `ok` ou o que o `tx` afirma além da obra |
| `leitura_cidade` | `ok` ou a frase da leitura que a fonte não sustenta |
| `veredito` | `confere`, `corrigir`, `retirar` ou `nao_lida` |
| `observacao` | curta, sem dado pessoal |
| `lido_em` | data e hora (America/Sao_Paulo) |
| `rodada` *(opcional)* | `1` (padrão, exige 5 `confere`) ou `2`+ após devolução (exige 10 novas `confere`, respeitando o teto de fichas do lote) |

## O que dispara o alarme

- **Qualquer `corrigir` ou `retirar` entre as 5:** o alarme dispara, o lote volta para correção no mesmo PR e a nova leitura passa para **10 fichas novas** (ou todas as fichas do lote, se o lote tiver menos de 10 fichas novas), além da rechecagem do item devolvido.
- **Menos de 5 fichas distintas `confere` (na 1ª rodada) ou menos de 10 (após devolução, salvo quando o lote inteiro foi lido):** o lote não mescla.
- **Passar no alarme não equivale a "lote conferido":** nenhum texto do site, do README ou do artigo pode descrever um lote como "conferido" apenas por ter passado na regra 25.

## O que não é leitura

- Abrir só o resumo do buscador, do Oasisbr ou de um agregador.
- Repetir o que o agente que gerou o lote disse.
- Ler por cópia, cache ou espelho de um repositório que recusou acesso (regra 18).
