# Rascunho: como o Te Amo Paraná liga cada município às pesquisas sobre ele

> Rascunho de artigo de metodologia (plano 15, frente P4). Números da medição de 15/12/2026 (`pnpm qualidade:check`, edição 2026.12). Autoria, ordem de autores e periódico ficam para a decisão D19. Este texto ainda não passou por leitura humana; a leitura da Prof. Eliane vem depois que o material estiver montado (D18), e nada aqui deve ser lido como opinião dela.

## Resumo (provisório)

O Te Amo Paraná é um atlas cultural e turístico, feito para a escola, que liga os municípios do Paraná às pesquisas acadêmicas e às fontes públicas que falam de cada um, sempre com crédito a quem fez o trabalho. Em dezembro de 2026, o acervo reúne 1.998 obras (1.605 pesquisas acadêmicas e 393 outras fontes) em 2.229 vínculos obra×município, cobrindo 377 dos 399 municípios. Este texto descreve o critério de entrada, os dois níveis de página, a classificação de pertinência e o modo como o trabalho de agentes de IA foi conferido, com as taxas de correção observadas.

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

### 3.2 Pertinência

Cada vínculo obra×município recebe um escopo (`municipio`, `regiao`) e uma pertinência:

- **lugar:** a pesquisa estuda aquele município ou algo nele.
- **regional:** o município está num recorte maior (bacia, mesorregião, região turística).

A decisão D13 fixou o critério: a obra conta para o município se fala dele, e não apenas se o cita numa lista.

### 3.3 Entrada e níveis

- **Principal:** pelo menos 2 trabalhos `pronto`, sendo ao menos 1 fora do IBGE, com pesquisa de pertinência `lugar` (regra 01b, decisão D12).
- **Regional (segundo nível):** a cidade só tem pesquisas de recorte regional. A página diz isso com clareza e não atribui à cidade o que a pesquisa diz da região.
- **Fora:** sem base suficiente, a cidade não ganha página.

Na medição de 15/12/2026, 329 municípios estavam no nível principal e 48 no regional (377 no total, 94,5% dos 399).

### 3.4 Produção com agentes de IA e conferência

O levantamento, a classificação e a redação das fichas foram feitos por agentes de IA (Claude, da Anthropic, e Gemini, do Google), em lotes por pedidos de alteração (PR) no repositório público. Cada lote passa por:

1. **Testes automáticos:** contagens, formato, licenças, ausência de resumos repetidos, nenhuma leitura de cidade abrindo pelo IBGE.
2. **Conferência por amostra:** um agente diferente do que gerou o lote abre as fontes sorteadas e registra o veredito em planilha pública (`trabalho/qualidade/`).
3. **Portão de leitura (regra 25, a partir dos lotes 5 a 9):** antes de mesclar, 5 fichas sorteadas pela semente do commit são abertas na fonte e conferidas em autoria, crédito, ano, instituição e pertinência. Lote com erro não entra.
4. **Erratas públicas:** cada correção relevante entra em `/errata/`, com data e o PR que a fez.

A leitura humana (prevista para o fim, com amostra estratificada de cerca de 60 fichas) vai medir a concordância entre a conferência por agentes e a leitura de especialista.

## 4. Resultados (medição de 15/12/2026)

| Medida | Valor |
|---|---|
| Municípios com página | 377 de 399 (329 principais, 48 regionais) |
| Obras no acervo | 1.998 (1.605 pesquisas) |
| Vínculos obra×município | 2.229 |
| Leituras de cidade que abrem pelo IBGE | 0 de 377 |
| Resumos repetidos entre cidades | 0 |
| Principais com uma só pesquisa `lugar` | 50 |

### 4.1 Conferência por agentes

Nas 14 conferências por amostra do plano 14, os agentes abriram 136 itens na fonte: 113 conferiram e 23 precisaram de correção (16,9%). A taxa variou muito entre tarefas: 9 de 15 na primeira conferência de crédito (T1.4) e 4 de 4 numa das conferências de escopo (T4.4), contra 0 correções em 58 itens de três lotes de pertinência. Os erros mais comuns foram crédito incompleto ou dado à pessoa errada, escopo municipal atribuído a estudo regional e linha temática trocada. Todos foram corrigidos por PR e os mais relevantes estão em `/errata/`.

Esse número é o principal achado de método até aqui: uma em cada seis fichas sorteadas tinha algo a corrigir antes da conferência. Ele justifica o portão da regra 25 e a leitura humana final, e precisa ser relatado no artigo sem atenuação.

## 5. Limitações

- **Repositórios inacessíveis:** parte das fontes não abre para o ambiente dos agentes (verificação de robô, bloqueio de acesso). Essas obras ficam como `conferir` ou não lidas, e as cidades afetadas não sobem de nível.
- **Conferência ainda sem humano:** até a leitura final, toda conferência é de agente sobre agente.
- **Cobertura desigual:** cidades pequenas têm menos pesquisa; o segundo nível evita inventar conteúdo, mas deixa 48 cidades com página regional.
- **Uso escolar não medido:** ainda não há dado de uso em sala. O piloto (frente P6) vem antes de qualquer afirmação sobre impacto.
- **Busca de trabalhos relacionados incompleta** (seção 2).

## 6. Declaração de uso de IA

Agentes de IA (Claude, Anthropic; Gemini, Google) fizeram o levantamento, a classificação, a redação das fichas e a conferência por amostra descritos acima. As decisões de critério (D12, D13, D16 a D18) foram tomadas pelo coordenador do projeto. Todo o histórico de mudanças, conferências e erratas é público no repositório.

## 7. Dados e citação

Dados abertos em `/dados/`, edição 2026.12, licença CC BY 4.0. Como citar: `/como-citar/` e `CITATION.cff`. O DOI depende da publicação do pacote (decisão D19).

## Pendências para fechar o artigo

- Autoria, ordem e periódico (D19).
- Busca sistemática de trabalhos relacionados.
- Números do dia do fechamento (rodar `pnpm qualidade:check`).
- Resultado da leitura humana e taxa de concordância.
- Resultado do piloto, se houver parecer de ética (D20) para usar dados de estudantes.
