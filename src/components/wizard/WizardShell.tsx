import { Check, ChevronLeft, ChevronRight, Plus, Sparkles, Trash2 } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { renderDoc, svgUrl } from '../../lib/render'
import type { Count, Doc } from '../../types'
import Modal from '../dialogs/Modal'

interface ShellProps {
  title: string
  steps: string[]
  step: number
  setStep(n: number): void
  draft: Doc
  onCancel(): void
  onFinish(): void
  children: ReactNode
  /** Notes shown under the live preview. */
  notes?: string[]
  finishLabel?: string
}

/** A wizard: steps across the top, the form, and a live preview of the result. */
export function WizardShell({ title, steps, step, setStep, draft, onCancel, onFinish, children, notes = [], finishLabel = 'Finish' }: ShellProps) {
  const url = useMemo(() => svgUrl(renderDoc(draft).svg), [draft])
  const last = step === steps.length - 1

  return (
    <Modal
      title={
        <span className="flex items-center gap-2">
          <Sparkles size={17} className="text-brand-600" /> {title}
        </span>
      }
      onClose={onCancel}
      width="max-w-[1180px]"
      tall
      footer={
        <>
          <span className="text-[12px] text-slate-500">
            Step {step + 1} of {steps.length}
          </span>
          <button type="button" className="btn-ghost ml-auto" onClick={onCancel}>Cancel</button>
          <button type="button" className="btn-ghost" disabled={step === 0} onClick={() => setStep(step - 1)} data-wizard-back>
            <ChevronLeft size={15} /> Back
          </button>
          {!last && (
            <button type="button" className="btn-ghost" onClick={() => setStep(step + 1)} data-wizard-next>
              Next <ChevronRight size={15} />
            </button>
          )}
          <button type="button" className="btn-primary" onClick={onFinish} data-wizard-finish>
            <Check size={15} /> {last ? finishLabel : `${finishLabel} now`}
          </button>
        </>
      }
    >
      <div className="flex h-full min-h-0 flex-col">
        <ol className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50 px-5 py-2.5 dark:border-slate-800 dark:bg-slate-900/60">
          {steps.map((s, i) => (
            <li key={s} className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setStep(i)}
                className={`flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-[12.5px] font-medium transition ${
                  i === step ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:text-white dark:ring-slate-700' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <span
                  className={`grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold ${
                    i < step ? 'bg-brand-600 text-white' : i === step ? 'bg-gradient-to-br from-brand-600 to-ink-500 text-white' : 'bg-slate-200 text-slate-500 dark:bg-slate-700'
                  }`}
                >
                  {i < step ? <Check size={12} strokeWidth={3} /> : i + 1}
                </span>
                {s}
              </button>
              {i < steps.length - 1 && <span className="h-px w-4 bg-slate-300 dark:bg-slate-700" />}
            </li>
          ))}
        </ol>
        <div className="flex min-h-0 flex-1">
          <div className="scroll-thin min-w-0 flex-[1.25] overflow-y-auto px-6 py-5" data-wizard-step={step}>
            {children}
          </div>
          <div className="board flex w-[42%] min-w-0 flex-col border-l border-slate-200 dark:border-slate-800">
            <div className="px-4 pt-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Live preview</div>
            <div className="flex min-h-0 flex-1 items-center justify-center p-4">
              <img src={url} alt="Live preview" className="max-h-full max-w-full rounded-sm bg-white shadow-lg" />
            </div>
            {notes.length > 0 && (
              <div className="m-3 mt-0 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[12px] text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/50 dark:text-amber-200">
                {notes.map((n) => (
                  <div key={n}>• {n}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  )
}

export function StepHeading({ title, text }: { title: string; text?: string }) {
  return (
    <div className="mb-4">
      <h3 className="text-[17px] font-semibold text-slate-900 dark:text-white">{title}</h3>
      {text && <p className="mt-1 text-[13px] leading-relaxed text-slate-500">{text}</p>}
    </div>
  )
}

export function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="mb-5">
      <div className="mb-2 flex items-center justify-between">
        <h4 className="text-[12px] font-semibold uppercase tracking-wide text-slate-500">{title}</h4>
        {aside}
      </div>
      {children}
    </section>
  )
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[12.5px] font-medium text-slate-700 dark:text-slate-300">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11.5px] text-slate-500">{hint}</span>}
    </label>
  )
}

const toInt = (v: string) => Math.max(0, Math.round(Number(v.replace(/[^\d.]/g, '')) || 0))

/** A count. When `computed` is given the field shows it, worked out, and cannot be typed in. */
export function NumberField({ label, value, onChange, computed, hint }: {
  label: string; value: number; onChange(v: number): void; computed?: number; hint?: ReactNode
}) {
  const auto = computed !== undefined
  return (
    <Field
      label={label}
      hint={hint}
    >
      <div className="relative">
        <input
          className={`field pr-24 tabular-nums ${auto ? 'font-semibold' : ''}`}
          inputMode="numeric"
          value={auto ? computed.toLocaleString('en-GB') : value === 0 ? '' : String(value)}
          placeholder="0"
          disabled={auto}
          onChange={(e) => onChange(toInt(e.target.value))}
          onFocus={(e) => e.target.select()}
        />
        {auto && (
          <span className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-brand-50 px-2 py-0.5 text-[10.5px] font-semibold text-brand-700 dark:bg-slate-700 dark:text-brand-100">
            Calculated
          </span>
        )}
      </div>
    </Field>
  )
}

/** An editable list of names with counts: databases, sources, exclusion reasons. */
export function CountList({ items, onChange, nameLabel, addLabel, placeholder }: {
  items: Count[]; onChange(items: Count[]): void; nameLabel: string; addLabel: string; placeholder?: string
}) {
  const set = (i: number, patch: Partial<Count>) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)))
  const total = items.reduce((t, c) => t + (Number(c.n) || 0), 0)
  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-700">
      <div className="grid grid-cols-[1fr_120px_32px] gap-2 border-b border-slate-200 bg-slate-50 px-3 py-1.5 text-[11.5px] font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-800/60">
        <span>{nameLabel}</span>
        <span>Number (n)</span>
        <span />
      </div>
      <div className="space-y-1.5 p-2">
        {items.map((it, i) => (
          <div key={i} className="grid grid-cols-[1fr_120px_32px] items-center gap-2">
            <input className="field" value={it.name} placeholder={placeholder} onChange={(e) => set(i, { name: e.target.value })} />
            <input
              className="field tabular-nums"
              inputMode="numeric"
              value={it.n === 0 ? '' : String(it.n)}
              placeholder="0"
              onChange={(e) => set(i, { n: toInt(e.target.value) })}
              onFocus={(e) => e.target.select()}
            />
            <button type="button" aria-label="Remove" className="grid h-8 w-8 place-items-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40" onClick={() => onChange(items.filter((_, j) => j !== i))}>
              <Trash2 size={15} />
            </button>
          </div>
        ))}
        <div className="flex items-center justify-between pt-1">
          <button type="button" className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12.5px] font-medium text-brand-600 hover:bg-brand-50 dark:hover:bg-slate-800" onClick={() => onChange([...items, { name: '', n: 0 }])}>
            <Plus size={14} /> {addLabel}
          </button>
          <span className="pr-10 text-[12px] text-slate-500">
            Total: <b className="tabular-nums text-slate-700 dark:text-slate-200">{total.toLocaleString('en-GB')}</b>
          </span>
        </div>
      </div>
    </div>
  )
}

/** A large selectable card. */
export function Choice({ selected, onClick, title, text, icon }: { selected: boolean; onClick(): void; title: string; text: string; icon?: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${
        selected ? 'border-brand-500 bg-brand-50/70 ring-2 ring-brand-500/30 dark:bg-slate-800' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/50'
      }`}
    >
      {icon && <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${selected ? 'bg-gradient-to-br from-brand-600 to-ink-500 text-white' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'}`}>{icon}</span>}
      <span className="flex-1">
        <span className="block text-[13.5px] font-semibold text-slate-900 dark:text-white">{title}</span>
        <span className="mt-0.5 block text-[12.5px] leading-snug text-slate-500">{text}</span>
      </span>
      <span className={`mt-1 grid h-4 w-4 shrink-0 place-items-center rounded-full border-2 ${selected ? 'border-brand-600 bg-brand-600' : 'border-slate-300'}`}>
        {selected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
      </span>
    </button>
  )
}
