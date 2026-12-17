# Protocolo do piloto escolar · Fevereiro de 2027 (Modo A)

Versionado **antes da primeira aplicação** (Plano 17, P17.6). Todo resultado coletado após as aulas será registrado neste mesmo arquivo frente às metas abaixo — **inclusive quando alguma meta não for atingida**.

## 1. Escopo e desenho

| Item | Definição pré-registrada |
|---|---|
| **Janela prevista** | Fevereiro de 2027 (início do ano letivo; calendário escolar — Achado A9) |
| **Público-alvo único** | **6º ao 9º ano do Ensino Fundamental** (anos finais) |
| **Componentes curriculares** | **História** ou **Geografia** |
| **Participantes** | **2 ou 3 professores**, aplicando **1 aula de 50 minutos cada** |
| **Regime ético (D20)** | **Modo A** — registra-se **apenas** a [ficha de observação do professor](ficha-observacao-professor.md). **Zero dados pessoais, fotos, áudios, respostas individuais ou produções de estudantes.** |
| **Instrumento de aula** | [roteiro-aula-50min.md](roteiro-aula-50min.md) (com alternativa impressa A4 em ≥ 10pt para salas sem internet) |

## 2. Cidades do piloto (5 a 10 municípios)

> **Escolhidas pelo Guilherme em 17/12/2026 (Regra 23):** 5 municípios do NRE de Londrina, a partir das 15 candidatas de `docs/piloto/cidades-candidatas.md` (P17.3). A escolha está registrada em `docs/planejamento/decisoes.md`.

Requisitos obrigatórios para cada município listado neste protocolo:
1. Cumprir integralmente a decisão **D21** (nível principal com **2 ou mais pesquisas próprias `pronto` com `pertinencia: "lugar"`**, sem contar IBGE, dado oficial, pesquisa regional nem `coleta`).
2. Ter **100% das fichas** (pesquisas, IBGE, lugares, festas e leitura) conferidas na fonte com `conf: "claude"` e zero `corrigir` aberto (P17.4).
3. Ter leitura escolar reescrita para o **6º ao 9º ano** com média de **até 20 palavras por frase** e pergunta norteadora de **até 25 palavras**, preservando o texto anterior em `leituraAprofundada` (P17.5).

| # | Município escolhido | NRE | Pesquisas próprias (`lugar`) | 100% `conf: claude`? | Leitura ≤ 20 pal./frase? |
|---:|---|---|---:|---|---|
| 1 | Londrina | Londrina | 2 | Não (P17.4 em andamento) | Sim |
| 2 | Cambé | Londrina | 4 | Não (P17.4 em andamento) | Sim |
| 3 | Ibiporã | Londrina | 2 | Não (P17.4 em andamento) | Sim |
| 4 | Rolândia | Londrina | 6 | Não (P17.4 em andamento) | Sim |
| 5 | Tamarana | Londrina | 3 | Não (P17.4 em andamento) | Sim |

## 3. Metas fixadas antes da aplicação

O piloto será avaliado objetivamente contra estas **4 metas pré-registradas** (Plano 17, P17.6):

| Código | Meta pré-registrada | Critério objetivo de atendimento |
|---|---|---|
| **M1 · Tempo** | A aula cabe em **50 minutos** | Duração total registrada na ficha `<= 50 min` em pelo menos **2 das 3** aplicações (ou 2 de 2, caso participem 2 professores). |
| **M2 · Abertura das fontes** | Todas as fontes usadas abrem na rede da escola | **100%** das URLs abertas pelo professor em sala (ou no preparo na rede escolar) carregam sem bloqueio nem erro HTTP 404/5xx (com registro separado se o plano impresso foi acionado por ausência total de internet na escola). |
| **M3 · Exatidão factual** | Nenhum erro factual apontado nas páginas usadas | **0** erros factuais reportados pelos professores nas páginas consultadas durante preparo e aula. Qualquer erro apontado entra em PR de correção e em `/errata/`. |
| **M4 · Reutilização** | O professor diz na ficha que usaria de novo | Resposta explícita **"Sim"** na pergunta de intenção de reutilização da [ficha de observação](ficha-observacao-professor.md) em cada aplicação. |

## 4. Critérios obrigatórios para liberar a primeira aula ("pronto para piloto")

Nenhuma aula do piloto é agendada ou aplicada antes de todos os 5 critérios abaixo serem verdadeiros:

- [ ] **P17.0 a P17.6** mesclados em `main` e conferidos no ar com `?v=`.
- [ ] **100%** das fichas das 5 a 10 cidades escolhidas com `conf: "claude"` e zero correção aberta.
- [ ] Crédito da Prof.ª Eliane resolvido pelo Guilherme (**P17.7**).
- [x] Este protocolo (`docs/piloto/protocolo.md`) atualizado com a lista nominal das cidades escolhidas antes da primeira aula (17/12/2026).
- [ ] Termo jurídico Simprax–NCS (**D11**) assinado, caso o piloto envolva escola ou NRE fora da rede própria do Guilherme.

## 5. Registro de resultados após a aplicação

> Preencher após a conclusão das aulas de fevereiro de 2027, mantendo o relato fiel inclusive para metas não cumpridas. Nenhum nome de estudante ou turma identificável entra nesta tabela (D20).

| Aplicação | Data | Município consultado | Etapa / Disciplina | Duração real (M1) | Fontes abriram na escola? (M2) | Erros factuais apontados (M3) | Usaria de novo? (M4) | Ajuste necessário no site |
|---|---|---|---|---:|---|---|---|
| Aula 1 | *(a preencher)* | | | | | | | |
| Aula 2 | *(a preencher)* | | | | | | | |
| Aula 3 | *(a preencher)* | | | | | | | |

### Síntese final frente às metas

- **M1 (tempo ≤ 50 min em ≥ 2/3):** *(a registrar após aplicação)*
- **M2 (100% das fontes abrem na rede escolar):** *(a registrar após aplicação)*
- **M3 (0 erros factuais apontados):** *(a registrar após aplicação)*
- **M4 (intenção de reutilização):** *(a registrar após aplicação)*
