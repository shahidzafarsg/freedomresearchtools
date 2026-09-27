import { useEffect, useMemo, useRef } from 'react'
import { zoomBy } from '../commands'
import { renderDoc, svgUrl } from '../lib/render'
import { useStore } from '../store'

/** The diagram, drawn large, with zoom. */
export default function Preview() {
  const doc = useStore((s) => s.doc)!
  const peek = useStore((s) => s.peek)
  const zoom = useStore((s) => s.zoom)
  const fitZoom = useStore((s) => s.fitZoom)
  const setFitZoom = useStore((s) => s.setFitZoom)
  const box = useRef<HTMLDivElement>(null)

  const rendered = useMemo(
    () => renderDoc(doc, peek?.design ?? doc.design, peek?.theme ?? doc.theme),
    [doc, peek],
  )
  const url = useMemo(() => svgUrl(rendered.svg), [rendered])

  // Work out the zoom that fits the diagram in the window.
  useEffect(() => {
    const el = box.current
    if (!el) return
    const measure = () => {
      const pad = 56
      const k = Math.min((el.clientWidth - pad) / rendered.width, (el.clientHeight - pad) / rendered.height)
      setFitZoom(Math.max(0.05, Math.min(2, k)))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [rendered.width, rendered.height, setFitZoom])

  // Ctrl + wheel zooms, as in any document viewer.
  useEffect(() => {
    const el = box.current
    if (!el) return
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      zoomBy(e.deltaY < 0 ? 1 : -1)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])

  const k = zoom === 'fit' ? fitZoom : zoom
  const w = rendered.width * k
  const h = rendered.height * k

  return (
    <div ref={box} className="board scroll-thin relative min-w-0 flex-1 overflow-auto" data-preview>
      <div className="flex min-h-full min-w-full items-center justify-center p-7" style={{ width: 'max-content', height: 'max-content' }}>
        <img
          src={url}
          width={w}
          height={h}
          alt="Diagram preview"
          draggable={false}
          className="max-w-none rounded-sm bg-white shadow-[0_10px_40px_-12px_rgba(15,23,42,.35),0_0_0_1px_rgba(15,23,42,.06)] transition-[width,height] duration-150"
          style={{ width: w, height: h }}
        />
      </div>
      {peek && (
        <div className="pointer-events-none fixed bottom-10 left-1/2 z-10 -translate-x-1/2 rounded-full bg-slate-900/85 px-3 py-1 text-[12px] text-white shadow-lg">
          Previewing. Click to apply.
        </div>
      )}
    </div>
  )
}
