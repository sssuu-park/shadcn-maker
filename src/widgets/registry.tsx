import { BASIC_WIDGETS } from "@/widgets/basic"
import { CHART_WIDGETS } from "@/widgets/charts"
import { MORE_WIDGETS } from "@/widgets/more"
import { Bell, ChartArea, ChartColumn, ChartLine, ChartPie, Gauge, LayoutGrid, MessageSquare, MousePointerClick, Radar, Rows3, Sparkles, SquareMousePointer, TextCursorInput, Type } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { CATEGORIES, type CategoryId, type FieldSpec, type Props, type WidgetDef } from "@/widgets/types"

// Appearance fields are shared by every widget: opacity, corner radius, inner padding, shadow.
const APPEARANCE_FIELDS: FieldSpec[] = [
  { key: "opacity", label: "Opacity %", kind: "number", min: 0, max: 100, step: 5, group: "appearance" },
  { key: "radius", label: "Corner radius px", kind: "number", min: 0, max: 48, step: 1, group: "appearance" },
  { key: "padding", label: "Padding px", kind: "number", min: 0, max: 96, step: 4, group: "appearance" },
  {
    key: "shadow",
    label: "Shadow",
    kind: "select",
    group: "appearance",
    options: ["none", "xs", "sm", "md", "lg", "xl"].map((v) => ({ value: v, label: v })),
  },
]
// Every widget gets frame colors. Empty string means "inherit the theme token".
const FRAME_FIELDS: FieldSpec[] = [
  { key: "bg", label: "Background", kind: "color" },
  { key: "fg", label: "Text color", kind: "color" },
  { key: "border", label: "Border color", kind: "color" },
]
const APPEARANCE_DEFAULTS: Props = { opacity: 100, radius: 12, padding: 0, shadow: "none" }
const FRAME_DEFAULTS: Props = { bg: "", fg: "", border: "", ...APPEARANCE_DEFAULTS }

const ICON_BY_PREFIX: [string, LucideIcon][] = [
  ["chart-area", ChartArea],
  ["chart-bar", ChartColumn],
  ["chart-line", ChartLine],
  ["chart-pie", ChartPie],
  ["chart-radar", Radar],
  ["chart-radial", Gauge],
  ["chart-tooltip", MessageSquare],
]
const ICON_BY_CATEGORY: Record<CategoryId, LucideIcon> = {
  charts: ChartArea,
  cards: LayoutGrid,
  data: Rows3,
  controls: SquareMousePointer,
  layout: Type,
}
const ICON_BY_TYPE: Record<string, LucideIcon> = {
  button: MousePointerClick,
  input: TextCursorInput,
  textarea: TextCursorInput,
  "input-group": TextCursorInput,
  field: TextCursorInput,
  item: Bell,
  carousel: Sparkles,
}

// Chart series colors live in each chart's settings (src/charts/settings.ts); frame colors are appended to all.
function finalize(d: WidgetDef): WidgetDef {
  const icon = ICON_BY_TYPE[d.type] ?? ICON_BY_PREFIX.find(([p]) => d.type.startsWith(p))?.[1] ?? ICON_BY_CATEGORY[d.category]
  return {
    ...d,
    icon,
    defaults: { ...FRAME_DEFAULTS, ...d.defaults },
    fields: [...d.fields, ...FRAME_FIELDS, ...APPEARANCE_FIELDS],
  }
}

export const WIDGETS: WidgetDef[] = [...CHART_WIDGETS, ...BASIC_WIDGETS, ...MORE_WIDGETS].map(finalize)

export const WIDGET_MAP: Record<string, WidgetDef> = Object.fromEntries(WIDGETS.map((w) => [w.type, w]))

export function widgetsByCategory(query: string): { id: CategoryId; label: string; items: WidgetDef[] }[] {
  const q = query.trim().toLowerCase()
  return CATEGORIES.map((c) => ({
    ...c,
    items: WIDGETS.filter(
      (w) =>
        w.category === c.id &&
        (!q || w.label.toLowerCase().includes(q) || w.type.includes(q) || w.description.toLowerCase().includes(q)),
    ),
  })).filter((g) => g.items.length > 0)
}
