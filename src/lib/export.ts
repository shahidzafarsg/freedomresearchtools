/**
 * Turns a rendered diagram into a picture file.
 *
 * The SVG is vector, so it is rasterised directly at the target size rather
 * than drawn small and scaled up: every line and letter is sharp at 4K.
 */
import type { Rendered } from '../types'

export type SizePreset = '4k-long' | '4k-landscape' | '4k-portrait' | '8k-long' | 'original'
export type ImageFormat = 'png' | 'jpeg' | 'svg'

export const SIZE_PRESETS: { id: SizePreset; name: string; hint: string }[] = [
  { id: '4k-long', name: '4K, keep proportions', hint: 'The longest side is 3840 pixels. Best for papers and theses.' },
  { id: '4k-landscape', name: '4K UHD landscape', hint: 'Exactly 3840 × 2160, with the diagram centred. Best for slides and screens.' },
  { id: '4k-portrait', name: '4K UHD portrait', hint: 'Exactly 2160 × 3840, with the diagram centred. Best for posters.' },
  { id: '8k-long', name: '8K, keep proportions', hint: 'The longest side is 7680 pixels, for large-format printing.' },
  { id: 'original', name: 'Original size', hint: 'The size the diagram is drawn at, for quick sharing.' },
]

/** Canvas size, and where the diagram sits inside it. */
export function targetSize(r: Rendered, preset: SizePreset) {
  const fitIn = (W: number, H: number, pad: number) => {
    const k = Math.min((W - pad * 2) / r.width, (H - pad * 2) / r.height)
    const w = r.width * k
    const h = r.height * k
    return { width: W, height: H, x: (W - w) / 2, y: (H - h) / 2, w, h }
  }
  const long = (L: number) => {
    const k = L / Math.max(r.width, r.height)
    const w = Math.round(r.width * k)
    const h = Math.round(r.height * k)
    return { width: w, height: h, x: 0, y: 0, w, h }
  }
  switch (preset) {
    case '4k-landscape': return fitIn(3840, 2160, 80)
    case '4k-portrait': return fitIn(2160, 3840, 80)
    case '8k-long': return long(7680)
    case 'original': return { width: r.width, height: r.height, x: 0, y: 0, w: r.width, h: r.height }
    default: return long(3840)
  }
}

/** The page colour of a rendered SVG: its first full-size rectangle. */
function pageColour(svg: string): string {
  return /<rect width="[^"]+" height="[^"]+" fill="(#[0-9a-f]{6})"/i.exec(svg)?.[1] ?? '#ffffff'
}

/** Removes the page background, for a transparent PNG. */
function withoutBackground(svg: string): string {
  return svg.replace(/(<rect width="[^"]+" height="[^"]+" fill=")(#[0-9a-f]{6})("\/>)/i, '$1none$3').replace(/<rect width="[^"]+" height="[^"]+" fill="url\(#p\w+\)"\/>/, '')
}

export async function rasterise(
  r: Rendered, preset: SizePreset, format: 'png' | 'jpeg', transparent = false,
): Promise<{ blob: Blob; width: number; height: number }> {
  const t = targetSize(r, preset)
  const see = transparent && format === 'png' ? withoutBackground(r.svg) : r.svg
  // Draw the SVG at the size it will occupy, so it is rasterised there.
  const sized = see.replace(/^<svg([^>]*?) width="[^"]+" height="[^"]+"/, `<svg$1 width="${t.w}" height="${t.h}"`)
  const url = URL.createObjectURL(new Blob([sized], { type: 'image/svg+xml' }))
  try {
    const img = new Image()
    img.decoding = 'sync'
    img.src = url
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = t.width
    canvas.height = t.height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('This computer could not create an image canvas.')
    if (!(transparent && format === 'png')) {
      ctx.fillStyle = pageColour(r.svg)
      ctx.fillRect(0, 0, t.width, t.height)
    }
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, t.x, t.y, t.w, t.h)
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, format === 'png' ? 'image/png' : 'image/jpeg', 0.95))
    if (!blob) throw new Error('The image could not be created. Try a smaller size.')
    return { blob, width: t.width, height: t.height }
  } finally {
    URL.revokeObjectURL(url)
  }
}
