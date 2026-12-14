# 11 · Pendências herdadas das rodadas anteriores

Estado: aberta. Lista do que ficou para trás até 14/12/2026 e que não está coberto por outra frente.

## Objetivo

Fechar ou registrar como "não dá" cada pendência, para que nenhuma fique esquecida.

## Critério de pronto

Cada item abaixo tem um destes desfechos anotado ao lado: "no ar (PR #N)", "fora, por …" ou "movido para a frente …".

## Lista

### Cidades que já têm pesquisa e esperam só a decisão de entrar

1. **Céu Azul e Barracão**: 2 trabalhos `pronto` cada; ficaram de fora por falta de lugar com ponto. Pelo critério novo da frente 01, entram pelas pesquisas. Primeira coisa da onda 2.

### Lugares sem ponto confiável no OpenStreetMap

Pesquisados, com fonte, mas sem ponto cujo nome bata com a fonte (regra 6). Tentar de novo a cada trimestre; se o OpenStreetMap ganhar o ponto, entram.

2. Maripá: Portal Turístico.
3. São Jorge do Ivaí: Museu Municipal.
4. São Pedro do Ivaí: Bosque Municipal e Paróquia.
5. Rancho Alegre: Igreja Matriz (a cidade ainda está fora da rede; ver onda 2).
6. Céu Azul: Gruta Nossa Senhora de Lourdes.
7. Barracão: Marco das Três Fronteiras, Igreja Histórica de São José, Gruta de Santa Emília de Rodat.
8. Diamante do Norte: Parque Xibiu e Matriz São José.
9. Candidatos de rodadas anteriores: museu de Palmas; monumento e Casa da Cultura de Irati; museu e Danziger Hof de Cambé; antiga prefeitura e Oratório de Almirante Tamandaré; área de lazer de Tomazina; capela de Fênix; museu de Pitanga; memorial de Dois Vizinhos; Santa Bárbara de Bituruna; Trópico de Arapongas; santuários de Ibaiti e de Jacarezinho.

### Lugares que só entram como leitura

10. Altônia, Lagoa Xambrê: perto de sítios arqueológicos; fica só como leitura (regra 7).

### Respostas de prefeituras e lugares

11. Pedidos de endereço e acesso enviados em 14/12/2026 a Palmas, Piraquara, Loanda, Bituruna, Arapongas, Almirante Tamandaré e Ibaiti. Sem monitoramento ativo ("Apenas deixe registrado", Guilherme). Quando uma resposta chegar e o Guilherme pedir, aplicar como foi feito com o Museu do Milênio, o Parque da Serra da Baitaca, a Colônia Cecília, Jaguariaíva e o parque de Ibiporã.
12. Cambé, Fênix e Irati sem e-mail público achado; Pitanga só com telefone. Vão para a frente 03.

### Horários e acessibilidade

13. Levantamento de horários e acessibilidade das fichas foi interrompido em 14/12/2026 e movido para o roteiro (frente 02, passo 11, e frente 04, passo 8).

### Fotos

14. Fotos do Museu Histórico de Londrina recebidas por link de transferência em 14/12/2026 (o link expira em 17/12/2026). Nas palavras do Guilherme: "a gente vai mexer com isso depois". Ele salva no Drive primeiro; depois, entram com o crédito do museu (frente 02, passo 12).

### Medições que não puderam ser feitas

15. Velocidade (PageSpeed sem cota em 14/12/2026): frente 10, passo 1.
16. Portais que não abriram no comparativo: frente 10, passo 12.

### Documentos de pendência no Drive

17. Na pasta "Team Olondrina — Expansão Paraná" estão os documentos de pendências das rodadas de 11/12/2026 ("Pendências da rede de 79 cidades", "Pendências v2", "Roteiro de conferência"). Reler e trazer para esta lista o que ainda não foi feito. Não mexer nos documentos antigos (regra 19).

### Textos do site com a narrativa antiga

18. Textos do site que ainda falam em implantação "por fases" de eixos ou nas "10 maiores cidades" como portas de entrada, o que contradiz o [Norte](../NORTE.md). Alinhar num PR de site, com o texto novo dizendo que a rede cresce por ondas de pesquisa e que cada município entra pelas próprias pesquisas ou pelas da região:
    - `src/components/EscolaEixosModal.ts`, perto da linha 293 ("em implantação por fases", "Fase 1: Eixos 5 e 2; Fases 2 a 4") e da linha 677 ("As 10 maiores cidades são as portas de entrada; as demais entram como trechos ou paradas, por fases");
    - `src/components/PortfolioComturModal.ts`, perto das linhas 188 e 189 ("Implantação por fases", "Fase 1 …");
    - selo das páginas de eixo em `scripts/hubs.mjs` (linha 179, `faseLabel`), que vem de `src/data/regioes.json`; as cidades em `src/data/rede-parana.json` também têm o campo `fase` (e `papel`, como "trecho"), herdado da mesma narrativa. Decidir no PR se o campo sai dos dados ou só deixa de aparecer.
    Critério: nenhuma página gerada e nenhum painel mostra "Fase 1" a "Fase 4" nem "10 maiores cidades"; os testes passam.

## Riscos

- Pendência repetida em duas frentes. Mitigação: cada item aponta para uma frente só.

## Como conferir

- Esta lista sem item sem desfecho.
