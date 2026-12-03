import { ArrowDown, ArrowUp, ChevronsDown, ChevronsUp, Copy, RotateCcw, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { CHART_PALETTES, CHART_SWATCH_TOKENS, MATCH_THEME } from "@/lib/chart-palettes"
import { COLOR_TOKENS } from "@/lib/theme"
import { DEFAULT_PRESET, THEME_PRESETS } from "@/lib/theme-presets"
import { CANVAS_W, clampCanvasH, DEFAULT_CANVAS_H, FOLD_H, MAX_CANVAS_H, minWidgetHeight, useDashboard, type ThemeMode, type WidgetInstance } from "@/store/dashboard"
import { WIDGET_MAP } from "@/widgets/registry"
import { CELL_TYPES, COLUMN_ALIGNMENTS, columnKey, TABLE_BADGE_VARIANTS, type TableColumn } from "@/widgets/table-columns"
import { ChartInspector } from "@/components/editor/ChartInspector"
import { ColorField, defaultToken, FieldControl, NumberField, SectionTitle } from "@/components/editor/fields"
import { str, type PropValue } from "@/widgets/types"

export function Inspector() {
  const selectedId = useDashboard((s) => s.selectedId)
  const widget = useDashboard((s) => s.widgets.find((w) => w.id === selectedId))
  if (!widget) return <ThemePanel />
  return <WidgetInspector widget={widget} />
}

function WidgetInspector({ widget }: { widget: WidgetInstance }) {
  const def = WIDGET_MAP[widget.type]
  const set = useDashboard((s) => s.setProp)
  const geo = (g: Partial<Pick<WidgetInstance, "x" | "y" | "w" | "h">>, key: string) =>
    useDashboard.getState().setGeometry(widget.id, g, { key: `geo:${widget.id}:${key}` })

  const content = def.fields.filter((f) => f.kind !== "color" && f.group !== "appearance")
  const colors = def.fields.filter((f) => f.kind === "color")
  const appearance = def.fields.filter((f) => f.group === "appearance")
  const align = useDashboard((s) => s.align)
  const canvasH = useDashboard((s) => s.canvasH)

  return (
    <div className="h-full min-w-0 overflow-y-auto overflow-x-hidden">
      <div className="min-w-0 space-y-5 p-4">
        <div className="space-y-1">
          <div className="text-xs text-muted-foreground">Selected</div>
          <div className="text-base font-semibold">{def.label}</div>
          <div className="truncate text-xs text-muted-foreground">{widget.id}</div>
          <div className="flex flex-wrap gap-1 pt-2">
            <Button size="icon-sm" variant="outline" aria-label="Bring forward" title="Bring forward (])" onClick={() => useDashboard.getState().reorder(widget.id, "forward")}>
              <ArrowUp />
            </Button>
            <Button size="icon-sm" variant="outline" aria-label="Send backward" title="Send backward ([)" onClick={() => useDashboard.getState().reorder(widget.id, "backward")}>
              <ArrowDown />
            </Button>
            <Button size="icon-sm" variant="outline" aria-label="Bring to front" title="Bring to front" onClick={() => useDashboard.getState().reorder(widget.id, "front")}>
              <ChevronsUp />
            </Button>
            <Button size="icon-sm" variant="outline" aria-label="Send to back" title="Send to back" onClick={() => useDashboard.getState().reorder(widget.id, "back")}>
              <ChevronsDown />
            </Button>
            <Button size="icon-sm" variant="outline" aria-label="Duplicate" title="Duplicate (Ctrl/⌘+D)" onClick={() => useDashboard.getState().duplicate(widget.id)}>
              <Copy />
            </Button>
            <Button size="icon-sm" variant="destructive" aria-label="Delete" title="Delete (Del)" onClick={() => useDashboard.getState().removeSelected()}>
              <Trash2 />
            </Button>
          </div>
        </div>

        <Separator />

        <section className="space-y-3">
          <SectionTitle>Align to artboard</SectionTitle>
          <div className="grid min-w-0 grid-cols-3 gap-1">
            {(["left", "center-x", "right", "top", "center-y", "bottom"] as const).map((where) => (
              <Button key={where} size="sm" variant="outline" onClick={() => align(where)} aria-label={`Align ${where}`}>
                {ALIGN_LABEL[where]}
              </Button>
            ))}
          </div>
        </section>

        <Separator />

        <section className="space-y-3">
          <SectionTitle>Position &amp; size</SectionTitle>
          <div className="grid min-w-0 grid-cols-2 gap-2">
            <NumberField label="X" value={widget.x} min={0} max={CANVAS_W} onChange={(v) => geo({ x: v }, "x")} />
            <NumberField label="Y" value={widget.y} min={0} max={canvasH} onChange={(v) => geo({ y: v }, "y")} />
            <NumberField label="W" value={widget.w} min={120} max={CANVAS_W} onChange={(v) => geo({ w: v }, "w")} />
            <NumberField label="H" value={widget.h} min={minWidgetHeight(widget.type)} max={canvasH} onChange={(v) => geo({ h: v }, "h")} />
          </div>
        </section>

        {def.chart && widget.chart && (
          <>
            <Separator />
            <ChartInspector widget={widget} />
          </>
        )}

        {content.length > 0 && (
          <>
            <Separator />
            <section className="space-y-3">
              <SectionTitle>Content &amp; variants</SectionTitle>
              {content.map((f) => (
                <FieldControl key={f.key} spec={f} value={widget.props[f.key]} onChange={(v) => set(widget.id, f.key, v, { key: `prop:${widget.id}:${f.key}` })} />
              ))}
            </section>
          </>
        )}

        {def.columns && (
          <>
            <Separator />
            <ColumnsSection
              columns={def.columns(widget.props)}
              onChange={(key, value) => set(widget.id, key, value, { key: `prop:${widget.id}:${key}` })}
            />
          </>
        )}

        <Separator />
        <section className="space-y-3">
          <SectionTitle>Appearance</SectionTitle>
          {appearance.map((f) => (
            <FieldControl key={f.key} spec={f} value={widget.props[f.key]} onChange={(v) => set(widget.id, f.key, v, { key: `app:${widget.id}:${f.key}` })} />
          ))}
        </section>

        <Separator />
        <section className="space-y-3">
          <SectionTitle>Colors</SectionTitle>
          <p className="text-xs text-muted-foreground">Empty means the theme default. Swatches pick a theme color.</p>
          {colors.map((f) => (
            <ColorField
              key={f.key}
              label={f.label}
              value={str(widget.props, f.key)}
              fallbackToken={defaultToken(f.key)}
              onChange={(v) => set(widget.id, f.key, v, { key: `color:${widget.id}:${f.key}` })}
            />
          ))}
        </section>
      </div>
    </div>
  )
}

function ColumnsSection({ columns, onChange }: { columns: TableColumn[]; onChange: (key: string, value: PropValue) => void }) {
  return (
    <section className="min-w-0 space-y-3">
      <SectionTitle>Columns</SectionTitle>
      {columns.map((column, i) => {
        const header = columnKey(i, "header")
        const type = columnKey(i, "type")
        const alignment = columnKey(i, "alignment")
        const variant = columnKey(i, "badgeVariant")
        return (
          <fieldset key={i} className="w-full min-w-0 space-y-3 rounded-md border p-3">
            <legend className="px-1 text-xs font-medium">Column {i + 1}</legend>
            <FieldControl spec={{ key: header, label: "Header", kind: "text" }} value={column.header} onChange={(v) => onChange(header, v)} />
            <FieldControl spec={{ key: type, label: "Type", kind: "select", options: [...CELL_TYPES] }} value={column.type} onChange={(v) => onChange(type, v)} />
            <div className="min-w-0 space-y-1.5">
              <Label id={alignment}>Alignment</Label>
              <ToggleGroup
                type="single"
                size="sm"
                variant="outline"
                value={column.alignment}
                onValueChange={(v) => {
                  if (v || column.headerAlignment !== column.alignment) onChange(alignment, v || column.alignment)
                }}
                aria-labelledby={alignment}
                className="w-full min-w-0"
              >
                {COLUMN_ALIGNMENTS.map(({ value, label }) => (
                  <ToggleGroupItem key={value} value={value} className="min-w-0 flex-1 px-1 text-xs">{label}</ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
            {column.type === "badge" && (
              <FieldControl spec={{ key: variant, label: "Badge variant", kind: "select", options: [...TABLE_BADGE_VARIANTS] }} value={column.badgeVariant} onChange={(v) => onChange(variant, v)} />
            )}
          </fieldset>
        )
      })}
    </section>
  )
}

const ALIGN_LABEL: Record<string, string> = {
  left: "Left",
  "center-x": "Center",
  right: "Right",
  top: "Top",
  "center-y": "Middle",
  bottom: "Bottom",
}

function CanvasSection() {
  const canvasH = useDashboard((s) => s.canvasH)
  const setCanvasH = useDashboard((s) => s.setCanvasH)
  const growCanvas = useDashboard((s) => s.growCanvas)
  const fitCanvasToContent = useDashboard((s) => s.fitCanvasToContent)
  const presets = [DEFAULT_CANVAS_H, clampCanvasH(1620), 2160, 3240]
  return (
    <section className="space-y-3">
      <div className="space-y-1">
        <SectionTitle>Canvas</SectionTitle>
        <p className="text-xs text-muted-foreground">
          Width is fixed at 1920. Taller canvases scroll in the editor and in Present mode. Dashed lines mark each 1080px screen fold.
        </p>
      </div>
      <div className="grid grid-cols-[1fr_auto] items-end gap-2">
        <NumberField label="Height (px)" value={canvasH} min={FOLD_H} max={MAX_CANVAS_H} step={8} onChange={(v) => setCanvasH(clampCanvasH(v), { key: "canvas-h" })} />
        <span className="pb-2 text-xs text-muted-foreground tabular-nums">{canvasH / FOLD_H} fold{canvasH > FOLD_H ? "s" : ""}</span>
      </div>
      <div className="grid grid-cols-4 gap-1">
        {presets.map((h) => (
          <Button key={h} size="sm" variant={canvasH === h ? "default" : "outline"} onClick={() => setCanvasH(h)} aria-label={`Canvas height ${h}`}>
            {h}
          </Button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <Button size="sm" variant="outline" onClick={growCanvas} disabled={canvasH >= MAX_CANVAS_H}>
          + Add {FOLD_H}px
        </Button>
        <Button size="sm" variant="outline" onClick={fitCanvasToContent}>
          Fit to content
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">Drag the bottom edge of the artboard to resize (8px steps).</p>
    </section>
  )
}

function ThemePanel() {
  const mode = useDashboard((s) => s.theme.mode)
  const overrides = useDashboard((s) => s.theme.overrides[s.theme.mode])
  const chartPalette = useDashboard((s) => s.theme.chartPalette)
  const setChartPalette = useDashboard((s) => s.setChartPalette)
  const setTheme = useDashboard((s) => s.setTheme)
  const setToken = useDashboard((s) => s.setToken)
  const applyPreset = useDashboard((s) => s.applyPreset)
  const reset = () => applyPreset(DEFAULT_PRESET)
  return (
    <div className="h-full min-w-0 overflow-y-auto overflow-x-hidden">
      <div className="min-w-0 space-y-5 p-4">
        <CanvasSection />
        <Separator />
        <div className="space-y-1">
          <div className="text-base font-semibold">Theme</div>
          <p className="text-xs text-muted-foreground">Nothing selected. Changes apply live to the artboard in the chosen mode.</p>
        </div>
        <Tabs value={mode} onValueChange={(v) => setTheme(v as ThemeMode)}>
          <TabsList className="w-full">
            <TabsTrigger value="light" className="flex-1">Light</TabsTrigger>
            <TabsTrigger value="dark" className="flex-1">Dark</TabsTrigger>
          </TabsList>
        </Tabs>
        <section className="space-y-2" aria-labelledby="chart-palette-heading">
          <h3 id="chart-palette-heading" className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Chart palette</h3>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { id: MATCH_THEME, label: "Match theme", colors: CHART_SWATCH_TOKENS.map((token) => overrides[token] || `var(--${token})`) },
              ...CHART_PALETTES.map(({ id, label, ...colors }) => ({ id, label, colors: colors[mode].slice(0, 6) })),
            ].map(({ id, label, colors }) => (
              <button
                key={id}
                type="button"
                aria-pressed={chartPalette === id}
                onClick={() => setChartPalette(id)}
                className="grid gap-1.5 rounded-md border bg-card px-2 py-1.5 text-left text-xs font-medium hover:bg-accent focus-visible:outline-2 aria-pressed:border-primary aria-pressed:bg-accent"
              >
                {label}
                <span aria-hidden="true" className="grid grid-cols-6 gap-0.5">
                  {colors.map((color, i) => (
                    <span key={i} className="h-2.5 rounded-xs border" style={{ backgroundColor: color }} />
                  ))}
                </span>
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Applying a palette resets custom series colors</p>
        </section>
        <section className="space-y-2">
          <SectionTitle>Preset</SectionTitle>
          <div className="grid grid-cols-2 gap-1.5">
            {THEME_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-label={`Apply ${p.label} theme`}
                onClick={() => applyPreset(p.id)}
                className="flex items-center justify-between gap-2 rounded-md border bg-card px-2 py-1.5 text-left text-xs hover:bg-accent"
              >
                <span className="font-medium">{p.label}</span>
                <span className="flex gap-0.5">
                  {CHART_SWATCH_TOKENS.map((t) => (
                    <span key={t} className="size-2.5 rounded-full border" style={{ background: p.light[t] }} />
                  ))}
                </span>
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Presets set light and dark tokens. Editing a token below customizes it.</p>
        </section>
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <SectionTitle>Tokens</SectionTitle>
            <Button size="xs" variant="ghost" onClick={reset}>
              <RotateCcw /> reset
            </Button>
          </div>
          {COLOR_TOKENS.filter(({ token }) => chartPalette === MATCH_THEME || !CHART_SWATCH_TOKENS.includes(token)).map(({ token, label }) => (
            <ColorField
              key={token}
              label={label}
              value={overrides[token] ?? ""}
              fallbackToken={`var(--${token})`}
              onChange={(v) => setToken(token, v || null)}
            />
          ))}
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor="radius" className="text-xs">Radius</Label>
            <Input
              id="radius"
              value={overrides.radius ?? ""}
              placeholder="0.625rem"
              onChange={(e) => setToken("radius", e.target.value.trim() || null)}
              className="h-8 font-mono text-xs"
            />
          </div>
        </section>
      </div>
    </div>
  )
}

