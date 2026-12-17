# Antes de mexer no Te Amo Paraná

Este arquivo vale para qualquer agente (Claude, Gemini, Codex ou outro) e para pessoas. Leia nesta ordem antes do primeiro commit:

1. [docs/NORTE.md](docs/NORTE.md): para quem é o site, o que já está decidido e o que não vale mais.
2. [docs/planejamento/regras.md](docs/planejamento/regras.md): as 27 regras. Elas valem em todo PR.
3. [docs/planejamento/decisoes.md](docs/planejamento/decisoes.md): as decisões do Guilherme, com data e palavras dele.

## O que não pode regredir

Combinados do Guilherme em 17/12/2026 (decisão D22, regras 26 e 27):

- **Revisado por agente até a revisão humana.** Todo o conteúdo do site, inclusive o das cidades do NRE de Londrina, diz que foi revisado por agente e ainda não passou por revisão humana. A faixa (`src/lib/revisao.ts`) aparece na capa, no mapa, em todas as páginas e em inglês e espanhol. Cada ficha mostra "Revisado por agente em <data>". Não tire, não esconda e não reescreva essa faixa. Ela só sai depois do ok da Prof.ª Eliane e de uma decisão nova do Guilherme em `decisoes.md`.
- **Três níveis, com nomes fixos.** "Revisada por agente" (sem `conf`), "Conferida na fonte por agente" (`conf: "claude"`) e "Conferida na fonte por pessoa" (`conf: "humano"`, com nome e data de quem leu). Nunca escreva "conferida" sozinho no site, e nunca marque `conf: "humano"` sem uma pessoa ter lido.
- **Piloto no NRE de Londrina.** O escopo do piloto são os 19 municípios do NRE de Londrina; as aulas são em Londrina, Cambé, Ibiporã, Rolândia e Tamarana. Não troque esse escopo nem volte à lista de 15 candidatas sem decisão nova do Guilherme.
- **Londrina aponta para o Te Amo Londrina.** O acervo completo de Londrina fica em `https://ncs.org.br/te-amo-londrina/`; aqui a cidade só aponta para lá.

`tests/revisao-agente.test.mjs` falha se algum desses pontos sumir. Não afrouxe esse teste para um PR passar: se ele quebrou, o PR é que precisa mudar.

## Como trabalhar

- Um PR por tarefa, com CI verde (`pnpm check`). PR que mexe em `src/data/` segue o modelo de descrição da regra 24.
- Nada de e-mail, contato ou publicação em nome do Guilherme (regra 17).
- Toda conversa com prefeitura, museu, parque ou outro gestor entra no [registro de contatos](trabalho/pedidos/protocolo-de-contatos.md), sem e-mail nem nome de servidor no repositório.
- Lote de pesquisa ou de leitura só mescla depois do alarme de lote (regra 25).
