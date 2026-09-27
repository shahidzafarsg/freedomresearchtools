import { ArrowDown, ArrowUp, BookOpen, Diamond, GraduationCap, Plus, School, Settings2, Trash2, Trophy } from 'lucide-react'
import { useRef, useState } from 'react'
import { checkGantt, dateLabel, defaultGanttOptions, newGantt, phasesOf, PROGRAMMES, programmeInfo, taskId, templateTasks } from '../../lib/gantt/model'
import { useStore } from '../../store'
import type { GanttData, GanttDoc, GanttTask, Programme } from '../../types'
import DesignStep from './DesignStep'
import { Choice, Field, Section, StepHeading, WizardShell } from './WizardShell'

const STEPS = ['Programme', 'Details', 'Tasks', 'Design']

const ICONS: Record<Programme, JSX.Element> = {
  ug: <School size={18} />,
  pgt: <BookOpen size={18} />,
  pgr: <GraduationCap size={18} />,
  phd: <Trophy size={18} />,
  custom: <Settings2 size={18} />,
}

const quarter = (v: number) => Math.round(v * 4) / 4

export default function GanttWizard({ editing }: { editing: GanttDoc | null }) {
  const [draft, setDraft] = useState<GanttDoc>(
    () => editing ?? { kind: 'gantt', data: newGantt('phd'), options: defaultGanttOptions(), design: 'classic', theme: 'freedom' },
  )
  const initial = useRef(JSON.stringify(draft))
  const [step, setStep] = useState(0)
  const g = draft.data
  const set = (patch: Partial<GanttData>) => setDraft({ ...draft, data: { ...g, ...patch } })
  const info = programmeInfo(g.programme)

  const cancel = () => {
    if (JSON.stringify(draft) !== initial.current && !window.confirm('Discard the changes made in the wizard?')) return
    useStore.getState().closeWizard()
  }
  const finish = () => {
    const s = useStore.getState()
    if (editing) s.update(() => draft)
    else {
      s.setDoc(draft, null, g.title.trim().slice(0, 60) || 'Gantt chart')
      useStore.setState({ dirty: true })
    }
    s.closeWizard()
  }

  const pickProgramme = (p: Programme) => {
    if (p === g.programme) return
    const edited = JSON.stringify(g.tasks.map(({ id: _, ...t }) => t)) !== JSON.stringify(templateTasks(g.programme, g.months).map(({ id: _, ...t }) => t))
    if (edited && !window.confirm('Replace the current tasks with the outline for this programme?')) return
    const fresh = newGantt(p)
    set({ programme: p, months: fresh.months, tasks: fresh.tasks, title: g.title === `${info.short} research plan` || !g.title ? fresh.title : g.title })
  }

  /** A new length stretches or shrinks every task with it. */
  const setMonths = (months: number) => {
    months = Math.max(1, Math.min(120, Math.round(months)))
    const k = months / g.months
    set({
      months,
      tasks: g.tasks.map((t) => ({ ...t, start: quarter(t.start * k), duration: t.duration === 0 ? 0 : Math.max(0.25, quarter(t.duration * k)) })),
    })
  }

  const setTask = (i: number, patch: Partial<GanttTask>) => set({ tasks: g.tasks.map((t, j) => (j === i ? { ...t, ...patch } : t)) })
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir
    if (j < 0 || j >= g.tasks.length) return
    const tasks = [...g.tasks]
    ;[tasks[i], tasks[j]] = [tasks[j], tasks[i]]
    set({ tasks })
  }
  const add = (milestone: boolean) => {
    const last = g.tasks[g.tasks.length - 1]
    const start = last ? Math.min(g.months - 1, quarter(last.start + last.duration)) : 0
    set({
      tasks: [
        ...g.tasks,
        { id: taskId(), phase: last?.phase ?? 'Tasks', name: milestone ? 'New milestone' : 'New task', start, duration: milestone ? 0 : 1, progress: 0 },
      ],
    })
  }
  const phases = phasesOf(g.tasks)

  return (
    <WizardShell
      title={editing ? 'Edit Gantt chart' : 'New Gantt chart'}
      steps={STEPS}
      step={step}
      setStep={setStep}
      draft={draft}
      onCancel={cancel}
      onFinish={finish}
      notes={checkGantt(g)}
      finishLabel={editing ? 'Apply' : 'Finish'}
    >
      {step === 0 && (
        <>
          <StepHeading title="Which programme is the plan for?" text="The wizard starts from the usual stages of the programme, spread over its length. Every task can be changed in the next steps." />
          <div className="grid gap-2">
            {PROGRAMMES.map((p) => (
              <Choice key={p.id} selected={g.programme === p.id} onClick={() => pickProgramme(p.id)} title={p.name} text={`${p.description} Starts at ${p.months} months.`} icon={ICONS[p.id]} />
            ))}
          </div>
        </>
      )}

      {step === 1 && (
        <>
          <StepHeading title="Plan details" text="The title block at the top of the chart shows these. Only the title is needed." />
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Field label="Title">
                <input className="field" value={g.title} onChange={(e) => set({ title: e.target.value })} />
              </Field>
            </div>
            <Field label="Student name">
              <input className="field" value={g.student} onChange={(e) => set({ student: e.target.value })} />
            </Field>
            <Field label="Supervisor">
              <input className="field" value={g.supervisor} onChange={(e) => set({ supervisor: e.target.value })} />
            </Field>
            <div className="col-span-2">
              <Field label="University, school or department">
                <input className="field" value={g.institution} onChange={(e) => set({ institution: e.target.value })} />
              </Field>
            </div>
          </div>
          <Section title="Timeline">
            <div className="grid grid-cols-2 gap-3">
              <Field label="First month" hint={`The plan runs from ${dateLabel(g.startMonth, 0)} to ${dateLabel(g.startMonth, g.months - 1)}.`}>
                <input type="month" className="field" value={g.startMonth} onChange={(e) => e.target.value && set({ startMonth: e.target.value })} />
              </Field>
              <Field label="Length in months" hint="Changing the length stretches or shrinks every task with it.">
                <div className="flex gap-2">
                  <select className="field" value={info.choices.includes(g.months) ? g.months : ''} onChange={(e) => e.target.value && setMonths(Number(e.target.value))}>
                    {!info.choices.includes(g.months) && <option value="">Other</option>}
                    {info.choices.map((m) => (
                      <option key={m} value={m}>
                        {m} months{m % 12 === 0 ? ` (${m / 12} year${m > 12 ? 's' : ''})` : ''}
                      </option>
                    ))}
                  </select>
                  <input type="number" min={1} max={120} className="field w-24" value={g.months} onChange={(e) => setMonths(Number(e.target.value) || 1)} />
                </div>
              </Field>
            </div>
          </Section>
        </>
      )}

      {step === 2 && (
        <>
          <StepHeading title="Tasks and milestones" text="Start is the month the task begins, counted from 1. A duration of 0 makes a milestone, such as a deadline. Tasks with the same phase are grouped together." />
          <datalist id="frt-phases">
            {phases.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
          <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
            <div className="grid grid-cols-[130px_1fr_78px_78px_60px_76px] gap-1.5 border-b border-slate-200 bg-slate-50 px-2 py-1.5 text-[11px] font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-800/60">
              <span>Phase</span>
              <span>Task</span>
              <span>Start</span>
              <span>Months</span>
              <span>Done %</span>
              <span />
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {g.tasks.map((t, i) => (
                <div key={t.id} className="grid grid-cols-[130px_1fr_78px_78px_60px_76px] items-center gap-1.5 px-2 py-1.5">
                  <input className="field px-1.5! text-[12px]!" list="frt-phases" value={t.phase} onChange={(e) => setTask(i, { phase: e.target.value })} />
                  <div className="flex items-center gap-1">
                    {t.duration === 0 && <Diamond size={13} className="shrink-0 fill-amber-400 text-amber-500" />}
                    <input className="field px-1.5! text-[12px]!" value={t.name} onChange={(e) => setTask(i, { name: e.target.value })} />
                  </div>
                  <input
                    type="number"
                    step={0.25}
                    min={1}
                    title={dateLabel(g.startMonth, t.start)}
                    className="field px-1.5! text-[12px]! tabular-nums"
                    value={t.start + 1}
                    onChange={(e) => setTask(i, { start: Math.max(0, quarter((Number(e.target.value) || 1) - 1)) })}
                  />
                  <input
                    type="number"
                    step={0.25}
                    min={0}
                    className="field px-1.5! text-[12px]! tabular-nums"
                    value={t.duration}
                    onChange={(e) => setTask(i, { duration: Math.max(0, quarter(Number(e.target.value) || 0)) })}
                  />
                  <input
                    type="number"
                    step={10}
                    min={0}
                    max={100}
                    className="field px-1.5! text-[12px]! tabular-nums"
                    value={t.progress}
                    disabled={t.duration === 0}
                    onChange={(e) => setTask(i, { progress: Math.max(0, Math.min(100, Math.round(Number(e.target.value) || 0))) })}
                  />
                  <div className="flex justify-end">
                    <IconBtn label="Move up" onClick={() => move(i, -1)} disabled={i === 0}><ArrowUp size={14} /></IconBtn>
                    <IconBtn label="Move down" onClick={() => move(i, 1)} disabled={i === g.tasks.length - 1}><ArrowDown size={14} /></IconBtn>
                    <IconBtn label="Delete" danger onClick={() => set({ tasks: g.tasks.filter((_, j) => j !== i) })}><Trash2 size={14} /></IconBtn>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex gap-2 border-t border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-800/40">
              <button type="button" className="btn-ghost py-1!" onClick={() => add(false)}><Plus size={14} /> Add task</button>
              <button type="button" className="btn-ghost py-1!" onClick={() => add(true)}><Diamond size={13} /> Add milestone</button>
            </div>
          </div>
        </>
      )}

      {step === 3 && <DesignStep draft={draft} setDraft={(x) => setDraft(x as GanttDoc)} />}
    </WizardShell>
  )
}

function IconBtn({ children, label, onClick, disabled, danger }: { children: JSX.Element; label: string; onClick(): void; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`grid h-7 w-6 place-items-center rounded text-slate-400 transition disabled:opacity-25 ${danger ? 'hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40' : 'hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800'}`}
    >
      {children}
    </button>
  )
}
