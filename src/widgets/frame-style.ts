import type { CSSProperties } from "react"

import { str, type Props } from "@/widgets/types"

// Maps per-widget color props onto the widget frame. Cards and charts inside the frame read
// --card / --border / --chart-N, so overriding those variables recolors the shadcn block itself.
export function frameStyle(p: Props): CSSProperties {
  const s: Record<string, string> = {}
  const bg = str(p, "bg")
  const fg = str(p, "fg")
  const border = str(p, "border")
  if (bg) {
    s["--card"] = bg
    s["backgroundColor"] = bg
  }
  if (fg) {
    s["--card-foreground"] = fg
    s["color"] = fg
  }
  if (border) {
    s["--border"] = border
    s["boxShadow"] = `inset 0 0 0 1px ${border}`
  }
  for (let n = 1; n <= 5; n++) {
    const c = str(p, `c${n}`)
    if (c) s[`--chart-${n}`] = c
  }
  return s as CSSProperties
}
