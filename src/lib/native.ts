/**
 * The desktop bridge from electron/preload.cjs, with browser fallbacks so the
 * app also runs under `npm run dev` in an ordinary browser.
 */

export interface Filter {
  name: string
  extensions: string[]
}

interface Bridge {
  platform: string
  version: string
  pickOpen(filters: Filter[]): Promise<{ path: string; name: string; text: string } | null>
  readFile(path: string): Promise<{ path: string; name: string; text: string }>
  pickSave(defaultName: string, filters: Filter[]): Promise<string | null>
  writeFile(path: string, data: string | Uint8Array): Promise<void>
  copyImage(png: Uint8Array): Promise<void>
  reveal(path: string): Promise<void>
  openExternal(url: string): Promise<void>
  recent(): Promise<{ path: string; name: string }[]>
  addRecent(path: string): Promise<void>
  clearRecent(): Promise<void>
  startupFile(): Promise<string | null>
  onOpenRequest(fn: (path: string) => void): () => void
  onMenuCommand(fn: (cmd: string) => void): () => void
  setTitle(title: string): void
  setDirty(dirty: boolean): void
  onCloseRequest(fn: () => void): () => void
  answerClose(proceed: boolean): void
}

declare global {
  interface Window {
    frt?: Bridge
  }
}

export const native: Bridge | undefined = window.frt
export const isMac = (native?.platform ?? navigator.platform).toLowerCase().startsWith('mac') || native?.platform === 'darwin'
export const APP_VERSION = native?.version ?? '1.0.0'

export const DOC_FILTERS: Filter[] = [{ name: 'FreedomResearchTools document', extensions: ['frt'] }]

/** Asks for a document and reads it. */
export async function openDocument(): Promise<{ path: string | null; name: string; text: string } | null> {
  if (native) return native.pickOpen(DOC_FILTERS)
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.frt,application/json'
    input.onchange = async () => {
      const f = input.files?.[0]
      resolve(f ? { path: null, name: f.name, text: await f.text() } : null)
    }
    input.click()
  })
}

function download(name: string, blob: Blob) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

/**
 * Saves `data`. With `path` it writes there; otherwise it asks where.
 * Returns the path written, '' in a browser, or null if the user cancelled.
 */
export async function saveFile(
  data: string | Blob, defaultName: string, filters: Filter[], path?: string | null,
): Promise<string | null> {
  if (!native) {
    download(defaultName, typeof data === 'string' ? new Blob([data], { type: 'application/json' }) : data)
    return ''
  }
  const target = path ?? (await native.pickSave(defaultName, filters))
  if (!target) return null
  const payload = typeof data === 'string' ? data : new Uint8Array(await data.arrayBuffer())
  await native.writeFile(target, payload)
  return target
}

export async function copyImage(png: Blob): Promise<void> {
  if (native) return native.copyImage(new Uint8Array(await png.arrayBuffer()))
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })])
}

export function openLink(url: string) {
  if (native) native.openExternal(url)
  else window.open(url, '_blank', 'noopener')
}

export const baseName = (p: string) => p.split(/[\\/]/).pop() ?? p
