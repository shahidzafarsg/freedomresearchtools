import { create } from 'zustand'
import type { Doc, GanttOptions, ModuleKind, PrismaOptions } from './types'

export type Panel = 'designs' | 'themes' | 'options'

interface WizardState {
  kind: ModuleKind
  /** The document being edited, or null for a new one. */
  doc: Doc | null
}

interface State {
  doc: Doc | null
  path: string | null
  name: string
  dirty: boolean
  /** Zoom factor, or 'fit' to fit the window. */
  zoom: number | 'fit'
  /** The zoom 'fit' works out to, for the status bar. */
  fitZoom: number
  panel: Panel
  wizard: WizardState | null
  exportOpen: boolean
  aboutOpen: boolean
  guideOpen: boolean
  toast: { text: string; kind: 'ok' | 'error' } | null
  /** A design or theme under the pointer, shown in the preview until the pointer leaves. */
  peek: { design?: string; theme?: string } | null

  setDoc(doc: Doc, path: string | null, name: string): void
  update(fn: (doc: Doc) => Doc): void
  setDesign(id: string): void
  setTheme(id: string): void
  setOption(key: keyof PrismaOptions | keyof GanttOptions, value: boolean): void
  markSaved(path: string | null, name: string): void
  closeDoc(): void
  setZoom(z: number | 'fit'): void
  setFitZoom(z: number): void
  setPanel(p: Panel): void
  openWizard(kind: ModuleKind, doc?: Doc | null): void
  closeWizard(): void
  setDialog(which: 'exportOpen' | 'aboutOpen' | 'guideOpen', open: boolean): void
  notify(text: string, kind?: 'ok' | 'error'): void
  setPeek(peek: { design?: string; theme?: string } | null): void
}

let toastTimer: ReturnType<typeof setTimeout> | undefined

export const useStore = create<State>((set, get) => ({
  doc: null,
  path: null,
  name: 'Untitled',
  dirty: false,
  zoom: 'fit',
  fitZoom: 1,
  panel: 'designs',
  wizard: null,
  exportOpen: false,
  aboutOpen: false,
  guideOpen: false,
  toast: null,
  peek: null,

  setDoc: (doc, path, name) => set({ doc, path, name, dirty: false, zoom: 'fit' }),
  update: (fn) => {
    const doc = get().doc
    if (doc) set({ doc: fn(doc), dirty: true })
  },
  setDesign: (id) => {
    set({ peek: null })
    if (get().doc?.design !== id) get().update((d) => ({ ...d, design: id }))
  },
  setTheme: (id) => {
    set({ peek: null })
    if (get().doc?.theme !== id) get().update((d) => ({ ...d, theme: id }))
  },
  setOption: (key, value) =>
    get().update((d) => ({ ...d, options: { ...d.options, [key]: value } }) as Doc),
  markSaved: (path, name) => set({ path, name, dirty: false }),
  closeDoc: () => set({ doc: null, path: null, name: 'Untitled', dirty: false }),
  setZoom: (zoom) => set({ zoom }),
  setFitZoom: (fitZoom) => set({ fitZoom }),
  setPanel: (panel) => set({ panel }),
  openWizard: (kind, doc = null) => set({ wizard: { kind, doc } }),
  closeWizard: () => set({ wizard: null }),
  setDialog: (which, open) => set({ [which]: open } as Partial<State>),
  notify: (text, kind = 'ok') => {
    clearTimeout(toastTimer)
    set({ toast: { text, kind } })
    toastTimer = setTimeout(() => set({ toast: null }), 3200)
  },
  setPeek: (peek) => set({ peek }),
}))
