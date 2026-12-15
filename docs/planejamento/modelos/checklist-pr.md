# Modelo: checklist de um PR do plano

Cole no corpo do PR e marque cada item.

## Antes de abrir

- [ ] A mudança é de uma frente só e o arquivo da frente foi citado no PR.
- [ ] Nenhum dado novo sem fonte lida na própria tarefa (regra 1).
- [ ] Nenhum lugar sensível com ponto no mapa (regra 7).
- [ ] Nenhuma palavra proibida (regra 8) e nenhuma URL com `parana.pr.gov.br` (regra 13).
- [ ] Nenhuma dependência nova e nenhum teste afrouxado; só constantes de contagem mudaram (regra 14).
- [ ] `pnpm check` (`typecheck` + `test` + `build` + `test:seo`) passou local sem erros.
- [ ] Nenhum outro PR aberto mexe nos mesmos arquivos de `src/data/` (frente 12, passo 5). Se houver, esperar e atualizar a branch a partir da `main`.
- [ ] Todos os lugares que mostram contagem (página inicial, `/escola/`, imagem de compartilhamento, textos fixos) batem com os números novos.
- [ ] A saída dos agentes e o relatório estão em `trabalho/ondas/onda-N/` no mesmo PR.

## Corpo do PR

PR que mexe em `src/data/` usa o modelo [pr-dados.md](pr-dados.md) (regra 24). Para os outros, basta o que segue.

- **Antes:** o que a pessoa via no site.
- **Depois:** o que passa a ver.
- **Como:** os arquivos tocados e o script usado.
- **Números:** cidades, lugares e trabalhos antes e depois.

## Depois de mesclar

- [ ] CI `verificar` verde e publicação da Cloudflare Pages concluída.
- [ ] 3 páginas conferidas no ar com `?v=<data>`.
- [ ] Linha de estado atualizada no arquivo da frente (`Estado: … (PR #N)`).
- [ ] Números atualizados em `00-estado-atual.md` e em [placar.md](../placar.md), se mudaram.
- [ ] Se algo errado aparecer no ar: reverter o PR inteiro (frente 12, passo 9) e reabrir a onda, em vez de consertar no ar item por item.
