/**
 * The three menus, File, Tools and Help, described once. The in-window menu
 * bar on Windows draws them; on a Mac the same commands arrive from the
 * system menu bar by id.
 */
import {
  closeDocument, copyToClipboard, editInWizard, exitApp, exportImage, newDocument, openDoc, save,
  zoomActual, zoomBy, zoomFit,
} from './commands'
import { isMac, openLink } from './lib/native'
import { useStore } from './store'

export type CommandId =
  | 'new-prisma' | 'new-gantt' | 'open' | 'save' | 'save-as' | 'export' | 'copy' | 'close' | 'exit'
  | 'edit-data' | 'panel-designs' | 'panel-themes' | 'panel-options'
  | 'zoom-in' | 'zoom-out' | 'zoom-fit' | 'zoom-100'
  | 'guide' | 'website' | 'about'

const st = () => useStore.getState()
const showPanel = (p: 'designs' | 'themes' | 'options') => st().doc && st().setPanel(p)

export const COMMANDS: Record<CommandId, () => void> = {
  'new-prisma': () => newDocument('prisma'),
  'new-gantt': () => newDocument('gantt'),
  open: () => openDoc(),
  save: () => save(false),
  'save-as': () => save(true),
  export: () => exportImage(),
  copy: () => copyToClipboard(),
  close: () => closeDocument(),
  exit: () => exitApp(),
  'edit-data': () => editInWizard(),
  'panel-designs': () => showPanel('designs'),
  'panel-themes': () => showPanel('themes'),
  'panel-options': () => showPanel('options'),
  'zoom-in': () => zoomBy(1),
  'zoom-out': () => zoomBy(-1),
  'zoom-fit': () => zoomFit(),
  'zoom-100': () => zoomActual(),
  guide: () => st().setDialog('guideOpen', true),
  website: () => openLink('https://freedomsoft.uk/freedomresearchtools'),
  about: () => st().setDialog('aboutOpen', true),
}

export function run(id: string) {
  const fn = COMMANDS[id as CommandId]
  if (fn) fn()
}

const mod = isMac ? '⌘' : 'Ctrl+'
const shift = isMac ? '⇧' : 'Shift+'

export interface MenuItem {
  id?: CommandId
  label: string
  keys?: string
  /** Needs an open document. */
  needsDoc?: boolean
  separator?: boolean
}

export const MENUS: { name: string; items: MenuItem[] }[] = [
  {
    name: 'File',
    items: [
      { id: 'new-prisma', label: 'New PRISMA Flow Diagram…', keys: `${mod}N` },
      { id: 'new-gantt', label: 'New Gantt Chart…', keys: `${mod}${shift}N` },
      { id: 'open', label: 'Open…', keys: `${mod}O` },
      { separator: true, label: '' },
      { id: 'save', label: 'Save', keys: `${mod}S`, needsDoc: true },
      { id: 'save-as', label: 'Save As…', keys: `${mod}${shift}S`, needsDoc: true },
      { separator: true, label: '' },
      { id: 'export', label: 'Export 4K Image…', keys: `${mod}E`, needsDoc: true },
      { id: 'copy', label: 'Copy as Picture', keys: `${mod}${shift}C`, needsDoc: true },
      { separator: true, label: '' },
      { id: 'close', label: 'Close', keys: `${mod}W`, needsDoc: true },
      { id: 'exit', label: isMac ? 'Quit' : 'Exit', keys: isMac ? '⌘Q' : 'Alt+F4' },
    ],
  },
  {
    name: 'Tools',
    items: [
      { id: 'new-prisma', label: 'PRISMA Flow Diagram Wizard…' },
      { id: 'new-gantt', label: 'Gantt Chart Wizard…' },
      { id: 'edit-data', label: 'Edit Data in Wizard…', keys: 'F2', needsDoc: true },
      { separator: true, label: '' },
      { id: 'panel-designs', label: 'Designs', needsDoc: true },
      { id: 'panel-themes', label: 'Themes', needsDoc: true },
      { id: 'panel-options', label: 'Diagram Options', needsDoc: true },
      { separator: true, label: '' },
      { id: 'zoom-in', label: 'Zoom In', keys: `${mod}+`, needsDoc: true },
      { id: 'zoom-out', label: 'Zoom Out', keys: `${mod}−`, needsDoc: true },
      { id: 'zoom-fit', label: 'Fit to Window', keys: `${mod}0`, needsDoc: true },
      { id: 'zoom-100', label: 'Actual Size', keys: `${mod}1`, needsDoc: true },
    ],
  },
  {
    name: 'Help',
    items: [
      { id: 'guide', label: 'Getting Started', keys: 'F1' },
      { id: 'website', label: 'FreedomResearchTools Website' },
      { separator: true, label: '' },
      { id: 'about', label: 'About FreedomResearchTools' },
    ],
  },
]

/** Keyboard shortcuts, active everywhere except while a dialog is open. */
export function handleKey(e: KeyboardEvent): boolean {
  const s = st()
  const modal = s.wizard || s.exportOpen || s.aboutOpen || s.guideOpen
  const m = isMac ? e.metaKey : e.ctrlKey
  const k = e.key.toLowerCase()
  let id: CommandId | null = null
  if (e.key === 'F1') id = 'guide'
  else if (modal) return false
  else if (e.key === 'F2') id = 'edit-data'
  else if (m && e.shiftKey && k === 'n') id = 'new-gantt'
  else if (m && k === 'n') id = 'new-prisma'
  else if (m && k === 'o') id = 'open'
  else if (m && e.shiftKey && k === 's') id = 'save-as'
  else if (m && k === 's') id = 'save'
  else if (m && k === 'e') id = 'export'
  else if (m && e.shiftKey && k === 'c') id = 'copy'
  else if (m && k === 'w') id = 'close'
  else if (m && (k === '=' || k === '+')) id = 'zoom-in'
  else if (m && k === '-') id = 'zoom-out'
  else if (m && k === '0') id = 'zoom-fit'
  else if (m && k === '1') id = 'zoom-100'
  if (!id) return false
  const needsDoc = !['new-prisma', 'new-gantt', 'open', 'guide', 'about', 'website', 'exit'].includes(id)
  if (needsDoc && !s.doc) return false
  e.preventDefault()
  run(id)
  return true
}
