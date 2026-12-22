// Gera retratos de exemplo (formato plugin/web/SNAPSHOT.md) para testar o painel web sem chats reais.
// Os projetos são fictícios (loja-online, app-financeiro, portal-rh): nenhum dado de usuário entra aqui.
//   node scripts/gerar-exemplos.mts [pasta]     (padrão: plugin/web/sample)
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const HOOKS = join(ROOT, 'plugin', 'hooks')

// O Node exige a extensão nos imports e o Claude Code não: copia os hooks com "./x.ts".
const tmp = mkdtempSync(join(tmpdir(), 'sala-exemplos-'))
for (const file of ['room.ts', 'team.ts', 'live.ts', 'order.ts'])
  writeFileSync(join(tmp, file), readFileSync(join(HOOKS, file), 'utf8').replace(/from '\.\/(\w+)'/g, "from './$1.ts'"))
const room = await import(pathToFileURL(join(tmp, 'room.ts')).href)
const team = await import(pathToFileURL(join(tmp, 'team.ts')).href)
const live = await import(pathToFileURL(join(tmp, 'live.ts')).href)

const now = Date.now()
const LEAD = team.LEAD

type Trail = { op: string; what: string }[]
type Chat = {
  id: string
  project: string
  title: string
  /** O que o Tech Lead está fazendo (aparece embaixo do nome dele). */
  leadDetail: string
  /** Última linha do log do chat. */
  log: string
  rows: ReturnType<typeof row>[]
  /** Tokens do líder por modelo (soma = 150 mil). Ausente: retrato sem byModel, como os da 0.7.x. */
  leadByModel?: Record<string, number>
  /** Resumo do dia do Tech Lead por modelo (soma = 180 mil). */
  dayLead?: Record<string, number>
  ended?: boolean
  /** Como está o líder; padrão: delegando. */
  leadActivity?: string
  /** Tarefas do pedido atual. Ausente: imita um retrato anterior à 0.9.0. */
  order?: { start: number; cut: number; tasks: ReturnType<typeof task>[] }
  /** Há quantos ms o chat foi gravado pela última vez. */
  age?: number
}

// Exemplo: saída ~8% do total, entrada o resto, cache lido ~10x o total (tokIn + tokOut = tokens).
const tokSplit = (tokens: number) => {
  const tokOut = Math.round(tokens * 0.08)
  return { tokIn: tokens - tokOut, tokOut, tokCache: tokens * 10 }
}

const row = (
  id: string, role: string, roleName: string, model: string, activity: string,
  detail: string, task: string, born: number, tokens: number, trail: Trail,
) => ({
  ...room.emptyLead(),
  id, role, roleName, model, activity, detail, task, born, since: now, tokens, ...tokSplit(tokens), taskStart: now - born * 60_000, trail,
})

// Instante `min` minutos atrás.
const ago = (min: number) => Math.round(now - min * 60_000)

// Uma tarefa do pedido: começo e fim em minutos atrás (fim null = em curso).
const task = (
  agent: string, role: string, roleName: string, lane: number, model: string, label: string,
  from: number, to: number | null, tokens: number, extra: { waits?: number[][]; away?: number[][]; aborted?: boolean } = {},
) => {
  const spans = (list: number[][] = []) => list.map(([a, b]) => [ago(a!), b === 0 ? 0 : ago(b!)])
  return {
    agent, role, roleName, lane, model, label, start: ago(from), end: to === null ? 0 : ago(to), tokens,
    waits: spans(extra.waits),
    ...(extra.away ? { away: spans(extra.away) } : {}),
    ...(extra.aborted ? { aborted: true } : {}),
  }
}
const leadTask = (model: string, from: number, to: number | null, tokens: number, away: number[][] = []) =>
  task(LEAD, LEAD, '', 1, model, '', from, to, tokens, { away })

type ByModel = Record<string, number>
const sum = (o: ByModel) => Object.values(o).reduce((a, b) => a + b, 0)

function snapshot(c: Chat) {
  const leadModel = Object.keys(c.leadByModel ?? {})[0] ?? ''
  let agents: Record<string, unknown> = {
    [LEAD]: { ...room.emptyLead(), ...(leadModel ? { model: leadModel } : {}), activity: c.leadActivity ?? 'delegando', detail: c.leadDetail, since: now, tokens: 150_000, ...tokSplit(150_000), taskStart: now - 600_000 },
  }
  for (const r of c.rows) agents = team.seatAgent(agents, r)
  const s = live.buildSnapshot({
    id: c.id, title: c.title, project: c.project, cwd: `C:\\projetos\\${c.project}`,
    order: c.order,
    startedAt: now - 3_600_000, now: now - (c.age ?? 0), ended: c.ended ?? false, version: 'exemplo',
    team: team.defaultTeam(), agents, log: [{ at: now - 90_000, text: c.log }],
    daily: {
      date: live.today(now),
      roles: [
        { role: 'Tech Lead', tasks: 4, ms: 2_400_000, tokens: 180_000, ...tokSplit(180_000), ...(c.leadByModel ? { byModel: c.dayLead } : {}) },
        { role: 'Dev Backend', tasks: 3, ms: 900_000, tokens: 95_000, ...tokSplit(95_000), ...(c.leadByModel ? { byModel: { Sonnet: 95_000 } } : {}) },
      ],
    },
  })
  // Retrato anterior à 0.9.0: sem o andamento, sem o desenho estreito e sem as áreas.
  if (!c.order) for (const key of ['order', 'svgSm', 'spots', 'spotsSm']) delete s[key]
  // byModel (0.8.0): os hooks novos gravam isto; aqui entra à mão para o gerador não depender deles.
  // Exemplo-3 (sem leadByModel) imita um retrato 0.7.x: nenhum byModel.
  if (c.leadByModel) {
    for (const a of s.agents) a.byModel = a.key === LEAD ? c.leadByModel : a.tokens > 0 ? { [a.model]: a.tokens } : undefined
    const total: ByModel = {}
    for (const a of s.agents) for (const [m, n] of Object.entries(a.byModel ?? {})) total[m] = (total[m] ?? 0) + n
    s.byModel = total
    if (sum(c.leadByModel) !== 150_000 || sum(c.dayLead!) !== 180_000) throw new Error('byModel do líder não bate com tokens')
  }
  return s
}

const dir = process.argv[2] ?? join(ROOT, 'plugin', 'web', 'sample')
mkdirSync(dir, { recursive: true })
const list = [
  snapshot({
    id: 'exemplo-1', project: 'loja-online', title: 'Checkout com Pix', leadDetail: '→ pagamento Pix',
    // opusplan: Opus no plano, Sonnet na execução
    leadByModel: { Opus: 120_000, Sonnet: 30_000 }, dayLead: { Opus: 140_000, Sonnet: 40_000 },
    log: 'Tech Lead → Dev Backend (Sonnet): Endpoint do QR Code Pix',
    order: {
      start: ago(16),
      cut: 0,
      tasks: [
        leadTask('Opus', 16, 14.2, 38_000),
        task('a1', 'dev-backend', 'Dev Backend', 1, 'Sonnet', 'Criar a cobrança do pedido', 14.2, 11, 31_000),
        task('f1', 'dev-frontend', 'Dev Frontend', 1, 'Sonnet', 'Tela de pagamento', 14.2, 9.5, 44_000),
        leadTask('Sonnet', 9.5, null, 30_000, [[7.5, 5]]),
        task('d1', 'documentador', 'Documentador', 1, 'Haiku', 'Atualizar o manual do Pix', 8, 4.4, 12_000),
        task('b1', 'dev-backend', 'Dev Backend', 1, 'Sonnet', 'Gerar o QR Code Pix no checkout', 7.5, null, 0),
        task('b2', 'dev-backend', 'Dev Backend', 2, 'Sonnet', 'Tratar a confirmação de pagamento', 5, null, 0),
        task('q1', 'qa', 'QA', 1, 'Haiku', 'Rodar o teste do fluxo de pagamento', 4, null, 0, { waits: [[1.2, 0]] }),
      ],
    },
    rows: [
      row('b1', 'dev-backend', 'Dev Backend', 'Sonnet', 'editando', 'pix.service.ts', 'Gerar o QR Code Pix no checkout', 1, 42_000,
        [{ op: 'leu', what: 'orders.controller.ts' }, { op: 'editou', what: 'pix.service.ts' }]),
      row('b2', 'dev-backend', 'Dev Backend', 'Sonnet', 'lendo', 'webhook.controller.ts', 'Tratar a confirmação de pagamento', 2, 9_800,
        [{ op: 'buscou', what: 'confirmarPagamento' }, { op: 'leu', what: 'webhook.controller.ts' }]),
      row('q1', 'qa', 'QA', 'Haiku', 'aprovacao', '$ npm run test:e2e', 'Rodar o teste do fluxo de pagamento', 3, 1_700,
        [{ op: 'leu', what: 'checkout.spec.ts' }, { op: 'rodou', what: 'npm run test:e2e' }]),
    ],
  }),
  snapshot({
    id: 'exemplo-2', project: 'app-financeiro', title: 'Tela de extrato', leadDetail: 'aguardando seu pedido', leadActivity: 'ocioso', age: 15 * 60_000,
    leadByModel: { Opus: 150_000 }, dayLead: { Opus: 180_000 },
    log: 'Tech Lead → Dev Frontend (Sonnet): Filtro de período do extrato',
    order: {
      start: ago(27),
      cut: 0,
      tasks: [
        leadTask('Opus', 27, 25, 52_000),
        task('f1', 'dev-frontend', 'Dev Frontend', 1, 'Sonnet', 'Filtrar o extrato por período', 25, 18, 46_000),
        leadTask('Opus', 18, 15.5, 30_000),
      ],
    },
    rows: [
      row('f1', 'dev-frontend', 'Dev Frontend', 'Sonnet', 'concluido', 'entregou', 'Filtrar o extrato por período', 1, 46_000,
        [{ op: 'leu', what: 'ExtratoScreen.tsx' }, { op: 'editou', what: 'FiltroPeriodo.tsx' }]),
    ],
  }),
  snapshot({
    id: 'exemplo-3', project: 'portal-rh', title: 'Cadastro de férias', leadDetail: '→ resumo final', ended: true, age: 2 * 3_600_000,
    log: 'Tech Lead → Documentador (Haiku): Guia de uso do portal',
    rows: [],
  }),
]
for (const s of list) writeFileSync(join(dir, `${s.id}.json`), JSON.stringify(s, null, 1))
console.log(`ok: ${list.length} retratos em ${dir}`)
