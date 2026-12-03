import { useEffect, useState } from "react"

import { themeVars } from "@/lib/theme"
import { cn } from "@/lib/utils"
import { WidgetNode } from "@/components/editor/Canvas"
import { CANVAS_W, FOLD_H, useDashboard } from "@/store/dashboard"

const noop = () => {}

// Full-viewport presentation of the artboard: no editor chrome, no grid, widgets stay interactive.
export function PresentView() {
  const widgets = useDashboard((s) => s.widgets)
  const theme = useDashboard((s) => s.theme)
  const canvasH = useDashboard((s) => s.canvasH)
  const stopPresent = useDashboard((s) => s.stopPresent)
  const [vp, setVp] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))

  useEffect(() => {
    const onResize = () => setVp({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [])

  // One fold: fit the whole artboard inside the viewport (letterboxed), as before.
  // Taller artboards: scale to the viewport width (1:1 on a 1920-wide screen) and scroll vertically.
  const tall = canvasH > FOLD_H
  const scale = tall ? vp.w / CANVAS_W : Math.min(vp.w / CANVAS_W, vp.h / FOLD_H)

  return (
    <div
      className={cn("fixed inset-0 overflow-x-hidden overflow-y-auto bg-background text-foreground", theme.mode === "dark" && "dark")}
      style={themeVars(theme.overrides[theme.mode])}
    >
      <div className="flex min-h-full">
        <div className="relative m-auto shrink-0" style={{ width: CANVAS_W * scale, height: canvasH * scale }}>
          <div
            data-present-artboard
            className="absolute top-0 left-0 origin-top-left overflow-hidden bg-background text-foreground"
            style={{ width: CANVAS_W, height: canvasH, transform: `scale(${scale})` }}
          >
            {widgets.map((w) => (
              <WidgetNode key={w.id} widget={w} selected={false} preview zoom={1} onDown={noop} onEdit={noop} />
            ))}
          </div>
        </div>
      </div>
      {/* Outside the scroll container so the Exit button stays put while the page scrolls. */}
      <ExitHint onExit={stopPresent} />
    </div>
  )
}

// Shown on load and on every mouse move, then fades out after 2s.
function ExitHint({ onExit }: { onExit: () => void }) {
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    let timer = window.setTimeout(() => setVisible(false), 2000)
    const onMove = () => {
      setVisible(true)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setVisible(false), 2000)
    }
    window.addEventListener("pointermove", onMove)
    return () => {
      window.removeEventListener("pointermove", onMove)
      window.clearTimeout(timer)
    }
  }, [])
  return (
    <button
      type="button"
      onClick={onExit}
      aria-label="Exit present mode"
      className={cn(
        "fixed top-3 right-3 z-50 rounded-md border bg-background/90 px-3 py-1.5 text-xs text-foreground shadow-md transition-opacity duration-500",
        visible ? "opacity-100" : "pointer-events-none opacity-0",
      )}
    >
      Exit (Esc)
    </button>
  )
}
