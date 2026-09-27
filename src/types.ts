/** The two kinds of document the application makes. */
export type ModuleKind = 'prisma' | 'gantt'

// -- PRISMA ---------------------------------------------------------------------

export type PrismaTemplate = 'p2020-db' | 'p2020-other' | 'p2020-updated' | 'p2009'

export interface Count {
  name: string
  n: number
}

export interface PrismaData {
  template: PrismaTemplate
  title: string
  /** Derive every total that follows from the numbers before it. */
  auto: boolean

  // Identification
  databases: Count[]
  registers: number
  /** List each database inside the box, not only the total. */
  itemiseDatabases: boolean
  removedDuplicates: number
  removedAutomation: number
  removedOther: number

  // Screening (the stored figures are used when `auto` is off)
  screened: number
  excludedScreening: number
  sought: number
  notRetrieved: number
  assessed: number
  excludedReasons: Count[]

  // Included
  studiesIncluded: number
  reportsIncluded: number
  /** PRISMA 2009 only: studies in the meta-analysis. */
  quantitative: number
  showQuantitative: boolean

  // Other methods (PRISMA 2020 with other sources)
  otherSources: Count[]
  otherSought: number
  otherNotRetrieved: number
  otherAssessed: number
  otherExcludedReasons: Count[]

  // Updated review
  previousStudies: number
  previousReports: number
}

export interface PrismaOptions {
  showTitle: boolean
  showHeaders: boolean
  showPhases: boolean
}

// -- Gantt ----------------------------------------------------------------------

export type Programme = 'ug' | 'pgt' | 'pgr' | 'phd' | 'custom'

export interface GanttTask {
  id: string
  name: string
  phase: string
  /** Months from the start of the programme. Quarter months are allowed. */
  start: number
  /** Months. Zero makes a milestone. */
  duration: number
  /** Per cent complete, 0 to 100. */
  progress: number
}

export interface GanttData {
  programme: Programme
  title: string
  student: string
  supervisor: string
  institution: string
  /** First month of the plan, as YYYY-MM. */
  startMonth: string
  months: number
  tasks: GanttTask[]
}

export interface GanttOptions {
  showTitle: boolean
  showDates: boolean
  showDuration: boolean
  colourByPhase: boolean
  showProgress: boolean
  /** Label the header "Year 1, Month 1" instead of calendar months. */
  programmeYears: boolean
  showLegend: boolean
}

// -- The document ---------------------------------------------------------------

export interface PrismaDoc {
  kind: 'prisma'
  data: PrismaData
  options: PrismaOptions
  design: string
  theme: string
}

export interface GanttDoc {
  kind: 'gantt'
  data: GanttData
  options: GanttOptions
  design: string
  theme: string
}

export type Doc = PrismaDoc | GanttDoc

/** What a renderer returns: an SVG document and its natural size. */
export interface Rendered {
  svg: string
  width: number
  height: number
}
