# Piloto em escola · Modo A (6º ao 9º ano, sem dados de estudantes)

Este diretório reúne os materiais de preparação para o piloto em sala de aula do **Te Amo Paraná** no **Modo A**, conforme o [Plano 15 (P6)](../planejamento/15-prova-publica.md), o [Plano 17 (P17.3 a P17.6)](../planejamento/17-rumo-ao-piloto.md), o [Plano 18 (P18.1 a P18.5)](../planejamento/18-preparar-o-piloto.md) e as decisões **D20** e **D21** em [decisoes.md](../planejamento/decisoes.md).

> **Escopo (D22, 17/12/2026):** a análise do piloto cobre os 19 municípios do NRE de Londrina (lista da SEED-PR); as 5 cidades da aula ficam dentro dele. Todo o acervo, inclusive o NRE de Londrina, aparece no site e no mapa como revisado por agente até haver revisão humana registrada.
>
> **Estado anterior (16/12/2026):** preparação técnica concluída (Plano 18 fechado). Protocolo, roteiro de 50 minutos (6º ao 9º ano), guia de escrita, 15 cidades candidatas com leituras reescritas (média 16,6 palavras/frase) e CSVs em branco prontos para conferência integral aguardam a escolha de 5 a 10 cidades pelo Guilherme (Regra 23). Nenhum piloto escolar foi aplicado até o momento, e o site não afirma uso nem parceria com escolas, NREs ou secretarias (Regra 12).

## Arquivos

- [cidades-candidatas.md](cidades-candidatas.md) — lista reproduzível das 15 cidades candidatas (11 do NRE Londrina + 4 do NRE Apucarana), com inventário de fichas, medição de acesso às fontes e legibilidade; **nenhuma cidade é escolhida pelo documento** (Regra 23). Os 15 CSVs em branco de apoio à P17.4 ficam em `trabalho/piloto/candidatas/`.
- [guia-leitura-6-9.md](guia-leitura-6-9.md) — guia prático de redação para o 6º ao 9º ano (até 20 palavras/frase em média, termos técnicos explicados na frase, pergunta até 25 palavras, rastreamento 1:1 com fichas e preservação do texto anterior em `leituraAprofundada`), com exemplos reais de antes e depois.
- [protocolo.md](protocolo.md) — protocolo do piloto com público (2 ou 3 professores, 1 aula cada, fevereiro de 2027), critérios de entrada, **4 metas fixadas antes da aplicação** e tabela de apuração pós-aula (inclusive em caso de falha).
- [roteiro-aula-50min.md](roteiro-aula-50min.md) — roteiro de uma aula de 50 minutos para **6º ao 9º ano (História ou Geografia)** usando a página de um município do piloto (100% conferido na fonte sob D21) e uma pesquisa pertinente, com alternativa impressa para salas sem internet.
- [ficha-observacao-professor.md](ficha-observacao-professor.md) — ficha curta de observação do docente alinhada diretamente às 4 metas do protocolo.

## Critério de "pronto para piloto" (Plano 17 · item por item)

A tabela abaixo acompanha cada requisito de [17-rumo-ao-piloto.md](../planejamento/17-rumo-ao-piloto.md) para o início do piloto em fevereiro de 2027, indicando o estado real hoje e quem faz cada item pendente:

| # | Requisito ("pronto para piloto" · Plano 17) | Estado (16/12/2026) | Quem faz o próximo passo |
|---|---|---|---|
| 1 | **P17.0 · Lote 6 devolvido e aprovado no alarme (#167)** | **Feito** (11/11 `confere`) | — |
| 2 | **P17.1 · Grau de conferência por ficha (`agente`/`claude`/`humano`)** | **Feito** (#189, #195, #199 · 22 `claude` / 0 `humano`) | — |
| 3 | **P17.2 · Critério único D21 + triagem completa D13/02b/02c** | **Feito** (#191, #195 · 250 principais + 78 regionais; 0 desvios no CI) | — |
| 4 | **P17.3 · Lista de até 15 candidatas reproduzível (`cidades-candidatas.md`)** | **Feito** (#194, #196 · 15 candidatas + 15 CSVs em branco) | — |
| 5 | **Escolha de 5 a 10 cidades do piloto (Regra 23)** | **Feito** (17/12/2026 · Londrina, Cambé, Ibiporã, Rolândia e Tamarana, NRE de Londrina) | — |
| 6 | **P17.4 · 100% das fichas das cidades escolhidas com `conf: "claude"` e zero `corrigir` aberto** | **Leitura feita em 17/12, correções abertas** (83 fichas lidas na fonte em `trabalho/qualidade/2026-12-17/piloto-*.csv`: 45 confere, 30 corrigir, 1 retirar, 7 não abriu; lista por cidade e risco D21 de Londrina e Tamarana em `trabalho/qualidade/2026-12-17/README.md`) | **Claude** (leitura na fonte) + **Gemini** (PRs de correção/errata e sync `conf`) |
| 7 | **P17.5 · Leituras 6º–9º ano (≤ 20 pal./frase), perguntas ≤ 25 pal. e `leituraAprofundada` PT/EN/ES** | **Feito** (#196 · 15/15 candidatas com média 16,6 pal./frase; 0 perguntas > 25; 10/10 `confere`) | — |
| 8 | **P17.6 · Roteiro 50 min (6º–9º ano) e protocolo com 4 metas versionados antes da 1ª aula** | **Feito** (#187; lista final das 5 cidades registrada no `protocolo.md` em 17/12/2026) | — |
| 9 | **P17.7 · Crédito da Prof.ª Eliane resolvido** | **Feito** (#184) | — |
| 10 | **P17.9 e P17.10 · Alarme de lote (regra 25) e 4 erros da rodada 11 corrigidos no ar** | **Feito** (#186, #190, #194) | — |
| 11 | **Termo escrito Simprax–NCS (D11)** *(obrigatório se envolver escola ou NRE fora da própria rede)* | **Pendente** | **Guilherme** |
| 12 | **Convite a 2 ou 3 professores e alinhamento com a direção (Regra 17)** | **Pendente** (janeiro/2027, para aplicação em fevereiro/2027) | **Guilherme** |

> **Nota sobre o DOI (P17.8 / D19):** independente do piloto escolar, a publicação do DOI no Zenodo segue travada até a conclusão da leitura humana das 60 fichas (pacote imprimível pronto em `docs/leitura-humana/caderno.html` pelo P18.4; convite à Prof.ª Eliane exclusivo do **Guilherme**, Regra 17).

## Escopo do piloto: NRE de Londrina (D22)

| Grupo | Municípios | Fichas | Estado |
|---|---|---|---|
| Cidades da aula (nível principal, D21) | Londrina, Cambé, Ibiporã, Rolândia, Tamarana | 83 | Lidas na fonte em 17/12 (PR #203); 30 `corrigir`, 1 `retirar` e 7 que não abriram ainda abertos |
| Demais municípios do NRE no nível principal | Bela Vista do Paraíso, Cafeara, Guaraci, Porecatu, Primeiro de Maio, Sertanópolis | 33 | CSVs em branco em `trabalho/piloto/nre-londrina/` |
| Municípios do NRE no nível regional | Alvorada do Sul, Centenário do Sul, Florestópolis, Jaguapitã, Lupionópolis, Miraselva, Pitangueiras | 35 | CSVs em branco em `trabalho/piloto/nre-londrina/`; a leitura confere se cada pesquisa regional fala do município (D13) |
| Fora da rede hoje | Prado Ferreira | 0 | Entra só se reunir base própria ou regional |

Assaí e Jataizinho aparecem perto de Londrina no site, mas a SEED-PR os coloca em outro NRE, por isso ficam fora deste escopo.

**Sinal público:** todas as páginas, a capa, o mapa e as versões em inglês e espanhol mostram o aviso de `src/lib/revisao.ts`. A conferência na fonte por agente (`conf: claude`) não troca esse aviso. Ele só sai depois do ok escrito da Prof.ª Eliane e de uma decisão nova do Guilherme em `decisoes.md` (regra 26); até lá, nem as fichas com `conf: humano` tiram a faixa.

## Critério das cidades do piloto (D21 + P17.4)

- Todas as páginas usadas no piloto pertencem ao **nível principal sob a D21**: **2 ou mais pesquisas próprias `pronto` com `pertinencia: "lugar"`** (sem contar IBGE, dado oficial, pesquisa regional nem `coleta`), passam por **conferência total na fonte** (`conf: "claude"` em 100% das fichas e zero correção aberta, P17.4) e recebem leitura reescrita para o **6º ao 9º ano** (média ≤ 20 palavras por frase, P17.5).

## Limite ético (D20 · LGPD e ECA)

- **Modo A (ativo):** coleta apenas a observação operacional do professor sobre o uso do site em aula. **Nenhum dado de estudante** entra na ficha, no repositório ou em eventual relato — nem nome, nem idade, nem foto, nem gravação, nem produção individual ou fala transcrita.
- **Modo B (bloqueado por D20):** qualquer coleta de questionários, produções ou falas de estudantes para fins de pesquisa ou artigo depende antes de parecer de Comitê de Ética em Pesquisa (Plataforma Brasil), Termo de Consentimento Livre e Esclarecido (TCLE) dos responsáveis e Termo de Assentimento dos estudantes menores. Sem esses documentos aprovados, o piloto permanece estritamente no Modo A.
