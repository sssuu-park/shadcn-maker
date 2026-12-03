import { BASIC_WIDGETS } from "@/widgets/basic"
import { CHART_WIDGETS } from "@/widgets/charts"
import { CATEGORIES, type CategoryId, type FieldSpec, type Props, type WidgetDef } from "@/widgets/types"

// Every widget gets frame colors. Empty string means "inherit the theme token".
const FRAME_FIELDS: FieldSpec[] = [
  { key: "bg", label: "Background", kind: "color" },
  { key: "fg", label: "Text color", kind: "color" },
  { key: "border", label: "Border color", kind: "color" },
]
const FRAME_DEFAULTS: Props = { bg: "", fg: "", border: "" }

// Chart series colors (c1..c5) are declared on the chart defs; frame colors are appended to all.
function finalize(d: WidgetDef): WidgetDef {
  return {
    ...d,
    defaults: { ...FRAME_DEFAULTS, ...d.defaults },
    fields: [...d.fields, ...FRAME_FIELDS],
  }
}

export const WIDGETS: WidgetDef[] = [...CHART_WIDGETS, ...BASIC_WIDGETS].map(finalize)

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
