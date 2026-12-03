import { useId, useMemo, useRef, useState } from "react"

import { applyCsv, guessMapping, mapCsv, numericColumns, parseCsv, serializeCsv, type CsvMapping } from "@/charts/csv"
import { isStackedBar, MAX_POINTS, MAX_SERIES, type ChartKind, type ChartSettings } from "@/charts/settings"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"

interface Option { value: string; label: string }
const none = { value: "", label: "(none)" }
const formats = [{ value: "wide", label: "Wide" }, { value: "long", label: "Long" }]

export function ChartCsvEditor({ chart, kind, onApply }: {
  chart: ChartSettings
  kind: ChartKind
  onApply: (update: (current: ChartSettings) => ChartSettings) => void
}) {
  const id = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const stackedBar = isStackedBar(kind, chart)
  const source = useMemo(() => chart.csv ?? serializeCsv(chart.data, kind, undefined, stackedBar), [chart.csv, chart.data, kind, stackedBar])
  const initialDraft = () => ({
    source,
    text: source.text,
    headers: JSON.stringify(parseCsv(source.text).data?.headers),
    mapping: source.mapping,
    fileError: "",
  })
  const [draft, setDraft] = useState(initialDraft)
  if (draft.source !== source) setDraft(initialDraft())

  const parsed = useMemo(() => parseCsv(draft.text), [draft.text])
  const table = parsed.data
  const headers = JSON.stringify(table?.headers)
  const mapping = table && headers !== draft.headers ? guessMapping(table, kind, stackedBar) : draft.mapping
  const polar = kind === "pie" || kind === "radial"
  const rings = kind === "pie" && chart.pie.rings
  const mapped = table ? mapCsv(table, mapping, kind, rings, stackedBar) : undefined
  const data = mapped?.data
  const error = draft.fileError || parsed.error || mapped?.error
  const options = table?.headers.map((header) => ({ value: header, label: header })) ?? []
  const numeric = table && stackedBar ? numericColumns(table) : undefined
  const long = !polar && mapping.format === "long"
  const update = (patch: Partial<CsvMapping>) => setDraft({ ...draft, headers, mapping: { ...mapping, ...patch } })
  const groupCount = new Set(data?.series.map((sr) => sr.group)).size
  const segments = new Set(data?.series.map((sr) => sr.name)).size
  const seriesSummary = stackedBar
    ? `${segments} stack ${segments === 1 ? "group" : "groups"}${data?.grouped ? ` · ${groupCount} ${groupCount === 1 ? "split" : "splits"}` : ""}`
    : groupCount > 1 && groupCount * segments === data?.series.length
      ? `${groupCount} groups × ${segments} series`
      : `${groupCount > 1 ? `${groupCount} groups · ` : ""}${data?.series.length} series`
  const limitLabel = stackedBar ? "stack segments across splits" : "series"

  const download = () => {
    const url = URL.createObjectURL(new Blob([draft.text], { type: "text/csv;charset=utf-8" }))
    const link = document.createElement("a")
    link.href = url
    link.download = "chart-data.csv"
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  return (
    <div className="min-w-0 space-y-3 rounded-md border bg-muted/25 p-2.5">
      <div className="grid min-w-0 gap-1.5">
        <Label htmlFor={id} className="text-sm font-semibold">Data (CSV)</Label>
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">Paste rows with headers from a spreadsheet, or upload a CSV.</p>
        <Textarea
          id={id}
          aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
          aria-invalid={Boolean(error)}
          value={draft.text}
          onChange={(e) => setDraft({ ...draft, text: e.target.value, fileError: "" })}
          className="h-28 w-full min-w-0 resize-y field-sizing-fixed font-mono text-xs md:text-xs"
          wrap="off"
          spellCheck={false}
        />
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Button type="button" size="xs" variant="outline" onClick={() => fileInput.current?.click()}>Upload .csv</Button>
        <input ref={fileInput} type="file" accept=".csv,.tsv,text/csv,text/tab-separated-values" className="hidden"
          onChange={async (e) => {
            const file = e.currentTarget.files?.[0]
            e.currentTarget.value = ""
            if (!file) return
            try {
              const text = await file.text()
              setDraft((current) => current === draft ? { ...current, text, fileError: "" } : current)
            } catch {
              setDraft((current) => current === draft ? { ...current, fileError: "Could not read the file." } : current)
            }
          }}
        />
        <Button type="button" size="xs" variant="outline" onClick={download}>Download CSV</Button>
        <Button type="button" size="xs" disabled={!data || Boolean(error)} onClick={() => {
          if (data) onApply((current) => applyCsv(current, kind, { text: draft.text, mapping }, data))
        }}>Apply</Button>
      </div>
      {error && <p id={`${id}-error`} role="alert" className="break-words text-xs text-destructive">{error}</p>}
      {table && (
        <>
          <div className="grid min-w-0 grid-cols-2 gap-2">
            {!polar && <MappingSelect label="Format" value={mapping.format} options={formats} onChange={(format) => {
              const guess = guessMapping(table, kind, stackedBar)
              update({ format: format === "long" ? "long" : "wide", series: mapping.series || guess.series, value: mapping.value || guess.value })
            }} />}
            <MappingSelect label={polar ? "Label column" : "X/category column"} value={mapping.x} options={options} onChange={(x) => {
              const columns = mapping.columns.filter((column) => column !== x)
              if (numericColumns(table).includes(mapping.x)) columns.push(mapping.x)
              update({ x, columns })
            }} />
            {long && <MappingSelect label={stackedBar ? "Stack group column" : "Series column"} value={mapping.series} options={options} onChange={(series) => update({ series })} />}
            {(long || polar) && <MappingSelect label="Value column" value={mapping.value} options={options} onChange={(value) => update({ value })} />}
            {long && kind === "bar" && <MappingSelect label={stackedBar ? "Split by column" : "Stack group column"} value={mapping.group} options={[none, ...options]} onChange={(group) => update({ group })} />}
            {!long && kind === "bar" && (
              <div className="col-span-2 grid min-w-0 gap-1.5">
                <Label htmlFor={`${id}-split`} className="text-xs">Split headers by</Label>
                <Input id={`${id}-split`} className="h-8 min-w-0" value={mapping.split} placeholder="e.g. / for Male/20s" onChange={(e) => update({ split: e.target.value })} />
              </div>
            )}
          </div>
          {!long && (!polar || rings) && (
            <fieldset className="min-w-0">
              <legend className="mb-1.5 text-xs font-medium">{rings ? "Additional ring columns" : stackedBar ? "Stack group columns" : "Series columns"}</legend>
              <div className="grid max-h-28 min-w-0 grid-cols-2 gap-x-2 gap-y-1.5 overflow-y-auto">
                {table.headers.filter((header) => header !== mapping.x && (!rings || header !== mapping.value) &&
                  (!numeric || numeric.includes(header) || mapping.columns.includes(header))).map((header) => (
                  <Label key={header} className="min-w-0 gap-1.5 text-xs" title={header}>
                    <Checkbox checked={mapping.columns.includes(header)} onCheckedChange={(checked) => update({
                      columns: checked ? [...mapping.columns, header] : mapping.columns.filter((column) => column !== header),
                    })} />
                    <span className="truncate">{header}</span>
                  </Label>
                ))}
              </div>
            </fieldset>
          )}
          <div aria-live="polite" className="space-y-1 text-xs">
            {data && <p>{data.labels.length} {data.labels.length === 1 ? "category" : "categories"} · {seriesSummary}</p>}
            {data && (data.categoryCount > MAX_POINTS || data.seriesCount > MAX_SERIES) && (
              <p className="text-amber-700 dark:text-amber-400">
                Found {data.categoryCount} categories and {data.seriesCount} {limitLabel}. Apply keeps up to {MAX_POINTS} categories and {MAX_SERIES} {limitLabel} in CSV order.
              </p>
            )}
          </div>
          <div className="max-w-full overflow-x-auto rounded-md border bg-background">
            <table aria-label="CSV preview" className="w-full text-left text-xs whitespace-nowrap">
              <thead><tr>{table.headers.map((header) => <th key={header} scope="col" className="px-2 py-1 font-medium">{header}</th>)}</tr></thead>
              <tbody>
                {table.rows.slice(0, 5).map(({ cells, line }) => (
                  <tr key={line} className="border-t">{cells.map((cell, index) => <td key={index} className="px-2 py-1">{cell}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

function MappingSelect({ label, value, options, onChange }: { label: string; value: string; options: Option[]; onChange: (value: string) => void }) {
  const id = useId()
  // Radix reserves an empty value for the placeholder. Prefix header values so they cannot collide with "(none)".
  const selected = options.some((option) => option.value === value) ? `:${value}` : ""
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <Label htmlFor={id} className="text-xs">{label}</Label>
      <Select value={selected} onValueChange={(next) => onChange(next.slice(1))}>
        <SelectTrigger id={id} className="h-8 w-full min-w-0"><SelectValue placeholder="Choose column" /></SelectTrigger>
        <SelectContent>
          {options.map((option) => <SelectItem key={option.value} value={`:${option.value}`}>{option.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  )
}
