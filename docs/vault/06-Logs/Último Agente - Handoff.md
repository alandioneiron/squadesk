---
tags: [log, handoff]
---
# Último Agente - Handoff

> Arquivo vivo. O último agente o reescreve no fim de toda sessão. É a primeira nota a ler depois da [[Home]]. O histórico fica no [[Log de Sessões de IA]] e no [[Diário de Desenvolvimento]].
>
> Esta nota é pública. Detalhes da máquina (caminhos, links do painel, contas) ficam no backup local `_backup-contexto/`, fora do git.

## Última atualização
- **Quando:** 2026-12-22
- **Quem:** Tech Lead (Opus)
- **Sessão:** 0.9.0, sala compacta e andamento do pedido

## Publicado agora
- **GitHub:** a `main` está na 0.9.0. As tags e as releases ainda não existem.
- **Máquina do dono:** plugin 0.9.0 instalado e `.skill` regerado. O painel foi religado pelo Explorer em 2026-12-22, fora do app.
- **0.8.0 conferida no chat real:** `/model fable` e depois `/model opus` trocaram a mesa do Tech Lead, e a divisão "Fable · Opus" apareceu no agente, no chat e no resumo do dia.

## Em andamento
- Conferir a 0.9.0 em chats reais (passo 1 abaixo). O desenho novo e o "N mesas em curso" já foram vistos num chat real.

## Esperando o usuário
- OK para cada passo no GitHub: labels, milestones, quadro, proteção da `main`, tags das versões e release com o `dist/sala-agentes.skill`.
- Pôr o Claude Code CLI no PATH. Até lá, os testes rodam com o executável que vem com o app desktop (a pasta muda a cada versão do app).
- Fazer login no `claude -p` desta máquina, para testar hooks no motor real antes de publicar.

## Próximos passos (na ordem)
1. Conferir num chat real: o pedido novo começa na mensagem do usuário e atravessa os avisos dos agentes; um agente retomado volta para a mesa dele; o desenho cabe no `/sala`.
2. Descobrir por que o painel estava desligado em 2026-12-22 (causa em aberto; o app tinha se atualizado naquela manhã). Na próxima atualização do app, conferir antes e depois se ele continua no ar (ADR-0009). Se cair de novo, registrar a hora de início e de parada num log do painel.
3. Para religar o painel no Windows, sempre pelo Explorer (`start-painel.vbs`), nunca pelo terminal de um chat.
4. O CI avisa que `actions/checkout@v4` e `actions/setup-node@v4` miram o Node 20, que está obsoleto. Quando mexer no workflow, suba as duas para a versão seguinte.
5. Abrir as candidatas do [[Roteiro]] como issues, a partir do [[Template - Tarefa]].
