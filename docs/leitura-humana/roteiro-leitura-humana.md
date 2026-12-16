# Roteiro curto · Leitura humana independente (60 fichas)

Obrigado por apoiar a conferência independente do **Te Amo Paraná** (`https://ncs.org.br/te-amo-parana/`). Este roteiro orienta a leitura na fonte original das 60 fichas da planilha [amostra-60-fichas.csv](amostra-60-fichas.csv). Quem preferir ler fora do GitHub ou imprimir pode usar diretamente [caderno.html](caderno.html) (Ctrl+P / Salvar como PDF, 1 ficha por página A4) ou [caderno.md](caderno.md). O formato das colunas é idêntico ao da [Regra 25](../planejamento/modelos/leitura-claude.md) para que a concordância entre revisões possa ser medida com transparência.

---

## Como conferir cada ficha (5 a 8 minutos por ficha)

1. **Abra os dois endereços da linha:**
   - `pagina_site`: como o dado aparece publicado na página do município;
   - `fonte`: a página original do trabalho (repositório da universidade, revista científica ou biblioteca do IBGE).
2. **Se a fonte original estiver fora do ar ou bloquear o acesso:**
   - Não use cópia, cache ou buscador (Regra 18).
   - Marque `veredito = nao_lida`, anote o motivo em `observacao` (ex.: `HTTP 403`, `fora do ar`) e substitua pela primeira linha disponível do mesmo eixo em [reservas-substituicao.csv](reservas-substituicao.csv).
3. **Confira os seis critérios objetivos diretamente na fonte original:**

| Coluna a preencher | O que observar na fonte | Como preencher |
|---|---|---|
| `autoria` | Todas as pessoas autoras aparecem no `credito_site` na ordem da fonte (não só o primeiro autor, nem nome de órgão no lugar de pessoas)? | `ok` ou descrever o que falta/diverge |
| `ano` | O ano no crédito corresponde ao ano real de defesa ou publicação (e não à data de migração do repositório)? | `ok` ou informar o ano certo |
| `instituicao` | A universidade, revista ou órgão indicado no crédito corresponde à fonte? | `ok` ou informar a instituição certa |
| `pertinencia` | Classificação pela régua D13: `lugar` (descreve o município — território, história, população, economia, ambiente, escolas ou serviços — e conclui sobre ele), `regiao` (estuda dois ou mais municípios juntos), `coleta` (amostra de serviço ou propriedade — UBS, turma, sítio, área de descarte, ponto de coleta — com conclusão geral) ou `tema` (estudo geral). Na dúvida, fica a escolha que afirma menos (`coleta` ou `regiao`). | `lugar`, `regiao`, `coleta` ou `tema` (e sinalizar se diverge de `pertinencia_site`) |
| `resumo` | O `resumo_site` (`tx`) afirma apenas o que a obra efetivamente sustenta, sem inventar números, datas ou conclusões e sem adivinhar gênero de quem escreveu? | `ok` ou citar o trecho sem amparo na fonte |
| `leitura_cidade` | A `leitura_cidade_site` (quando cita esta obra) respeita o conteúdo da fonte e nomeia coautores (todos para 2–4 autores; ou "e coautores"/"e equipe" para 5+)? | `ok` (ou `nao_cita` se a leitura usa outras obras da cidade) ou apontar a frase a corrigir |

4. **Checagem adicional de licença (`nc`):** nas 11 linhas marcadas com `nc = sim` (e em qualquer outra em que a fonte declare `CC BY-NC` / uso não comercial), confirme se a restrição condiz com a fonte. Caso encontre uma obra com `nc = nao` cuja fonte restrinja uso comercial, anote em `observacao`.

---

## Veredito final da linha

Preencha a coluna `veredito` com um único valor:

- **`confere`** — link abre a obra certa, todos os seis critérios batem com a fonte e não há erro de licença.
- **`corrigir`** — a obra pertence ao município/região, mas há erro pontual de autoria, ano, instituição, resumo, leitura da cidade, licença ou classificação (`escopo`/`pertinencia`).
- **`retirar`** — o link aponta para outra obra, o trabalho não trata da cidade nem da região, ou a afirmação central não existe na fonte.
- **`nao_lida`** — a fonte recusou acesso ou esteve indisponível no momento da conferência (usar linha de [reservas-substituicao.csv](reservas-substituicao.csv) para manter 60 fichas efetivamente lidas).

Registre em `lido_em` a data da leitura (`AAAA-MM-DD`) e, em `observacao`, uma nota curta (sem dados pessoais de terceiros).

---

## O que acontece depois da leitura

- **Devolução:** enviar a planilha preenchida ao Guilherme.
- **Correção pública:** cada `corrigir` ou `retirar` vira PR de ajuste no repositório e entra na página pública `/errata/` com data e descrição simples.
- **Medição de concordância e trava pré-DOI (P17.8):** os vereditos serão contabilizados por `scripts/avaliar-leitura-humana.mjs` (taxa de erro com intervalo de confiança de 95% de Wilson, concordância bruta e kappa de Cohen contra o Claude nas fichas sobrepostas, e quebra por repositório/campo), incluindo — quando lidas por quem tiver acesso — as 10 fichas de [suplemento-10-barreiras.csv](suplemento-10-barreiras.csv). Se o limite superior do IC 95% passar de 5%, faz-se uma rodada corretiva por classe de erro antes da publicação do DOI no Zenodo. Todos os números entram em `docs/artigo/` e em `/sobre/`, mesmo se altos.
