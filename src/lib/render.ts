import type { Doc, Rendered } from '../types'
import { getGanttDesign, GANTT_DESIGNS } from './gantt/designs'
import { renderGantt } from './gantt/render'
import { getPrismaDesign, PRISMA_DESIGNS } from './prisma/designs'
import { renderPrisma } from './prisma/render'
import { getTheme } from './themes'

/** Draws any document in its own design and theme, or in the ones given. */
export function renderDoc(doc: Doc, design = doc.design, theme = doc.theme): Rendered {
  if (doc.kind === 'prisma') return renderPrisma(doc.data, doc.options, getPrismaDesign(design), getTheme(theme))
  return renderGantt(doc.data, doc.options, getGanttDesign(design), getTheme(theme))
}

export const designsFor = (kind: Doc['kind']) => (kind === 'prisma' ? PRISMA_DESIGNS : GANTT_DESIGNS)

export const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
