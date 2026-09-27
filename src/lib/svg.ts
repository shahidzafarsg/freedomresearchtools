/**
 * Shared SVG building blocks for the PRISMA and Gantt renderers: definitions,
 * boxes in each fill style, text lines, arrows and background patterns.
 */
import { darken, esc, lighten, mix, onColour } from './color'
import { FONTS, type FontKey } from './text'

export type Fill = 'white' | 'outline' | 'soft' | 'solid' | 'gradient' | 'header' | 'leftbar' | 'ghost'
export type Pattern = 'none' | 'grid' | 'dots' | 'lines'

/** Collects <defs> so each gradient or marker is written once. */
export class Defs {
  private items = new Map<string, string>()
  add(id: string, markup: string): string {
    if (!this.items.has(id)) this.items.set(id, markup)
    return id
  }
  toString(): string {
    return this.items.size ? `<defs>${[...this.items.values()].join('')}</defs>` : ''
  }

  shadow(dark: boolean): string {
    return this.add(
      'sh',
      `<filter id="sh" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#000" flood-opacity="${dark ? 0.5 : 0.16}"/></filter>`,
    )
  }

  gradient(colour: string, vertical = true): string {
    const id = `g${colour.slice(1)}${vertical ? 'v' : 'h'}`
    const [x2, y2] = vertical ? ['0', '1'] : ['1', '0']
    return this.add(
      id,
      `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${lighten(colour, 0.12)}"/><stop offset="1" stop-color="${darken(colour, 0.18)}"/></linearGradient>`,
    )
  }

  arrow(colour: string, style: 'thin' | 'bold' | 'dashed' | 'open'): string {
    const id = `a${style}${colour.slice(1)}`
    const head =
      style === 'open'
        ? `<path d="M1 1 L9 5 L1 9" fill="none" stroke="${colour}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>`
        : `<path d="M0 0 L10 5 L0 10 z" fill="${colour}"/>`
    const size = style === 'bold' ? 5 : 7
    return this.add(
      id,
      `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="${size}" markerHeight="${size}" orient="auto-start-reverse" markerUnits="${style === 'bold' ? 'strokeWidth' : 'userSpaceOnUse'}">${head}</marker>`,
    )
  }

  stripes(colour: string): string {
    const id = `st${colour.slice(1)}`
    return this.add(
      id,
      `<pattern id="${id}" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="${colour}"/><rect width="4" height="10" fill="#ffffff" fill-opacity=".22"/></pattern>`,
    )
  }
}

/** The page background, with an optional pattern. */
export function background(defs: Defs, w: number, h: number, bg: string, text: string, pattern: Pattern): string {
  let out = `<rect width="${w}" height="${h}" fill="${bg}"/>`
  if (pattern === 'none') return out
  const ink = mix(bg, text, 0.08)
  const id = `p${pattern}`
  const body =
    pattern === 'grid'
      ? `<path d="M24 0H0V24" fill="none" stroke="${ink}" stroke-width="1"/>`
      : pattern === 'dots'
        ? `<circle cx="2" cy="2" r="1.3" fill="${mix(bg, text, 0.16)}"/>`
        : `<path d="M0 23.5H24" stroke="${ink}" stroke-width="1"/>`
  defs.add(id, `<pattern id="${id}" width="24" height="24" patternUnits="userSpaceOnUse">${body}</pattern>`)
  out += `<rect width="${w}" height="${h}" fill="url(#${id})"/>`
  return out
}

export interface BoxStyle {
  fill: Fill
  radius: number
  stroke: number
  dash: boolean
  shadow: boolean
}

export interface BoxColours {
  /** Text colour for the box body. */
  text: string
  /** Text colour for a header band, where there is one. */
  bandText: string
}

/**
 * Draws one box and returns its markup and the text colours to use on it.
 * `band` is the height of the header band, used by the 'header' fill.
 */
export function box(
  defs: Defs,
  x: number, y: number, w: number, h: number,
  colour: string, bg: string, text: string, dark: boolean,
  s: BoxStyle, band = 0,
): { svg: string } & BoxColours {
  const r = Math.min(s.radius, h / 2, w / 2)
  const filter = s.shadow ? ` filter="url(#${defs.shadow(dark)})"` : ''
  const dash = s.dash ? ` stroke-dasharray="6 4"` : ''
  const rect = (fill: string, stroke: string, sw: number, extra = '') =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${sw ? ` stroke="${stroke}" stroke-width="${sw}"` : ''}${dash}${extra}/>`
  const surface = dark ? mix(bg, '#ffffff', 0.06) : '#ffffff'

  switch (s.fill) {
    case 'white':
      return { svg: rect(surface, text, s.stroke || 1, filter), text, bandText: text }
    case 'outline':
      return { svg: rect(bg, colour, s.stroke || 1.5, filter), text, bandText: text }
    case 'ghost':
      return { svg: rect(mix(colour, bg, dark ? 0.82 : 0.92), colour, 0, filter), text, bandText: text }
    case 'soft':
      return { svg: rect(mix(colour, bg, dark ? 0.72 : 0.84), colour, s.stroke, filter), text, bandText: text }
    case 'solid': {
      const fg = onColour(colour)
      return { svg: rect(colour, darken(colour, 0.2), s.stroke, filter), text: fg, bandText: fg }
    }
    case 'gradient': {
      const g = defs.gradient(colour)
      const fg = onColour(colour)
      return { svg: rect(`url(#${g})`, darken(colour, 0.25), s.stroke, filter), text: fg, bandText: fg }
    }
    case 'leftbar': {
      const bar = Math.min(7, w / 4)
      const clip = `cl${Math.round(x)}_${Math.round(y)}`
      defs.add(clip, `<clipPath id="${clip}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath>`)
      return {
        svg:
          rect(surface, mix(colour, bg, 0.6), s.stroke, filter) +
          `<rect x="${x}" y="${y}" width="${bar}" height="${h}" fill="${colour}" clip-path="url(#${clip})"/>`,
        text,
        bandText: text,
      }
    }
    case 'header': {
      const clip = `cl${Math.round(x)}_${Math.round(y)}`
      defs.add(clip, `<clipPath id="${clip}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath>`)
      const bandH = Math.min(band, h)
      return {
        svg:
          rect(surface, colour, 0, filter) +
          `<rect x="${x}" y="${y}" width="${w}" height="${bandH}" fill="${colour}" clip-path="url(#${clip})"/>` +
          rect('none', colour, s.stroke || 1.2),
        text,
        bandText: onColour(colour),
      }
    }
  }
}

export interface Line {
  text: string
  weight?: number
  size?: number
  indent?: number
}

/** A block of text lines, left aligned at `x` or centred on it. */
export function lines(
  list: Line[], x: number, y: number, lh: number, font: FontKey, fill: string, anchor: 'start' | 'middle',
): string {
  let out = ''
  let cy = y
  for (const l of list) {
    const size = l.size ?? lh / 1.35
    const h = size * 1.35
    const lx = anchor === 'start' ? x + (l.indent ?? 0) : x
    out += label(l.text, lx, cy + h / 2, size, font, fill, { weight: l.weight, anchor })
    cy += h
  }
  return out
}

/** A single line of text. */
export function label(
  text: string, x: number, y: number, size: number, font: FontKey, fill: string,
  opts: { weight?: number; anchor?: 'start' | 'middle' | 'end'; rotate?: number; spacing?: number; opacity?: number } = {},
): string {
  const t = opts.rotate ? ` transform="rotate(${opts.rotate} ${x.toFixed(1)} ${y.toFixed(1)})"` : ''
  const sp = opts.spacing ? ` letter-spacing="${opts.spacing}"` : ''
  const op = opts.opacity !== undefined ? ` fill-opacity="${opts.opacity}"` : ''
  return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family='${FONTS[font]}' font-size="${size}" font-weight="${opts.weight ?? 400}" fill="${fill}" text-anchor="${opts.anchor ?? 'start'}" dominant-baseline="central"${t}${sp}${op}>${esc(text)}</text>`
}

/** Wraps rendered content in a complete SVG document. */
export function svgDoc(w: number, h: number, defs: Defs, body: string): string {
  w = Math.ceil(w)
  h = Math.ceil(h)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs}${body}</svg>`
}
