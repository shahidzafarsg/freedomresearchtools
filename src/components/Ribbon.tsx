import {
  ChartGantt, Copy, FolderOpen, ImageDown, LayoutTemplate, Maximize, Palette, Save, SaveAll,
  SlidersHorizontal, WandSparkles, Workflow, ZoomIn, ZoomOut, type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { run, type CommandId } from '../menus'
import { THEMES } from '../lib/themes'
import { useStore } from '../store'

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex h-full shrink-0 flex-col border-r border-slate-200 px-2 last:border-r-0 dark:border-slate-800">
      <div className="flex flex-1 items-center gap-1">{children}</div>
      <div className="pb-0.5 text-center text-[10.5px] text-slate-400">{label}</div>
    </div>
  )
}

function Big({ icon: Icon, label, cmd, disabled, accent, active }: {
  icon: LucideIcon; label: string; cmd: CommandId; disabled?: boolean; accent?: boolean; active?: boolean
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => run(cmd)}
      className={`flex h-[62px] w-[74px] flex-col items-center justify-center gap-1 rounded-md px-1 text-center text-[11.5px] leading-tight transition disabled:pointer-events-none disabled:opacity-35 ${
        active ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-500/30 dark:bg-slate-800 dark:text-brand-100' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
      }`}
    >
      <span
        className={`grid h-8 w-8 place-items-center rounded-lg ${
          accent ? 'bg-gradient-to-br from-brand-600 to-ink-500 text-white shadow-sm' : 'text-brand-600 dark:text-brand-500'
        }`}
      >
        <Icon size={accent ? 18 : 22} strokeWidth={1.7} />
      </span>
      <span>{label}</span>
    </button>
  )
}

function Small({ icon: Icon, label, cmd, disabled }: { icon: LucideIcon; label: string; cmd: CommandId; disabled?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => run(cmd)}
      className="flex h-[21px] w-full items-center gap-2 whitespace-nowrap rounded px-2 text-[12px] transition hover:bg-slate-100 disabled:pointer-events-none disabled:opacity-35 dark:hover:bg-slate-800"
    >
      <Icon size={15} strokeWidth={1.8} className="text-slate-500" />
      {label}
    </button>
  )
}

/** The most used commands, a click away. */
export default function Ribbon() {
  const doc = useStore((s) => s.doc)
  const panel = useStore((s) => s.panel)
  const setTheme = useStore((s) => s.setTheme)
  const none = !doc

  return (
    <div className="flex h-[88px] shrink-0 items-stretch overflow-x-auto overflow-y-hidden border-b border-slate-200 bg-white/95 px-1 pt-1 shadow-[0_1px_2px_rgba(0,0,0,.03)] dark:border-slate-800 dark:bg-slate-900" data-ribbon>
      <Group label="Create">
        <Big icon={Workflow} label="PRISMA Diagram" cmd="new-prisma" />
        <Big icon={ChartGantt} label="Gantt Chart" cmd="new-gantt" />
      </Group>
      <Group label="File">
        <div className="flex flex-col">
          <Small icon={FolderOpen} label="Open" cmd="open" />
          <Small icon={Save} label="Save" cmd="save" disabled={none} />
          <Small icon={SaveAll} label="Save As" cmd="save-as" disabled={none} />
        </div>
      </Group>
      <Group label="Data">
        <Big icon={WandSparkles} label="Edit in Wizard" cmd="edit-data" disabled={none} />
      </Group>
      <Group label="Style">
        <Big icon={LayoutTemplate} label="Designs" cmd="panel-designs" disabled={none} active={!!doc && panel === 'designs'} />
        <Big icon={Palette} label="Themes" cmd="panel-themes" disabled={none} active={!!doc && panel === 'themes'} />
        <Big icon={SlidersHorizontal} label="Options" cmd="panel-options" disabled={none} active={!!doc && panel === 'options'} />
        <div className={`ml-1 grid grid-cols-5 gap-1 ${none ? 'pointer-events-none opacity-35' : ''}`} aria-label="Quick themes">
          {THEMES.slice(0, 10).map((t) => (
            <button
              key={t.id}
              type="button"
              title={t.name}
              onClick={() => setTheme(t.id)}
              className={`h-[22px] w-[22px] overflow-hidden rounded-md border transition hover:scale-110 ${
                doc?.theme === t.id ? 'border-slate-900 ring-2 ring-brand-500 dark:border-white' : 'border-slate-300 dark:border-slate-600'
              }`}
              style={{ background: `linear-gradient(135deg, ${t.primary} 0 50%, ${t.accent} 50% 100%)` }}
            />
          ))}
        </div>
      </Group>
      <Group label="View">
        <div className="flex flex-col">
          <Small icon={ZoomIn} label="Zoom In" cmd="zoom-in" disabled={none} />
          <Small icon={ZoomOut} label="Zoom Out" cmd="zoom-out" disabled={none} />
          <Small icon={Maximize} label="Fit to Window" cmd="zoom-fit" disabled={none} />
        </div>
      </Group>
      <Group label="Export">
        <Big icon={ImageDown} label="Export 4K Image" cmd="export" disabled={none} accent />
        <Big icon={Copy} label="Copy as Picture" cmd="copy" disabled={none} />
      </Group>
    </div>
  )
}
