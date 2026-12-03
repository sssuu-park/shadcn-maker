import { useEffect, useState, type ReactNode } from "react"
import { ArrowDown, ArrowUp, ChevronsDown, ChevronsUp, Copy, RotateCcw, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { cssColorToHex, resolveColor } from "@/lib/color"
import { COLOR_TOKENS, SWATCH_TOKENS } from "@/lib/theme"
import { DEFAULT_PRESET, THEME_PRESETS } from "@/lib/theme-presets"
import { CANVAS_W, clampCanvasH, DEFAULT_CANVAS_H, FOLD_H, MAX_CANVAS_H, useDashboard, type ThemeMode, type WidgetInstance } from "@/store/dashboard"
import { WIDGET_MAP } from "@/widgets/registry"
import { str, type FieldSpec, type PropValue } from "@/widgets/types"

export function Inspector() {
  const selectedId = useDashboard((s) => s.selectedId)
  const widget = useDashboard((s) => s.widgets.find((w) => w.id === selectedId))
  if (!widget) return <ThemePanel />
  return <WidgetInspector widget={widget} />
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{children}</h3>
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
    <ScrollArea className="h-full">
      <div className="space-y-5 p-4">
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
          <div className="grid grid-cols-3 gap-1">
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
          <div className="grid grid-cols-2 gap-2">
            <NumberField label="X" value={widget.x} min={0} max={CANVAS_W} onChange={(v) => geo({ x: v }, "x")} />
            <NumberField label="Y" value={widget.y} min={0} max={canvasH} onChange={(v) => geo({ y: v }, "y")} />
            <NumberField label="W" value={widget.w} min={120} max={CANVAS_W} onChange={(v) => geo({ w: v }, "w")} />
            <NumberField label="H" value={widget.h} min={64} max={canvasH} onChange={(v) => geo({ h: v }, "h")} />
          </div>
        </section>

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
    </ScrollArea>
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

function defaultToken(key: string): string {
  if (key === "bg") return "var(--card)"
  if (key === "fg") return "var(--card-foreground)"
  if (key === "border") return "var(--border)"
  const m = /^c(\d)$/.exec(key)
  return m ? `var(--chart-${m[1]})` : "var(--foreground)"
}

function NumberField({ label, value, min, max, step = 1, onChange }: { label: string; value: number; min?: number; max?: number; step?: number; onChange: (v: number) => void }) {
  const [draft, setDraft] = useState(String(value))
  const [focused, setFocused] = useState(false)
  // While typing, keep the raw text: min/max clamping would otherwise rewrite "3" → "120" mid-entry.
  useEffect(() => {
    if (!focused) setDraft(String(value))
  }, [value, focused])
  return (
    <label className="grid gap-1 text-xs text-muted-foreground">
      {label}
      <Input
        type="number"
        value={draft}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          setDraft(e.target.value)
          const n = Number(e.target.value)
          if (e.target.value !== "" && Number.isFinite(n)) onChange(n)
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false)
          setDraft(String(value))
        }}
        className="h-8 text-foreground tabular-nums"
      />
    </label>
  )
}

function FieldControl({ spec, value, onChange }: { spec: FieldSpec; value: PropValue | undefined; onChange: (v: PropValue) => void }) {
  const id = `field-${spec.key}`
  if (spec.kind === "boolean") {
    return (
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor={id}>{spec.label}</Label>
        <Switch id={id} checked={value === true || value === "true"} onCheckedChange={(v) => onChange(v)} />
      </div>
    )
  }
  if (spec.kind === "select") {
    return (
      <div className="grid gap-1.5">
        <Label htmlFor={id}>{spec.label}</Label>
        <Select value={String(value ?? "")} onValueChange={(v) => onChange(v)}>
          <SelectTrigger id={id} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {spec.options?.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    )
  }
  if (spec.kind === "number") {
    return (
      <NumberField
        label={spec.label}
        value={Number(value ?? 0)}
        min={spec.min}
        max={spec.max}
        step={spec.step}
        onChange={(v) => onChange(spec.max !== undefined && spec.min !== undefined ? Math.min(spec.max, Math.max(spec.min, v)) : v)}
      />
    )
  }
  if (spec.kind === "textarea") {
    return (
      <div className="grid gap-1.5">
        <Label htmlFor={id}>{spec.label}</Label>
        <Textarea id={id} rows={4} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />
      </div>
    )
  }
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{spec.label}</Label>
      <Input id={id} value={String(value ?? "")} placeholder={spec.placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}

function ColorField({ label, value, fallbackToken, onChange }: { label: string; value: string; fallbackToken: string; onChange: (v: string) => void }) {
  // Resolved after commit: the artboard that holds the computed theme tokens may not exist during render.
  const theme = useDashboard((s) => s.theme)
  const [shown, setShown] = useState("#000000")
  useEffect(() => {
    setShown(value ? (cssColorToHex(value) ?? "#000000") : resolveColor(fallbackToken))
  }, [value, fallbackToken, theme])
  const isDefault = !value
  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between">
        <Label className="text-xs">{label}</Label>
        {!isDefault && (
          <Button size="xs" variant="ghost" onClick={() => onChange("")} aria-label={`Reset ${label}`}>
            <RotateCcw /> default
          </Button>
        )}
      </div>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} color`}
          value={shown}
          onChange={(e) => onChange(e.target.value)}
          className="size-8 shrink-0 cursor-pointer rounded-md border bg-transparent p-0.5"
        />
        <Input
          value={isDefault ? "" : /^#/.test(value) ? value : shown}
          placeholder={isDefault ? `theme (${shown})` : "#rrggbb"}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 font-mono text-xs"
          aria-label={`${label} hex`}
        />
      </div>
      <div className="flex flex-wrap gap-1">
        {SWATCH_TOKENS.map((t) => (
          <button
            key={t}
            type="button"
            title={`theme ${t}`}
            aria-label={`${label}: ${t}`}
            onClick={() => onChange(resolveColor(`var(--${t})`))}
            className="size-5 rounded border shadow-xs"
            style={{ background: `var(--${t})` }}
          />
        ))}
      </div>
    </div>
  )
}

function CanvasSection() {
  const canvasH = useDashboard((s) => s.canvasH)
  const setCanvasH = useDashboard((s) => s.setCanvasH)
  const growCanvas = useDashboard((s) => s.growCanvas)
  const fitCanvasToContent = useDashboard((s) => s.fitCanvasToContent)
  const presets = [DEFAULT_CANVAS_H, 1620, 2160, 3240]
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
  const setTheme = useDashboard((s) => s.setTheme)
  const setToken = useDashboard((s) => s.setToken)
  const applyPreset = useDashboard((s) => s.applyPreset)
  const reset = () => applyPreset(DEFAULT_PRESET)
  return (
    <ScrollArea className="h-full">
      <div className="space-y-5 p-4">
        <CanvasSection />
        <Separator />
        <div className="space-y-1">
          <div className="text-base font-semibold">Theme</div>
          <p className="text-xs text-muted-foreground">Nothing selected. Changes apply live to the artboard in the chosen mode.</p>
        </div>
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
                  {["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"].map((t) => (
                    <span key={t} className="size-2.5 rounded-full border" style={{ background: p.light[t] }} />
                  ))}
                </span>
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Presets set light and dark tokens. Editing a token below customizes it.</p>
        </section>
        <Tabs value={mode} onValueChange={(v) => setTheme(v as ThemeMode)}>
          <TabsList className="w-full">
            <TabsTrigger value="light" className="flex-1">Light</TabsTrigger>
            <TabsTrigger value="dark" className="flex-1">Dark</TabsTrigger>
          </TabsList>
        </Tabs>
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <SectionTitle>Tokens</SectionTitle>
            <Button size="xs" variant="ghost" onClick={reset}>
              <RotateCcw /> reset
            </Button>
          </div>
          {COLOR_TOKENS.map(({ token, label }) => (
            <ColorField
              key={token}
              label={label}
              value={overrides[token] ?? ""}
              fallbackToken={`var(--${token})`}
              onChange={(v) => setToken(token, v || null)}
            />
          ))}
          <div className="grid gap-1.5">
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
    </ScrollArea>
  )
}

