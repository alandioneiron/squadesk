---
tags: [log, changelog]
---
# Changelog

Segue SemVer. As notas de release saem daqui. As versões anteriores a 0.6.0 foram reconstruídas a partir do histórico do projeto.

## Não lançado
- (nada)

## 0.9.0 - 2026-12-22
- Sala compacta (ADR-0010):
  - mesa grande só para o Tech Lead e quem está trabalhando, com o arquivo ou comando atual numa etiqueta;
  - os outros papéis numa fileira embaixo, com "livre", "✓ entregue" ou "interrompido" até o próximo pedido;
  - a área "MESAS EXTRAS" saiu: cada agente do mesmo papel ganha a sua mesa e um número que não muda;
  - versão estreita do desenho (`svgSm`) para o celular e quadros pequenos.
- Andamento do pedido, no `/sala` e no painel: uma linha por mesa e uma barra por tarefa, com as esperas pelo usuário, tempo, tokens e o resumo de tarefas entregues e mesas ao mesmo tempo. No painel, passar o mouse numa mesa destaca a linha dela, e vice-versa.
- Mudou: com agentes em segundo plano, o Tech Lead parado aparece como "delegando", com o número de mesas em curso, e não mais "ocioso".
- Correção: um agente retomado depois de sair da sala volta para a mesa dele. Antes virava "agente auxiliar" em outra mesa.
- Retratos 0.8.x continuam abrindo no painel, sem o andamento.

## 0.8.1 - 2026-11-26
- Correção (ADR-0009): no Windows, o instalador liga o painel pelo Explorer, com o `start-painel.vbs`. Antes, rodado de dentro do app Claude Desktop, o painel caía quando o app fechava ou se atualizava, e o link parava de abrir. Se o Explorer falhar, o instalador liga direto e avisa como religar.
- O `publicar.mjs`, o manual (5.12 e 10) e a referência da skill dizem como religar o painel: dois cliques no `start-painel.vbs`.

## 0.8.0 - 2026-11-17
- A mesa mostra o modelo em uso (ADR-0008):
  - cada mesa mostra o modelo em uso, informado pelo Claude Code a cada resposta; trocar o modelo do chat (`/model`) troca a mesa do Tech Lead, e com o `opusplan` ela alterna entre Opus e Sonnet;
  - tokens por modelo (`byModel`) no agente, no chat e no resumo do dia, com a coluna Modelos;
  - o guia usa o modelo em uso, em vez de "Tech Lead (Opus)" fixo.

  Retratos 0.7.x não têm `byModel`, e o painel mostra "–". A tabela do dia rola dentro do quadro no celular.
- Correção: o início de turno de um subagente não mexe mais na mesa do Tech Lead.

## 0.7.0 - 2026-11-11
- Tokens separados em entrada, saída e cache lido (ADR-0007):
  - na sala do chat: nas linhas de agente e no resumo do dia;
  - no painel web: no cartão "tokens hoje", no cabeçalho da sala, nos agentes e na tabela do dia.

  O total continua com a mesma regra. Retratos novos trazem `tokIn`, `tokOut` e `tokCache`. Resumos antigos mostram "–" nas colunas novas.
- Processo: método tech-lead-vault adotado (`CLAUDE.md`, vault em `docs/vault`, modelos de issue e PR, CI em Node). Não muda o plugin.

## 0.6.1 - 2026-10-08
- Manual completo (`docs/MANUAL.md`) para Windows, macOS e Linux, revisado contra o código.
- Fuso horário do sistema, em vez de um fixo.
- Painel:
  - cookie por porta (`sala_t_<porta>`);
  - links conforme o `host`;
  - editor de mesas só pelo `localhost`.
- Instalador:
  - `--parar-painel`;
  - num clone, usa a pasta `plugin/`;
  - valida o plugin com uma configuração temporária.

## 0.6.0 - 2026-10-08
- Primeira versão pública com o nome Squadesk, código aberto (MIT).

## 0.5.x - 2026-10-08
- Guia automático de delegação no começo de cada conversa (`/sala guia`; `"orientar": false` desliga).
- Arquivo da equipe procurado subindo as pastas.
- Arquivo da equipe aceito com BOM.
- Skill de instalação com perguntas iniciais e `instalar.mjs`.

## 0.4.x - 2026-10-07
- Painel web com os modos Lista, Mosaico (1/4/6/9/16) e TV.
- Editor de mesas no painel.
- Comandos `/sala mesas`, `/sala mesa +` e `/sala mesa -`.
- Aviso ao Tech Lead quando a equipe muda.

## 0.3.x - 2026-10-07
- Na sala:
  - tokens, cronômetro e aviso de aprovação;
  - resumo do dia e histórico;
  - outros chats;
  - papel temporário.
- Título do chat no painel; chats sem sinal há 3 minutos aparecem como "Parados".
