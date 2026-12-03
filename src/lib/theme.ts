import type { CSSProperties } from "react"

import type { ThemeState } from "@/store/dashboard"
import { CHART_SWATCH_TOKENS, findChartPalette } from "@/lib/chart-palettes"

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
  ...CHART_SWATCH_TOKENS.map((token, i) => ({ token, label: `Chart ${i + 1}` })),
]

// Tokens offered as one-click swatches in the widget inspector.
export const SWATCH_TOKENS = ["primary", "secondary", "muted", "accent", "card", "background", "destructive", ...CHART_SWATCH_TOKENS]

/** Inline custom properties shared by the editor and presentation artboards. */
export function themeVars({ mode, overrides, chartPalette }: ThemeState): CSSProperties {
  const s: Record<string, string> = {}
  for (const [token, value] of Object.entries(overrides[mode])) {
    if (value) s[`--${token}`] = value
  }
  const palette = findChartPalette(chartPalette)
  if (palette) {
    palette[mode].forEach((color, i) => { s[`--chart-${i + 1}`] = color })
  } else {
    // Extend the base chart tokens with alternating shades that follow custom theme colors.
    const lightness = mode === "dark" ? [0.60, 0.88, 0.64, 0.84, 0.57, 0.77, 0.67] : [0.58, 0.37, 0.65, 0.44, 0.62, 0.40, 0.54]
    lightness.forEach((l, i) => {
      const source = CHART_SWATCH_TOKENS[i % CHART_SWATCH_TOKENS.length]
      s[`--chart-${i + 6}`] = `oklch(from var(--${source}) ${l} calc(c * 0.7) h)`
    })
  }
  return s as CSSProperties
}
