# Regras inegociáveis para quem executa

Valem para pessoas e agentes, em todas as frentes. Um agente deve receber este arquivo inteiro no brief.

## Verdade e fontes

1. **"Fake é inadmissível"** (Guilherme). Só entra no site o que foi lido numa página aberta na própria tarefa. Memória, palpite e trecho de resultado de busca não contam.
2. Horário, preço, telefone, acessibilidade, ano, tombamento ou número só com fonte oficial lida. Sem fonte, escreva "Confirmar … com a prefeitura antes de ir".
3. Tombamento só com documento do Conselho do Patrimônio (CPC/Secretaria da Cultura do PR) ou do IPHAN.
4. Pesquisa entra com crédito completo: autoria (todas as pessoas autoras, não só a primeira), título, ano, instituição ou revista, e link da página do trabalho. Crédito é ao trabalho, nunca uma lista de nomes.
5. Diga quem afirma: "segundo a pesquisa de X", "segundo o IBGE". Superlativo só atribuído.
6. Ponto no mapa só quando o nome no OpenStreetMap bate com a fonte. Sem ponto confiável, a cidade entra pelas pesquisas, sem lugar no mapa (decisão do Guilherme em 14/12/2026).

## Lugares sensíveis

7. Terras e aldeias indígenas, comunidades quilombolas, terreiros, sítios arqueológicos e paleontológicos, sambaquis, arte rupestre, assentamentos, faxinais e propriedades particulares: só como tema de leitura. Nunca ponto no mapa, nunca endereço.

## Palavras e texto

8. Palavras proibidas em qualquer texto do site e dos dados: "auditoria", "certificação de conformidade", "asseguração independente", qualquer palavra que comece com "verificad", e "cidade-dormitório". Use "conferido".
9. Nada de conversa de processo no site ("nesta onda", "o agente fez"). O texto fala do Paraná.
10. Português do Brasil, frases curtas e completas, tom de guia escolar.
11. Não adivinhe o gênero de ninguém; use o nome.
12. Não afirme parceria, apoio ou aval de prefeitura, universidade ou órgão. O site não tem parceria formal com ninguém.

## Técnica

13. Nenhum link do site pode conter `parana.pr.gov.br` (o teste barra). Outros domínios `.pr.gov.br` podem. Todo link de fonte é `https`.
14. Não rode `npm install` nem acrescente dependências sem decisão do Guilherme. Testes nunca são afrouxados: mude só constantes de contagem quando o número mudou de verdade.
15. Toda mudança entra por PR no repositório `te-amo-parana`, com o CI `verificar` verde antes de mesclar. Depois de mesclar, confira a página no ar com `?v=` para fugir do cache.
16. Nunca registre ou compre domínio.

## Contato e escrita no mundo

17. Não entre em contato com ninguém, não preencha formulário, não faça login, não se inscreva em nada. Envio de e-mail só com o sim do Guilherme a cada mensagem.
18. Se um site recusar acesso ou pedir prova de que você é humano, conte como tentado e siga. Não use cópias, caches, arquivos ou espelhos para contornar.
19. No Drive, crie arquivos novos. Não mova, renomeie, apague nem compartilhe arquivos que já existem.

## Escala e privacidade

20. Um PR que mexe em `src/data/` por vez por arquivo. Quem chega depois atualiza a branch e roda o integrador de novo; nunca resolve conflito à mão dentro do JSON (frente 12).
21. Todo trabalho de agente que vai virar dado do site fica guardado junto com o PR que o usa. Nada que o site use pode existir só na máquina de quem executou. Pela decisão D9 (fechada em 14/12/2026), os artefatos de ondas e conferências ficam na pasta `trabalho/` do repositório.
22. Dados de pessoas: de pesquisadores, só o que é profissional e público. Nenhum dado de pessoa comum (telefone, e-mail pessoal, endereço de casa). Foto em que alguém aparece de forma reconhecível só entra com autorização escrita de quem cedeu a foto; na dúvida, fica de fora.
23. Quando uma frente esbarrar numa decisão listada em [decisoes.md](decisoes.md) que ainda está aberta, faça o resto e pare ali. Não escolha no lugar do Guilherme.
24. Todo PR que mexe em `src/data/` traz na descrição o que mudou, os números antes e depois, como foi conferido e o que ficou de fora. Um caminho de arquivo local não é descrição (plano [14](14-profundidade-e-prova.md), F1).
25. **Alarme de lote (não é atestado de lote conferido).** Nenhum lote de pesquisa (T2.6 a T2.10) nem de leituras (T4.5 a T4.9) mescla sem a leitura independente do Claude: 5 fichas sorteadas, abertas na fonte e conferidas em autoria, ano, instituição, pertinência, resumo e leitura da cidade, registradas em `trabalho/qualidade/<data>/leitura-claude-<tarefa>.csv` com 5 vereditos `confere` e zero erro. Passar no alarme **não** marca o restante do lote como conferido (um lote com 10% de erro passa 59% das vezes; com 20%, passa 33%). Se o alarme encontrar 1 erro (`corrigir` ou `retirar`) em 5, o lote volta para correção e a leitura seguinte exige **10 fichas novas** (`confere`, além da rechecagem da ficha corrigida). Quem lê não é a sessão que gerou o lote. A leitura humana vem antes do DOI (plano [17](17-rumo-ao-piloto.md), P17.8 e P17.9). Modelo em [modelos/leitura-claude.md](modelos/leitura-claude.md).

## Revisão e piloto (D22, 17/12/2026)

26. **Todo o conteúdo é "revisado por agente" até a revisão humana.** Decisão D22 do Guilherme (17/12/2026): *"Vamos deixar tudo com a sinalização, foi revisado por agente, e aí a gente deixa, inclusive, do NR de Londrina revisado por agente, aí depois que a Eliane der o ok pra gente, a gente toca"*. Na prática:
    - A faixa de aviso (`AVISO_REVISAO` em `src/lib/revisao.ts`, com `data-aviso-revisao`) fica na capa, no mapa, em todas as páginas geradas e nas versões em inglês e espanhol. Ninguém tira, esconde, encurta ou troca o texto dela.
    - Cada ficha mostra "Revisado por agente em <data>" (`src/lib/conferidoEm.ts`). Nenhuma página diz "conferida" sem dizer por quem.
    - Os três níveis têm nomes fixos, iguais no site e na documentação: **Revisada por agente** (sem `conf`, leitura inicial), **Conferida na fonte por agente** (`conf: "claude"`, releitura independente, regra 25) e **Conferida na fonte por pessoa** (`conf: "humano"`). Só `conf: "humano"` vale como revisão humana, e só entra com o nome de quem leu e a data.
    - Isso vale também para as 19 cidades do NRE de Londrina, inclusive as 5 do piloto. Conferir uma ficha por agente não tira o aviso dela.
    - A faixa só sai do site depois do ok escrito da Prof.ª Eliane **e** de uma decisão nova do Guilherme registrada em [decisoes.md](decisoes.md). Até lá, os textos do site não citam o nome dela nem prometem revisão de ninguém (regra 12). Quando a revisão humana acontecer, as fichas lidas passam a `conf: "humano"` uma a uma; a faixa muda de texto só pela decisão nova, e o teste `tests/revisao-agente.test.mjs` muda no mesmo PR, citando essa decisão.
    - Ninguém afrouxa `tests/revisao-agente.test.mjs` para passar um PR. Se o teste quebrar, o PR é que está errado.
27. **O piloto é o NRE de Londrina.** Decisão D22: o escopo de análise do piloto são os **19 municípios do Núcleo Regional de Educação de Londrina** (SEED-PR), listados em `src/data/nre-municipios.json` e em [../piloto/README.md](../piloto/README.md). As aulas de fevereiro de 2027 acontecem em 5 deles (Londrina, Cambé, Ibiporã, Rolândia e Tamarana, escolhidos pelo Guilherme em 17/12/2026). Ficam fora: Prado Ferreira, porque não tem nenhuma ficha na rede, e Assaí e Jataizinho, que são de outro NRE. Nenhum plano ou lote troca esse escopo nem volta à lista de 15 candidatas sem decisão nova do Guilherme. Londrina não ganha acervo próprio aqui: a página da cidade e o "Para a escola" apontam para o acervo completo do [Te Amo Londrina](https://ncs.org.br/te-amo-londrina/).
