/**
 * Draws a PRISMA flow diagram as SVG.
 *
 * The diagram is described first as a grid of boxes (columns and rows) with
 * arrows between them, following the PRISMA 2020 and 2009 templates. The grid
 * is then measured and drawn in the chosen design and theme.
 */
import type { PrismaData, PrismaOptions, Rendered } from '../../types'
import { mix, onColour } from '../color'
import { Defs, background, box, label, lines, svgDoc, type Line } from '../svg'
import { fmt, textWidth, wrap } from '../text'
import type { Theme } from '../themes'
import type { PrismaDesign } from './designs'
import { resolvePrisma } from './model'

type Kind = 'main' | 'exclude' | 'header' | 'prev' | 'final'

interface Entry {
  text: string
  n?: number
}

interface PNode {
  id: string
  col: number
  row: number
  span?: number
  kind: Kind
  entries: Entry[]
  /** The first entry is a heading and the rest a list under it. */
  list?: boolean
}

interface PEdge {
  from: string
  to: string
  merge?: boolean
}

interface Layout {
  colWidths: number[]
  /** Columns after which the gap is wider (between the two halves of a diagram). */
  wideAfter: number[]
  nodes: PNode[]
  edges: PEdge[]
  phases: { name: string; rows: number[] }[]
  headerRow: number | null
}

function layout(d: PrismaData, o: PrismaOptions): Layout {
  const n = resolvePrisma(d)
  const t = d.template
  const W = 300
  const reasons = (list: { name: string; n: number }[]) =>
    list.filter((r) => r.name.trim()).map((r) => ({ text: r.name.trim(), n: Number(r.n) || 0 }))

  if (t === 'p2009') {
    const excluded: PNode = {
      id: 'ftExcl', col: 1, row: 3, kind: 'exclude', list: true,
      entries: [{ text: 'Full-text articles excluded, with reasons', n: n.excluded }, ...reasons(d.excludedReasons)],
    }
    const nodes: PNode[] = [
      { id: 'db', col: 0, row: 0, kind: 'main', entries: [{ text: 'Records identified through database searching', n: n.databases }] },
      { id: 'other', col: 1, row: 0, kind: 'main', entries: [{ text: 'Additional records identified through other sources', n: n.other }] },
      { id: 'dedup', col: 0, row: 1, kind: 'main', entries: [{ text: 'Records after duplicates removed', n: n.screened }] },
      { id: 'screened', col: 0, row: 2, kind: 'main', entries: [{ text: 'Records screened', n: n.screened }] },
      { id: 'excl', col: 1, row: 2, kind: 'exclude', entries: [{ text: 'Records excluded', n: n.excludedScreening }] },
      { id: 'ft', col: 0, row: 3, kind: 'main', entries: [{ text: 'Full-text articles assessed for eligibility', n: n.assessed }] },
      excluded,
      { id: 'qual', col: 0, row: 4, kind: 'final', entries: [{ text: 'Studies included in qualitative synthesis', n: n.studiesIncluded }] },
    ]
    const edges: PEdge[] = [
      { from: 'db', to: 'dedup' },
      { from: 'other', to: 'dedup', merge: true },
      { from: 'dedup', to: 'screened' },
      { from: 'screened', to: 'excl' },
      { from: 'screened', to: 'ft' },
      { from: 'ft', to: 'ftExcl' },
      { from: 'ft', to: 'qual' },
    ]
    const included = [4]
    if (d.showQuantitative) {
      nodes.push({ id: 'quant', col: 0, row: 5, kind: 'final', entries: [{ text: 'Studies included in quantitative synthesis (meta-analysis)', n: n.quantitative }] })
      edges.push({ from: 'qual', to: 'quant' })
      included.push(5)
    }
    return {
      colWidths: [W, W], wideAfter: [], nodes, edges, headerRow: null,
      phases: [
        { name: 'Identification', rows: [0, 1] },
        { name: 'Screening', rows: [2] },
        { name: 'Eligibility', rows: [3] },
        { name: 'Included', rows: included },
      ],
    }
  }

  // PRISMA 2020. Row 0 is the section headers, when shown.
  const updated = t === 'p2020-updated'
  const other = t === 'p2020-other'
  const c = updated ? 1 : 0 // the main column
  const h = o.showHeaders ? 1 : 0
  const nodes: PNode[] = []
  const edges: PEdge[] = []

  if (o.showHeaders) {
    if (updated) nodes.push({ id: 'hPrev', col: 0, row: 0, kind: 'header', entries: [{ text: 'Previous studies' }] })
    nodes.push({ id: 'hDb', col: c, row: 0, span: 2, kind: 'header', entries: [{ text: 'Identification of new studies via databases and registers' }] })
    if (other) nodes.push({ id: 'hOther', col: 2, row: 0, span: 2, kind: 'header', entries: [{ text: 'Identification of new studies via other methods' }] })
  }

  const identified: Entry[] = [{ text: 'Records identified from:' }]
  if (d.itemiseDatabases) {
    for (const db of d.databases.filter((x) => x.name.trim())) identified.push({ text: db.name.trim(), n: Number(db.n) || 0 })
  } else {
    identified.push({ text: 'Databases', n: n.databases })
  }
  identified.push({ text: 'Registers', n: n.registers })

  nodes.push(
    { id: 'id', col: c, row: h, kind: 'main', list: true, entries: identified },
    {
      id: 'removed', col: c + 1, row: h, kind: 'exclude', list: true,
      entries: [
        { text: 'Records removed before screening:' },
        { text: 'Duplicate records removed', n: Number(d.removedDuplicates) || 0 },
        { text: 'Records marked as ineligible by automation tools', n: Number(d.removedAutomation) || 0 },
        { text: 'Records removed for other reasons', n: Number(d.removedOther) || 0 },
      ],
    },
    { id: 'screened', col: c, row: h + 1, kind: 'main', entries: [{ text: 'Records screened', n: n.screened }] },
    { id: 'excl', col: c + 1, row: h + 1, kind: 'exclude', entries: [{ text: 'Records excluded', n: n.excludedScreening }] },
    { id: 'sought', col: c, row: h + 2, kind: 'main', entries: [{ text: 'Reports sought for retrieval', n: n.sought }] },
    { id: 'notRet', col: c + 1, row: h + 2, kind: 'exclude', entries: [{ text: 'Reports not retrieved', n: n.notRetrieved }] },
    { id: 'assessed', col: c, row: h + 3, kind: 'main', entries: [{ text: 'Reports assessed for eligibility', n: n.assessed }] },
    { id: 'rExcl', col: c + 1, row: h + 3, kind: 'exclude', list: true, entries: [{ text: 'Reports excluded:' }, ...reasons(d.excludedReasons)] },
    {
      id: 'included', col: c, row: h + 4, kind: 'final',
      entries: updated
        ? [{ text: 'New studies included in review', n: n.studiesIncluded }, { text: 'Reports of new included studies', n: n.reportsIncluded }]
        : [{ text: 'Studies included in review', n: n.studiesIncluded }, { text: 'Reports of included studies', n: n.reportsIncluded }],
    },
  )
  edges.push(
    { from: 'id', to: 'removed' },
    { from: 'id', to: 'screened' },
    { from: 'screened', to: 'excl' },
    { from: 'screened', to: 'sought' },
    { from: 'sought', to: 'notRet' },
    { from: 'sought', to: 'assessed' },
    { from: 'assessed', to: 'rExcl' },
    { from: 'assessed', to: 'included' },
  )

  const includedRows = [h + 4]
  if (other) {
    nodes.push(
      { id: 'oId', col: 2, row: h, kind: 'main', list: true, entries: [{ text: 'Records identified from:' }, ...reasons(d.otherSources)] },
      { id: 'oSought', col: 2, row: h + 2, kind: 'main', entries: [{ text: 'Reports sought for retrieval', n: n.otherSought }] },
      { id: 'oNotRet', col: 3, row: h + 2, kind: 'exclude', entries: [{ text: 'Reports not retrieved', n: n.otherNotRetrieved }] },
      { id: 'oAssessed', col: 2, row: h + 3, kind: 'main', entries: [{ text: 'Reports assessed for eligibility', n: n.otherAssessed }] },
      { id: 'oExcl', col: 3, row: h + 3, kind: 'exclude', list: true, entries: [{ text: 'Reports excluded:' }, ...reasons(d.otherExcludedReasons)] },
    )
    edges.push(
      { from: 'oId', to: 'oSought' },
      { from: 'oSought', to: 'oNotRet' },
      { from: 'oSought', to: 'oAssessed' },
      { from: 'oAssessed', to: 'oExcl' },
      { from: 'oAssessed', to: 'included' },
    )
  }
  if (updated) {
    nodes.push(
      {
        id: 'prev', col: 0, row: h, kind: 'prev',
        entries: [
          { text: 'Studies included in previous version of review', n: n.previousStudies },
          { text: 'Reports of studies included in previous version of review', n: n.previousReports },
        ],
      },
      {
        id: 'total', col: c, row: h + 5, kind: 'final',
        entries: [{ text: 'Total studies included in review', n: n.totalStudies }, { text: 'Reports of total included studies', n: n.totalReports }],
      },
    )
    edges.push({ from: 'included', to: 'total' }, { from: 'prev', to: 'total' })
    includedRows.push(h + 5)
  }

  return {
    colWidths: updated ? [260, W, W] : other ? [W, W, W, W] : [W, W],
    wideAfter: other ? [1] : updated ? [0] : [],
    nodes,
    edges,
    headerRow: o.showHeaders ? 0 : null,
    phases: [
      { name: 'Identification', rows: [h] },
      { name: 'Screening', rows: [h + 1, h + 2, h + 3] },
      { name: 'Included', rows: includedRows },
    ],
  }
}

interface Placed {
  node: PNode
  x: number
  y: number
  w: number
  h: number
  body: Line[]
  band: Line[]
  bandH: number
}

export function renderPrisma(d: PrismaData, o: PrismaOptions, ds: PrismaDesign, th: Theme): Rendered {
  const L = layout(d, o)
  const defs = new Defs()
  const dark = onColour(th.bg) === '#ffffff'
  const s = ds.size
  const lh = s * 1.35
  const padX = 14
  const padY = 11
  const margin = 32
  const gap = ds.gap
  const scale = s / 14
  const colW = L.colWidths.map((w) => Math.round(w * scale))
  const showPhases = o.showPhases
  const phaseW = !showPhases ? 0 : ds.phase === 'circle' ? 40 : ds.phase === 'text' ? 26 : 34
  const phaseGap = showPhases ? 20 : 0

  // Title
  const titleSize = Math.round(s * 1.45)
  const contentW = colW.reduce((a, b) => a + b, 0) + gap * (colW.length - 1) + L.wideAfter.length * gap * 0.6
  const totalW = margin * 2 + phaseW + phaseGap + contentW
  const titleLines = o.showTitle && d.title.trim() ? wrap(d.title.trim(), totalW - margin * 2, titleSize, ds.font, 700) : []
  const titleH = titleLines.length ? titleLines.length * titleSize * 1.3 + 22 : 0

  // Column positions
  const colX: number[] = []
  let x = margin + phaseW + phaseGap
  colW.forEach((w, i) => {
    colX.push(x)
    x += w + gap + (L.wideAfter.includes(i) ? gap * 0.6 : 0)
  })

  const widthOf = (nd: PNode) => {
    const span = nd.span ?? 1
    return colX[nd.col + span - 1] + colW[nd.col + span - 1] - colX[nd.col]
  }

  // Measure every box.
  const colourOf = (k: Kind) =>
    k === 'exclude' ? th.exclude : k === 'header' ? th.accent : k === 'prev' ? th.palette[4] ?? th.accent : k === 'final' ? th.accent : th.primary
  const measured = L.nodes.map((nd) => {
    const w = widthOf(nd)
    const inner = w - padX * 2 - (ds.fill === 'leftbar' ? 8 : 0)
    // Non-breaking spaces keep "(n = 12)" on one line.
    const toText = (e: Entry) => (e.n === undefined ? e.text : `${e.text} (n\u00a0=\u00a0${fmt(e.n)})`)
    const body: Line[] = []
    const band: Line[] = []
    if (nd.kind === 'header') {
      for (const t of wrap(nd.entries[0].text, inner, s, ds.font, 600)) body.push({ text: t, weight: 600 })
    } else if (ds.fill === 'header') {
      const [first, ...rest] = nd.entries
      for (const t of wrap(first.text.replace(/:$/, ''), inner, s * 0.93, ds.font, 600)) band.push({ text: t, weight: 600, size: s * 0.93 })
      if (first.n !== undefined) body.push({ text: `n\u00a0=\u00a0${fmt(first.n)}`, weight: 700, size: s * 1.15 })
      for (const e of rest) for (const t of wrap(toText(e), inner, s, ds.font)) body.push({ text: t })
    } else {
      nd.entries.forEach((e, i) => {
        const head = i === 0
        const indent = nd.list && !head ? 10 : 0
        const weight = head ? 600 : 400
        wrap(toText(e), inner - indent, s, ds.font, weight).forEach((t) => body.push({ text: t, weight, indent }))
      })
    }
    const sumH = (ls: Line[]) => ls.reduce((a, l) => a + (l.size ?? s) * 1.35, 0)
    const bandH = band.length ? sumH(band) + padY * 1.4 : 0
    const h = Math.max(lh + padY * 2, bandH + sumH(body) + padY * 2)
    return { node: nd, w, h, body, band, bandH }
  })

  // Row heights and positions.
  const rows = Math.max(...L.nodes.map((nd) => nd.row)) + 1
  const rowH = Array.from({ length: rows }, (_, r) => Math.max(0, ...measured.filter((m) => m.node.row === r).map((m) => m.h)))
  // A phase must be tall enough for its label, written up its side.
  if (showPhases) {
    for (const ph of L.phases) {
      const name = ds.upper ? ph.name.toUpperCase() : ph.name
      const need = textWidth(name, s * 0.95, ds.font, 700) + name.length * (ds.upper ? 1.5 : 0.3) + (ds.phase === 'circle' ? 64 : 28)
      const span = ph.rows.reduce((a, r) => a + rowH[r], 0) + gap * (ph.rows.length - 1)
      if (span < need) ph.rows.forEach((r) => (rowH[r] += (need - span) / ph.rows.length))
    }
  }
  const rowY: number[] = []
  let y = margin + titleH
  for (let r = 0; r < rows; r++) {
    rowY.push(y)
    y += rowH[r] + (r === L.headerRow ? gap * 0.55 : gap)
  }
  const totalH = y - gap + margin

  const placed: Placed[] = measured.map((m) => ({
    ...m,
    x: colX[m.node.col],
    y: m.node.row === L.headerRow ? rowY[m.node.row] : rowY[m.node.row] + (rowH[m.node.row] - m.h) / 2,
  }))
  const byId = new Map(placed.map((p) => [p.node.id, p]))

  const page = background(defs, totalW, totalH, th.bg, th.text, ds.pattern)
  /** Phase bands, drawn beneath everything else. */
  let under = ''
  let out = ''

  // Title
  titleLines.forEach((t, i) => {
    out += label(t, totalW / 2, margin + titleSize * 0.65 + i * titleSize * 1.3, titleSize, ds.font, th.text, { weight: 700, anchor: 'middle' })
  })

  // Phase labels
  if (showPhases) {
    const px = margin
    L.phases.forEach((ph, i) => {
      const top = rowY[ph.rows[0]]
      const last = ph.rows[ph.rows.length - 1]
      const bottom = rowY[last] + rowH[last]
      const pc = th.palette[i % th.palette.length]
      const name = ds.upper ? ph.name.toUpperCase() : ph.name
      const cy = (top + bottom) / 2
      const sp = ds.upper ? 1.5 : 0.3
      switch (ds.phase) {
        case 'bar':
        case 'pill': {
          const r = ds.phase === 'pill' ? phaseW / 2 : 5
          out += `<rect x="${px}" y="${top}" width="${phaseW}" height="${bottom - top}" rx="${r}" fill="${pc}"/>`
          out += label(name, px + phaseW / 2, cy, s * 0.95, ds.font, onColour(pc), { weight: 700, anchor: 'middle', rotate: -90, spacing: sp })
          break
        }
        case 'band': {
          const pad = gap * 0.35
          under += `<rect x="${px}" y="${top - pad}" width="${totalW - margin * 2}" height="${bottom - top + pad * 2}" rx="12" fill="${mix(pc, th.bg, dark ? 0.8 : 0.88)}"/>`
          out += label(name, px + phaseW / 2 + 2, cy, s * 0.9, ds.font, dark ? pc : mix(pc, '#000000', 0.25), { weight: 700, anchor: 'middle', rotate: -90, spacing: sp })
          break
        }
        case 'text': {
          out += `<path d="M${px + phaseW - 2} ${top} h-6 V${bottom} h6" fill="none" stroke="${mix(th.text, th.bg, 0.45)}" stroke-width="1.2"/>`
          out += label(name, px + phaseW / 2 - 6, cy, s * 0.95, ds.font, th.text, { weight: 700, anchor: 'middle', rotate: -90, spacing: sp })
          break
        }
        case 'tab': {
          out += `<rect x="${px}" y="${top}" width="${phaseW}" height="${bottom - top}" rx="6" fill="${pc}"/>`
          out += `<rect x="${px + phaseW - 6}" y="${top}" width="${totalW - margin - px - phaseW + 6}" height="3" fill="${pc}"/>`
          out += label(name, px + phaseW / 2, cy, s * 0.9, ds.font, onColour(pc), { weight: 700, anchor: 'middle', rotate: -90, spacing: sp })
          break
        }
        case 'circle': {
          const cx = px + phaseW / 2
          if (i === 0) {
            const first = rowY[L.phases[0].rows[0]]
            const lastPh = L.phases[L.phases.length - 1]
            const end = rowY[lastPh.rows[lastPh.rows.length - 1]] + rowH[lastPh.rows[lastPh.rows.length - 1]]
            out += `<line x1="${cx}" y1="${first + 16}" x2="${cx}" y2="${end}" stroke="${mix(th.text, th.bg, 0.7)}" stroke-width="2"/>`
          }
          out += `<circle cx="${cx}" cy="${top + 16}" r="15" fill="${pc}" stroke="${th.bg}" stroke-width="3"/>`
          out += label(String(i + 1), cx, top + 16.5, s, ds.font, onColour(pc), { weight: 700, anchor: 'middle' })
          const tw = name.length * s * 0.62 + 16
          const ly = Math.max(cy, top + 40 + tw / 2)
          out += `<rect x="${cx - 9}" y="${ly - tw / 2}" width="18" height="${tw}" fill="${th.bg}"/>`
          out += label(name, cx, ly, s * 0.9, ds.font, dark ? pc : mix(pc, '#000000', 0.2), { weight: 700, anchor: 'middle', rotate: -90, spacing: sp })
          break
        }
      }
    })
  }

  // Arrows, beneath the boxes.
  const lineColour = mix(th.text, th.bg, 0.3)
  const marker = defs.arrow(lineColour, ds.arrow)
  const sw = ds.arrow === 'bold' ? 2.4 : 1.5
  const dashA = ds.arrow === 'dashed' ? ` stroke-dasharray="6 4"` : ''
  const path = (dAttr: string) =>
    `<path d="${dAttr}" fill="none" stroke="${lineColour}" stroke-width="${sw}"${dashA} stroke-linejoin="round" marker-end="url(#${marker})"/>`
  for (const e of L.edges) {
    const a = byId.get(e.from)
    const b = byId.get(e.to)
    if (!a || !b) continue
    const aMidY = a.y + a.h / 2
    const bMidY = b.y + b.h / 2
    const aCx = a.x + a.w / 2
    const bCx = b.x + b.w / 2
    const end = ds.arrow === 'bold' ? 2 : 1
    if (a.node.row === b.node.row) {
      out += path(`M${a.x + a.w} ${aMidY} H${b.x - end}`)
    } else if (a.node.col === b.node.col) {
      out += path(`M${aCx} ${a.y + a.h} V${b.y - end}`)
    } else if (e.merge) {
      const midY = a.y + a.h + (b.y - a.y - a.h) / 2
      out += path(`M${aCx} ${a.y + a.h} V${midY} H${bCx} V${b.y - end}`)
    } else {
      const toLeft = bCx < aCx
      out += path(`M${aCx} ${a.y + a.h} V${bMidY} H${toLeft ? b.x + b.w + end : b.x - end}`)
    }
  }

  // Boxes
  for (const p of placed) {
    const k = p.node.kind
    const fill = k === 'header' ? ds.headerFill : ds.fill
    const colour = colourOf(k)
    const drawn = box(
      defs, p.x, p.y, p.w, p.h, colour, th.bg, th.text, dark,
      { fill, radius: k === 'header' && ds.radius > 40 ? 22 : ds.radius, stroke: ds.stroke, dash: ds.dash && k !== 'header', shadow: ds.shadow },
      p.bandH,
    )
    out += drawn.svg
    const centred = !p.node.list || k === 'header'
    const tx = centred ? p.x + p.w / 2 : p.x + padX + (fill === 'leftbar' ? 8 : 0)
    const anchor = centred ? 'middle' : 'start'
    if (p.band.length) {
      out += lines(p.band, p.x + p.w / 2, p.y + padY * 0.7, lh, ds.font, drawn.bandText, 'middle')
      const bodyH = p.body.reduce((a, l) => a + (l.size ?? s) * 1.35, 0)
      const top = p.y + p.bandH + (p.h - p.bandH - bodyH) / 2
      out += lines(p.body, tx, top, lh, ds.font, drawn.text, anchor)
    } else {
      const bodyH = p.body.reduce((a, l) => a + (l.size ?? s) * 1.35, 0)
      out += lines(p.body, tx, p.y + (p.h - bodyH) / 2, lh, ds.font, drawn.text, anchor)
    }
  }

  return { svg: svgDoc(totalW, totalH, defs, page + under + out), width: Math.ceil(totalW), height: Math.ceil(totalH) }
}
