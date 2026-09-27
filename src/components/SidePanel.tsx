import { AlertTriangle, WandSparkles } from 'lucide-react'
import { editInWizard } from '../commands'
import { checkGantt } from '../lib/gantt/model'
import { checkPrisma, resolvePrisma, TEMPLATES } from '../lib/prisma/model'
import { fmt } from '../lib/text'
import { useStore, type Panel } from '../store'
import type { GanttOptions, PrismaOptions } from '../types'
import Gallery from './Gallery'

const TABS: { id: Panel; label: string }[] = [
  { id: 'designs', label: 'Designs' },
  { id: 'themes', label: 'Themes' },
  { id: 'options', label: 'Options' },
]

export function Toggle({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange(v: boolean): void }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-md px-1 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/60">
      <span className="flex-1">
        <span className="block text-[13px] font-medium">{label}</span>
        {hint && <span className="block text-[11.5px] text-slate-500">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => onChange(!on)}
        className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition ${on ? 'bg-brand-600' : 'bg-slate-300 dark:bg-slate-600'}`}
      >
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${on ? 'left-[18px]' : 'left-0.5'}`} />
      </button>
    </label>
  )
}

const PRISMA_TOGGLES: { key: keyof PrismaOptions; label: string; hint: string }[] = [
  { key: 'showTitle', label: 'Show title', hint: 'The review title above the diagram.' },
  { key: 'showHeaders', label: 'Section headers', hint: 'The headings across the top (PRISMA 2020).' },
  { key: 'showPhases', label: 'Phase labels', hint: 'Identification, Screening and Included.' },
]

const GANTT_TOGGLES: { key: keyof GanttOptions; label: string; hint: string }[] = [
  { key: 'showTitle', label: 'Title block', hint: 'Title, student, supervisor and dates.' },
  { key: 'showDates', label: 'Dates column', hint: 'The months each task runs.' },
  { key: 'showDuration', label: 'Duration column', hint: 'How long each task takes.' },
  { key: 'colourByPhase', label: 'Colour by phase', hint: 'A different colour for each phase.' },
  { key: 'showProgress', label: 'Show progress', hint: 'Shade the completed part of each bar.' },
  { key: 'programmeYears', label: 'Programme years', hint: 'Year 1, Year 2 and month numbers instead of dates.' },
  { key: 'showLegend', label: 'Legend', hint: 'The phases and the milestone symbol.' },
]

export default function SidePanel() {
  const doc = useStore((s) => s.doc)!
  const panel = useStore((s) => s.panel)
  const setPanel = useStore((s) => s.setPanel)
  const setDesign = useStore((s) => s.setDesign)
  const setTheme = useStore((s) => s.setTheme)
  const setPeek = useStore((s) => s.setPeek)
  const setOption = useStore((s) => s.setOption)

  const notes = doc.kind === 'prisma' ? checkPrisma(doc.data) : checkGantt(doc.data)

  return (
    <aside className="flex w-[300px] shrink-0 flex-col border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" data-sidepanel>
      <div role="tablist" className="flex shrink-0 gap-1 border-b border-slate-200 p-1.5 dark:border-slate-800">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={panel === t.id}
            onClick={() => setPanel(t.id)}
            className={`flex-1 rounded-md py-1.5 text-[12.5px] font-medium transition ${
              panel === t.id ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="scroll-thin flex-1 overflow-y-auto p-3">
        {panel === 'designs' && (
          <>
            <p className="mb-2.5 text-[11.5px] text-slate-500">Point at a design to preview it. Click to apply.</p>
            <Gallery doc={doc} what="design" onPick={setDesign} onPeek={(id) => setPeek(id ? { design: id } : null)} />
          </>
        )}
        {panel === 'themes' && (
          <>
            <p className="mb-2.5 text-[11.5px] text-slate-500">Point at a theme to preview it. Click to apply.</p>
            <Gallery doc={doc} what="theme" onPick={setTheme} onPeek={(id) => setPeek(id ? { theme: id } : null)} />
          </>
        )}
        {panel === 'options' && (
          <div className="space-y-4">
            <div>
              {(doc.kind === 'prisma' ? PRISMA_TOGGLES : GANTT_TOGGLES).map((t) => (
                <Toggle
                  key={t.key}
                  label={t.label}
                  hint={t.hint}
                  on={!!(doc.options as unknown as Record<string, boolean>)[t.key]}
                  onChange={(v) => setOption(t.key, v)}
                />
              ))}
            </div>
            <Summary />
            <button type="button" className="btn-primary w-full" onClick={editInWizard}>
              <WandSparkles size={15} /> Edit data in the wizard
            </button>
          </div>
        )}
      </div>

      {notes.length > 0 && (
        <div className="shrink-0 border-t border-amber-200 bg-amber-50 p-3 text-[12px] text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
          {notes.map((n) => (
            <div key={n} className="flex gap-2 py-0.5">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>{n}</span>
            </div>
          ))}
        </div>
      )}
    </aside>
  )
}

function Summary() {
  const doc = useStore((s) => s.doc)!
  const rows: [string, string][] =
    doc.kind === 'prisma'
      ? (() => {
          const n = resolvePrisma(doc.data)
          return [
            ['Template', TEMPLATES.find((t) => t.id === doc.data.template)?.name.replace('PRISMA ', '') ?? ''],
            ['Records identified', fmt(n.identified + (doc.data.template === 'p2020-other' ? n.other : 0))],
            ['Records screened', fmt(n.screened)],
            ['Reports assessed', fmt(n.assessed + n.otherAssessed)],
            ['Studies included', fmt(doc.data.template === 'p2020-updated' ? n.totalStudies : n.studiesIncluded)],
          ]
        })()
      : [
          ['Plan', doc.data.title],
          ['Length', `${doc.data.months} months`],
          ['Tasks', String(doc.data.tasks.filter((t) => t.duration > 0).length)],
          ['Milestones', String(doc.data.tasks.filter((t) => t.duration === 0).length)],
        ]
  return (
    <dl className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-[12px] dark:border-slate-700 dark:bg-slate-800/50">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-3 py-0.5">
          <dt className="text-slate-500">{k}</dt>
          <dd className="truncate text-right font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  )
}
