import { isStackedBar, MAX_POINTS, MAX_SERIES, type ChartKind, type ChartSettings, type SeriesCfg } from "./settings"

export interface CsvMapping {
  format: "wide" | "long"
  x: string
  columns: string[]
  series: string // Segment column for stacked bars
  value: string
  group: string // Split-by column for stacked bars
  split: string
}

export interface ChartCsv {
  text: string
  mapping: CsvMapping
}

export interface CsvTable {
  headers: string[]
  headerLine: number
  rows: { cells: string[]; line: number }[]
}

type Result<T> = { data: T; error?: never } | { data?: never; error: string }
const delimiters = [",", "\t", ";"]
const errorAt = (line: number, column: number, message: string) => ({ error: `Row ${line}, column ${column}: ${message}` })

function detectDelimiter(text: string) {
  const counts = [0, 0, 0]
  let quoted = false
  for (const char of text) {
    if (char === '"') quoted = !quoted
    if (quoted) continue
    if (char === "\r" || char === "\n") break
    const i = delimiters.indexOf(char)
    if (i !== -1) counts[i]++
  }
  return delimiters[counts.indexOf(Math.max(...counts))]
}

export function parseCsv(raw: string): Result<CsvTable> {
  const text = raw.replace(/^\uFEFF/, "").replace(/^(?: *\r?\n)+/, "")
  const skipped = (raw.slice(0, raw.length - text.length).match(/\n/g) ?? []).length
  const delimiter = detectDelimiter(text)
  const rows: CsvTable["rows"] = []
  let line = 1 + skipped
  let column = 1
  let rowLine = line
  let cells: string[] = []
  let field = ""
  let state: "unquoted" | "quoted" | "closed" = "unquoted"
  const finishField = () => {
    cells.push(field)
    field = ""
    state = "unquoted"
  }
  const finishRow = () => {
    const blank = !cells.length && state === "unquoted" && !field.trim()
    finishField()
    if (!blank) rows.push({ cells, line: rowLine })
    cells = []
  }

  for (let i = 0; i < text.length; i++, column++) {
    const char = text[i]
    const newline = char === "\r" || char === "\n"
    if (state === "quoted") {
      if (char === '"' && text[i + 1] === '"') {
        field += '"'
        i++
        column++
      } else if (char === '"') {
        state = "closed"
      } else {
        field += char
        if (char === "\r" && text[i + 1] === "\n") field += text[++i]
        if (newline) { line++; column = 0 }
      }
    } else if (char === delimiter) {
      finishField()
    } else if (newline) {
      finishRow()
      if (char === "\r" && text[i + 1] === "\n") i++
      rowLine = ++line
      column = 0
    } else if (state === "closed") {
      if (char !== " ") return errorAt(line, column, "Unexpected character after closing quote.")
    } else if (char === '"') {
      if (field.trim()) return errorAt(line, column, "Unexpected quote in an unquoted field.")
      field = ""
      state = "quoted"
    } else {
      field += char
    }
  }
  if (state === "quoted") return errorAt(line, column, "Unclosed quoted field.")
  finishRow()

  const header = rows.shift()
  if (!header || header.cells.length < 2) return errorAt(1 + skipped, 1, "Enter a header row with at least two columns.")
  const headers = header.cells.map((cell) => cell.trim())
  for (const [i, name] of headers.entries()) {
    if (!name) return errorAt(header.line, i + 1, "Column header is empty.")
    if (headers.indexOf(name) !== i) return errorAt(header.line, i + 1, `Duplicate column header “${name}”.`)
  }
  for (const row of rows) {
    if (row.cells.length !== headers.length) return errorAt(row.line, Math.min(row.cells.length, headers.length) + 1, `Expected ${headers.length} columns, found ${row.cells.length}.`)
  }
  return { data: { headers, headerLine: header.line, rows } }
}

const numeric = (cell: string) => Boolean(cell.trim()) && Number.isFinite(Number(cell))

export function numericColumns({ headers, rows }: CsvTable) {
  return headers.filter((_, i) => rows.some(({ cells }) => numeric(cells[i])) && rows.every(({ cells }) => !cells[i].trim() || numeric(cells[i])))
}

export function guessMapping(table: CsvTable, kind: ChartKind, stackedBar: boolean): CsvMapping {
  const { headers } = table
  const named = (pattern: RegExp) => headers.find((header) => pattern.test(header)) ?? ""
  const numbers = numericColumns(table)
  const polar = kind === "pie" || kind === "radial"
  const stackGroup = stackedBar ? named(/^stack[ _-]?group$/i) : ""
  const series = polar ? "" : stackGroup || named(/^(series|segment|age|age[ _-]?band|metric)$/i)
  const group = stackedBar ? named(/^(split([ _-]?by)?|gender|group)$/i)
    : kind === "bar" ? named(/^(group|stack[ _-]?group|gender)$/i) : ""
  const valueHeader = named(/^(value|amount|count|sales|total)$/i)
  const x = named(/^(x|date|day|week|month|year|category|label|time|period)$/i)
    || headers.find((header) => !numbers.includes(header) && header !== series && header !== group && header !== valueHeader)
    || headers.find((header) => header !== series && header !== group && header !== valueHeader)
    || headers[0]
  const columns = numbers.filter((header) => header !== x)
  const value = valueHeader || columns.at(-1) || headers.find((header) => header !== x) || ""
  const long = Boolean(series && series !== x && value !== series && value !== x &&
    (!stackedBar || !numbers.includes(series) || (group && valueHeader)))
  return { format: long ? "long" : "wide", x, columns, series, value, group: long ? group : "", split: "" }
}

type CsvData = {
  labels: string[]
  series: Pick<SeriesCfg, "name" | "group" | "values">[]
  categoryCount: number
  seriesCount: number
  grouped: boolean
}

export function mapCsv({ headers, headerLine, rows }: CsvTable, mapping: CsvMapping, kind: ChartKind, rings: boolean, stackedBar: boolean): Result<CsvData> {
  const polar = kind === "pie" || kind === "radial"
  const long = !polar && mapping.format === "long"
  const x = headers.indexOf(mapping.x)
  const value = headers.indexOf(mapping.value)
  const segment = headers.indexOf(mapping.series)
  const group = kind === "bar" && long && mapping.group ? headers.indexOf(mapping.group) : -1
  const split = kind === "bar" && !long ? mapping.split : ""
  const columns = headers.flatMap((header, i) => i !== x && mapping.columns.includes(header) ? [i] : [])
  const values = polar ? [value, ...(rings ? columns.filter((i) => i !== value) : [])] : columns
  if (!rows.length) return { error: "Add at least one data row." }
  if (x < 0) return { error: "Choose an X or label column." }
  if (polar && (value < 0 || value === x)) return { error: "Choose a value column distinct from the label column." }
  if (long && (segment < 0 || value < 0 || (stackedBar && mapping.group && group < 0) ||
    new Set([x, segment, value, ...(group < 0 ? [] : [group])]).size !== (group < 0 ? 3 : 4))) {
    return { error: "Choose a different column for each field." }
  }
  if (!long && !values.length) return { error: stackedBar ? "Choose at least one numeric column." : "Choose at least one numeric series column." }

  const nameLabel = stackedBar ? "stack group" : "series"
  const labels: string[] = []
  const positions = new Map<string, number>()
  const series = new Map<string, CsvData["series"][number]>()
  const append = (name: string, groupName: string, index: number, number: number) => {
    const key = JSON.stringify([name, groupName])
    let current = series.get(key)
    if (!current) {
      current = { name, group: groupName, values: [] }
      series.set(key, current)
      if (series.size <= MAX_SERIES) retained.add(key)
    }
    if (index >= MAX_POINTS || !retained.has(key)) return true
    const sum = (current.values[index] ?? 0) + number
    current.values[index] = sum
    return Number.isFinite(sum)
  }
  const retained = new Set<string>()
  const wideSeries = values.map((i) => {
    const header = headers[i]
    const at = split ? header.indexOf(split) : -1
    return at < 0 ? { name: header, group: "" } : { name: header.slice(at + split.length).trim(), group: header.slice(0, at).trim() }
  })
  if (!long) {
    for (const [j, entry] of wideSeries.entries()) {
      if (!entry.name) return errorAt(headerLine, values[j] + 1, `Expected a ${nameLabel} name after the header separator.`)
    }
  }
  for (const { cells, line } of rows) {
    const label = cells[x]
    const index = long ? positions.get(label) ?? labels.length : labels.length
    if (index === labels.length) {
      labels.push(label)
      if (long) positions.set(label, index)
    }
    if (long) {
      const name = cells[segment]
      if (!name.trim()) return errorAt(line, segment + 1, `Expected a ${nameLabel} name.`)
      if (!numeric(cells[value])) return errorAt(line, value + 1, "Expected a finite number.")
      if (!append(name, cells[group] ?? "", index, Number(cells[value]))) return errorAt(line, value + 1, "The sum is too large.")
    } else {
      for (const [j, i] of values.entries()) {
        const cell = cells[i]
        if ((polar || cell.trim()) && !numeric(cell)) return errorAt(line, i + 1, "Expected a finite number.")
        const entry = wideSeries[j]
        if (!append(entry.name, entry.group, index, Number(cell))) return errorAt(line, i + 1, "The sum is too large.")
      }
    }
  }
  const keptLabels = labels.slice(0, MAX_POINTS)
  return { data: {
    labels: keptLabels,
    series: [...series.values()].slice(0, MAX_SERIES).map((entry) => ({
      ...entry,
      values: keptLabels.map((_, i) => entry.values[i] ?? 0),
    })),
    categoryCount: labels.length,
    seriesCount: series.size,
    grouped: group >= 0 || Boolean(split),
  } }
}

const quote = (value: string | number) => {
  const text = String(value)
  return /[",;\t\r\n]|^\s|\s$/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}
const stringify = (rows: (string | number)[][]) => rows.map((row) => row.map(quote).join(",")).join("\n")

export function serializeCsv(data: ChartSettings["data"], kind: ChartKind, longHeaders?: { x: string; group: string; series: string; value: string }, stackedBar = false): ChartCsv {
  const { labels, series } = data
  const polar = kind === "pie" || kind === "radial"
  const x = uniqueName(polar ? "label" : "category", new Set(series.map((sr) => sr.name.trim())))
  const grouped = kind === "bar" && series.some((sr) => sr.group)
  const names = new Set([x])
  const fallbackName = (i: number) => `${stackedBar ? "Group" : "Series"} ${i + 1}`
  if ((grouped || longHeaders) && new Set(labels).size === labels.length) {
    const headers = longHeaders && (!grouped || longHeaders.group)
      ? longHeaders
      : { x, group: stackedBar ? "split" : "group", series: stackedBar ? "stack group" : "series", value: "value" }
    const seen = new Map<string, Set<string>>()
    const segments = series.map((sr, i) => {
      const taken = seen.get(sr.group) ?? new Set<string>()
      seen.set(sr.group, taken)
      return uniqueName(sr.name || fallbackName(i), taken)
    })
    return {
      text: stringify([
        [headers.x, ...(headers.group ? [headers.group] : []), headers.series, headers.value],
        ...labels.flatMap((label, i) => series.map((sr, j) => [label, ...(headers.group ? [sr.group] : []), segments[j], sr.values[i]])),
      ]),
      mapping: { ...headers, format: "long", columns: [], split: "" },
    }
  }
  // Wide rows preserve repeated category labels from the grid.
  let split = grouped ? "/" : ""
  for (let i = 1; split && series.some(({ group, name }) => (group.trim() + split + name.trim()).indexOf(split) !== group.trim().length); i++) {
    split = `|${i}|`
  }
  const columns = series.map((sr, i) => {
    const name = sr.name.trim() || fallbackName(i)
    return uniqueName(split ? `${sr.group}${split}${name}` : name, names)
  })
  return {
    text: stringify([[x, ...columns], ...labels.map((label, i) => [label, ...series.map((sr) => sr.values[i])])]),
    mapping: { format: "wide", x, columns, value: columns[0] ?? "", series: "", group: "", split },
  }
}

function uniqueName(name: string, taken: Set<string>) {
  let candidate = name
  for (let i = 2; taken.has(candidate); i++) candidate = `${name} (${i})`
  taken.add(candidate)
  return candidate
}

export function applyCsv(settings: ChartSettings, kind: ChartKind, csv: ChartCsv, data: CsvData): ChartSettings {
  const previous = settings.data.series
  const bar = kind === "bar" && data.grouped && settings.bar.layout === "grouped" ? { ...settings.bar, layout: "stacked" as const } : settings.bar
  const stackedBar = isStackedBar(kind, { ...settings, bar })
  const series = data.series.map((entry) => {
    const exact = previous.find((sr) => sr.name === entry.name && sr.group === entry.group)
    const sameSegment = previous.find((sr) => sr.name === entry.name)
    const style = stackedBar ? sameSegment : exact
    const splitLabel = previous.find((sr) => sr.group === entry.group)?.splitLabel
    return {
      ...entry, color: style?.color ?? sameSegment?.color ?? "", visible: style?.visible ?? true,
      ...(sameSegment?.stackGroupLabel ? { stackGroupLabel: sameSegment.stackGroupLabel } : {}),
      ...(splitLabel ? { splitLabel } : {}),
    }
  })
  const sameLabels = settings.data.labels.length === data.labels.length && settings.data.labels.every((label, i) => label === data.labels[i])
  const unit = sameLabels ? settings.data.unit : "custom"
  const xAxis = unit === "custom" ? { ...settings.xAxis, format: "raw" } : settings.xAxis
  return { ...settings, csv, bar, xAxis, data: { ...settings.data, unit, labels: data.labels, series } }
}
