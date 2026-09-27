import { Minus, Plus } from 'lucide-react'
import { useMemo } from 'react'
import { zoomBy, zoomFit } from '../commands'
import { getGanttDesign } from '../lib/gantt/designs'
import { getPrismaDesign } from '../lib/prisma/designs'
import { renderDoc } from '../lib/render'
import { getTheme } from '../lib/themes'
import { useStore } from '../store'

export default function StatusBar() {
  const doc = useStore((s) => s.doc)
  const zoom = useStore((s) => s.zoom)
  const fitZoom = useStore((s) => s.fitZoom)
  const size = useMemo(() => (doc ? renderDoc(doc) : null), [doc])
  const k = zoom === 'fit' ? fitZoom : zoom

  return (
    <div className="flex h-7 shrink-0 items-center gap-4 border-t border-slate-200 bg-white px-3 text-[11.5px] text-slate-500 dark:border-slate-800 dark:bg-slate-900">
      {doc ? (
        <>
          <span className="font-medium text-slate-700 dark:text-slate-300">{doc.kind === 'prisma' ? 'PRISMA flow diagram' : 'Gantt chart'}</span>
          <span>Design: {doc.kind === 'prisma' ? getPrismaDesign(doc.design).name : getGanttDesign(doc.design).name}</span>
          <span>Theme: {getTheme(doc.theme).name}</span>
          {size && <span className="hidden md:inline">Drawn at {size.width} × {size.height}, exported sharp at up to 8K</span>}
          <div className="ml-auto flex items-center gap-1">
            <button type="button" aria-label="Zoom out" className="rounded p-0.5 hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => zoomBy(-1)}>
              <Minus size={13} />
            </button>
            <button type="button" className="w-12 rounded py-0.5 text-center hover:bg-slate-100 dark:hover:bg-slate-800" title="Fit to window" onClick={zoomFit}>
              {Math.round(k * 100)}%
            </button>
            <button type="button" aria-label="Zoom in" className="rounded p-0.5 hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => zoomBy(1)}>
              <Plus size={13} />
            </button>
          </div>
        </>
      ) : (
        <span>Ready. Choose a tool to begin.</span>
      )}
    </div>
  )
}
