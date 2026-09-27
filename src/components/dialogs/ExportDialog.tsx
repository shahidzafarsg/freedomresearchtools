import { ImageDown, Loader2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { rasterise, SIZE_PRESETS, targetSize, type ImageFormat, type SizePreset } from '../../lib/export'
import { native, saveFile } from '../../lib/native'
import { renderDoc, svgUrl } from '../../lib/render'
import { useStore } from '../../store'
import { Toggle } from '../SidePanel'
import Modal from './Modal'

const FORMATS: { id: ImageFormat; name: string; hint: string }[] = [
  { id: 'png', name: 'PNG', hint: 'Lossless. Best for Word, LaTeX and slides.' },
  { id: 'jpeg', name: 'JPEG', hint: 'Smaller files, for email and the web.' },
  { id: 'svg', name: 'SVG', hint: 'Vector. Sharp at any size, editable in Inkscape or Illustrator.' },
]

const PREFS = 'frt-export'

function loadPrefs(): { preset: SizePreset; format: ImageFormat; transparent: boolean } {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS) ?? '{}')
    return { preset: p.preset ?? '4k-long', format: p.format ?? 'png', transparent: !!p.transparent }
  } catch {
    return { preset: '4k-long', format: 'png', transparent: false }
  }
}

export default function ExportDialog() {
  const doc = useStore((s) => s.doc)!
  const name = useStore((s) => s.name)
  const notify = useStore((s) => s.notify)
  const close = () => useStore.getState().setDialog('exportOpen', false)
  const initial = useMemo(loadPrefs, [])
  const [preset, setPreset] = useState<SizePreset>(initial.preset)
  const [format, setFormat] = useState<ImageFormat>(initial.format)
  const [transparent, setTransparent] = useState(initial.transparent)
  const [busy, setBusy] = useState(false)

  const rendered = useMemo(() => renderDoc(doc), [doc])
  const size = targetSize(rendered, preset)

  const go = async () => {
    setBusy(true)
    try {
      localStorage.setItem(PREFS, JSON.stringify({ preset, format, transparent }))
    } catch {
      /* preferences are a convenience only */
    }
    try {
      const base = name || (doc.kind === 'prisma' ? 'PRISMA diagram' : 'Gantt chart')
      let written: string | null
      if (format === 'svg') {
        written = await saveFile(new Blob([rendered.svg], { type: 'image/svg+xml' }), `${base}.svg`, [{ name: 'SVG image', extensions: ['svg'] }])
      } else {
        const { blob, width, height } = await rasterise(rendered, preset, format, transparent)
        const ext = format === 'png' ? 'png' : 'jpg'
        written = await saveFile(blob, `${base} ${width}x${height}.${ext}`, [{ name: format === 'png' ? 'PNG image' : 'JPEG image', extensions: [ext] }])
      }
      if (written === null) return
      close()
      notify(native ? `Exported ${written.split(/[\\/]/).pop()}` : 'Image exported')
    } catch (err) {
      notify(`Could not export: ${(err as Error).message}`, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      title="Export image"
      onClose={close}
      width="max-w-3xl"
      footer={
        <>
          <span className="text-[12px] text-slate-500">
            {format === 'svg' ? 'Vector image, any size' : `${size.width.toLocaleString()} × ${size.height.toLocaleString()} pixels`}
          </span>
          <button type="button" className="btn-ghost ml-auto" onClick={close}>Cancel</button>
          <button type="button" className="btn-primary" onClick={go} disabled={busy} data-export-go>
            {busy ? <Loader2 size={15} className="animate-spin" /> : <ImageDown size={15} />} Export
          </button>
        </>
      }
    >
      <div className="grid gap-5 p-5 md:grid-cols-[1fr_1.1fr]">
        <div className="flex flex-col gap-3">
          <div
            className="flex aspect-[4/3] items-center justify-center rounded-xl border border-slate-200 p-3 dark:border-slate-700"
            style={{
              background: transparent && format === 'png' ? 'repeating-conic-gradient(#e2e8f0 0 25%, #fff 0 50%) 50% / 16px 16px' : undefined,
            }}
          >
            <div
              className="relative flex items-center justify-center bg-slate-100 shadow-inner dark:bg-slate-800"
              style={{ aspectRatio: `${size.width} / ${size.height}`, maxWidth: '100%', maxHeight: '100%', width: size.width >= size.height ? '100%' : 'auto', height: size.height > size.width ? '100%' : 'auto' }}
            >
              <img
                src={svgUrl(rendered.svg)}
                alt="Export preview"
                className="absolute"
                style={{ left: `${(size.x / size.width) * 100}%`, top: `${(size.y / size.height) * 100}%`, width: `${(size.w / size.width) * 100}%`, height: `${(size.h / size.height) * 100}%` }}
              />
            </div>
          </div>
          <p className="text-[12px] leading-relaxed text-slate-500">
            The diagram is drawn afresh at the full size, not enlarged from the screen, so every line and letter stays sharp.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <div>
            <div className="mb-1.5 text-[12px] font-semibold uppercase tracking-wide text-slate-500">Format</div>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {FORMATS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFormat(f.id)}
                  className={`rounded-md py-1.5 text-[13px] font-semibold transition ${format === f.id ? 'bg-white shadow-sm dark:bg-slate-700' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  {f.name}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[12px] text-slate-500">{FORMATS.find((f) => f.id === format)?.hint}</p>
          </div>

          {format !== 'svg' && (
            <div>
              <div className="mb-1.5 text-[12px] font-semibold uppercase tracking-wide text-slate-500">Size</div>
              <div className="space-y-1.5">
                {SIZE_PRESETS.map((p) => {
                  const t = targetSize(rendered, p.id)
                  return (
                    <label
                      key={p.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2 transition ${
                        preset === p.id ? 'border-brand-500 bg-brand-50/60 dark:bg-slate-800' : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      <input type="radio" name="size" className="mt-1 accent-teal-600" checked={preset === p.id} onChange={() => setPreset(p.id)} />
                      <span className="flex-1">
                        <span className="flex justify-between gap-2 text-[13px] font-medium">
                          {p.name}
                          <span className="font-normal text-slate-500">{t.width} × {t.height}</span>
                        </span>
                        <span className="block text-[11.5px] text-slate-500">{p.hint}</span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>
          )}

          {format === 'png' && <Toggle label="Transparent background" hint="For placing the picture on coloured slides or posters." on={transparent} onChange={setTransparent} />}
        </div>
      </div>
    </Modal>
  )
}
