# Dicionário de dados abertos — Te Amo Paraná (Frente 07, passo 2)

> **Licença dos conjuntos de dados:** [Creative Commons Atribuição 4.0 Internacional (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/) — Decisão D5.  
> **Geração automatizada:** todos os arquivos em `/dados/` (`lugares.csv`, `lugares.geojson`, `cidades.csv`, `referencias.csv` e o manifesto `versoes.json`) são gerados automaticamente no build por `scripts/dados-abertos.mjs` diretamente dos JSON do atlas, nunca editados à mão.

## Exceções e regras éticas (Regra 7 e licenças de terceiros)

1. **Fotografias fora do pacote:** as imagens possuem licenças próprias (Wikimedia Commons, domínio público ou cessões por escrito) e continuam disponíveis apenas com atribuição completa no `/atlas/` e em cada ficha.
2. **Proteção de lugares sensíveis (`modoLeitura`, Regra 7):** terras indígenas, comunidades quilombolas, comunidades faxinalenses, sítios arqueológicos vulneráveis e áreas privadas restritas **não publicam latitude/longitude** em `lugares.csv` e **são totalmente omitidos** de `lugares.geojson`.
3. **Obras não comerciais (`nc: true`):** metadados bibliográficos entram em `referencias.csv` com a coluna `uso_nao_comercial=sim` e aviso explícito preservando a licença não comercial da obra original.

---

## 1. `lugares.csv` (Origem: `src/data/atrativos.json` + `atrativos-detalhes.json`)

| Coluna | Tipo | Descrição |
|---|---|---|
| `id` | string | Identificador único da ficha (slug da URL `/lugar/<id>/`). |
| `nome` | string | Nome público do lugar. |
| `cidade` | string | Município paranaense (grafia oficial IBGE). |
| `eixo_numero` | inteiro (1–9) | Número do eixo territorial no Te Amo Paraná. |
| `eixo_nome` | string | Nome curto do eixo territorial. |
| `territorio_setu` | string | Território turístico oficial (SETU-PR, Decreto Estadual nº 10.256/2025). |
| `categoria` | string | Categoria principal (`patrimonio`, `natureza`, `cultura`, `sabores`, etc.). |
| `subtipo` | string | Subtipo editorial do lugar. |
| `acesso` | string | Regime de acesso (`Gratuito`, `Ingressos / agendamento`, etc.). |
| `modo_leitura` | `sim` \| `nao` | Indica registro somente leitura/pesquisa (sem visitação livre). |
| `latitude` | decimal (WGS84) ou vazio | Latitude decimal; **sempre vazio** quando `modo_leitura = sim`. |
| `longitude` | decimal (WGS84) ou vazio | Longitude decimal; **sempre vazio** quando `modo_leitura = sim`. |
| `url_ficha` | URL HTTPS | Endereço canônico da ficha em `https://ncs.org.br/te-amo-parana/lugar/<id>/`. |
| `fonte_original` | URL HTTPS ou vazio | Link oficial do lugar ou da primeira fonte pública registrada. |
| `conferido_em` | data `AAAA-MM-DD` ou vazio | Data da última conferência registrada na ficha. |
| `licenca_dados` | string | Licença aplicável (`CC BY 4.0`). |
| `versao_dados` | data `AAAA-MM-DD` | Data da geração do pacote no build. |

## 2. `lugares.geojson` (GeoJSON RFC 7946 — WGS84)

`FeatureCollection` contendo apenas os lugares visitáveis (`modo_leitura = nao`) com geometria `Point` (`[longitude, latitude]`) e propriedades: `id`, `nome`, `cidade`, `eixo_numero`, `eixo_nome`, `territorio_setu`, `categoria`, `subtipo`, `acesso`, `url_ficha`, `fonte_original`, `conferido_em`, `licenca_dados`, `versao_dados`.

## 3. `cidades.csv` (Origem: `rede-parana.json`, `municipios.json`, `nre-municipios.json`, `mapa-turismo-2026.json`)

| Coluna | Tipo | Descrição |
|---|---|---|
| `municipio` | string | Nome oficial do município (IBGE). |
| `codigo_ibge` | string (7 dígitos) | Código municipal do IBGE. |
| `nivel` | `principal` \| `regional` | Nível de cobertura: pesquisa sobre o próprio município (`principal`) ou 2º nível por pesquisas regionais (`regional`). |
| `eixo_numero` | inteiro (1–9) | Eixo territorial no atlas. |
| `territorio_setu` | string | Território turístico oficial (SETU-PR). |
| `nre` | string | Núcleo Regional de Educação oficial (SEED-PR). |
| `mapa_turismo_2026` | `sim` \| `nao` | Integra o Mapa do Turismo Brasileiro 2026 (Ministério do Turismo). |
| `no_mapa` | `sim` \| `nao` | Possui ao menos um lugar mapeado em `atrativos.json`. |
| `trabalhos` | inteiro | Total de vínculos de referências catalogados para a cidade (pode incluir pesquisas e outras fontes públicas). |
| `url_cidade` | URL HTTPS | Endereço canônico da página municipal `/cidade/<slug>/`. |
| `fonte_territorio` | URL HTTPS | Página oficial da SETU usada na conferência territorial. |
| `licenca_dados` | string | `CC BY 4.0`. |
| `versao_dados` | data `AAAA-MM-DD` | Data da versão gerada no build. |

## 4. `referencias.csv` (Origem: `src/data/eixos-escola.json`)

| Coluna | Tipo | Descrição |
|---|---|---|
| `cidade` | string | Município associado à referência (ou nome do recorte supramunicipal quando `nivel_territorial = recorte`, ex.: `Oeste do Paraná`). |
| `nivel_territorial` | `cidade` \| `recorte` | Indica se o vínculo pertence a um município (`porCidade`) ou a um recorte supramunicipal (`porRecorte`). |
| `eixo` | string | Eixo escolar (`Eixo 1` a `Eixo 9`). |
| `estado` | string | Estágio de leitura (`pronto`, `restricao`, `complementar`, `conferir`). |
| `prioridade` | `A` \| `B` \| `C` | Prioridade escolar. |
| `linha_tematica` | ID canônico (9 valores) | Linha temática canônica (`povos-originarios`, `memoria-negra`, `rotas-historicas`, `imigracoes-migracoes`, `natureza-aguas`, `sabores-saberes`, `patrimonio-fe`, `educacao-escola`, `memoria-conflitos`). |
| `sublinha` | string ou vazio | Especificação temática complementar preservada do levantamento original (ex.: `Indicações Geográficas`, `Guerra do Contestado`, `Sistema faxinal`). |
| `escopo` | `municipio` \| `regiao` \| vazio | Escopo do estudo quando classificado (`municipio` ou `regiao`); vazio quando o escopo ainda não foi revisado (nunca assumido como `municipio`). |
| `tipo` | `pesquisa` \| `dado_oficial` \| `poder_publico` \| `registro_inpi` \| `noticia` \| `editorial_institucional` \| `norma` | Classificação revisada da natureza da fonte (taxonomia fechada de 7 valores). |
| `pertinencia` | `lugar` \| `coleta` \| vazio | Classificação D13 para pesquisas: `lugar` quando o estudo trata do município/território; `coleta` quando o município foi apenas ponto de coleta ou experimento técnico; vazio em itens não classificados ou outras fontes. |
| `grau_conferencia` | `agente` \| `claude` \| `humano` | Grau de conferência da ficha (Plano 17, P17.1): `agente` (leitura inicial automatizada, valor padrão quando ausente no JSON), `claude` (obra reaberta na fonte em releitura independente) ou `humano` (obra conferida na fonte por pessoa especialista independente). |
| `recorte` | string ou vazio | Nome da região estudada quando `escopo = regiao`. |
| `credito` | string | Referência bibliográfica completa (autoria, título, ano, instituição). |
| `url_fonte` | URL HTTPS ou vazio | Link direto do repositório acadêmico/fonte oficial. |
| `uso_nao_comercial` | `sim` \| `nao` | Indica obra sob licença não comercial (`nc: true`). |
| `licenca_nota` | string | Nota explícita de licença dos metadados e restrição NC quando aplicável. |
| `url_cidade` | URL HTTPS | Página da cidade no Te Amo Paraná (ou página do eixo correspondente para o recorte regional `Oeste do Paraná`). |
| `versao_dados` | data `AAAA-MM-DD` | Data da versão gerada no build. |

## 5. `versoes.json` (Manifesto do pacote)

Metadados da geração corrente do pacote (`/dados/versoes.json`): `versao`, `edicao`, `edicaoInicio`, `doi`, `licenca`, `licencaUrl`, a lista `arquivos` (com `nome`, `caminho`, `formato`, `bytes`, `linhas`, `descricao` e `licenca`) e `historico` (até 3 gerações recentes).
