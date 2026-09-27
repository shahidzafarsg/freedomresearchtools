import { useEffect, useRef, useState } from 'react'
import { openPath } from '../commands'
import { baseName, native } from '../lib/native'
import { MENUS, run } from '../menus'
import { useStore } from '../store'
import Logo from './Logo'

/** File, Tools and Help, drawn in the window on Windows. */
export default function MenuBar() {
  const [open, setOpen] = useState<string | null>(null)
  const [recent, setRecent] = useState<{ path: string; name: string }[]>([])
  const hasDoc = useStore((s) => !!s.doc)
  const name = useStore((s) => s.name)
  const dirty = useStore((s) => s.dirty)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const down = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(null)
    }
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null)
    window.addEventListener('mousedown', down)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('mousedown', down)
      window.removeEventListener('keydown', key)
    }
  }, [open])

  useEffect(() => {
    if (open === 'File' && native) native.recent().then(setRecent).catch(() => setRecent([]))
  }, [open])

  const choose = (fn: () => void) => {
    setOpen(null)
    fn()
  }

  return (
    <div ref={ref} className="relative z-40 flex h-8 shrink-0 items-center gap-0.5 border-b border-slate-200 bg-white px-2 dark:border-slate-800 dark:bg-slate-900">
      <Logo size={18} className="mr-2" />
      {MENUS.map((m) => (
        <div key={m.name} className="relative">
          <button
            type="button"
            className={`rounded px-2.5 py-1 text-[13px] transition ${
              open === m.name ? 'bg-slate-200 dark:bg-slate-700' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            onMouseDown={(e) => {
              e.preventDefault()
              setOpen(open === m.name ? null : m.name)
            }}
            onMouseEnter={() => open && setOpen(m.name)}
          >
            {m.name}
          </button>
          {open === m.name && (
            <div role="menu" className="pop absolute left-0 top-full mt-1 min-w-64 rounded-lg border border-slate-200 bg-white py-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
              {m.items.map((it, i) =>
                it.separator ? (
                  <div key={i} className="my-1.5 h-px bg-slate-200 dark:bg-slate-700" />
                ) : (
                  <button
                    key={i}
                    role="menuitem"
                    type="button"
                    disabled={it.needsDoc && !hasDoc}
                    onClick={() => it.id && choose(() => run(it.id!))}
                    className="flex w-full items-center justify-between gap-8 px-3.5 py-1.5 text-left text-[13px] hover:bg-brand-50 hover:text-brand-700 disabled:pointer-events-none disabled:opacity-40 dark:hover:bg-slate-800 dark:hover:text-brand-100"
                  >
                    <span>{it.label}</span>
                    {it.keys && <span className="text-[11px] text-slate-400">{it.keys}</span>}
                  </button>
                ),
              )}
              {m.name === 'File' && recent.length > 0 && (
                <>
                  <div className="my-1.5 h-px bg-slate-200 dark:bg-slate-700" />
                  <div className="px-3.5 pb-1 pt-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Recent</div>
                  {recent.slice(0, 6).map((r) => (
                    <button
                      key={r.path}
                      type="button"
                      title={r.path}
                      onClick={() => choose(() => openPath(r.path))}
                      className="block w-full truncate px-3.5 py-1.5 text-left text-[13px] hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-slate-800"
                    >
                      {baseName(r.path)}
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      ))}
      <div className="pointer-events-none ml-auto truncate pr-2 text-[12px] text-slate-500">
        {hasDoc ? `${name}${dirty ? ' •' : ''}` : ''}
      </div>
    </div>
  )
}
