import type { ReactNode } from "react"
import { ChevronLeft, ChevronRight, PanelLeft, PanelRight } from "lucide-react"

import { cn } from "@/lib/utils"

type Props = {
  side: "left" | "right"
  open: boolean
  onToggle: () => void
  openWidth: string
  label: string
  children: ReactNode
}

// A side panel that collapses to a 44px rail instead of unmounting, so its own state (search text,
// open groups, scroll) survives. The inner box keeps a fixed width so content does not reflow mid-transition.
export function SidePanel({ side, open, onToggle, openWidth, label, children }: Props) {
  const isLeft = side === "left"
  const ExpandIcon = isLeft ? PanelLeft : PanelRight
  const Chevron = isLeft ? ChevronLeft : ChevronRight
  return (
    <aside
      aria-label={label}
      className={cn(
        "relative flex h-full min-h-0 shrink-0 flex-col overflow-hidden bg-background transition-[width] duration-200 ease-out motion-reduce:transition-none",
        open ? openWidth : cn("w-11", isLeft ? "border-r" : "border-l"),
      )}
    >
      <div className={cn("flex h-full min-h-0 flex-col", openWidth, isLeft ? "border-r" : "border-l", !open && "invisible")} inert={!open}>
        {children}
      </div>
      {open ? (
        <button
          type="button"
          onClick={onToggle}
          aria-label={`Hide ${label.toLowerCase()}`}
          aria-expanded={true}
          title={`Collapse ${label.toLowerCase()} (${isLeft ? "Ctrl/⌘+B" : "Ctrl/⌘+."})`}
          className={cn(
            "absolute top-1/2 z-10 flex h-12 w-3.5 -translate-y-1/2 items-center justify-center border bg-background text-muted-foreground shadow-xs hover:bg-accent hover:text-foreground",
            isLeft ? "right-0 rounded-l-md border-r-0" : "left-0 rounded-r-md border-l-0",
          )}
        >
          <Chevron className={cn("size-3", isLeft ? "" : "rotate-180")} />
        </button>
      ) : (
        <div className="flex h-full flex-col items-center gap-2 pt-3">
          <button
            type="button"
            onClick={onToggle}
            aria-label={`Show ${label.toLowerCase()}`}
            aria-expanded={false}
            title={`Expand ${label.toLowerCase()} (${isLeft ? "Ctrl/⌘+B" : "Ctrl/⌘+."})`}
            className="flex size-8 items-center justify-center rounded-md border bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <ExpandIcon className="size-4" />
          </button>
          <span className="sr-only">{label} collapsed</span>
        </div>
      )}
    </aside>
  )
}
