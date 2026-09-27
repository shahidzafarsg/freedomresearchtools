import { ChartGantt, ImageDown, Palette, Workflow } from 'lucide-react'
import { isMac } from '../../lib/native'
import { useStore } from '../../store'
import Modal from './Modal'

const mod = isMac ? '⌘' : 'Ctrl+'

const SECTIONS = [
  {
    icon: Workflow,
    title: 'PRISMA flow diagram',
    steps: [
      'Choose File > New PRISMA Flow Diagram, or PRISMA Diagram on the ribbon.',
      'Pick the template your review needs: PRISMA 2020 (databases only, with other sources, or an updated review) or PRISMA 2009.',
      'Enter the records found in each database and register, then the records removed, excluded and not retrieved. With automatic totals on, the wizard works out records screened, reports sought, reports assessed and studies included.',
      'List the reasons reports were excluded, each with its number.',
      'Choose a design and a theme, then click Finish.',
    ],
  },
  {
    icon: ChartGantt,
    title: 'Research Gantt chart',
    steps: [
      'Choose File > New Gantt Chart, or Gantt Chart on the ribbon.',
      'Pick your programme: undergraduate project, taught master’s, master’s by research, PhD or a custom project.',
      'Give the first month and the length of the plan. The wizard fills in the usual stages of that programme, spread over the time you have.',
      'Rename, add, remove, move or retime any task. A task of zero months is a milestone, such as a submission deadline.',
      'Choose a design and a theme, then click Finish.',
    ],
  },
  {
    icon: Palette,
    title: 'Designs and themes',
    steps: [
      'Designs change the shapes, lines, fonts and layout. Themes change the colours. Any design goes with any theme.',
      'Point at a thumbnail in the Designs or Themes pane to see it on your diagram at once. Click it to keep it.',
      'The Options pane turns parts of the diagram on and off, such as the title, the phase labels or the dates column.',
      `To change the numbers or tasks later, choose Edit in Wizard on the ribbon, or press F2.`,
    ],
  },
  {
    icon: ImageDown,
    title: 'Exporting',
    steps: [
      `Choose Export 4K Image on the ribbon, or press ${mod}E. The picture is drawn afresh at full size, so it is sharp at 3840 pixels and beyond.`,
      'PNG suits Word, LaTeX and slides; choose a transparent background to place it on coloured slides. JPEG makes smaller files. SVG stays sharp at any size.',
      `Copy as Picture (${mod}Shift+C) puts a 4K picture on the clipboard, ready to paste.`,
      `Save your work with ${mod}S as a .frt document to change it later.`,
    ],
  },
]

export default function GuideDialog() {
  const close = () => useStore.getState().setDialog('guideOpen', false)
  return (
    <Modal title="Getting started" onClose={close} width="max-w-2xl" footer={<button type="button" className="btn-primary ml-auto" onClick={close}>Close</button>}>
      <div className="space-y-5 px-6 py-5">
        {SECTIONS.map((s) => (
          <section key={s.title}>
            <h3 className="mb-2 flex items-center gap-2 text-[14px] font-semibold text-slate-900 dark:text-white">
              <s.icon size={17} className="text-brand-600" /> {s.title}
            </h3>
            <ol className="ml-6 list-decimal space-y-1 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
              {s.steps.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </Modal>
  )
}
