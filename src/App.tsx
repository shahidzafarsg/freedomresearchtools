import { CheckCircle2, XCircle } from 'lucide-react'
import { useEffect } from 'react'
import { openPath, save } from './commands'
import AboutDialog from './components/dialogs/AboutDialog'
import ExportDialog from './components/dialogs/ExportDialog'
import GuideDialog from './components/dialogs/GuideDialog'
import MenuBar from './components/MenuBar'
import Preview from './components/Preview'
import Ribbon from './components/Ribbon'
import SidePanel from './components/SidePanel'
import StartScreen from './components/StartScreen'
import StatusBar from './components/StatusBar'
import GanttWizard from './components/wizard/GanttWizard'
import PrismaWizard from './components/wizard/PrismaWizard'
import { rasterise } from './lib/export'
import { isMac, native } from './lib/native'
import { renderDoc } from './lib/render'
import { handleKey, run } from './menus'
import { useStore } from './store'

export default function App() {
  const doc = useStore((s) => s.doc)
  const name = useStore((s) => s.name)
  const dirty = useStore((s) => s.dirty)
  const wizard = useStore((s) => s.wizard)
  const exportOpen = useStore((s) => s.exportOpen)
  const aboutOpen = useStore((s) => s.aboutOpen)
  const guideOpen = useStore((s) => s.guideOpen)
  const toast = useStore((s) => s.toast)

  // Keyboard shortcuts.
  useEffect(() => {
    const key = (e: KeyboardEvent) => handleKey(e)
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  // The window title, and whether closing should ask first.
  useEffect(() => {
    const title = doc ? `${name}${dirty ? ' •' : ''} - FreedomResearchTools` : 'FreedomResearchTools'
    document.title = title
    native?.setTitle(title)
    native?.setDirty(!!doc && dirty)
  }, [doc, name, dirty])

  // The desktop: menu commands from the Mac menu bar, files opened from Explorer or
  // Finder, and the close button with unsaved work.
  useEffect(() => {
    if (!native) return
    const offs = [
      native.onMenuCommand((cmd) => run(cmd)),
      native.onOpenRequest((path) => openPath(path)),
      // The main process has already asked; Save was chosen.
      native.onCloseRequest(async () => native!.answerClose(await save(false))),
    ]
    native.startupFile().then((p) => {
      if (p) openPath(p)
    })
    return () => offs.forEach((off) => off())
  }, [])

  // Exposed for the packaged-build smoke test (scripts/smoke.mjs).
  useEffect(() => {
    Object.assign(window, { __frt: { store: useStore, run, renderDoc, rasterise } })
  }, [])

  return (
    <div className="flex h-full flex-col">
      {!isMac && <MenuBar />}
      <Ribbon />
      <main className="flex min-h-0 flex-1">
        {doc ? (
          <>
            <Preview />
            <SidePanel />
          </>
        ) : (
          <StartScreen />
        )}
      </main>
      <StatusBar />

      {wizard?.kind === 'prisma' && <PrismaWizard editing={wizard.doc?.kind === 'prisma' ? wizard.doc : null} />}
      {wizard?.kind === 'gantt' && <GanttWizard editing={wizard.doc?.kind === 'gantt' ? wizard.doc : null} />}
      {exportOpen && doc && <ExportDialog />}
      {aboutOpen && <AboutDialog />}
      {guideOpen && <GuideDialog />}

      {toast && (
        <div
          role="status"
          className={`pop fixed bottom-10 right-5 z-[60] flex max-w-md items-center gap-2 rounded-lg px-4 py-2.5 text-[13px] text-white shadow-xl ${
            toast.kind === 'error' ? 'bg-red-600' : 'bg-slate-900 dark:bg-slate-700'
          }`}
        >
          {toast.kind === 'error' ? <XCircle size={16} /> : <CheckCircle2 size={16} className="text-brand-500" />}
          {toast.text}
        </div>
      )}
    </div>
  )
}
