---
tags: [coordenacao, adr]
---
# Registro de Decisões (ADR)

Toda decisão de arquitetura ou tecnologia ganha uma entrada. Crie o ADR a partir do [[Template - ADR]] e mantenha aqui o próximo número.

As decisões 0002 a 0006 foram tomadas antes de o vault existir. Elas foram registradas aqui em 2026-11-03, com a data em que passaram a valer.

Próximo número: **ADR-0011**

| ADR | Data | Decisão | Status |
|---|---|---|---|
| ADR-0001 | 2026-11-03 | Adotar o método tech-lead-vault no modo Adotar | Aceito |
| ADR-0002 | 2026-10-07 | Editar só em `plugin/` e publicar na máquina com `scripts/publicar.mjs` | Aceito |
| ADR-0003 | 2026-10-07 | Carregar o plugin por `CLAUDE_CODE_PLUGIN_DIRS`, não pelo marketplace | Aceito |
| ADR-0004 | 2026-10-08 | Nome público Squadesk; manter os nomes técnicos `/sala` e `sala-agentes` | Aceito |
| ADR-0005 | 2026-10-08 | Repositório público limpo: sem dados pessoais, prints do QA fora do git | Aceito |
| ADR-0006 | 2026-10-08 | Painel web com chave por porta e edição de mesas só pelo próprio PC | Aceito |
| ADR-0007 | 2026-11-11 | Tokens separados em campos novos; o total e a sua regra não mudam | Aceito |
| ADR-0008 | 2026-11-17 | A mesa mostra o modelo em uso, lido do motor a cada passo; sem mesa a mais para o modelo forte | Aceito |
| ADR-0009 | 2026-11-26 | No Windows, o instalador liga o painel pelo Explorer, fora do job de quem o rodou | Aceito |
| ADR-0010 | 2026-12-22 | Sala compacta e andamento do pedido, a partir das tarefas que a sala já recebe | Aceito |

## ADR-0001 - Adotar o método tech-lead-vault
- **Data:** 2026-11-03
- **Status:** Aceito
- **Contexto:** o projeto já tinha processo: publicação testada, testes, a equipe da Sala e um backup de contexto. Mas as regras e as decisões viviam na memória das sessões e num backup fora do git, e uma sessão nova numa máquina nova não as achava.
- **Decisão:** adotar o método no modo **Adotar**:
  - o vault em `docs/vault` é a memória;
  - o GitHub é o fluxo;
  - toda sessão termina com um handoff.

  O que já existia continua valendo. O roteamento de modelos fica com a própria Sala dos Agentes.
- **Alternativas:**
  - modo Install completo: duplicaria o roteamento e mudaria o fluxo de branches;
  - deixar como estava: as regras continuariam fora do repositório.
- **Consequências:**
  - o vault é público junto com o código, então segue a regra de dados pessoais (ADR-0005);
  - labels, quadro, proteção da `main` e releases esperam o OK do dono;
  - ver a seção `tech-lead-vault` do `CLAUDE.md`.

## ADR-0002 - Editar só em `plugin/`, publicar com `publicar.mjs`
- **Data:** 2026-10-07
- **Status:** Aceito
- **Contexto:** todos os chats carregam a cópia instalada e a recarregam sozinhos (`CLAUDE_CODE_PLUGIN_DIR_WATCH=1`). Um arquivo salvo pela metade quebra a sala em todos eles. Outros chats já tinham editado a cópia instalada direto.
- **Decisão:** a fonte é `plugin/`, neste repositório. `node scripts/publicar.mjs` valida, testa e copia. Ele recusa a cópia se a pasta instalada foi editada por fora; os hashes ficam em `.publicado.json`.
- **Consequências:** toda entrega sobe a `version` do `plugin.json`, e o rodapé da sala mostra a versão de cada chat.

## ADR-0003 - Carregar o plugin por variável de ambiente
- **Data:** 2026-10-07
- **Status:** Aceito
- **Contexto:** pelo marketplace, o cache prendia os chats numa versão velha do plugin.
- **Decisão:** o instalador grava duas variáveis no bloco `env` do `~/.claude/settings.json`:
  - `CLAUDE_CODE_PLUGIN_DIRS` com a pasta do plugin;
  - `CLAUDE_CODE_PLUGIN_DIR_WATCH=1`.
- **Consequências:** a atualização chega a todos os chats sem reiniciar. O instalador precisa mexer no `settings.json` com cuidado: grava pelo link e nunca apaga arquivo fora do pacote.

## ADR-0004 - Nome público Squadesk
- **Data:** 2026-10-08
- **Status:** Aceito
- **Contexto:** o projeto ia virar código aberto e precisava de um nome próprio, sem ligação com empresas.
- **Decisão:** a marca é **Squadesk**. Continuam iguais:
  - os comandos `/sala`;
  - o arquivo `sala-agentes.json`;
  - o id do plugin, `sala-agentes`.
- **Consequências:** quem já usava não precisa mudar nada. A documentação explica que "Sala dos Agentes" e Squadesk são o mesmo projeto.

## ADR-0005 - Repositório público sem dados pessoais
- **Data:** 2026-10-08
- **Status:** Aceito
- **Contexto:** a história antiga tinha e-mail pessoal e nomes de empresa. Os prints do QA mostravam chats reais e a chave do painel.
- **Decisão:**
  - repositório novo, com história limpa;
  - commits com o e-mail `noreply` do GitHub, configurado só neste repo;
  - documentação sem caminhos de máquina;
  - `docs/prints/qa-*` e `_backup-contexto/` no `.gitignore`.
- **Consequências:** antes de cada push, conferir os prints e os textos novos. Ver [[Riscos]].

## ADR-0006 - Painel com chave por porta e edição só local
- **Data:** 2026-10-08
- **Status:** Aceito
- **Contexto:** o painel mostra os chats para a rede local (celular, TV), e o editor de mesas grava arquivos no disco.
- **Decisão:**
  - o painel exige a chave do `web.json` no primeiro acesso;
  - depois guarda um cookie `sala_t_<porta>`; o antigo `sala_t` continua aceito;
  - o editor de mesas só funciona pelo `localhost`, salvo com `allowRemoteEdit`.
- **Consequências:** cada aparelho abre o link completo uma vez. Num navegador novo, o endereço sem `?t=` mostra "Acesso negado". Os detalhes estão no `docs/MANUAL.md`, seção 5.12.

## ADR-0007 - Tokens separados sem mudar o total
- **Data:** 2026-11-11
- **Status:** Aceito
- **Contexto:** o dono quis saber se a contagem era de entrada ou de saída. O total somava entrada nova, gravação de cache e saída, sem mostrar as partes, e deixava a leitura de cache de fora sem dizer quanto era.
- **Decisão:** três campos novos em cada agente, no retrato e no resumo do dia:
  - `tokIn`: entrada nova mais gravação de cache;
  - `tokOut`: saída;
  - `tokCache`: leitura de cache, fora do total.

  O campo `tokens` continua com a mesma regra (`tokIn + tokOut`). O desenho da sala, a lista de chats, o Mosaico e a TV continuam só com o total.
- **Alternativas:**
  - somar o cache lido no total: o número inflaria sem refletir o custo, que é cerca de 10% do normal;
  - trocar `tokens` por um objeto: quebraria painéis e retratos 0.6.x.
- **Consequências:** retratos antigos não têm os campos, e o painel trata a falta como zero, sem detalhe. Chats abertos antes da 0.7.0 só separam os turnos novos. Contrato em `plugin/web/SNAPSHOT.md`.

## ADR-0008 - A mesa mostra o modelo em uso
- **Data:** 2026-11-17
- **Status:** Aceito
- **Contexto:** o dono perguntou se a skill tinha o `/model opusplan` (Opus no plano, Sonnet na execução) e se valia uma mesa a mais para mostrar quando o modelo forte está em uso. A mesa do Tech Lead mostrava o modelo fixo do arquivo da equipe (`lider.modelo`): dizia "Opus" mesmo com o Sonnet executando, ou com o chat trocado para Fable.
- **Decisão:**
  - **Sem mesa a mais.** Uma mesa é um agente, com contexto e tarefa próprios. No `opusplan` é o mesmo agente e a mesma conversa, só com outro modelo. Uma segunda mesa daria a impressão de uma delegação que não houve e dividiria os tokens de um agente só.
  - **O modelo vem do motor.** A cada passo, o `turn.step` informa o modelo resolvido para aquele pedido. A mesa do Tech Lead e a dos subagentes mostram esse modelo. O `lider.modelo` do arquivo vira só o valor até a primeira resposta. No começo do chat e de cada turno, o `$.session.model()` adianta o valor; com `opusplan`, quem decide é o passo.
  - **Tokens por modelo.** Os tokens de cada passo (`usage` do `TurnStepResult`) vão para um campo novo, `byModel`, no agente, no chat e no resumo do dia. O total e a sua regra não mudam (ADR-0007).
  - O guia não fixa mais "Tech Lead (Opus)": usa o modelo em uso.
- **Alternativas:**
  - uma mesa "Tech Lead (Opus)" e outra "Tech Lead (Sonnet)": recusada pelos motivos acima;
  - ler o modelo só no `turn.complete`: o `usage.model` é o do último pedido do turno, e a mesa só mudaria no fim da resposta;
  - para o modelo forte de verdade como outro agente, já existe o caminho de uma mesa como "Arquiteto (Opus)": recebe só o resumo da tarefa e costuma sair mais barato que o `opusplan` em conversa longa.
- **Consequências:**
  - o `turn.step` fica no caminho de toda resposta: o hook só lê, repassa o fluxo sem mexer e protege o próprio código com try/catch;
  - retratos 0.7.x não têm `byModel`, e o painel mostra "–";
  - chats abertos antes da 0.8.0 só dividem por modelo os turnos novos.

  Contrato em `plugin/web/SNAPSHOT.md`.

## ADR-0009 - Ligar o painel pelo Explorer no Windows
- **Data:** 2026-11-26
- **Status:** Aceito
- **Contexto:** o link do painel parou de abrir. O painel tinha sido religado de dentro de um chat do app Claude Desktop e, em 2026-11-25, caiu junto com a atualização automática do app. No Windows, todo processo aberto de dentro do app fica no job dele (`IsProcessInJob` = True) e morre quando o app fecha. O `spawn` do Node com `detached: true` não tira o processo do job. O instalador ligava o painel assim, e quem o roda pela skill está dentro do app.
- **Decisão:** no Windows, o instalador liga o painel pedindo ao Explorer que abra o `start-painel.vbs`, o mesmo arquivo da pasta Inicializar. O processo nasce do shell do Windows, fora do job. O Explorer não devolve o PID: o instalador espera o `/health` e acha o PID pela porta para o `painel.pid`. Se o Explorer falhar, liga direto e avisa como religar. Em modo de teste, o `.vbs` aponta a pasta pessoal para a de teste.
- **Alternativas:**
  - `Win32_Process.Create` (WMI): também nasce fora do job, mas não herda o ambiente e depende do WMI;
  - tarefa agendada: cria uma configuração persistente na conta só para ligar um processo;
  - `CREATE_BREAKAWAY_FROM_JOB`: o Node não expõe, e falha quando o job não permite.
- **Consequências:**
  - quem religa o painel à mão no Windows deve usar o Explorer (dois cliques no `.vbs`), não o terminal de um chat. O manual e o `publicar.mjs` dizem isso;
  - no macOS e no Linux nada muda: o `detached` já cria uma sessão própria.

## ADR-0010 - Sala compacta e andamento do pedido
- **Data:** 2026-12-22
- **Status:** Aceito
- **Contexto:** a sala respondia "quem está fazendo o quê agora", mas não "em que ponto o pedido está". As mesas livres ocupavam o mesmo espaço das ocupadas, e com 6 papéis a sala passava da tela. O agente sumia 15 s depois de entregar, sem deixar rastro do que fez. O dono quer ver se o Tech Lead pôs as mesas em paralelo ou fez tudo sozinho.
- **Decisão:**
  - **Mesa grande só para quem trabalha.** O Tech Lead e os agentes em curso ficam no palco. Os outros papéis ficam numa fileira embaixo, com "livre" ou "✓ entregue" até o próximo pedido.
  - **O pedido guarda as suas tarefas.** Um pedido começa numa mensagem do usuário quando nenhuma mesa está trabalhando. Ele atravessa os turnos seguintes do Tech Lead (aviso de agente que terminou, continuação) e fica na tela até o próximo. A origem da mensagem vem do `prompt.submit`, que o plugin só observa.
  - **Quadro e linha do tempo numa vista só.** Uma linha por mesa e uma barra por tarefa. O primeiro esboço tinha as duas separadas e repetia os mesmos dados.
  - **Dois desenhos no retrato.** `svg` (760 de largura) e `svgSm` (380): o SVG entra na página como imagem e não sabe a largura da tela, e encolher o grande deixava o texto ilegível no celular.
  - O texto do pedido do usuário continua fora do retrato. A linha do Tech Lead não tem rótulo.
- **Alternativas:**
  - coluna "Planejado", com o que ainda não foi delegado: depende de o Tech Lead anunciar o plano por uma ferramenta própria, o que gasta tokens. Fica para uma versão futura;
  - cada mensagem do usuário começa um pedido novo: uma pergunta no meio do trabalho apagaria o andamento;
  - o painel desenhar a sala: exigiria duas cópias do código de desenho.
- **Consequências:**
  - o retrato cresce (um desenho a mais e até 80 tarefas por pedido);
  - o andamento é só do pedido atual; o histórico do dia continua no resumo;
  - retratos 0.8.x não têm os campos novos: o painel esconde o andamento e usa o desenho antigo.

  Contrato em `plugin/web/SNAPSHOT.md`.
