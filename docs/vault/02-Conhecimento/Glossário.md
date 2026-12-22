---
tags: [conhecimento]
---
# Glossário

Termos do domínio e da arquitetura do projeto. Crie notas de referência ao lado desta e ligue-as aqui.

- **Tech Lead:** o modelo principal do chat. Planeja, delega, revisa e integra.
- **Mesa:** o lugar de um papel na sala (Dev, QA, Documentador e outros), com o modelo indicado para ele.
- **Palco:** as mesas grandes da sala, só para o Tech Lead e quem está trabalhando.
- **Fileira:** os lugares pequenos embaixo do palco, com os papéis livres e os que já entregaram.
- **Número da mesa:** com vários agentes do mesmo papel ao mesmo tempo, cada um ganha a sua mesa e um número fixo ("Dev Backend 2").
- **Pedido:** o trabalho que começa numa mensagem do usuário, quando nenhuma mesa está trabalhando, e vai até a próxima. O "Andamento do pedido" mostra as tarefas dele.
- **Papel temporário:** uma mesa criada na hora quando a descrição do agente começa com "Novo Papel: tarefa". Some quando o agente termina.
- **Equipe:** o arquivo `sala-agentes.json`, com o líder, os papéis, os modelos e as palavras que puxam tarefas para cada mesa.
- **Guia automático:** o bloco `salaAgentes` que o plugin põe no começo de cada conversa, com as mesas e a regra de delegação. `"orientar": false` desliga.
- **Retrato:** o JSON que o plugin grava para cada chat e que o painel lê. Formato em `plugin/web/SNAPSHOT.md`.
- **Painel:** o servidor web local que mostra as salas de todos os chats (modos Lista, Mosaico e TV).
- **Chave do painel:** o token do `web.json`. Vai no link `?t=` no primeiro acesso; depois fica num cookie por porta.
- **Cópia instalada:** a pasta `~/.claude/mods/sala-agentes`, que todos os chats carregam.
