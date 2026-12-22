# Formato do retrato de cada chat (v1)

Cada chat com a Sala dos Agentes grava, a cada ~1,5 s quando algo muda (e a cada minuto mesmo sem mudança, para o painel saber que o chat segue aberto), um arquivo:

`~/.claude/sala-agentes/live/<sessionId>.json`

`~` é a pasta pessoal: `C:\Users\<você>` no Windows, `/Users/<você>` no macOS, `/home/<você>` no Linux.

Quem grava: o plugin (`hooks/register.tsx`). Quem lê: o painel web do Squadesk (`web/server.mjs`) e o próprio plugin (seção "Outros chats").
Todos os textos são dados não confiáveis para HTML: sempre escapar; o `svg` só vai para a página como `<img src="data:image/svg+xml,...">` (nunca inline, para nada nele executar).

```ts
type Snapshot = {
  v: 1
  id: string              // id da sessão (nome do arquivo sem .json)
  title: string           // título do chat (o da barra lateral do app); '' até existir
  project: string         // nome da pasta do projeto (basename do cwd)
  cwd: string             // pasta do projeto (caminho absoluto); o editor de mesas grava em <cwd>/.claude/sala-agentes.json
  startedAt: number       // ms epoch: quando a sala carregou neste chat
  updatedAt: number       // ms epoch: última gravação
  ended: boolean          // true quando o chat foi encerrado
  version: string         // versão do plugin (plugin.json)
  team: {
    lead: string          // nome do líder
    leadModel: string     // modelo do líder ('' se não definido)
    source: string        // caminho do arquivo da equipe em uso, ou "padrão"
    roles: { name: string; model: string; keywords?: string[]; aliases?: string[] }[]  // keywords/aliases: o painel trata a falta como []
  }
  svg: string             // desenho da sala, SVG completo (viewBox 760 x altura variável)
  svgSm?: string          // desde a 0.9.0: o mesmo desenho em 380 de largura (2 mesas por fileira), para telas e quadros estreitos. Ausente em retratos antigos: use `svg`
  spots?: Spots           // desde a 0.9.0: onde cada mesa e cada lugar da fileira de baixo está em `svg`, nas unidades do viewBox
  spotsSm?: Spots         // idem, para `svgSm`
  order?: OrderView       // desde a 0.9.0: tarefas do pedido atual ("Andamento do pedido"). Ausente em retratos antigos e antes do primeiro pedido
  busy: number            // agentes trabalhando agora
  waiting: number         // agentes aguardando aprovação do usuário
  tokens: number          // tokens do chat até agora (soma dos agentes) = entrada nova + gravação de cache + saída
  tokIn: number           // entrada nova + gravação de cache (parte de `tokens`). Ausente em retratos antigos (plugin 0.6.x): a página trata como 0
  tokOut: number          // saída (parte de `tokens`). Idem
  tokCache: number        // leitura de cache; NÃO entra em `tokens`. Idem
  byModel?: Record<string, number>  // desde a 0.8.0: tokens do chat por nome de modelo, {"Opus": 120000, "Sonnet": 395000}; soma dos `byModel` dos agentes; mesma regra de `tokens` (entrada + saída, sem o cache lido). Ausente em retratos 0.7.x e sem dado. A página só mostra a divisão com 2+ modelos
  agents: {
    key: string           // id estável da linha
    title: string         // "Tech Lead", "Dev Backend 2", "QA Android"
    model: string         // "Opus" | "Sonnet" | "Haiku" | "Fable" | "". Desde a 0.8.0 é o modelo EM USO (o do chat, se o dono troca de modelo ou usa `opusplan`); antes era o fixo da equipe
    activity: string      // livre|ocioso|pensando|lendo|editando|comando|delegando|aprovacao|concluido
    label: string         // rótulo pronto em português ("editando", "aguardando você")
    color: string         // cor do status, #RRGGBB
    detail: string        // o que toca agora: arquivo, comando, busca
    task: string          // a tarefa recebida ('' no Tech Lead: o texto do pedido do usuário não sai do PC)
    taskStart: number     // ms epoch do início da tarefa atual; 0 = sem tarefa
    tokens: number        // tokens deste agente (atualiza ao fim de cada turno dele)
    tokIn: number         // entrada nova + gravação de cache deste agente (opcional: retratos antigos não têm)
    tokOut: number        // saída deste agente (opcional)
    tokCache: number      // leitura de cache deste agente; fora de `tokens` (opcional)
    byModel?: Record<string, number>  // desde a 0.8.0: tokens deste agente por modelo (soma = `tokens`); ausente em retratos 0.7.x
    temp: boolean         // papel temporário (não está no arquivo da equipe)
    trail: { op: string; what: string }[]  // histórico: op = leu|editou|rodou|buscou|abriu; mais recente por último
  }[]
  log: { at: number; text: string }[]   // últimos eventos, mais recente por último (sem o texto dos pedidos)
  daily: { date: string; roles: { role: string; tasks: number; ms: number; tokens: number; tokIn?: number; tokOut?: number; tokCache?: number; byModel?: Record<string, number> }[] }  // tokIn/tokOut/tokCache: mesma divisão de `tokens`; ausentes em retratos antigos; byModel (0.8.0): tokens do papel no dia por modelo, ausente em dias gravados antes (a coluna "Modelos" mostra "–"); resumo do dia deste chat; date = YYYY-MM-DD (dia gravado pelo plugin); a página compara com o "hoje" no fuso do navegador
}
```

```ts
// Áreas para a página sobrepor ao <img> (destaque ao passar o mouse). `row` casa com `order.rows[].key`.
type Spots = { w: number; h: number; list: { row: string; x: number; y: number; w: number; h: number }[] }

type OrderView = {
  start: number           // ms epoch: começo do pedido
  cut: number             // tarefas de mesa mais antigas que ficaram de fora (limite de 80 por pedido, contando os turnos do líder); 0 = nenhuma. Não entram nas contas, só no aviso
  rows: {                 // uma linha por mesa que trabalhou no pedido; Tech Lead primeiro, depois a ordem da equipe, depois os temporários
    key: string           // 'lead' ou '<id do papel>#<número>', ex.: 'dev-backend#2'
    title: string         // "Tech Lead", "Dev Backend 2"
    model: string         // modelo da tarefa mais recente
    lead: boolean
    tasks: {              // em ordem de início
      label: string       // a tarefa recebida, sem o "Papel: "; '' no Tech Lead (o texto do pedido não sai do PC)
      model: string       // "Opus" | "Sonnet" | "Haiku" | "Fable" | "": dá a cor da barra
      start: number       // ms epoch
      end: number         // ms epoch; 0 = em curso
      tokens: number      // entrada + saída; 0 até o fim do turno
      waits: [number, number][]  // trechos aguardando o usuário; fim 0 = aberto
      away?: [number, number][]  // só no Tech Lead: parado à espera das mesas; fim 0 = aberto
      aborted?: boolean   // interrompida
    }[]
  }[]
}
```

Regras do pedido: ele começa numa mensagem do usuário quando nenhuma mesa está trabalhando, atravessa os turnos seguintes do Tech Lead (aviso de agente que terminou, continuação) e fica na tela até o próximo. Fim do eixo do tempo: agora, se alguma tarefa tem `end` 0; senão, o maior `end`. Num chat encerrado ou sem sinal, use `updatedAt` no lugar de "agora".

Configuração do painel (gravada pelo servidor, lida pelo plugin para mostrar o link):

`~/.claude/sala-agentes/web.json` → `{ "port": 8787, "host": "0.0.0.0", "token": "<aleatório>", "urls": ["http://192.168.x.y:8787/?t=<token>", ...] }`

`urls` acompanha o `host`: `127.0.0.1`, `::1` ou `localhost` → só `http://localhost:<porta>/?t=<token>`; IP específico → só esse IP; `0.0.0.0` ou `::` → todos os IPs IPv4 da máquina (sem loopback nem `169.254.*`) + `localhost`.

Autenticação do navegador: `?t=<token>` grava o cookie `sala_t_<porta>` (HttpOnly, SameSite=Lax, 30 dias) e redireciona sem a chave. Cada porta tem o seu cookie, para painéis em portas diferentes do mesmo host não se sobrescreverem. O nome antigo `sala_t` continua aceito e, ao ser usado, o servidor regrava o cookie no nome novo (`Set-Cookie` na resposta de `/`, `/sala/<id>` e `/api/salas`).

## API do painel

`GET /api/salas` → `{ serverNow: number, canEdit: boolean, salas: Snapshot[] }`. `canEdit` diz se **quem pediu** pode usar o editor de mesas (loopback, ou `"allowRemoteEdit": true` no `web.json`).

### Editor de mesas: `POST /api/equipe`

Única rota que escreve. Adiciona ou tira um papel fixo da equipe do projeto daquele chat.

```json
{ "id": "<id do retrato>", "acao": "adicionar" | "remover", "papel": { "nome": "Dev Mobile", "modelo": "Sonnet", "palavras": ["android", "app"], "apelidos": ["Mobile"] } }
```

- `remover` só usa `papel.nome`. `modelo`: Opus, Sonnet, Haiku, Fable ou vazio. `nome`: 1 a 22 caracteres, único (sem diferenciar maiúsculas/acentos). Equipe: 1 a 11 papéis.
- Alvo: `<cwd>/.claude/sala-agentes.json` (`{ "_como_usar": [], "lider": { "nome", "modelo" }, "papeis": [ { "nome", "modelo", "palavras": [], "apelidos": [] } ] }`). Se não existir, é criado a partir de `team` do retrato. Campos desconhecidos do arquivo são preservados; a gravação é atômica (temporário na mesma pasta + rename), JSON com 2 espaços.
- Resposta: `{ "ok": true, "papeis": ["nome", ...] }` ou `{ "ok": false, "erro": "mensagem" }` com status 400 (pedido inválido, 12º papel, remover o último), 403 (segurança), 404 (chat, pasta ou papel inexistente), 409 (nome duplicado ou arquivo da equipe ilegível).
- Segurança, além do token: só loopback (`127.0.0.1`, `::1`, `::ffff:127.0.0.1`) a menos que `web.json` tenha `"allowRemoteEdit": true`; cabeçalho `X-Sala-Edit: 1` e `Content-Type: application/json`; se vier `Origin`, o host dele tem que ser o do `Host`; corpo de até 8 KB; nunca escreve fora de `<cwd>/.claude/` (recusa `.claude` que seja atalho, link simbólico ou junção).
- Quem consome: o plugin relê o arquivo da equipe a cada ~10 s e avisa o Tech Lead da nova formação no turno seguinte.
