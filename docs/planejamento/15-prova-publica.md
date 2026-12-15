# Plano 15: prova pública

Versão de 15/12/2026. Escrito depois da análise de escopo amplo pedida pelo Guilherme ("Faça uma analise com escopo mais amplo com vistas ao nosso objetivo de ser referência nacional") e das três escolhas dele nessa noite. A execução está em [15-execucao/README.md](15-execucao/README.md).

## Por que este plano existe

O objetivo é o Te Amo Paraná ser referência nacional. Volume já não é o que falta: 377 dos 399 municípios têm página, 1.604 pesquisas estão ligadas às cidades, há dados abertos, três idiomas e Libras. Numa busca limitada em 15/12/2026, nenhum projeto brasileiro apareceu ligando os municípios de um estado inteiro às pesquisas sobre cada um, com crédito, para uso em sala de aula. O Atlas Socioeconômico do RS sai em PDF e não traz dados por obra; o ICMS Patrimônio de Minas é feito para a gestão pública.

O que falta é prova. Hoje ninguém de fora consegue citar o site, conferir como foi feito ou ver que escola usa. Referência é o que outros citam e usam, e para isso o projeto precisa mostrar em público que os dados são confiáveis.

## O diagnóstico, sem atenuar

1. **Crédito errado já aconteceu.** Na conferência do plano 14, uma obra estava creditada a um órgão (EMBRAPA) no lugar das pessoas que a escreveram. Um erro assim, num site que quer ser citado, custa mais do que dez cidades a menos.
2. **Agente confere agente.** Todas as conferências até aqui (D10, 1 em 3) foram feitas por agentes. Nenhuma ficha foi lida por gente.
3. **A mesma conta abre e mescla.** Os PRs do Gemini saem da mesma conta do GitHub do Guilherme. Nenhuma guarda do CI consegue provar quem leu o quê; só consegue provar que a leitura foi registrada.
4. **O ritmo é maior que a conferência.** 16 PRs mesclados em pouco mais de duas horas em 15/12. Velocidade sem amostra lida multiplica o erro do item 1.
5. **Não há como citar.** Sem página "como citar", sem versão datada, sem DOI, sem metodologia publicada em forma de artigo.
6. **Não há prova de uso.** O contador agregado mede visitas, não aula. Nenhum professor aparece usando o site.
7. **Não há parceria formal.** A D11 (termo Simprax–NCS) está em formalização e trava qualquer conversa com SETU, NREs e prefeituras.
8. **Dependência de uma pessoa.** Toda decisão e todo contato passam pelo Guilherme.
9. **Fontes que recusam acesso.** Oasisbr e alguns repositórios bloqueiam leitura automática. Uma obra que não foi lida na fonte não pode ser dada como conferida.
10. **Licenças mistas.** Obras com restrição de uso (`nc`) convivem com o pacote CC BY 4.0. Se uma delas vazar para o pacote como se fosse livre, o projeto erra em público.
11. **Uso de IA.** Revistas e repositórios pedem que o uso de IA seja declarado. O artigo e a página de metodologia precisam dizer como os agentes trabalharam e como foram conferidos.

## Retificação de 15/12/2026, noite

O Guilherme pediu para ver se o Norte ainda se sustenta depois do que entrou à tarde ("Dá uma olhada lá para ver se o norte que você colocou ainda se sustenta, ou se é necessário retificar"). Entraram o lote L5 (#150, 5 de 5 `confere`), a resposta do museu de Castro (#151) e as sublinhas dos eixos 5 a 9 (#153 a #156). A medição na main dá 377 cidades, 2.239 vínculos, 35 cidades finas e 7 links ruins.

O Norte se mantém: prova antes de crescer, portão antes de mesclar, leitura humana no fim. O que muda é a ordem. A leitura da T4.5 (#152) achou o primeiro erro sistemático do acervo:

12. **Coautores omitidos.** Três de quatro artigos lidos na fonte nessa leitura tinham coautores que o `cr` e a leitura da cidade não nomeiam (Leópolis, dois artigos; Sertaneja, um). O padrão sugere que a coleta guardou só o primeiro autor. No acervo, 523 obras têm link de periódico e 216 delas trazem uma só pessoa no crédito. Nem todas estão erradas, mas nenhuma pode ser dada como conferida até ser lida.

Consequência: a frente nova T15.17 (coautoria completa) passa à frente dos lotes L6 a L9 e T4.6 a T4.9. Gerar lote novo com o mesmo defeito só aumenta a errata. A regra 4 e o modelo da leitura passam a dizer "todas as pessoas autoras".

## As escolhas do Guilherme em 15/12/2026

| Decisão | Escolha | Nas palavras dele |
|---|---|---|
| D16 | Ângulo e Nova Fátima ficam regionais até que as pesquisas delas sejam lidas na fonte; se a pertinência "lugar" se confirmar, sobem pela regra | "Siga nessa toada e entregue o plano brutal" |
| D17 | Antes de mesclar cada lote, o Claude lê 5 fichas sorteadas na fonte; a leitura humana (Prof. Eliane) fica para o fim, com tudo montado | "tira esse negócio da leitura humana aí, coloca uma leitura sua mesmo... eu só vou passar para leitura humana depois que a gente já tiver tudo montado" |
| D18 | Credibilidade começa pela prova (como citar, versão datada, metadados de DOI, metodologia), não pela parceria | "Pode tocar, até fazer como citar, tudo, vamos fazer tudo" |

## Frentes

| Frente | O que entrega | Depende de |
|---|---|---|
| P1 | Portão de leitura: regra 25, formato da leitura, guarda no CI e amostra retroativa dos lotes L1 a L4 | nada |
| P2 | Prova pública: página "como citar", `CITATION.cff`, metadados de DOI prontos, versão datada dos dados, dicionário de dados, página de erratas | nada |
| P3 | Fechar o plano 14 sob o portão: lotes L5 a L9 da F2, F3 restante, F4 das cidades novas, F5 e F6 | P1 |
| P4 | Rascunho do artigo de metodologia, com os números da medição e as taxas de concordância do portão | P1, P2 |
| P5 | Pacote para a leitura humana final (amostra estratificada e roteiro), pronto para o Guilherme levar à Prof. Eliane | P3, P4 |
| P6 | Piloto em escola: roteiro de aula e ficha de observação sem dados de estudantes (modo A); modo B só com parecer de ética | P2, D20 |
| P7 | Programa Turismo na Escola (SETU), IGRs e NREs | D11, P5 |

### P1. Portão de leitura

- Regra 25 em [regras.md](regras.md). Vale para os lotes L5 a L9 (T2.6 a T2.10) e para as leituras F4 desses lotes (T4.5 a T4.9). Também vale para qualquer PR que acrescente pesquisa a cidade.
- Quem lê é o Claude, numa sessão diferente da que gerou o lote. O sorteio é de 5 fichas novas do lote, com semente registrada para que qualquer pessoa refaça.
- Cada ficha é aberta na fonte (repositório da universidade, revista, biblioteca digital). Confere-se: o link abre a obra certa; autoria igual à da fonte, pessoas e não órgão quando a obra tem autores; ano; instituição; pertinência (`lugar`, `regiao` ou `tema`); o resumo (`tx`) diz o que a obra diz; a leitura da cidade não afirma nada que as fontes não sustentem.
- Veredito por ficha: `confere`, `corrigir` ou `retirar`. Um `corrigir` ou `retirar` trava o lote até a correção entrar no mesmo PR e a ficha ser lida de novo. Dois ou mais erros no mesmo lote: o lote inteiro volta para revisão, não só as fichas sorteadas.
- Fonte que recusa acesso: a ficha é substituída por outra do sorteio (próximo número da semente) e o bloqueio fica registrado. Ficha não lida não conta como lida.
- Registro em `trabalho/qualidade/<data>/leitura-claude-<tarefa>.csv`, formato em [modelos/leitura-claude.md](modelos/leitura-claude.md).
- Guarda no CI (`.github/workflows/leitura-claude.yml`): PR cujo título traz T2.6 a T2.10 ou T4.5 a T4.9 só passa com o arquivo de leitura da tarefa, 5 linhas com veredito `confere`. Limite honesto: a guarda prova que a leitura foi registrada, não quem leu. Por isso a leitura humana final (P5) continua necessária.
- Retroativo: 20 fichas sorteadas dos lotes L1 a L4, já no ar, lidas da mesma forma. Erro achado vira correção por PR e entra na contagem do artigo.

### P2. Prova pública

- **Como citar** (`/como-citar/`): referência do site e do conjunto de dados em ABNT e APA, com a versão e a data; como citar uma ficha; lembrete de que a obra original deve ser citada pelos seus autores.
- **`CITATION.cff`** na raiz do repositório, lido pelo GitHub e pelo Zenodo.
- **`.zenodo.json`** com título, descrição, licença, palavras-chave e idioma. Fica pronto e parado: criar conta no Zenodo, ligar o repositório e publicar o DOI é passo do Guilherme (ver D19).
- **Versão datada:** a edição dos dados ganha número (`2026.12`) e data fixa em `src/data/edicao.json`. O pacote `/dados/` passa a dizer a edição; cada nova edição entra no histórico. A data do build continua existindo, mas não é a versão.
- **Dicionário de dados** (`/dados/dicionario.md` e na página de dados): cada coluna dos CSVs, o que significa e de onde vem.
- **Erratas** (`/errata/`): toda correção de crédito, autoria ou pertinência feita depois da publicação, com data. Começa com as correções já conhecidas do plano 14.
- **Metodologia:** a seção "Realização e metodologia" de `/sobre/` passa a apontar para o rascunho do artigo quando ele estiver pronto e descreve, em linguagem de escola, como os dados foram reunidos e conferidos, incluindo o uso de agentes de IA.
- **Licenças:** conferir que nenhuma obra `nc` sai no pacote como CC BY sem a marca de restrição. Teste no CI.

### P3. Fechar o plano 14 sob o portão

Tudo o que o [14-execucao/README.md](14-execucao/README.md) lista em aberto continua valendo, com uma diferença: L5 a L9 e T4.5 a T4.9 só mesclam com a leitura da regra 25. A ordem de lá não muda.

### P4. Artigo de metodologia

Rascunho em `docs/artigo/`. Estrutura de artigo de periódico de Educação ou Geografia: problema, trabalhos relacionados, método (critério de entrada, níveis, pertinência, conferência por agentes e pelo portão, leitura humana), resultados (cobertura, distribuição de pesquisas, taxas de concordância), limitações (as do diagnóstico acima) e declaração de uso de IA. A autoria é do Guilherme e de quem ele convidar (D19). O texto não diz que a Prof. Eliane leu nada antes que ela leia.

### P5. Leitura humana final

Quando P3 e P4 estiverem prontos: amostra estratificada (por nível, por eixo e por tipo de fonte) de cerca de 60 fichas, com roteiro curto e planilha de veredito igual à da regra 25, para que a concordância entre o Claude e a leitura humana possa ser medida. O convite à Prof. Eliane é do Guilherme (regra 17).

### P6. Piloto em escola

- **Modo A, sem dados de estudantes:** roteiro de uma aula de 50 minutos usando a página da cidade e uma pesquisa; ficha de observação do professor (o que funcionou, onde travou). Pode rodar nas turmas do próprio Guilherme.
- **Modo B, com dados para o artigo:** questionário, produções ou fala de estudantes exigem parecer de comitê de ética (Plataforma Brasil), termo de consentimento dos responsáveis e assentimento dos estudantes menores (D20). Sem isso, nenhum dado de estudante entra em lugar nenhum.

### P7. SETU e redes

Só depois da D11 e da leitura humana. O material de [notas/turismo-na-escola.md](notas/turismo-na-escola.md) e os rascunhos de `trabalho/pedidos/` continuam como rascunho. Todo contato é do Guilherme.

## O que fica fora

- Crescer em número de cidades por iniciativa própria.
- Afirmar parceria, aval ou uso por escola, NRE ou órgão que não existam (regra 12).
- Publicar em serviço externo, criar conta ou pedir DOI (passo do Guilherme).
- Contatar a Prof. Eliane, prefeituras, NREs, SETU ou autores (regra 17).
- Afrouxar teste ou instalar dependência (regra 14).

## Critério de pronto do plano 15

- Todos os lotes L5 a L9 e T4.5 a T4.9 mesclados com leitura registrada e 5 de 5 `confere`.
- 20 fichas retroativas lidas, erros corrigidos e listados na errata.
- `/como-citar/`, `/errata/`, `CITATION.cff`, `.zenodo.json`, `edicao.json` e dicionário no ar e no repositório.
- Rascunho do artigo com números da medição do dia em que for fechado.
- Pacote da leitura humana pronto.
- O que depende do Guilherme listado em [decisoes.md](decisoes.md), sem nenhuma decisão tomada no lugar dele.
