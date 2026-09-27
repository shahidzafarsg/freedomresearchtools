/**
 * Everything the menus, the ribbon and the keyboard can do, in one place.
 */
import { defaultGanttOptions } from './lib/gantt/model'
import { defaultPrismaOptions, newPrisma } from './lib/prisma/model'
import { rasterise } from './lib/export'
import { baseName, copyImage, DOC_FILTERS, native, openDocument, saveFile } from './lib/native'
import { renderDoc } from './lib/render'
import { useStore } from './store'
import type { Doc, GanttDoc, ModuleKind, PrismaDoc } from './types'

const FORMAT = 'FreedomResearchTools'
const st = () => useStore.getState()

// -- documents ----------------------------------------------------------------

/** Asks about unsaved work. True means carry on. */
async function discardOk(): Promise<boolean> {
  const s = st()
  if (!s.doc || !s.dirty) return true
  return window.confirm(`Discard the unsaved changes to ${s.name}?`)
}

export async function newDocument(kind: ModuleKind) {
  if (!(await discardOk())) return
  st().openWizard(kind, null)
}

export function editInWizard() {
  const doc = st().doc
  if (doc) st().openWizard(doc.kind, doc)
}

export function serialise(doc: Doc): string {
  return JSON.stringify({ format: FORMAT, version: 1, doc }, null, 2)
}

/** Reads a saved document, filling anything a newer or older version left out. */
export function parse(text: string): Doc {
  const raw = JSON.parse(text)
  if (raw?.format !== FORMAT || !raw.doc) throw new Error('This is not a FreedomResearchTools document.')
  const d = raw.doc as Doc
  if (d.kind === 'prisma') {
    return { ...d, data: { ...newPrisma(), ...d.data }, options: { ...defaultPrismaOptions(), ...d.options } } as PrismaDoc
  }
  if (d.kind === 'gantt') {
    return { ...d, options: { ...defaultGanttOptions(), ...d.options } } as GanttDoc
  }
  throw new Error('This document is of a kind this version cannot open.')
}

export async function openDoc() {
  if (!(await discardOk())) return
  const picked = await openDocument()
  if (picked) load(picked.path, picked.name, picked.text)
}

export async function openPath(path: string) {
  if (!native || !(await discardOk())) return
  try {
    const f = await native.readFile(path)
    load(f.path, f.name, f.text)
  } catch (err) {
    st().notify(`Could not open ${baseName(path)}: ${(err as Error).message}`, 'error')
  }
}

function load(path: string | null, name: string, text: string) {
  try {
    const doc = parse(text)
    st().setDoc(doc, path, name.replace(/\.frt$/i, ''))
    if (path) native?.addRecent(path)
  } catch (err) {
    st().notify(`Could not open ${name}: ${(err as Error).message}`, 'error')
  }
}

export async function save(asNew = false): Promise<boolean> {
  const s = st()
  if (!s.doc) return false
  try {
    const written = await saveFile(serialise(s.doc), `${s.name}.frt`, DOC_FILTERS, asNew ? null : s.path)
    if (written === null) return false
    const name = written ? baseName(written).replace(/\.frt$/i, '') : s.name
    s.markSaved(written || null, name)
    if (written) native?.addRecent(written)
    s.notify(`Saved ${name}`)
    return true
  } catch (err) {
    s.notify(`Could not save: ${(err as Error).message}`, 'error')
    return false
  }
}

export async function closeDocument() {
  if (await discardOk()) st().closeDoc()
}

export function exitApp() {
  window.close()
}

// -- pictures -----------------------------------------------------------------

export function exportImage() {
  if (st().doc) st().setDialog('exportOpen', true)
}

export async function copyToClipboard() {
  const doc = st().doc
  if (!doc) return
  try {
    const { blob } = await rasterise(renderDoc(doc), '4k-long', 'png')
    await copyImage(blob)
    st().notify('Copied to the clipboard as a 4K picture')
  } catch (err) {
    st().notify(`Could not copy: ${(err as Error).message}`, 'error')
  }
}

// -- view ---------------------------------------------------------------------

const STEPS = [0.1, 0.15, 0.25, 0.33, 0.5, 0.67, 0.75, 0.9, 1, 1.25, 1.5, 2, 3, 4]

export function zoomBy(dir: 1 | -1) {
  const s = st()
  const z = s.zoom === 'fit' ? s.fitZoom : s.zoom
  const next = dir > 0 ? STEPS.find((v) => v > z + 0.001) ?? 4 : [...STEPS].reverse().find((v) => v < z - 0.001) ?? 0.1
  s.setZoom(next)
}

export const zoomFit = () => st().setZoom('fit')
export const zoomActual = () => st().setZoom(1)
