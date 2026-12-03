import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from "react"

import { themeVars } from "@/lib/theme"
import { cn } from "@/lib/utils"
import { CANVAS_W, FOLD_H, GRID, MIN_W, minWidgetHeight, useDashboard, type Snapshot, type WidgetInstance } from "@/store/dashboard"
import { contentStyle, frameClass, frameStyle } from "@/widgets/frame-style"
import { ChartBlock } from "@/charts/ChartBlock"
import { buildSettings } from "@/charts/settings"
import { WIDGET_MAP } from "@/widgets/registry"

type DragKind = "move" | "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw"

const HANDLES: { kind: Exclude<DragKind, "move">; x: number; y: number; cursor: string }[] = [
  { kind: "nw", x: 0, y: 0, cursor: "nwse-resize" },
  { kind: "n", x: 0.5, y: 0, cursor: "ns-resize" },
  { kind: "ne", x: 1, y: 0, cursor: "nesw-resize" },
  { kind: "e", x: 1, y: 0.5, cursor: "ew-resize" },
  { kind: "se", x: 1, y: 1, cursor: "nwse-resize" },
  { kind: "s", x: 0.5, y: 1, cursor: "ns-resize" },
  { kind: "sw", x: 0, y: 1, cursor: "nesw-resize" },
  { kind: "w", x: 0, y: 0.5, cursor: "ew-resize" },
]

const GRID_BG: CSSProperties = {
  backgroundImage:
    "linear-gradient(to right, color-mix(in oklab, var(--foreground) 6%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in oklab, var(--foreground) 6%, transparent) 1px, transparent 1px)",
  backgroundSize: "40px 40px",
}

const snapTo = (v: number, snap: boolean) => (snap ? Math.round(v / GRID) * GRID : Math.round(v))

function computeGeometry(kind: DragKind, o: WidgetInstance, dx: number, dy: number, snap: boolean, canvasH: number) {
  if (kind === "move") {
    return {
      x: Math.min(Math.max(0, snapTo(o.x + dx, snap)), CANVAS_W - o.w),
      y: Math.min(Math.max(0, snapTo(o.y + dy, snap)), canvasH - o.h),
      w: o.w,
      h: o.h,
    }
  }
  const left = kind.includes("w")
  const right = kind.includes("e")
  const top = kind.includes("n")
  const bottom = kind.includes("s")
  let l = o.x
  let r = o.x + o.w
  let t = o.y
  let b = o.y + o.h
  if (left) l = Math.min(Math.max(0, snapTo(o.x + dx, snap)), r - MIN_W)
  if (right) r = Math.min(CANVAS_W, Math.max(snapTo(o.x + o.w + dx, snap), l + MIN_W))
  const minHeight = minWidgetHeight(o.type)
  if (top) t = Math.min(Math.max(0, snapTo(o.y + dy, snap)), b - minHeight)
  if (bottom) b = Math.min(canvasH, Math.max(snapTo(o.y + o.h + dy, snap), t + minHeight))
  return { x: l, y: t, w: r - l, h: b - t }
}

export function Canvas() {
  const widgets = useDashboard((s) => s.widgets)
  const canvasH = useDashboard((s) => s.canvasH)
  const selectedId = useDashboard((s) => s.selectedId)
  const zoom = useDashboard((s) => s.zoom)
  const zoomMode = useDashboard((s) => s.zoomMode)
  const showGrid = useDashboard((s) => s.showGrid)
  const preview = useDashboard((s) => s.preview)
  const theme = useDashboard((s) => s.theme)
  const [editingId, setEditingId] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // Zoom to fit: width-based, so a tall artboard scrolls vertically instead of shrinking.
  // Recomputed whenever the viewport resizes while in fit mode.
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const fit = () => {
      const st = useDashboard.getState()
      if (st.zoomMode !== "fit") return
      st.setFitZoom((el.clientWidth - 160) / CANVAS_W)
    }
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    fit()
    return () => ro.disconnect()
  }, [zoomMode])

  useEffect(() => {
    if (preview) setEditingId(null)
  }, [preview])

  const beginDrag = (e: RPointerEvent, id: string, kind: DragKind) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    // preventDefault keeps focus in inspector fields, so release it for keyboard shortcuts.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    const st = useDashboard.getState()
    if (st.selectedId !== id) st.select(id)
    const target = st.widgets.find((w) => w.id === id)
    if (!target) return
    const base: Snapshot = { widgets: st.widgets, theme: st.theme, canvasH: st.canvasH }
    const startX = e.clientX
    const startY = e.clientY
    let moved = false

    const onMove = (ev: PointerEvent) => {
      const cur = useDashboard.getState()
      const dx = (ev.clientX - startX) / cur.zoom
      const dy = (ev.clientY - startY) / cur.zoom
      if (!moved && Math.hypot(dx, dy) * cur.zoom < 3) return
      moved = true
      cur.setGeometry(id, computeGeometry(kind, target, dx, dy, cur.snap, cur.canvasH), { record: false })
    }
    const onUp = () => {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onUp)
      useDashboard.getState().commitSince(base)
    }
    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
    window.addEventListener("pointercancel", onUp)
  }

  // Bottom edge handle: drags the artboard height, snapped to the 8px grid. One undo step per drag.
  const beginResizeHeight = (e: RPointerEvent) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    const st = useDashboard.getState()
    const base: Snapshot = { widgets: st.widgets, theme: st.theme, canvasH: st.canvasH }
    const startY = e.clientY
    const startH = st.canvasH

    const onMove = (ev: PointerEvent) => {
      const cur = useDashboard.getState()
      const dy = (ev.clientY - startY) / cur.zoom
      cur.setCanvasH(startH + dy, { record: false })
    }
    const onUp = () => {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onUp)
      useDashboard.getState().commitSince(base)
    }
    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
    window.addEventListener("pointercancel", onUp)
  }

  const onArtboardDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return
    useDashboard.getState().select(null)
    setEditingId(null)
  }

  const artboardStyle: CSSProperties = {
    width: CANVAS_W,
    height: canvasH,
    transform: `scale(${zoom})`,
    ...themeVars(theme),
    ...(showGrid ? GRID_BG : {}),
  }

  const editing = editingId ? widgets.find((w) => w.id === editingId) : undefined
  // Fold guides at every full screen height (1080, 2160, …) that sits strictly above the bottom edge.
  const folds = Array.from({ length: Math.max(0, Math.ceil(canvasH / FOLD_H) - 1) }, (_, i) => (i + 1) * FOLD_H)

  return (
    <div ref={containerRef} className="relative min-h-0 min-w-0 flex-1 overflow-auto bg-muted/60">
      <div className="flex min-h-full min-w-full p-12">
        <div className="relative m-auto shrink-0" style={{ width: CANVAS_W * zoom, height: canvasH * zoom }}>
          <div className="absolute left-0 whitespace-nowrap text-xs text-muted-foreground" style={{ top: -22 }}>
            27&quot; FHD · 1920×{canvasH}
          </div>
          <div
            data-artboard
            className={cn(
              "absolute top-0 left-0 origin-top-left overflow-hidden bg-background text-foreground shadow-xl ring-1 ring-border",
              theme.mode === "dark" && "dark",
            )}
            style={artboardStyle}
            onPointerDown={onArtboardDown}
          >
            {folds.map((y, i) => (
              <FoldGuide key={y} y={y} index={i + 1} zoom={zoom} />
            ))}
            {widgets.map((w) => (
              <WidgetNode
                key={w.id}
                widget={w}
                selected={w.id === selectedId}
                preview={preview}
                zoom={zoom}
                onDown={beginDrag}
                onEdit={() => setEditingId(w.id)}
              />
            ))}
            {editing && (
              <InlineEditor
                key={editing.id}
                widget={editing}
                field={WIDGET_MAP[editing.type]?.primaryText ?? ""}
                onDone={() => setEditingId(null)}
              />
            )}
          </div>
          <div
            role="separator"
            aria-orientation="horizontal"
            aria-label="Resize canvas height"
            title="Drag to change the artboard height (snaps to 8px)"
            className="absolute left-0 flex h-3 w-full cursor-ns-resize items-center justify-center"
            style={{ top: canvasH * zoom - 6 }}
            onPointerDown={beginResizeHeight}
          >
            <div className="h-1 w-16 rounded-full bg-muted-foreground/50 hover:bg-muted-foreground" />
          </div>
        </div>
      </div>
    </div>
  )
}

// Dashed line at a screen boundary inside the editor view. Not rendered in Present mode.
function FoldGuide({ y, index, zoom }: { y: number; index: number; zoom: number }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute left-0 w-full border-t-2 border-dashed border-blue-500/50"
      style={{ top: y }}
    >
      <span
        className="absolute right-2 rounded bg-background/80 px-1 font-medium text-blue-600 dark:text-blue-400"
        style={{ bottom: 4, fontSize: 14 / zoom, lineHeight: 1.2, padding: `${2 / zoom}px ${4 / zoom}px` }}
      >
        Fold {index} · {y}
      </span>
    </div>
  )
}

export function WidgetNode({
  widget: w,
  selected,
  preview,
  zoom,
  onDown,
  onEdit,
}: {
  widget: WidgetInstance
  selected: boolean
  preview: boolean
  zoom: number
  onDown: (e: RPointerEvent, id: string, kind: DragKind) => void
  onEdit: () => void
}) {
  const def = WIDGET_MAP[w.type]
  const Comp = def?.component
  return (
    <div className="absolute" style={{ left: w.x, top: w.y, width: w.w, height: w.h }} data-widget={w.id} data-widget-type={w.type}>
      <div
        className={cn("absolute inset-0 overflow-hidden", !preview && "pointer-events-none", frameClass(w.props))}
        style={frameStyle(w.props)}
      >
        <div className="absolute" style={contentStyle(w.props)}>
          {def?.chart ? <ChartBlock kind={def.chart.kind} s={w.chart ?? buildSettings(def.chart)} /> : Comp && <Comp {...w.props} />}
        </div>
      </div>
      {!preview && (
        <div
          className="absolute inset-0 cursor-move"
          onPointerDown={(e) => onDown(e, w.id, "move")}
          onDoubleClick={() => def?.primaryText && onEdit()}
        />
      )}
      {selected && !preview && (
        <>
          <div
            className="pointer-events-none absolute inset-0"
            style={{ outline: `${2 / zoom}px solid #3b82f6`, outlineOffset: `${2 / zoom}px`, borderRadius: w.props.radius ? `${Number(w.props.radius)}px` : undefined }}
          />
          {HANDLES.map((h) => (
            <div
              key={h.kind}
              className="absolute rounded-[2px] border border-blue-500 bg-white"
              style={{
                left: `${h.x * 100}%`,
                top: `${h.y * 100}%`,
                width: 10 / zoom,
                height: 10 / zoom,
                marginLeft: -5 / zoom,
                marginTop: -5 / zoom,
                cursor: h.cursor,
              }}
              onPointerDown={(e) => onDown(e, w.id, h.kind)}
            />
          ))}
        </>
      )}
      {selected && preview && (
        <div className="pointer-events-none absolute inset-0" style={{ outline: `${2 / zoom}px solid #3b82f6` }} />
      )}
    </div>
  )
}

function InlineEditor({ widget, field, onDone }: { widget: WidgetInstance; field: string; onDone: () => void }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const finished = useRef(false)
  useEffect(() => {
    ref.current?.focus()
    ref.current?.select()
  }, [])
  const finish = (value: string | null) => {
    if (finished.current) return
    finished.current = true
    if (value !== null) useDashboard.getState().setProp(widget.id, field, value)
    onDone()
  }
  return (
    <textarea
      ref={ref}
      aria-label="Edit text"
      defaultValue={String(widget.props[field] ?? "")}
      className="absolute z-10 resize-none rounded-xl border-2 border-blue-500 bg-background p-3 text-lg text-foreground outline-none"
      style={{ left: widget.x, top: widget.y, width: widget.w, height: widget.h }}
      onPointerDown={(e) => e.stopPropagation()}
      onBlur={(e) => finish(e.currentTarget.value)}
      onKeyDown={(e) => {
        if (e.key === "Escape") finish(null)
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.blur()
      }}
    />
  )
}
