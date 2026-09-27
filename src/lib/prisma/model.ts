import type { Count, PrismaData, PrismaOptions, PrismaTemplate } from '../../types'

export const TEMPLATES: { id: PrismaTemplate; name: string; description: string }[] = [
  {
    id: 'p2020-db',
    name: 'PRISMA 2020: databases and registers',
    description: 'For a new systematic review that searched databases and registers only.',
  },
  {
    id: 'p2020-other',
    name: 'PRISMA 2020: databases, registers and other sources',
    description: 'For a new review that also searched websites, organisations or citations.',
  },
  {
    id: 'p2020-updated',
    name: 'PRISMA 2020: updated review',
    description: 'For an update of an earlier review, adding its studies to the new ones.',
  },
  {
    id: 'p2009',
    name: 'PRISMA 2009 (classic)',
    description: 'The earlier four-phase diagram, still requested by some journals.',
  },
]

export const sum = (list: Count[]) => list.reduce((t, c) => t + (Number(c.n) || 0), 0)

export function newPrisma(): PrismaData {
  return {
    template: 'p2020-db',
    title: '',
    auto: true,
    databases: [
      { name: 'PubMed', n: 0 },
      { name: 'Scopus', n: 0 },
      { name: 'Web of Science', n: 0 },
    ],
    registers: 0,
    itemiseDatabases: false,
    removedDuplicates: 0,
    removedAutomation: 0,
    removedOther: 0,
    screened: 0,
    excludedScreening: 0,
    sought: 0,
    notRetrieved: 0,
    assessed: 0,
    excludedReasons: [
      { name: 'Wrong population', n: 0 },
      { name: 'Wrong outcome', n: 0 },
      { name: 'Wrong study design', n: 0 },
    ],
    studiesIncluded: 0,
    reportsIncluded: 0,
    quantitative: 0,
    showQuantitative: true,
    otherSources: [
      { name: 'Websites', n: 0 },
      { name: 'Organisations', n: 0 },
      { name: 'Citation searching', n: 0 },
    ],
    otherSought: 0,
    otherNotRetrieved: 0,
    otherAssessed: 0,
    otherExcludedReasons: [{ name: 'Not relevant', n: 0 }],
    previousStudies: 0,
    previousReports: 0,
  }
}

/** Believable figures, so a first look at the designs shows a real diagram. */
export function samplePrisma(): PrismaData {
  return {
    ...newPrisma(),
    title: 'Digital interventions for student wellbeing: a systematic review',
    databases: [
      { name: 'PubMed', n: 684 },
      { name: 'Scopus', n: 912 },
      { name: 'Web of Science', n: 537 },
      { name: 'PsycINFO', n: 301 },
    ],
    registers: 46,
    removedDuplicates: 812,
    removedAutomation: 64,
    removedOther: 12,
    excludedScreening: 1398,
    notRetrieved: 21,
    excludedReasons: [
      { name: 'Wrong population', n: 58 },
      { name: 'Wrong intervention', n: 44 },
      { name: 'Wrong outcome', n: 39 },
      { name: 'Not a primary study', n: 27 },
    ],
    reportsIncluded: 0,
    quantitative: 14,
    otherSources: [
      { name: 'Websites', n: 18 },
      { name: 'Organisations', n: 9 },
      { name: 'Citation searching', n: 31 },
    ],
    otherNotRetrieved: 6,
    otherExcludedReasons: [{ name: 'Not relevant', n: 34 }, { name: 'Wrong study design', n: 11 }],
    previousStudies: 12,
    previousReports: 15,
  }
}

export function defaultPrismaOptions(): PrismaOptions {
  return { showTitle: false, showHeaders: true, showPhases: true }
}

/** Every figure the diagram shows, with the derived ones worked out. */
export interface PrismaNumbers {
  databases: number
  registers: number
  identified: number
  removed: number
  screened: number
  excludedScreening: number
  sought: number
  notRetrieved: number
  assessed: number
  excluded: number
  studiesIncluded: number
  reportsIncluded: number
  quantitative: number
  other: number
  otherSought: number
  otherNotRetrieved: number
  otherAssessed: number
  otherExcluded: number
  previousStudies: number
  previousReports: number
  totalStudies: number
  totalReports: number
}

const nz = (v: number) => Math.max(0, Math.round(Number(v) || 0))

export function resolvePrisma(d: PrismaData): PrismaNumbers {
  const databases = sum(d.databases)
  // PRISMA 2009 has no registers box; its "other sources" is the second box.
  const registers = d.template === 'p2009' ? 0 : nz(d.registers)
  const other = sum(d.otherSources)
  const identified = databases + registers + (d.template === 'p2009' ? other : 0)
  const removed =
    d.template === 'p2009' ? nz(d.removedDuplicates) : nz(d.removedDuplicates) + nz(d.removedAutomation) + nz(d.removedOther)
  const excluded = sum(d.excludedReasons)
  const otherExcluded = sum(d.otherExcludedReasons)
  const withOther = d.template === 'p2020-other'

  if (!d.auto) {
    const n = {
      databases, registers, identified, removed,
      screened: nz(d.screened), excludedScreening: nz(d.excludedScreening),
      sought: nz(d.sought), notRetrieved: nz(d.notRetrieved), assessed: nz(d.assessed), excluded,
      studiesIncluded: nz(d.studiesIncluded), reportsIncluded: nz(d.reportsIncluded),
      quantitative: nz(d.quantitative),
      other, otherSought: nz(d.otherSought), otherNotRetrieved: nz(d.otherNotRetrieved),
      otherAssessed: nz(d.otherAssessed), otherExcluded,
      previousStudies: nz(d.previousStudies), previousReports: nz(d.previousReports),
      totalStudies: 0, totalReports: 0,
    }
    n.totalStudies = n.studiesIncluded + n.previousStudies
    n.totalReports = n.reportsIncluded + n.previousReports
    return n
  }

  const screened = nz(identified - removed)
  const excludedScreening = nz(d.excludedScreening)
  const sought = nz(screened - excludedScreening)
  // PRISMA 2009 goes straight from screening to full-text assessment.
  const notRetrieved = d.template === 'p2009' ? 0 : nz(d.notRetrieved)
  const assessed = nz(sought - notRetrieved)
  const otherSought = withOther ? other : 0
  const otherNotRetrieved = withOther ? nz(d.otherNotRetrieved) : 0
  const otherAssessed = withOther ? nz(otherSought - otherNotRetrieved) : 0
  const studiesIncluded = nz(assessed - excluded) + (withOther ? nz(otherAssessed - otherExcluded) : 0)
  // Reports are usually one per study; a figure typed in that is larger wins.
  const reportsIncluded = Math.max(studiesIncluded, nz(d.reportsIncluded))
  const previousStudies = nz(d.previousStudies)
  const previousReports = nz(d.previousReports)
  return {
    databases, registers, identified, removed, screened, excludedScreening, sought, notRetrieved,
    assessed, excluded, studiesIncluded, reportsIncluded,
    quantitative: Math.min(nz(d.quantitative), studiesIncluded),
    other, otherSought, otherNotRetrieved, otherAssessed, otherExcluded,
    previousStudies, previousReports,
    totalStudies: studiesIncluded + previousStudies,
    totalReports: reportsIncluded + previousReports,
  }
}

/** Plain-English notes on figures that do not add up. */
export function checkPrisma(d: PrismaData): string[] {
  const n = resolvePrisma(d)
  const out: string[] = []
  const p2009 = d.template === 'p2009'
  if (n.removed > n.identified) out.push('More records were removed than were identified.')
  if (n.excludedScreening > n.screened) out.push('More records were excluded at screening than were screened.')
  if (!p2009 && n.notRetrieved > n.sought) out.push('More reports were not retrieved than were sought.')
  if (n.excluded > n.assessed) out.push('More reports were excluded than were assessed for eligibility.')
  if (d.template === 'p2020-other' && n.otherExcluded > n.otherAssessed)
    out.push('Other methods: more reports were excluded than were assessed.')
  if (!d.auto) {
    if (n.screened !== nz(n.identified - n.removed))
      out.push(`Records screened (${n.screened}) is not records identified less records removed (${n.identified - n.removed}).`)
    if (!p2009 && n.sought !== nz(n.screened - n.excludedScreening))
      out.push(`Reports sought (${n.sought}) is not records screened less records excluded (${n.screened - n.excludedScreening}).`)
    if (!p2009 && n.assessed !== nz(n.sought - n.notRetrieved))
      out.push(`Reports assessed (${n.assessed}) is not reports sought less reports not retrieved (${n.sought - n.notRetrieved}).`)
  }
  if (n.identified === 0) out.push('No records have been entered yet.')
  return out
}
