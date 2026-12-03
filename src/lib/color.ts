// Resolves any CSS color (oklch, var(--token), hex) to a #rrggbb string using a 1x1 canvas,
// so native <input type="color"> swatches can show theme tokens.
const TOKEN = /^var\((--[\w-]+)\)$/
let ctx: CanvasRenderingContext2D | null | undefined

export function cssColorToHex(value: string): string | null {
  if (/^#[0-9a-f]{6}$/i.test(value)) return value.toLowerCase()
  if (ctx === undefined) ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
  if (!ctx) return null
  ctx.fillStyle = "#000000"
  ctx.fillStyle = value // invalid values are ignored by the canvas
  ctx.clearRect(0, 0, 1, 1)
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
  if (a === 0) return null
  return "#" + [r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")
}

// Resolve a value against the artboard's computed custom properties (theme overrides included).
export function resolveColor(value: string, scope: Element | null = document.querySelector("[data-artboard]")): string {
  const v = value.trim()
  const m = TOKEN.exec(v)
  const css = m ? (scope ? getComputedStyle(scope).getPropertyValue(m[1]).trim() : "") : v
  return (css && cssColorToHex(css)) || "#000000"
}
