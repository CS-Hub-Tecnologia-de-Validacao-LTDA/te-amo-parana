# Comece aqui: execução do plano 15, prova pública

> Na noite de 15 para 16/12/2026, a ordem das tarefas abertas deste quadro segue o [plano 16](../16-rodada-noturna.md).

Versão de 15/12/2026. O porquê está em [../15-prova-publica.md](../15-prova-publica.md). Este arquivo diz o que fazer, em que ordem e quando cada tarefa está pronta. O plano 14 continua valendo; o 15 acrescenta o portão de leitura e a prova pública.

Leia antes: [../../NORTE.md](../../NORTE.md), [../regras.md](../regras.md) (27 regras), [../decisoes.md](../decisoes.md), [../14-execucao/README.md](../14-execucao/README.md) e este arquivo.

## Ordem

0. **Coautoria primeiro (retificação de 15/12, noite).** A T15.17 vem antes de qualquer lote novo de L6 a L9 ou T4.6 a T4.9. Motivo em [../15-prova-publica.md](../15-prova-publica.md), item 12.
1. **P1 já vale.** Nenhum PR de T2.6 a T2.10 ou de T4.5 a T4.9 mescla sem a leitura da regra 25. Quem gera o lote (o Gemini) abre o PR e para. O Claude lê, registra o CSV no mesmo PR e só então o lote mescla. A guarda `leitura-claude` no CI barra o merge sem o arquivo.
2. **P2 em paralelo**, porque não mexe nos mesmos arquivos de `src/data/` que os lotes, exceto `edicao.json`, que é novo.
3. **P3** segue a ordem do plano 14.
4. **P4** começa quando houver pelo menos dois lotes lidos, para ter taxa de concordância.
5. **P5** só com P3 e P4 prontos.
6. **P6** pode começar no modo A a qualquer momento; o modo B espera a D20.
7. **P7** espera a D11.

## Quadro de tarefas

| Tarefa | O que | Pronto quando | Estado |
|---|---|---|---|
| T15.1 | Regra 25, modelo da leitura, guarda no CI | regra, modelo e workflow mesclados | **feita (#146)** |
| T15.2 | Leitura retroativa de 20 fichas de L1 a L4 | CSV com 20 vereditos; erros corrigidos por PR e listados na errata | aberta |
| T15.3 | Página `/como-citar/` (ABNT e APA, site, dados e ficha) | página no ar, teste no CI | **feita (#147)** |
| T15.4 | `CITATION.cff` e `.zenodo.json` | arquivos na raiz, válidos; nada publicado fora | **feita (#147); publicar é passo do Guilherme (D19)** |
| T15.5 | Versão datada: `src/data/edicao.json` e pacote `/dados/` dizendo a edição | `versoes.json` e o JSON-LD do Dataset com a edição; teste no CI | **feita (#147)** |
| T15.6 | Dicionário de dados | todas as colunas dos CSVs descritas | **já existia** em `dados/dicionario.md` (frente 07); a página `/dados/` aponta para ele |
| T15.7 | Página `/errata/` com as correções já conhecidas | página no ar, ligada do rodapé, de `/dados/` e de `/como-citar/` | **feita (#147, atualizada em #161–#164 e #177)**, 16 correções publicadas |
| T15.8 | Teste de licença: obra `nc` nunca sai no pacote sem a marca | teste no CI | **já coberta** pelo teste da frente 07 (`nc: true` preservado em `referencias.csv`) |
| T15.9 | Lotes L5 a L9 (T2.6 a T2.10) com leitura | 5 lotes mesclados, 25 fichas `confere` | **L5 feito (#150)**; L6 aberto em `#167` (aguarda `leitura-claude-t2-7.csv`, Regra 25) |
| T15.10 | Leituras T4.5 a T4.9 com leitura | 5 PRs mesclados com leitura | **T4.5 reaberto em `#165`** pós-T15.17 (aguarda `leitura-claude-t4-5.csv`, Regra 25) |
| T15.11 | Ângulo e Nova Fátima lidas na fonte (D16) | 3 pesquisas lidas; se `lugar`, sobem pela regra | `#148` (Nova Fátima) aberto aguardando queda da trava T2.1 |
| T15.12 | Rascunho do artigo de metodologia em `docs/artigo/` | todas as seções escritas com números do dia; limitações e declaração de IA | rascunho atualizado em `docs/artigo/metodologia-rascunho.md` (16/12/2026; pendências listadas no fim) |
| T15.13 | Pacote da leitura humana | amostra de cerca de 60 fichas e roteiro em `docs/leitura-humana/` | **feita (#169)** em `docs/leitura-humana/`; envio fica com o Guilherme |
| T15.14 | Piloto modo A: roteiro de aula e ficha de observação | arquivos em `docs/piloto/` | **feita (#168)** em `docs/piloto/` |
| T15.15 | Piloto modo B | parecer de ética e termos | bloqueada D20 |
| T15.16 | Turismo na Escola (SETU), IGRs, NREs | rascunhos revistos | bloqueada D11 |
| T15.17 | Coautoria completa: ler na fonte as 216 obras de periódico com uma só pessoa no crédito, completar `cr` e leituras das cidades, trocar link de agregador pela obra, registrar na errata | lista das 216 com veredito em `trabalho/qualidade/`; correções por PR em lotes de até 30; nenhuma leitura de cidade nomeia só o primeiro autor de obra com coautores | **feita (#161, #162, #163, #164)**: 311 obras conferidas na fonte (`trabalho/qualidade/2026-12-15/revisao-coautoria-t15-17.csv`), 98 correções (76 coautorias + 38 trocas de agregador/link antigo por endereço direto HTTPS), 43 leituras de cidades atualizadas e 4 registros em `/errata/` |

## Bloqueios

| Decisão | Trava | Ao chegar nela |
|---|---|---|
| D11 | T15.16 e qualquer texto sobre a relação Simprax–NCS | fazer o resto e parar (regra 23) |
| D14 | envio de pedidos de fotos e acessibilidade | rascunho e parar |
| D19 | publicar DOI; nome de editora e coautores | deixar `CITATION.cff` e `.zenodo.json` com aviso de rascunho |
| D20 | T15.15 | seguir só no modo A |

## O que não fazer

- Mesclar lote sem a leitura (regra 25), mesmo com o CI verde em outros pontos.
- Escrever que alguém de fora leu, aprovou ou usa o site antes que isso aconteça.
- Criar conta, publicar em serviço externo ou mandar mensagem (regra 17).
