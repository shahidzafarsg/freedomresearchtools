import type { GanttData, GanttOptions, GanttTask, Programme } from '../../types'

interface ProgrammeInfo {
  id: Programme
  name: string
  short: string
  description: string
  months: number
  /** Durations a student may pick from. */
  choices: number[]
  /** [phase, name, start, duration] in months for the default length. */
  tasks: [string, string, number, number][]
}

export const PROGRAMMES: ProgrammeInfo[] = [
  {
    id: 'ug',
    name: 'Undergraduate final year project',
    short: 'Undergraduate',
    description: 'A final year project or dissertation over two semesters.',
    months: 9,
    choices: [4, 6, 8, 9, 10, 12],
    tasks: [
      ['Planning', 'Topic selection and supervisor meetings', 0, 1],
      ['Planning', 'Project proposal', 0.5, 1.25],
      ['Planning', 'Proposal submitted', 1.75, 0],
      ['Research', 'Literature review', 1, 2.5],
      ['Research', 'Methodology and research design', 2.5, 1.25],
      ['Research', 'Ethics approval', 3, 0.75],
      ['Research', 'Data collection', 3.75, 1.75],
      ['Research', 'Data analysis', 5.25, 1.25],
      ['Writing', 'Interim report', 3.5, 0.75],
      ['Writing', 'Writing the dissertation', 5, 2.5],
      ['Writing', 'Proofreading and formatting', 7.5, 0.75],
      ['Writing', 'Final submission', 8.25, 0],
      ['Writing', 'Presentation or viva', 8.25, 0.75],
    ],
  },
  {
    id: 'pgt',
    name: "Master's degree (taught), with dissertation",
    short: "Master's (taught)",
    description: 'Taught modules followed by a research dissertation, usually over one year.',
    months: 12,
    choices: [12, 18, 24],
    tasks: [
      ['Taught modules', 'Semester 1 modules', 0, 4],
      ['Taught modules', 'Semester 2 modules', 4, 4],
      ['Taught modules', 'Research methods module', 1, 3],
      ['Dissertation', 'Topic selection and supervisor allocation', 3, 1.5],
      ['Dissertation', 'Dissertation proposal', 4, 1.5],
      ['Dissertation', 'Proposal approved', 5.5, 0],
      ['Dissertation', 'Literature review', 5, 2.5],
      ['Dissertation', 'Ethics approval', 5.5, 1],
      ['Dissertation', 'Data collection', 7.5, 1.5],
      ['Dissertation', 'Data analysis', 8.5, 1.25],
      ['Writing', 'Writing the dissertation', 8.5, 2.75],
      ['Writing', 'Draft to supervisor', 10.25, 0],
      ['Writing', 'Revisions and proofreading', 10.5, 1],
      ['Writing', 'Dissertation submission', 11.5, 0],
    ],
  },
  {
    id: 'pgr',
    name: "Master's by research (MPhil / MRes / MSc by research)",
    short: "Master's by research",
    description: 'A research-only master’s degree with a thesis, usually over two years.',
    months: 24,
    choices: [12, 18, 24, 30, 36],
    tasks: [
      ['Year 1', 'Induction and research training', 0, 3],
      ['Year 1', 'Literature review', 0, 8],
      ['Year 1', 'Research proposal', 3, 4],
      ['Year 1', 'Proposal defence', 7, 0],
      ['Year 1', 'Ethics approval', 7, 2],
      ['Year 1', 'Methodology and pilot study', 8, 4],
      ['Year 2', 'Data collection', 11, 6],
      ['Year 2', 'Data analysis', 15, 4],
      ['Year 2', 'Conference paper', 16, 3],
      ['Year 2', 'Thesis writing', 16, 6],
      ['Year 2', 'Thesis submission', 22, 0],
      ['Year 2', 'Viva voce', 23, 0.5],
      ['Year 2', 'Corrections and final submission', 23, 1],
    ],
  },
  {
    id: 'phd',
    name: 'Doctor of Philosophy (PhD)',
    short: 'PhD',
    description: 'A doctoral research programme, usually three or four years full time.',
    months: 36,
    choices: [36, 42, 48, 60, 72],
    tasks: [
      ['Year 1: Foundation', 'Induction and research training', 0, 3],
      ['Year 1: Foundation', 'Literature review', 0, 10],
      ['Year 1: Foundation', 'Research proposal', 3, 6],
      ['Year 1: Foundation', 'Proposal defence (confirmation)', 9, 0],
      ['Year 1: Foundation', 'Ethics approval', 9, 2],
      ['Year 1: Foundation', 'Methodology and pilot study', 10, 4],
      ['Year 2: Research', 'Data collection', 13, 9],
      ['Year 2: Research', 'Data analysis', 19, 8],
      ['Year 2: Research', 'Conference paper', 17, 3],
      ['Year 2: Research', 'Journal article 1', 21, 4],
      ['Year 2: Research', 'Mid-candidature review', 22, 0],
      ['Year 3: Completion', 'Thesis writing', 24, 9],
      ['Year 3: Completion', 'Journal article 2', 27, 4],
      ['Year 3: Completion', 'Pre-submission seminar', 32, 0.5],
      ['Year 3: Completion', 'Thesis revisions', 32.5, 1.5],
      ['Year 3: Completion', 'Thesis submission', 34, 0],
      ['Year 3: Completion', 'Viva voce', 35, 0],
      ['Year 3: Completion', 'Corrections and final submission', 35, 1],
    ],
  },
  {
    id: 'custom',
    name: 'Custom project',
    short: 'Custom',
    description: 'Start from a short outline and build the plan yourself.',
    months: 12,
    choices: [3, 6, 9, 12, 18, 24, 36, 48],
    tasks: [
      ['Phase 1', 'Planning', 0, 2],
      ['Phase 2', 'Research', 2, 6],
      ['Phase 3', 'Writing', 7, 4],
      ['Phase 3', 'Submission', 11.5, 0],
    ],
  },
]

export const programmeInfo = (id: Programme) => PROGRAMMES.find((p) => p.id === id) ?? PROGRAMMES[0]

let seq = 0
export const taskId = () => `t${Date.now().toString(36)}${(seq++).toString(36)}`

const quarter = (v: number) => Math.round(v * 4) / 4

/** The programme's outline, stretched or shrunk to `months`. */
export function templateTasks(p: Programme, months: number): GanttTask[] {
  const info = programmeInfo(p)
  const k = months / info.months
  return info.tasks.map(([phase, name, start, duration]) => {
    const s = quarter(start * k)
    const d = duration === 0 ? 0 : Math.max(0.25, quarter(duration * k))
    return { id: taskId(), phase, name, start: Math.min(s, months - (d || 0.25)), duration: d, progress: 0 }
  })
}

function thisMonth(): string {
  const d = new Date()
  // Academic years mostly start in September or October; the current month is a fair default.
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function newGantt(p: Programme = 'phd'): GanttData {
  const info = programmeInfo(p)
  return {
    programme: p,
    title: p === 'custom' ? 'Project plan' : `${info.short} research plan`,
    student: '',
    supervisor: '',
    institution: '',
    startMonth: thisMonth(),
    months: info.months,
    tasks: templateTasks(p, info.months),
  }
}

export function sampleGantt(): GanttData {
  const g = newGantt('phd')
  g.title = 'PhD research plan: Digital interventions for student wellbeing'
  g.student = 'Student name'
  g.supervisor = 'Supervisor name'
  g.institution = 'University'
  g.startMonth = '2026-10'
  const progress = [100, 100, 80, 0, 50, 20]
  g.tasks.forEach((t, i) => (t.progress = progress[i] ?? 0))
  return g
}

export function defaultGanttOptions(): GanttOptions {
  return {
    showTitle: true,
    showDates: true,
    showDuration: false,
    colourByPhase: true,
    showProgress: false,
    programmeYears: false,
    showLegend: true,
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Calendar month and year of month `i` of the plan. */
export function monthAt(startMonth: string, i: number): { month: number; year: number; label: string } {
  const [y, m] = startMonth.split('-').map(Number)
  const idx = (y || 2026) * 12 + ((m || 1) - 1) + Math.floor(i)
  const year = Math.floor(idx / 12)
  const month = idx % 12
  return { month, year, label: MONTHS[month] }
}

/** "Oct 2026", for a position in months (fractions give the month it falls in). */
export function dateLabel(startMonth: string, at: number): string {
  const { label, year } = monthAt(startMonth, at)
  return `${label} ${year}`
}

/** "Oct 2026 – Mar 2027" for a task. */
export function taskRange(startMonth: string, t: GanttTask): string {
  const a = dateLabel(startMonth, t.start)
  if (t.duration === 0) return a
  const b = dateLabel(startMonth, Math.max(t.start, t.start + t.duration - 0.01))
  return a === b ? a : `${a} – ${b}`
}

export function durationLabel(t: GanttTask): string {
  if (t.duration === 0) return 'Milestone'
  if (t.duration < 1) return `${Math.round(t.duration * 4)} wk`
  const m = Math.round(t.duration * 4) / 4
  return `${m % 1 === 0 ? m : m.toFixed(2).replace(/0$/, '')} mo`
}

/** The phases in the order they first appear. */
export function phasesOf(tasks: GanttTask[]): string[] {
  const out: string[] = []
  for (const t of tasks) {
    const p = t.phase.trim() || 'Tasks'
    if (!out.includes(p)) out.push(p)
  }
  return out
}

export function checkGantt(g: GanttData): string[] {
  const out: string[] = []
  const late = g.tasks.filter((t) => t.start + t.duration > g.months + 0.001)
  if (late.length) out.push(`${late.length} task${late.length > 1 ? 's end' : ' ends'} after the plan's last month; the chart is extended to show ${late.length > 1 ? 'them' : 'it'}.`)
  if (!g.tasks.length) out.push('The plan has no tasks yet.')
  return out
}
