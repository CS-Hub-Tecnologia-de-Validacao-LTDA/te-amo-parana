# 01 · Cobertura pelas pesquisas até as 399 cidades

Estado: **concluída em 15/12/2026** — Ondas 1 a 8 (2ª passada + 2º nível regional) integradas e mescladas via PRs #46, #67, #68, #69, #70, #71, #72 e #74.
- **Cobertura alcançada:** **381 de 399 municípios do Paraná (95,5%)**, superando a meta de 380: **357 cidades no nível principal** (`resumo.cidades`) e **24 cidades no segundo nível regional** (`resumo.cidadesRegionais`), totalizando após Higiene H6 e Unificação M4/M6b **1.882 referências distintas** (**1.490 pesquisas** e 392 outras fontes públicas) distribuídas em **2.116 vínculos obra×cidade** (`1.276` vínculos / `1.189` obras `pronto`).
- **Transparência dos 18 restantes:** os 18 municípios que não fecharam 2 trabalhos `pronto` com ao menos 1 não-IBGE após revisão independente 100% estão registrados em [dados/sem-pesquisa-suficiente.csv](dados/sem-pesquisa-suficiente.csv) para priorização na Frente 03 (rede de gente).
- **Relatórios das ondas:** gravados em `docs/planejamento/ondas/onda-2.md` a `onda-8.md`.

## Objetivo

Levar a rede de 145 para perto de 399 cidades, cada uma entrando pelo que já se pesquisou sobre ela: pelo menos dois trabalhos acadêmicos lidos e creditados e um texto curto de guia escolar. Lugar no mapa é um extra, nunca condição.

Nas palavras do Guilherme (14/12/2026): "Decida pelo que nos faz ser diferentes. Pesquisas? Então segue nessa. Mas eu quero cobrir praticamente todo o estado."

## Critério de pronto da frente

- Pelo menos 380 dos 399 municípios na rede, somando os dois níveis (`resumo.cidades` + `resumo.cidadesRegionais`), e a contagem de cada nível mostrada à parte no site.
- Cada cidade nova do nível principal tem 2 ou mais trabalhos com `s: "pronto"` sobre ela, e pelo menos um deles não é o histórico do IBGE. Cada cidade do segundo nível segue os critérios de [01b](01b-segundo-nivel.md).
- Cada cidade nova tem texto em `leituras-cidades.json`, citando a autoria das pesquisas.
- Os municípios que não fecharem estão listados num arquivo `dados/sem-pesquisa-suficiente.csv`, com o que foi tentado. Esses ficam para a frente 03 (rede de gente).

## Critério de entrada de uma cidade

Uma cidade entra quando, ao mesmo tempo:

1. tem 2 ou mais trabalhos `pronto` (o agente leu o resumo ou o texto e o objeto é o município, não só uma citação de passagem);
2. pelo menos um desses `pronto` não é o histórico do IBGE Cidades;
3. o texto da cidade usa só o que foi lido e cita a autoria;
4. o território turístico foi conferido na lista oficial (ver `dados/municipios-fora-da-rede.csv`, coluna `territorio_turistico_setu`);
5. nenhum item cai nos temas sensíveis da regra 7 como ponto no mapa.

Se faltar qualquer um, o mesmo agente tenta o [segundo nível](01b-segundo-nivel.md) na mesma tarefa. Se não fechar nenhum dos dois, a cidade vai para a lista de "sem pesquisa suficiente", com o motivo.

## As ondas

A lista completa, com região e território, está em [dados/municipios-fora-da-rede.csv](dados/municipios-fora-da-rede.csv) (coluna `onda_proposta`). A ordem vai do mais fácil (já há referências no acervo) ao mais difícil (nenhuma referência vista), e agrupa por região do IBGE para que cada agente trabalhe numa área contínua.

| Onda | Municípios | Como foram escolhidos | Rendimento esperado |
|---|---|---|---|
| 2 | 15 | As 12 cidades que ficaram curtas na onda 1, mais Santo Inácio, Céu Azul e Barracão, e os municípios com 2 ou mais referências já vistas | cerca de 10 |
| 3 | 63 | Exatamente 1 referência já vista no acervo | cerca de 40 |
| 4 | 42 | Nenhuma referência vista, região intermediária de Londrina | cerca de 25 |
| 5 | 51 | Nenhuma referência vista, região de Maringá | cerca de 30 |
| 6 | 59 | Nenhuma referência vista, região de Cascavel | cerca de 35 |
| 7 | 24 | Nenhuma referência vista, regiões de Guarapuava, Ponta Grossa e Curitiba | cerca de 15 |

O rendimento esperado vem da onda 1: de cerca de 50 municípios pesquisados, 37 fecharam. Municípios pequenos e sem universidade perto tendem a render menos; a partir da onda 4, conte com 55 a 65% de aproveitamento.

Ao fim das 7 ondas, a projeção é de 145 + cerca de 155 = 300 cidades. As 80 a 100 restantes pedem a frente 03 (pedir trabalhos a pesquisadores, NREs e prefeituras) e uma segunda passada com fontes mais lentas (ver passo 9).

**Isso fica abaixo de "praticamente todo o estado".** Por isso, em 14/12/2026, o Guilherme escolheu um **segundo nível**: o município que não fechar pelas pesquisas sobre ele mesmo entra pelas pesquisas da sua região, com aviso claro na página. As regras estão em [01b-segundo-nivel.md](01b-segundo-nivel.md). Com os dois níveis, a meta passa a ser página para os 399 municípios, cerca de 300 no nível principal (meta e datas em [decisoes.md](decisoes.md), D2).

### Ordem dentro de cada onda

Dentro de uma onda, pesquisar primeiro os municípios que estão no Mapa do Turismo Brasileiro (lista oficial, conferida na fonte com a data) e os que são sede de NRE. São os que professores e visitantes mais procuram.

### Onda 2 · 15 municípios

Ariranha do Ivaí, Atalaia, Barracão, Boa Esperança do Iguaçu, Céu Azul, Coronel Domingos Soares, Jussara, Nossa Senhora das Graças, Rancho Alegre, Rebouças, Rio Branco do Ivaí, Santo Inácio, Sengés, Teixeira Soares, Tupãssi.

Atenção a quatro casos já pesquisados em 14/12/2026:

- **Céu Azul e Barracão** já têm 2 trabalhos `pronto` cada e ficaram de fora só por falta de lugar com ponto confiável. Pelo critério novo, entram logo: basta reabrir os links e integrar.
- **Santo Inácio e Coronel Domingos Soares** não fecharam 2 trabalhos `pronto` próprios. Para eles, a onda 2 começa pelas fontes mais lentas do passo 9.

### Onda 3 · 63 municípios

Altamira do Paraná, Alto Paraíso, Alto Paraná, Antônio Olinto, Araruna, Astorga, Bom Sucesso, Bom Sucesso do Sul, Cambira, Campina da Lagoa, Campo do Tenente, Campo Magro, Cândido de Abreu, Cantagalo, Conselheiro Mairinck, Corumbataí do Sul, Diamante D'Oeste, Enéas Marques, Farol, Fernandes Pinheiro, Guairaçá, Guaraniaçu, Ipiranga, Itaguajé, Jaboti, Jataizinho, Joaquim Távora, Juranda, Mandaguaçu, Mariluz, Marumbi, Moreira Sales, Nova Aurora, Nova Cantu, Nova Tebas, Ortigueira, Perobal, Primeiro de Maio, Quatro Pontes, Quedas do Iguaçu, Rancho Alegre D'Oeste, Reserva, Reserva do Iguaçu, Ribeirão do Pinhal, Rio Bonito do Iguaçu, Rio Branco do Sul, Roncador, Sabáudia, Salgado Filho, Santa Amélia, Santa Isabel do Ivaí, Santo Antônio do Caiuá, São João, São João do Caiuá, São João do Triunfo, São José da Boa Vista, Sertanópolis, Tamboara, Tijucas do Sul, Tunas do Paraná, Tuneiras do Oeste, Turvo, Xambrê.

Cuidado: vários municípios desta onda têm terras indígenas, comunidades quilombolas, faxinais ou assentamentos. O agente confere na fonte e trata esses temas só como leitura (regra 7).

### Onda 4 · 42 municípios (região de Londrina)

Abatiá, Alvorada do Sul, Andirá, Barra do Jacaré, Borrazópolis, Cafeara, Califórnia, Centenário do Sul, Congonhinhas, Cruzmaltina, Faxinal, Florestópolis, Grandes Rios, Guapirama, Guaraci, Itambaracá, Jaguapitã, Japira, Jardim Alegre, Jundiaí do Sul, Kaloré, Leópolis, Lupionópolis, Marilândia do Sul, Mauá da Serra, Miraselva, Nova América da Colina, Nova Fátima, Nova Santa Bárbara, Novo Itacolomi, Pinhalão, Pitangueiras, Prado Ferreira, Quatiguá, Rio Bom, Salto do Itararé, Santa Cecília do Pavão, Santana do Itararé, Santo Antônio do Paraíso, São Sebastião da Amoreira, Sertaneja, Uraí.

Fontes fortes: repositório da UEL, UENP (Jacarezinho, Cornélio Procópio, Bandeirantes), anais de história regional do Norte Pioneiro.

### Onda 5 · 51 municípios (região de Maringá)

Alto Piquiri, Amaporã, Ângulo, Brasilândia do Sul, Cafezal do Sul, Cidade Gaúcha, Colorado, Cruzeiro do Sul, Douradina, Doutor Camargo, Esperança Nova, Floraí, Floresta, Flórida, Francisco Alves, Guaporema, Iguaraçu, Inajá, Indianópolis, Iporã, Iretama, Itambé, Itaúna do Sul, Ivaté, Ivatuba, Janiópolis, Japurá, Jardim Olinda, Lobato, Luiziana, Maria Helena, Mirador, Munhoz de Melo, Nova Esperança, Nova Olímpia, Ourizona, Paraíso do Norte, Paranacity, Paranapoema, Pérola, Planaltina do Paraná, Presidente Castelo Branco, Quinta do Sol, Santa Fé, Santa Inês, Santa Mônica, São Manoel do Paraná, Tapejara, Tapira, Terra Boa, Uniflor.

Fontes fortes: repositório da UEM, Unespar (Paranavaí, Campo Mourão), revistas da UEM (Diálogos, Boletim de Geografia).

### Onda 6 · 59 municípios (região de Cascavel)

Ampére, Anahy, Bela Vista da Caroba, Boa Vista da Aparecida, Bom Jesus do Sul, Braganey, Cafelândia, Campo Bonito, Capitão Leônidas Marques, Catanduvas, Chopinzinho, Corbélia, Diamante do Sul, Entre Rios do Oeste, Espigão Alto do Iguaçu, Flor da Serra do Sul, Formosa do Oeste, Honório Serpa, Ibema, Iguatu, Iracema do Oeste, Itapejara d'Oeste, Jesuítas, Lindoeste, Manfrinópolis, Mangueirinha, Mariópolis, Marmeleiro, Marquinho, Mercedes, Nova Esperança do Sudoeste, Nova Prata do Iguaçu, Nova Santa Rosa, Ouro Verde do Oeste, Pérola d'Oeste, Pinhal de São Bento, Planalto, Porto Barreiro, Pranchita, Ramilândia, Realeza, Renascença, Salto do Lontra, Santa Izabel do Oeste, Santa Lúcia, Santa Tereza do Oeste, Santa Terezinha de Itaipu, Santo Antônio do Sudoeste, São Jorge d'Oeste, São José das Palmeiras, São Pedro do Iguaçu, Saudade do Iguaçu, Serranópolis do Iguaçu, Sulina, Três Barras do Paraná, Vera Cruz do Oeste, Verê, Virmond, Vitorino.

Fontes fortes: Unioeste (tede.unioeste.br), UTFPR (Pato Branco, Francisco Beltrão), UFFS (Realeza, Laranjeiras do Sul). Cuidados: terras indígenas na região entram só como leitura (regra 7); a Revolta dos Posseiros de 1957 tem versões divergentes e pede o campo `cu`.

Cinco nomes não casaram com a lista oficial de territórios por grafia (Bela Vista da Caroba, Catanduvas, Espigão Alto do Iguaçu, Ibema, Pérola d'Oeste). O passo 2 resolve isso antes da onda.

### Onda 7 · 24 municípios (Guarapuava, Ponta Grossa e Curitiba)

Agudos do Sul, Boa Ventura de São Roque, Campina do Simão, Candói, Contenda, Cruz Machado, Doutor Ulysses, Foz do Jordão, Goioxim, Guamiranga, Imbaú, Inácio Martins, Itaperuçu, Laranjal, Mato Rico, Palmital, Paula Freitas, Paulo Frontin, Piên, Pinhão, Quitandinha, Rio Azul, Santa Maria do Oeste, Ventania.

Fontes fortes: Unicentro, UEPG, UFPR, IFPR. Cuidados: a região tem faxinais, comunidades quilombolas e terras indígenas (só leitura, regra 7) e muita memória de imigração contada por famílias; nesses casos, atribuir sempre a quem afirma (regra 5).

## Passos executáveis

Cada passo cabe numa tarefa de agente ou num PR.

0. **Base para escala.** A [frente 12](12-base-para-escala.md) vem antes da onda 3: dados com uma entrada por linha, pasta de trabalho versionada, testes-guarda e orçamento de busca. Sem ela, ondas em paralelo dão conflito e o trabalho dos agentes se perde quando o contêiner é reciclado.
1. **Versionar o integrador de ondas.** Hoje o script que junta a saída dos agentes aos dados do site vive fora do repositório (`gerar27.py`). Criar `scripts/onda/integrar.mjs` (Node, sem dependências novas) que faça o mesmo, com as checagens do [modelo de integração](modelos/integrar-onda.md). Critério: rodar o integrador sobre um caso de teste montado com 3 cidades da onda 1 gera os mesmos registros que estão na `main` (a saída original dos agentes da onda 1 ficou fora do repositório).
2. **Fechar os nomes e os territórios.** Corrigir a grafia dos 5 municípios que não casaram, resolver Nova Londrina (aparece em dois territórios) e gravar `src/data/territorios-oficiais.json` (originalmente em `dados/`, promovido na Higiene H8) com fonte e data de leitura. Critério: os 399 municípios têm exatamente um território.
3. **Definir o eixo de cada município fora da rede.** Regra: o eixo da maioria das cidades da rede no mesmo território turístico; em empate, o eixo da cidade da rede mais próxima. Gravar na coluna `eixo_proposto` do CSV e revisar à mão os casos de fronteira (Sudoeste entre os eixos 4 e 6, Noroeste entre 5 e 8). Critério: nenhum município sem eixo.
4. **Montar a entrada da onda.** Para a onda N, gerar `trabalho/ondas/onda-N/entrada_<grupo>.json` com 8 a 12 municípios por grupo, agrupados por região imediata do IBGE. Cada município leva: nome, eixo, prefixo de id, região imediata, território, títulos já vistos no acervo (como pista, não como fato).
5. **Rodar os agentes de pesquisa.** Um agente por grupo, com o [brief da onda](modelos/brief-onda.md) e o arquivo [regras.md](regras.md) inteiro. Os agentes só leem: WebSearch e WebFetch, nada de navegador. Saída em `trabalho/ondas/onda-N/agents/<grupo>.json`, gravada cidade a cidade.
6. **Revisar a saída.** Um segundo agente, sem ver o raciocínio do primeiro, abre de novo 1 em cada 3 links `pronto` e confere autoria, ano, título e se o objeto é mesmo o município. Qualquer divergência rebaixa o item para `conferir`. Critério: a amostra tem zero divergências de autoria ou de município, ou a onda inteira é revisada. Limite de erro: se mais de 1 item em 20 da amostra tiver erro de ano ou título, revisar o grupo inteiro daquele agente; erro de autoria ou de município em qualquer item da amostra revisa a onda toda.
7. **Integrar e testar.** Rodar `scripts/onda/integrar.mjs`, ajustar só as constantes de contagem nos testes, rodar `node --test tests/*.test.mjs`. Critério: os testes locais passam (os 7 que pedem build passam no CI).
8. **PR, mesclar e conferir no ar.** PR com o [checklist](modelos/checklist-pr.md). Depois de mesclar: abrir 3 páginas `/cidade/<slug>/` novas com `?v=`, conferir "O que as pesquisas contam", os trabalhos com link, e o número de cidades em `/escola/`. Escrever o [relatório da onda](modelos/relatorio-onda.md).
9. **Segunda passada nos que não fecharam.** Para cada município da lista "sem pesquisa suficiente", tentar fontes mais lentas: anais de eventos regionais (ANPUH-PR, Encontro de Geografia), TCCs de especialização com PDF aberto, livros municipais de história com ISBN, planos diretores e inventários do patrimônio da Secretaria da Cultura. Sobe para `pronto` só o que for lido inteiro e tratar do município.
10. **Mapa depois.** Para cada cidade nova, procurar 0 a 2 lugares públicos com fonte e ponto confiável no OpenStreetMap (regra 6). Lugar entra num PR separado do da onda, para não atrasar a cobertura.

## Ritmo sugerido

- Uma onda por semana, de terça a sexta: entrada na terça, agentes na quarta, revisão na quinta, PR na sexta.
- A revisão diária do site (rotina já existente) cuida dos erros que aparecerem depois.
- A pesquisa das ondas 2 e 3 pode correr ao mesmo tempo, se houver agentes suficientes e a frente 12 estiver pronta; a integração entra sempre em fila, um PR por arquivo de dados (regra 20). A partir da onda 4, uma onda de cada vez, porque o rendimento cai e a revisão pesa mais.

## Riscos

- **Homônimos e nomes parecidos** (Rondon e Marechal Cândido Rondon, Pérola e Pérola d'Oeste, Santa Fé e "Santa Fé" em outros estados). Mitigação: o agente confirma o estado e o município no texto do trabalho, não no título.
- **Trabalho que cita o município de passagem.** Mitigação: o passo 6 rebaixa para `complementar`.
- **Texto que repete o IBGE.** Mitigação: o integrador recusa cidade cujos `pronto` sejam só do IBGE.
- **Temas sensíveis** (terras indígenas, quilombos, conflitos agrários). Mitigação: regra 7 e campo `cu` com o cuidado para o professor.
- **Tamanho dos arquivos de dados.** `eixos-escola.json` cresce a cada onda. Se passar de 2 MB, dividir por eixo antes da onda 5 (ver frente 10).
- **Conflito entre ondas.** Os maiores arquivos de dados são uma linha só. Mitigação: frente 12, passos 1, 2 e 5.
- **Cota de busca acaba no meio da onda.** Aconteceu em 14/12/2026. Mitigação: frente 12, passo 8; grupos menores (8 municípios) a partir da onda 4.
- **Erro descoberto depois de mesclar.** Mitigação: reverter o PR inteiro da onda (frente 12, passo 9) e refazer.
- **Número de cidades desatualizado** na página inicial, na imagem de compartilhamento e nos textos fixos. Mitigação: o checklist do PR confere todos os lugares que mostram contagem.
- **Rendimento baixo a partir da onda 4.** Aceitar e registrar; a frente 03 cobre o resto.

## Dependências

- Frente 12 e passos 1 a 3 antes da onda 3. A pesquisa da onda 2 pode rodar com o processo atual; o PR de integração da onda 2 e o PR de formatação de dados da frente 12 (passo 1) não ficam abertos ao mesmo tempo, porque mexem nos mesmos arquivos (regra 20).
- O PR de código do segundo nível ([01b](01b-segundo-nivel.md), passo 1) antes da primeira cidade regional; a decisão D2 (meta e datas) antes da onda 5.
- Frente 02 roda em paralelo nas cidades que já entraram.
- Frente 03 recebe a lista final de "sem pesquisa suficiente".

## Como conferir no ar

- `https://ncs.org.br/te-amo-parana/escola/?v=<data>`: o número de cidades bate com `resumo.cidades`.
- `https://ncs.org.br/te-amo-parana/cidade/<slug>/?v=<data>` de 3 cidades novas por onda.
- "Minha cidade" com o código IBGE de uma cidade nova mostra o link "Referências sobre …".
