import type { Fill, Pattern } from '../svg'
import type { FontKey } from '../text'

export type PhaseStyle = 'bar' | 'pill' | 'band' | 'text' | 'tab' | 'circle'
export type ArrowStyle = 'thin' | 'bold' | 'dashed' | 'open'

export interface PrismaDesign {
  id: string
  name: string
  font: FontKey
  size: number
  radius: number
  stroke: number
  dash: boolean
  fill: Fill
  /** Fill for the section headers across the top. */
  headerFill: Fill
  shadow: boolean
  phase: PhaseStyle
  arrow: ArrowStyle
  pattern: Pattern
  /** Phase labels in capitals. */
  upper: boolean
  /** Horizontal and vertical space between boxes. */
  gap: number
}

const base: Omit<PrismaDesign, 'id' | 'name'> = {
  font: 'sans', size: 14, radius: 0, stroke: 1.4, dash: false, fill: 'white', headerFill: 'soft',
  shadow: false, phase: 'bar', arrow: 'thin', pattern: 'none', upper: false, gap: 44,
}

export const PRISMA_DESIGNS: PrismaDesign[] = [
  { ...base, id: 'official', name: 'PRISMA Official' },
  { ...base, id: 'rounded', name: 'Modern Rounded', radius: 12, fill: 'soft', stroke: 1.4, phase: 'pill', arrow: 'bold', headerFill: 'solid' },
  { ...base, id: 'minimal', name: 'Minimal Line', radius: 4, fill: 'outline', stroke: 1.2, phase: 'text', arrow: 'open', headerFill: 'outline', upper: true },
  { ...base, id: 'solid', name: 'Solid Blocks', radius: 6, fill: 'solid', stroke: 0, phase: 'band', arrow: 'bold', headerFill: 'solid', upper: true },
  { ...base, id: 'cards', name: 'Cards', radius: 10, fill: 'leftbar', stroke: 1, shadow: true, phase: 'circle', arrow: 'thin', headerFill: 'ghost' },
  { ...base, id: 'header', name: 'Header Cards', radius: 8, fill: 'header', stroke: 1.2, shadow: true, phase: 'pill', arrow: 'thin', headerFill: 'solid' },
  { ...base, id: 'gradient', name: 'Gradient', radius: 14, fill: 'gradient', stroke: 0, shadow: true, phase: 'pill', arrow: 'bold', headerFill: 'gradient', font: 'rounded' },
  { ...base, id: 'journal', name: 'Journal (Serif)', font: 'serif', radius: 0, fill: 'white', stroke: 1, phase: 'text', arrow: 'thin', headerFill: 'white' },
  { ...base, id: 'blueprint', name: 'Blueprint', font: 'mono', size: 13, radius: 2, fill: 'outline', dash: true, stroke: 1.4, phase: 'tab', arrow: 'dashed', pattern: 'grid', headerFill: 'outline', upper: true },
  { ...base, id: 'capsule', name: 'Capsule', radius: 999, fill: 'soft', stroke: 0, phase: 'circle', arrow: 'open', headerFill: 'solid', gap: 40 },
  { ...base, id: 'folder', name: 'Folder Tabs', radius: 6, fill: 'leftbar', stroke: 1, phase: 'tab', arrow: 'thin', headerFill: 'soft', upper: true },
  { ...base, id: 'bold', name: 'Bold Outline', radius: 8, fill: 'outline', stroke: 3, phase: 'band', arrow: 'bold', headerFill: 'solid', upper: true },
  { ...base, id: 'soft-shadow', name: 'Soft Shadow', radius: 16, fill: 'ghost', stroke: 0, shadow: true, phase: 'band', arrow: 'open', headerFill: 'ghost', pattern: 'dots' },
  { ...base, id: 'office', name: 'Office', font: 'office', size: 14, radius: 3, fill: 'solid', stroke: 0, shadow: true, phase: 'bar', arrow: 'thin', headerFill: 'soft' },
  { ...base, id: 'notebook', name: 'Notebook', font: 'rounded', radius: 6, fill: 'white', stroke: 1.6, dash: true, phase: 'text', arrow: 'open', pattern: 'lines', headerFill: 'soft' },
]

export function getPrismaDesign(id: string): PrismaDesign {
  return PRISMA_DESIGNS.find((d) => d.id === id) ?? PRISMA_DESIGNS[0]
}
