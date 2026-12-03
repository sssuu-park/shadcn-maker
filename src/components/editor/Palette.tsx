import { useMemo, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react"
import { createPortal } from "react-dom"
import { ChevronDown, Search } from "lucide-react"

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"

import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { CANVAS_W, useDashboard } from "@/store/dashboard"
import { widgetsByCategory, WIDGET_MAP } from "@/widgets/registry"

interface Ghost {
  label: string
  x: number
  y: number
}

export function Palette() {
  const [query, setQuery] = useState("")
  const [ghost, setGhost] = useState<Ghost | null>(null)
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const groups = useMemo(() => widgetsByCategory(query), [query])

  // Pointer-based drag so it works the same with mouse, pen and touch. A press without movement
  // adds the widget at the artboard center.
  const startDrag = (e: RPointerEvent<HTMLButtonElement>, type: string) => {
    if (e.button !== 0) return
    const def = WIDGET_MAP[type]
    const startX = e.clientX
    const startY = e.clientY
    let moved = false
    setGhost({ label: def.label, x: startX, y: startY })

    const onMove = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 4) moved = true
      setGhost({ label: def.label, x: ev.clientX, y: ev.clientY })
    }
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onUp)
      setGhost(null)
      const st = useDashboard.getState()
      const art = document.querySelector("[data-artboard]")
      if (!art) return
      const r = art.getBoundingClientRect()
      if (!moved) {
        st.addWidget(type, (CANVAS_W - def.size.w) / 2, (st.canvasH - def.size.h) / 2)
        return
      }
      const inside = ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom
      if (inside) {
        st.addWidget(type, (ev.clientX - r.left) / st.zoom - def.size.w / 2, (ev.clientY - r.top) / st.zoom - def.size.h / 2)
      }
    }
    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
    window.addEventListener("pointercancel", onUp)
  }

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, type: string) => {
    if (e.key !== "Enter" && e.key !== " ") return
    e.preventDefault()
    const def = WIDGET_MAP[type]
    const st = useDashboard.getState()
    st.addWidget(type, (CANVAS_W - def.size.w) / 2, (st.canvasH - def.size.h) / 2)
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="space-y-2 border-b p-3">
        <div className="text-sm font-semibold">Widgets</div>
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search components…"
            className="pl-8"
            aria-label="Search widgets"
          />
        </div>
        <p className="text-xs text-muted-foreground">Drag onto the artboard, or click to add at center.</p>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-2 p-3">
          {groups.length === 0 && <p className="text-sm text-muted-foreground">No widgets match “{query}”.</p>}
          {groups.map((g) => (
            <Collapsible key={g.id} open={!!query || open[g.id] !== false} onOpenChange={(v) => setOpen((o) => ({ ...o, [g.id]: v }))} aria-label={g.label}>
              <CollapsibleTrigger className="group flex w-full items-center justify-between rounded-md px-1.5 py-1 text-xs font-medium tracking-wide text-muted-foreground uppercase hover:bg-accent">
                <span>
                  {g.label} <span className="font-normal">({g.items.length})</span>
                </span>
                <ChevronDown className="size-4 transition-transform group-data-[state=closed]:-rotate-90" />
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-1 grid gap-1">
                {g.items.map((w) => {
                  const Icon = w.icon
                  return (
                    <button
                      key={w.type}
                      type="button"
                      data-palette-item={w.type}
                      title={w.description}
                      onPointerDown={(e) => startDrag(e, w.type)}
                      onKeyDown={(e) => onKey(e, w.type)}
                      className="flex w-full touch-none cursor-grab items-center gap-2.5 rounded-md border bg-card px-2 py-1.5 text-left text-sm transition-colors select-none hover:bg-accent active:cursor-grabbing"
                    >
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-md border bg-muted/50">
                        {Icon && <Icon className="size-4 text-muted-foreground" />}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{w.label}</span>
                      <span className="shrink-0 text-[10px] text-muted-foreground tabular-nums">
                        {w.size.w}×{w.size.h}
                      </span>
                    </button>
                  )
                })}
              </CollapsibleContent>
            </Collapsible>
          ))}
        </div>
      </ScrollArea>
      {ghost &&
        createPortal(
          <div
            className="pointer-events-none fixed z-50 rounded-md border bg-background px-2.5 py-1 text-sm shadow-lg"
            style={{ left: ghost.x + 14, top: ghost.y + 14 }}
          >
            {ghost.label}
          </div>,
          document.body,
        )}
    </div>
  )
}
