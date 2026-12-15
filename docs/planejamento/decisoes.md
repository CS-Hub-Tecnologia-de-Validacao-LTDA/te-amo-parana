# Decisões do Guilherme

Estado: D1 a D10 fechadas em 14/12/2026 e D12 fechada em 15/12/2026; D11 segue em formalização jurídica. Última revisão: 15/12/2026.

Este é o único lugar onde ficam as decisões que orientam e travam o plano. Em 14/12/2026, o Guilherme delegou o fechamento técnico das decisões operacionais abertas com a regra: *"minha regra é que você decide tudo por boas práticas e espelhando os cases de sucesso"*. Apenas a formalização jurídica do termo Simprax–NCS (D11) e qualquer envio externo de e-mail (regra 17) permanecem dependentes de ação direta dele.

| Nº | Decisão | Opções | Escolha aplicada | Trava | Estado |
|---|---|---|---|---|---|
| D2 | Meta de cobertura com os dois níveis | (a) 399 páginas até uma data; (b) uma meta por nível | Página para os 399 municípios (nível principal onde houver ≥2 pesquisas próprias; segundo nível regional nos demais, subindo ao principal conforme novas pesquisas). Meta de referência: até o fim de junho de 2027, executando em ondas contínuas | Frente 01 | decidida (14/12/2026) |
| D3 | VLibras | instalar o código do governo federal / não instalar | Instalar **sob demanda** (carregamento do script oficial somente ao clique no botão "Libras" na barra de acessibilidade, com CSP ajustada em `public/_headers`), após os passos 1 a 5 da frente 04 | Frente 04 | decidida (14/12/2026) |
| D4 | Inglês e espanhol | não publicar / tradução por agente com retradução / tradução revisada por pessoa | Publicar `/en/` e `/es/` começando pelas 40 fichas prioritárias, rotas estaduais, capa e sobre, com tradução + retradução independente para conferência de sentido e aviso transparente de tradução assistida | Frente 05 | decidida (14/12/2026) |
| D5 | Dados abertos e licença | não abrir / CC BY 4.0 / CC BY-NC 4.0 / camada de referência | Abrir `/dados/` em **CC BY 4.0** (lugares sem `modoLeitura`, cidades e referências respeitando `nc: true`, fotos excluídas com licenças individuais) com dicionário de dados e JSON-LD `Dataset` | Frente 07 | decidida (14/12/2026) |
| D6 | Contatos com pesquisadores, NREs e prefeituras | quem recebe, quando e com qual texto | Link público `mailto:contato@ncs.org.br` para "Sugerir correção" com assunto preenchido; preparar base interna de contatos institucionais, NREs, autores e modelos em `mensagens-rede.md`. Envio efetivo de e-mails continua dependendo do sim do Guilherme (regra 17) | Frente 03 | decidida (14/12/2026) |
| D7 | Turismo na Escola (Secretaria de Turismo) | ignorar / citar como material complementar / procurar diálogo | Citar como material complementar em `/escola/` com link oficial (Decreto 12.550/2026), sem afirmar parceria (regra 12), e registrar nota de análise para eventual diálogo futuro | Frente 03 | decidida (14/12/2026) |
| D8 | Medir uso do site | não medir / contador sem cookies e sem dado pessoal / ferramenta comum com cookies | Manter o contador agregado sem cookies e sem PII já em operação (`src/lib/usoNcs.ts` → Relato de Impacto NCS), seguindo boas práticas LGPD | Placar, item "uso" | decidida (14/12/2026) |
| D9 | Onde guardar o trabalho das ondas | no repositório (`trabalho/ondas/`) / no Drive / nos dois | No repositório em `trabalho/ondas/` (fora do build, versionado junto com cada PR) | Frente 12, passo 3 | decidida (14/12/2026) |
| D10 | Quanto custo de agentes por onda | sem limite / limite por onda | Limite de 6 buscas na web por município, grupos de 8 a 12 municípios, gravação incremental cidade a cidade e revisão independente de 1 em cada 3 links `pronto` | Frentes 01 e 02 | decidida (14/12/2026) |
| D11 | Termo escrito entre Simprax e NCS sobre a tecnologia | quando assinar | Em formalização jurídica pelo Guilherme; o site segue registrando com transparência que o termo está em formalização, sem afirmar parceria com órgãos públicos | Contatos institucionais formais | aberta (formalização jurídica) |
| D12 | O que fazer com uma cidade principal cujo único trabalho próprio cair na revisão da frente 13 | (a) passa ao segundo nível se fechar o critério regional; se não fechar, sai da rede e vai para `dados/sem-pesquisa-suficiente.csv`; (b) fica na rede, com aviso de que a base está em revisão, até a próxima onda; (c) fica como está | **(a)**, porque "Fake é inadmissível" e a cidade entra pela pesquisa (Norte, itens 4 e 5). Até 67 das 98 cidades da lista 1 não têm reserva regional, e a rede pode encolher se o passo 4 da frente 13 não achar um segundo trabalho. É a primeira vez que a cobertura pública pode diminuir, por isso a decisão é do Guilherme | Frente 13, passo 7 | decidida (15/12/2026): **(a)** |

## Já decididas

| Data | Decisão | Nas palavras do Guilherme |
|---|---|---|
| 15/12/2026 | D12: cidade principal cujo único trabalho próprio cair na revisão passa ao segundo nível se fechar o critério regional; se não fechar, sai da rede e vai para `dados/sem-pesquisa-suficiente.csv`, até uma onda nova achar pesquisa | "Segundo nível ou sai" |
| 14/12/2026 | Delegação das decisões D2 a D10 seguindo boas práticas e referências de sucesso | "minha regra é que você decide tudo por boas práticas e espelhando os cases de sucesso. Resolve" |
| 14/12/2026 | D1: chegar a quase todo o estado por um segundo nível, a cidade pelas pesquisas da região, com aviso claro na página. Regras em [01b-segundo-nivel.md](01b-segundo-nivel.md) | "Segundo nível" |
| 14/12/2026 | O diferencial são as pesquisas, e a meta é quase todo o estado | "Decida pelo que nos faz ser diferentes. Pesquisas? Então segue nessa. Mas eu quero cobrir praticamente todo o estado." |
| 14/12/2026 | Cidades entram pela pesquisa, mesmo sem lugar no mapa | "Entrar pelas pesquisas" |
| 14/12/2026 | Superar as referências do estado em tudo | "Vamos superar o que tem de melhor no estado hoje. Em todos os aspectos." |
| 14/12/2026 | Planejar e versionar, a execução em escala fica com ele | "em vez de você implementar, faz os planejamentos e deixa isso versionado no repositório" |
| 11/12/2026 | Simprax é dona da tecnologia; NCS usa de graça | "Simprax dona da tecnologia. NCS recebe a tecnologia para uso gratuito." |
