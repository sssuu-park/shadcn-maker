import { CHART_PRESETS } from "@/charts/presets"
import type { WidgetDef } from "@/widgets/types"

// Chart widgets are presets for the generic ChartBlock (src/charts/ChartBlock.tsx). The canvas renders them
// from `def.chart` and the instance's `chart` settings, so `component` is never mounted.
const NO_COMPONENT = () => null

export const CHART_WIDGETS: WidgetDef[] = CHART_PRESETS.map((p) => ({
  type: p.id,
  label: p.label,
  category: "charts",
  description: p.description,
  size: p.size,
  defaults: {},
  fields: [],
  chart: p,
  component: NO_COMPONENT,
}))
