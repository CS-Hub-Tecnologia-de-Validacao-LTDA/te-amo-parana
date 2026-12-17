# Plano 17 · Rumo ao piloto: menos amplitude, mais prova

Versão de 16/12/2026. Origem: análise crítica feita pelo Claude a pedido do Guilherme (*"analisa Te Amo Paraná com crueldade e profundidade... para que a gente tenha rigor metodológico e a gente possa ir de fato para pilotagem"*) e aprovada por ele para execução (*"Pode mesclar e coloca todas as suas considerações no repositório para eu pedir para o gemini executar"*). Medições sobre a `main` ef7e4fa (16/12/2026, antes do #165).

Este plano **passa à frente** dos lotes que restam dos planos 14, 15 e 16. Onde ele e um plano anterior tratarem do mesmo ponto, vale este.

## Veredito

O site é bonito, rápido e honesto no tom, mas **a base de dados ainda não sustenta um piloto em escola**. Sustenta escolher a parte que vai ser pilotada e prová-la por inteiro.

## O que a análise encontrou

| # | Achado | Número | Por que importa |
|---|---|---|---|
| A1 | Pouca conferência na fonte, e quase toda feita por quem gerou o dado | cerca de 367 linhas de conferência para 2.239 vínculos (≈16%), quase todas escritas pelo mesmo agente que produziu as fichas | Conferir o próprio trabalho não é prova independente |
| A2 | Taxa de erro alta onde se conferiu | ≈14% de `corrigido` nas conferências; 1 erro em 11 na leitura independente do Claude em 16/12 | Projeta algumas centenas de fichas com erro no ar |
| A3 | O portão de 5 fichas (regra 25) é um alarme, não controle de qualidade | um lote com 10% de erro passa 59% das vezes; com 20%, passa 33% | "Passou na regra 25" não pode virar "lote conferido" |
| A4 | O critério de cidade principal se contradiz | 40 cidades principais têm só 1 pesquisa própria `lugar`; 20 têm só 1 pesquisa `pronto`. Ex.: São Jorge do Ivaí está como principal com um estudo de coleta seletiva, um estudo regional e o IBGE. O `docs/piloto/README.md` diz "ao menos duas pesquisas próprias" | A página promete o que o dado não tem |
| A5 | A D13 foi decidida e não aplicada | 268 vínculos candidatos à triagem; 110 `escopo: municipio` sem citar a cidade; 155 vínculos em URLs usadas em 3 ou mais cidades | Cidades podem estar de pé sobre pesquisa de coleta |
| A6 | Linguagem acima do público | mediana de 32 palavras por frase nas 377 leituras; o roteiro oferece a aula do 4º ano ao médio | Texto de graduação não serve ao fundamental |
| A7 | Crédito público à Prof.ª Eliane antes de qualquer leitura dela | rodapé e `/sobre/` dizem "Metodologia Prof.ª Eliane Aparecida Candoti"; `docs/leitura-humana/README.md` registra que ninguém de fora leu o site | Risco de atribuir a uma pessoa o que ela não conferiu |
| A8 | A amostra humana de 60 fichas tem viés de seleção | exclui agregadores com barreira e 34 fontes problemáticas | O erro real tende a ser maior do que a amostra mostrar |
| A9 | Calendário escolar | as aulas de 2026 acabam nesta semana | Piloto real só em fevereiro de 2027; há cerca de 7 semanas para preparar |
| A10 | "Lido" e "conferido" sem dizer por quem | `pronto` significa "lido", mas a leitura em escala foi de resumo e metadados por agente | Quem cita precisa saber o grau de conferência de cada ficha |

O que está bom e fica: roteiro de 50 minutos e ficha do professor (modo A, sem dados de estudantes), desenho da amostra de 60 fichas, `/como-citar/`, `/errata/`, crédito completo com coautoria (T15.17), acessibilidade e velocidade.

## O que parar a partir de agora

1. Abrir cidades novas ou subir cidades de nível por volume.
2. Traduções novas (EN/ES), ajustes de velocidade, recursos novos de interface.
3. Tratar `leitura-claude` verde ou CSV de conferência do próprio executor como prova de que o lote está conferido.
4. Publicar DOI no Zenodo (D19) antes da leitura humana e da correção que ela pedir.
5. Afirmar no site, no README ou no artigo que todas as fichas foram lidas ou conferidas.

## Tarefas para o Gemini, em ordem

Cada tarefa é um PR. Regras 1 a 25 seguem valendo. Todo PR que mexe em `src/data/` traz números antes e depois (regra 24).

### P17.0 · Devolver o lote 6 (#167) · feito em 16/12

- Mesclado em 16/12 (#167). O Claude releu Porto Barreiro e mais 5 fichas novas no PDF; as 11 conferem.
- Correção do próprio Claude: a folha de rosto do PDF de Porto Barreiro diz *Especialista em Educação do Campo*; o registro do repositório diz Organização do Trabalho Pedagógico. Vale o documento, e o crédito voltou para Educação do Campo. "Linha Gonçalves" está no resumo do PDF.
- **Próximo passo destravado:** o PR de dados da P17.2 (as 47 mudanças da triagem de #185) e a sincronização de `conf` (P17.1).

### P17.1 · Grau de conferência em cada ficha

- Novo campo opcional em cada referência de `eixos-escola.json`: `conf` com um destes valores: `agente` (só leitura do executor), `claude` (lida na fonte pelo Claude), `humano` (lida na fonte por pessoa). Ausente vale `agente`.
- Preencher `claude` nas fichas listadas nos CSVs `leitura-claude-*.csv`; nenhuma ficha recebe `humano` até a leitura humana existir.
- No site, cada ficha mostra uma marca discreta: "conferida na fonte" só para `claude` ou `humano`. O texto de `/sobre/` explica os três graus sem palavras proibidas (regra 8).
- `conferir-qualidade.mjs` passa a contar fichas por grau.
- **Aceite:** teste que falha se `humano` aparecer sem CSV de leitura humana correspondente; contagem por grau publicada em `docs/planejamento/medicoes/`.

### P17.2 · Critério único de cidade principal (D21)

- Regra única: cidade principal tem **2 ou mais pesquisas próprias `pronto` com `pertinencia: lugar`**. IBGE, dado oficial, pesquisa regional e `coleta` não contam para o mínimo.
- Aplicar antes a triagem D13 nos 268 candidatos (`pertinencia-candidatos.csv`) e revisar os 110 da Lista 02b e os 155 da Lista 02c; cada mudança de `pertinencia` ou `escopo` com motivo em CSV.
- Recalcular níveis: cidade que não fecha o mínimo vai para o segundo nível, se fechar o critério regional; senão sai para `dados/sem-pesquisa-suficiente.csv` (D12).
- Corrigir o `docs/piloto/README.md`, o NORTE e `01b-segundo-nivel.md` para a mesma frase da regra.
- **Aceite:** teste no CI que falha se uma cidade `principal` tiver menos de 2 pesquisas próprias `lugar`; números antes e depois por nível; o Claude lê 10 fichas sorteadas entre as reclassificadas.

### P17.3 · Lista de cidades candidatas ao piloto

- Gerar `docs/piloto/cidades-candidatas.md` com até 15 cidades principais que cumpram P17.2, priorizando o NRE de Londrina e vizinhos, com: número de pesquisas próprias, número total de fichas, se há lugar no mapa e se as fontes abrem sem barreira.
- **Não escolher.** A escolha final de 5 a 10 cidades é do Guilherme (regra 23).
- **Aceite:** lista gerada por script versionado, com os critérios no topo do arquivo.

### P17.4 · Conferência total das cidades do piloto

- Depois da escolha do Guilherme, **todas** as fichas dessas cidades (pesquisas, IBGE, lugares, festas e leitura) são lidas na fonte, sem amostra. O Gemini prepara um CSV por cidade no formato da regra 25, com os campos em branco; o Claude lê e preenche; o que der `corrigir` ou `retirar` vira PR de correção e entra em `/errata/`.
- Fonte que não abrir (regra 18) sai da página do piloto ou fica marcada como não conferida.
- **Aceite:** 100% das fichas das cidades do piloto com `conf: claude`; zero `corrigir` aberto.
- **Escopo (D22, 17/12/2026):** a análise do piloto cobre os 19 municípios do NRE de Londrina. Primeiro lote: as 5 cidades da aula (83 fichas, lidas em 17/12, PR #203). Segundo lote: os outros 13 municípios que estão na rede, com 68 fichas, em `trabalho/piloto/nre-londrina/` (Prado Ferreira não está na rede hoje). Assaí e Jataizinho ficam fora porque a SEED-PR os coloca em outro NRE.
- **Sinal público (D22):** mesmo depois desta conferência, o site e o mapa continuam mostrando que tudo foi revisado por agente. A marca só muda quando houver revisão humana registrada.

### P17.5 · Leituras para o 6º ao 9º ano nas cidades do piloto

- Reescrever as leituras dessas cidades para o ensino fundamental anos finais: frases de até 20 palavras em média, termos técnicos explicados na própria frase, pergunta norteadora com até 25 palavras.
- O texto atual não se perde: guardar como `leituraAprofundada` para professores e ensino médio.
- Medir no script de qualidade a média de palavras por frase de cada leitura.
- **Aceite:** cidades do piloto com média de até 20 palavras por frase; o Claude confere que nenhuma afirmação nova foi criada na reescrita (cada frase continua apoiada numa ficha).

### P17.6 · Piloto com uma etapa e metas fixadas antes

- Atualizar `docs/piloto/roteiro-aula-50min.md` para uma etapa só: **6º ao 9º ano**, História ou Geografia. O 4º ano e o médio ficam como adaptação futura.
- Criar `docs/piloto/protocolo.md` com: público (2 ou 3 professores, 1 aula cada, fevereiro de 2027), cidades do piloto, e metas registradas antes da aplicação, por exemplo:
  - a aula cabe em 50 minutos em pelo menos 2 das 3 aplicações;
  - todas as fontes usadas abrem na rede da escola;
  - nenhum erro factual apontado pelo professor nas páginas usadas;
  - o professor diz na ficha que usaria de novo.
- Modo A continua (D20): só a observação do professor, nenhum dado de estudante.
- **Aceite:** protocolo versionado antes da primeira aula; resultado registrado depois contra as metas, inclusive quando falhar.

### P17.7 · Crédito da Prof.ª Eliane

- **Parar aqui e esperar o Guilherme** (regra 23). Preparar um PR com duas variantes do rodapé e de `/sobre/`: (a) manter o crédito como está, se ela já autorizou por escrito; (b) trocar por "Leitura independente em preparação com a Prof.ª Eliane Aparecida Candoti" até a leitura dela.
- **Aceite:** o Guilherme escolhe a variante; nenhum texto atribui a ela conferência que ela não fez.

### P17.8 · Leitura humana e correção antes do DOI

- A amostra de 60 fichas segue como está, com uma nota no `README` sobre o viés de seleção (A8) e a recomendação de incluir 10 fichas de fontes com barreira, lidas por quem tiver acesso.
- Depois da leitura humana: calcular a taxa de erro com intervalo de confiança de 95% e a concordância com o Claude (kappa quando couber).
- Se o limite superior do intervalo passar de 5%, fazer uma rodada de correção por tipo de erro encontrado (por exemplo, toda ficha com o mesmo repositório ou a mesma classe de erro) antes de publicar o DOI.
- **Aceite:** resultado publicado em `docs/artigo/` e em `/sobre/`, com o número de erros encontrados, mesmo que alto.

### P17.9 · Regra 25 vira alarme, com nome de alarme

- Manter a leitura de 5 fichas antes de mesclar, mas mudar o texto da regra e do workflow para "alarme de lote": passar não marca o lote como conferido.
- Se o alarme achar 1 erro em 5, o lote volta e a leitura seguinte é de 10 fichas novas.
- **Aceite:** regra 25 reescrita; mensagem do workflow atualizada; nenhum texto do site ou do repositório chama lote "conferido" só por ter passado no alarme.

### P17.10 · Quatro erros do site no ar (revisão de 16/12, rodada 11)

Um PR, antes ou junto da P17.2. Cada número vem dos dados, nunca escrito à mão.

1. **Inglês e espanhol com outro atlas.** `scripts/idiomas.mjs` gera "40 lugares prioritários e 14 rotas"; o português tem todos os lugares e 26 rotas. Gerar EN e ES dos mesmos dados, com os mesmos totais e as 26 rotas; ficha ou rota sem tradução mostra o título em português com "translation pending" / "traducción pendiente". O mesmo vale para a linha de `scripts/edicao.mjs` que repete 40 e 14.
2. **Agenda 2030 sugere parceria.** Em `scripts/hubs.mjs`, a descrição da página diz "rede de ... municípios com a NCS". Trocar por "N cidades com pesquisa própria e M cobertas por estudos regionais no acervo" e o selo "Impacto Estadual NCS" por "Relato de impacto da NCS". Revisar todas as descrições e rótulos para que nenhum diga que municípios, prefeituras ou escolas atuam "com a NCS" (regra 12).
3. **Fotos com dois totais.** A capa e o Sobre dizem 171 fotos; a seção de fontes do Sobre e o comentário do sitemap dizem 159 do Wikimedia Commons. Contar no cadastro, usar um só total e dizer quantas vêm do Commons e quantas de outra origem, com origem e licença de cada grupo.
4. **Peabiru 92 desatualizado.** A AEN publicou em 23/06/2025 que a rota chegou a 97 municípios. Trocar a adesão de 92 por 97 (AEN, 23/06/2025) no Sobre, na ficha (`atrativos-detalhes.json`) e no inglês e espanhol; manter "84 municípios no Decreto 8.025/2024". Conferir na AEN se há número mais novo antes de publicar.

- **Aceite:** nenhuma página em nenhum idioma dá total diferente do português; `grep` por "com a NCS", "40 priority", "14 statewide", "92" ligado a Peabiru e "159 fotografias" não acha nada; teste novo que compara os totais da capa PT com EN e ES.

## O que fica com o Guilherme

| Item | Por quê | Quando |
|---|---|---|
| Escolher as 5 a 10 cidades do piloto (a partir de P17.3) | Decisão de rumo (regra 23) | Antes de P17.4 |
| Confirmar com a Prof.ª Eliane o crédito no site e convidar para a leitura das 60 fichas (P17.7, P17.8) | Contato externo (regra 17) | O quanto antes, porque trava o DOI |
| Assinar o termo Simprax–NCS (D11) | Precisa existir antes de procurar o NRE ou escolas fora da própria rede | Antes de contatar o NRE |
| Convidar 2 ou 3 professores e conversar com a direção das escolas | Contato externo (regra 17) | Janeiro, para aplicar em fevereiro |
| D19 (autoria e DOI no Zenodo) | Só depois de P17.8 | Depois da leitura humana |
| D20 (modo B, dados de estudantes) | Exige comitê de ética, termo dos responsáveis e assentimento | Só se o artigo precisar; não antes do piloto modo A |

## Critério de "pronto para piloto"

O piloto pode começar quando tudo isto for verdade:

1. P17.0 a P17.6 mesclados e no ar.
2. 100% das fichas das cidades escolhidas com `conf: claude` e zero correção aberta.
3. Crédito da Prof.ª Eliane resolvido (P17.7).
4. Protocolo com metas versionado antes da primeira aula.
5. Termo D11 assinado, se o piloto envolver escola ou NRE fora da rede do próprio Guilherme.
