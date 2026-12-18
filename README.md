# Te Amo Paraná — Atlas & Guia Educativo, Cultural e Turístico Interativo

**No ar:** [ncs.org.br/te-amo-parana](https://ncs.org.br/te-amo-parana/) · **Projeto irmão municipal:** [ncs.org.br/te-amo-londrina](https://ncs.org.br/te-amo-londrina/)

**Antes de mexer:** [AGENTS.md](AGENTS.md) (o que não pode regredir). **Norte do projeto:** [docs/NORTE.md](docs/NORTE.md). Ele diz para quem é o site, o que nos faz diferentes, até onde vamos e quais narrativas antigas não valem mais. **Plano:** [docs/planejamento/](docs/planejamento/README.md).

[Do cais aos trilhos](https://ncs.org.br/te-amo-parana/?viagem=paranagua) leva de Paranaguá à estação de Londrina. A viagem continua no [atlas de Londrina](https://ncs.org.br/te-amo-londrina/?viagem=estacao). Use [?mapa=1](https://ncs.org.br/te-amo-parana/?mapa=1) para ir direto ao mapa. Na busca [Minha cidade](https://ncs.org.br/te-amo-parana/?cidade=4113700), os 399 municípios podem escolher imagens e montar uma atividade. As 121 cidades com ficha no mapa têm também acesso direto ao conteúdo local. A seleção usa o código municipal e as regiões imediata e intermediária do [IBGE](https://servicodados.ibge.gov.br/api/v1/localidades/estados/41/municipios).

Os dois repositórios mantêm a mesma tabela em `src/data/atlas-irmaos.json`. As chaves identificam lugares do Paraná e os valores apontam para as fichas municipais. Para acrescentar um par, sincronize a tabela, confira os dois destinos `?lugar=` e execute `pnpm test` em ambos os projetos. Preserve os identificadores das cenas de `src/data/travessia.json` usados nos QR codes dos postais. Cada site carrega seu acervo localmente e passa ao outro somente o identificador público na URL.

Atlas educativo, cultural e turístico aberto concebido com **a escola como público principal**. Cada município entra pelo que se pesquisou sobre ele, com crédito a cada trabalho. Hoje a rede tem **328 de 399 cidades (82,2%) em 9 eixos** (`250` no nível principal sob o critério único D21 — 2 ou mais pesquisas próprias `pronto` com `pertinencia: "lugar"` — + `78` no segundo nível regional; `71` fora da rede com motivo registrado em `sem-pesquisa-suficiente.csv` e listados em `/cidades-em-pesquisa/`) e cobre os **18 territórios turísticos** do Estado (Decreto Estadual 10.256/2025). O mapa tem lugares em **121 cidades** (`119` na rede + `2` em `/cidades-em-pesquisa/`); as outras **209** cidades da rede entraram pelas pesquisas, com página própria e acervo. Lugar no mapa é um extra, nunca condição para a cidade entrar.

A base foi ampliada por **ondas de pesquisa** em todos os eixos, em dois níveis: o nível principal (pesquisas sobre a própria cidade) e o segundo nível (pesquisas sobre a região, com aviso na página). A partir do [Plano 17](docs/planejamento/17-rumo-ao-piloto.md) (16/12/2026), o foco deixa de ser crescer por volume e passa a provar na fonte a parte que vai ao piloto escolar de 2027 — distinguindo fichas lidas apenas na coleta inicial por agente das fichas conferidas na fonte por releitura independente ou leitura humana (o projeto **não** afirma que todas as fichas foram conferidas na fonte). O estado atualizado e os números consolidados ficam em [docs/planejamento/00-estado-atual.md](docs/planejamento/00-estado-atual.md). As sequências didáticas dos 9 eixos estão completas; os pontos 360° dos Eixos 8 e 9 permanecem pendentes de panoramas livres conferidos.

O projeto é **pensado para dialogar com** escolas, universidades, a **SETU-PR**, o **Viaje Paraná** (Lei Estadual 21.355/2023), os **Caminhos do Peabiru** (Lei Estadual 21.046/2022 e Decreto 8.025/2024 — 84 municípios no decreto, 97 com adesão segundo a AEN em 23/06/2025), as **19 Instâncias de Governança Regional (IGRs) de turismo** (AEN, 2023), o **Sebrae/PR**, a **AMP**, associações regionais e **COMTURs**. Nenhuma instituição pública apoiou ou validou formalmente o projeto até o momento.

## Principais Recursos

- **335 lugares mapeados em 121 cidades e nos 9 eixos territoriais:** coordenadas conferidas via OpenStreetMap/Nominatim e cadastro museológico (Ibram/Wikidata), bloco de fontes e créditos de pesquisa na própria ficha, 21 fichas com acessibilidade estruturada com fonte oficial, avisos datados de situação/acesso (como regras da Terra Indígena Kaingang Apucaraninha/FUNAI, restauro da Igreja São Benedito em Antonina, situação do Parque do Ingá e alertas de cheias em União da Vitória) e direções em 1 toque (Google Maps, Waze, OSM — suprimidas em pontos em modo leitura/proteção).
- **Aulas com fotos.** Dez investigações em dois níveis. Por exemplo, `?aula=passeio` ou `?aula=castro&nivel=medio`. Na galeria ou na ficha, selecione uma imagem e crie uma comparação livre com outra. O botão de impressão gera uma folha A4 com fontes, créditos e QR. A versão HTTPS gera o link no domínio atual. A atividade do Passeio Público está disponível na web para impressão. As outras nove estão também no caderno para download. Nenhum nome de estudante é coletado.
- **Camada "Para a escola" (ODS 4 · Leis 10.639/2003 & 11.645/2008):** janela educativa sem fins comerciais nem patrocinadores reunindo as sequências didáticas completas (anos finais do fundamental e ensino médio) dos 9 eixos, a rede de 328 cidades com os 18 territórios turísticos, as 9 linhas temáticas canônicas e o explorador interativo das referências catalogadas (obras distintas e vínculos por cidade de universidades públicas e privadas, institutos científicos, IBGE, INPI, órgãos públicos, normas legais e imprensa local — totais consolidados em `/escola/`, `/dados/` e [00-estado-atual.md](docs/planejamento/00-estado-atual.md)), carregadas por eixo sob demanda, mais o bloco *"O que estudar aqui"* nas fichas.
- **26 rotas imprimíveis (14 Estaduais + 12 Regionais):** cobrindo os Eixos 1 a 9, com folhas A4 imprimíveis, mapa SVG estático, QR Code e separação estrita das travessias em modo leitura (*Caminhos do Peabiru*, *Povos Indígenas* e demais roteiros educativos sem navegação).
- **Calendário de festas (`/festas/`), 3 idiomas (`/en/`, `/es/`) e dados abertos (`/dados/`):** 313 festas fixas anuais em 165 cidades com fonte oficial, edições em inglês e espanhol geradas dos mesmos dados do português (todos os 335 lugares e 26 rotas, com indicação de `translation pending` / `traducción pendiente` onde ainda em português) e `hreflang` recíproco, e 4 conjuntos abertos em CSV/GeoJSON sob CC BY 4.0.
- **Acessibilidade (critérios WCAG 2.1 AA) e busca global:** barra persistente com `A / A+ / A++`, alto contraste, tradutor VLibras sob demanda, busca global tolerante a acentos (`busca.json`), CSP estrita sem scripts inline e medição automatizada de contraste computado e ARIA em [docs/planejamento/medicoes/a11y-2026-12-15.md](docs/planejamento/medicoes/a11y-2026-12-15.md).
- **Motor Cartográfico Vetorial (MapLibre GL dinâmico + Sprites HiDPI):** zero DOM markers para os 335 pinos, carregamento sob demanda do chunk `maplibre` e folhas de estilo/dados de modais e 2D, contorno oficial do Paraná (IBGE), camadas opcionais das **10 Mesorregiões (divisão histórica do IBGE anterior a 2017)** e **6 Grandes Rios do Paraná**, **Visão de Satélite (Esri + malha viária vetorial)**, recuperação automática de `webglcontextlost` / atualização de chunks e **Modo 2D automático** sem WebGL.
- **198 fotografias em WebP + 198 miniaturas de 280 px** (`public/fotos/thumbs/`): 171 com licença aberta ou em domínio público via páginas e API do Wikimedia Commons (CC0 1.0, Domínio Público, CC BY, CC BY-SA), com atribuição TASL completa, e 27 cedidas por escrito (3 pela Prefeitura de Itaipulândia, 3 pelo Museu de Arqueologia e Etnologia da UFPR, 3 pelo Parque das Aves, 1 pelo Museu Campos Gerais, da UEPG, 4 pela Casa da Cultura Polonesa, de São José dos Pinhais, 3 pela Secretaria de Cultura de Castro, 4 pelo Centro Cultural Castrolanda, 5 pela Divisão de Museus de Ibiporã e 1 pelo CDPH da UEPG), com crédito e registro da cessão na página Sobre. Hoje, 142 das 335 fichas de lugar têm foto principal.
- **Passaporte Paraná, Cartão-Postal PNG (3:2 e 9:16) e Display QR Code em alta resolução (A5 a 300 DPI, pronto para impressão em A5 ou A4):** sem login nem cookies (LGPD), gerados localmente no navegador para escolas, CATs, museus, hotéis e eventos.

## Governança, Ética e Proteção de Comunidades

- **Tecnologia:** [Simprax](https://www.simprax.ai) (CS Hub Tecnologia de Validação Ltda. — forma jurídica em atualização).
- **Uso Público Gratuito & Editais:** [Nossa Comunidade Sustentável (NCS)](https://www.ncs.org.br) (termo escrito entre Simprax e NCS em formalização).
- **Metodologia:** nascida no Te Amo Londrina, com a Prof.ª Eliane Aparecida Candoti (esta edição estadual ainda não passou por leitura ou revisão dela).
- **Proteção Ética e LGPD/ECA:** nenhum endereço de terreiro ou casa de matriz africana, terra indígena/tekoha, comunidade quilombola, faxinal, propriedade particular rural, pintura rupestre, garimpo em atividade ou sítio arqueológico vulnerável é publicado. Produções estudantis são anônimas (sem PII nem fotos de menores). Trabalhos com licença não comercial permanecem fora de fichas/páginas comerciais ou patrocinadas.

## Desenvolvimento Local

```bash
pnpm install
pnpm check            # typecheck + test + build + test:seo
pnpm qualidade:check  # checagem estrutural offline de src/data/ (Frente 13)
pnpm dev
```

Checagem manual de links externos (fora do CI):

```bash
pnpm links:check
```

## Licenciamento

- Código-fonte sob licença **MIT** (veja `LICENSE.md`).
- Dados abertos em `/dados/` sob **CC BY 4.0**.
- Dados cartográficos sob **IBGE (dados abertos)**, **OpenStreetMap (ODbL)**, **OpenFreeMap** e **Natural Earth (Domínio Público)**.
- Fotografias sob licenças livres individuais registradas em `src/data/fotos.json`.
- Fontes auto-hospedadas **Fraunces**, **IBM Plex Mono** e **Caveat** sob **SIL Open Font License 1.1** (`public/fontes/OFL-*.txt`).

## Edição fotográfica

A galeria em `?galeria=1` aceita uma obra por `?foto=ID`. A exposição [Dois olhares](https://ncs.org.br/te-amo-parana/?olhares=agua) tem oito pares. Cada site hospeda as próprias fotografias. A exposição consulta apenas imagens públicas da pasta `/fotos/` do domínio irmão, sem enviar o endereço de origem. A autoria, a licença e a fonte ficam ao lado da imagem. Ao editar uma obra exposta, sincronize as duas cópias de `src/data/olhares.json` e valide ambas com `pnpm test`.
