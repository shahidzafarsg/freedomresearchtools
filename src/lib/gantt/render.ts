/**
 * Draws a Gantt chart as SVG: an optional title block, a table of tasks, a
 * calendar header and one row per task, grouped by phase.
 */
import type { GanttData, GanttOptions, GanttTask, Rendered } from '../../types'
import { darken, mix, onColour } from '../color'
import { Defs, background, label, svgDoc } from '../svg'
import { fit, textWidth } from '../text'
import type { Theme } from '../themes'
import type { GanttDesign } from './designs'
import { dateLabel, durationLabel, monthAt, phasesOf, taskRange } from './model'

type Row = { kind: 'phase'; phase: string; index: number } | { kind: 'task'; task: GanttTask; index: number; n: number }

export function renderGantt(g: GanttData, o: GanttOptions, ds: GanttDesign, th: Theme): Rendered {
  const defs = new Defs()
  const dark = onColour(th.bg) === '#ffffff'
  const s = ds.size
  const f = ds.font
  const margin = 28
  const rowH = ds.rowH * (s / 13)
  const ink = th.text
  const faint = mix(ink, th.bg, 0.86)
  const soft = mix(ink, th.bg, 0.45)

  // How many months to draw: the plan, or further if a task runs past it.
  const lastEnd = Math.max(0, ...g.tasks.map((t) => t.start + Math.max(t.duration, 0.25)))
  const M = Math.max(1, Math.ceil(Math.max(g.months, lastEnd)))
  const colW = Math.max(20, Math.min(64, 1320 / M)) * (s / 13)

  // Rows
  const phases = phasesOf(g.tasks)
  const rows: Row[] = []
  let n = 0
  phases.forEach((p, pi) => {
    if (ds.phaseRow !== 'none') rows.push({ kind: 'phase', phase: p, index: pi })
    g.tasks.filter((t) => (t.phase.trim() || 'Tasks') === p).forEach((t) => rows.push({ kind: 'task', task: t, index: pi, n: ++n }))
  })
  const phaseRowH = rowH * 0.92
  const heightOf = (r: Row) => (r.kind === 'phase' ? phaseRowH : rowH)

  // Table columns
  const nameMax = Math.max(textWidth('Task', s, f, 600), ...g.tasks.map((t) => textWidth(t.name, s, f)), ...phases.map((p) => textWidth(p, s, f, 700) - 14))
  const nameW = ds.table ? Math.min(360, nameMax + 40) : 0
  const dateW = ds.table && o.showDates ? Math.max(...g.tasks.map((t) => textWidth(taskRange(g.startMonth, t), s * 0.92, f)), textWidth('Dates', s, f, 600)) + 24 : 0
  const durW = ds.table && o.showDuration ? textWidth('Milestone', s * 0.92, f) + 24 : 0
  const tableW = nameW + dateW + durW

  // Label room after the last bar when names follow the bars.
  const tailW = ds.table ? 0 : Math.min(300, nameMax + 30)
  const tlW = M * colW
  const totalW = margin * 2 + tableW + tlW + tailW

  // Title block
  let y = margin
  let out = ''
  if (o.showTitle) {
    const ts = Math.round(s * 1.7)
    out += label(fit(g.title || 'Research plan', totalW - margin * 2, ts, f, 700), margin, y + ts * 0.55, ts, f, ink, { weight: 700 })
    y += ts * 1.25
    const meta = [
      g.student && `Student: ${g.student}`,
      g.supervisor && `Supervisor: ${g.supervisor}`,
      g.institution,
      `${dateLabel(g.startMonth, 0)} to ${dateLabel(g.startMonth, g.months - 1)} (${g.months} months)`,
    ].filter(Boolean) as string[]
    out += label(fit(meta.join('   ·   '), totalW - margin * 2, s, f), margin, y + s * 0.7, s, f, soft)
    y += s * 1.4 + 18
  }

  // Header
  const headTop = y
  const headRow = rowH * 0.85
  const headH = headRow * 2
  const tlX = margin + tableW
  const headFill = ds.header === 'filled' ? th.primary : ds.header === 'tinted' ? mix(th.primary, th.bg, dark ? 0.78 : 0.9) : 'none'
  const headInk = ds.header === 'filled' ? onColour(th.primary) : ink
  if (headFill !== 'none') {
    out += `<rect x="${margin}" y="${headTop}" width="${tableW + tlW + tailW}" height="${headH}" fill="${headFill}" rx="${ds.radius > 0 && ds.radius < 20 ? 4 : 0}"/>`
  }
  if (ds.header === 'underline') {
    out += `<line x1="${margin}" x2="${margin + tableW + tlW + tailW}" y1="${headTop + headH}" y2="${headTop + headH}" stroke="${ink}" stroke-width="1.6"/>`
  }
  // Table headings
  const colHead = (t: string, x: number) => (out += label(t, x, headTop + headH / 2, s, f, headInk, { weight: 700 }))
  if (ds.table) {
    colHead('Task', margin + 12)
    if (dateW) colHead('Dates', margin + nameW + 10)
    if (durW) colHead('Duration', margin + nameW + dateW + 10)
  }
  // Year and month headings
  for (let i = 0; i < M; ) {
    const { year, month } = monthAt(g.startMonth, i)
    const span = o.programmeYears ? Math.min(12 - (i % 12), M - i) : Math.min(12 - month, M - i)
    const x = tlX + i * colW
    const text = o.programmeYears ? `Year ${Math.floor(i / 12) + 1}` : String(year)
    const w = span * colW
    if (w > textWidth(text, s * 0.95, f, 700) + 6) out += label(text, x + w / 2, headTop + headRow / 2, s * 0.95, f, headInk, { weight: 700, anchor: 'middle' })
    if (i > 0) out += `<line x1="${x}" x2="${x}" y1="${headTop + 4}" y2="${headTop + headH - 4}" stroke="${headInk}" stroke-opacity=".35"/>`
    i += span
  }
  for (let i = 0; i < M; i++) {
    const { label: mName } = monthAt(g.startMonth, i)
    const text = o.programmeYears ? String(i + 1) : colW >= 34 ? mName : colW >= 16 ? mName[0] : ''
    if (text) out += label(text, tlX + (i + 0.5) * colW, headTop + headRow * 1.5, s * 0.85, f, headInk, { anchor: 'middle', opacity: 0.85 })
  }

  // Body
  const bodyTop = headTop + headH + 4
  const bodyH = rows.reduce((a, r) => a + heightOf(r), 0)
  const bodyBottom = bodyTop + bodyH
  let under = ''

  // Grid
  if (ds.grid !== 'none') {
    for (let i = 0; i <= M; i++) {
      const { month } = monthAt(g.startMonth, i)
      const yearLine = o.programmeYears ? i % 12 === 0 : month === 0
      if (ds.grid === 'years' && !yearLine && i !== 0 && i !== M) continue
      const x = tlX + i * colW
      under += `<line x1="${x}" x2="${x}" y1="${bodyTop}" y2="${bodyBottom}" stroke="${yearLine ? mix(ink, th.bg, 0.72) : faint}" stroke-width="${yearLine ? 1.2 : 1}"/>`
    }
  }

  // Milestones in ink when bars are coloured by phase, so they never share a phase's colour.
  const mileColour = o.colourByPhase ? ink : th.accent
  const barColour = (pi: number) => (o.colourByPhase ? th.palette[pi % th.palette.length] : th.primary)
  let cy = bodyTop
  let zebra = 0
  for (const r of rows) {
    const h = heightOf(r)
    if (r.kind === 'phase') {
      const pc = barColour(r.index)
      if (ds.phaseRow === 'band') {
        const count = rows.filter((x) => x.kind === 'task' && x.index === r.index).length
        under += `<rect x="${margin}" y="${cy}" width="${tableW + tlW + tailW}" height="${h + count * rowH}" fill="${mix(pc, th.bg, dark ? 0.84 : 0.91)}"/>`
        under += `<rect x="${margin}" y="${cy}" width="4" height="${h + count * rowH}" fill="${pc}"/>`
      } else if (ds.phaseRow === 'filled') {
        under += `<rect x="${margin}" y="${cy + 2}" width="${tableW + tlW + tailW}" height="${h - 4}" rx="4" fill="${mix(pc, th.bg, dark ? 0.7 : 0.8)}"/>`
      }
      const pInk = ds.phaseRow === 'label' ? (o.colourByPhase ? (dark ? pc : darken(pc, 0.25)) : ink) : ink
      out += label(r.phase, margin + (ds.phaseRow === 'band' ? 14 : 8), cy + h / 2, s * 1.02, f, pInk, { weight: 700 })
      if (ds.phaseRow === 'label') out += `<line x1="${margin}" x2="${margin + tableW + tlW + tailW}" y1="${cy + h - 2}" y2="${cy + h - 2}" stroke="${faint}"/>`
      zebra = 0
      cy += h
      continue
    }

    const t = r.task
    if (ds.zebra && zebra++ % 2 === 1) under += `<rect x="${margin}" y="${cy}" width="${tableW + tlW + tailW}" height="${h}" fill="${mix(ink, th.bg, dark ? 0.93 : 0.965)}"/>`
    if (ds.grid === 'full') under += `<line x1="${margin}" x2="${margin + tableW + tlW + tailW}" y1="${cy + h}" y2="${cy + h}" stroke="${faint}"/>`

    // Table cells
    const mid = cy + h / 2
    if (ds.table) {
      const indent = ds.phaseRow === 'none' ? 12 : 22
      out += label(fit(t.name, nameW - indent - 10, s, f), margin + indent, mid, s, f, ink)
      if (dateW) out += label(taskRange(g.startMonth, t), margin + nameW + 10, mid, s * 0.92, f, soft)
      if (durW) out += label(durationLabel(t), margin + nameW + dateW + 10, mid, s * 0.92, f, soft)
    }

    // The bar
    const colour = barColour(r.index)
    const x0 = tlX + t.start * colW
    const bh = h * ds.bar
    const by = mid - bh / 2
    if (t.duration === 0) {
      out += milestone(ds.milestone, x0, mid, bh * 0.62, mileColour, th.bg)
      if (!ds.table) out += label(fit(t.name, tailW + tlW - (x0 - tlX) - 20, s, f), x0 + bh * 0.8, mid, s, f, ink, { weight: 600 })
    } else {
      const w = Math.max(3, t.duration * colW)
      out += bar(defs, ds, x0, by, w, bh, colour, th.bg, dark)
      if (o.showProgress && t.progress > 0 && ds.shape !== 'line' && ds.shape !== 'dumbbell') {
        const pw = (w * Math.min(100, t.progress)) / 100
        const clip = `pc${r.n}`
        defs.add(clip, `<clipPath id="${clip}"><rect x="${x0}" y="${by}" width="${pw}" height="${bh}"/></clipPath>`)
        out += `<g clip-path="url(#${clip})">${bar(defs, { ...ds, fill: 'solid', shadow: false }, x0, by, w, bh, darken(colour, 0.28), th.bg, dark)}</g>`
        if (bh >= 12 && w > 34) out += label(`${Math.round(t.progress)}%`, x0 + w - 6, mid, s * 0.78, f, onColour(colour), { anchor: 'end', weight: 700 })
      }
      if (!ds.table) {
        const inside = !o.showProgress && textWidth(t.name, s * 0.9, f, 600) + 18 < w && ds.fill !== 'outline' && ds.shape === 'bar' && bh >= 14
        out += inside
          ? label(t.name, x0 + 10, mid, s * 0.9, f, ds.fill === 'soft' ? ink : onColour(colour), { weight: 600 })
          : label(fit(t.name, tailW + tlW - (x0 + w - tlX) - 16, s * 0.95, f), x0 + w + 8, mid, s * 0.95, f, ink)
      }
    }
    cy += h
  }

  // Legend
  let footH = 0
  if (o.showLegend && g.tasks.length) {
    let lx = margin
    const ly = bodyBottom + 26
    const items: string[] = []
    if (o.colourByPhase) {
      phases.forEach((p, i) => {
        const c = barColour(i)
        items.push(`<rect x="${lx}" y="${ly - 6}" width="18" height="12" rx="${ds.radius > 20 ? 6 : 2}" fill="${c}"/>` + label(p, lx + 26, ly, s * 0.9, f, ink))
        lx += 26 + textWidth(p, s * 0.9, f) + 26
      })
    }
    if (g.tasks.some((t) => t.duration === 0)) {
      items.push(milestone(ds.milestone, lx + 8, ly, 8, mileColour, th.bg) + label('Milestone', lx + 22, ly, s * 0.9, f, ink))
    }
    out += items.join('')
    footH = 44
  }

  const totalH = bodyBottom + footH + margin
  const page = background(defs, totalW, totalH, th.bg, ink, ds.pattern)
  // The outer frame of the chart area.
  const frame = ds.grid === 'full' ? `<rect x="${margin}" y="${headTop}" width="${tableW + tlW + tailW}" height="${bodyBottom - headTop}" fill="none" stroke="${mix(ink, th.bg, 0.7)}"/>` : ''
  const tableRule = ds.table ? `<line x1="${tlX}" x2="${tlX}" y1="${headTop}" y2="${bodyBottom}" stroke="${mix(ink, th.bg, 0.6)}" stroke-width="1.2"/>` : ''
  return {
    svg: svgDoc(totalW, totalH, defs, page + under + frame + tableRule + out),
    width: Math.ceil(totalW),
    height: Math.ceil(totalH),
  }
}

function bar(defs: Defs, ds: GanttDesign, x: number, y: number, w: number, h: number, c: string, bg: string, dark: boolean): string {
  const r = Math.min(ds.radius, h / 2, w / 2)
  const filter = ds.shadow ? ` filter="url(#${defs.shadow(dark)})"` : ''
  const fillOf = () => {
    switch (ds.fill) {
      case 'gradient': return `url(#${defs.gradient(c)})`
      case 'outline': return mix(c, bg, 0.82)
      case 'soft': return mix(c, bg, dark ? 0.55 : 0.62)
      case 'stripes': return `url(#${defs.stripes(c)})`
      default: return c
    }
  }
  const stroke = ds.fill === 'outline' ? ` stroke="${c}" stroke-width="1.6"` : ds.fill === 'soft' ? ` stroke="${c}" stroke-width="1.2"` : ''
  switch (ds.shape) {
    case 'chevron': {
      const p = Math.min(h / 2, w / 3)
      return `<path d="M${x} ${y} H${x + w - p} L${x + w} ${y + h / 2} L${x + w - p} ${y + h} H${x} L${x + p} ${y + h / 2} Z" fill="${fillOf()}"${stroke}${filter}/>`
    }
    case 'line': {
      const t = Math.max(3, h * 0.28)
      const cy = y + h / 2
      return `<rect x="${x}" y="${cy - t / 2}" width="${w}" height="${t}" rx="${t / 2}" fill="${c}"/><circle cx="${x}" cy="${cy}" r="${t * 1.1}" fill="${c}"/><circle cx="${x + w}" cy="${cy}" r="${t * 1.1}" fill="${c}"/>`
    }
    case 'dumbbell': {
      const cy = y + h / 2
      const rr = Math.min(h / 2.4, 8)
      return `<line x1="${x}" x2="${x + w}" y1="${cy}" y2="${cy}" stroke="${c}" stroke-width="${Math.max(2, rr / 2)}" stroke-linecap="round"/><circle cx="${x}" cy="${cy}" r="${rr}" fill="${c}"/><circle cx="${x + w}" cy="${cy}" r="${rr}" fill="${bg}" stroke="${c}" stroke-width="2.5"/>`
    }
    default:
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fillOf()}"${stroke}${filter}/>`
  }
}

function milestone(kind: GanttDesign['milestone'], x: number, y: number, r: number, c: string, bg: string): string {
  switch (kind) {
    case 'circle':
      return `<circle cx="${x}" cy="${y}" r="${r * 0.8}" fill="${c}" stroke="${bg}" stroke-width="2"/>`
    case 'star': {
      const pts: string[] = []
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI / 5) * i - Math.PI / 2
        const rr = i % 2 ? r * 0.45 : r
        pts.push(`${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`)
      }
      return `<polygon points="${pts.join(' ')}" fill="${c}"/>`
    }
    case 'flag':
      return `<line x1="${x}" x2="${x}" y1="${y - r}" y2="${y + r}" stroke="${c}" stroke-width="2"/><path d="M${x} ${y - r} h${r * 1.2} l-${r * 0.35} ${r * 0.45} l${r * 0.35} ${r * 0.45} h-${r * 1.2} z" fill="${c}"/>`
    default:
      return `<path d="M${x} ${y - r} L${x + r} ${y} L${x} ${y + r} L${x - r} ${y} Z" fill="${c}" stroke="${bg}" stroke-width="1.5"/>`
  }
}

