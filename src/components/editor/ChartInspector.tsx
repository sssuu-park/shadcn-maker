import { useEffect, useId, useState, type ReactNode } from "react"
import { ChevronDown, ChevronUp } from "lucide-react"

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Textarea } from "@/components/ui/textarea"
import {
  clamp,
  DATE_FORMATS,
  DATE_UNITS,
  formatLabel,
  generateData,
  generateStacks,
  MAX_POINTS,
  MAX_SERIES,
  MAX_STACK_GROUPS,
  maxSeriesPerGroup,
  MIN_POINTS,
  moveGroup,
  NUM_FORMATS,
  renameGroup,
  seriesColors,
  setCount,
  setLabel,
  setPath,
  setSeries,
  setSeriesCount,
  setStart,
  setUnit,
  setValue,
  stackColumns,
  TYPO_KEYS,
  TYPO_LABELS,
  type ChartSettings,
  type DateUnit,
  type GenMode,
} from "@/charts/settings"
import { ColorField, NumberField } from "@/components/editor/fields"
import { useDashboard, type WidgetInstance } from "@/store/dashboard"
import { WIDGET_MAP } from "@/widgets/registry"

type Opt = { value: string; label: string }

const BAR_LAYOUTS = [
  { value: "grouped", label: "Grouped" },
  { value: "stacked", label: "Stacked" },
  { value: "percent", label: "100%" },
] as const
const SHAPE_LAYOUTS = [
  { value: "overlap", label: "Overlap" },
  { value: "stacked", label: "Stacked" },
  { value: "percent", label: "100%" },
] as const

// Stacking control shown first in Layout. Stacked and 100% need at least two series to mean anything,
// so a single-series chart gets a hint with a one-click "Add series".
function LayoutPicker({ label, value, options, seriesCount, onChange, onAddSeries }: { label: string; value: string; options: readonly Opt[]; seriesCount: number; onChange: (v: string) => void; onAddSeries: () => void }) {
  const needsSeries = value !== options[0].value && seriesCount < 2
  return (
    <div className="grid gap-1.5">
      <Label className="text-xs">{label}</Label>
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        value={value}
        onValueChange={(v) => v && onChange(v)}
        aria-label={label}
        className="w-full"
      >
        {options.map((o) => (
          <ToggleGroupItem key={o.value} value={o.value} aria-label={o.label} className="flex-1">
            {o.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {needsSeries && (
        <div className="flex items-center justify-between gap-2 rounded-md border border-dashed bg-muted/40 px-2 py-1.5 text-xs text-muted-foreground">
          <span>Needs 2+ series to stack.</span>
          <Button size="sm" variant="secondary" className="h-6 px-2 text-xs" onClick={onAddSeries}>Add series</Button>
        </div>
      )}
    </div>
  )
}

// Chart settings editor. Sections are collapsible; only the controls that apply to the widget's kind are shown.
export function ChartInspector({ widget }: { widget: WidgetInstance }) {
  const [genMode, setGenMode] = useState<GenMode>("trend")
  const c = widget.chart
  const kind = WIDGET_MAP[widget.type]?.chart?.kind
  if (!c || !kind) return null
  const id = widget.id
  const apply = (fn: (cur: ChartSettings) => ChartSettings, key?: string) =>
    useDashboard.getState().patchChart(id, fn, key ? { key: `chart:${id}:${key}` } : undefined)
  const patch = (path: string, value: unknown) => apply((cur) => setPath(cur, path, value), path)

  const cartesian = kind === "area" || kind === "bar" || kind === "line"
  const polar = kind === "pie" || kind === "radial" || kind === "radar"
  const horizontal = kind === "bar" && c.bar.orientation === "horizontal"
  const isDate = c.data.unit !== "custom"
  const fmtOptions: Opt[] = isDate ? DATE_FORMATS : [{ value: "raw", label: "Raw text" }]
  const single = kind === "pie" || kind === "radial"
  const colors = seriesColors(c.data.series)
  const stackedBar = kind === "bar" && c.bar.layout !== "grouped"
  const groups = stackedBar ? stackColumns(c.data.series) : []
  const groupCount = Math.min(groups.length, MAX_STACK_GROUPS)
  const maxSlots = stackedBar ? maxSeriesPerGroup(groupCount) : MAX_SERIES
  const seriesPerGroup = Math.min(maxSlots, Math.max(1, ...groups.map((g) => g.indices.length)))
  const groupOptions = groups.map(({ name }, i) => ({ value: String(i), label: name || "Default group" }))
  const columns = stackedBar ? groups.flatMap((g) => g.indices) : Array.from({ length: single ? 1 : c.data.series.length }, (_, i) => i)

  return (
    <section className="space-y-2">
      <div className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Chart</div>
      <Accordion type="multiple" defaultValue={cartesian ? ["text", "data", "layout"] : ["text", "data"]} className="rounded-md border px-3">
        <Group value="text" title="Text">
          <Tx label="Title" value={c.title} onChange={(v) => patch("title", v)} />
          <Tx label="Description" value={c.description} onChange={(v) => patch("description", v)} />
          <Tx label="Footer (one line per row)" value={c.footer} multiline onChange={(v) => patch("footer", v)} />
          {(kind === "pie" || kind === "radial") && (
            <Tx label="Center text (empty = none)" value={kind === "pie" ? c.pie.centerText : c.radial.centerText} multiline onChange={(v) => patch(kind === "pie" ? "pie.centerText" : "radial.centerText", v)} />
          )}
        </Group>

        <Group value="data" title="Data">
          <CountField label={`Points (${MIN_POINTS}–${MAX_POINTS})`} value={c.data.labels.length} onCommit={(n) => apply((cur) => setCount(cur, n))} />
          <Sel
            label="X unit"
            value={c.data.unit}
            options={DATE_UNITS}
            onChange={(v) => apply((cur) => setUnit(cur, v as DateUnit))}
          />
          {isDate && (
            <div className="grid min-w-0 gap-1.5">
              <Label htmlFor={`start-${id}`} className="text-xs">Start date</Label>
              <Input id={`start-${id}`} type="date" value={c.data.start} onChange={(e) => e.target.value && apply((cur) => setStart(cur, e.target.value))} className="h-8" />
            </div>
          )}
          {stackedBar ? (
            <div className="grid min-w-0 grid-cols-2 gap-2">
              <CountField label="Stack groups" value={groupCount} min={1} max={MAX_STACK_GROUPS}
                onCommit={(n) => apply((cur) => generateStacks(cur, genMode, n, seriesPerGroup))} />
              <CountField label="Series per group" value={seriesPerGroup} min={1} max={maxSlots}
                onCommit={(n) => apply((cur) => generateStacks(cur, genMode, groupCount, n))} />
            </div>
          ) : (
            <Sel
              label="Series"
              value={String(c.data.series.length)}
              options={Array.from({ length: MAX_SERIES }, (_, i) => ({ value: String(i + 1), label: `${i + 1}` }))}
              onChange={(v) => apply((cur) => setSeriesCount(cur, Number(v)))}
            />
          )}
          <div className="grid min-w-0 gap-1.5">
            <Label className="text-xs">Generate values</Label>
            <div className="grid min-w-0 grid-cols-3 gap-1">
              {(["trend", "random", "seasonal"] as GenMode[]).map((mode) => (
                <Button key={mode} size="sm" variant={stackedBar && mode === genMode ? "secondary" : "outline"}
                  aria-pressed={stackedBar ? mode === genMode : undefined}
                  onClick={() => {
                    setGenMode(mode)
                    apply((cur) => stackedBar ? generateStacks(cur, mode, groupCount, seriesPerGroup) : generateData(cur, mode))
                  }}>
                  {mode[0].toUpperCase() + mode.slice(1)}
                </Button>
              ))}
            </div>
          </div>
          <div className="max-h-64 overflow-auto rounded-md border">
            <table className="w-full min-w-max text-xs">
              {stackedBar && <colgroup span={1} />}
              {groups.map(({ name, indices }) => <colgroup key={name} span={indices.length} />)}
              <thead className="sticky top-0 bg-background">
                {stackedBar && (
                  <tr className="text-left text-muted-foreground">
                    <th rowSpan={2} scope="col" className="px-2 py-1 font-medium">Point</th>
                    {groups.map(({ name, indices }) => (
                      <th key={name} colSpan={indices.length} scope="colgroup" className="border-b border-l px-2 py-1 font-medium">
                        {name || "Default group"}
                      </th>
                    ))}
                  </tr>
                )}
                <tr className="text-left text-muted-foreground">
                  {!stackedBar && <th scope="col" className="px-2 py-1 font-medium">{single ? "Slice" : "Point"}</th>}
                  {columns.map((j) => (
                    <th key={j} scope="col" className="px-2 py-1 font-medium">{c.data.series[j].name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {c.data.labels.map((label, i) => (
                  <tr key={i} className="border-t">
                    <td className="px-1 py-0.5">
                      {c.data.unit === "custom" ? (
                        <CellText value={label} onChange={(v) => apply((cur) => setLabel(cur, i, v), `label:${i}`)} />
                      ) : (
                        <span className="px-1 text-muted-foreground">{formatLabel(label, c.data.unit, "MMM d")}</span>
                      )}
                    </td>
                    {columns.map((j) => (
                      <td key={j} className="px-1 py-0.5">
                        <CellNumber value={c.data.series[j].values[i] ?? 0} onChange={(v) => apply((cur) => setValue(cur, j, i, v), `val:${j}:${i}`)} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {single && <p className="text-xs text-muted-foreground">{kind === "pie" ? "Pie" : "Radial"} uses the first series for slice or ring values.</p>}
        </Group>

        <Group value="series" title="Series">
          {c.data.series.map((sr, j) => (
            <div key={j} className="space-y-2 rounded-md border p-2">
              <Tx label={`Name ${j + 1}`} value={sr.name} onChange={(v) => apply((cur) => setSeries(cur, j, { name: v }), `sname:${j}`)} />
              <ColorField
                label="Color"
                value={sr.color}
                fallbackToken={colors[j]}
                onChange={(v) => apply((cur) => setSeries(cur, j, { color: v }), `scolor:${j}`)}
              />
              {stackedBar && (
                <Sel
                  label="Stack group"
                  value={String(groups.findIndex(({ name }) => name === sr.group))}
                  options={groupOptions}
                  onChange={(v) => apply((cur) => setSeries(cur, j, { group: groups[Number(v)].name }))}
                />
              )}
              <div className="flex items-center justify-between">
                <Label className="text-xs">Visible</Label>
                <Switch checked={sr.visible} onCheckedChange={(v) => apply((cur) => setSeries(cur, j, { visible: v }))} aria-label={`Series ${j + 1} visible`} />
              </div>
            </div>
          ))}
        </Group>

        {stackedBar && (
          <Group value="stacks" title="Stack groups">
            <Sw label="Group name above each stack" checked={c.bar.groupLabels} onChange={(v) => patch("bar.groupLabels", v)} />
            <div className="space-y-1.5">
              {groups.map(({ name: g }, k) => (
                <div key={g} className="flex items-center gap-1">
                  <CommitText label={`Group ${k + 1} name`} value={g} placeholder="Default group" onCommit={(v) => apply((cur) => renameGroup(cur, g, v))} />
                  <Button size="icon" variant="ghost" className="size-7 shrink-0" aria-label={`Move ${g || "default group"} up`} disabled={k === 0} onClick={() => apply((cur) => moveGroup(cur, g, -1))}>
                    <ChevronUp />
                  </Button>
                  <Button size="icon" variant="ghost" className="size-7 shrink-0" aria-label={`Move ${g || "default group"} down`} disabled={k === groups.length - 1} onClick={() => apply((cur) => moveGroup(cur, g, 1))}>
                    <ChevronDown />
                  </Button>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">Series in the same group stack together. Groups sit side by side in Stacked and 100% layouts. Colors repeat by position inside each group, so matching series share a color.</p>
          </Group>
        )}

        {cartesian && (
          <>
            <Group value="x" title={horizontal ? "X axis (categories)" : "X axis"}>
              <Sw label="Show axis" checked={c.xAxis.show} onChange={(v) => patch("xAxis.show", v)} />
              <Tx label="Axis title" value={c.xAxis.title} onChange={(v) => patch("xAxis.title", v)} />
              <Sel label="Tick format" value={c.xAxis.format} options={fmtOptions} onChange={(v) => patch("xAxis.format", v)} />
              <Sel label="Tick interval" value={String(c.xAxis.interval)} options={[0, 2, 3, 4, 6, 8, 10].map((n) => ({ value: String(n), label: n === 0 ? "Auto" : `Every ${n}` }))} onChange={(v) => patch("xAxis.interval", Number(v))} />
              <Sel label="Tick rotation" value={String(c.xAxis.rotation)} options={[{ value: "0", label: "0°" }, { value: "-45", label: "-45°" }, { value: "-90", label: "-90°" }]} onChange={(v) => patch("xAxis.rotation", Number(v))} />
              <Sw label="Tick lines" checked={c.xAxis.tickLine} onChange={(v) => patch("xAxis.tickLine", v)} />
              <Sw label="Axis line" checked={c.xAxis.axisLine} onChange={(v) => patch("xAxis.axisLine", v)} />
            </Group>
            <Group value="y" title={horizontal ? "Y axis (values)" : "Y axis"}>
              <Sw label="Show axis" checked={c.yAxis.show} onChange={(v) => patch("yAxis.show", v)} />
              <Tx label="Axis title" value={c.yAxis.title} onChange={(v) => patch("yAxis.title", v)} />
              <NullNumber label="Min (empty = auto)" value={c.yAxis.min} onChange={(v) => patch("yAxis.min", v)} />
              <NullNumber label="Max (empty = auto)" value={c.yAxis.max} onChange={(v) => patch("yAxis.max", v)} />
              <NumRow label="Tick count (0 = auto)" value={c.yAxis.ticks} min={0} max={12} onChange={(v) => patch("yAxis.ticks", v)} />
              <Sel label="Number format" value={c.yAxis.format} options={NUM_FORMATS} onChange={(v) => patch("yAxis.format", v)} />
              <div className="grid min-w-0 grid-cols-2 gap-2">
                <Tx label="Prefix" value={c.yAxis.prefix} onChange={(v) => patch("yAxis.prefix", v)} />
                <Tx label="Suffix" value={c.yAxis.suffix} onChange={(v) => patch("yAxis.suffix", v)} />
              </div>
              <Sel label="Position" value={c.yAxis.position} options={[{ value: "left", label: "Left" }, { value: "right", label: "Right" }]} onChange={(v) => patch("yAxis.position", v)} />
            </Group>
          </>
        )}

        <Group value="layout" title="Layout & style">
          {cartesian && (
            <LayoutPicker
              label={kind === "bar" ? "Bar layout" : "Series layout"}
              value={kind === "bar" ? c.bar.layout : c.shape.layout}
              options={kind === "bar" ? BAR_LAYOUTS : SHAPE_LAYOUTS}
              seriesCount={c.data.series.length}
              onChange={(v) => patch(kind === "bar" ? "bar.layout" : "shape.layout", v)}
              onAddSeries={() => apply((cur) => stackedBar ? generateStacks(cur, genMode, 1, 2) : setSeriesCount(cur, 2))}
            />
          )}
          {kind === "bar" && c.bar.layout !== "grouped" && groups.length > 1 && (
            <p className="rounded-md border border-dashed bg-muted/40 px-2 py-1.5 text-xs text-muted-foreground">
              {groups.length} stack groups: each group stacks separately and the groups sit side by side per category.
            </p>
          )}
          {kind === "bar" && (
            <div className="space-y-3 rounded-md border p-2">
              <Sw label="Value labels" checked={c.valueLabels.show} onChange={(v) => patch("valueLabels.show", v)} />
              {c.valueLabels.show && c.bar.layout === "grouped" && (
                <Sel label="Value label position" value={c.valueLabels.position} options={[{ value: "top", label: "Outside end" }, { value: "inside", label: "Inside end" }]} onChange={(v) => patch("valueLabels.position", v)} />
              )}
              {c.valueLabels.show && c.bar.layout === "stacked" && (
                <Sw label="Stack total label" checked={c.valueLabels.total} onChange={(v) => patch("valueLabels.total", v)} />
              )}
              {c.valueLabels.show && c.bar.layout === "percent" && (
                <Sw label="Show share (%) instead of value" checked={c.valueLabels.percent} onChange={(v) => patch("valueLabels.percent", v)} />
              )}
              {c.valueLabels.show && c.bar.layout !== "grouped" && (
                <p className="text-xs text-muted-foreground">Segment labels are centered in each segment and hidden when a segment is too small.</p>
              )}
            </div>
          )}
          {kind === "bar" && (
            <>
              <Sel label="Orientation" value={c.bar.orientation} options={[{ value: "vertical", label: "Vertical" }, { value: "horizontal", label: "Horizontal" }]} onChange={(v) => patch("bar.orientation", v)} />
              <NumRow label="Bar radius px" value={c.bar.radius} min={0} max={24} onChange={(v) => patch("bar.radius", v)} />
              <NumRow label="Category gap %" value={c.bar.categoryGap} min={0} max={90} onChange={(v) => patch("bar.categoryGap", v)} />
              <NumRow label="Gap between bars px" value={c.bar.barGap} min={0} max={30} onChange={(v) => patch("bar.barGap", v)} />
              <Tx label="Negative value color (empty = off)" value={c.bar.negativeColor} onChange={(v) => patch("bar.negativeColor", v)} />
            </>
          )}
          {(kind === "area" || kind === "line") && (
            <>
              <Sel label="Curve" value={c.shape.curve} options={[{ value: "monotone", label: "Monotone" }, { value: "natural", label: "Natural" }, { value: "linear", label: "Linear" }, { value: "step", label: "Step" }]} onChange={(v) => patch("shape.curve", v)} />
              <NumRow label="Stroke width px" value={c.shape.strokeWidth} min={1} max={8} onChange={(v) => patch("shape.strokeWidth", v)} />
              <Sw label="Dots" checked={c.shape.dots} onChange={(v) => patch("shape.dots", v)} />
              <NumRow label="Dot size px" value={c.shape.dotSize} min={1} max={12} onChange={(v) => patch("shape.dotSize", v)} />
              {kind === "area" && (
                <>
                  <NumRow label="Fill opacity (0–1)" value={c.shape.fillOpacity} min={0} max={1} step={0.05} onChange={(v) => patch("shape.fillOpacity", v)} />
                  <Sw label="Gradient fill" checked={c.shape.gradient} onChange={(v) => patch("shape.gradient", v)} />
                </>
              )}
            </>
          )}
          {kind === "pie" && (
            <>
              <NumRow label="Inner radius % (donut)" value={c.pie.innerRadius} min={0} max={90} onChange={(v) => patch("pie.innerRadius", v)} />
              <Sw label="Rings (one per series)" checked={c.pie.rings} onChange={(v) => patch("pie.rings", v)} />
            </>
          )}
          {kind === "radar" && (
            <>
              <Sel label="Grid shape" value={c.radar.grid} options={[{ value: "polygon", label: "Polygon" }, { value: "circle", label: "Circle" }]} onChange={(v) => patch("radar.grid", v)} />
              <Sw label="Dots" checked={c.radar.dots} onChange={(v) => patch("radar.dots", v)} />
              <NumRow label="Fill opacity (0–1)" value={c.radar.fillOpacity} min={0} max={1} step={0.05} onChange={(v) => patch("radar.fillOpacity", v)} />
            </>
          )}
          {kind === "radial" && (
            <>
              <NumRow label="Start angle°" value={c.radial.startAngle} min={-360} max={360} onChange={(v) => patch("radial.startAngle", v)} />
              <NumRow label="End angle°" value={c.radial.endAngle} min={-360} max={360} onChange={(v) => patch("radial.endAngle", v)} />
              <NumRow label="Inner radius %" value={c.radial.innerRadius} min={0} max={90} onChange={(v) => patch("radial.innerRadius", v)} />
              <NumRow label="Corner radius px" value={c.radial.cornerRadius} min={0} max={30} onChange={(v) => patch("radial.cornerRadius", v)} />
            </>
          )}
          {cartesian && (
            <>
              <Sw label="Horizontal gridlines" checked={c.grid.horizontal} onChange={(v) => patch("grid.horizontal", v)} />
              <Sw label="Vertical gridlines" checked={c.grid.vertical} onChange={(v) => patch("grid.vertical", v)} />
            </>
          )}
          {polar && kind !== "pie" && kind !== "radial" && <p className="text-xs text-muted-foreground">Radar axes use the X axis labels; the radius uses the Y axis.</p>}
        </Group>

        <Group value="labels" title="Labels & legend">
          {(kind === "area" || kind === "line" || kind === "pie") && <Sw label={kind === "pie" ? "Slice labels" : "Value labels"} checked={kind === "pie" ? c.pie.labels : c.valueLabels.show} onChange={(v) => patch(kind === "pie" ? "pie.labels" : "valueLabels.show", v)} />}
          {(kind === "area" || kind === "line") && c.valueLabels.show && (
            <Sel label="Value label position" value={c.valueLabels.position} options={[{ value: "top", label: "Outside" }, { value: "inside", label: "Inside" }]} onChange={(v) => patch("valueLabels.position", v)} />
          )}
          {kind !== "radial" && <Sw label="Legend" checked={c.legend.show} onChange={(v) => patch("legend.show", v)} />}
          {kind !== "radial" && c.legend.show && (
            <Sel label="Legend position" value={c.legend.position} options={[{ value: "top", label: "Top" }, { value: "bottom", label: "Bottom" }]} onChange={(v) => patch("legend.position", v)} />
          )}
          <Sel label="Tooltip indicator" value={c.tooltip.indicator} options={[{ value: "dot", label: "Dot" }, { value: "line", label: "Line" }, { value: "none", label: "None" }]} onChange={(v) => patch("tooltip.indicator", v)} />
          <Sw label="Hide tooltip label" checked={c.tooltip.hideLabel} onChange={(v) => patch("tooltip.hideLabel", v)} />
          {cartesian && <Sw label="Tooltip total" checked={c.tooltip.total} onChange={(v) => patch("tooltip.total", v)} />}
        </Group>

        <Group value="typography" title="Typography">
          {TYPO_KEYS.map((k) => {
            const t = c.typography[k]
            return (
              <div key={k} className="space-y-2 rounded-md border p-2">
                <div className="text-xs font-medium">{TYPO_LABELS[k]}</div>
                <div className="grid min-w-0 grid-cols-2 gap-2">
                  <NumRow label="Size px" value={t.size} min={8} max={48} onChange={(v) => patch(`typography.${k}.size`, v)} />
                  <Sel label="Weight" value={String(t.weight)} options={[300, 400, 500, 600, 700].map((w) => ({ value: String(w), label: String(w) }))} onChange={(v) => patch(`typography.${k}.weight`, Number(v))} />
                </div>
                <ColorField label="Color" value={t.color} fallbackToken="var(--foreground)" onChange={(v) => patch(`typography.${k}.color`, v)} />
              </div>
            )
          })}
        </Group>
      </Accordion>
    </section>
  )
}

// Apply group labels on blur or Enter, since renaming changes the group key.
function CommitText({ label, value, placeholder, onCommit }: { label: string; value: string; placeholder: string; onCommit: (v: string) => void }) {
  const id = useId()
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  const commit = () => {
    if (draft !== value) onCommit(draft)
    setDraft(value)
  }
  return (
    <div className="grid min-w-0 flex-1 gap-1.5">
      <Label htmlFor={id} className="sr-only">{label}</Label>
      <Input
        id={id}
        value={draft}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
        className="h-8"
      />
    </div>
  )
}

function Group({ value, title, children }: { value: string; title: string; children: ReactNode }) {
  return (
    <AccordionItem value={value}>
      <AccordionTrigger className="py-2.5 text-sm">{title}</AccordionTrigger>
      <AccordionContent className="space-y-3 pb-3">{children}</AccordionContent>
    </AccordionItem>
  )
}

function Sw({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId()
  return (
    <div className="flex items-center justify-between gap-3">
      <Label htmlFor={id} className="text-xs">{label}</Label>
      <Switch id={id} checked={checked} onCheckedChange={(v) => onChange(v)} />
    </div>
  )
}

function Tx({ label, value, multiline, onChange }: { label: string; value: string; multiline?: boolean; onChange: (v: string) => void }) {
  const id = useId()
  return (
    <div className="grid min-w-0 gap-1.5">
      <Label htmlFor={id} className="text-xs">{label}</Label>
      {multiline ? (
        <Textarea id={id} rows={2} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} className="h-8" />
      )}
    </div>
  )
}

function Sel({ label, value, options, onChange }: { label: string; value: string; options: readonly Opt[] | Opt[]; onChange: (v: string) => void }) {
  const id = useId()
  return (
    <div className="grid min-w-0 gap-1.5">
      <Label htmlFor={id} className="text-xs">{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="h-8 w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function NumRow({ label, value, min, max, step = 1, onChange }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void }) {
  return <NumberField label={label} value={value} min={min} max={max} step={step} onChange={(v) => onChange(clamp(v, min, max))} />
}

// Empty or "auto" means null (automatic domain/ticks).
function NullNumber({ label, value, onChange }: { label: string; value: number | null; onChange: (v: number | null) => void }) {
  const id = useId()
  const [draft, setDraft] = useState(value === null ? "" : String(value))
  useEffect(() => setDraft(value === null ? "" : String(value)), [value])
  return (
    <div className="grid min-w-0 gap-1.5">
      <Label htmlFor={id} className="text-xs">{label}</Label>
      <Input
        id={id}
        value={draft}
        placeholder="auto"
        onChange={(e) => {
          const t = e.target.value.trim()
          setDraft(e.target.value)
          if (t === "" || t === "auto") onChange(null)
          else if (Number.isFinite(Number(t))) onChange(Number(t))
        }}
        className="h-8 tabular-nums"
      />
    </div>
  )
}

// Commit on blur or Enter so intermediate digits don't resize the data.
function CountField({ label, value, min = MIN_POINTS, max = MAX_POINTS, onCommit }: { label: string; value: number; min?: number; max?: number; onCommit: (n: number) => void }) {
  const id = useId()
  const [draft, setDraft] = useState(String(value))
  useEffect(() => setDraft(String(value)), [value])
  const commit = () => {
    const n = draft !== "" && Number.isFinite(Number(draft)) ? clamp(Math.round(Number(draft)), min, max) : value
    if (n !== value) onCommit(n)
    setDraft(String(n))
  }
  return (
    <div className="grid min-w-0 gap-1.5">
      <Label htmlFor={id} className="text-xs">{label}</Label>
      <Input
        id={id}
        type="number"
        min={min}
        max={max}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
        className="h-8 tabular-nums"
      />
    </div>
  )
}

function CellNumber({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [draft, setDraft] = useState(String(value))
  useEffect(() => setDraft(String(value)), [value])
  return (
    <Input
      type="number"
      aria-label="Value"
      value={draft}
      onChange={(e) => {
        setDraft(e.target.value)
        const n = Number(e.target.value)
        if (e.target.value !== "" && Number.isFinite(n)) onChange(n)
      }}
      onBlur={() => setDraft(String(value))}
      className="h-7 w-16 min-w-0 px-2 text-xs tabular-nums"
    />
  )
}

function CellText({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <Input aria-label="Point label" value={value} onChange={(e) => onChange(e.target.value)} className="h-7 w-24 min-w-0 px-2 text-xs" />
}
