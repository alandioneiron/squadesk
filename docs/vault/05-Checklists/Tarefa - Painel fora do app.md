---
tags: [tarefa]
---
# Tarefa: o painel não cai quando o app Claude Desktop se atualiza

- **Issue:** `pendente` (ver abaixo)
- **Branch:** `limpo`
- **Fase / milestone:** 0.8.1 ([[Roteiro]])
- **Spec:** ADR-0009 no [[Registro de Decisões (ADR)]]
- **Pedido (2026-11-26):** o dono não conseguia abrir o painel pelo link. O painel tinha caído em 2026-11-25, às 20:54, junto com a atualização do app Claude Desktop. Ele tinha sido religado de dentro de um chat e, por isso, ficou preso ao app. O dono pediu a correção e o push.
- **Critérios de aceite:**
  - [x] No Windows, o instalador liga o painel pelo Explorer (`start-painel.vbs`), fora do job de quem o rodou
  - [x] Se o Explorer falhar, o instalador liga direto e avisa como religar
  - [x] O `painel.pid` aponta para o processo do painel
  - [x] Em modo de teste (`SALA_HOME`), o painel aberto pelo Explorer usa a pasta de teste e não toca a conta real
  - [x] O `publicar.mjs` diz como religar o painel do jeito certo
  - [x] Manual e referência da skill dizem como religar e o que fazer quando o link para de abrir

## Passos
- [x] Diagnóstico: painel parado; `node.exe` encerrado pelo Windows na atualização do app (evento 1002, 2026-11-25 20:54)
- [x] Prova: processo aberto de dentro do app fica num job (`IsProcessInJob` = True); aberto pelo Explorer, não
- [x] Painel real religado pelo Explorer; link testado pela rede (200, 15 chats)
- [x] Tech Lead: `instalar.mjs` (`subirPainelPeloExplorer`, `gravarPidPelaPorta`, `.vbs` de teste com a pasta de teste)
- [x] Tech Lead: mensagem do `publicar.mjs`
- [x] Tech Lead: `docs/MANUAL.md` (5.12 e 10), `references/uso-da-sala.md`, versão 0.8.1
- [x] QA E2E (Sonnet): instalador numa conta de teste, painel fora do job, atualização, `--parar-painel` (7 de 7)
- [x] `node --check`, instalador `--simular`, `claude plugin validate` e `claude plugin test` (29 de 29; a simulação viu o painel real na 8787 e não mexeu nele)
- [x] Publicar na máquina, gerar o `.skill`
- [x] Commit e push para a `main` (o dono pediu: "pode fazer essa nova versão e subir")

## Pendente no GitHub
- Abrir a issue desta tarefa e ligar a esta nota.

## Processo (obrigatório)
- [x] Docs de conhecimento lidos
- [x] Documentação viva atualizada ([[Diário de Desenvolvimento]], spec, [[Changelog]])
- [x] Checklist marcado item a item
- [x] DoD: cada linha da [[Definition of Done]] conferida para esta tarefa (o plugin só mudou a versão)
- [x] [[Log de Sessões de IA]]
