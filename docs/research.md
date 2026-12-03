# shadcn/ui research (Vite + React + TypeScript, Charts, Dashboard)

Verified 2026-12-03 against:
- https://ui.shadcn.com/docs/components (component list), per-component doc pages
- https://ui.shadcn.com/r/index.json (65 `registry:ui` items)
- https://ui.shadcn.com/r/styles/new-york-v4/registry.json (471 items: ui, block, example, font, theme, internal)
- https://ui.shadcn.com/charts, https://ui.shadcn.com/docs/components/chart, https://ui.shadcn.com/docs/installation/vite, https://ui.shadcn.com/docs/components-json, https://ui.shadcn.com/schema.json

## 1. Install setup for Vite + React + TypeScript

Recommended (current docs):

```bash
pnpm dlx shadcn@latest init -t vite        # or: npx shadcn@latest init -t vite
# monorepo: add --monorepo
# with a preset: npx shadcn@latest init --preset [CODE] --template vite
npx shadcn@latest add button card          # add components later
```

The `init -t vite` flow scaffolds a new Vite project (base, preset, monorepo prompts). For an existing project the docs use the manual steps below, then `npx shadcn@latest init`:

1. Tailwind v4 (CSS-first, no `tailwind.config.js`): `npm install tailwindcss @tailwindcss/vite`; `src/index.css` contains only `@import "tailwindcss";`.
2. Path alias `@/*` -> `./src/*` in `tsconfig.json` AND `tsconfig.app.json` (`"baseUrl": "."` + `"paths"`). Vite splits TS config across files, so both are needed.
3. `npm install -D @types/node`; `vite.config.ts`: `plugins: [react(), tailwindcss()]` and `resolve.alias: { "@": path.resolve(__dirname, "./src") }` (imports `path` from "path").
4. `npx shadcn@latest init` writes `components.json` and `src/index.css` theme tokens, then `npx shadcn@latest add button`.

Gotchas:
- Use `npx shadcn@latest` (not the old `shadcn-ui` package). The current CLI package is `shadcn`.
- The current flow generates Tailwind v4 CSS-first setup (`@import "tailwindcss"`); set `tailwind.css` in components.json to the entry CSS file. (Whether `tailwind.config` is left empty for v4 was not verified.)
- `components.json` schema (https://ui.shadcn.com/schema.json) fields: `style` (enum incl. `new-york`, `radix-*`, `base-*`, `aria-*`; the registry dir used here is `new-york-v4`), `tailwind.{config,css,baseColor,cssVariables,prefix}`, `iconLibrary`, `aliases.{utils,components,ui,lib,hooks}` (required: `utils`, `components`), `menuColor`, `menuAccent`, `rtl`, `registries`, `rsc`, `tsx`.
- Components land under the `aliases.ui`/`aliases.components` path (docs examples: `@/components/ui/<name>`); `cn()` comes from the `utils` registry item.
- Charts need the `recharts` dependency (installed by `add chart`) and the `card` component (auto-installed as a registryDependency).
- Recharts v3 is current (chart.tsx depends on `recharts@3.8.0`). In v3 use `var(--chart-1)` not `hsl(var(--chart-1))` in tokens; keep a height/`min-h-*`/`aspect-*` on `ChartContainer` so ResponsiveContainer can measure.
- Monorepo: `npx shadcn@latest add card -c apps/web`.

## 2. Full component list (`registry:ui`, install with `npx shadcn@latest add <name>`)

Verdict for draggable dashboard widgets: `yes` = a widget body; `as-container` = hosts children, usable as the widget frame; `no` = control, overlay, navigation, or app chrome.

| Component | Install | Description (from docs) | Widget? |
|---|---|---|---|
| accordion | `npx shadcn@latest add accordion` | A vertically stacked set of interactive headings that each reveal a section of content. | as-container |
| alert | `npx shadcn@latest add alert` | Displays a callout for user attention. | yes |
| alert-dialog | `npx shadcn@latest add alert-dialog` | A modal dialog that interrupts the user with important content and expects a response. | no |
| aspect-ratio | `npx shadcn@latest add aspect-ratio` | Displays content within a desired ratio. | as-container |
| attachment | `npx shadcn@latest add attachment` | Displays a file or image attachment with media, metadata, upload state, and actions. | no |
| avatar | `npx shadcn@latest add avatar` | An image element with a fallback for representing the user. | no |
| badge | `npx shadcn@latest add badge` | Displays a badge or a component that looks like a badge. | yes |
| breadcrumb | `npx shadcn@latest add breadcrumb` | Displays the path to the current resource using a hierarchy of links. | no |
| bubble | `npx shadcn@latest add bubble` | Displays conversational content in a message bubble. Supports variants, alignment, grouping, reactions, and collapsible content. | no |
| button | `npx shadcn@latest add button` | Displays a button or a component that looks like a button. | no |
| button-group | `npx shadcn@latest add button-group` | A container that groups related buttons together with consistent styling. | no |
| calendar | `npx shadcn@latest add calendar` | A calendar component that allows users to select a date or a range of dates. | yes |
| card | `npx shadcn@latest add card` | Displays a card with header, content, and footer. | as-container |
| carousel | `npx shadcn@latest add carousel` | A carousel with motion and swipe built using Embla. | as-container |
| chart | `npx shadcn@latest add chart` | Beautiful charts. Built using Recharts. Copy and paste into your apps. | yes |
| checkbox | `npx shadcn@latest add checkbox` | A control that allows the user to toggle between checked and not checked. | no |
| code-block | `npx shadcn@latest add code-block` | Displays code, terminal output and diffs with an optional header, line numbers and a copy button. | yes |
| collapsible | `npx shadcn@latest add collapsible` | An interactive component which expands/collapses a panel. | as-container |
| combobox | `npx shadcn@latest add combobox` | Autocomplete input with a list of suggestions. | no |
| command | `npx shadcn@latest add command` | Command menu for search and quick actions. | no |
| context-menu | `npx shadcn@latest add context-menu` | Displays a menu of actions triggered by a right click. | no |
| dialog | `npx shadcn@latest add dialog` | A window overlaid on either the primary window or another dialog window, rendering the content underneath inert. | no |
| direction | `npx shadcn@latest add direction` | A provider component that sets the text direction for your application. | no |
| drawer | `npx shadcn@latest add drawer` | A drawer component for React. | no |
| dropdown-menu | `npx shadcn@latest add dropdown-menu` | Displays a menu to the user — such as a set of actions or functions — triggered by a button. | no |
| empty | `npx shadcn@latest add empty` | Use the Empty component to display an empty state. | yes |
| field | `npx shadcn@latest add field` | Combine labels, controls, and help text to compose accessible form fields and grouped inputs. | no |
| form | `npx shadcn@latest add form` | Build forms with React and shadcn/ui. | no |
| hover-card | `npx shadcn@latest add hover-card` | For sighted users to preview content available behind a link. | no |
| input | `npx shadcn@latest add input` | A text input component for forms and user data entry with built-in styling and accessibility features. | no |
| input-group | `npx shadcn@latest add input-group` | Add addons, buttons, and helper content to inputs. | no |
| input-otp | `npx shadcn@latest add input-otp` | Accessible one-time password component with copy-paste functionality. | no |
| item | `npx shadcn@latest add item` | A versatile component for displaying content with media, title, description, and actions. | yes |
| kbd | `npx shadcn@latest add kbd` | Used to display textual user input from keyboard. | no |
| label | `npx shadcn@latest add label` | Renders an accessible label associated with controls. | no |
| marker | `npx shadcn@latest add marker` | Displays an inline status, system note, bordered row, or labeled separator in a conversation. | no |
| menubar | `npx shadcn@latest add menubar` | A visually persistent menu common in desktop applications that provides quick access to a consistent set of commands. | no |
| message | `npx shadcn@latest add message` | Displays a message in a conversation, with optional avatar, header, footer, and alignment. | no |
| message-scroller | `npx shadcn@latest add message-scroller` | A chat scroll container that anchors turns, opens saved transcripts, follows streamed responses, loads history without jumping, and jumps to any message. | as-container |
| native-select | `npx shadcn@latest add native-select` | A styled native HTML select element with consistent design system integration. | no |
| navigation-menu | `npx shadcn@latest add navigation-menu` | A collection of links for navigating websites. | no |
| pagination | `npx shadcn@latest add pagination` | Pagination with page navigation, next and previous links. | no |
| popover | `npx shadcn@latest add popover` | Displays rich content in a portal, triggered by a button. | no |
| progress | `npx shadcn@latest add progress` | Displays an indicator showing the completion progress of a task, typically displayed as a progress bar. | yes |
| questionnaire | `npx shadcn@latest add questionnaire` | A multi-step questionnaire with single-choice, multiple-choice, freeform, and skippable questions. | no |
| radio-group | `npx shadcn@latest add radio-group` | A set of checkable buttons—known as radio buttons—where no more than one of the buttons can be checked at a time. | no |
| resizable | `npx shadcn@latest add resizable` | Accessible resizable panel groups and layouts with keyboard support. | as-container |
| scroll-area | `npx shadcn@latest add scroll-area` | Augments native scroll functionality for custom, cross-browser styling. | as-container |
| select | `npx shadcn@latest add select` | Displays a list of options for the user to pick from—triggered by a button. | no |
| separator | `npx shadcn@latest add separator` | Visually or semantically separates content. | no |
| sheet | `npx shadcn@latest add sheet` | Extends the Dialog component to display content that complements the main content of the screen. | no |
| sidebar | `npx shadcn@latest add sidebar` | A composable, themeable and customizable sidebar component. | no |
| skeleton | `npx shadcn@latest add skeleton` | Use to show a placeholder while content is loading. | no |
| slider | `npx shadcn@latest add slider` | An input where the user selects a value from within a given range. | no |
| sonner | `npx shadcn@latest add sonner` | A succinct message that is displayed temporarily. | no |
| spinner | `npx shadcn@latest add spinner` | An indicator that can be used to show a loading state. | no |
| switch | `npx shadcn@latest add switch` | A control that allows the user to toggle between checked and not checked. | no |
| table | `npx shadcn@latest add table` | A responsive table component. | yes |
| tabs | `npx shadcn@latest add tabs` | A set of layered sections of content—known as tab panels—that are displayed one at a time. | as-container |
| textarea | `npx shadcn@latest add textarea` | Displays a form textarea or a component that looks like a textarea. | no |
| toast | `npx shadcn@latest add toast` | A succinct message that is displayed temporarily. | no |
| toggle | `npx shadcn@latest add toggle` | A two-state button that can be either on or off. | no |
| toggle-group | `npx shadcn@latest add toggle-group` | A set of two-state buttons that can be toggled on or off. | no |
| tooltip | `npx shadcn@latest add tooltip` | A popup that displays information related to an element when the element receives keyboard focus or the mouse hovers over it. | no |
| trace | `npx shadcn@latest add trace` | The building block for reasoning, tool calls, sources and more. | no |

Notes:
- The Components page also lists docs/composition entries with no single `registry:ui` item: **Data Table** (TanStack Table recipe, `data-table-demo` example, depends on `table`), **Date Picker** (`date-picker-demo`, depends on `button`, `calendar`, `popover`), **Typography** (`typography-*` examples, no deps), and AI Elements (chat UI set, e.g. `message`, `trace`, `bubble`).
- `toast` exists in the registry, but `dashboard-01` uses `sonner` (Sonner is the toast used by the current blocks). Prefer `sonner`.
- `skeleton` and `spinner` are loading states; use them inside a widget while data loads, not as the widget.
- Other `registry:internal` pieces (`sidebar-*` parts such as `sidebar-menu`, `sidebar-group`) are used by the sidebar blocks, not installed directly.

## 3. Charts

Source: https://ui.shadcn.com/charts (categories: Area, Bar, Line, Pie, Radar, Radial, Tooltips). Install name pattern: `chart-<type>-<variant>`. 70 `registry:block` chart items total (verified count). Install individual blocks with e.g. `npx shadcn@latest add chart-area-interactive`.

`registry:block` chart examples (all depend on `card` and `chart`; registry dependencies are `card,chart`):

- Area (10): `chart-area-default`, `chart-area-axes`, `chart-area-gradient`, `chart-area-icons`, `chart-area-interactive` (also needs `select`), `chart-area-legend`, `chart-area-linear`, `chart-area-stacked`, `chart-area-stacked-expand`, `chart-area-step`
- Bar (10): `chart-bar-default`, `chart-bar-active`, `chart-bar-horizontal`, `chart-bar-interactive`, `chart-bar-label`, `chart-bar-label-custom`, `chart-bar-mixed`, `chart-bar-multiple`, `chart-bar-negative`, `chart-bar-stacked`
- Line (10): `chart-line-default`, `chart-line-dots`, `chart-line-dots-colors`, `chart-line-dots-custom`, `chart-line-interactive`, `chart-line-label`, `chart-line-label-custom`, `chart-line-linear`, `chart-line-multiple`, `chart-line-step`
- Pie (11): `chart-pie-simple`, `chart-pie-donut`, `chart-pie-donut-active`, `chart-pie-donut-text`, `chart-pie-interactive`, `chart-pie-label`, `chart-pie-label-custom`, `chart-pie-label-list`, `chart-pie-legend`, `chart-pie-separator-none`, `chart-pie-stacked`
- Radar (14): `chart-radar-default`, `chart-radar-dots`, `chart-radar-grid-circle`, `chart-radar-grid-circle-fill`, `chart-radar-grid-circle-no-lines`, `chart-radar-grid-custom`, `chart-radar-grid-fill`, `chart-radar-grid-none`, `chart-radar-icons`, `chart-radar-label-custom`, `chart-radar-legend`, `chart-radar-lines-only`, `chart-radar-multiple`, `chart-radar-radius`
- Radial (6): `chart-radial-simple`, `chart-radial-grid`, `chart-radial-label`, `chart-radial-shape`, `chart-radial-stacked`, `chart-radial-text`
- Tooltip (9): `chart-tooltip-default`, `chart-tooltip-advanced`, `chart-tooltip-formatter`, `chart-tooltip-label-formatter`, `chart-tooltip-label-custom`, `chart-tooltip-label-none`, `chart-tooltip-indicator-line`, `chart-tooltip-indicator-none`, `chart-tooltip-icons`

Also in the registry (examples, not blocks): `chart-bar-demo`, `chart-bar-demo-grid`, `chart-bar-demo-axis`, `chart-bar-demo-tooltip`, `chart-bar-demo-legend`, `chart-tooltip-demo`.

Dependencies: `chart` item -> `recharts@3.8.0`, `lucide-react`, `cn`; registryDependency `card`. Note `chart-area-interactive` also pulls `select`.

`chart` item exports: `ChartContainer`, `ChartTooltip`, `ChartTooltipContent`, `ChartLegend`, `ChartLegendContent`, `ChartStyle`, type `ChartConfig`.

API essentials (from docs):
- Composition, not a wrapper: `<ChartContainer config={chartConfig} className="min-h-[200px] w-full"><BarChart accessibilityLayer data={chartData}>...<ChartTooltip content={<ChartTooltipContent />} /></BarChart></ChartContainer>`. Import Recharts primitives (`Bar`, `BarChart`, `CartesianGrid`, `XAxis`, ...) from `recharts`.
- `ChartContainer` must get a height (`min-h-*`, `h-*`, or `aspect-*`) to be responsive.
- `ChartConfig` (type) is keyed by data key: `{ desktop: { label: "Desktop", icon: Monitor, color: "var(--chart-1)" } }`. Optional `theme: { light, dark }` instead of `color`. Config is decoupled from data, so share it across charts.
- Use the key in props: `fill="var(--color-desktop)"` (the `--color-<key>` vars are generated by `ChartStyle` from `config`). `LabelList` uses `className="fill-(--color-desktop)"`.
- Per-row colors: put `fill: "var(--color-chrome)"` on the data row.
- `ChartTooltipContent` props (seen in chart source/examples): `hideLabel`, `hideIndicator`, `indicator`, `labelKey`, `nameKey`, `formatter`, `labelFormatter`. `ChartLegendContent` is used the same way inside `<ChartLegend>`.
- Recharts v3: `ChartTooltip.defaultIndex` sets initial tooltip only; keep persistent active state in your own state. Remove `layout` from `<Bar>` when `<BarChart>` sets it.

Theme color mechanics: `--chart-1` ... `--chart-5` are CSS variables in `:root` (light) and `.dark` (dark). Reference them via `var(--chart-N)` in the config `color`; the docs say not to wrap them in `hsl(var(...))`. `ChartStyle` turns the config keys into `--color-<key>` variables.

## 4. Dashboard-relevant blocks

- `dashboard-01`: "A dashboard with sidebar, charts and data table." Install `npx shadcn@latest add dashboard-01`. Dependencies: `@dnd-kit/core`, `@dnd-kit/modifiers`, `@dnd-kit/sortable`, `@dnd-kit/utilities`, `@tabler/icons-react`, `@tanstack/react-table`, `zod`. Registry deps: sidebar, breadcrumb, separator, label, chart, card, select, tabs, table, toggle-group, badge, button, checkbox, dropdown-menu, drawer, input, avatar, sheet, sonner. Files: `page.tsx`, `data.json`, `components/{app-sidebar,chart-area-interactive,data-table,nav-documents,nav-main,nav-secondary,nav-user,section-cards,site-header}.tsx`. Notably the data table there already uses dnd-kit (row reorder), which is the closest existing example of draggable content.
- Sidebar blocks: `sidebar-01` ... `sidebar-16` (plain, grouped, collapsible, submenus, floating, icon-collapsible, inset, nested, popover, file tree, calendar, dialog, right side, left+right, sticky header). Each depends on `sidebar` (plus breadcrumb, etc.).
- Login/signup: `login-01`..`login-05`, `signup-01`..`signup-05`.
- The 70 chart blocks in section 3 are the dashboard widget candidates.
- Theme blocks (registry:theme): `theme-stone`, `theme-zinc`, `theme-neutral`, `theme-gray`, `theme-slate`.
- Sidebar primitives: `sidebar` item (depends on button, separator, sheet, tooltip, input, use-mobile hook, skeleton). Also `use-mobile` (hook) and `utils` (lib).

## 5. Theming (CSS variables, OKLCH, Tailwind v4)

Source: `theme-neutral` cssVars (the default neutral base). Light values shown; dark values are in `.dark`.

Tokens (light / dark):
- `background`: oklch(1 0 0) / oklch(0.145 0 0)
- `foreground`: oklch(0.145 0 0) / oklch(0.985 0 0)
- `card`, `popover`: oklch(1 0 0) / oklch(0.205 0 0); `card-foreground`, `popover-foreground`: foreground values
- `primary`: oklch(0.205 0 0) / oklch(0.922 0 0); `primary-foreground`: oklch(0.985 0 0) / oklch(0.205 0 0)
- `secondary`: oklch(0.97 0 0) / oklch(0.269 0 0); `secondary-foreground`: oklch(0.205 0 0) / oklch(0.985 0 0)
- `muted`: oklch(0.97 0 0) / oklch(0.269 0 0); `muted-foreground`: oklch(0.556 0 0) / oklch(0.708 0 0)
- `accent`: oklch(0.97 0 0) / oklch(0.269 0 0); `accent-foreground`: oklch(0.205 0 0) / oklch(0.985 0 0)
- `destructive`: oklch(0.577 0.245 27.325) / oklch(0.704 0.191 22.216)
- `border`: oklch(0.922 0 0) / oklch(1 0 0 / 10%); `input`: oklch(0.922 0 0) / oklch(1 0 0 / 15%); `ring`: oklch(0.708 0 0) / oklch(0.556 0 0)
- `chart-1`: oklch(0.646 0.222 41.116) / oklch(0.488 0.243 264.376)
- `chart-2`: oklch(0.6 0.118 184.704) / oklch(0.696 0.17 162.48)
- `chart-3`: oklch(0.398 0.07 227.392) / oklch(0.769 0.188 70.08)
- `chart-4`: oklch(0.828 0.189 84.429) / oklch(0.627 0.265 303.9)
- `chart-5`: oklch(0.769 0.188 70.08) / oklch(0.645 0.246 16.439)
- `radius`: 0.625rem (light and dark, base radius; Tailwind derives `--radius-sm/md/lg/xl` from it)
- Sidebar: `sidebar`, `sidebar-foreground`, `sidebar-primary`, `sidebar-primary-foreground`, `sidebar-accent`, `sidebar-accent-foreground`, `sidebar-border`, `sidebar-ring` (light: sidebar oklch(0.985 0 0), sidebar-primary oklch(0.205 0 0); dark: sidebar oklch(0.205 0 0), sidebar-primary oklch(0.488 0.243 264.376))

Usage: the `style` registry item adds `@import "tw-animate-css";`, `@import "shadcn/tailwind.css";`, and `@layer base { * { @apply border-border outline-ring/50 } body { @apply bg-background text-foreground } }`. `init` writes these tokens into the CSS file in `:root` and `.dark`. Other theme items (zinc, stone, etc.) define the same token names with different values.

## Source references (verified)
- Component list: https://ui.shadcn.com/docs/components
- Registry index: https://ui.shadcn.com/r/index.json
- Full registry: https://ui.shadcn.com/r/styles/new-york-v4/registry.json
- Charts: https://ui.shadcn.com/charts, https://ui.shadcn.com/docs/components/chart
- Vite install: https://ui.shadcn.com/docs/installation/vite
- components.json: https://ui.shadcn.com/docs/components-json, schema https://ui.shadcn.com/schema.json
