import { Check } from 'lucide-react'
import { memo, useMemo } from 'react'
import { designsFor, renderDoc, svgUrl } from '../lib/render'
import { THEMES } from '../lib/themes'
import type { Doc } from '../types'

interface Props {
  doc: Doc
  what: 'design' | 'theme'
  onPick(id: string): void
  onPeek?(id: string | null): void
  columns?: number
}

/**
 * Thumbnails of the actual diagram in every design, or in every theme. A
 * thumbnail is the real drawing at small scale, so what is clicked is exactly
 * what appears.
 */
function Gallery({ doc, what, onPick, onPeek, columns = 2 }: Props) {
  const items = useMemo(() => {
    const list = what === 'design' ? designsFor(doc.kind) : THEMES
    return list.map((it) => {
      const r = what === 'design' ? renderDoc(doc, it.id, doc.theme) : renderDoc(doc, doc.design, it.id)
      return { id: it.id, name: it.name, url: svgUrl(r.svg), theme: what === 'theme' ? THEMES.find((t) => t.id === it.id) : undefined }
    })
    // Thumbnails depend on the data and on the other axis, not on the selection itself.
  }, [doc.kind, doc.data, doc.options, what === 'design' ? doc.theme : doc.design, what])

  const selected = what === 'design' ? doc.design : doc.theme

  return (
    <div className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }} onMouseLeave={() => onPeek?.(null)}>
      {items.map((it) => {
        const on = it.id === selected
        return (
          <button
            key={it.id}
            type="button"
            onClick={() => onPick(it.id)}
            onMouseEnter={() => onPeek?.(it.id)}
            data-gallery-item={it.id}
            className={`group relative flex flex-col overflow-hidden rounded-lg border bg-white text-left transition hover:-translate-y-0.5 hover:shadow-md dark:bg-slate-900 ${
              on ? 'border-brand-500 ring-2 ring-brand-500/40' : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'
            }`}
          >
            <div className="flex h-[92px] items-center justify-center bg-slate-50 p-1.5 dark:bg-slate-800/60">
              <img src={it.url} alt="" draggable={false} className="max-h-full max-w-full object-contain" />
            </div>
            <div className="flex items-center gap-1.5 px-2 py-1.5">
              {it.theme && (
                <span className="flex shrink-0 overflow-hidden rounded-sm ring-1 ring-black/10">
                  {[it.theme.primary, it.theme.exclude, it.theme.accent].map((c) => (
                    <span key={c} className="h-2.5 w-2" style={{ background: c }} />
                  ))}
                </span>
              )}
              <span className="truncate text-[11.5px] font-medium">{it.name}</span>
            </div>
            {on && (
              <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-brand-600 text-white shadow">
                <Check size={13} strokeWidth={3} />
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export default memo(Gallery)
