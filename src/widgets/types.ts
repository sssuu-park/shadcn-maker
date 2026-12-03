import type { ComponentType } from "react"
import type { LucideIcon } from "lucide-react"

import type { ChartPreset } from "@/charts/settings"
import type { TableColumn } from "@/widgets/table-columns"

export type PropValue = string | number | boolean
export type Props = Record<string, PropValue>

export type CategoryId = "charts" | "cards" | "data" | "controls" | "layout"

export const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: "charts", label: "Charts" },
  { id: "cards", label: "Cards / KPI" },
  { id: "data", label: "Data" },
  { id: "controls", label: "Inputs / Controls" },
  { id: "layout", label: "Layout / Typography" },
]

export type FieldKind = "text" | "textarea" | "number" | "boolean" | "select" | "color"

export interface FieldSpec {
  key: string
  label: string
  kind: FieldKind
  options?: { value: string; label: string }[]
  min?: number
  max?: number
  step?: number
  placeholder?: string
  /** "appearance" fields render in the Appearance section of the inspector. */
  group?: "appearance"
}

export interface WidgetDef {
  type: string
  label: string
  category: CategoryId
  description: string
  size: { w: number; h: number }
  /** Default props. Empty string on a text prop means "use the component's built-in copy". */
  defaults: Props
  /** Content and variant fields. Color fields are appended by the registry. */
  fields: FieldSpec[]
  /** Prop edited by double-clicking the widget on the artboard. */
  primaryText?: string
  icon?: LucideIcon
  /** Chart widgets: the preset the generic ChartBlock renders from. */
  chart?: ChartPreset
  /** Data columns shown in the Inspector, in CSV order. */
  columns?: (props: Props) => TableColumn[]
  component: ComponentType<Props>
}

export const str = (p: Props, key: string, fallback = ""): string => {
  const v = p[key]
  return v === undefined || v === "" ? fallback : String(v)
}

export const num = (p: Props, key: string, fallback = 0): number => {
  const n = Number(p[key])
  return p[key] === undefined || p[key] === "" || !Number.isFinite(n) ? fallback : n
}

export const bool = (p: Props, key: string): boolean => p[key] === true || p[key] === "true"

export const color = (p: Props, key: string): string => str(p, key)
