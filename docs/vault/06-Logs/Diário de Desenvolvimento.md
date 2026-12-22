---
tags: [log]
---
# Diário de Desenvolvimento

Mais recente primeiro. Use o [[Template - Log Diário]]. Seja honesto: registre falhas e resultados parciais.

## 2026-12-22 - 0.9.0: sala compacta e andamento do pedido
**Agente:** Tech Lead (Opus), Dev Plugin (Sonnet), Dev Painel Web (Sonnet), QA E2E (Sonnet), Documentador (Haiku), Revisor de Código (Sonnet)
**O quê:**
- sala compacta: mesa grande só para o Tech Lead e quem trabalha; os outros numa fileira embaixo;
- "Andamento do pedido" no `/sala` e no painel, com as tarefas guardadas em `plugin/hooks/order.ts`;
- desenho estreito para o celular e destaque mesa e linha no painel;
- manual (5.1, 5.4, 5.5, 5.12, 5.13, 7, 10 e 11), README e referências da skill;
- prints públicos refeitos com dados fictícios;
- ADR-0010.

Ver [[Tarefa - Sala compacta e andamento]].
**Por quê:** a sala mostrava quem trabalha agora, mas não em que ponto o pedido está nem se o Tech Lead dividiu o trabalho em paralelo. O dono aprovou um protótipo antes do código.
**Resultado:**
- `claude plugin validate` passou; `claude plugin test` deu 35 de 35 (6 novos).
- Revisão do Tech Lead: um agente que esperava o próprio comando em segundo plano contava como duas entregas (corrigido com `reopenTask`); as contas do `/sala` e do painel foram igualadas; o desenho ficou mais largo na Lista.
- QA E2E numa instância isolada: Lista de 1920 a 375 px, Mosaico de 1 a 16, TV, retrato 0.8.x, 13 agentes e dados ruins, sem defeito que impeça a publicação. Na TV de 720p o andamento sumia inteiro; agora fica o resumo.
- Revisor de Código: um emoji cortado ao meio na etiqueta da mesa invalidava o desenho e travava o painel inteiro, com os outros chats junto. Achado depois da primeira publicação na máquina e antes do push. Corrigido no corte do texto, no texto do SVG (que também perde códigos de cor do terminal) e no painel, que agora isola um desenho ruim; com teste novo. Lição: a revisão pedida pela [[Definition of Done]] vem antes de publicar na máquina.
- Ainda não visto no motor real: o `prompt.submit`, a retomada de um agente por mensagem e a largura do `/sala` no app. O `claude -p` desta máquina está sem login, então isso só dá para conferir depois de publicar.
- Publicado na máquina e `.skill` regerado. Os chats abertos recarregaram e gravam o retrato novo; num deles o Tech Lead aparece com "1 mesa em curso" enquanto o agente trabalha em segundo plano.
- Achado: ao publicar, o painel real já estava desligado, e a entrada na pasta Inicializar estava ativa. O app Claude Desktop tinha se atualizado na manhã do mesmo dia, mas não há registro de quando nem por que o painel parou. A causa segue em aberto (ADR-0009). O painel foi religado pelo Explorer.
- Limitação conhecida: com vários agentes em primeiro plano, o Tech Lead volta a "pensando" quando a última chamada iniciada termina (como antes).
**Docs atualizados:** `docs/MANUAL.md`, `README.md`, `plugin/web/SNAPSHOT.md`, `plugin/web/README.md`, [[Registro de Decisões (ADR)]], [[Arquitetura]], [[Glossário]], [[Changelog]], [[Roteiro]], [[Último Agente - Handoff]]
**Próximo:** ver o handoff.

## 2026-11-26 - 0.8.1: o painel não cai mais com a atualização do app
**Agente:** Tech Lead (Opus), QA E2E (Sonnet)
**O quê:**
- no Windows, o instalador liga o painel pelo Explorer (`start-painel.vbs`), fora do job de quem o rodou;
- se o Explorer falhar, liga direto e avisa;
- o PID vem da porta para o `painel.pid`;
- o `.vbs` de teste aponta para a pasta de teste;
- o `publicar.mjs`, o manual e a referência da skill dizem como religar;
- ADR-0009.

Ver [[Tarefa - Painel fora do app]].
**Por quê:** o link do painel parou de abrir. O painel tinha sido religado de dentro de um chat em 2026-11-17 e caiu em 2026-11-25, às 20:54, junto com a atualização automática do app Claude Desktop (evento 1002 do `node.exe` no mesmo segundo).
**Resultado:**
- Prova com `IsProcessInJob`: o shell do chat e um `node` aberto dele estão num job; o painel aberto pelo Explorer, não.
- O painel real foi religado pelo Explorer, e o link pela rede voltou (200, 15 chats).
- QA E2E numa conta de teste, 7 de 7: o painel ficou fora do job, o `painel.pid` bateu, a atualização não criou um segundo painel, o `--parar-painel` limpou tudo, e a conta real e a 8787 ficaram intactas.
- `claude plugin validate` passou; `claude plugin test` deu 29 de 29; o instalador `--simular` funcionou.
- Falta ver um painel sobreviver a uma atualização real do app: só dá para confirmar na próxima atualização.
**Docs atualizados:** `docs/MANUAL.md` (5.12 e 10), `skill/sala-agentes/references/uso-da-sala.md`, [[Registro de Decisões (ADR)]], [[Arquitetura]], [[Changelog]], [[Roteiro]], [[Último Agente - Handoff]]
**Próximo:** ver o handoff.

## 2026-11-17 - 0.8.0: a mesa mostra o modelo em uso e os tokens por modelo
**Agente:** Tech Lead (Opus), Dev Plugin (Sonnet), Dev Painel Web (Sonnet), QA (Haiku)
**O quê:**
- hook `turn.step`: a mesa do Tech Lead e a dos subagentes mostram o modelo que o motor usou em cada passo;
- `$.session.model()` no começo do chat e de cada turno;
- campo `byModel` no agente, no chat e no resumo do dia, com a coluna Modelos;
- o guia sem "Tech Lead (Opus)" fixo; `opusplan` vira "Opus no plano, Sonnet na execução";
- correção: o `turn.start` mexia no Tech Lead também quando o turno era de um subagente;
- ADR-0008.

Ver [[Tarefa - Modelo ao vivo]].
**Por quê:** o dono perguntou pelo `/model opusplan` e se valia uma mesa a mais para o modelo forte. A resposta foi não: uma mesa é um agente. Mas a mesa do Tech Lead precisa dizer o modelo certo; se ele trocar para Fable no chat, a mesa troca também.
**Resultado:**
- `claude plugin validate` passou; `claude plugin test` deu 29 de 29 (4 testes novos).
- Conferência visual numa instância isolada com os exemplos: divisão no cabeçalho, na linha do agente e na coluna Modelos. A 375 px a tabela do dia rola dentro do quadro, sem estourar a página. O Tech Lead corrigiu a coluna do papel, que quebrava "Dev Backend" no meio da palavra.
- Não deu para rodar o motor real antes de publicar: o `claude -p` desta máquina está sem login. O hook segue o padrão documentado (`yield* next(e)`), e a conferência real foi feita depois de publicar.
- Achado conhecido: no dia da atualização, um papel que soma chats 0.7.x mostra a divisão só da parte nova. Isso está documentado no manual, como na 0.7.0.
- Publicado na máquina, painel reiniciado, `.skill` regerado.
**Docs atualizados:** `docs/MANUAL.md` (5.1, 5.7, 5.8, 5.10, 5.12, 7), `plugin/web/SNAPSHOT.md`, [[Registro de Decisões (ADR)]], [[Arquitetura]], [[Changelog]], [[Roteiro]], [[Último Agente - Handoff]]
**Próximo:** ver o handoff.

## 2026-11-11 - 0.7.0: tokens separados em entrada, saída e cache lido
**Agente:** Tech Lead (Opus), Dev Plugin (Sonnet), Dev Painel Web (Sonnet)
**O quê:**
- campos `tokIn`, `tokOut` e `tokCache` nos agentes, no retrato e no resumo do dia;
- o detalhe aparece no `/sala` e no painel;
- manual 5.8, 5.10 e 5.12;
- ADR-0007.

Ver [[Tarefa - Tokens separados]].
**Por quê:** o dono perguntou se a contagem era de entrada ou de saída. Era a soma das duas, mais a gravação de cache, sem mostrar as partes.
**Resultado:**
- `claude plugin validate` passou; `claude plugin test` deu 25 de 25 (um teste existente foi ampliado, nenhum novo).
- Conferência visual numa instância isolada (porta de teste, chave descartável, exemplos e um retrato 0.6.x): PC e celular de 375 px, sem rolagem lateral.
- Publicado na máquina, painel reiniciado, `.skill` regerado.
- Achado: no dia da atualização, o resumo soma chats 0.6.x sem divisão, e entrada mais saída fica menor que o total. Isso foi documentado no manual. O Tech Lead trocou o "0" das colunas sem divisão por "–".
- O `claude` continua fora do PATH; os testes usaram o executável que vem com o app.
**Docs atualizados:** `docs/MANUAL.md`, `plugin/web/SNAPSHOT.md`, [[Registro de Decisões (ADR)]], [[Changelog]], [[Roteiro]], [[Último Agente - Handoff]]
**Próximo:** ver o handoff.

## 2026-11-03 - Método tech-lead-vault adotado
**Agente:** Tech Lead (Opus)
**O quê:** foram criados:
- o `CLAUDE.md` com as regras do projeto e a seção `tech-lead-vault`;
- o vault em `docs/vault`;
- os modelos de issue e de PR;
- o CI em Node.

As decisões antigas foram registradas como ADR-0002 a ADR-0006 e o changelog foi reconstruído.
**Por quê:** as regras e as decisões viviam na memória das sessões e num backup fora do git. Na mudança de máquina, isso ficou evidente.
**Resultado:** commit local na branch `limpo`, sem push.
- Os testes do plugin não rodaram nesta sessão: o comando `claude` não está no PATH da máquina nova.
- O CI só foi conferido localmente: `node --check` nos scripts e o instalador em `--simular` numa conta simulada passaram.
**Docs atualizados:** [[Home]], [[Registro de Decisões (ADR)]], [[Fluxo de Desenvolvimento]], [[Changelog]], [[Último Agente - Handoff]]
**Próximo:** OK do dono para o push e para os passos no GitHub (ver o handoff).
