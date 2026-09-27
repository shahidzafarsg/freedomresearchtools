import { Calculator, FileClock, Layers, ListTree, Workflow } from 'lucide-react'
import { useRef, useState } from 'react'
import { checkPrisma, defaultPrismaOptions, newPrisma, resolvePrisma, TEMPLATES } from '../../lib/prisma/model'
import { useStore } from '../../store'
import type { PrismaData, PrismaDoc, PrismaTemplate } from '../../types'
import { Toggle } from '../SidePanel'
import DesignStep from './DesignStep'
import { Choice, CountList, Field, NumberField, Section, StepHeading, WizardShell } from './WizardShell'

const STEPS = ['Review', 'Identification', 'Screening', 'Eligibility', 'Included', 'Design']

const ICONS: Record<PrismaTemplate, JSX.Element> = {
  'p2020-db': <Workflow size={18} />,
  'p2020-other': <Layers size={18} />,
  'p2020-updated': <FileClock size={18} />,
  p2009: <ListTree size={18} />,
}

export default function PrismaWizard({ editing }: { editing: PrismaDoc | null }) {
  const [draft, setDraft] = useState<PrismaDoc>(
    () => editing ?? { kind: 'prisma', data: newPrisma(), options: defaultPrismaOptions(), design: 'official', theme: 'prisma' },
  )
  const initial = useRef(JSON.stringify(draft))
  const [step, setStep] = useState(0)
  const d = draft.data
  const n = resolvePrisma(d)
  const set = (patch: Partial<PrismaData>) => setDraft({ ...draft, data: { ...d, ...patch } })
  const auto = d.auto
  const p2009 = d.template === 'p2009'
  const other = d.template === 'p2020-other'
  const updated = d.template === 'p2020-updated'

  const cancel = () => {
    const s = useStore.getState()
    if (JSON.stringify(draft) !== initial.current && !window.confirm('Discard the changes made in the wizard?')) return
    s.closeWizard()
  }
  const finish = () => {
    const s = useStore.getState()
    if (editing) s.update(() => draft)
    else s.setDoc(draft, null, d.title.trim() ? d.title.trim().slice(0, 60) : 'PRISMA flow diagram')
    if (!editing) useStore.setState({ dirty: true })
    s.closeWizard()
  }

  /** Turning automatic totals off keeps the figures as they stand. */
  const setAuto = (on: boolean) => {
    if (on) return set({ auto: true })
    set({
      auto: false, screened: n.screened, sought: n.sought, assessed: n.assessed,
      studiesIncluded: n.studiesIncluded, reportsIncluded: n.reportsIncluded, otherSought: n.otherSought, otherAssessed: n.otherAssessed,
    })
  }

  return (
    <WizardShell
      title={editing ? 'Edit PRISMA flow diagram' : 'New PRISMA flow diagram'}
      steps={STEPS}
      step={step}
      setStep={setStep}
      draft={draft}
      onCancel={cancel}
      onFinish={finish}
      notes={checkPrisma(d).filter((t) => !t.startsWith('No records'))}
      finishLabel={editing ? 'Apply' : 'Finish'}
    >
      {step === 0 && (
        <>
          <StepHeading title="About your review" text="Choose the PRISMA template that fits your review. The template can be changed later without losing the numbers entered." />
          <div className="mb-5">
            <Field label="Review title (optional)" hint="Shown above the diagram when the title is turned on.">
              <input className="field" value={d.title} placeholder="e.g. Effectiveness of peer tutoring in higher education: a systematic review" onChange={(e) => set({ title: e.target.value })} />
            </Field>
          </div>
          <Section title="Template">
            <div className="grid gap-2">
              {TEMPLATES.map((t) => (
                <Choice key={t.id} selected={d.template === t.id} onClick={() => set({ template: t.id })} title={t.name} text={t.description} icon={ICONS[t.id]} />
              ))}
            </div>
          </Section>
          <div className="rounded-xl border border-slate-200 p-2 dark:border-slate-700">
            <Toggle
              label="Work out the totals automatically"
              hint="Records screened, reports sought, reports assessed and studies included are calculated from the numbers before them. Turn off to type every figure yourself."
              on={auto}
              onChange={setAuto}
            />
            <Toggle label="Show the review title on the diagram" on={draft.options.showTitle} onChange={(v) => setDraft({ ...draft, options: { ...draft.options, showTitle: v } })} />
          </div>
        </>
      )}

      {step === 1 && (
        <>
          <StepHeading title="Identification" text="How many records did each search return, and how many were removed before screening?" />
          <Section
            title="Databases searched"
            aside={!p2009 && (
              <label className="flex items-center gap-2 text-[12px] text-slate-600 dark:text-slate-300">
                <input type="checkbox" className="accent-teal-600" checked={d.itemiseDatabases} onChange={(e) => set({ itemiseDatabases: e.target.checked })} />
                List each database on the diagram
              </label>
            )}
          >
            <CountList items={d.databases} onChange={(databases) => set({ databases })} nameLabel="Database" addLabel="Add database" placeholder="e.g. Scopus" />
          </Section>
          {!p2009 && (
            <div className="mb-5 grid grid-cols-2 gap-3">
              <NumberField label="Records from registers" value={d.registers} onChange={(registers) => set({ registers })} hint="Trial registers such as ClinicalTrials.gov." />
            </div>
          )}
          {(other || p2009) && (
            <Section title={p2009 ? 'Additional records from other sources' : 'Other methods: records identified from'}>
              <CountList items={d.otherSources} onChange={(otherSources) => set({ otherSources })} nameLabel="Source" addLabel="Add source" placeholder="e.g. Citation searching" />
            </Section>
          )}
          <Section title="Records removed before screening">
            <div className="grid grid-cols-2 gap-3">
              <NumberField label="Duplicate records removed" value={d.removedDuplicates} onChange={(removedDuplicates) => set({ removedDuplicates })} />
              {!p2009 && (
                <>
                  <NumberField label="Marked ineligible by automation tools" value={d.removedAutomation} onChange={(removedAutomation) => set({ removedAutomation })} />
                  <NumberField label="Removed for other reasons" value={d.removedOther} onChange={(removedOther) => set({ removedOther })} />
                </>
              )}
            </div>
          </Section>
          {updated && (
            <Section title="Previous version of the review">
              <div className="grid grid-cols-2 gap-3">
                <NumberField label="Studies included previously" value={d.previousStudies} onChange={(previousStudies) => set({ previousStudies })} />
                <NumberField label="Reports of those studies" value={d.previousReports} onChange={(previousReports) => set({ previousReports })} />
              </div>
            </Section>
          )}
          <Tally rows={[['Records identified', n.identified], ['Records removed', n.removed]]} />
        </>
      )}

      {step === 2 && (
        <>
          <StepHeading title="Screening" text={p2009 ? 'Titles and abstracts screened, and records excluded at this stage.' : 'Titles and abstracts screened, records excluded, and full-text reports sought and not retrieved.'} />
          <Section title="Title and abstract screening">
            <div className="grid grid-cols-2 gap-3">
              <NumberField label={p2009 ? 'Records after duplicates removed, and screened' : 'Records screened'} value={d.screened} computed={auto ? n.screened : undefined} onChange={(screened) => set({ screened })} />
              <NumberField label="Records excluded" value={d.excludedScreening} onChange={(excludedScreening) => set({ excludedScreening })} />
            </div>
          </Section>
          {!p2009 && (
            <Section title="Retrieval of full texts">
              <div className="grid grid-cols-2 gap-3">
                <NumberField label="Reports sought for retrieval" value={d.sought} computed={auto ? n.sought : undefined} onChange={(sought) => set({ sought })} />
                <NumberField label="Reports not retrieved" value={d.notRetrieved} onChange={(notRetrieved) => set({ notRetrieved })} />
              </div>
            </Section>
          )}
          {other && (
            <Section title="Other methods: retrieval">
              <div className="grid grid-cols-2 gap-3">
                <NumberField label="Reports sought for retrieval" value={d.otherSought} computed={auto ? n.otherSought : undefined} onChange={(otherSought) => set({ otherSought })} />
                <NumberField label="Reports not retrieved" value={d.otherNotRetrieved} onChange={(otherNotRetrieved) => set({ otherNotRetrieved })} />
              </div>
            </Section>
          )}
          <AutoHint auto={auto} onOff={() => setAuto(false)} />
        </>
      )}

      {step === 3 && (
        <>
          <StepHeading title="Eligibility" text="Full-text reports assessed, and the reasons reports were excluded. Each reason appears in the diagram with its number." />
          <div className="mb-5 grid grid-cols-2 gap-3">
            <NumberField label={p2009 ? 'Full-text articles assessed' : 'Reports assessed for eligibility'} value={d.assessed} computed={auto ? n.assessed : undefined} onChange={(assessed) => set({ assessed })} />
          </div>
          <Section title="Reasons for exclusion">
            <CountList items={d.excludedReasons} onChange={(excludedReasons) => set({ excludedReasons })} nameLabel="Reason" addLabel="Add reason" placeholder="e.g. Wrong population" />
          </Section>
          {other && (
            <>
              <div className="mb-5 grid grid-cols-2 gap-3">
                <NumberField label="Other methods: reports assessed" value={d.otherAssessed} computed={auto ? n.otherAssessed : undefined} onChange={(otherAssessed) => set({ otherAssessed })} />
              </div>
              <Section title="Other methods: reasons for exclusion">
                <CountList items={d.otherExcludedReasons} onChange={(otherExcludedReasons) => set({ otherExcludedReasons })} nameLabel="Reason" addLabel="Add reason" />
              </Section>
            </>
          )}
          <AutoHint auto={auto} onOff={() => setAuto(false)} />
        </>
      )}

      {step === 4 && (
        <>
          <StepHeading title="Included" text="The studies, and the reports of them, that the review includes." />
          <div className="mb-5 grid grid-cols-2 gap-3">
            <NumberField label={p2009 ? 'Studies in qualitative synthesis' : updated ? 'New studies included' : 'Studies included in review'} value={d.studiesIncluded} computed={auto ? n.studiesIncluded : undefined} onChange={(studiesIncluded) => set({ studiesIncluded })} />
            {!p2009 && (
              <NumberField
                label={updated ? 'Reports of new included studies' : 'Reports of included studies'}
                value={auto ? Math.max(d.reportsIncluded, 0) : d.reportsIncluded}
                onChange={(reportsIncluded) => set({ reportsIncluded })}
                hint={auto ? `Leave empty to use the number of studies (${n.studiesIncluded}). Enter more if some studies have several reports.` : undefined}
              />
            )}
            {p2009 && (
              <NumberField label="Studies in quantitative synthesis (meta-analysis)" value={d.quantitative} onChange={(quantitative) => set({ quantitative })} />
            )}
          </div>
          {p2009 && <Toggle label="Show the meta-analysis box" on={d.showQuantitative} onChange={(showQuantitative) => set({ showQuantitative })} />}
          {updated && <Tally rows={[['Total studies included', n.totalStudies], ['Total reports included', n.totalReports]]} />}
          <AutoHint auto={auto} onOff={() => setAuto(false)} />
        </>
      )}

      {step === 5 && <DesignStep draft={draft} setDraft={(x) => setDraft(x as PrismaDoc)} />}
    </WizardShell>
  )
}

function Tally({ rows }: { rows: [string, number][] }) {
  return (
    <div className="flex flex-wrap gap-3">
      {rows.map(([k, v]) => (
        <div key={k} className="rounded-lg bg-slate-100 px-3 py-2 dark:bg-slate-800">
          <div className="text-[11px] text-slate-500">{k}</div>
          <div className="text-[18px] font-semibold tabular-nums">{v.toLocaleString('en-GB')}</div>
        </div>
      ))}
    </div>
  )
}

function AutoHint({ auto, onOff }: { auto: boolean; onOff(): void }) {
  if (!auto) return null
  return (
    <p className="mt-2 flex items-center gap-2 text-[12px] text-slate-500">
      <Calculator size={14} /> Figures marked Calculated follow from the ones before them.
      <button type="button" className="font-medium text-brand-600 hover:underline" onClick={onOff}>Type them yourself</button>
    </p>
  )
}
