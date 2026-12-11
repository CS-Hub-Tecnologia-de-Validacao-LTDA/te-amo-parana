# Te Amo Paraná — Atlas & Guia Turístico Interativo

**Domínio oficial:** [teamoparana.com.br](https://teamoparana.com.br/) · **Projeto irmão municipal autônomo:** [teamolondrina.com.br](https://teamolondrina.com.br/)

Atlas turístico e patrimonial aberto concebido em **Edição Fundadora (Fase 1)** para apresentar o **Paraná como território integrado** — unindo as 10 cidades-polo (*Curitiba, Londrina, Maringá, Ponta Grossa, Cascavel, São José dos Pinhais, Foz do Iguaçu, Colombo, Guarapuava e Fazenda Rio Grande*) e 4 cidades-ponte históricas (*Carambeí, Castro, Lapa e Prudentópolis*) em rotas estaduais contínuas e circuitos regionais, em diálogo com a estratégia **“18 Territórios, Um Só Destino”** (SETU-PR / Viaje Paraná) e com o mapa de expansão da **Fase 2** (+18 municípios previstos, do Litoral Histórico ao Norte Pioneiro e Sudoeste).

## Principais Recursos

- **108 lugares verificados** nas 6 grandes regiões territoriais e 14 cidades paranaenses, com coordenadas conferidas no OpenStreetMap, horários, avisos reais de 2026–2027 (obras, reaberturas graduais e cancelamentos), selo de curadoria editorial em equipamentos privados/pagos e direções em 1 toque (Google Maps, Waze, OSM).
- **16 rotas prontas (9 Rotas Estaduais Integradas + 7 Circuitos Regionais):** *Linha do Café & Rota das Catedrais*, *Caminho das Tropas & Campos Gerais*, *Águas & Geopatrimônio*, *Terra de Todas as Gentes*, *Memória Negra no Paraná*, *Povos Indígenas: Território & Acervos*, *Travessia da BR-277*, *Sabores do Paraná*, *Fé & Arquitetura Sacra* e circuitos de Curitiba, Anel Metropolitano (RMC), Ponta Grossa, Norte Verde, Guarapuava & Entre Rios, Cascavel e Foz do Iguaçu.
- **Motor Cartográfico 60 fps em GPU (MapLibre GL dinâmico + Sprites HiDPI):** zero DOM markers para os 108 pinos, carregamento sob demanda do chunk `maplibre` e folhas de estilo de modais/2D, contorno oficial do Paraná (IBGE), camadas opcionais das **10 Mesorregiões (IBGE)** e **6 Grandes Rios do Paraná** (curso integral do Rio Iguaçu + Tibagi, Piquiri, Paraná, Paranapanema e Ivaí via OSM + Natural Earth), **Visão de Satélite (Esri + malha viária vetorial)** e **Modo 2D automático** sem WebGL.
- **104 fotografias de licença livre conferida** via API do Wikimedia Commons (CC0 1.0, Domínio Público, CC BY, CC BY-SA) convertidas para WebP + 104 miniaturas dedicadas de 280 px (`public/fotos/thumbs/`) com atribuição TASL completa.
- **Base Acadêmica & IGs Catalogada (v4.1):** referência a **570 trabalhos acadêmicos e dossiês oficiais do INPI catalogados** (**226 de Prioridade A em 32 cidades**, envolvendo as 11 instituições públicas de ensino superior com presença no Paraná — 7 estaduais: UEL, UEM, UEPG, UNICENTRO, UNIOESTE, UENP e UNESPAR; 3 federais: UFPR, UTFPR e UNILA; e IFPR — com **40 destaques** acessíveis diretamente no modal *Sobre o Atlas*).
- **Passaporte Paraná & Cartão-Postal PNG (3:2 e Stories 9:16):** sem cadastro, salvo localmente no navegador, com selos por cidade e desbloqueio de Rotas Estaduais.
- **Display QR Code imprimível em 300 DPI (1748 × 2480 px, A5/A4):** gerado na hora para hotéis, CATs, COMTURs, IGRs, museus e eventos, com escolha de destino (Atlas da Fase 1, Região ou Rota).

## Governança, Ética e Autoria

- **Tecnologia:** [Simprax](https://www.simprax.ai) (CS Hub Tecnologia de Validação Ltda., detentora da plataforma aberta, engenharia cartográfica e validação de boas práticas baseada em evidências).
- **Uso Público Gratuito & Editais:** [Nossa Comunidade Sustentável (NCS)](https://www.ncs.org.br).
- **Parceria Metodológica Fundadora:** Prof.ª Eliane Aparecida Candoti, em diálogo aberto com **SETU-PR** (formulação de políticas públicas), **Viaje Paraná** (serviço social autônomo de promoção), IGRs, COMTURs, associações de municípios (ASSOMEC, AMEPAR, AMUSEP, AMCG, AMOCENTRO, AMCESPAR, AMOP, AMP), Sebrae-PR e universidades públicas paranaenses.
- **Proteção Ética e Cláusula de Devolução:** nenhum endereço de terreiro ou casa de matriz africana, tekoha/aldeia indígena, residência quilombola, casa privada em colônia, abrigo de migrantes ou sítio arqueológico vulnerável é publicado; toda comunidade ou instituição referenciada dispõe de canal aberto de correção e remoção imediata.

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
- Fotografias sob licenças individuais registradas em `src/data/fotos.json`.
