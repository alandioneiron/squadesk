// O "Andamento do pedido": quem recebeu cada tarefa, quando começou, quando entregou, tokens e
// esperas. Só funções puras (nada de motor aqui), para testar direto.
import type { AgentRow, Order, OrderTask, Span, Team } from '../types'
import { C, esc, fmtDuration, fmtTokens, MODEL_COLOR } from './room'
import { clip, fold, isActive, LEAD, looksLikeRole } from './team'

export const MAX_TASKS = 80
// Subagente parado na mesma atividade há mais que isso não segura o pedido (senão um agente travado
// impediria pedidos novos).
export const STALE_MS = 30 * 60_000
// Trecho do líder à espera das mesas menor que isso não conta (Agent em segundo plano volta na hora).
const AWAY_MIN_MS = 2_000

export function emptyOrder(): Order {
  return { start: 0, tasks: [], cut: 0 }
}

// Origens de mensagem que não são uma pessoa pedindo algo.
const NOT_PERSON = new Set(['task-notification', 'peer-send-message', 'observer', 'observer-activity', 'auto-continuation'])

export type Submitted = { kind: string; isMeta: boolean }

export function isPersonOrigin(origin: Submitted): boolean {
  return !origin.isMeta && !NOT_PERSON.has(origin.kind)
}

/** O turno vem de uma mensagem de pessoa? Sem a origem (nenhum prompt.submit visto), decide pelo texto. */
export function fromPerson(origin: Submitted | undefined, text: string): boolean {
  const flat = text.trim()
  if (!flat) return false
  if (origin) return isPersonOrigin(origin)
  return !flat.startsWith('<task-notification') && !flat.startsWith('[Sala dos Agentes]')
}

/** Há subagente trabalhando (e não travado)? */
export function someoneWorking(agents: Record<string, AgentRow>, now: number): boolean {
  return Object.values(agents).some(a => a.id !== LEAD && isActive(a) && now - a.since <= STALE_MS)
}

/** A tarefa sem o "Papel: " da frente, até 80 caracteres. */
export function taskLabel(task: string, roleName: string): string {
  const found = /^\s*([^:\n]{2,24}):\s*(.*)$/s.exec(task)
  const prefix = found?.[1]?.trim() ?? ''
  const isRole = prefix !== '' && (fold(prefix) === fold(roleName) || looksLikeRole(prefix))
  return clip(isRole && found?.[2] ? found[2] : task, 80)
}

function openIndex(order: Order, agent: string): number {
  return order.tasks.findIndex(t => t.agent === agent && t.end === 0)
}

/** A última tarefa do agente no pedido (para devolver a um agente retomado o papel e o número dele). */
export function lastTask(order: Order, agent: string): OrderTask | undefined {
  return [...order.tasks].reverse().find(t => t.agent === agent)
}

/**
 * O agente parou só para esperar algo dele em segundo plano e voltou: é a mesma tarefa, não outra
 * entrega. Reabre a última dele no pedido.
 */
export function reopenTask(order: Order, agent: string): Order {
  if (openIndex(order, agent) >= 0) return order
  const last = lastTask(order, agent)
  if (!last || last.aborted) return order
  return { ...order, tasks: order.tasks.map(t => (t === last ? { ...t, end: 0 } : t)) }
}

// Passou do limite: saem as tarefas mais antigas já fechadas. `cut` conta só as das mesas.
function trim(order: Order): Order {
  if (order.tasks.length <= MAX_TASKS) return order
  const tasks = [...order.tasks]
  let cut = order.cut
  while (tasks.length > MAX_TASKS) {
    const i = tasks.findIndex(t => t.end > 0)
    if (i < 0) break
    if (tasks.splice(i, 1)[0]?.role !== LEAD) cut++
  }
  return { ...order, tasks, cut }
}

/** Abre a tarefa do agente; se ele já tem uma aberta, só acerta quem ele é (nunca duas ao mesmo tempo). */
export function openTask(order: Order, row: AgentRow, now: number, fallbackModel = ''): Order {
  const isLead = row.id === LEAD
  const who = {
    agent: row.id,
    role: isLead ? LEAD : row.role,
    roleName: row.roleName,
    lane: row.lane ?? 1,
    model: row.model || fallbackModel,
    // O texto do pedido do usuário nunca entra aqui.
    label: isLead ? '' : taskLabel(row.task, row.roleName),
  }
  const start = order.start || now
  const i = openIndex(order, row.id)
  if (i >= 0) return { ...order, start, tasks: order.tasks.map((t, n) => (n === i ? { ...t, ...who } : t)) }
  const task: OrderTask = { ...who, start: now, end: 0, tokens: 0, waits: [], ...(isLead ? { away: [] } : {}) }
  return trim({ ...order, start, tasks: [...order.tasks, task] })
}

function closeSpans(spans: Span[], now: number, min = 0): Span[] {
  return spans.flatMap((s): Span[] => {
    if (s[1] !== 0) return [s]
    return now - s[0] >= min ? [[s[0], now]] : []
  })
}

/** Fecha a tarefa aberta do agente (e os trechos abertos dela). Sem tarefa aberta, nada muda. */
export function closeTask(order: Order, agent: string, now: number, add: { tokens?: number; aborted?: boolean } = {}): Order {
  const i = openIndex(order, agent)
  if (i < 0) return order
  return {
    ...order,
    tasks: order.tasks.map((t, n) =>
      n === i
        ? {
            ...t,
            end: now,
            tokens: t.tokens + (add.tokens ?? 0),
            waits: closeSpans(t.waits, now),
            ...(t.away ? { away: closeSpans(t.away, now, AWAY_MIN_MS) } : {}),
            ...(add.aborted ? { aborted: true } : {}),
          }
        : t,
    ),
  }
}

/** Compara a linha antes e depois de uma mudança: agente retomado, espera por você, líder à espera. */
export function track(order: Order, before: AgentRow, after: AgentRow, now: number): Order {
  let next = order
  // Só agentes: o líder abre tarefa no turn.start.
  if (after.id !== LEAD && before.activity === 'concluido' && isActive(after)) next = openTask(next, after, now)
  const i = openIndex(next, after.id)
  const old = next.tasks[i]
  if (!old) return next
  let task = old
  const waits = after.activity === 'aprovacao'
  const waitOpen = task.waits.some(s => s[1] === 0)
  if (waits && !waitOpen) task = { ...task, waits: [...task.waits, [now, 0]] }
  else if (!waits && waitOpen) task = { ...task, waits: closeSpans(task.waits, now) }
  if (after.id === LEAD) {
    const away = after.activity === 'delegando'
    const spans = task.away ?? []
    const awayOpen = spans.some(s => s[1] === 0)
    if (away && !awayOpen) task = { ...task, away: [...spans, [now, 0]] }
    else if (!away && awayOpen) task = { ...task, away: closeSpans(spans, now, AWAY_MIN_MS) }
  }
  if (after.model && after.model !== task.model) task = { ...task, model: after.model }
  return task === old ? next : { ...next, tasks: next.tasks.map((t, n) => (n === i ? task : t)) }
}

/**
 * Turno novo do líder: mensagem de pessoa sem mesa trabalhando começa outro pedido; senão o turno
 * continua o pedido em curso.
 */
export function beginTurn(
  order: Order,
  lead: AgentRow,
  agents: Record<string, AgentRow>,
  person: boolean,
  now: number,
  leadModel = '',
): Order {
  const fresh = order.start === 0 || (person && !someoneWorking(agents, now))
  const base = fresh ? { start: now, tasks: [], cut: 0 } : closeTask(order, LEAD, now)
  return openTask(base, lead, now, leadModel)
}

// --- Visão para o retrato e o desenho ---

export type OrderViewTask = {
  label: string
  model: string
  start: number
  end: number
  tokens: number
  waits: Span[]
  away?: Span[]
  aborted?: boolean
}

export type OrderRow = { key: string; title: string; model: string; lead: boolean; tasks: OrderViewTask[] }

export type OrderView = { start: number; cut: number; rows: OrderRow[] }

/** Uma linha por mesa que trabalhou: líder, depois a ordem da equipe, depois os temporários. */
export function orderView(order: Order, team: Team): OrderView {
  const groups = new Map<string, OrderTask[]>()
  for (const t of [...order.tasks].sort((a, b) => a.start - b.start)) {
    const key = t.role === LEAD ? LEAD : `${t.role}#${t.lane}`
    groups.set(key, [...(groups.get(key) ?? []), t])
  }
  const rank = (role: string) => {
    if (role === LEAD) return -1
    const i = team.roles.findIndex(r => r.id === role)
    return i < 0 ? team.roles.length : i
  }
  // Temporários: pela primeira chegada do papel (os grupos já vêm em ordem de início).
  const first = new Map<string, number>()
  for (const t of order.tasks) first.set(t.role, Math.min(first.get(t.role) ?? t.start, t.start))
  const rows = [...groups]
    .sort(([, a], [, b]) => {
      const x = a[0]
      const y = b[0]
      if (!x || !y) return 0
      return rank(x.role) - rank(y.role) || (first.get(x.role) ?? 0) - (first.get(y.role) ?? 0) || x.lane - y.lane
    })
    .map(([key, tasks]): OrderRow => {
      const last = tasks[tasks.length - 1]
      const lead = key === LEAD
      const name = team.roles.find(r => r.id === last?.role)?.name ?? (last?.roleName || 'Agente')
      return {
        key,
        title: lead ? team.lead.name : (last?.lane ?? 1) > 1 ? `${name} ${last?.lane}` : name,
        model: last?.model ?? '',
        lead,
        tasks: tasks.map(t => ({
          label: lead ? '' : t.label,
          model: t.model,
          start: t.start,
          end: t.end,
          tokens: t.tokens,
          waits: t.waits,
          ...(t.away ? { away: t.away } : {}),
          ...(t.aborted ? { aborted: true } : {}),
        })),
      }
    })
  return { start: order.start, cut: order.cut, rows }
}

export type OrderStats = { done: number; sent: number; aborted: number; peak: number; tokens: number; running: boolean }

export function orderStats(order: Order): OrderStats {
  const jobs = order.tasks.filter(t => t.role !== LEAD)
  // Entradas e saídas no tempo; no mesmo instante a saída vem antes.
  const marks = jobs
    .flatMap((t): [number, number][] => [
      [t.start, 1],
      [t.end === 0 ? Number.MAX_SAFE_INTEGER : Math.max(t.end, t.start + 1), -1],
    ])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
  let now = 0
  let peak = 0
  for (const [, step] of marks) peak = Math.max(peak, (now += step))
  return {
    done: jobs.filter(t => t.end > 0 && !t.aborted).length,
    sent: jobs.length,
    aborted: jobs.filter(t => t.aborted).length,
    peak,
    tokens: order.tasks.reduce((sum, t) => sum + t.tokens, 0),
    running: order.tasks.some(t => t.end === 0),
  }
}

function summaryParts(s: OrderStats): string[] {
  const tokens = s.tokens > 0 ? `${fmtTokens(s.tokens)} tokens` : ''
  if (s.sent === 0) return ['nenhuma tarefa delegada', tokens].filter(Boolean)
  return [
    `${s.done} de ${s.sent} ${s.sent === 1 ? 'tarefa entregue' : 'tarefas entregues'}`,
    s.aborted > 0 ? `${s.aborted} ${s.aborted === 1 ? 'interrompida' : 'interrompidas'}` : '',
    `até ${s.peak} ${s.peak === 1 ? 'mesa' : 'mesas'} ao mesmo tempo`,
    tokens,
  ].filter(Boolean)
}

/** "3 de 4 tarefas entregues · até 3 mesas ao mesmo tempo · 252 mil tokens". */
export function orderSummary(order: Order): string {
  return summaryParts(orderStats(order)).join(' · ')
}

// Tempo trabalhado numa linha: sem as esperas pelo usuário e, no líder, sem o que passou à espera das mesas.
function worked(row: OrderRow, now: number): number {
  return row.tasks.reduce((sum, t) => {
    const end = t.end || now
    const idle = [...t.waits, ...(t.away ?? [])].map(([from, to]): Span => [from, to || end])
    return sum + without(t.start, end, idle).reduce((n, [from, to]) => n + to - from, 0)
  }, 0)
}

/** O andamento em texto, para quem não vê o desenho. */
export function orderText(order: Order, team: Team, now: number): string {
  const rows = orderView(order, team).rows.map(row => {
    const jobs = row.tasks
      .filter(t => t.label)
      .map(t => {
        const waiting = t.waits.some(s => s[1] === 0)
        const state = t.aborted ? 'interrompida' : t.end > 0 ? 'entregue' : waiting ? 'aguardando você' : 'em curso'
        return `${t.label} (${state})`
      })
    return `${row.title}: ${[fmtDuration(worked(row, now)), ...jobs].join(', ')}`
  })
  return `Andamento do pedido: ${orderSummary(order)}. ${rows.join('; ')}`
}

const STEPS = [1, 2, 5, 10, 15, 20, 30, 60, 120, 180, 240, 300, 600, 900, 1200, 1800, 3600, 7200, 10800, 14400, 21600, 43200, 86400]

/** De 3 a 5 marcas redondas para um eixo de `span` ms. */
export function ticks(span: number): { at: number; text: string }[] {
  const step = STEPS.find(s => Math.floor(span / (s * 1000)) <= 4) ?? Math.ceil(span / 4000)
  const [size, unit] = step < 60 ? [1, 's'] : step < 3600 ? [60, 'min'] : [3600, 'h']
  const out: { at: number; text: string }[] = []
  for (let i = 0; i * step * 1000 <= span; i++) out.push({ at: i * step * 1000, text: `${(i * step) / size} ${unit}` })
  return out
}

// Junta as partes em linhas de até `max` caracteres.
function wrap(parts: string[], max: number): string[] {
  const lines: string[] = []
  for (const part of parts) {
    const last = lines[lines.length - 1]
    if (last !== undefined && last.length + part.length + 3 <= max) lines[lines.length - 1] = `${last} · ${part}`
    else lines.push(part)
  }
  return lines
}

// Junta intervalos que se tocam.
function union(spans: Span[]): Span[] {
  const out: Span[] = []
  for (const [from, to] of [...spans].sort((a, b) => a[0] - b[0])) {
    const last = out[out.length - 1]
    if (last && from <= last[1]) last[1] = Math.max(last[1], to)
    else out.push([from, to])
  }
  return out
}

// O que sobra de [from, to] tirando os buracos.
function without(from: number, to: number, holes: Span[]): Span[] {
  const out: Span[] = []
  let at = from
  for (const [a, b] of union(holes)) {
    if (a > at) out.push([at, Math.min(a, to)])
    at = Math.max(at, b)
  }
  if (at < to) out.push([at, to])
  return out.filter(([a, b]) => b > a)
}

const ROW_H = 32

/** O desenho do andamento: uma linha por mesa e um eixo de tempo; `cols` como na sala (4, 3 ou 2). */
export function renderOrder(order: Order, team: Team, now: number, cols = 4): string {
  const W = 190 * cols
  const narrow = cols <= 2
  const nameW = cols >= 4 ? 128 : narrow ? 100 : 116
  const rightW = narrow ? 52 : 112
  const x0 = 16 + nameW
  const x1 = W - 16 - rightW - 8
  const view = orderView(order, team)
  const stats = orderStats(order)
  const t0 = order.start
  const lastEnd = order.tasks.reduce((max, t) => Math.max(max, t.end), 0)
  const span = Math.max(4_000, (stats.running ? now : lastEnd) - t0)
  const t1 = t0 + span
  const px = (at: number) => x0 + ((Math.min(Math.max(at, t0), t1) - t0) / span) * (x1 - x0)
  const n = (v: number) => Math.round(v * 10) / 10

  const parts = summaryParts(stats)
  // Ao lado do título quando há largura; embaixo quando não há.
  const beside = cols >= 4
  const lines = beside ? [parts.join(' · ')] : wrap(parts, Math.floor((W - 32) / 6.3))
  const summary = lines
    .map((line, i) =>
      beside
        ? `<text x="${W - 16}" y="24" text-anchor="end" font-size="12" fill="${C.dim}">${esc(line)}</text>`
        : `<text x="16" y="${43 + i * 16}" font-size="12" fill="${C.dim}">${esc(line)}</text>`,
    )
    .join('')
  const top = beside ? 40 : 34 + lines.length * 16 + 6

  const busy = union(order.tasks.filter(t => t.role !== LEAD).map((t): Span => [t.start, t.end || t1]))
  const rows = view.rows
    .map((row, r) => {
      const y = top + r * ROW_H
      const mid = y + ROW_H / 2
      const bar = y + 5
      let out =
        `<text x="16" y="${mid + 4}" font-size="12" fill="${C.text}">${esc(clip(row.title, Math.floor((nameW - 8) / 6.4)))}</text>` +
        `<path d="M${x0} ${mid} H${x1}" stroke="#24221E" stroke-width="1"/>`
      if (row.lead)
        for (const [a, b] of busy)
          out += `<rect x="${n(px(a))}" y="${mid - 1}" width="${n(px(b) - px(a))}" height="2" fill="${C.gold}" opacity=".45"/>`
      for (const task of row.tasks) {
        const end = task.end || t1
        const color = MODEL_COLOR[task.model] ?? C.dim
        const open = (spans: Span[]) => spans.map(([a, b]): Span => [a, b || end])
        for (const [a, b] of without(task.start, end, open(task.away ?? []))) {
          const x = px(a)
          const w = Math.max(3, px(b) - x)
          out += task.aborted
            ? `<rect x="${n(x + 0.5)}" y="${bar + 0.5}" width="${n(w - 1)}" height="21" rx="4" fill="${C.chair}" stroke="${color}"/>`
            : `<rect x="${n(x)}" y="${bar}" width="${n(w)}" height="22" rx="4" fill="${color}"/>`
        }
        const waits = open(task.waits)
        for (const [a, b] of waits)
          out += `<rect x="${n(px(a))}" y="${bar + 0.5}" width="${n(Math.max(3, px(b) - px(a)))}" height="21" fill="#2A1705" stroke="${C.orange}" stroke-dasharray="3 3"/>`
        if (task.label) {
          // O rótulo fica no trecho antes da primeira espera, se couber.
          const room = px(waits[0]?.[0] ?? end) - px(task.start)
          const fit = Math.floor((room - 12) / 6)
          if (fit >= 5)
            out += `<text x="${n(px(task.start) + 6)}" y="${bar + 15}" font-size="11" fill="${task.aborted ? C.text : '#17120B'}">${esc(clip(task.label, fit))}</text>`
        }
      }
      const tokens = row.tasks.reduce((sum, t) => sum + t.tokens, 0)
      const time = fmtDuration(worked(row, stats.running ? now : t1))
      const spent = tokens > 0 ? fmtTokens(tokens) : ''
      const right = (dy: number, text: string) =>
        `<text x="${W - 16}" y="${mid + dy}" text-anchor="end" font-size="${narrow ? 10 : 11}" fill="${C.dim}">${esc(text)}</text>`
      out += narrow && spent ? right(-2, time) + right(10, spent) : right(4, [time, spent].filter(Boolean).join(' · '))
      return out
    })
    .join('')

  const bottom = top + view.rows.length * ROW_H
  const marks = ticks(span)
    .map(m => {
      const x = n(px(t0 + m.at))
      const anchor = m.at === 0 ? 'start' : 'middle'
      return (
        `<path d="M${x} ${bottom} v4" stroke="${C.faint}"/>` +
        `<text x="${x}" y="${bottom + 17}" text-anchor="${anchor}" font-size="11" fill="${C.dim}">${m.text}</text>`
      )
    })
    .join('')
  // Linha do "agora" enquanto há tarefa em curso.
  const nowLine = stats.running ? `<path d="M${x1} ${top} V${bottom}" stroke="${C.dim}" stroke-width="1"/>` : ''
  const cut = order.cut > 0 ? `<text x="16" y="${bottom + 17}" font-size="11" fill="${C.faint}">+${order.cut} antes</text>` : ''
  const H = bottom + 28
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}" font-family="Segoe UI, system-ui, sans-serif">` +
    `<rect width="${W}" height="${H}" rx="14" fill="${C.bg}"/>` +
    `<text x="16" y="24" font-size="15" font-weight="600" fill="${C.text}">Andamento do pedido</text>` +
    summary +
    rows +
    nowLine +
    marks +
    cut +
    `</svg>`
  )
}
