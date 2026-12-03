import { buildSettings } from "@/charts/settings"
import { WIDGET_MAP } from "@/widgets/registry"
import type { Props } from "@/widgets/types"
import type { WidgetInstance } from "@/store/dashboard"

export function makeWidget(
  type: string,
  geometry: { x: number; y: number; w?: number; h?: number },
  props: Props = {},
  id: string = uid(),
): WidgetInstance {
  const def = WIDGET_MAP[type]
  if (!def) throw new Error(`Unknown widget type: ${type}`)
  return {
    id,
    type,
    x: geometry.x,
    y: geometry.y,
    w: geometry.w ?? def.size.w,
    h: geometry.h ?? def.size.h,
    props: { ...def.defaults, ...props },
    ...(def.chart ? { chart: buildSettings(def.chart) } : {}),
  }
}

export function uid(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36)
}

// Sample dashboard shown on first visit (27" FHD artboard, 1920x1080 logical px).
export function createDefaultWidgets(): WidgetInstance[] {
  const kpi = (id: string, x: number, label: string, value: string, delta: string) =>
    makeWidget("stat-card", { x, y: 112 }, { label, value, delta }, id)
  return [
    makeWidget("heading", { x: 48, y: 24, w: 1000, h: 64 }, { text: "Operations Overview", level: "h2" }, "heading"),
    makeWidget("button", { x: 1672, y: 28, w: 200, h: 56 }, { text: "Export report", variant: "outline" }, "export"),
    kpi("kpi-1", 48, "Total revenue", "$45,231.89", "+20.1% from last month"),
    kpi("kpi-2", 512, "Subscriptions", "+2,350", "+180.1% from last month"),
    kpi("kpi-3", 976, "Sales", "+12,234", "+19% from last month"),
    kpi("kpi-4", 1440, "Active now", "+573", "+201 since last hour"),
    makeWidget("chart-area-interactive", { x: 48, y: 296, w: 1064, h: 400 }, {}, "area"),
    makeWidget("chart-bar-default", { x: 1128, y: 296, w: 744, h: 400 }, {}, "bar"),
    makeWidget("table", { x: 48, y: 728, w: 760, h: 312 }, {}, "table"),
    makeWidget("chart-pie-donut", { x: 824, y: 728, w: 520, h: 312 }, {}, "pie"),
    makeWidget("chart-radial-text", { x: 1360, y: 728, w: 512, h: 312 }, {}, "radial"),
  ]
}
