export type Activity =
  | 'livre'
  | 'ocioso'
  | 'pensando'
  | 'lendo'
  | 'editando'
  | 'comando'
  | 'delegando'
  | 'aprovacao'
  | 'concluido'

/** Um papel da equipe, lido do sala-agentes.json (ou o padrão). */
export type Role = {
  id: string
  name: string
  /** Opus, Sonnet, Haiku, Fable ou '' (qualquer). */
  model: string
  /** Começos de palavra que puxam uma tarefa para este papel. */
  keywords: string[]
  /** Outros nomes que, citados na tarefa, mandam para este papel. */
  aliases: string[]
}

export type Team = {
  lead: { name: string; model: string }
  roles: Role[]
  /** De onde veio: caminho do arquivo ou 'padrão'. */
  source: string
  /** Problema no arquivo (a equipe padrão foi usada no lugar). */
  warning: string
  /** Guia da sala no começo de cada conversa ("orientar": false no arquivo desliga). */
  guide: boolean
}

/** Um passo do histórico de um agente: o que fez e com o quê. */
export type TrailItem = { op: string; what: string }

/** Um agente na sala: o Tech Lead (id 'lead') ou um subagente. */
export type AgentRow = {
  id: string
  /** Id do papel, ou 'lead'; 'tmp-…' para papel temporário. */
  role: string
  /** Nome do papel quando o agente chegou (se o papel sair da equipe, o nome fica). */
  roleName: string
  model: string
  activity: Activity
  /** O que está tocando agora (arquivo, comando, busca). */
  detail: string
  /** A tarefa recebida. */
  task: string
  /** tool_use_id da chamada que definiu o estado atual. */
  call: string
  since: number
  born: number
  /** -1: a mesa do papel; 0, 1, 2...: mesa extra. */
  desk: number
  /** Quem delegou (id do agente), '' para o Tech Lead. */
  parent: string
  /** Tokens gastos (entrada nova + gravação de cache + saída), somados ao fim de cada turno. Ausente em linhas antigas. */
  tokens?: number
  /** Entrada do agente (entrada nova + gravação de cache). Ausente em linhas antigas. */
  tokIn?: number
  /** Saída do agente. Ausente em linhas antigas. */
  tokOut?: number
  /** Leitura de cache do agente (fica fora de `tokens`). Ausente em linhas antigas. */
  tokCache?: number
  /** Tokens (entrada + saída) por modelo usado. Ausente em linhas antigas. */
  byModel?: Record<string, number>
  /** Início da tarefa atual (ms). Ausente em linhas antigas. */
  taskStart?: number
  /** Arquivos e comandos tocados na tarefa, mais recente por último. Ausente em linhas antigas. */
  trail?: TrailItem[]
  /** Número fixo entre os agentes do mesmo papel (1, 2, 3...), dado ao sentar: o nome não muda quando outro sai. Ausente em linhas antigas. */
  lane?: number
}

/** Intervalo em ms epoch; fim 0 = ainda aberto. */
export type Span = [start: number, end: number]

/** Uma tarefa do pedido atual: do momento em que a mesa a recebeu até entregar. No Tech Lead, um turno dele. */
export type OrderTask = {
  agent: string
  /** Id do papel, ou 'lead'. */
  role: string
  roleName: string
  lane: number
  model: string
  /** A tarefa recebida, sem o "Papel: " da frente; '' no Tech Lead (o texto do pedido não sai do PC). */
  label: string
  start: number
  /** 0 = em curso. */
  end: number
  /** Tokens (entrada + saída), somados ao fim de cada turno. */
  tokens: number
  /** Trechos aguardando o usuário (aprovação ou pergunta). */
  waits: Span[]
  /** Só no Tech Lead: trechos parado à espera das mesas (Agent em primeiro plano). */
  away?: Span[]
  aborted?: boolean
}

/** O pedido atual: começa numa mensagem do usuário sem mesa trabalhando e vale até o próximo pedido. */
export type Order = {
  /** 0 = nenhum pedido ainda. */
  start: number
  tasks: OrderTask[]
  /** Tarefas mais antigas descartadas pelo limite. */
  cut: number
}

export type LogLine = { at: number; text: string }

export type DayRole = {
  role: string
  tasks: number
  ms: number
  tokens: number
  /** Entrada (nova + gravação de cache). Ausente em resumos antigos. */
  tokIn?: number
  /** Saída. Ausente em resumos antigos. */
  tokOut?: number
  /** Leitura de cache (fora de `tokens`). Ausente em resumos antigos. */
  tokCache?: number
  /** Tokens (entrada + saída) por modelo. Ausente em resumos antigos. */
  byModel?: Record<string, number>
}

/** Resumo do dia deste chat; zera quando a data muda. */
export type Daily = { date: string; roles: DayRole[] }

/** Resumo de outro chat, lido do retrato que ele grava. */
export type OtherChat = {
  id: string
  /** Título do chat (o da barra lateral do app); '' se ainda não houver. */
  title: string
  project: string
  busy: number
  waiting: number
  lead: string
  tokens: number
  updatedAt: number
}

declare module 'claude-code' {
  interface PluginState {
    'sala-agentes': {
      agents: Record<string, AgentRow>
      log: LogLine[]
      team: Team
      /** Versão do plugin.json da cópia que esta sessão carregou. */
      version: string
      daily: Daily
      others: OtherChat[]
      /** Links do painel na rede, lidos do web.json do servidor. */
      web: string[]
      /** Tarefas do pedido atual, para o "Andamento do pedido". */
      order: Order
      /** Relógio dos cronômetros da lista (atualiza a cada 15 s). */
      tick: number
      /** A equipe já foi lida uma vez nesta sessão (mudanças depois disso avisam o Tech Lead). */
      teamSeen: boolean
    }
  }
}
