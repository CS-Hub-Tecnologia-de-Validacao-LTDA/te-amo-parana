# 14. Profundidade e prova

Versão de 15/12/2026. Plano seguinte ao [13c](13c-plano-avaliacao-15-12.md), escrito depois que os lotes 1 a 7 dele foram executados (PRs #104 a #124). O rumo geral está no [Norte](../NORTE.md); este arquivo diz o que vem agora e por quê. **Para executar, comece por [14-execucao/README.md](14-execucao/README.md)**, com escopo, ordem, quadro de tarefas e o pronto de cada PR.

## Onde estamos (medição de 15/12/2026, main `ac77177`, `pnpm qualidade:check`)

O 13c fechou o que era de estrutura: tipo nas contagens, pertinência (D13), escopo de todos os prontos, 9 linhas temáticas (D15), aviso regional único, recorte Oeste à parte, números da capa lidos dos dados, leituras sem abrir pelo IBGE, resumos sem repetição e links prontos sem erro.

| Medida | Antes do 13c | Agora |
|---|---:|---:|
| Cidades na rede | 381 (357 principais + 24 regionais) | **377** (329 + 48) |
| Fora da rede, com motivo registrado | 18 | **22** (`dados/sem-pesquisa-suficiente.csv`) |
| Principais com 2 ou mais pesquisas próprias (`escopo: municipio`, `pertinencia: lugar`) | não medido | **242** de 329 |
| Principais que se sustentam em 1 pesquisa própria e o IBGE | não medido | **87** |
| Pesquisas `pronto` sem `pertinencia` | campo não existia | **37** |
| `pronto` com `escopo: municipio` que não citam o município no crédito ou título (Lista 02b) | 84 | **143** |
| Leituras que abrem pelo IBGE | 155 | **0** |
| Links ruins em trabalhos `pronto` | 6 | **0** |
| `patrimonio-fe`: vínculos / sem `sublinha` | — | 728 / 577 |
| Cidades sem lugar no mapa | 273 | **256** |

## O que a medição e a conferência mostram

1. **A cobertura chegou perto do teto honesto.** 377 de 399, com as 22 restantes listadas e o motivo de cada uma. Daqui em diante, crescer em número de cidades rende pouco; o ganho está em cada cidade dizer mais e com mais prova.
2. **Um quarto das cidades principais está no mínimo.** 87 de 329 entram com uma pesquisa própria mais o IBGE. Isso cumpre a regra (2 prontos, 1 que não é IBGE), mas a página dessas cidades depende de um único trabalho, muitas vezes técnico. Exemplos: Faxinal (geomorfologia de uma planície de rio), Pinhalão (modelo de SIG municipal), Janiópolis (bacia do rio Riozinho).
3. **A reescrita das leituras (P9) trocou a ordem, não o conteúdo.** Nas 3 sorteadas, o texto novo abre pela pesquisa e põe o IBGE depois, com as mesmas informações. Está certo e honesto, mas não aprofunda. Aprofundar exige outra pesquisa lida.
4. **As pesquisas novas conferidas batem com a fonte.** Das 43 segundas pesquisas do P4b, 2 sorteadas foram abertas no repositório de origem (Barbosa Ferraz, Unespar 2024; Rebouças, UEPG 2025): autor, título, ano e município conferem.
5. **A Lista 02b cresceu.** Classificar o escopo dos 490 aumentou de 84 para 143 os prontos marcados como do município sem citar o município no crédito ou no título. Pode ser só o título que não diz o nome; precisa ser lido.
6. **Falta rastro nos PRs.** Os PRs #118 e #119, que mudaram o nível de cidades e tiraram 4 da rede, têm como descrição só um caminho de arquivo local. Quem ler o histórico não sabe o que mudou nem como foi conferido.

## O próximo Norte em uma linha

Parar de crescer em número e fazer cada página provar o que diz: toda cidade principal com pelo menos 2 pesquisas próprias lidas, todo PR com o rastro do que mudou e de como foi conferido.

## Frentes, em ordem

### F1. Rastro de cada mudança (primeiro, porque protege o resto)

**Passos.**
1. Regra 24 (ver [regras.md](regras.md)): todo PR que mexe em `src/data/` traz na descrição o que mudou, os números antes e depois, como foi conferido e o que ficou de fora.
2. Completar por comentário a descrição dos PRs #118 e #119 com essas quatro partes, a partir de `trabalho/qualidade/consequencias.csv` e dos commits.
3. Conferência independente de 1 em cada 3 (D10) também para o que o 13c gerou em lote: as 43 pesquisas do P4b, a pertinência do P3 e os 22 que saíram ou desceram de nível. Resultado gravado em `trabalho/qualidade/`.

**Pronto quando.** Os PRs #118 e #119 têm descrição legível; a amostra de 1 em 3 está gravada, com o que deu certo e o que foi corrigido.

### F2. Segunda pesquisa para as 87 cidades no mínimo

**Passos.**
1. `conferir-qualidade` passa a medir "principais com 2 ou mais pesquisas próprias (`municipio`, `lugar`)" e lista as que têm 1, com a linha temática da única pesquisa.
2. Busca em lotes de 8 a 12 cidades (D10), pelas mesmas fontes do P4 (BDTD, repositórios da UEL, UEM, UEPG, Unioeste, Unicentro, Unespar, UTFPR, UFPR e revistas do estado), dando preferência a uma linha diferente da que a cidade já tem.
3. Pesquisa achada entra só lida, com `pertinencia: lugar` e o trecho que prova que fala da cidade.
4. Cidade que não achar a segunda pesquisa continua principal (a regra não muda), e fica registrada como "base mínima" na lista, para a próxima busca.

**Pronto quando.** O número de principais com 2 ou mais pesquisas próprias sobe a cada lote e é lido da medição, nunca escrito à mão.

**Não muda.** A regra de entrada (01b) continua: 2 prontos, 1 que não é IBGE. Subir a régua para 2 pesquisas próprias mudaria quem está na rede e é decisão do Guilherme; este plano só mede e procura.

### F3. Fechar a classificação do que já está no acervo

**Passos.**
1. Ler as 37 pesquisas sem `pertinencia` com as 3 perguntas do P3 (13c).
2. Ler os 143 da Lista 02b: se o trabalho é do município, registrar o trecho que mostra isso; se não é, corrigir o `escopo`.
3. Dar `sublinha` aos 577 vínculos de `patrimonio-fe` que não têm, como pede a D15. Se uma sublinha passar de 50 prontos em 30 cidades, ela vira candidata a linha própria, com nova decisão registrada.

**Pronto quando.** 0 pesquisa sem `pertinencia`; a Lista 02b só com casos lidos e explicados; `patrimonio-fe` sem `sublinha` em queda a cada lote.

### F4. Leituras que contam a cidade pelas pesquisas

**Passos.**
1. Depois da F2, reescrever as leituras das cidades que ganharam pesquisa nova, para que o texto cruze as pesquisas entre si (o que cada uma mostra da cidade), e não apenas as enfileire.
2. Critério de leitura boa: abre por uma pesquisa, cita pelo menos 2 trabalhos lidos quando existirem, diz de que linha temática cada um fala e termina com uma pergunta para a turma. Nada sem fonte.

**Pronto quando.** As leituras reescritas cumprem o critério, conferido em 1 de cada 3.

### F5. As 22 fora da rede

**Passos.** Uma busca nova por cidade, com as fontes da F2. Cidade que fechar o critério entra pelo integrador; a que não fechar segue no arquivo, com a data da busca.

**Pronto quando.** Cada uma das 22 tem a busca de dezembro registrada.

### F6. Extras: mapa, fotos e acessibilidade

O P13 do 13c continua como extra, em PR separado e só com fonte (Norte, item 4): 256 cidades sem lugar no mapa, fotos abertas conferidas e fichas de acessibilidade por portal oficial. Entra depois das frentes acima.

## O que continua com o Guilherme

- D11: o termo Simprax–NCS.
- D14: quem recebe os pedidos de fotos, acessibilidade e segunda pesquisa, e quando.
- Subir a régua de entrada para 2 pesquisas próprias, se um dia ele quiser (ver F2).
- Qualquer envio externo (regra 17).
