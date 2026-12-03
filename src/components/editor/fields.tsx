import { useEffect, useState, type ReactNode } from "react"
import { RotateCcw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { cssColorToHex, resolveColor } from "@/lib/color"
import { SWATCH_TOKENS } from "@/lib/theme"
import { useDashboard } from "@/store/dashboard"
import { type FieldSpec, type PropValue } from "@/widgets/types"

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{children}</h3>
}

export function defaultToken(key: string): string {
  if (key === "bg") return "var(--card)"
  if (key === "fg") return "var(--card-foreground)"
  if (key === "border") return "var(--border)"
  const m = /^c(\d)$/.exec(key)
  return m ? `var(--chart-${m[1]})` : "var(--foreground)"
}

export function NumberField({ label, value, min, max, step = 1, onChange }: { label: string; value: number; min?: number; max?: number; step?: number; onChange: (v: number) => void }) {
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

export function FieldControl({ spec, value, onChange }: { spec: FieldSpec; value: PropValue | undefined; onChange: (v: PropValue) => void }) {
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
      <div className="grid min-w-0 gap-1.5">
        <Label htmlFor={id}>{spec.label}</Label>
        <Select value={String(value ?? "")} onValueChange={(v) => onChange(v)}>
          <SelectTrigger id={id} className="w-full min-w-0">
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
      <div className="grid min-w-0 gap-1.5">
        <Label htmlFor={id}>{spec.label}</Label>
        <Textarea id={id} rows={4} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />
      </div>
    )
  }
  return (
    <div className="grid min-w-0 gap-1.5">
      <Label htmlFor={id}>{spec.label}</Label>
      <Input id={id} value={String(value ?? "")} placeholder={spec.placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}

export function ColorField({ label, value, fallbackToken, swatches = SWATCH_TOKENS, onChange }: { label: string; value: string; fallbackToken: string; swatches?: readonly string[]; onChange: (v: string) => void }) {
  // Resolved after commit: the artboard that holds the computed theme tokens may not exist during render.
  const theme = useDashboard((s) => s.theme)
  const [shown, setShown] = useState("#000000")
  useEffect(() => {
    setShown(value ? (cssColorToHex(value) ?? "#000000") : resolveColor(fallbackToken))
  }, [value, fallbackToken, theme])
  const isDefault = !value
  return (
    <div className="grid min-w-0 gap-1.5">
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
        {swatches.map((t) => (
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

