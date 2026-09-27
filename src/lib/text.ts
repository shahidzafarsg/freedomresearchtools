/**
 * Text measurement for the SVG renderers.
 *
 * SVG has no automatic line wrapping, so every box is laid out here with the
 * same font the SVG is drawn in. Measurements are cached: the design and theme
 * galleries render the same text many times over.
 */

export const FONTS = {
  sans: '"Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif',
  serif: 'Georgia, "Times New Roman", Times, serif',
  rounded: '"Trebuchet MS", "Segoe UI", "Helvetica Neue", Arial, sans-serif',
  mono: 'Consolas, "SF Mono", Menlo, "Courier New", monospace',
  office: 'Calibri, Carlito, "Segoe UI", "Helvetica Neue", Arial, sans-serif',
} as const

export type FontKey = keyof typeof FONTS

let ctx: CanvasRenderingContext2D | null = null
const cache = new Map<string, number>()

export function textWidth(text: string, size: number, font: FontKey, weight = 400): number {
  const key = `${font}|${size}|${weight}|${text}`
  const hit = cache.get(key)
  if (hit !== undefined) return hit
  if (!ctx) ctx = document.createElement('canvas').getContext('2d')
  let w: number
  if (ctx) {
    ctx.font = `${weight} ${size}px ${FONTS[font]}`
    w = ctx.measureText(text).width
  } else {
    w = text.length * size * 0.55
  }
  if (cache.size > 20000) cache.clear()
  cache.set(key, w)
  return w
}

/** Breaks `text` into lines no wider than `max`. Explicit newlines are kept. */
export function wrap(text: string, max: number, size: number, font: FontKey, weight = 400): string[] {
  const out: string[] = []
  for (const para of text.split('\n')) {
    // Split on ordinary spaces only: non-breaking spaces hold "(n = 12)" together.
    const words = para.split(/[ \t]+/).filter(Boolean)
    if (words.length === 0) {
      out.push('')
      continue
    }
    let line = ''
    for (const word of words) {
      const next = line ? `${line} ${word}` : word
      if (textWidth(next, size, font, weight) <= max || !line) {
        line = next
      } else {
        out.push(line)
        line = word
      }
    }
    if (line) out.push(line)
  }
  return out
}

/** Shortens `text` with an ellipsis to fit `max`. */
export function fit(text: string, max: number, size: number, font: FontKey, weight = 400): string {
  if (textWidth(text, size, font, weight) <= max) return text
  let s = text
  while (s.length > 1 && textWidth(s + '…', size, font, weight) > max) s = s.slice(0, -1)
  return s.trimEnd() + '…'
}

export const fmt = (n: number) => (Number.isFinite(n) ? Math.round(n).toLocaleString('en-GB') : '0')
