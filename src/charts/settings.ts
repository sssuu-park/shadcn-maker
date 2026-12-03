import { addDays, addMonths, addWeeks, format, isValid, parseISO } from "date-fns"

import { serializeCsv, type ChartCsv } from "./csv"

// Settings model for every chart widget. Stored on the widget instance as `chart`, so it rides along
// with undo/redo, autosave and JSON export/import. Missing or invalid fields fall back to defaults.

export type ChartKind = "area" | "bar" | "line" | "pie" | "radar" | "radial"
export type DateUnit = "day" | "week" | "month" | "custom"
export type NumFormat = "plain" | "thousands" | "compact" | "percent" | "currency"
export type TypoKey = "title" | "description" | "tick" | "axisTitle" | "legend" | "label" | "tooltip" | "footer"
export type Curve = "monotone" | "linear" | "step" | "natural"

export interface Typo {
  size: number
  weight: number
  /** Empty string means the theme default for that element. */
  color: string
}

export interface SeriesCfg {
  name: string
  /** Empty string means chart-N theme token (N = series index + 1). */
  color: string
  visible: boolean
  values: number[]
  /** Split value for stacked bars. An empty value is the unsplit stack. */
  group: string
  stackGroupLabel?: string
  splitLabel?: string
}

export interface ChartSettings {
  title: string
  description: string
  footer: string
  csv?: ChartCsv
  data: { unit: DateUnit; start: string; labels: string[]; series: SeriesCfg[] }
  xAxis: { show: boolean; title: string; format: string; interval: number; rotation: number; tickLine: boolean; axisLine: boolean }
  yAxis: {
    show: boolean
    title: string
    min: number | null
    max: number | null
    ticks: number
    format: NumFormat
    prefix: string
    suffix: string
    position: "left" | "right"
  }
  grid: { horizontal: boolean; vertical: boolean }
  /** groupLabels writes each split label above its stack (stacked and 100% only). */
  bar: { orientation: "vertical" | "horizontal"; layout: "grouped" | "stacked" | "percent"; radius: number; categoryGap: number; barGap: number; negativeColor: string; groupLabels: boolean }
  shape: { layout: "overlap" | "stacked" | "percent"; curve: Curve; strokeWidth: number; dots: boolean; dotSize: number; fillOpacity: number; gradient: boolean }
  pie: { innerRadius: number; labels: boolean; rings: boolean; centerText: string }
  radar: { grid: "polygon" | "circle"; dots: boolean; fillOpacity: number }
  radial: { startAngle: number; endAngle: number; innerRadius: number; cornerRadius: number; centerText: string }
  /** position applies to grouped bars, area and line. Stacked bar segments are always centered. percent shows share of stack (100% layout); total adds a stack total (stacked bars). */
  valueLabels: { show: boolean; position: "top" | "inside"; percent: boolean; total: boolean }
  legend: { show: boolean; position: "top" | "bottom" }
  tooltip: { indicator: "dot" | "line" | "none"; hideLabel: boolean; total: boolean }
  typography: Record<TypoKey, Typo>
}

export type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] }

export interface ChartPreset {
  id: string
  label: string
  description: string
  kind: ChartKind
  size: { w: number; h: number }
  title: string
  subtitle: string
  footer: string
  unit: DateUnit
  start: string
  /** Category labels, required when unit is "custom". Point count comes from series[0].values. */
  labels?: string[]
  series: { name: string; values: number[]; color?: string; group?: string }[]
  csvHeaders?: { x: string; group: string; series: string; value: string }
  settings?: DeepPartial<Omit<ChartSettings, "csv" | "data" | "title" | "description" | "footer">>
}

export const MIN_POINTS = 3
export const MAX_POINTS = 60
export const MAX_SERIES = 12
/** Size of the chart-N token cycle. */
export const PALETTE_SIZE = MAX_SERIES

export const DATE_UNITS: { value: DateUnit; label: string }[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "custom", label: "Custom labels" },
]

export const DATE_FORMATS: { value: string; label: string }[] = [
  { value: "raw", label: "Raw text" },
  { value: "MMM d", label: "Jan 5" },
  { value: "M/d", label: "1/5" },
  { value: "MMM", label: "Jan" },
  { value: "MMM yyyy", label: "Jan 2024" },
  { value: "EEE", label: "Mon" },
  { value: "d", label: "Day of month" },
  { value: "yyyy-MM-dd", label: "2024-01-05" },
]

export const NUM_FORMATS: { value: NumFormat; label: string }[] = [
  { value: "plain", label: "Plain" },
  { value: "thousands", label: "Thousands (1,234)" },
  { value: "compact", label: "Compact (1.2K)" },
  { value: "percent", label: "Percent (12%)" },
  { value: "currency", label: "Currency ($1,234)" },
]

export const TYPO_KEYS: TypoKey[] = ["title", "description", "tick", "axisTitle", "legend", "label", "tooltip", "footer"]
export const TYPO_LABELS: Record<TypoKey, string> = {
  title: "Chart title",
  description: "Description",
  tick: "Axis tick labels",
  axisTitle: "Axis titles",
  legend: "Legend text",
  label: "Value labels",
  tooltip: "Tooltip",
  footer: "Footer text",
}

const TYPO_DEFAULTS: Record<TypoKey, Typo> = {
  title: { size: 16, weight: 600, color: "" },
  description: { size: 14, weight: 400, color: "" },
  tick: { size: 12, weight: 400, color: "" },
  axisTitle: { size: 12, weight: 500, color: "" },
  legend: { size: 12, weight: 400, color: "" },
  label: { size: 12, weight: 500, color: "" },
  tooltip: { size: 12, weight: 400, color: "" },
  footer: { size: 14, weight: 400, color: "" },
}

export const BASE_SETTINGS: ChartSettings = {
  title: "",
  description: "",
  footer: "",
  data: {
    unit: "custom",
    start: "2024-01-01",
    labels: ["Item 1", "Item 2", "Item 3", "Item 4", "Item 5", "Item 6"],
    series: [{ name: "Series 1", color: "", visible: true, values: [120, 200, 150, 180, 220, 190], group: "" }],
  },
  xAxis: { show: true, title: "", format: "raw", interval: 0, rotation: 0, tickLine: false, axisLine: false },
  yAxis: { show: false, title: "", min: null, max: null, ticks: 0, format: "plain", prefix: "", suffix: "", position: "left" },
  grid: { horizontal: true, vertical: false },
  bar: { orientation: "vertical", layout: "grouped", radius: 8, categoryGap: 10, barGap: 4, negativeColor: "", groupLabels: false },
  shape: { layout: "overlap", curve: "natural", strokeWidth: 2, dots: false, dotSize: 4, fillOpacity: 0.4, gradient: false },
  pie: { innerRadius: 0, labels: false, rings: false, centerText: "" },
  radar: { grid: "polygon", dots: false, fillOpacity: 0.6 },
  radial: { startAngle: 90, endAngle: -270, innerRadius: 30, cornerRadius: 10, centerText: "" },
  valueLabels: { show: false, position: "top", percent: false, total: false },
  legend: { show: false, position: "bottom" },
  tooltip: { indicator: "dot", hideLabel: false, total: false },
  typography: TYPO_DEFAULTS,
}

// ---------- helpers ----------

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

export function makeLabels(unit: Exclude<DateUnit, "custom">, start: string, n: number): string[] {
  const d0 = parseISO(start)
  return Array.from({ length: n }, (_, i) => {
    const d = unit === "day" ? addDays(d0, i) : unit === "week" ? addWeeks(d0, i) : addMonths(d0, i)
    return format(d, "yyyy-MM-dd")
  })
}

/** Label shown on an axis or tooltip. Date units store ISO days and are formatted with the chosen format. */
export function formatLabel(label: string, unit: DateUnit, fmt: string): string {
  if (unit === "custom" || fmt === "raw") return label
  const d = parseISO(label)
  return isValid(d) ? format(d, fmt) : label
}

const grouped = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 })
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 })

export function formatNumber(v: number, y: { format: NumFormat; prefix: string; suffix: string }): string {
  if (y.format === "percent") return `${grouped.format(v)}%`
  const body = y.format === "thousands" ? grouped.format(v) : y.format === "compact" ? compact.format(v) : y.format === "currency" ? grouped.format(v) : String(v)
  const prefix = y.format === "currency" && !y.prefix ? "$" : y.prefix
  return `${prefix}${body}${y.suffix}`
}

function fit(values: unknown[], n: number): number[] {
  return Array.from({ length: n }, (_, i) => {
    const v = Number(values[i])
    return values[i] !== undefined && Number.isFinite(v) ? v : 0
  })
}

// Keeps a value from the raw JSON when it has the same type as the default; otherwise the default wins.
function mergeInto(base: unknown, raw: unknown): unknown {
  if (Array.isArray(base)) return base
  if (isObj(base)) {
    const src = isObj(raw) ? raw : {}
    const out: Record<string, unknown> = {}
    for (const k of Object.keys(base)) out[k] = mergeInto(base[k], src[k])
    return out
  }
  if (base === null) return typeof raw === "number" && Number.isFinite(raw) ? raw : null
  if (raw === undefined || typeof raw !== typeof base) return base
  if (typeof raw === "number" && !Number.isFinite(raw)) return base
  return raw
}

function normalizeData(raw: unknown, base: ChartSettings["data"]): ChartSettings["data"] {
  const r = isObj(raw) ? raw : {}
  const unit = (DATE_UNITS.some((u) => u.value === r.unit) ? r.unit : base.unit) as DateUnit
  const start = typeof r.start === "string" && ISO_DAY.test(r.start) && isValid(parseISO(r.start)) ? r.start : base.start
  const rawLabels = Array.isArray(r.labels) ? r.labels.map(String) : base.labels
  const n = clamp(rawLabels.length || base.labels.length, 1, MAX_POINTS)
  const labels = unit === "custom" ? rawLabels.slice(0, n) : makeLabels(unit, start, n)
  const srcSeries = (Array.isArray(r.series) ? r.series.filter(isObj) : []) as Record<string, unknown>[]
  const list = srcSeries.length ? srcSeries : base.series
  const series: SeriesCfg[] = list.slice(0, MAX_SERIES).map((sr, i) => ({
    name: typeof sr.name === "string" ? sr.name : `Series ${i + 1}`,
    color: typeof sr.color === "string" ? sr.color : "",
    visible: sr.visible !== false,
    values: fit(Array.isArray(sr.values) ? sr.values : [], n),
    group: typeof sr.group === "string" ? sr.group : "",
    ...(typeof sr.stackGroupLabel === "string" && sr.stackGroupLabel ? { stackGroupLabel: sr.stackGroupLabel } : {}),
    ...(typeof sr.splitLabel === "string" && sr.splitLabel ? { splitLabel: sr.splitLabel } : {}),
  }))
  return { unit, start, labels, series }
}

/** Builds valid chart settings from untrusted JSON, filling anything missing from `base`. */
export function normalize(raw: unknown, base: ChartSettings, kind: ChartKind, csvHeaders?: ChartPreset["csvHeaders"]): ChartSettings {
  const r = isObj(raw) ? raw : {}
  const merged = mergeInto(base, r) as ChartSettings
  const data = normalizeData(r.data, base.data)
  const csv = readCsv(r.csv) ?? serializeCsv(data, kind, csvHeaders, isStackedBar(kind, merged))
  if (kind === "bar" && merged.footer === "Each month shows one stack per group\nSeries with the same group stack together") {
    merged.footer = base.footer
  }
  return { ...merged, data, csv }
}

function readCsv(raw: unknown): ChartCsv | undefined {
  if (!isObj(raw) || typeof raw.text !== "string" || !isObj(raw.mapping)) return
  const { format, x, columns, series, value, group, split } = raw.mapping
  if ((format === "wide" || format === "long") && typeof x === "string" &&
      Array.isArray(columns) && columns.every((column) => typeof column === "string") &&
      typeof series === "string" && typeof value === "string" && typeof group === "string" && typeof split === "string") {
    return { text: raw.text, mapping: { format, x, columns, series, value, group, split } }
  }
}

export function syncCsv(previous: ChartSettings, next: ChartSettings, kind: ChartKind): ChartSettings {
  if (next.data === previous.data || next.csv !== previous.csv) return next
  const before = previous.data.series
  const after = next.data.series
  if (previous.data.labels === next.data.labels && before.length === after.length && before.every((sr, i) =>
    sr.name === after[i].name && sr.group === after[i].group && sr.values === after[i].values
  )) return next
  const mapping = previous.csv?.mapping
  const headers = mapping?.format === "long" && kind !== "pie" && kind !== "radial" ? mapping : undefined
  return { ...next, csv: serializeCsv(next.data, kind, headers, isStackedBar(kind, next)) }
}

/** Initial settings for a preset (the block's original copy and sample data). */
export function buildSettings(p: ChartPreset): ChartSettings {
  const n = p.series[0]?.values.length ?? 6
  const labels = p.unit === "custom" ? (p.labels ?? []).slice(0, n) : makeLabels(p.unit, p.start, n)
  const raw = {
    ...p.settings,
    title: p.title,
    description: p.subtitle,
    footer: p.footer,
    data: {
      unit: p.unit,
      start: p.start,
      labels,
      series: p.series.map((s) => ({ name: s.name, color: s.color ?? "", visible: true, values: s.values, group: s.group ?? "" })),
    },
  }
  return normalize(raw, BASE_SETTINGS, p.kind, p.csvHeaders)
}

// ---------- data operations (pure) ----------

export type GenMode = "trend" | "random" | "seasonal"

function genValues(n: number, mode: GenMode, offset = 0): number[] {
  const base = 90 + Math.random() * 160
  const period = Math.max(4, Math.round(n / 3))
  return Array.from({ length: n }, (_, i) => {
    let v: number
    if (mode === "trend") v = base + i * (Math.random() * 18 + 4) + (Math.random() - 0.5) * 40
    else if (mode === "seasonal") v = 200 + 130 * Math.sin((2 * Math.PI * (i + offset)) / period) + (Math.random() - 0.5) * 30
    else v = 20 + Math.random() * 380
    return Math.max(0, Math.round(v))
  })
}

export function setCount(s: ChartSettings, count: number): ChartSettings {
  const n = clamp(Math.round(count), MIN_POINTS, MAX_POINTS)
  const labels =
    s.data.unit === "custom"
      ? Array.from({ length: n }, (_, i) => s.data.labels[i] ?? `Item ${i + 1}`)
      : makeLabels(s.data.unit, s.data.start, n)
  const series = s.data.series.map((sr) => ({
    ...sr,
    values: n <= sr.values.length ? sr.values.slice(0, n) : [...sr.values, ...genValues(n - sr.values.length, "trend", sr.values.length)],
  }))
  return { ...s, data: { ...s.data, labels, series } }
}

export function setUnit(s: ChartSettings, unit: DateUnit): ChartSettings {
  const n = s.data.labels.length
  const labels = unit === "custom" ? s.data.labels : makeLabels(unit, s.data.start, n)
  const xFormat = unit === "custom" ? "raw" : s.xAxis.format === "raw" ? (unit === "day" ? "M/d" : unit === "week" ? "M/d" : "MMM") : s.xAxis.format
  return { ...s, xAxis: { ...s.xAxis, format: xFormat }, data: { ...s.data, unit, labels } }
}

export function setStart(s: ChartSettings, start: string): ChartSettings {
  if (!ISO_DAY.test(start) || !isValid(parseISO(start))) return s
  const labels = s.data.unit === "custom" ? s.data.labels : makeLabels(s.data.unit, start, s.data.labels.length)
  return { ...s, data: { ...s.data, start, labels } }
}

export function setSeriesCount(s: ChartSettings, count: number): ChartSettings {
  const k = clamp(Math.round(count), 1, MAX_SERIES)
  const n = s.data.labels.length
  const cur = s.data.series
  const series =
    k <= cur.length
      ? cur.slice(0, k)
      : [
          ...cur,
          ...Array.from({ length: k - cur.length }, (_, i) => ({
            name: `Series ${cur.length + i + 1}`,
            color: "",
            visible: true,
            values: genValues(n, "trend"),
            group: "",
          })),
        ]
  return { ...s, data: { ...s.data, series } }
}

export function generateData(s: ChartSettings, mode: GenMode): ChartSettings {
  const n = s.data.labels.length
  return { ...s, data: { ...s.data, series: s.data.series.map((sr, j) => ({ ...sr, values: genValues(n, mode, j) })) } }
}

export function setValue(s: ChartSettings, j: number, i: number, v: number): ChartSettings {
  const series = s.data.series.map((sr, k) => (k === j ? { ...sr, values: sr.values.map((x, m) => (m === i ? v : x)) } : sr))
  return { ...s, data: { ...s.data, series } }
}

export function setLabel(s: ChartSettings, i: number, text: string): ChartSettings {
  return { ...s, data: { ...s.data, labels: s.data.labels.map((x, m) => (m === i ? text : x)) } }
}

export function setSeries(s: ChartSettings, j: number, patch: Partial<Omit<SeriesCfg, "values">>): ChartSettings {
  return { ...s, data: { ...s.data, series: s.data.series.map((sr, k) => (k === j ? { ...sr, ...patch } : sr)) } }
}

/** Immutable dotted-path setter, e.g. "yAxis.min". */
export function setPath<T>(obj: T, path: string, value: unknown): T {
  const [head, ...rest] = path.split(".")
  const o = obj as Record<string, unknown>
  if (rest.length === 0) return { ...o, [head]: value } as T
  return { ...o, [head]: setPath(o[head], rest.join("."), value) } as T
}

/** Series color with the chart-N fallback. */
export function seriesColor(sr: SeriesCfg | undefined, j: number): string {
  return sr?.color || `var(--chart-${(j % PALETTE_SIZE) + 1})`
}

/**
 * Grouped bars retain the existing CSV color rules.
 */
export function seriesColors(series: SeriesCfg[], csv?: ChartCsv): string[] {
  const matchNames = Boolean(csv?.mapping.group || csv?.mapping.split)
  const names = new Map<string, number>()
  const seen = new Map<string, number>()
  return series.map((sr) => {
    const k = seen.get(sr.group) ?? 0
    seen.set(sr.group, k + 1)
    if (matchNames && !names.has(sr.name)) names.set(sr.name, names.size)
    const index = names.get(sr.name) ?? k
    return sr.color || `var(--chart-${(index % PALETTE_SIZE) + 1})`
  })
}

/** Per-category palette used by pie and radial (categories cycle through the series colors). */
export function sliceColor(s: ChartSettings, i: number): string {
  const k = i % PALETTE_SIZE
  return seriesColor(s.data.series[k], k)
}

// ---------- stacked bars ----------

export function isStackedBar(kind: ChartKind, s: ChartSettings) {
  return kind === "bar" && s.bar.layout !== "grouped"
}

export function stackGroupLabel(sr: Pick<SeriesCfg, "name" | "stackGroupLabel">) {
  return sr.stackGroupLabel || sr.name.replace(/^Series (\d+)$/, "Group $1")
}

export function stackGroups(series: SeriesCfg[]) {
  const groups = new Map<string, SeriesCfg>()
  for (const sr of series) {
    if (!groups.has(sr.name)) groups.set(sr.name, sr)
  }
  return [...groups.values()]
}

export function splitColumns(series: SeriesCfg[]) {
  return [...new Set(series.map((sr) => sr.group))].map((name) => {
    const indices = series.flatMap((sr, i) => sr.group === name ? [i] : [])
    return { name, label: series[indices[0]].splitLabel || name, indices }
  })
}

export function setStackGroup(s: ChartSettings, name: string, patch: Partial<Pick<SeriesCfg, "stackGroupLabel" | "color" | "visible">>): ChartSettings {
  const series = s.data.series.map((sr) => sr.name === name ? { ...sr, ...patch } : sr)
  return { ...s, data: { ...s.data, series } }
}

export function setSplitLabel(s: ChartSettings, group: string, splitLabel: string): ChartSettings {
  const series = s.data.series.map((sr) => sr.group === group ? { ...sr, splitLabel } : sr)
  return { ...s, data: { ...s.data, series } }
}
