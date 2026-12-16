# Plano 16 · Rodada noturna de 15 para 16/12/2026

Este plano diz o que falta para o site ficar praticamente pronto e em que ordem fazer durante a noite. Ele não troca o Norte: segue a fase de profundidade e prova ([14](14-profundidade-e-prova.md)) e a prova pública ([15](15-prova-publica.md)). O que muda é a ordem e o fim: cada lote tem critério de pronto e conferência, e a noite termina com a lista da seção "Praticamente pronto".

Quem executa: o Gemini, um PR por lote, pela ordem abaixo. A conferência por amostra é do Claude (regra 25), no lugar da leitura humana, até o pacote final ir à Prof.ª Eliane.

## Onde estamos (main d4b7e99, 15/12/2026, 23h59)

Medição de `node scripts/conferir-qualidade.mjs`:

| Indicador | Valor |
|---|---:|
| Cidades na rede (principais + regionais) | 377 (329 + 48) |
| Vínculos obra×cidade | 2239 |
| Principais com só 1 pesquisa própria de pertinência `lugar` | 40 |
| Principais finas (≤ 1 trabalho `pronto` próprio não-IBGE, Lista 01) | 35 |
| Links a trocar (Lista 03), todos em São José dos Pinhais | 7 (0 `pronto`) |
| Gênero adivinhado / sem escopo / tx repetido | 0 / 0 / 0 |
| Itens na errata publicada (`src/data/erratas.json`) | 9 |

Desde o plano 15 entraram: T15.17 completa (#161 a #164: 311 trabalhos conferidos, 98 corrigidos em coautoria ou link direto, 34 bloqueados na origem e marcados como não lidos pela regra 18) e a correção do Museu do Tropeiro em Castro (#160). O PR #152 (T4.5) foi fechado sem mesclar e volta como lote N1 (#165). O #148 (Nova Fátima promovida, D16) segue aberto aguardando a queda do indicador abaixo da trava do T2.1 (atualmente em 40). Em 16/12/2026 também foram mesclados os lotes rápidos N12 (#168), N13 (#169), N7 (#170), N10a (#171) e a onda de lapidação estrutural (#172 a #179).

## Regras da noite

1. Um PR por lote, com o título começando pelo código do lote e da tarefa (ex.: `N2 · T2.7`), descrição pelo modelo `modelos/pr-dados.md` e as quatro seções que o CI pede.
2. Lote com dados de pesquisa ou leitura (T2.7 a T2.10, T4.5 a T4.9) só mescla com `trabalho/qualidade/<data>/leitura-claude-<tarefa>.csv` com 5 `confere` (regra 25, guarda no CI). O Gemini abre o PR e passa ao próximo lote sem esperar; não empilha um lote de dados sobre outro ainda não lido.
3. Coautoria completa e link direto em todo trabalho novo (lição da T15.17). Fonte que não abre fica como não lida (regra 18), sem cópia, cache ou espelho.
4. Nenhuma trava afrouxa. Se um teste falhar por número, o lote corrige o dado ou para e registra.
5. Nada de e-mail, conta, assinatura ou publicação externa. Esses itens estão em "Fica fora da noite".
6. Cada PR mesclado atualiza a linha da tarefa no quadro de [15-execucao/README.md](15-execucao/README.md) ou [14-execucao/README.md](14-execucao/README.md).

## Lotes, em ordem

| Lote | Tarefa | O que faz | Pronto quando | Conferência |
|---|---|---|---|---|
| N0 | — | Puxa a main, roda `pnpm check` e a medição, confere que os números batem com a tabela acima | main verde e medição salva em `docs/planejamento/medicoes/` com a data | o próprio script |
| N1 | T4.5 (reabre #152) | Leituras das cidades do L5, refeitas com a coautoria e os links da T15.17 | PR verde com a leitura do Claude | Claude lê 5 fichas e grava `leitura-claude-t4-5.csv` |
| N2 | T2.7 (L6) | Segunda pesquisa própria para as cidades do L6 | cada cidade do lote com 2 pesquisas próprias lidas, ou registrada para a D12 | `leitura-claude-t2-7.csv` |
| N3 | T4.6 | Leituras das cidades do L6 | leitura cita as duas pesquisas, sem gênero adivinhado | `leitura-claude-t4-6.csv` |
| N4 | T2.8 + T4.7 | L7 e suas leituras, em dois PRs | idem N2 e N3 | `leitura-claude-t2-8.csv`, `-t4-7.csv` |
| N5 | T2.9 + T4.8 | L8 e suas leituras | idem | `-t2-9.csv`, `-t4-8.csv` |
| N6 | T2.10 + T4.9 | L9 e suas leituras | idem | `-t2-10.csv`, `-t4-9.csv` |
| N7 | Lista 03 | Troca os 7 links de São José dos Pinhais (lista de publicações) pelo link de cada volume da Coleção Fontes Históricas, ou marca como não lido com motivo | **concluído (#170)**: 7 bloqueios Cloudflare 403 registrados sob a Regra 18 em `trabalho/qualidade/2026-12-15/revisao-lista-03-n7.csv` | conferido |
| N8 | D12 nas que sobraram | Cidade principal que, depois de N2 a N6, não feche o critério `01b`/D12 (pelo menos 1 pesquisa própria `pertinencia: lugar` + outra pesquisa ou ficha IBGE): passa ao segundo nível se fechar o critério regional, ou sai | 0 cidades principais fora do critério `01b`/D12 (mantendo como `principal` quem fecha 1 pesquisa própria `lugar` + IBGE) | Claude confere 1 em 3 das mudanças de nível |
| N9 | #148 (D16) | Rebase do #148 sobre a main; mescla só se a trava do T2.1 passar | teste `numeros` verde sem mudar a trava | CI |
| N10 | T5.1, T5.2 | Busca registrada nos 22 municípios fora da rede, em 2 lotes; entra só quem fechar a regra de entrada | **N10a concluído (#171)** (busca e conferência 1 em 3 registradas); integração de elegíveis aguarda fechamento da fila de `#165`/`#167` | Claude abre 1 em 3 |
| N11 | T15.2 | Leitura retroativa de 20 fichas de L1 a L4 | CSV com 20 vereditos; erros corrigidos e na errata | Claude faz a leitura; o Gemini corrige |
| N12 | T15.14 | Piloto modo A: roteiro de aula e ficha de observação do professor, sem dado de estudante | **concluído (#168)** em `docs/piloto/` | conferido |
| N13 | T15.13 | Pacote da leitura humana: amostra de cerca de 60 fichas e roteiro, pronto para a Prof.ª Eliane | **concluído (#169)** em `docs/leitura-humana/`; envio fica com o Guilherme | conferido |
| N14 | Fechamento | Medição final, placar, números do NORTE, edição datada dos dados, errata e números do artigo (T15.12) | teste `numeros` verde e números iguais em capa, placar, NORTE e artigo | Claude confere no ar |

N7, N10, N12 e N13 não dependem da leitura do Claude para começar. Enquanto um lote de dados espera a leitura, o Gemini adianta um deles.

## Praticamente pronto

O site está praticamente pronto quando tudo abaixo vale ao mesmo tempo:

- [ ] main verde em `verificar` e no Cloudflare Pages.
- [ ] L1 a L9 e T4.1 a T4.9 mesclados, cada lote com leitura do Claude registrada.
- [ ] Nenhuma cidade principal fina ou com uma pesquisa só fora da D12.
- [ ] `linksRuins` = 0, ou cada link restante com motivo.
- [ ] Os 22 municípios fora da rede com busca e motivo registrados.
- [ ] Os 34 trabalhos bloqueados na origem listados como não lidos, sem subir cidade de nível.
- [ ] Gênero adivinhado, sem escopo e resumo repetido em 0.
- [ ] Mesmos números na capa, no placar, no NORTE, em `/dados/` e no rascunho do artigo.
- [ ] Erratas, como citar e edição datada dos dados atualizadas no ar.
- [ ] No ar, abrem sem erro: a capa, `/escola/`, `/como-citar/`, `/dados/` e 5 páginas de cidade sorteadas (2 principais, 2 regionais, Castro).
- [ ] Pacote da leitura humana e roteiro do piloto prontos para o Guilherme encaminhar.

Ficar praticamente pronto não inclui o que está abaixo, porque depende de pessoas de fora ou de decisão do Guilherme.

## Fica fora da noite

| Item | Com quem | O que a noite deixa pronto |
|---|---|---|
| D11, termo Simprax–NCS | Guilherme (jurídico) | nada muda no site |
| D14, pedidos de fotos, acessibilidade e segundo trabalho | Guilherme; lotes 2 a 6 de e-mails saem pela rotina do chat, com o envio dele | respostas que chegarem entram por PR de correção factual |
| D19, conta e DOI no Zenodo | Guilherme | metadados prontos (T15.4) |
| D20, piloto com dados de estudantes | Guilherme | roteiro do modo A (N12) |
| Leitura humana da Prof.ª Eliane | Guilherme encaminha | pacote (N13) |
| Fotos do Museu Histórico de Londrina | Guilherme salva no Drive | — |

## Se algo travar

Lote que não fechar até o fim da noite fica com o PR aberto e a causa escrita na descrição. O lote seguinte não espera por ele, exceto quando depende dele (N3 depende de N2, N9 depende de N2 a N8, N14 é o último).
