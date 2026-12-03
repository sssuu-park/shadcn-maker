"use client"

import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react"
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, Pie, PieChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, RadialBar, RadialBarChart, XAxis, YAxis } from "recharts"

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartLegend, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import { formatLabel, formatNumber, isStackedBar, seriesColor, seriesColors, sliceColor, stackGroupLabel, stackGroups, type ChartKind, type ChartSettings, type Typo } from "@/charts/settings"
import { cn } from "@/lib/utils"

// One renderer for every chart block. The look comes from ChartSettings; the kind picks the Recharts primitives.
// The card fills the widget frame (flex column, chart area flex-1), and optional parts drop out when the frame is small.

type Row = Record<string, string | number>
type Payload = { name?: string; value?: unknown; dataKey?: unknown; color?: string; payload?: { fill?: string } }
const seriesIndexOf = (p: Payload) => Number(String(p.dataKey ?? "").slice(1))

function textStyle(t: Typo, svg: boolean): CSSProperties {
  const style: CSSProperties = { fontSize: t.size, fontWeight: t.weight }
  if (t.color) {
    if (svg) style.fill = t.color
    else style.color = t.color
  }
  return style
}

function levelsFor(w: number, h: number, legendOn: boolean) {
  return {
    header: h >= 88,
    description: h >= 150 && w >= 200,
    footer: h >= 230 && w >= 260,
    legend: legendOn && h >= 150 && w >= 180,
    axisTitles: h >= 180 && w >= 240,
    compact: w < 260 || h < 200,
  }
}
type Levels = ReturnType<typeof levelsFor>

export function ChartBlock({ kind, s }: { kind: ChartKind; s: ChartSettings }) {
  const ref = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      const r = entries[0].contentRect
      setBox({ w: Math.round(r.width), h: Math.round(r.height) })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const ready = box.w > 0 && box.h > 0
  return (
    <div ref={ref} className="h-full w-full min-h-0 min-w-0">
      {ready && <ChartCard kind={kind} s={s} lv={levelsFor(box.w, box.h, s.legend.show)} />}
    </div>
  )
}

type BarLabelPlace = "center" | "top" | "insideTop" | "right" | "insideRight"

// Recharts LabelList content for bars. Positions are computed from the bar box so labels work in both
// orientations. With fit on, a label is dropped when its bar is too small to hold the text.
function barLabel(o: { text: (i: number) => string; place: BarLabelPlace; fit: boolean; fontSize: number; weight: number; fill: string }) {
  return (p: { x?: number | string; y?: number | string; width?: number | string; height?: number | string; index?: number | string }) => {
    const x = Number(p.x ?? 0)
    const y = Number(p.y ?? 0)
    const width = Number(p.width ?? 0)
    const height = Number(p.height ?? 0)
    const index = p.index === undefined ? undefined : Number(p.index)
    if (index === undefined || index < 0) return null
    const text = o.text(index)
    if (!text) return null
    if (o.fit && (width < text.length * o.fontSize * 0.6 + 4 || height < o.fontSize + 6)) return null
    let tx = x + width / 2
    let ty = y + height / 2
    let anchor: "start" | "middle" | "end" = "middle"
    let base: "central" | "auto" | "hanging" = "central"
    if (o.place === "top") { ty = y - 6; base = "auto" }
    else if (o.place === "insideTop") { ty = y + 4; base = "hanging" }
    else if (o.place === "right") { tx = x + width + 6; anchor = "start" }
    else if (o.place === "insideRight") { tx = x + width - 6; anchor = "end" }
    return (
      <text x={tx} y={ty} textAnchor={anchor} dominantBaseline={base} fill={o.fill} fontSize={o.fontSize} fontWeight={o.weight} style={{ pointerEvents: "none" }}>
        {text}
      </text>
    )
  }
}

function ChartCard({ kind, s, lv }: { kind: ChartKind; s: ChartSettings; lv: Levels }) {
  const gid = useId().replace(/[^a-zA-Z0-9]/g, "")
  const T = s.typography
  const series = s.data.series
  const stackedBar = isStackedBar(kind, s)
  const groups = stackedBar ? stackGroups(series) : []
  const groupStyles = new Map(groups.map((sr, i) => [sr.name, {
    label: stackGroupLabel(sr), color: seriesColor(sr, i), visible: sr.visible,
  }]))
  const colors = seriesColors(series, kind === "bar" ? s.csv : undefined)
  const entries = series.map((sr, j) => ({
    sr, j, key: `s${j}`,
    ...(groupStyles.get(sr.name) ?? { label: sr.name, color: colors[j], visible: sr.visible }),
  }))
  const visible = entries.filter((entry) => entry.visible)
  const config: ChartConfig = Object.fromEntries(entries.map(({ key, label, color }) => [key, { label, color }]))
  const rows: Row[] = s.data.labels.map((label, i) => ({
    cat: label,
    ...Object.fromEntries(series.map((sr, j) => [`s${j}`, sr.values[i] ?? 0])),
  }))

  const tick = { style: textStyle(T.tick, true) }
  const px = lv.compact ? "px-3" : "px-5"
  const cartesian = kind === "area" || kind === "bar" || kind === "line"
  const horiz = kind === "bar" && s.bar.orientation === "horizontal"
  const layout = kind === "bar" ? s.bar.layout : s.shape.layout
  const percent = cartesian && layout === "percent"
  const stacked = cartesian && layout !== "overlap" && layout !== "grouped"
  const splitOf = (j: number) => (stackedBar ? series[j].group : "")
  const stackIdOf = (j: number) => `stack:${splitOf(j)}`
  // Last visible series of each stack; it carries the rounded cap and the stack-level label.
  const lastOfStack = new Set<number>()
  const seenStack = new Set<string>()
  for (const x of [...visible].reverse()) {
    const g = splitOf(x.j)
    if (!seenStack.has(g)) { seenStack.add(g); lastOfStack.add(x.j) }
  }
  const stackOffset = percent ? ("expand" as const) : undefined
  const fmtTick = (v: number) => (percent ? `${Math.round(v * 100)}%` : formatNumber(v, s.yAxis))
  // Recharts extends these bounds to fit the data, keeping zero as the baseline for grouped bars.
  const autoBound = kind === "bar" && !stacked ? 0 : "auto"
  const valueDomain: [number | "auto", number | "auto"] = percent ? [0, 1] : [s.yAxis.min ?? autoBound, s.yAxis.max ?? autoBound]
  const catTitle = lv.axisTitles && s.xAxis.title ? { value: s.xAxis.title, position: "bottom" as const, style: textStyle(T.axisTitle, true) } : undefined
  const valTitle = lv.axisTitles && s.yAxis.title
    ? horiz
      ? { value: s.yAxis.title, position: "bottom" as const, style: textStyle(T.axisTitle, true) }
      : { value: s.yAxis.title, angle: s.yAxis.position === "left" ? -90 : 90, position: s.yAxis.position === "left" ? ("insideLeft" as const) : ("insideRight" as const), style: textStyle(T.axisTitle, true) }
    : undefined
  const rot = s.xAxis.rotation
  const catFormat = (v: string) => formatLabel(String(v), s.data.unit, s.xAxis.format)
  const catCommon = {
    dataKey: "cat",
    hide: !s.xAxis.show,
    tickLine: s.xAxis.tickLine,
    axisLine: s.xAxis.axisLine,
    tickMargin: 8,
    tickFormatter: catFormat,
    interval: s.xAxis.interval > 0 ? s.xAxis.interval - 1 : ("preserveStartEnd" as const),
    tick,
  }
  const valCommon = {
    type: "number" as const,
    hide: !s.yAxis.show,
    domain: valueDomain,
    tickFormatter: (v: number) => fmtTick(v),
    tickCount: s.yAxis.ticks > 0 ? s.yAxis.ticks : 5,
    tickLine: false,
    axisLine: false,
    tickMargin: 8,
    tick,
  }

  const grid = <CartesianGrid horizontal={s.grid.horizontal} vertical={s.grid.vertical} />
  const tooltip = (
    <ChartTooltip
      cursor={kind === "bar" || s.tooltip.indicator === "none" ? false : undefined}
      content={<TooltipBody kind={kind} s={s} />}
    />
  )
  const stackLegend = stackedBar ? [...groupStyles.values()].filter((group) => group.visible)
    .map(({ label, color }) => ({ value: label, color })) : undefined
  const legend = lv.legend ? <ChartLegend verticalAlign={s.legend.position === "top" ? "top" : "bottom"} content={<LegendBody s={s} stackEntries={stackLegend} />} /> : null
  // Bar value labels: per-bar for grouped, centered per segment for stacked, optional stack total and percent share.
  // Each split has its own total and percentage scale.
  const raw = (key: string, i: number) => Number(rows[i]?.[key] ?? 0)
  const stackTotals = (group: string) => rows.map((_, i) => visible.reduce((a, x) => (splitOf(x.j) === group ? a + raw(x.key, i) : a), 0))
  const barLabels = (j: number, key: string) => {
    const fs = T.label.size
    const weight = T.label.weight
    const outside = T.label.color || "var(--foreground)"
    const inside = T.label.color || "#ffffff"
    const group = splitOf(j)
    const last = lastOfStack.has(j)
    const val = (i: number) => formatNumber(raw(key, i), s.yAxis)
    if (stacked) {
      const totals = stackTotals(group)
      const share = layout === "percent" && s.valueLabels.percent
      const showTotal = last && layout === "stacked" && s.valueLabels.show && s.valueLabels.total
      const splitLabel = last && s.bar.groupLabels ? series[j].splitLabel || group : ""
      const seg = s.valueLabels.show ? (
        <LabelList
          key="seg"
          content={barLabel({ text: (i) => (share ? `${totals[i] ? Math.round((raw(key, i) / totals[i]) * 100) : 0}%` : val(i)), place: "center", fit: true, fontSize: fs, weight, fill: inside })}
        />
      ) : null
      const top = splitLabel || showTotal ? (
        <LabelList
          key="top"
          content={barLabel({
            text: (i) => [splitLabel, showTotal ? formatNumber(totals[i], s.yAxis) : ""].filter(Boolean).join(" · "),
            place: horiz ? "right" : "top",
            fit: false,
            fontSize: fs,
            weight,
            fill: outside,
          })}
        />
      ) : null
      return (
        <>
          {seg}
          {top}
        </>
      )
    }
    if (!s.valueLabels.show) return null
    const place: BarLabelPlace = s.valueLabels.position === "inside" ? (horiz ? "insideRight" : "insideTop") : horiz ? "right" : "top"
    return (
      <LabelList
        content={barLabel({ text: val, place, fit: false, fontSize: fs, weight, fill: s.valueLabels.position === "inside" ? inside : outside })}
      />
    )
  }
  const valueLabel = (key: string, pos: "top" | "inside", horizontal: boolean) => {
    const position = horizontal ? (pos === "inside" ? "insideRight" : "right") : pos === "inside" ? "insideTop" : "top"
    return s.valueLabels.show ? (
      <LabelList dataKey={key} position={position as "top"} formatter={(v: unknown) => formatNumber(Number(v), s.yAxis)} style={textStyle(T.label, true)} />
    ) : null
  }

  let chart: React.ReactNode = null
  if (kind === "bar") {
    const r = s.bar.radius
    const cap: [number, number, number, number] = horiz ? [0, r, r, 0] : [r, r, 0, 0]
    chart = (
      <BarChart
        accessibilityLayer
        data={rows}
        layout={horiz ? "vertical" : "horizontal"}
        barCategoryGap={`${s.bar.categoryGap}%`}
        barGap={s.bar.barGap}
        stackOffset={stackOffset}
        margin={{ left: 4, right: 12, top: 12, bottom: 4 }}
      >
        {grid}
        {horiz ? (
          <>
            <YAxis {...catCommon} type="category" width="auto" label={catTitle} />
            <XAxis {...valCommon} label={valTitle} />
          </>
        ) : (
          <>
            <XAxis {...catCommon} angle={rot || undefined} textAnchor={rot ? "end" : "middle"} height={rot ? 64 : undefined} label={catTitle} />
            <YAxis {...valCommon} width="auto" orientation={s.yAxis.position} label={valTitle} />
          </>
        )}
        {tooltip}
        {legend}
        {visible.map(({ j, key, color, label }) => {
          const radius = stacked && !lastOfStack.has(j) ? ([0, 0, 0, 0] as [number, number, number, number]) : cap
          return (
            <Bar key={key} dataKey={key} name={label} fill={color} stackId={stacked ? stackIdOf(j) : undefined} radius={radius} isAnimationActive={false}>
              {!stackedBar && j === visible[0].j && s.bar.negativeColor
                ? rows.map((row, i) => <Cell key={i} fill={Number(row[key]) < 0 ? s.bar.negativeColor : color} />)
                : null}
              {barLabels(j, key)}
            </Bar>
          )
        })}
      </BarChart>
    )
  } else if (kind === "area" || kind === "line") {
    const Chart = kind === "area" ? AreaChart : LineChart
    const sh = s.shape
    chart = (
      <Chart accessibilityLayer data={rows} stackOffset={stackOffset} margin={{ left: 4, right: 12, top: 12, bottom: 4 }}>
        {kind === "area" && (
          <defs>
            {visible.map(({ key, color }) => (
              <linearGradient key={key} id={`${gid}-${key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.9} />
                <stop offset="95%" stopColor={color} stopOpacity={0.1} />
              </linearGradient>
            ))}
          </defs>
        )}
        {grid}
        <XAxis {...catCommon} angle={rot || undefined} textAnchor={rot ? "end" : "middle"} height={rot ? 64 : undefined} label={catTitle} />
        <YAxis {...valCommon} width="auto" orientation={s.yAxis.position} label={valTitle} />
        {tooltip}
        {legend}
        {visible.map(({ j, sr, key, color }) => {
          const dot = sh.dots ? { r: sh.dotSize, fill: color, strokeWidth: 0 } : false
          const common = { dataKey: key, name: sr.name, type: sh.curve, stroke: color, strokeWidth: sh.strokeWidth, dot, activeDot: { r: sh.dotSize + 2 }, stackId: stacked ? stackIdOf(j) : undefined, isAnimationActive: false }
          return kind === "area" ? (
            <Area key={key} {...common} fill={sh.gradient ? `url(#${gid}-${key})` : color} fillOpacity={sh.gradient ? 1 : sh.fillOpacity}>
              {valueLabel(key, "top", false)}
            </Area>
          ) : (
            <Line key={key} {...common}>{valueLabel(key, "top", false)}</Line>
          )
        })}
      </Chart>
    )
  } else if (kind === "pie") {
    const pieRows = s.data.labels.map((cat, i) => ({ cat, value: series[0]?.values[i] ?? 0, fill: sliceColor(s, i) }))
    const inner = s.pie.innerRadius
    chart = (
      <PieChart margin={{ left: 4, right: 4, top: 4, bottom: 4 }}>
        {tooltip}
        {legend}
        {s.pie.rings
          ? visible.map((x, k) => {
              const band = (90 - inner) / visible.length
              const innerR = inner + k * band
              const outerR = innerR + band - 1.5
              return (
                <Pie key={x.key} data={rows} dataKey={x.key} nameKey="cat" innerRadius={`${innerR}%`} outerRadius={`${outerR}%`} stroke="none" isAnimationActive={false}>
                  {rows.map((_, i) => <Cell key={i} fill={x.color} />)}
                </Pie>
              )
            })
          : (
            <Pie
              data={pieRows}
              dataKey="value"
              nameKey="cat"
              innerRadius={`${inner}%`}
              outerRadius="90%"
              stroke="none"
              isAnimationActive={false}
              label={s.pie.labels ? { style: textStyle(T.label, true) } : false}
            >
              {pieRows.map((p, i) => <Cell key={i} fill={p.fill} />)}
            </Pie>
          )}
      </PieChart>
    )
  } else if (kind === "radar") {
    chart = (
      <RadarChart data={rows} outerRadius="72%" margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
        <PolarGrid gridType={s.radar.grid} />
        {s.xAxis.show && <PolarAngleAxis dataKey="cat" tick={tick} tickFormatter={catFormat} />}
        {s.yAxis.show && <PolarRadiusAxis tick={tick} tickFormatter={(v: number) => fmtTick(v)} />}
        {tooltip}
        {legend}
        {visible.map(({ sr, key, color }) => (
          <Radar
            key={key}
            name={sr.name}
            dataKey={key}
            stroke={color}
            fill={color}
            fillOpacity={s.radar.fillOpacity}
            dot={s.radar.dots ? { r: 3, fillOpacity: 1 } : false}
            isAnimationActive={false}
          />
        ))}
      </RadarChart>
    )
  } else {
    const radialRows = s.data.labels.map((cat, i) => ({ cat, value: series[0]?.values[i] ?? 0, fill: sliceColor(s, i) }))
    chart = (
      <RadialBarChart data={radialRows} innerRadius={`${s.radial.innerRadius}%`} outerRadius="100%" startAngle={s.radial.startAngle} endAngle={s.radial.endAngle}>
        {tooltip}
        <RadialBar dataKey="value" background cornerRadius={s.radial.cornerRadius} isAnimationActive={false}>
          {radialRows.map((p, i) => <Cell key={i} fill={p.fill} />)}
        </RadialBar>
      </RadialBarChart>
    )
  }

  const centerText = kind === "pie" ? s.pie.centerText : kind === "radial" ? s.radial.centerText : ""
  const footerLines = s.footer ? s.footer.split("\n") : []

  return (
    <Card className={cn("h-full min-h-0 flex-col", lv.compact ? "gap-2 py-3" : "gap-4 py-5")}>
      {lv.header && (s.title || (lv.description && s.description)) && (
        <CardHeader className={cn(px, "items-start")}>
          {s.title && <CardTitle style={textStyle(T.title, false)}>{s.title}</CardTitle>}
          {lv.description && s.description && <CardDescription style={textStyle(T.description, false)}>{s.description}</CardDescription>}
        </CardHeader>
      )}
      <CardContent className={cn("flex min-h-0 flex-1 flex-col pb-0 [&:last-child]:pb-0", px)}>
        <div className="relative h-full min-h-0 w-full">
          <ChartContainer id={gid} config={config} className="aspect-auto h-full min-h-0 w-full justify-center">
            {chart as never}
          </ChartContainer>
          {centerText && (
            <div
              className="pointer-events-none absolute inset-0 flex items-center justify-center text-center whitespace-pre-line"
              style={{ fontSize: T.title.size * 1.5, fontWeight: T.title.weight, color: T.title.color || undefined }}
            >
              {centerText}
            </div>
          )}
        </div>
      </CardContent>
      {lv.footer && footerLines.length > 0 && (
        <CardFooter className={cn("flex-col items-start gap-1", px)}>
          {footerLines.map((line, i) => (
            <div key={i} className={cn("leading-snug", i === 0 && "font-medium", i > 0 && !T.footer.color && "text-muted-foreground")} style={textStyle(T.footer, false)}>
              {line}
            </div>
          ))}
        </CardFooter>
      )}
    </Card>
  )
}

function TooltipBody({ active, payload, label, s, kind }: { active?: boolean; payload?: Payload[]; label?: unknown; s: ChartSettings; kind: ChartKind }) {
  if (!active || !payload?.length) return null
  const items = payload.filter((p) => p.value !== undefined && p.value !== null)
  if (!items.length) return null
  const isPie = kind === "pie" || kind === "radial"
  const stackedBar = isStackedBar(kind, s)
  const title = isPie ? items[0].name : formatLabel(String(label ?? ""), s.data.unit, s.xAxis.format)
  const nameOf = (p: Payload) => {
    const idx = seriesIndexOf(p)
    return !stackedBar && !isPie && Number.isInteger(idx) && s.data.series[idx] ? s.data.series[idx].name : (p.name ?? "")
  }
  const ind = s.tooltip.indicator
  const row = (p: Payload, i: number) => (
    <div key={i} className="flex items-center gap-2">
      {ind !== "none" && <span className={cn(ind === "dot" ? "size-2.5 rounded-[2px]" : "h-3.5 w-0.5")} style={{ background: p.color ?? p.payload?.fill }} />}
      <span className="flex-1 text-muted-foreground">{nameOf(p)}</span>
      <span className="font-mono font-medium text-foreground tabular-nums">{formatNumber(Number(p.value), s.yAxis)}</span>
    </div>
  )
  const totalRow = (sum: number, count: number) =>
    s.tooltip.total && count > 1 && (
      <div className="flex items-center gap-2 border-t pt-1.5 font-medium">
        <span className="flex-1">Total</span>
        <span className="font-mono tabular-nums">{formatNumber(sum, s.yAxis)}</span>
      </div>
    )
  const sum = (list: Payload[]) => list.reduce((a, p) => a + Number(p.value), 0)

  const groupOf = (p: Payload) => (kind === "bar" ? s.data.series[seriesIndexOf(p)]?.group ?? "" : "")
  const grouped = items.some((p) => groupOf(p) !== "" || (stackedBar && s.data.series[seriesIndexOf(p)]?.splitLabel))
  if (grouped) {
    const blocks = new Map<string, Payload[]>()
    for (const p of items) blocks.set(groupOf(p), [...(blocks.get(groupOf(p)) ?? []), p])
    return (
      <div className="grid min-w-36 gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 shadow-xl" style={textStyle(s.typography.tooltip, false)}>
        {!s.tooltip.hideLabel && <div className="font-medium">{title}</div>}
        {[...blocks].map(([group, list]) => {
          const splitLabel = stackedBar ? s.data.series[seriesIndexOf(list[0])]?.splitLabel || group : group
          return (
            <div key={group} className="grid gap-1.5">
              {splitLabel && <div className="border-t pt-1.5 text-xs font-medium text-foreground">{splitLabel}</div>}
              {list.map(row)}
              {totalRow(sum(list), list.length)}
            </div>
          )
        })}
      </div>
    )
  }
  return (
    <div className="grid min-w-36 gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 shadow-xl" style={textStyle(s.typography.tooltip, false)}>
      {!s.tooltip.hideLabel && <div className="font-medium">{title}</div>}
      {items.map(row)}
      {totalRow(sum(items), items.length)}
    </div>
  )
}

type LegendEntry = { value?: unknown; color?: string }

function LegendBody({ payload, s, stackEntries }: { payload?: LegendEntry[]; s: ChartSettings; stackEntries?: LegendEntry[] }) {
  const seen = new Set<string>()
  const unique = stackEntries ?? (payload ?? []).filter((p) => {
    const k = `${String(p.value ?? "")}|${p.color ?? ""}`
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
  return (
    <ul className="flex flex-wrap items-center justify-center gap-4 pt-2" style={textStyle(s.typography.legend, false)}>
      {unique.map((p, i) => (
        <li key={i} className="flex items-center gap-1.5">
          <span className="size-2 rounded-[2px]" style={{ background: p.color }} />
          {String(p.value ?? "")}
        </li>
      ))}
    </ul>
  )
}
