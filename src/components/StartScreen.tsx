import { ArrowRight, ChartGantt, FolderOpen, Workflow } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { openDoc, openPath } from '../commands'
import { defaultGanttOptions, sampleGantt } from '../lib/gantt/model'
import { baseName, native } from '../lib/native'
import { defaultPrismaOptions, samplePrisma } from '../lib/prisma/model'
import { renderDoc, svgUrl } from '../lib/render'
import { run } from '../menus'
import type { Doc } from '../types'
import Logo from './Logo'

/** Shown when no document is open: the two tools, and recent work. */
export default function StartScreen() {
  const [recent, setRecent] = useState<{ path: string; name: string }[]>([])
  useEffect(() => {
    native?.recent().then(setRecent).catch(() => {})
  }, [])

  const previews = useMemo(() => {
    const p: Doc = { kind: 'prisma', data: samplePrisma(), options: defaultPrismaOptions(), design: 'rounded', theme: 'freedom' }
    const g: Doc = { kind: 'gantt', data: sampleGantt(), options: { ...defaultGanttOptions(), showTitle: false, showLegend: false }, design: 'rounded', theme: 'freedom' }
    return { prisma: svgUrl(renderDoc(p).svg), gantt: svgUrl(renderDoc(g).svg) }
  }, [])

  const cards = [
    {
      cmd: 'new-prisma',
      icon: Workflow,
      title: 'PRISMA Flow Diagram',
      text: 'Answer a few questions about your literature search and screening. The wizard adds up the numbers and draws the PRISMA 2020 or 2009 diagram.',
      img: previews.prisma,
    },
    {
      cmd: 'new-gantt',
      icon: ChartGantt,
      title: 'Research Gantt Chart',
      text: 'Choose your programme, undergraduate, master’s or PhD, and a start date. The wizard lays out a complete research timeline to adjust.',
      img: previews.gantt,
    },
  ]

  return (
    <div className="board scroll-thin flex-1 overflow-y-auto" data-start>
      <div className="mx-auto max-w-5xl px-8 py-10">
        <div className="mb-8 flex items-center gap-4">
          <Logo size={52} />
          <div>
            <h1 className="text-[26px] font-semibold tracking-tight text-slate-900 dark:text-white">FreedomResearchTools</h1>
            <p className="text-[14px] text-slate-500">PRISMA flow diagrams and research Gantt charts, ready for your thesis in 4K.</p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {cards.map((c) => (
            <button
              key={c.cmd}
              type="button"
              onClick={() => run(c.cmd)}
              className="pop group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition hover:-translate-y-1 hover:border-brand-500/60 hover:shadow-xl dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex h-56 items-center justify-center overflow-hidden bg-gradient-to-br from-slate-50 to-slate-100 p-5 dark:from-slate-800 dark:to-slate-900">
                <img src={c.img} alt="" className="max-h-full max-w-full rounded shadow-md transition duration-300 group-hover:scale-[1.03]" />
              </div>
              <div className="flex flex-1 flex-col gap-2 p-5">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-brand-600 to-ink-500 text-white">
                    <c.icon size={19} />
                  </span>
                  <h2 className="text-[17px] font-semibold text-slate-900 dark:text-white">{c.title}</h2>
                </div>
                <p className="text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">{c.text}</p>
                <span className="mt-auto inline-flex items-center gap-1 pt-2 text-[13px] font-semibold text-brand-600">
                  Start the wizard <ArrowRight size={15} className="transition group-hover:translate-x-1" />
                </span>
              </div>
            </button>
          ))}
        </div>

        <div className="mt-7 flex flex-wrap items-start gap-6">
          <button type="button" className="btn-ghost" onClick={openDoc}>
            <FolderOpen size={15} /> Open a saved document
          </button>
          {recent.length > 0 && (
            <div className="min-w-64 flex-1">
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Recent</div>
              <div className="flex flex-wrap gap-2">
                {recent.slice(0, 6).map((r) => (
                  <button
                    key={r.path}
                    type="button"
                    title={r.path}
                    onClick={() => openPath(r.path)}
                    className="max-w-60 truncate rounded-md border border-slate-200 bg-white px-3 py-1.5 text-[12.5px] hover:border-brand-500 dark:border-slate-700 dark:bg-slate-900"
                  >
                    {baseName(r.path).replace(/\.frt$/i, '')}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
