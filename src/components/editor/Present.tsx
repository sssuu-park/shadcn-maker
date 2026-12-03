import { useEffect, useState } from "react"

import { themeVars } from "@/lib/theme"
import { cn } from "@/lib/utils"
import { WidgetNode } from "@/components/editor/Canvas"
import { CANVAS_H, CANVAS_W, useDashboard } from "@/store/dashboard"

const noop = () => {}

// Full-viewport presentation of the artboard: no editor chrome, no grid, widgets stay interactive.
export function PresentView() {
  const widgets = useDashboard((s) => s.widgets)
  const theme = useDashboard((s) => s.theme)
  const stopPresent = useDashboard((s) => s.stopPresent)
  const [vp, setVp] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))

  useEffect(() => {
    const onResize = () => setVp({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [])

  // Fit the 1920×1080 artboard inside the viewport; letterbox areas take the theme background.
  const scale = Math.min(vp.w / CANVAS_W, vp.h / CANVAS_H)

  return (
    <div
      className={cn("fixed inset-0 flex items-center justify-center overflow-hidden bg-background text-foreground", theme.mode === "dark" && "dark")}
      style={themeVars(theme.overrides[theme.mode])}
    >
      <div className="relative shrink-0" style={{ width: CANVAS_W * scale, height: CANVAS_H * scale }}>
        <div
          data-present-artboard
          className="absolute top-0 left-0 origin-top-left overflow-hidden bg-background text-foreground"
          style={{ width: CANVAS_W, height: CANVAS_H, transform: `scale(${scale})` }}
        >
          {widgets.map((w) => (
            <WidgetNode key={w.id} widget={w} selected={false} preview zoom={1} onDown={noop} onEdit={noop} />
          ))}
        </div>
      </div>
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
        "absolute top-3 right-3 z-50 rounded-md border bg-background/90 px-3 py-1.5 text-xs text-foreground shadow-md transition-opacity duration-500",
        visible ? "opacity-100" : "pointer-events-none opacity-0",
      )}
    >
      Exit (Esc)
    </button>
  )
}
