import type { CSSProperties } from "react"

import { num, str, type Props } from "@/widgets/types"

// Maps per-widget props onto the widget frame. Cards and charts inside the frame read
// --card / --border / --radius / --chart-N, so overriding those variables restyles the shadcn block.
export function frameStyle(p: Props): CSSProperties {
  const s: Record<string, string | number> = {}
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
    s["outline"] = `1px solid ${border}`
    s["outlineOffset"] = "-1px"
  }
  for (let n = 1; n <= 5; n++) {
    const c = str(p, `c${n}`)
    if (c) s[`--chart-${n}`] = c
  }
  // shadcn cards use rounded-xl = var(--radius) + 4px, so the inner radius is kept 4px smaller.
  const radius = Math.max(0, num(p, "radius", 12))
  s["borderRadius"] = `${radius}px`
  s["--radius"] = `${Math.max(0, radius - 4)}px`
  s["opacity"] = Math.min(100, Math.max(0, num(p, "opacity", 100))) / 100
  return s as CSSProperties
}

export function frameClass(p: Props): string {
  const shadow = str(p, "shadow", "none")
  return shadow === "none" ? "" : `shadow-${shadow}`
}

// Inner content inset by the padding prop.
export function contentStyle(p: Props): CSSProperties {
  const pad = Math.max(0, num(p, "padding", 0))
  return { inset: pad }
}
