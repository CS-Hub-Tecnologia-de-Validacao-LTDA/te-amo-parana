# Te Amo Paraná — Atlas & Guia Educativo, Cultural e Turístico Interativo

**Domínio oficial:** [teamoparana.com.br](https://teamoparana.com.br/) · **Projeto irmão municipal autônomo:** [teamolondrina.com.br](https://teamolondrina.com.br/)

Atlas educativo, cultural e turístico aberto concebido com **a escola como público principal**, integrando uma **rede de 79 cidades em 9 eixos**, que passa pelos **18 territórios turísticos** do Estado (Decreto Estadual 10.256/2025). O mapa já tem lugares nas **79 cidades e nos 9 eixos**, em implantação por fases:

- **Fase 1 (piloto com sequências didáticas completas — fundamental e médio):** Eixo 5 (*Norte do Café e da Ferrovia*) e Eixo 2 (*Caminho das Tropas e Campos Gerais*).
- **Fase 2:** Eixo 1 (*Porto e Serra do Mar*), Eixo 7 (*Grande Curitiba, a Encruzilhada*) e Eixo 3 (*Caminhos do Peabiru — em modo leitura e acervo*).
- **Fase 3:** Eixo 6 (*Oeste, Lago e Fronteira com o Sudoeste*).
- **Fase 4:** Eixo 4 (*Araucária, Erva-Mate e Vale do Iguaçu*).
- **Rede ampliada:** 30 cidades novas e os Eixos 8 (*Noroeste: Arenito, Colonização e Rio Paraná*) e 9 (*Centro: Vale do Ivaí*) entraram no mapa com um lugar de leitura por cidade (31 lugares, com fonte e crédito à pesquisa) e com o acervo de pesquisas na aba *Rede & Territórios* de Para a escola. As sequências didáticas, as fotos livres e os pontos 360° dos Eixos 8 e 9 ainda estão em preparação.

O projeto é **pensado para dialogar com** escolas, universidades, a **SETU-PR**, o **Viaje Paraná** (Lei Estadual 21.355/2023), os **Caminhos do Peabiru** (Lei Estadual 21.046/2022 e Decreto 8.025/2024 — 97 municípios), as **19 Instâncias de Governança Regional (IGRs) de turismo** (AEN, 2023), o **Sebrae/PR**, a **AMP**, associações regionais e **COMTURs**. Nenhuma instituição pública apoiou ou validou formalmente o projeto até o momento.

## Principais Recursos

- **215 lugares mapeados nas 79 cidades e nos 9 eixos territoriais:** coordenadas conferidas via OpenStreetMap/Nominatim, bloco de fontes e créditos de pesquisa na própria ficha, avisos datados de situação/acesso (como regras da Terra Indígena Kaingang Apucaraninha/FUNAI, obras no Solar do Barão, restauro da Igreja São Benedito em Antonina, situação do Parque do Ingá e alertas de cheias em União da Vitória) e direções em 1 toque (Google Maps, Waze, OSM — suprimidas em pontos em modo leitura/proteção).
- **Camada "Para a escola" (ODS 4 · Leis 10.639/2003 & 11.645/2008):** janela educativa sem fins comerciais nem patrocinadores reunindo as sequências didáticas completas (anos finais do fundamental e ensino médio) dos Eixos 5 e 2, a estrutura dos 9 eixos, a rede de 79 cidades com os 18 territórios turísticos, as 6 linhas temáticas e o explorador interativo dos **1090 trabalhos catalogados** de universidades públicas e privadas, do Paraná e de outros estados, além de documentos do INPI (895 prontos — 326 texto-base + 569 leitura complementar —, 15 prontos com ressalva de dados divergentes e 180 em conferência, todos de acesso público com crédito e link, nas cidades da rede — mais o bloco *"O que estudar aqui"* nas fichas).
- **18 rotas (11 Estaduais + 7 Regionais):** cobrindo os Eixos 1 a 7, incluindo *Porto & Serra do Mar*, *Caminho das Tropas & Campos Gerais*, *Caminhos do Peabiru (Modo Leitura)*, *Norte do Café & Ferrovia*, *Memória Negra* e *Povos Indígenas* (em modo leitura e museus públicos).
- **Motor Cartográfico 60 fps em GPU (MapLibre GL dinâmico + Sprites HiDPI):** zero DOM markers para os 215 pinos, carregamento sob demanda do chunk `maplibre` e folhas de estilo/dados de modais e 2D, contorno oficial do Paraná (IBGE), camadas opcionais das **10 Mesorregiões (divisão histórica do IBGE anterior a 2017)** e **6 Grandes Rios do Paraná**, **Visão de Satélite (Esri + malha viária vetorial)**, recuperação automática de `webglcontextlost` / atualização de chunks e **Modo 2D automático** sem WebGL.
- **122 fotografias de licença livre conferida** via API do Wikimedia Commons (CC0 1.0, Domínio Público, CC BY, CC BY-SA) em WebP + 122 miniaturas de 280 px (`public/fotos/thumbs/`) com atribuição TASL completa.
- **Passaporte Paraná, Cartão-Postal PNG (3:2 e 9:16) e Display QR Code 300 DPI (A5/A4):** sem login nem cookies (LGPD), gerados localmente no navegador para escolas, CATs, museus, hotéis e eventos.

## Governança, Ética e Proteção de Comunidades

- **Tecnologia:** [Simprax](https://www.simprax.ai) (CS Hub Tecnologia de Validação Ltda. — forma jurídica em atualização).
- **Uso Público Gratuito & Editais:** [Nossa Comunidade Sustentável (NCS)](https://www.ncs.org.br) (termo escrito entre parceiros em formalização).
- **Parceria Metodológica:** Prof.ª Eliane Aparecida Candoti (parceira fundamental da metodologia nascida em Londrina).
- **Proteção Ética e LGPD/ECA:** nenhum endereço de terreiro ou casa de matriz africana, terra indígena/tekoha, comunidade quilombola, faxinal, propriedade particular rural, pintura rupestre, garimpo em atividade ou sítio arqueológico vulnerável é publicado. Produções estudantis são anônimas (sem PII nem fotos de menores). Trabalhos com licença não comercial permanecem fora de fichas/páginas comerciais ou patrocinadas.

## Desenvolvimento Local

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm build
pnpm dev
```

## Licenciamento

- Código-fonte sob licença **MIT** (veja `LICENSE.md`).
- Dados cartográficos sob **IBGE (dados abertos)**, **OpenStreetMap (ODbL)**, **OpenFreeMap** e **Natural Earth (Domínio Público)**.
- Fotografias sob licenças livres individuais registradas em `src/data/fotos.json`.
