---
tags: [tarefa]
---
# Tarefa: sala compacta e andamento do pedido

- **Issue:** `pendente` (ver abaixo)
- **Branch:** `limpo`
- **Fase / milestone:** 0.9.0 ([[Roteiro]])
- **Spec:** `plugin/web/SNAPSHOT.md`, ADR-0010 no [[Registro de Decisões (ADR)]]
- **Pedido (2026-12-22):** o dono perguntou o que melhorar nas mesas, no visual e no planejamento. Aprovou um protótipo interativo: só quem trabalha ocupa mesa grande, e o pedido aparece numa linha do tempo por mesa.
- **Critérios de aceite:**
  - [x] Sala compacta: mesa grande só para o Tech Lead e quem está trabalhando; os outros ficam numa fileira embaixo, com "livre" ou "✓ entregue"
  - [x] Cada mesa mostra numa etiqueta o arquivo ou comando atual
  - [x] A linha de delegação sai do Tech Lead por baixo das mesas, sem cruzar ninguém (só quando as mesas cabem numa fileira)
  - [x] "Andamento do pedido" no painel e no `/sala`: uma linha por mesa, uma barra por tarefa na cor do modelo, trechos "aguardando você", tempo e tokens, e o resumo (entregues, mesas ao mesmo tempo, tokens)
  - [x] O pedido atravessa os turnos do Tech Lead (aviso de agente que terminou não começa outro) e fica na tela até o próximo (conferido nos testes; no chat real, só depois de publicar)
  - [x] Passar o mouse numa mesa destaca a linha dela no andamento, e vice-versa (painel)
  - [x] No celular (375 px) o desenho usa a versão estreita, com texto legível e sem rolagem lateral
  - [x] O texto do pedido do usuário continua fora do retrato
  - [x] Retratos antigos (0.8.x) continuam abrindo no painel

## Passos
- [x] Tech Lead: contrato (tipos e `SNAPSHOT.md`)
- [x] Dev Plugin (Sonnet): histórico do pedido, desenho novo, retrato, testes, dados de exemplo, versão 0.9.0
- [x] Dev Painel Web (Sonnet): "Andamento do pedido", desenho estreito e destaque no `server.mjs`
- [x] Tech Lead: revisar o diff das duas mesas (agente acordado por um aviso continua a mesma tarefa; contas iguais no `/sala` e no painel; desenho mais largo no computador)
- [x] `claude plugin validate` e `claude plugin test` (35 de 35, 6 testes novos)
- [x] QA E2E (Sonnet): painel com os exemplos (PC, 375 px, mosaico, TV, retrato 0.8.x, 13 agentes, dados ruins); prints públicos refeitos
- [x] Revisor de Código (Sonnet): segurança, privacidade e robustez (corrigido: emoji cortado ao meio travava o painel)
- [x] Documentador (Haiku): `docs/MANUAL.md`, `README.md` e referências da skill
- [x] Mostrar o resultado ao usuário e esperar o OK (2026-12-22)
- [x] Publicar na máquina (`publicar.mjs`), religar o painel pelo Explorer, gerar o `.skill`
- [x] Commit e push para a `main`

## Pendente no GitHub
- Abrir a issue desta tarefa e ligar a esta nota.

## Processo (obrigatório)
- [x] Docs de conhecimento lidos
- [x] Documentação viva atualizada ([[Diário de Desenvolvimento]], spec, [[Changelog]])
- [x] Checklist marcado item a item
- [x] DoD: cada linha da [[Definition of Done]] conferida para esta tarefa
- [x] [[Log de Sessões de IA]]
