# 13c. Plano depois da avaliação de 15/12/2026

Estado: **executada integralmente em 15/12/2026 (Lotes 1 a 7, PRs #104 a #125, D13/D15 aplicadas; rascunhos da D14 preparados em `trabalho/pedidos/` sem envios automáticos pela Regra 17; D14 e D11 aguardam decisão humana do Guilherme)**.

Pedido do Guilherme, 15/12/2026: *"Construa um plano bastante sólido para todos os pontos e versione no repositório"*, sobre a avaliação a fundo do mesmo dia (main em `fd1d68f`, depois de M8, PR #101).

Esta página segue o [NORTE](../NORTE.md), a série Higiene H1–H8, a Unificação Metodológica M1–M8, a [frente 13](13-qualidade-dos-dados.md) e a [13b](13b-numeros-do-site.md). Ela não repete o que a frente 13 já planeja: quando um ponto já tem passo lá, esta página aponta o passo e acrescenta só o que a avaliação achou de novo. Onde esta página e a frente 13 divergirem, vale a frente 13 até que um PR corrija uma das duas (NORTE, linha 3).

## Ponto de partida (15/12/2026, main `fd1d68f`)

Números medidos com `pnpm qualidade:check` e leitura direta de `src/data/`. A coluna "Novo?" diz se a frente 13 já cobria o ponto.

| # | Ponto | Medida | Onde se vê | Novo? |
|---|---|---|---|---|
| P1 | O placar conta "pesquisas" sem olhar o `tipo` | 98 cidades principais com 1 trabalho próprio não-IBGE; contando só `tipo` = `pesquisa`, **67** têm exatamente 1 | `placar.md`, linha 13 ("0" cidades com menos de 2 pesquisas) | sim |
| P2 | "Pesquisa para preparar a aula" mostra o que não é pesquisa | **37 cidades**: 33 `dado_oficial` (IBGE), 2 `registro_inpi`, 1 `poder_publico`, 1 `noticia` | página da cidade, bloco "Para levar a turma" (ex.: Mandaguaçu, Astorga, Campina da Lagoa) | sim |
| P3 | Pesquisa que só passa pela cidade | exemplos lidos: Mandaguaçu (sorologia de cisticercose; declividade de solos), Atalaia (geleia diet de pimenta), Japurá (leishmaniose), Iguaraçu (lima ácida) | página da cidade | parte (13, passo 3, sem critério de pertinência) |
| P4 | Cidades com base fina | 98 principais com 1 trabalho próprio não-IBGE | listas da frente 13 | não (13, passos 3, 4 e 7) |
| P5 | Recorte sem marca | **490** `pronto` não-IBGE sem `escopo` (+33 IBGE); **84** com `escopo` = `municipio` que não citam o nome da cidade no título nem no resumo | `eixos-escola.json`, `porCidade` | parte (13, passos 5 e 6; os 84 são novos) |
| P6 | Linha temática em texto livre | **126** valores distintos no campo `l` dos 2.116 vínculos, para linhas canônicas em `linhasTematicas` (eram 6; ficaram **9** pela D15); só "Imigrações" tem mais de 30 variantes | "Linhas temáticas em destaque" da cidade e filtro do painel da escola | sim |
| P7 | Aviso repetido no segundo nível | a definição fixa e o aviso da cidade dizem a mesma coisa, um embaixo do outro, em PT, EN e ES | página de cidade regional (ex.: Mandaguaçu) | sim |
| P8 | Chave "Oeste do Paraná" | recorte regional com 4 vínculos, guardado em `porCidade` como se fosse cidade e somado aos 2.116 "vínculos obra×cidade" | `eixos-escola.json`, painel da escola, busca | sim |
| P9 | Leituras que abrem pelo IBGE | **155 de 381** (40,7%) | primeira frase da cidade | não (13, passo 11) |
| P10 | Links ruins e quebrados | 30 ruins (6 `pronto`) e 36 quebrados | fontes das cidades | não (13, passos 8 e 9) |
| P11 | Números escritos à mão no `index.html` | descrição, Open Graph e Twitter com "357 cidades (+24 reg.), 322 lugares em 108 cidades, 9 eixos, 26 rotas, 159 fotos e 1882 obras", sem separador de milhar | resultado de busca e cartão de compartilhamento | sim |
| P12 | Documentação atrasada | `00-estado-atual.md` com 95 testes (hoje 102); NORTE com "511 `pronto` e 619 `complementar`"; placar, linha 13 | `docs/` | sim (corrigido neste PR) |
| P13 | Mapa, fotos e acessibilidade | 273 cidades sem lugar; 122 de 322 fichas com foto; 8 com acessibilidade com fonte | cidades e fichas | não (13, passos 17 a 19) |

Observação sobre os 67: o número de P1 (cidades com 1 só `pesquisa`) não é a mesma lista dos "67 sem reserva regional" da frente 13, passo 3. As duas listas se cruzam, e o passo P1.2 grava as duas para comparação.

## Decisões do Guilherme

A D13 foi decidida em 15/12/2026. A D14 e a D11 seguem abertas: quem chegar nelas faz o resto e para ali (regra 23).

| Nº | Decisão | Onde trava | Registro |
|---|---|---|---|
| D13 | Pesquisa de saúde, agronomia ou engenharia feita na cidade conta como base dela? | P3 e P4 | **decidida em 15/12/2026: conta se falar da cidade** (território, população ou ambiente); o critério está no P3 |
| D14 | Quem recebe os pedidos (prefeituras, NREs, autores, museus), em que ordem e quando | P13 (fotos e acessibilidade) e o segundo trabalho do P4 quando depender de autor | [decisoes.md](decisoes.md), D14 (aberta); a D6 decidiu o formato e os modelos, e a regra 17 deixa o envio com ele |
| D11 | Termo escrito Simprax–NCS | contatos institucionais formais | [decisoes.md](decisoes.md), D11 (aberta) |

## Os pontos, um a um

Cada ponto traz: causa, arquivos, passos para agentes, critério de pronto, teste que impede a volta e dependências. Todo PR segue o [checklist-pr.md](modelos/checklist-pr.md), roda `pnpm check`, não afrouxa teste (regra 14) e mexe em um arquivo de `src/data/` por vez (regra 20).

### P1. Contar pesquisa pelo `tipo`

**Causa.** O placar e a regra de 01b nasceram antes do campo `tipo` (M6, PRs #97–#99). "Trabalho próprio não-IBGE" inclui hoje INPI, órgão público, notícia e editorial; o placar chama isso de "pesquisa".

**Arquivos.** `scripts/conferir-qualidade.mjs`; `docs/planejamento/placar.md`; `docs/planejamento/01b-segundo-nivel.md`; `scripts/onda/integrar.mjs` (critério do nível); `tests/numeros.test.mjs`.

**Passos.**
1. `conferir-qualidade` passa a contar, por cidade principal, os vínculos `pronto` com `tipo` = `pesquisa` e `escopo` ≠ `regiao`, e grava `cidades-uma-pesquisa.csv` ao lado das listas de hoje.
2. Gravar também o cruzamento com a lista dos "67 sem reserva regional" da frente 13, para a revisão do P4 saber quem corre risco de sair.
3. O placar troca a linha "Municípios principais com menos de 2 pesquisas `pronto`" por duas: "com menos de 2 trabalhos `pronto`" e "com só 1 `pesquisa` `pronto`", ambas lidas do script.
4. A regra de 01b passa a dizer, com todas as letras, que o "trabalho não-IBGE" do critério principal é um vínculo com `tipo` = `pesquisa`. O integrador aplica a mesma leitura. Uma cidade que deixar de fechar o critério segue a D12, já decidida (segundo nível ou sai), só depois da busca do P4.

**Pronto quando.** O placar mostra os dois números, os dois batem com o script e a 01b e o integrador usam a mesma definição.

**Teste.** Em `tests/numeros.test.mjs`: ler o placar e comparar com a contagem feita a partir de `eixos-escola.json`; falha se divergir. Em `tests/integrar-onda.test.mjs`: uma cidade de teste com 1 `pesquisa` e 1 `registro_inpi` não fecha o nível principal.

**Depende de.** Nada para os passos 1 a 3. O passo 4 muda quem fica na rede e por isso só roda junto com o P4.

### P2. O rótulo "Pesquisa para preparar a aula"

**Causa.** `scripts/hubs.mjs` (linhas 134 a 157) escolhe `estudosPublicaveis[0]`, o primeiro item `pronto` ou `restricao`, sem olhar o `tipo`; a linha 237 escreve "Pesquisa para preparar a aula" em cima dele. Em 37 cidades o primeiro item é IBGE, INPI, órgão público ou notícia.

**Arquivos.** `scripts/hubs.mjs`; `scripts/idiomas.mjs` (rótulos EN/ES do mesmo bloco); `src/components/EscolaEixosModal.ts` (`ROTULO_TIPO_OBRA`, linha 104, a levar para `src/lib/` para o build usar o mesmo rótulo); `tests/regras.test.mjs` ou `tests/capa.test.mjs`.

**Passos.**
1. Escolher o primeiro item com `tipo` = `pesquisa`, com preferência para `escopo` = `municipio`.
2. Se a cidade não tiver nenhum, o bloco mostra o item com o rótulo do seu tipo (o mesmo `ROTULO_TIPO_OBRA` do painel da escola), nunca "Pesquisa".
3. Aplicar o mesmo nas páginas EN e ES.
4. Medir de novo: 0 cidades com o rótulo em item que não é pesquisa.

**Pronto quando.** Nas 381 páginas, nas 3 línguas, o rótulo "Pesquisa para preparar a aula" só aparece sobre `tipo` = `pesquisa`.

**Teste.** Depois do build, percorrer `dist/cidade/*/index.html` (e `/en/`, `/es/`) e falhar se o bloco com o rótulo de pesquisa apontar para uma URL cujo vínculo não é `pesquisa`.

**Depende de.** Nada. É o primeiro PR da fila.

### P3. Pertinência: a pesquisa fala da cidade? (D13 decidida)

**Decisão.** D13, decidida em 15/12/2026 pelo Guilherme ("vai pela sua recomendação"): **a pesquisa de saúde, agrárias ou engenharia conta como base da cidade quando fala da cidade**, isto é, quando trata do território, da população ou do ambiente dali. Não conta quando só usa a cidade como lugar de coleta ou de experimento.

**Causa.** As ondas aceitaram qualquer trabalho feito no município. O critério de escopo (01b) pergunta se o objeto é a cidade ou a região, mas não pergunta se o trabalho diz algo da cidade. Um teste de receita ou de cultivar feito ali passa.

**O critério, em três perguntas.** O agente lê o trabalho (resumo, resultados e conclusão; não basta o título) e responde, com o trecho lido (regra 1):

1. **O resultado descreve algo do município?** A população dali (saúde, escola, trabalho, renda), o território (solo, relevo, uso da terra, água, clima), o ambiente (fauna, flora, rios, poluição) ou a economia e as instituições locais (lavouras, indústria, serviço de saúde, escola). Se sim, segue para a pergunta 2.
2. **O nome da cidade aparece nos resultados ou na conclusão**, e não só no método, na tabela de locais ou na afiliação? Se sim, segue para a pergunta 3.
3. **Dá para escrever uma frase verdadeira sobre a cidade a partir do trabalho**, no formato "Segundo [autoria], em [cidade], …"? Se sim, o veredito é `lugar`.

Se a resposta for não em qualquer uma, o veredito é `coleta`. Se o agente não conseguir ler o trecho, o veredito é `duvida`, e o trabalho vai para um segundo agente; sem trecho lido, nada muda nos dados.

**Exemplos.** Servem para calibrar; o veredito de cada um só vale com o trecho lido.

| Trabalho | Provável | Por quê |
|---|---|---|
| Sorologia de cisticercose na população de Mandaguaçu | `lugar` | o resultado é sobre a população da cidade |
| Declividade e solos de Mandaguaçu | `lugar` | o resultado é sobre o território da cidade |
| Geleia diet de pimenta (Atalaia) | `coleta` | o resultado é sobre um produto, válido em qualquer lugar |
| Teste de cultivar em estação experimental | `coleta` | a cidade é só o lugar do experimento |
| Estudo de lima ácida em pomar comercial (Iguaraçu) | ler | `lugar` se descrever a produção local; `coleta` se só testar a planta |

**O que muda para cada veredito.**

- `lugar`: conta como pesquisa da cidade em todos os critérios (nível principal, P1, P2, abertura do P9).
- `coleta`: continua no acervo, na página da cidade, na busca e nos dados abertos, com o crédito inteiro, porque o trabalho existe e foi feito ali. Não conta para o nível da cidade, não aparece como "Pesquisa para preparar a aula" e não abre a leitura da cidade.
- Trabalhos de história, cultura, natureza, turismo e educação com `escopo` = `municipio` recebem `lugar` sem nova leitura, porque a regra de 01b já pede que o objeto seja a cidade. A D13 trata só das áreas técnicas.

**Arquivos.** `docs/planejamento/decisoes.md` (D13); `trabalho/qualidade/revisao-cidades-finas.json` (frente 13, passo 3, com a coluna nova); `scripts/conferir-qualidade.mjs`; `eixos-escola.json` (campo `pertinencia`); `scripts/onda/integrar.mjs`; `scripts/hubs.mjs`; `scripts/dados-abertos.mjs` (coluna nova em `referencias.csv`); `tests/integridade.test.mjs`; `tests/integrar-onda.test.mjs`.

**Passos.**

1. **Triagem.** `conferir-qualidade` grava `pertinencia-candidatos.csv`: os vínculos `pesquisa` `pronto` de áreas técnicas pela tabela de áreas do CNPq (ciências da saúde, agrárias, engenharias, exatas e biológicas aplicadas), com a linha do P6 quando ela já existir. A lista diz onde ler, nunca o veredito.
2. **Leitura.** Para cada candidato, as três perguntas, com trecho e página gravados em `trabalho/qualidade/pertinencia.json` (cidade, URL, veredito, trecho, página ou seção, data). Um em cada três vereditos passa por um segundo agente (D10). `duvida` sempre passa.
3. **Dados.** PR de dados grava `pertinencia` (`lugar` ou `coleta`) em `eixos-escola.json`, em lotes por território, um PR por vez (regra 20).
4. **Código.** O integrador passa a contar para o nível só `pesquisa` com `escopo` = `municipio` e `pertinencia` = `lugar`; a escolha do P2 e a abertura do P9 usam a mesma regra; `referencias.csv` ganha a coluna `pertinencia`.
5. **Integrador.** Vínculo novo de `pesquisa` entra sem `pertinencia` só como `conferir`, nunca como `pronto`.

**Pronto quando.** Todo vínculo `pesquisa` `pronto` de cidade principal tem `pertinencia` com trecho lido, e nenhum `coleta` conta para o nível, aparece como pesquisa para a aula ou abre a leitura.

**Teste.**

- `tests/integridade.test.mjs`: todo vínculo `pesquisa` `pronto` tem `pertinencia` em {`lugar`, `coleta`}. Enquanto a leitura não terminar, o teste usa uma constante com o número que falta e ela só pode baixar (regra 14).
- `tests/integrar-onda.test.mjs`: uma cidade de teste com 1 pesquisa `lugar` e 1 `coleta` não fecha o nível principal; com 2 `lugar`, fecha.
- Teste do P2, depois do build: o rótulo "Pesquisa para preparar a aula" nunca fica sobre um vínculo `coleta`.

**Efeito esperado no número de cidades.** Não dá para saber antes da leitura. Uma triagem por palavras de área técnica feita em 15/12/2026 marcou **38 cidades** de base fina cuja única pesquisa `pronto` parece técnica (entre elas Abatiá, Atalaia, Campina da Lagoa, Lobato e Ourizona). A triagem é ruidosa e é um teto, não uma previsão: parte desses trabalhos vai dar `lugar` (como os dois de Mandaguaçu), parte das que caírem vai achar um segundo trabalho no lote 4, e parte vai fechar o segundo nível. Só a cidade que não passar por nenhuma das três sai da rede (D12). O número real entra no placar quando o lote 5 terminar.

**Depende de.** D13 (decidida). P6 ajuda a triagem, mas não a bloqueia.

### P4. As 98 cidades de base fina

Já planejado na frente 13, passos 3, 4 e 7. Esta página acrescenta:

1. **Ordem.** Primeiro as cidades cuja única pesquisa parece técnica na triagem do P3 (as 38), porque são as que mais podem cair; depois as que estão nas duas listas do P1; depois as demais.
2. **Pertinência.** O veredito do passo 3 da frente 13 inclui a coluna do P3, com o mesmo trecho lido.
3. **Busca antes de cortar.** Cidade cuja base caiu por `coleta` entra na busca do segundo trabalho (frente 13, passo 4) antes de qualquer mudança de nível.
4. **Contagem.** O critério do passo 7 da frente 13 é o do P3, passo 4: `pesquisa`, `escopo` = `municipio`, `pertinencia` = `lugar`.

**Pronto quando.** As 98 cidades têm veredito com trecho lido, a busca do segundo trabalho rodou nas que precisavam e a D12 foi aplicada às que não fecharam.

**Teste.** O do P3 e o critério do integrador; `tests/integridade.test.mjs` falha se uma cidade principal não fechar o critério.

**Depende de.** P1 e P3. Contato com autor só pela D14.

### P5. Escopo dos 490 e os 84 suspeitos

Os 490 (e os 33 do IBGE) já estão na frente 13, passos 5 e 6. Novo: os **84** vínculos com `escopo` = `municipio` cujo título e resumo não citam o nome da cidade.

**Causa.** As ondas antigas gravaram `escopo` sem a regra de 01b, e as mais antigas nem gravaram.

**Arquivos.** `eixos-escola.json`; `scripts/conferir-qualidade.mjs` (nova lista `escopo-municipio-sem-nome.csv`); `tests/integridade.test.mjs`.

**Passos.**
1. Gravar a lista dos 84 no `conferir-qualidade`.
2. Para cada um, abrir o trabalho e procurar o nome da cidade no corpo. Veredito: `municipio` (com página ou seção), `regiao` (área maior que cita a cidade) ou `complementar` (não cita).
3. Os 490 seguem o passo 5 da frente 13, em lotes de 50, um PR por lote.

**Pronto quando.** 0 vínculos `pronto` sem `escopo`, e cada um dos 84 com veredito e trecho.

**Teste.** `tests/integridade.test.mjs`: todo vínculo `pronto` tem `escopo` em {`municipio`, `regiao`}. Enquanto houver lote aberto, o teste usa uma constante com o número que falta e só pode baixar (regra 14).

**Depende de.** Nada; pode correr junto com o P4.

### P6. Linhas temáticas: de 126 textos livres para as 9 canônicas

**Causa.** Cada onda escreveu `l` à mão. As 6 `linhasTematicas` de `eixos-escola.json` têm id, nome e pergunta, mas nenhum vínculo usa o id. A página da cidade conta `l` cru (`scripts/hubs.mjs`, linha 149) e o painel da escola filtra por `item.l` exato (`src/components/EscolaEixosModal.ts`, linhas 177 e 678), então "Imigrações" e "Imigrações (colonização)" viram duas linhas.

**Arquivos.** `eixos-escola.json`; `scripts/onda/integrar.mjs`; `scripts/hubs.mjs`; `src/components/EscolaEixosModal.ts`; `scripts/dados-abertos.mjs` (coluna nova em `referencias.csv`); `scripts/idiomas.mjs`; `tests/integridade.test.mjs`.

**Passos.**
1. Tabela de-para em `docs/planejamento/dados/linhas-de-para.csv`: cada um dos 126 valores para um id canônico. O texto livre que dá informação (ex.: "colonização japonesa") vai para um campo `sublinha`, sem perder nada.
2. Um agente propõe a tabela; outro confere 1 em cada 3 linhas (D10). Valor que não cabe em nenhuma das 9 fica marcado `revisar` e vai para o P3.
3. PR de dados: grava `linha` (id) e `sublinha` em todos os vínculos; `l` sai.
4. PR de código: página da cidade, painel da escola, busca, EN/ES e `referencias.csv` leem `linha`.
5. O integrador recusa vínculo novo sem `linha` canônica.

**Por que 9 e não 6 (D15, decidida em 15/12/2026).** O de-para mostrou que 605 trabalhos prontos não cabem em nenhuma das 6 linhas antigas sem forçar o sentido: patrimônio, fé e história da cidade (426 prontos em 268 cidades), educação e escolas (109 em 92) e memória política, terra e conflitos (70 em 55). Critério para uma linha existir:
1. Base no acervo: pelo menos 50 trabalhos `pronto` em pelo menos 30 cidades. Exceção: povos originários (41 em 27) e memória negra (22 em 15) ficam por serem conteúdo obrigatório e transversal (Leis 11.645/2008 e 10.639/2003), e a pouca base é meta de pesquisa, não motivo para sumir.
2. Não repetir um dos 9 eixos. Eixo é território; linha é tema que atravessa territórios.
3. Não repetir outra linha. Conflito de terra fica em conflitos, a origem das famílias fica em imigrações; o de-para usa `sublinha` para o detalhe.
4. Caber no Norte: a cidade entra pelo que se pesquisou sobre ela, e a linha só organiza essas pesquisas.

As 9 passam. Voltar a 6 jogaria 605 prontos numa linha errada ou em "sem linha", o que mexe no que a página diz da cidade. Medição de 15/12/2026 no ramo do #109.

**A vigiar.** "Patrimônio, fé e história da cidade" tem 702 vínculos (um terço do acervo) e 583 sem `sublinha`. Para não virar gaveta de sobra: (a) `conferir-qualidade` passa a medir a parte de cada linha e quantos estão sem `sublinha`; (b) vínculo novo nessa linha entra com `sublinha`; (c) se uma `sublinha` passar de 50 prontos em 30 cidades, ela é candidata a linha própria, por nova decisão registrada. Nenhuma linha nova entra sem passar pelo critério acima.

**Pronto quando.** Todo vínculo tem `linha` entre os 9 ids; o filtro do painel mostra 9 opções; "Linhas temáticas em destaque" usa os 9 nomes.

**Teste.** `tests/integridade.test.mjs`: todo `linha` está em `linhasTematicas`; `l` não existe mais (guarda de campo legado, como as do M5).

**Depende de.** Nada para começar. O P3 usa o resultado.

### P7. Aviso repetido no segundo nível

**Causa.** M3 (PR #94) passou a mostrar `DEFINICAO_PESQUISA_REGIONAL` em todas as superfícies, e o `avisoSegundoNivelTexto` da página da cidade já dizia o mesmo. Os dois aparecem juntos.

**Arquivos.** `src/lib/segundoNivel.ts`; `scripts/hubs.mjs` e `scripts/idiomas.mjs` (onde os dois são postos na página); `tests/numeros.test.mjs` ou `tests/regras.test.mjs`.

**Passos.**
1. Na página da cidade regional, fica só o aviso da cidade, com o nome dela; a definição geral fica nas outras superfícies (painel, Sobre, dados abertos).
2. Igual em EN e ES.

**Pronto quando.** Cada página regional mostra uma explicação só, nas 3 línguas.

**Teste.** Depois do build: em cada página de cidade regional, a frase fixa aparece no máximo uma vez e o aviso com o nome da cidade aparece uma vez.

**Depende de.** Nada.

### P8. A chave "Oeste do Paraná"

**Causa.** É um recorte regional intencional, tratado no painel da escola, na busca e no texto do portfólio, mas está guardado em `porCidade` e entra na soma de "vínculos obra×cidade".

**Arquivos.** `eixos-escola.json`; `scripts/onda/integrar.mjs` (contagem de vínculos); `src/components/EscolaEixosModal.ts`; `scripts/indice-busca.mjs`; `src/components/PortfolioComturModal.ts`; `docs/planejamento/13b-numeros-do-site.md`.

**Passos.**
1. Mover os 4 vínculos para uma chave própria, `porRecorte`, com o nome do recorte e as cidades que ele cita.
2. A contagem "vínculos obra×cidade" passa a contar só cidades; os vínculos de recorte aparecem em linha própria onde o número for mostrado.
3. Painel, busca e portfólio leem `porRecorte`.
4. Registrar a regra na 13b.

**Pronto quando.** Nenhuma chave de `porCidade` deixa de ser cidade da rede, e o número de vínculos bate com a soma por cidade.

**Teste.** `tests/integridade.test.mjs`: toda chave de `porCidade` está em `rede-parana.json`, `cidades`. `tests/numeros.test.mjs`: o total de vínculos é a soma por cidade.

**Depende de.** Nada; deve sair antes do P6 para o de-para não tratar o recorte como cidade.

### P9. Leituras que abrem pelo IBGE

Já planejado na frente 13, passo 11 (meta: no máximo 38, 10%). Acréscimo: a abertura nova usa a primeira `pesquisa` pertinente (P2 e P3), nunca um item de outro tipo, e o lote começa pelas cidades do Mapa do Turismo 2026.

**Teste.** A medição de `conferir-qualidade` vira guarda em `tests/numeros.test.mjs` com uma constante que só pode baixar, até chegar em 38.

### P10. Links

Já planejado na frente 13, passos 8 e 9. Nada a acrescentar, a não ser a ordem: os 6 `pronto` da lista 3 entram junto com o P2, porque podem ser os mesmos itens mostrados como "Pesquisa para preparar a aula".

### P11. Números escritos à mão no `index.html`

**Causa.** A descrição da capa (`index.html`, linhas 9, 13 e 27) foi escrita à mão, como os números que a 13b tirou de `fontes.json`. Não tem separador de milhar ("1882") e vai ficar velha na próxima onda.

**Arquivos.** `index.html`; o script de build que já injeta números nas outras páginas (`scripts/hubs.mjs` ou um passo do Vite); `tests/seo.test.mjs`.

**Passos.**
1. A descrição passa a ser gerada no build a partir de `rede-parana.json`, `atrativos.json` e `acervo-academico.json`, com `toLocaleString('pt-BR')`.
2. O texto segue as palavras do NORTE: "referências" para o conjunto misto, "pesquisas" só para `tipo` = `pesquisa`.
3. Conferir se "159 fotos" conta o mesmo que o placar (122 fichas com foto) e escrever a unidade certa.

**Pronto quando.** As três descrições batem com os dados e usam separador de milhar.

**Teste.** `tests/seo.test.mjs`: o `dist/index.html` não tem número de 4 dígitos sem ponto e os números batem com os dados.

**Depende de.** Nada.

### P12. Documentação atrasada

Corrigido neste mesmo PR, como pede o NORTE (linha 3): `00-estado-atual.md` passa a 102 testes; a linha "1130 prontos" do NORTE ganha os números de hoje; a linha 13 do placar é marcada como superada pelo P1.

### P13. Mapa, fotos e acessibilidade

Já planejado na frente 13, passos 17 a 19, depois que a base das cidades estiver firme. Acréscimos:

1. **Ordem.** Primeiro as cidades do Mapa do Turismo 2026 que fecharam o P4.
2. **Pedidos.** Os lotes de pedido a prefeituras, NREs e museus ficam prontos em `trabalho/pedidos/` com os modelos de [mensagens-rede.md](modelos/mensagens-rede.md); quem recebe e quando é a **D14**, do Guilherme. Nenhum envio sem o sim dele (regra 17).
3. **Contato formal com órgão público** espera a **D11** (termo Simprax–NCS), como já diz o NORTE.

**Teste.** Os de sempre: `tests/lugares.test.mjs` (ponto só com nome que bate no OpenStreetMap) e `tests/acessibilidade.test.mjs`.

## Ordem

| Lote | Pontos | Por quê |
|---|---|---|
| 1 | P2, P7, P11, P1 (passos 1 a 3) | Erros que o visitante vê hoje, sem mudar quem está na rede. Um PR por ponto. |
| 2 | P8, depois P6 | Arrumam a estrutura antes da revisão. Dados primeiro, código depois. |
| 3 | P5 e P10, em paralelo | Leitura e veredito, um PR de dados por lote (regra 20). |
| 4 | P3 (triagem, leitura e dados) e P4 (revisão e busca) | Com a D13 decidida, a leitura começa pelas 38 cidades cuja única pesquisa parece técnica. Nada sai da rede neste lote. |
| 5 | P1 (passo 4), P3 (passos 4 e 5) e frente 13, passo 7 | O integrador passa a contar só pesquisa `lugar` sobre o município e aplica a D12. É o único lote que pode diminuir a rede, e só depois da busca do lote 4. |
| 6 | P9 | Reescrita depois que a pesquisa de cada cidade estiver firme. |
| 7 | P13 | Lugar e foto em cidade de base firme; pedidos pela D14. |

## Riscos

- **A rede pode encolher no lote 5.** Contar pelo `tipo` e pela pertinência pode tirar cidades. A D12 aceita esse custo; o lote 4 procura o segundo trabalho antes.
- **O de-para do P6 apagar informação.** Nada sai sem ir para `sublinha`.
- **Listas automáticas tomadas como veredito.** As listas do P3 e do P5 dizem onde olhar. Todo veredito tem trecho lido (regra 1) e um em cada três passa por segundo agente (D10).
- **Choque com outro PR.** Antes de cada PR, puxar a `main`, rodar o integrador de novo e ler o que mudou no mesmo arquivo.

## Como conferir no ar

- Mandaguaçu, Astorga e Campina da Lagoa: o bloco "Para levar a turma" mostra uma pesquisa, ou o rótulo do tipo certo (P2).
- Uma cidade regional: uma explicação só, nas 3 línguas (P7).
- Painel da escola: 9 linhas no filtro (P6, D15).
- Código da capa: descrição dinâmica com separador de milhar e números que batem com a página Sobre (P11).
- Placar e `00-estado-atual.md` iguais ao `pnpm qualidade:check` (P1, P12).

## Registro de execução (15/12/2026 · PRs #104 a #125)

| Lote | Pontos | PRs | Resultado conferido |
|---|---|---|---|
| 1 | P2, P7, P11, P1 (1–3), P12 | `#104`–`#107` | 0 cidades com rótulo "Pesquisa para preparar a aula" sobre não-pesquisa; aviso único PT/EN/ES no segundo nível; metas dinâmicas com separador de milhar na capa; `conferir-qualidade.mjs` e `placar.md` sincronizados com guarda em CI. |
| 2 | P8, P6 (D15) | `#108`–`#109` | `Oeste do Paraná` movido para `porRecorte` (100% de `porCidade` na rede); 126 linhas livres unificadas nas 9 canônicas (`src/lib/linhasTematicas.ts`, `sublinha` preservada, campo legado `l` extinto). |
| 3 | P10a, P10b, P5a–c | `#110`–`#114` | 0 links `pronto` ruins (Lista 03); 0 links quebrados `404`/`410` em 2.584 URLs únicas; 490+ `escopo` classificados com revisão independente 1-em-3 (D10). |
| 4 | P3 (D13), P4a, P4b | `#115`–`#117` | Pertinência classificada com leitura ao vivo + D10 (`910 lugar`, `37 coleta`); revisão de 291 vínculos de cidades finas/02b + integração de `+87` estudos acadêmicos lidos ao vivo + IBGEs conferidos. |
| 5 | P1 (4), P3 (4–5), D12 | `#118`–`#119` | Regra Opção A + D13 imposta no integrador e em `tests/integridade.test.mjs`; `semEscopo = 0 / 0`; `pertinencia` em `referencias.csv`; D12 aplicada (`329` principais com `Antônio Olinto` promovida, `48` regionais, `4` saídas honestas → `22` em `sem-pesquisa-suficiente.csv`). |
| 6 | P9 (Lista 05), Lista 06 | `#120`–`#121` | `aberturasIbge`: **135 → 0 de 377 (0,0%)**; `resumosRepetidosLinhas`: **85 → 0**; ambos travados permanentemente em `tests/numeros.test.mjs`. |
| 7 | P13 + D14 rascunhos + Docs | `#122`–`#125` | Acessibilidade estruturada com portais oficiais **8 → 17** (0 placeholders); **+12** fotos Wikimedia Commons conferidas visualmente (**159 → 171** em **134** fichas); **+13** museus municipais Mapa26 no mapa (**322 → 335** lugares em **121** cidades); lotes de rascunhos D14 prontos em `trabalho/pedidos/` (0 envios); documentação sincronizada; `110/110` testes verdes. |
