import type { Pattern } from '../svg'
import type { FontKey } from '../text'

export interface GanttDesign {
  id: string
  name: string
  font: FontKey
  size: number
  rowH: number
  /** Bar height as a share of the row. */
  bar: number
  radius: number
  fill: 'solid' | 'gradient' | 'outline' | 'soft' | 'stripes'
  shape: 'bar' | 'chevron' | 'dumbbell' | 'line'
  shadow: boolean
  grid: 'full' | 'months' | 'years' | 'none'
  zebra: boolean
  header: 'plain' | 'filled' | 'underline' | 'tinted'
  phaseRow: 'label' | 'band' | 'filled' | 'none'
  /** The table of task names beside the chart. Without it, names follow the bars. */
  table: boolean
  milestone: 'diamond' | 'circle' | 'star' | 'flag'
  pattern: Pattern
}

const base: Omit<GanttDesign, 'id' | 'name'> = {
  font: 'sans', size: 13, rowH: 30, bar: 0.6, radius: 3, fill: 'solid', shape: 'bar', shadow: false,
  grid: 'full', zebra: false, header: 'tinted', phaseRow: 'label', table: true, milestone: 'diamond', pattern: 'none',
}

export const GANTT_DESIGNS: GanttDesign[] = [
  { ...base, id: 'classic', name: 'Classic' },
  { ...base, id: 'rounded', name: 'Rounded Pills', radius: 999, fill: 'soft', grid: 'months', header: 'plain', phaseRow: 'filled', milestone: 'circle' },
  { ...base, id: 'minimal', name: 'Minimal', shape: 'line', grid: 'none', header: 'underline', milestone: 'circle', rowH: 28 },
  { ...base, id: 'gradient', name: 'Gradient', radius: 7, fill: 'gradient', shadow: true, grid: 'months', header: 'filled', phaseRow: 'filled', bar: 0.66 },
  { ...base, id: 'outline', name: 'Outline', radius: 4, fill: 'outline', grid: 'full', header: 'underline' },
  { ...base, id: 'zebra', name: 'Zebra Rows', radius: 0, zebra: true, grid: 'years', header: 'filled', phaseRow: 'label', bar: 0.55 },
  { ...base, id: 'swimlane', name: 'Swimlanes', radius: 5, phaseRow: 'band', grid: 'months', header: 'plain', bar: 0.62 },
  { ...base, id: 'timeline', name: 'Timeline', table: false, radius: 999, bar: 0.5, grid: 'years', header: 'underline', phaseRow: 'label', milestone: 'star', rowH: 32 },
  { ...base, id: 'chevron', name: 'Chevron Arrows', shape: 'chevron', radius: 0, grid: 'months', header: 'filled', bar: 0.7, milestone: 'flag' },
  { ...base, id: 'dumbbell', name: 'Dumbbell', shape: 'dumbbell', grid: 'months', header: 'plain', phaseRow: 'filled', milestone: 'circle' },
  { ...base, id: 'academic', name: 'Academic (Serif)', font: 'serif', radius: 0, fill: 'outline', grid: 'full', header: 'underline', phaseRow: 'label', bar: 0.5 },
  { ...base, id: 'bold', name: 'Bold Header', radius: 999, zebra: true, grid: 'months', header: 'filled', phaseRow: 'filled', bar: 0.56 },
  { ...base, id: 'stripes', name: 'Striped Bars', radius: 3, fill: 'stripes', grid: 'full', header: 'tinted', bar: 0.64 },
  { ...base, id: 'compact', name: 'Compact', size: 11.5, rowH: 22, bar: 0.62, radius: 2, grid: 'months', header: 'tinted' },
  { ...base, id: 'office', name: 'Office', font: 'office', radius: 0, fill: 'gradient', grid: 'full', header: 'tinted', phaseRow: 'filled', bar: 0.55 },
  { ...base, id: 'blueprint', name: 'Blueprint', font: 'mono', size: 12, radius: 0, fill: 'outline', pattern: 'grid', grid: 'none', header: 'underline', phaseRow: 'label' },
]

export function getGanttDesign(id: string): GanttDesign {
  return GANTT_DESIGNS.find((d) => d.id === id) ?? GANTT_DESIGNS[0]
}
