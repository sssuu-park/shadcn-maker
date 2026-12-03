import { create } from "zustand"

import { buildSettings, normalize, syncCsv, type ChartSettings } from "@/charts/settings"
import { findChartPalette, MATCH_THEME } from "@/lib/chart-palettes"
import { DEFAULT_PRESET, THEME_PRESETS } from "@/lib/theme-presets"
import { createDefaultWidgets, makeWidget, uid } from "@/store/defaults"
import { WIDGET_MAP } from "@/widgets/registry"
import type { Props, PropValue } from "@/widgets/types"

export const CANVAS_W = 1920
/** Height of one screen "fold" (27" FHD). The default artboard is a single fold. */
export const FOLD_H = 1080
export const DEFAULT_CANVAS_H = FOLD_H
export const MAX_CANVAS_H = 10800
export const GRID = 8
/** Fit-to-content leaves this much space below the lowest widget. */
const FIT_PADDING = 48
export const MIN_W = 120
export const ZOOM_MIN = 0.25
export const ZOOM_MAX = 2

export const minWidgetHeight = (type: string) => Math.min(64, WIDGET_MAP[type].size.h)

export interface WidgetInstance {
  id: string
  type: string
  x: number
  y: number
  w: number
  h: number
  props: Props
  /** Chart widgets only: data, axes, shape and typography (see src/charts/settings.ts). */
  chart?: ChartSettings
}

export type ThemeMode = "light" | "dark"
export type TokenMap = Record<string, string>

export interface ThemeState {
  mode: ThemeMode
  chartPalette: string
  /** Per-mode overrides for theme tokens (hex colors, or a rem value for radius). */
  overrides: Record<ThemeMode, TokenMap>
}

export interface Snapshot {
  widgets: WidgetInstance[]
  theme: ThemeState
  /** Artboard height in logical px (width is always CANVAS_W). Multiple of GRID, >= FOLD_H. */
  canvasH: number
}

interface Coalesce {
  key: string
  at: number
}

interface RecordOpts {
  /** false = change without adding an undo step (used while dragging). */
  record?: boolean
  /** Changes with the same key within 1s merge into one undo step (typing). */
  key?: string
}

export interface DashboardState extends Snapshot {
  selectedId: string | null
  showGrid: boolean
  snap: boolean
  preview: boolean
  /** Present mode: editor chrome hidden, artboard scaled to the viewport (not persisted). */
  present: boolean
  zoom: number
  zoomMode: "fit" | "manual"
  past: Snapshot[]
  future: Snapshot[]
  coalesce: Coalesce | null

  select: (id: string | null) => void
  addWidget: (type: string, x: number, y: number) => string | null
  setGeometry: (id: string, g: Partial<Pick<WidgetInstance, "x" | "y" | "w" | "h">>, opts?: RecordOpts) => void
  setCanvasH: (h: number, opts?: RecordOpts) => void
  /** Adds one fold (FOLD_H px) to the artboard height. */
  growCanvas: () => void
  /** Shrinks the artboard to the lowest widget plus padding, but never below one fold. */
  fitCanvasToContent: () => void
  nudgeSelected: (dx: number, dy: number) => void
  setProp: (id: string, key: string, value: PropValue, opts?: RecordOpts) => void
  /** Replaces a chart widget's settings with the result of `fn` applied to the current ones. */
  patchChart: (id: string, fn: (c: ChartSettings) => ChartSettings, opts?: RecordOpts) => void
  removeSelected: () => void
  duplicate: (id: string) => void
  reorder: (id: string, dir: "forward" | "backward" | "front" | "back") => void
  commitSince: (prev: Snapshot) => void
  setTheme: (mode: ThemeMode) => void
  setChartPalette: (id: string) => void
  setToken: (token: string, value: string | null) => void
  setShowGrid: (v: boolean) => void
  setSnap: (v: boolean) => void
  setPreview: (v: boolean) => void
  startPresent: () => void
  stopPresent: () => void
  setZoom: (z: number) => void
  setFitZoom: (z: number) => void
  setZoomMode: (mode: "fit" | "manual") => void
  applyPreset: (id: string) => void
  align: (where: AlignWhere) => void
  undo: () => void
  redo: () => void
  replaceAll: (data: Snapshot) => void
  resetDashboard: () => void
}

const STORAGE_KEY = "shadcn-dashboard-maker:v1"

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const snapshotOf = (s: Snapshot): Snapshot => ({ widgets: s.widgets, theme: s.theme, canvasH: s.canvasH })
const pushPast = (past: Snapshot[], snap: Snapshot) => [...past.slice(-99), snap]

function historyPatch(s: DashboardState, opts?: RecordOpts): Partial<DashboardState> {
  if (opts?.record === false) return {}
  const now = Date.now()
  const c = s.coalesce
  if (opts?.key && c && c.key === opts.key && now - c.at < 1000) {
    return { coalesce: { key: opts.key, at: now }, future: [] }
  }
  return {
    past: pushPast(s.past, snapshotOf(s)),
    future: [],
    coalesce: opts?.key ? { key: opts.key, at: now } : null,
  }
}

/** Snaps a requested artboard height to the 8px grid and clamps it to [FOLD_H, MAX_CANVAS_H]. */
export const clampCanvasH = (v: number) => clamp(Math.round(v / GRID) * GRID, FOLD_H, MAX_CANVAS_H)

function geometryFor(w: WidgetInstance, g: Partial<Pick<WidgetInstance, "x" | "y" | "w" | "h">>, canvasH: number) {
  const width = clamp(Math.round(g.w ?? w.w), MIN_W, CANVAS_W)
  const height = clamp(Math.round(g.h ?? w.h), minWidgetHeight(w.type), canvasH)
  const x = clamp(Math.round(g.x ?? w.x), 0, CANVAS_W - width)
  const y = clamp(Math.round(g.y ?? w.y), 0, canvasH - height)
  return { x, y, w: width, h: height }
}

// ---------- persistence ----------

interface Saved {
  version: 1
  widgets: WidgetInstance[]
  theme: ThemeState
  canvasH?: number
  showGrid: boolean
  snap: boolean
}

export type AlignWhere = "left" | "center-x" | "right" | "top" | "center-y" | "bottom"

/** Overrides for both modes taken from a theme preset (defaults to the colorful blue preset). */
export function presetOverrides(id: string = DEFAULT_PRESET): Record<ThemeMode, TokenMap> {
  const p = THEME_PRESETS.find((t) => t.id === id) ?? THEME_PRESETS.find((t) => t.id === DEFAULT_PRESET)!
  return { light: { ...p.light }, dark: { ...p.dark } }
}

const LEGACY_CHART_PROPS = ["title", "subtitle", "c1", "c2", "c3", "c4", "c5"]

// Title and description from the pre-settings chart props, applied before normalization.
function legacyChartFields(p: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  if (typeof p.title === "string" && p.title) out.title = p.title
  if (typeof p.subtitle === "string" && p.subtitle) out.description = p.subtitle
  return out
}

/** Validates untrusted layout JSON (localStorage or an imported file). Returns null when unusable. */
export function parseLayout(raw: unknown): Snapshot | null {
  if (!raw || typeof raw !== "object") return null
  const r = raw as Record<string, unknown>
  if (!Array.isArray(r.widgets)) return null
  // Layouts saved before the height setting existed have no height: they get the single-fold default.
  const canvas = (r.canvas ?? {}) as Record<string, unknown>
  const rawH = typeof canvas.height === "number" ? canvas.height : typeof r.canvasH === "number" ? r.canvasH : DEFAULT_CANVAS_H
  const canvasH = Number.isFinite(rawH) ? clampCanvasH(rawH) : DEFAULT_CANVAS_H
  const widgets: WidgetInstance[] = []
  for (const item of r.widgets) {
    if (!item || typeof item !== "object") continue
    const w = item as Record<string, unknown>
    const def = typeof w.type === "string" ? WIDGET_MAP[w.type] : undefined
    if (!def || typeof w.id !== "string") continue
    const props: Props = { ...def.defaults }
    const savedProps: Record<string, unknown> = w.props && typeof w.props === "object" ? (w.props as Record<string, unknown>) : {}
    for (const [k, v] of Object.entries(savedProps)) {
      if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") props[k] = v
    }
    // Chart widgets moved their text and series colors from props into `chart`. Older layouts migrate here.
    let chart: ChartSettings | undefined
    if (def.chart) {
      const base = buildSettings(def.chart)
      const rawChart = w.chart && typeof w.chart === "object" && !Array.isArray(w.chart) ? (w.chart as Record<string, unknown>) : null
      chart = normalize(rawChart ?? legacyChartFields(savedProps), base, def.chart.kind, def.chart.csvHeaders)
      if (!rawChart) {
        chart.data.series.forEach((sr, i) => {
          const c = savedProps[`c${i + 1}`]
          if (typeof c === "string" && c) sr.color = c
        })
      }
      for (const k of LEGACY_CHART_PROPS) delete props[k]
    }
    const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d)
    const geo = geometryFor(
      { id: w.id, type: def.type, x: 0, y: 0, w: def.size.w, h: def.size.h, props },
      { x: num(w.x, 0), y: num(w.y, 0), w: num(w.w, def.size.w), h: num(w.h, def.size.h) },
      canvasH,
    )
    widgets.push({ id: w.id, type: def.type, ...geo, props, ...(chart ? { chart } : {}) })
  }
  const t = (r.theme ?? {}) as Partial<ThemeState>
  const overrides = t.overrides ? { light: {}, dark: {} } as Record<ThemeMode, TokenMap> : presetOverrides()
  if (t.overrides) {
    for (const mode of ["light", "dark"] as const) {
      const m = t.overrides[mode]
      if (m && typeof m === "object") {
        for (const [k, v] of Object.entries(m)) if (typeof v === "string") overrides[mode][k] = v
      }
    }
  }
  const chartPalette = findChartPalette(t.chartPalette)?.id ?? MATCH_THEME
  return { widgets, theme: { mode: t.mode === "dark" ? "dark" : "light", chartPalette, overrides }, canvasH }
}

function loadSaved(): Saved | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Saved) : null
  } catch {
    return null
  }
}

function saveState(s: DashboardState) {
  try {
    const data: Saved = {
      version: 1,
      widgets: s.widgets,
      theme: s.theme,
      canvasH: s.canvasH,
      showGrid: s.showGrid,
      snap: s.snap,
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // storage may be unavailable (private mode, quota); the editor keeps working in memory
  }
}

const saved = loadSaved()
const parsed = saved ? parseLayout(saved) : null

export const useDashboard = create<DashboardState>()((set, get) => ({
  widgets: parsed?.widgets.length ? parsed.widgets : createDefaultWidgets(),
  theme: parsed?.theme ?? { mode: "light", chartPalette: MATCH_THEME, overrides: presetOverrides() },
  canvasH: parsed?.canvasH ?? DEFAULT_CANVAS_H,
  selectedId: null,
  showGrid: saved?.showGrid ?? true,
  snap: saved?.snap ?? true,
  preview: false,
  present: typeof window !== "undefined" && window.location.hash === "#present",
  zoom: 0.5,
  zoomMode: "fit",
  past: [],
  future: [],
  coalesce: null,

  select: (id) => set({ selectedId: id }),

  addWidget: (type, x, y) => {
    const def = WIDGET_MAP[type]
    if (!def) return null
    const s = get()
    const id = uid()
    const snap = (v: number) => (s.snap ? Math.round(v / GRID) * GRID : Math.round(v))
    const w = makeWidget(type, { x: 0, y: 0 }, {}, id)
    const geo = geometryFor(w, { x: snap(x), y: snap(y) }, s.canvasH)
    set({
      ...historyPatch(s),
      widgets: [...s.widgets, { ...w, ...geo }],
      selectedId: id,
    })
    return id
  },

  setGeometry: (id, g, opts) => {
    const s = get()
    const target = s.widgets.find((w) => w.id === id)
    if (!target) return
    const next = geometryFor(target, g, s.canvasH)
    if (
      next.x === target.x &&
      next.y === target.y &&
      next.w === target.w &&
      next.h === target.h
    ) {
      return
    }
    set({
      ...historyPatch(s, opts),
      widgets: s.widgets.map((w) => (w.id === id ? { ...w, ...next } : w)),
    })
  },

  nudgeSelected: (dx, dy) => {
    const s = get()
    const id = s.selectedId
    const target = s.widgets.find((w) => w.id === id)
    if (!target) return
    get().setGeometry(target.id, { x: target.x + dx, y: target.y + dy }, { key: `nudge:${target.id}` })
  },

  patchChart: (id, fn, opts) => {
    const s = get()
    const target = s.widgets.find((w) => w.id === id)
    if (!target?.chart) return
    const next = fn(target.chart)
    if (next === target.chart) return
    const kind = WIDGET_MAP[target.type]?.chart?.kind
    const chart = kind ? syncCsv(target.chart, next, kind) : next
    set({
      ...historyPatch(s, opts),
      widgets: s.widgets.map((w) => (w.id === id ? { ...w, chart } : w)),
    })
  },

  setProp: (id, key, value, opts) => {
    const s = get()
    if (!s.widgets.some((w) => w.id === id)) return
    set({
      ...historyPatch(s, opts),
      widgets: s.widgets.map((w) => (w.id === id ? { ...w, props: { ...w.props, [key]: value } } : w)),
    })
  },

  removeSelected: () => {
    const s = get()
    if (!s.selectedId) return
    set({
      ...historyPatch(s),
      widgets: s.widgets.filter((w) => w.id !== s.selectedId),
      selectedId: null,
    })
  },

  duplicate: (id) => {
    const s = get()
    const src = s.widgets.find((w) => w.id === id)
    if (!src) return
    const nid = uid()
    const copy: WidgetInstance = {
      ...src,
      id: nid,
      ...geometryFor(src, { x: src.x + 24, y: src.y + 24 }, s.canvasH),
      props: { ...src.props },
    }
    set({ ...historyPatch(s), widgets: [...s.widgets, copy], selectedId: nid })
  },

  reorder: (id, dir) => {
    const s = get()
    const i = s.widgets.findIndex((w) => w.id === id)
    if (i < 0) return
    const arr = [...s.widgets]
    const [item] = arr.splice(i, 1)
    let j = i
    if (dir === "forward") j = Math.min(arr.length, i + 1)
    if (dir === "backward") j = Math.max(0, i - 1)
    if (dir === "front") j = arr.length
    if (dir === "back") j = 0
    arr.splice(j, 0, item)
    if (j === i) return
    set({ ...historyPatch(s), widgets: arr })
  },

  commitSince: (prev) => {
    const s = get()
    if (s.widgets === prev.widgets && s.theme === prev.theme && s.canvasH === prev.canvasH) return
    set({ past: pushPast(s.past, prev), future: [], coalesce: null })
  },

  setTheme: (mode) => {
    const s = get()
    if (s.theme.mode === mode) return
    set({ ...historyPatch(s), theme: { ...s.theme, mode } })
  },

  setChartPalette: (id) => {
    const s = get()
    const widgets = s.widgets.map((widget) => {
      const chart = widget.chart
      if (!chart) return widget
      const { bar, data } = chart
      const resetNegativeColor = /^var\(\s*--chart-\d+\s*\)$/.test(bar.negativeColor.trim())
      if (!resetNegativeColor && !data.series.some((series) => series.color)) return widget

      return {
        ...widget,
        chart: {
          ...chart,
          bar: resetNegativeColor ? { ...bar, negativeColor: "" } : bar,
          data: { ...data, series: data.series.map((series) => ({ ...series, color: "" })) },
        },
      }
    })
    if (s.theme.chartPalette === id && widgets.every((widget, i) => widget === s.widgets[i])) return
    set({ ...historyPatch(s), theme: { ...s.theme, chartPalette: id }, widgets })
  },

  setToken: (token, value) => {
    const s = get()
    const mode = s.theme.mode
    const overrides = { ...s.theme.overrides, [mode]: { ...s.theme.overrides[mode] } }
    if (value) overrides[mode][token] = value
    else delete overrides[mode][token]
    set({ ...historyPatch(s, { key: `token:${mode}:${token}` }), theme: { ...s.theme, overrides } })
  },

  setCanvasH: (h, opts) => {
    const s = get()
    const canvasH = clampCanvasH(h)
    if (canvasH === s.canvasH) return
    set({ ...historyPatch(s, opts), canvasH })
  },

  growCanvas: () => {
    const s = get()
    get().setCanvasH(s.canvasH + FOLD_H)
  },

  fitCanvasToContent: () => {
    const s = get()
    const bottom = s.widgets.reduce((m, w) => Math.max(m, w.y + w.h), 0)
    get().setCanvasH(Math.max(FOLD_H, bottom + FIT_PADDING))
  },

  setShowGrid: (v) => set({ showGrid: v }),
  setSnap: (v) => set({ snap: v }),
  setPreview: (v) => set({ preview: v, selectedId: v ? null : get().selectedId }),
  startPresent: () => {
    set({ present: true, selectedId: null })
    // Browser fullscreen is best effort: if denied or unsupported, the in-page full-viewport view still works.
    document.documentElement.requestFullscreen?.().catch(() => {})
  },
  stopPresent: () => {
    set({ present: false })
    if (document.fullscreenElement) void document.exitFullscreen?.().catch(() => {})
  },
  setZoom: (z) => set({ zoom: clamp(Math.round(z * 100) / 100, ZOOM_MIN, ZOOM_MAX), zoomMode: "manual" }),
  setFitZoom: (z) => set({ zoom: clamp(Math.round(z * 100) / 100, ZOOM_MIN, ZOOM_MAX) }),
  setZoomMode: (mode) => set({ zoomMode: mode }),

  applyPreset: (id) => {
    const s = get()
    set({ ...historyPatch(s), theme: { ...s.theme, overrides: presetOverrides(id) } })
  },

  align: (where) => {
    const s = get()
    const w = s.widgets.find((x) => x.id === s.selectedId)
    if (!w) return
    const pos = {
      left: { x: 0 },
      "center-x": { x: Math.round((CANVAS_W - w.w) / 2) },
      right: { x: CANVAS_W - w.w },
      top: { y: 0 },
      "center-y": { y: Math.round((s.canvasH - w.h) / 2) },
      bottom: { y: s.canvasH - w.h },
    }[where]
    get().setGeometry(w.id, pos)
  },

  undo: () => {
    const s = get()
    const prev = s.past[s.past.length - 1]
    if (!prev) return
    set({
      widgets: prev.widgets,
      theme: prev.theme,
      canvasH: prev.canvasH,
      selectedId: prev.widgets.some((w) => w.id === s.selectedId) ? s.selectedId : null,
      past: s.past.slice(0, -1),
      future: [snapshotOf(s), ...s.future],
      coalesce: null,
    })
  },

  redo: () => {
    const s = get()
    const next = s.future[0]
    if (!next) return
    set({
      widgets: next.widgets,
      theme: next.theme,
      canvasH: next.canvasH,
      selectedId: next.widgets.some((w) => w.id === s.selectedId) ? s.selectedId : null,
      past: pushPast(s.past, snapshotOf(s)),
      future: s.future.slice(1),
      coalesce: null,
    })
  },

  replaceAll: (data) => {
    const s = get()
    set({
      widgets: data.widgets,
      theme: data.theme,
      canvasH: data.canvasH,
      selectedId: null,
      past: pushPast(s.past, snapshotOf(s)),
      future: [],
      coalesce: null,
    })
  },

  resetDashboard: () => {
    const s = get()
    set({
      widgets: createDefaultWidgets(),
      theme: s.theme,
      canvasH: DEFAULT_CANVAS_H,
      selectedId: null,
      past: pushPast(s.past, snapshotOf(s)),
      future: [],
      coalesce: null,
    })
  },
}))

// Leaving browser fullscreen (Esc, or the browser UI) also leaves present mode.
if (typeof document !== "undefined") {
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && useDashboard.getState().present) useDashboard.setState({ present: false })
  })
}

// Autosave (debounced). Failures are swallowed inside saveState.
let timer: number | undefined
useDashboard.subscribe((s, prev) => {
  if (
    s.widgets === prev.widgets &&
    s.theme === prev.theme &&
    s.canvasH === prev.canvasH &&
    s.showGrid === prev.showGrid &&
    s.snap === prev.snap
  )
    return
  window.clearTimeout(timer)
  timer = window.setTimeout(() => saveState(useDashboard.getState()), 300)
})
