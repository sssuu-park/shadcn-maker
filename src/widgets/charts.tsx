import type { ComponentType, ReactElement } from "react"

import { ChartAreaDefault } from "@/components/chart-area-default"
import { ChartAreaGradient } from "@/components/chart-area-gradient"
import { ChartAreaInteractive } from "@/components/chart-area-interactive"
import { ChartAreaStacked } from "@/components/chart-area-stacked"
import { ChartAreaStep } from "@/components/chart-area-step"
import { ChartBarDefault } from "@/components/chart-bar-default"
import { ChartBarHorizontal } from "@/components/chart-bar-horizontal"
import { ChartBarLabel } from "@/components/chart-bar-label"
import { ChartBarStacked } from "@/components/chart-bar-stacked"
import { ChartLineDefault } from "@/components/chart-line-default"
import { ChartLineDots } from "@/components/chart-line-dots"
import { ChartLineMultiple } from "@/components/chart-line-multiple"
import { ChartLineStep } from "@/components/chart-line-step"
import { ChartPieDonut } from "@/components/chart-pie-donut"
import { ChartPieInteractive } from "@/components/chart-pie-interactive"
import { ChartPieLabel } from "@/components/chart-pie-label"
import { ChartPieStacked } from "@/components/chart-pie-stacked"
import { ChartRadarDefault } from "@/components/chart-radar-default"
import { ChartRadarDots } from "@/components/chart-radar-dots"
import { ChartRadarGridFill } from "@/components/chart-radar-grid-fill"
import { ChartRadarMultiple } from "@/components/chart-radar-multiple"
import { ChartRadialShape } from "@/components/chart-radial-shape"
import { ChartRadialSimple } from "@/components/chart-radial-simple"
import { ChartRadialStacked } from "@/components/chart-radial-stacked"
import { ChartRadialText } from "@/components/chart-radial-text"
import { ChartAreaLegend } from "@/components/chart-area-legend"
import { ChartAreaLinear } from "@/components/chart-area-linear"
import { ChartBarMixed } from "@/components/chart-bar-mixed"
import { ChartBarNegative } from "@/components/chart-bar-negative"
import { ChartLineLinear } from "@/components/chart-line-linear"
import { ChartPieLegend } from "@/components/chart-pie-legend"
import { ChartRadarLegend } from "@/components/chart-radar-legend"
import { ChartRadialGrid } from "@/components/chart-radial-grid"
import { ChartTooltipAdvanced } from "@/components/chart-tooltip-advanced"
import { ChartTooltipDefault } from "@/components/chart-tooltip-default"
import { ChartTooltipIcons } from "@/components/chart-tooltip-icons"
import { ChartTooltipIndicatorLine } from "@/components/chart-tooltip-indicator-line"
import type { ChartBlockProps } from "@/lib/chart-props"
import { str, type CategoryId, type FieldSpec, type Props, type WidgetDef } from "@/widgets/types"

type Block = (props: ChartBlockProps) => ReactElement

// Wraps an installed shadcn chart block so title/subtitle come from widget props.
// Series colors are applied by the frame (see frame-style.ts) as --chart-N overrides.
function wrap(Block: Block): ComponentType<Props> {
  function ChartWidget(p: Props) {
    return (
      <div className="h-full [&>[data-slot=card]]:h-full [&>[data-slot=card]]:gap-4 [&>[data-slot=card]]:py-4">
        <Block title={str(p, "title") || undefined} subtitle={str(p, "subtitle") || undefined} />
      </div>
    )
  }
  return ChartWidget
}

const SERIES_FIELDS: FieldSpec[] = [1, 2, 3, 4, 5].map((n) => ({
  key: `c${n}`,
  label: `Series ${n} (chart-${n})`,
  kind: "color",
}))

const CHART_FIELDS: FieldSpec[] = [
  { key: "title", label: "Title", kind: "text", placeholder: "Block default" },
  { key: "subtitle", label: "Description", kind: "text", placeholder: "Block default" },
  ...SERIES_FIELDS,
]

const CHART_DEFAULTS: Props = { title: "", subtitle: "", c1: "", c2: "", c3: "", c4: "", c5: "" }

function chart(
  type: string,
  label: string,
  block: Block,
  size: { w: number; h: number },
  description: string,
  category: CategoryId = "charts",
): WidgetDef {
  return {
    type,
    label,
    category,
    description,
    size,
    defaults: { ...CHART_DEFAULTS },
    fields: CHART_FIELDS,
    component: wrap(block),
  }
}

export const CHART_WIDGETS: WidgetDef[] = [
  chart("chart-area-default", "Area · Default", ChartAreaDefault, { w: 640, h: 400 }, "Simple area chart"),
  chart("chart-area-gradient", "Area · Gradient", ChartAreaGradient, { w: 640, h: 400 }, "Area chart with gradient fill"),
  chart("chart-area-stacked", "Area · Stacked", ChartAreaStacked, { w: 640, h: 400 }, "Stacked area chart"),
  chart("chart-area-step", "Area · Step", ChartAreaStep, { w: 640, h: 400 }, "Step area chart"),
  chart("chart-area-interactive", "Area · Interactive", ChartAreaInteractive, { w: 720, h: 400 }, "Interactive area chart with range select"),
  chart("chart-bar-default", "Bar · Default", ChartBarDefault, { w: 640, h: 400 }, "Vertical bar chart"),
  chart("chart-bar-horizontal", "Bar · Horizontal", ChartBarHorizontal, { w: 640, h: 400 }, "Horizontal bar chart"),
  chart("chart-bar-stacked", "Bar · Stacked", ChartBarStacked, { w: 640, h: 400 }, "Stacked bar chart with legend"),
  chart("chart-bar-label", "Bar · Labels", ChartBarLabel, { w: 640, h: 400 }, "Bar chart with value labels"),
  chart("chart-line-default", "Line · Default", ChartLineDefault, { w: 640, h: 400 }, "Simple line chart"),
  chart("chart-line-dots", "Line · Dots", ChartLineDots, { w: 640, h: 400 }, "Line chart with dots"),
  chart("chart-line-multiple", "Line · Multiple", ChartLineMultiple, { w: 640, h: 400 }, "Multi-series line chart"),
  chart("chart-line-step", "Line · Step", ChartLineStep, { w: 640, h: 400 }, "Step line chart"),
  chart("chart-pie-donut", "Pie · Donut", ChartPieDonut, { w: 480, h: 400 }, "Donut chart"),
  chart("chart-pie-label", "Pie · Labels", ChartPieLabel, { w: 480, h: 400 }, "Pie chart with labels"),
  chart("chart-pie-stacked", "Pie · Stacked", ChartPieStacked, { w: 480, h: 400 }, "Pie chart with stacked sections"),
  chart("chart-pie-interactive", "Pie · Interactive", ChartPieInteractive, { w: 480, h: 400 }, "Interactive pie chart"),
  chart("chart-radar-default", "Radar · Default", ChartRadarDefault, { w: 420, h: 400 }, "Simple radar chart"),
  chart("chart-radar-dots", "Radar · Dots", ChartRadarDots, { w: 420, h: 400 }, "Radar chart with dots"),
  chart("chart-radar-multiple", "Radar · Multiple", ChartRadarMultiple, { w: 420, h: 400 }, "Radar chart with multiple series"),
  chart("chart-radar-grid-fill", "Radar · Grid Fill", ChartRadarGridFill, { w: 420, h: 400 }, "Radar chart with filled grid"),
  chart("chart-radial-simple", "Radial · Simple", ChartRadialSimple, { w: 400, h: 360 }, "Simple radial chart"),
  chart("chart-radial-stacked", "Radial · Stacked", ChartRadialStacked, { w: 400, h: 360 }, "Radial chart with stacked sections"),
  chart("chart-radial-text", "Radial · Text", ChartRadialText, { w: 400, h: 360 }, "Radial chart with center text"),
  chart("chart-radial-shape", "Radial · Shape", ChartRadialShape, { w: 400, h: 360 }, "Radial chart with custom shape"),
  chart("chart-area-linear", "Area · Linear", ChartAreaLinear, { w: 640, h: 400 }, "Area chart with linear curve"),
  chart("chart-area-legend", "Area · Legend", ChartAreaLegend, { w: 640, h: 400 }, "Area chart with legend"),
  chart("chart-bar-mixed", "Bar · Mixed", ChartBarMixed, { w: 640, h: 400 }, "Mixed bar chart"),
  chart("chart-bar-negative", "Bar · Negative", ChartBarNegative, { w: 640, h: 400 }, "Bar chart with negative values"),
  chart("chart-line-linear", "Line · Linear", ChartLineLinear, { w: 640, h: 400 }, "Linear line chart"),
  chart("chart-pie-legend", "Pie · Legend", ChartPieLegend, { w: 480, h: 400 }, "Pie chart with legend"),
  chart("chart-radar-legend", "Radar · Legend", ChartRadarLegend, { w: 420, h: 400 }, "Radar chart with legend"),
  chart("chart-radial-grid", "Radial · Grid", ChartRadialGrid, { w: 400, h: 360 }, "Radial chart with grid"),
  chart("chart-tooltip-default", "Tooltip · Default", ChartTooltipDefault, { w: 640, h: 400 }, "Chart with default tooltip"),
  chart("chart-tooltip-advanced", "Tooltip · Advanced", ChartTooltipAdvanced, { w: 640, h: 400 }, "Chart with advanced tooltip"),
  chart("chart-tooltip-icons", "Tooltip · Icons", ChartTooltipIcons, { w: 640, h: 400 }, "Chart with icon tooltip"),
  chart("chart-tooltip-indicator-line", "Tooltip · Indicator line", ChartTooltipIndicatorLine, { w: 640, h: 400 }, "Chart with line-indicator tooltip"),
]
