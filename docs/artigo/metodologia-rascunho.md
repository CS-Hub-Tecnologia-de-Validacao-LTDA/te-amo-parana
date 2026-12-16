# Rascunho: como o Te Amo Paraná liga cada município às pesquisas sobre ele

> Rascunho de artigo de metodologia (plano 15, frente P4). Números da medição de 16/12/2026 (`pnpm qualidade:check`, edição 2026.12). Autoria, ordem de autores e periódico ficam para a decisão D19. Este texto ainda não passou por leitura humana; a leitura da Prof.ª Eliane vem depois que o material estiver montado (D17), e nada aqui deve ser lido como opinião dela.

## Resumo (provisório)

O Te Amo Paraná é um atlas cultural e turístico, feito para a escola, que liga os municípios do Paraná às pesquisas acadêmicas e às fontes públicas que falam de cada um, sempre com crédito a quem fez o trabalho. Em dezembro de 2026 (após a triagem integral de pertinência/escopo D13 e a aplicação do critério único D21), o acervo reúne 1.862 obras (1.516 pesquisas acadêmicas e 346 outras fontes públicas) em 2.089 vínculos obra×município (além de 4 vínculos em recortes regionais), cobrindo 328 dos 399 municípios (`250` no nível principal e `78` no segundo nível regional; `71` na lista transparente sem pesquisa suficiente). Este texto descreve o critério de entrada, os dois níveis de página, a classificação de pertinência e o modo como o trabalho de agentes de IA foi conferido, com as taxas de correção observadas.

## 1. Problema

A produção acadêmica sobre os municípios paranaenses existe, mas está espalhada em repositórios institucionais, raramente chega à sala de aula e quase nunca aparece organizada por lugar. Os portais públicos de turismo e cultura costumam abrir pelo histórico oficial do município e não remetem a quem pesquisou aquele lugar. A pergunta do projeto é prática: o que um professor encontra se procurar o próprio município, e quem ele pode citar?

## 2. Trabalhos relacionados

A pesquisa inicial (15/12/2026, limitada) não encontrou iniciativa que ligue todos os municípios de um estado às pesquisas sobre cada um, com crédito e para uso escolar. Exemplos próximos, com outro propósito:

- **Atlas Socioeconômico do Rio Grande do Sul:** publicação estadual em PDF, por tema, sem vínculo com a produção acadêmica por município.
- **ICMS Patrimônio Cultural de Minas Gerais:** voltado à gestão pública do patrimônio, não à sala de aula.
- **Programa Turismo na Escola (SETU-PR):** educação para o turismo, sem acervo de pesquisas.

Esta seção precisa ser completada com busca sistemática (periódicos de Educação, Geografia e Turismo) antes de qualquer submissão.

## 3. Método

### 3.1 Fontes

As obras vêm de repositórios institucionais, do Oasisbr/IBICT, de bibliotecas digitais de universidades paranaenses e de fontes públicas oficiais (IBGE, órgãos estaduais). Cada obra guarda autoria, ano, instituição, link da fonte e licença. Obras sem licença aberta entram só como referência (`nc`), sem reprodução de conteúdo.

### 3.2 Escopo e pertinência

Cada vínculo obra×município recebe dois campos ortogonais: o **escopo** (`municipio`, quando a obra estuda aquele município, ou `regiao`, quando o município integra um recorte supramunicipal como bacia, mesorregião ou região turística) e a **pertinência** (para `tipo: "pesquisa"`):

- **lugar:** a pesquisa estuda o município, sua população, história, cultura, território ou ambiente.
- **coleta:** o município aparece apenas como ponto de coleta, amostragem clínica/zootécnica ou experimento técnico sem discussão territorial (permanece no acervo com crédito, mas não conta para fechar o nível de entrada nem para "Pesquisa para preparar a aula").

A decisão D13 fixou esse critério para impedir que estudos puramente técnicos de coleta sejam apresentados como estudos sobre o lugar.

### 3.3 Entrada e níveis

- **Principal (critério único D21):** **2 ou mais pesquisas próprias `pronto` com `escopo: "municipio"` e `pertinencia: "lugar"`**. IBGE, dado oficial, pesquisa regional e `coleta` ficam no acervo, mas não contam para o mínimo.
- **Regional (segundo nível):** a cidade ainda não fecha 2 pesquisas próprias `lugar`, mas possui ao menos 1 pesquisa `pronto` com `escopo: "regiao"` e `pertinencia: "lugar"` (que cita o município no texto), somando ao menos 2 referências `pronto` válidas com outra pesquisa ou o IBGE. A página diz isso com clareza e não atribui à cidade o que a pesquisa diz da região.
- **Fora:** sem base suficiente, a cidade não ganha página e fica registrada com motivo em `docs/planejamento/dados/sem-pesquisa-suficiente.csv` (decisão D12).

Na medição de 16/12/2026 (pós-D21 e triagem integral D13), 250 municípios estavam no nível principal e 78 no regional (328 no total, 82,2% dos 399; 71 fora da rede com motivo registrado).

### 3.4 Produção com agentes de IA e conferência

O levantamento, a classificação e a redação das fichas foram feitos por agentes de IA (Claude, da Anthropic, e Gemini, do Google), em lotes por pedidos de alteração (PR) no repositório público. Cada lote passa por:

1. **Testes automáticos:** contagens, formato, licenças, ausência de resumos repetidos, nenhuma leitura de cidade abrindo pelo IBGE.
2. **Conferência por amostra:** um agente diferente do que gerou o lote abre as fontes sorteadas e registra o veredito em planilha pública (`trabalho/qualidade/`).
3. **Alarme de lote (regra 25, a partir dos lotes 5 a 9):** antes de mesclar, 5 fichas sorteadas pela semente do commit são abertas na fonte por agente independente em autoria, crédito, ano, instituição e pertinência. Trata-se de um **alarme**, não de controle total da base (um lote com 10% de erro passa 59% das vezes; com 20%, passa 33%); passar no alarme não marca o lote inteiro como conferido. Quando 1 ficha apresenta erro (`corrigir` ou `retirar`), o lote volta para correção e a rodada seguinte exige 10 fichas novas.
4. **Erratas públicas:** cada correção relevante entra em `/errata/`, com data e o PR que a fez.

A leitura humana (prevista para o fim, com amostra estratificada de cerca de 60 fichas) vai medir a concordância entre a conferência por agentes e a leitura de especialista.

## 4. Resultados (medição de 16/12/2026)

| Medida | Valor |
|---|---|
| Municípios com página | 328 de 399 (250 principais, 78 regionais; 71 fora com motivo) |
| Obras no acervo | 1.862 (1.516 pesquisas e 346 outras fontes públicas) |
| Vínculos obra×município | 2.089 (+ 4 em recortes regionais) |
| Leituras de cidade que abrem pelo IBGE | 0 de 328 |
| Resumos repetidos entre cidades | 0 |
| Principais com uma só pesquisa própria `lugar` | 0 (travado em CI pela D21) |
| Erratas publicadas em `/errata/` | 19 |

### 4.1 Conferência por agentes

Nas 14 conferências por amostra do plano 14, os agentes abriram 136 itens na fonte: 113 conferiram e 23 precisaram de correção (16,9%). A taxa variou muito entre tarefas: 9 de 15 na primeira conferência de crédito (T1.4) e 4 de 4 numa das conferências de leituras municipais (T4.4), contra 0 correções em 58 itens de três lotes de pertinência. Na rodada T15.17 (coautoria e links diretos, PRs #161 a #164), 311 obras foram conferidas na fonte, resultando em 98 correções (76 coautorias completas e 38 trocas de agregadores por links diretos) e 34 registros marcados como bloqueados na origem pela regra 18. Em 16/12/2026, nova conferência na fonte (registrada em `trabalho/qualidade/2026-12-16/`) localizou 38 datas de migração DSpace 7 ("2024") em obras da UEL defendidas entre 2006 e 2022, harmonizou licenças de 20 periódicos OJS e reconferiu ao vivo os links bloqueados. Os erros mais comuns foram crédito incompleto, ano de repositório no lugar do ano de defesa, escopo municipal atribuído a estudo regional e linha temática trocada. Todos os ajustes publicados estão registrados em `/errata/`.

Esse número é o principal achado de método até aqui: uma em cada seis fichas sorteadas tinha algo a corrigir antes da conferência. Ele mostra que o alarme de lote (regra 25) não basta como controle total da base, justifica a conferência integral (100%) das cidades do piloto e a leitura humana antes do DOI, e precisa ser relatado no artigo sem atenuação.

## 5. Limitações

- **Repositórios inacessíveis:** parte das fontes não abre para o ambiente dos agentes (verificação de robô, bloqueio de acesso). Essas obras ficam como `conferir` ou não lidas, e as cidades afetadas não sobem de nível.
- **Conferência ainda sem humano:** até a leitura final, toda conferência é de agente sobre agente.
- **Cobertura desigual:** cidades pequenas têm menos pesquisa; o segundo nível evita inventar conteúdo, mas deixa 78 cidades com página regional e 71 fora da rede com motivo registrado.
- **Uso escolar não medido:** ainda não há dado de uso em sala. O piloto (frente P6) vem antes de qualquer afirmação sobre impacto.
- **Busca de trabalhos relacionados incompleta** (seção 2).

## 6. Declaração de uso de IA

Agentes de IA (Claude, Anthropic; Gemini, Google) apoiaram o levantamento em repositórios abertos, a classificação, a redação das fichas, o desenvolvimento de código/testes/SSG e o alarme de lote descritos acima. A metodologia nasceu no Te Amo Londrina, com a Prof.ª Eliane Aparecida Candoti (que ainda não leu nem conferiu esta edição estadual), e as decisões de critério (D12, D13, D16 a D21) pertencem à coordenação humana do projeto. Todo o histórico de mudanças, conferências, guardas automatizadas e erratas é público no repositório.

## 7. Dados e citação

Dados abertos em `/dados/`, edição 2026.12, licença CC BY 4.0. Como citar: `/como-citar/` e `CITATION.cff`. O DOI depende da publicação do pacote (decisão D19).

## Pendências para fechar o artigo

- Autoria, ordem e periódico (D19).
- Busca sistemática de trabalhos relacionados.
- Números do dia do fechamento (rodar `pnpm qualidade:check`).
- Resultado da leitura humana e taxa de concordância.
- Resultado do piloto, se houver parecer de ética (D20) para usar dados de estudantes.
