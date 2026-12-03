import { useRef } from "react"
import { Download, Eye, Grid3x3, Magnet, Maximize, Minus, PanelLeft, PanelLeftClose, PanelRight, PanelRightClose, Plus, Redo2, RotateCcw, Undo2, Upload } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Toggle } from "@/components/ui/toggle"
import { CANVAS_W, parseLayout, useDashboard, ZOOM_MAX, ZOOM_MIN } from "@/store/dashboard"
import { usePanels } from "@/store/panels"

const ZOOM_PRESETS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2]

export function Toolbar() {
  const zoom = useDashboard((s) => s.zoom)
  const zoomMode = useDashboard((s) => s.zoomMode)
  const showGrid = useDashboard((s) => s.showGrid)
  const snap = useDashboard((s) => s.snap)
  const preview = useDashboard((s) => s.preview)
  const canUndo = useDashboard((s) => s.past.length > 0)
  const canRedo = useDashboard((s) => s.future.length > 0)
  const fileRef = useRef<HTMLInputElement>(null)
  const leftOpen = usePanels((s) => s.left)
  const rightOpen = usePanels((s) => s.right)

  const zoomValue = zoomMode === "fit" ? "fit" : String(zoom)
  const stepZoom = (dir: 1 | -1) => {
    const st = useDashboard.getState()
    const next = dir > 0 ? ZOOM_PRESETS.find((z) => z > st.zoom + 0.001) : [...ZOOM_PRESETS].reverse().find((z) => z < st.zoom - 0.001)
    st.setZoom(next ?? (dir > 0 ? ZOOM_MAX : ZOOM_MIN))
  }

  const exportJson = () => {
    const st = useDashboard.getState()
    const blob = new Blob(
      [JSON.stringify({ version: 1, canvas: { width: CANVAS_W, height: st.canvasH }, widgets: st.widgets, theme: st.theme }, null, 2)],
      { type: "application/json" },
    )
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "shadcn-dashboard.json"
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const importJson = async (file: File) => {
    try {
      const data = parseLayout(JSON.parse(await file.text()))
      if (!data) throw new Error("no widgets found")
      useDashboard.getState().replaceAll(data)
    } catch (err) {
      window.alert(`Could not import this file: ${(err as Error).message}`)
    }
  }

  return (
    <header className="flex shrink-0 flex-wrap items-center gap-2 border-b bg-background px-3 py-2">
      <Button size="icon-sm" variant="ghost" aria-label={leftOpen ? "Collapse widgets panel" : "Expand widgets panel"} aria-expanded={leftOpen} title={`${leftOpen ? "Collapse" : "Expand"} widgets panel (Ctrl/⌘+B)`} onClick={() => usePanels.getState().toggleLeft()}>
        {leftOpen ? <PanelLeftClose /> : <PanelLeft />}
      </Button>
      <div className="mr-2 flex items-baseline gap-2">
        <span className="font-semibold">shadcn Dashboard Maker</span>
        <span className="hidden text-xs text-muted-foreground 2xl:inline">Delete · Ctrl/⌘+D duplicate · arrows nudge (Shift ×10) · Ctrl/⌘+Z undo</span>
      </div>
      <div className="flex items-center gap-1">
        <Button size="icon-sm" variant="ghost" aria-label="Undo" title="Undo (Ctrl/⌘+Z)" disabled={!canUndo} onClick={() => useDashboard.getState().undo()}>
          <Undo2 />
        </Button>
        <Button size="icon-sm" variant="ghost" aria-label="Redo" title="Redo (Shift+Ctrl/⌘+Z)" disabled={!canRedo} onClick={() => useDashboard.getState().redo()}>
          <Redo2 />
        </Button>
      </div>
      <Separator orientation="vertical" className="h-6" />
      <div className="flex items-center gap-1">
        <Toggle size="sm" pressed={showGrid} onPressedChange={(v) => useDashboard.getState().setShowGrid(v)} aria-label="Toggle grid" title="Show grid">
          <Grid3x3 /> Grid
        </Toggle>
        <Toggle size="sm" pressed={snap} onPressedChange={(v) => useDashboard.getState().setSnap(v)} aria-label="Toggle snap" title="Snap to 8px">
          <Magnet /> Snap 8px
        </Toggle>
        <Toggle size="sm" pressed={preview} onPressedChange={(v) => useDashboard.getState().setPreview(v)} aria-label="Toggle preview" title="Preview: widgets are interactive">
          <Eye /> Preview
        </Toggle>
      </div>
      <Separator orientation="vertical" className="h-6" />
      <div className="flex items-center gap-1">
        <Button size="icon-sm" variant="ghost" aria-label="Zoom out" onClick={() => stepZoom(-1)}>
          <Minus />
        </Button>
        <Select
          value={zoomValue}
          onValueChange={(v) => (v === "fit" ? useDashboard.getState().setZoomMode("fit") : useDashboard.getState().setZoom(Number(v)))}
        >
          <SelectTrigger size="sm" className="w-28" aria-label="Zoom level">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="fit">Fit</SelectItem>
            {[0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((z) => (
              <SelectItem key={z} value={String(z)}>
                {Math.round(z * 100)}%
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button size="icon-sm" variant="ghost" aria-label="Zoom in" onClick={() => stepZoom(1)}>
          <Plus />
        </Button>
      </div>
      <div className="ml-auto flex items-center gap-1">
        <Button size="icon-sm" variant="ghost" aria-label={rightOpen ? "Collapse inspector panel" : "Expand inspector panel"} aria-expanded={rightOpen} title={`${rightOpen ? "Collapse" : "Expand"} inspector panel (Ctrl/⌘+.)`} onClick={() => usePanels.getState().toggleRight()}>
          {rightOpen ? <PanelRightClose /> : <PanelRight />}
        </Button>
        <Button size="sm" variant="outline" onClick={() => useDashboard.getState().startPresent()} title="Present (F or Ctrl/⌘+Enter)">
          <Maximize /> Present
        </Button>
        <Button size="sm" variant="outline" onClick={exportJson}>
          <Download /> Export
        </Button>
        <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()}>
          <Upload /> Import
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-label="Import layout file"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void importJson(f)
            e.target.value = ""
          }}
        />
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            if (window.confirm("Reset to the sample dashboard? Your current layout will be replaced (Undo still works).")) {
              useDashboard.getState().resetDashboard()
            }
          }}
        >
          <RotateCcw /> Reset
        </Button>
      </div>
    </header>
  )
}
