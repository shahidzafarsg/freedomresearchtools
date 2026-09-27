import type { Doc } from '../../types'
import Gallery from '../Gallery'
import { Section, StepHeading } from './WizardShell'

/** The last step of both wizards: a design and a theme, shown on the real diagram. */
export default function DesignStep({ draft, setDraft }: { draft: Doc; setDraft(d: Doc): void }) {
  return (
    <>
      <StepHeading title="Choose a design and a theme" text="Each thumbnail is your own diagram. Click one and the live preview changes at once. Both can be changed at any time after the wizard closes." />
      <Section title="Design">
        <Gallery doc={draft} what="design" columns={3} onPick={(id) => setDraft({ ...draft, design: id })} />
      </Section>
      <Section title="Theme">
        <Gallery doc={draft} what="theme" columns={3} onPick={(id) => setDraft({ ...draft, theme: id })} />
      </Section>
    </>
  )
}
