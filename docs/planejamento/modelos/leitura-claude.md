# Modelo: leitura do Claude antes de mesclar (regra 25)

Um arquivo por tarefa: `trabalho/qualidade/<AAAA-MM-DD>/leitura-claude-<tarefa>.csv`, com `<tarefa>` em minúsculas e sem ponto (exemplo: `leitura-claude-t2-6.csv` para a T2.6).

## Como sortear

1. Liste as fichas novas ou alteradas pelo PR (cidade + título), em ordem alfabética de cidade e depois de título.
2. Use como semente os 8 primeiros caracteres do SHA do último commit do PR, lidos como número hexadecimal.
3. Sorteie 5 posições com `semente mod N`, `(semente × 31 + 7) mod N` e assim por diante, pulando repetidas. Registre a semente no arquivo.
4. Se uma fonte recusar acesso, pegue a próxima posição do sorteio e anote o bloqueio na coluna `observacao` da ficha substituída (com veredito `nao_lida`, que não conta para as 5).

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
| `pertinencia` | `lugar`, `regiao` ou `tema`, como a leitura da obra mostrou |
| `resumo` | `ok` ou o que o `tx` afirma além da obra |
| `leitura_cidade` | `ok` ou a frase da leitura que a fonte não sustenta |
| `veredito` | `confere`, `corrigir`, `retirar` ou `nao_lida` |
| `observacao` | curta, sem dado pessoal |
| `lido_em` | data e hora (America/Sao_Paulo) |

## O que trava o lote

- Qualquer `corrigir` ou `retirar` entre as 5: corrige no mesmo PR e lê de novo.
- Dois ou mais erros: o lote inteiro volta para revisão.
- Menos de 5 fichas `confere`: não mescla.

## O que não é leitura

- Abrir só o resumo do buscador, do Oasisbr ou de um agregador.
- Repetir o que o agente que gerou o lote disse.
- Ler por cópia, cache ou espelho de um repositório que recusou acesso (regra 18).
