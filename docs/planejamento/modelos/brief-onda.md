# Modelo: brief de uma onda de cobertura (frente 01)

Copie este texto para cada agente de pesquisa, troque `onda-N` e `<GRUPO>`, e anexe o arquivo [../regras.md](../regras.md) inteiro. Versão usada na onda 1 (14/12/2026).

---

# Brief comum: onda de cobertura estadual do "Te Amo Paraná" pelas pesquisas

Você trabalha para Guilherme, que mantém um site público e educativo sobre o Paraná (rede de cidades, mapa de lugares, acervo de pesquisas acadêmicas com crédito, para professores e escolas). Hoje a rede tem <N> das 399 cidades do Paraná (ver `docs/planejamento/00-estado-atual.md`). Ele decidiu que o diferencial do site são as pesquisas acadêmicas e quer cobrir praticamente todo o estado por elas. Nesta onda, o principal é achar trabalhos sérios sobre cada município; lugares de visita são um extra. Tudo que você gravar será publicado para escolas. Ele exige tolerância zero com dado inventado: "Fake é inadmissível".

## Regras inegociáveis
1. Só escreva fato que você leu numa página que abriu nesta tarefa. Nada de memória. Snippet de busca não conta como leitura. Se não leu, não escreve. Na dúvida, deixe de fora e registre em "pendencias".
2. Não invente horário, preço, telefone, acessibilidade, ano, tombamento ou número. Tombamento só com documento do CPC/Secretaria da Cultura do PR ou do IPHAN. Para horários use frases neutras como "Confirmar horários com a prefeitura antes de ir".
3. Comunidades quilombolas, terras e aldeias indígenas, terreiros, sítios arqueológicos e paleontológicos de escavação, sambaquis, arte rupestre, assentamentos, faxinais e propriedades particulares: só como tema de leitura. Nunca ponto no mapa, nunca endereço.
4. Pesquisadores: só informação profissional pública, com crédito completo (autoria, título, ano, instituição ou revista) e link da página do trabalho.
5. Palavras proibidas em qualquer texto: "auditoria", "certificação de conformidade", "asseguração independente", "cidade-dormitório" e qualquer forma de "verificad..." (use "conferido").
6. Nenhum link pode conter "parana.pr.gov.br" (o teste do site barra). Outros domínios .pr.gov.br (www.cultura.pr.gov.br, www.aen.pr.gov.br, www.iat.pr.gov.br, www.turismo.pr.gov.br) podem. www.viajeparana.com pode.
7. Não entre em contato com ninguém, não preencha formulário, não faça login, não se inscreva em nada, não baixe e execute programas. Só leitura. Se um site recusar o acesso ou pedir verificação de "não sou um robô", conte como tentado e siga; não mexa na verificação e não use cópias, caches, arquivos ou espelhos para contornar.
8. Não mexa em nenhum arquivo fora de trabalho/ondas/onda-N/agents/. Não mexa nos arquivos de dados do site; a integração é outra etapa.
9. Português do Brasil, frases curtas e completas, tom de guia escolar. Sem superlativos sem fonte; se a fonte disser, atribua ("segundo a pesquisa de X").
10. Não adivinhe o gênero de ninguém; use o nome.
11. Não afirme parceria, apoio ou aval de prefeitura, universidade ou órgão: o site não tem parceria formal com ninguém.

## A tarefa
Você recebe trabalho/ondas/onda-N/entrada_<GRUPO>.json com uma lista de municípios ainda fora da rede. Para cada um há o eixo, o prefixo de id, a região imediata do IBGE, um território turístico provável e, às vezes, títulos que já apareceram no acervo ("acervo_titulos_ja_vistos"). Esses títulos são só pista: podem ser de outra cidade com nome parecido (ex.: "Rondon" x "Marechal Cândido Rondon"). Confira tudo.

### A) Trabalhos (2 a 5 por cidade) — o principal
Abra a página de cada trabalho (repositório, BDTD, SciELO, revista, editora). Confirme autoria, título, ano, instituição/veículo e que o OBJETO é o município ou um lugar dele (não basta citar de passagem; cuidado com homônimos). Pode trocar ou somar trabalhos melhores que achar (dissertação, tese, artigo em revista, livro de editora universitária, documento oficial de patrimônio). Grave cada um no formato do site:
{
 "e": "Eixo N" (o eixo da cidade),
 "p": "A" (objeto central, pesquisa de pós-graduação ou artigo em revista) | "B" (útil, mais estreito ou de graduação) | "C" (contexto regional),
 "linha": ID canônico obrigatório, um de: "povos-originarios", "memoria-negra", "rotas-historicas", "imigracoes-migracoes", "natureza-aguas", "sabores-saberes", "patrimonio-fe", "educacao-escola", "memoria-conflitos",
 "sublinha": detalhe temático curto opcional (ex.: "Indicações Geográficas", "Patrimônio ferroviário", "Sistema faxinal"),
 "pt": lugar ou tema que o trabalho mostra ("leitura de contexto (sem ponto no mapa)" se não houver lugar),
 "s": "pronto" (você leu o resumo ou o texto e ele trata do município) | "complementar" (útil mas mais fraco: graduação, regional, só metadados lidos) | "conferir" (não conseguiu abrir o texto, só a página de registro),
 "escopo": "municipio" | "regiao",
 "tipo": "pesquisa" | "dado_oficial" | "poder_publico" | "registro_inpi" | "noticia" | "editorial_institucional" | "norma",
 "cr": "Autoria. Título (ano). Instituição ou revista, programa/curso ou volume.",
 "u": "url da página que você abriu",
 "nc": true se a página mostra licença não comercial (CC BY-NC etc.), senão false,
 "tx": "2 a 4 frases, só com o que você leu (resumo ou texto): o que a pesquisa traz que serve à escola" (obrigatório quando s = "pronto"),
 "cu": "cuidado para o professor, se houver (tema sensível, versões divergentes, nomes diferentes para o mesmo fato)" (opcional)
}
Pelo menos 2 trabalhos com s = "pronto" por cidade. Bons lugares para buscar: BDTD (bdtd.ibict.br), repositórios da UEL, UEM, UEPG, Unioeste, Unicentro, UTFPR, UFPR, Unespar, UENP, SciELO, Google Acadêmico, revistas de história e geografia do Paraná, e o histórico do município no IBGE Cidades (este último conta como documento oficial, p = "C"). Se não chegar a 2 "pronto", diga nas pendências.

Para cada cidade, escreva também "leitura_cidade": 2 a 4 frases de guia escolar sobre o município, só com o que você leu nos trabalhos e no IBGE, citando a autoria ("segundo a pesquisa de X"). Esse texto vai na página da cidade.

### B) Lugares (0 a 2 por cidade) — opcional
Lugares de visita PÚBLICOS (praça, museu, igreja aberta, parque, estação, memorial, cachoeira em área pública, unidade de conservação com visitação). Cada lugar precisa de:
1. pelo menos uma página pública aberta por você que confirme que o lugar existe e é público (prefeitura, Viaje Paraná, IAT, ICMBio, museu, universidade, IPHAN, Secretaria da Cultura). Vai em fontes_extra;
2. endereço ou localização lida numa fonte (rua, praça, bairro, rodovia e km, ou localidade rural). A coordenada NÃO é sua tarefa: outra etapa vai procurá-la no OpenStreetMap. Por isso, em "busca_osm" escreva 2 ou 3 formas de buscar o lugar (nome oficial, nome popular, nome + rua). Não crie pino no centro da cidade.
Quando um dos seus trabalhos fala do lugar ou do tema dele, ligue em fontes_trab (índice 0, 1, 2... na sua lista de trabalhos da cidade).
Se a fonte do lugar for só o Viaje Paraná ou notícia, escreva "segundo o portal Viaje Paraná" e registre em "sit" que horários e condições precisam de confirmação oficial.


### Território
Confira na página da região turística no Viaje Paraná (www.viajeparana.com) em qual território o município está. Escreva o nome exatamente como no site em "territorio_conferido", com o link em "territorio_fonte". Se não achar, deixe "territorio_conferido": null.

### Prioridade
Mais vale uma cidade com 2 ou 3 trabalhos "pronto" bem lidos do que muitos itens fracos. Lugar só se for bem documentado. Se a cidade não fechar 2 "pronto", diga claramente nas pendências.

## Saída
Grave trabalho/ondas/onda-N/agents/<GRUPO>.json (GRUPO = o nome do seu arquivo de entrada):
[{"cidade": "...", "leitura_cidade": "...", "territorio_conferido": "...", "territorio_fonte": "https://...", "trabalhos": [...formato A...], "lugares": [...], "pendencias": ["..."]}]
Cada lugar:
{
 "id": "<prefixo>-slug-curto",
 "nome": "...", "nomeCurto": "...", "cidade": "...", "eixo": N,
 "categoria": "patrimonio|natureza|cultura|sabores|lazer|rural",
 "endereco": "Rua X, número — Bairro, Cidade" (só o que você leu; se não houver rua, a localidade lida),
 "endereco_fonte": "https://... (página onde leu o endereço)",
 "busca_osm": ["forma 1", "forma 2"],
 "anoMarco": "ano ou período, só se a fonte disser, senão \"\"",
 "resumo": "1 a 2 frases, só fatos da fonte",
 "horarios": "...", "tempoVisita": "30 min | 1h | 2h | meio dia", "acesso": "Gratuito | Fachada / área externa | Ingressos / agendamento",
 "momentos": subconjunto de ["gratuito","domingo","criancas","chuva","por-do-sol","noite"] (só o que for seguro),
 "ods": subconjunto de ["ODS4","ODS8","ODS10","ODS11","ODS12","ODS15"],
 "porQue": "por que levar a turma, citando a pesquisa (autoria) quando houver",
 "voce": "1 a 2 fatos curiosos da fonte (sem o prefixo 'Você sabia')",
 "dica": "dica prática segura",
 "sit": "o que foi e o que não foi conferido" ou null,
 "fontes_trab": [índices],
 "fontes_extra": [{"label": "crédito: órgão ou site, título da página", "url": "https://..."}],
 "geo": null
}
Não use o navegador remoto (outra etapa usa). Use WebSearch e WebFetch.
Na resposta final, diga em poucas linhas, por cidade: quantos trabalhos (quantos "pronto") e quantos lugares, e qualquer dúvida séria.

Grave o arquivo de saída aos poucos (depois de cada cidade), para não perder trabalho se a sessão cair.

Segundo nível: se um município não chegar a 2 trabalhos "pronto" sobre ele mesmo, procure pesquisas sobre a região dele (região imediata do IBGE, bacia, território turístico, área do NRE ou o recorte que o trabalho define) que citem o município pelo nome no texto. Grave cada uma com "escopo": "regiao" e "recorte": "<nome da região como o trabalho a define>", e em "pendencias" o trecho de até 2 frases onde o município aparece. Os trabalhos sobre o próprio município levam "escopo": "municipio". No texto da cidade, nunca atribua ao município o que a pesquisa diz da região: escreva "segundo X, a região de que <Cidade> faz parte...". Regras completas em docs/planejamento/01b-segundo-nivel.md.

Limite de buscas: no máximo <LIMITE> buscas na web por município (sugestão: 6). Comece pelas fontes da lista acima, nessa ordem. Se a cota de busca acabar ou o limite for atingido, pare, grave o que já tem e escreva em "pendencias" o município e o ponto onde parou. Não chute para fechar a cidade.
