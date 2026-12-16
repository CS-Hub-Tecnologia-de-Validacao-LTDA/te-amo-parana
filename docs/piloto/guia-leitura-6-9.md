# Guia de escrita · Leituras escolares para o 6º ao 9º ano

Versão de 16/12/2026 (Plano 18, bloco P18.3). Este guia padroniza a reescrita das leituras de cidade (`src/data/leituras-cidades.json`) para estudantes do 6º ao 9º ano do Ensino Fundamental, preservando o texto anterior no campo opcional `leituraAprofundada` ("Para professores e ensino médio").

## Regras objetivas de redação

1. **Média de até 20 palavras por frase (meta prática: 14 a 18).** Cada frase apresenta uma ideia principal, sem acumular três ou quatro orações subordinadas. Evite abreviações com ponto seguido de espaço (`p. `, `v. `, `Dr. `) para não quebrar a contagem de frases.
2. **Termo técnico explicado na mesma frase.** Conceitos como *tombamento*, *sedimentos*, *falhas geológicas*, *assoreamento*, *manejo*, *emancipação*, *posseiros* ou *especulação imobiliária* devem vir acompanhados de explicação curta na própria frase — ou substituídos por expressão direta quando o termo não for essencial.
3. **Pergunta norteadora com até 25 palavras (meta prática: 15 a 23).** Deve terminar com `?`, preservar o sentido pedagógico e caber no quadro de uma aula de 50 minutos sem acumular subperguntas.
4. **Nenhuma afirmação sem ficha.** Toda frase nova da leitura precisa corresponder a uma ficha real e publicável da cidade em `src/data/eixos-escola.json`, registrada no mapa de rastreamento (`trabalho/qualidade/<data>/mapa-frases-p18-3.csv`: `cidade,frase,url_ficha`). Não é permitido acrescentar datas, números, interpretações ou fatos ausentes da ficha.
5. **Abertura pela pesquisa, nunca pelo IBGE.** A primeira frase vem sempre de uma pesquisa sobre o município; o histórico do IBGE entra no fechamento, quando houver.
6. **Preservação integral em `leituraAprofundada`.** Ao reescrever uma cidade para o 6º–9º ano, o texto original vai inteiro para `leituraAprofundada`, exibido na página da cidade como seção recolhível **"Para professores e ensino médio"** (PT), **"For teachers and high school"** (EN) e **"Para docentes y enseñanza media"** (ES). Em cidades ainda sem reescrita, `leituraAprofundada` fica ausente e a página não muda.
7. **Cuidados editoriais permanentes.** Não adivinhar gênero de autoria (preferir "o estudo", "a pesquisa", "o trabalho" ou o sobrenome — Regra 11); não usar jargão de processo interno (Regra 9); evitar termos bloqueados pela Regra 8.

## Exemplos reais de antes e depois (tirados do próprio site)

### Exemplo 1 · Faxinal (38,0 → 16,3 palavras por frase)

**Antes (3 frases, média 38,0 palavras/frase — preservado em `leituraAprofundada`):**

> A pesquisa de Candelari (2015), na linha Natureza, águas, geopatrimônio e clima, analisa os depósitos sedimentares e a dinâmica da planície alveolar no curso inferior do rio Bufadeira, em Faxinal, relacionando-os às rochas e às estruturas tectônicas da bacia hidrográfica. Em complemento, a dissertação de Sanches (2019), na linha Sabores, saberes e Indicações Geográficas, cruza dados de relevo, solos, hidrografia e uso da terra com consultas a loteadoras e proprietários para mostrar como as unidades de paisagem influenciam a valorização dos imóveis rurais no município. Lidas em conjunto, as duas pesquisas evidenciam que o relevo, os solos férteis e os rios de Faxinal moldam diretamente a ocupação rural e o valor produtivo da terra.

**Depois (6 frases, média 16,3 palavras/frase — cada frase ligada à ficha correspondente):**

> Em Faxinal, o estudo de Candelari analisa os sedimentos, partículas trazidas pela água, na planície do rio Bufadeira. O trabalho mostra que falhas, fraturas norte-sul nas rochas, favorecem o escoamento contínuo desse rio. Já a dissertação de Sanches investiga como relevo, solos e rios influenciam a valorização das propriedades rurais. O estudo combina trabalho de campo e uso da terra com consultas a loteadoras e proprietários locais. Segundo o IBGE, o povoado surgiu em terras roxas férteis cobertas por florestas, atraindo colonizadores desde 1920. Em 1926, um decreto estadual criou o Distrito Policial de Faxinal de São Sebastião.

**O que melhorou:** termos técnicos (*sedimentos*, *falhas*) explicados na mesma frase; saída de nomes internos de linha temática; frases diretas, todas sustentadas 1:1 pelas fichas de Candelari, Sanches e IBGE.

---

### Exemplo 2 · Ibiporã (35,0 → 16,3 palavras por frase)

**Antes (3 frases, média 35,0 palavras/frase — preservado em `leituraAprofundada`):**

> Segundo Jaime dos Santos Kaster, Ibiporã cresceu ao redor da estação ferroviária inaugurada em 1936 e foi traçada por Alexandre Gutierrez Beltrão, apontado por parentes como fundador em vez de seu irmão Francisco. O prédio de alvenaria da estação, tombado pelo Estado em 2001, tornou-se o Museu do Café, que segundo Alini Nunes de Oliveira integra a Rota do Café com o Centro do Artesanato. Já o estudo de Larissa Crisstina Figueiredo Ramiro e coautores analisa o Parque Estadual de Ibiporã, de cerca de 74 ha, e aponta o avanço da soja e da área urbana em sua zona de amortecimento entre 1985 e 2022.

**Depois (7 frases, média 16,3 palavras/frase):**

> Segundo o estudo de Kaster, Ibiporã cresceu ao redor da estação ferroviária inaugurada em 1936. No projeto Contos e Causos, a estação foi o lugar mais lembrado pelos pioneiros. O prédio seguinte foi tombado, recebendo proteção do Estado em 2001, e reabriu como Museu do Café. Na tese de Oliveira, o Museu do Café integra a Rota do Café com o Centro do Artesanato. O trabalho de Ramiro e equipe analisa o Parque Estadual de Ibiporã, de cerca de 74 hectares. Em volta do parque, a soja passou de cerca de 1,79% em 1985 para 28,96% em 2022. Nesse entorno, a floresta subiu para 23,7%, mas o estudo alerta para o avanço da cidade.

**O que melhorou:** *tombado* explicado na própria frase ("recebendo proteção do Estado"); *zona de amortecimento* traduzida para "em volta do parque" / "nesse entorno"; números exatos preservados sem acrescentar fatos fora das fichas.

---

### Exemplo 3 · Perguntas norteadoras (até 25 palavras, sem mudar o sentido)

| Cidade | Antes (> 25 palavras) | Depois (≤ 25 palavras) |
|---|---|---|
| **Mercedes** | Como Mercedes passou das dinâmicas migrantes das plantações de hortelã nos anos 1960 para os atuais desafios de conservação da microbacia Sanga Mineira e de valorização da feira da agricultura familiar? *(31 pal.)* | Como Mercedes passou da migração nas plantações de hortelã dos anos 1960 à conservação da Sanga Mineira e à feira da agricultura familiar? *(22 pal.)* |
| **Mirador** | Qual é a relação entre as características do solo arenoso e do clima de Mirador, observadas nas pesquisas sobre cana-de-açúcar, e a conservação das áreas florestais do município? *(27 pal.)* | Como o solo arenoso e o clima de Mirador, nas pesquisas sobre cana-de-açúcar, se relacionam com a conservação das áreas florestais? *(20 pal.)* |

## Conferência automatizada

A conferência de qualidade (`node scripts/conferir-qualidade.mjs`) mede separadamente:

- a média e a mediana de palavras por frase das **cidades candidatas ao piloto** vs. o **restante da rede**;
- a contagem de **perguntas acima de 25 palavras** (meta: `0`);
- a contagem de cidades com `leituraAprofundada` preenchida.

Nos testes do repositório (`tests/regras.test.mjs`), há bloqueio permanente se qualquer candidata exceder 20 palavras por frase, se qualquer cidade tiver pergunta acima de 25 palavras, se uma leitura reescrita ficar sem `leituraAprofundada` ou se alguma frase nova ficar sem ficha correspondente no mapa `mapa-frases-p18-3.csv`.
