import type { CSSProperties } from "react"

import type { TokenMap } from "@/store/dashboard"

// Theme tokens editable from the theme panel (shadcn/ui token names, without the leading --).
export const COLOR_TOKENS: { token: string; label: string }[] = [
  { token: "background", label: "Background" },
  { token: "foreground", label: "Foreground" },
  { token: "card", label: "Card" },
  { token: "card-foreground", label: "Card foreground" },
  { token: "primary", label: "Primary" },
  { token: "primary-foreground", label: "Primary foreground" },
  { token: "secondary", label: "Secondary" },
  { token: "muted", label: "Muted" },
  { token: "muted-foreground", label: "Muted foreground" },
  { token: "accent", label: "Accent" },
  { token: "border", label: "Border" },
  { token: "destructive", label: "Destructive" },
  { token: "chart-1", label: "Chart 1" },
  { token: "chart-2", label: "Chart 2" },
  { token: "chart-3", label: "Chart 3" },
  { token: "chart-4", label: "Chart 4" },
  { token: "chart-5", label: "Chart 5" },
]

// Tokens offered as one-click swatches in the widget inspector.
export const SWATCH_TOKENS = ["primary", "secondary", "muted", "accent", "card", "background", "destructive", "chart-1", "chart-2", "chart-3", "chart-4", "chart-5"]

/** Inline custom properties applied to the artboard so overrides cascade to every shadcn component. */
export function themeVars(overrides: TokenMap): CSSProperties {
  const s: Record<string, string> = {}
  for (const [token, value] of Object.entries(overrides)) {
    if (value) s[`--${token}`] = value
  }
  return s as CSSProperties
}
