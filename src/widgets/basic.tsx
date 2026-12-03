import { useState } from "react"
import { ArrowDownRight, ArrowUpRight } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { ALIGNMENT_CLASS, ColumnCell, readColumn } from "@/widgets/table-columns"
import { bool, num, str, type FieldSpec, type Props, type WidgetDef } from "@/widgets/types"

const list = (value: string) =>
  value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)

const BADGE_VARIANTS = ["default", "secondary", "destructive", "outline"].map((v) => ({ value: v, label: v }))
const BUTTON_VARIANTS = ["default", "secondary", "outline", "ghost", "destructive", "link"].map((v) => ({
  value: v,
  label: v,
}))
const BUTTON_SIZES = ["sm", "default", "lg"].map((v) => ({ value: v, label: v }))

// ---------- Cards / KPI ----------

function StatCard(p: Props) {
  const delta = str(p, "delta")
  const up = !delta.trim().startsWith("-")
  return (
    <Card className="h-full justify-between gap-3 py-5">
      <CardHeader className="gap-1">
        <CardDescription>{str(p, "label", "Metric")}</CardDescription>
        <CardTitle className="text-3xl font-semibold tabular-nums">{str(p, "value", "0")}</CardTitle>
      </CardHeader>
      <CardContent>
        <Badge variant="outline" className="gap-1">
          {up ? <ArrowUpRight /> : <ArrowDownRight />}
          {delta}
        </Badge>
      </CardContent>
    </Card>
  )
}

function ProgressCard(p: Props) {
  const value = Math.min(100, Math.max(0, num(p, "value", 50)))
  return (
    <Card className="h-full gap-3 py-5">
      <CardHeader>
        <CardTitle>{str(p, "title", "Goal progress")}</CardTitle>
        <CardDescription>{str(p, "subtitle", "Quarterly target")}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-2">
        <Progress value={value} />
        <div className="flex justify-between text-sm text-muted-foreground tabular-nums">
          <span>{str(p, "label", "Completed")}</span>
          <span>{value}%</span>
        </div>
      </CardContent>
    </Card>
  )
}

function TextCard(p: Props) {
  return (
    <Card className="h-full gap-3 py-5">
      <CardHeader>
        <CardTitle>{str(p, "title", "Notes")}</CardTitle>
        <CardDescription>{str(p, "subtitle", "Short summary")}</CardDescription>
      </CardHeader>
      <CardContent className="text-sm leading-6 whitespace-pre-line">{str(p, "body", "Write a summary here.")}</CardContent>
    </Card>
  )
}

// ---------- Data ----------

const invoiceHeaders = (p: Props) => list(str(p, "headers", "Invoice,Status,Amount"))
const invoiceRows = (p: Props) =>
  str(p, "rows")
    .split("\n")
    .map((line) => line.split(",").map((c) => c.trim()))
    .filter((r) => r.some(Boolean))

function invoiceColumn(p: Props, index: number, header: string, last: boolean) {
  return readColumn(p, index, header, index === 1 ? "badge" : last ? "number" : "text", last)
}

function invoiceTable(p: Props) {
  const headers = invoiceHeaders(p)
  const rows = invoiceRows(p)
  const count = rows.reduce((max, row) => Math.max(max, row.length), headers.length)
  const columns = Array.from({ length: count }, (_, i) => invoiceColumn(p, i, headers[i] ?? "", i === count - 1))
  return { headers, rows, columns }
}

function TableWidget(p: Props) {
  const { headers, rows, columns } = invoiceTable(p)
  // Keep the original header count for uneven CSV until an extra column gets a header.
  const headerCount = columns.reduce((count, column, i) => column.header ? Math.max(count, i + 1) : count, headers.length)
  return (
    <Card className="h-full gap-3 py-4">
      <CardHeader>
        <CardTitle>{str(p, "title", "Recent invoices")}</CardTitle>
        <CardDescription>{str(p, "subtitle", "Rows are comma separated, one per line")}</CardDescription>
      </CardHeader>
      <CardContent className="min-h-0 flex-1 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.slice(0, headerCount).map((column, i) => (
                <TableHead key={i} className={ALIGNMENT_CLASS[column.headerAlignment]}>{column.header}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r, i) => (
              <TableRow key={i}>
                {r.map((c, j) => (
                  <ColumnCell key={j} column={invoiceColumn(p, j, headers[j] ?? "", j === r.length - 1)} value={c} />
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

function BadgeWidget(p: Props) {
  const variant = str(p, "variant", "default") as "default" | "secondary" | "destructive" | "outline"
  return (
    <div className="flex h-full items-center justify-center">
      <Badge variant={variant}>{str(p, "text", "Active")}</Badge>
    </div>
  )
}

function ProgressWidget(p: Props) {
  const value = Math.min(100, Math.max(0, num(p, "value", 60)))
  return (
    <div className="grid h-full content-center gap-3 p-6">
      <div className="flex justify-between text-sm font-medium">
        <span>{str(p, "label", "Storage used")}</span>
        <span className="tabular-nums">{value}%</span>
      </div>
      <Progress value={value} />
    </div>
  )
}

function AvatarWidget(p: Props) {
  const name = str(p, "name", "Jane Kim")
  const initials = name
    .split(/\s+/)
    .map((s) => s[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase()
  return (
    <div className="flex h-full items-center gap-4 p-6">
      <Avatar className="size-12">
        <AvatarFallback>{initials}</AvatarFallback>
      </Avatar>
      <div className="grid min-w-0">
        <span className="truncate font-medium">{name}</span>
        <span className="truncate text-sm text-muted-foreground">{str(p, "role", "Product designer")}</span>
      </div>
    </div>
  )
}

function AlertWidget(p: Props) {
  return (
    <div className="h-full p-3">
      <Alert variant={str(p, "variant", "default") === "destructive" ? "destructive" : "default"} className="h-full">
        <AlertTitle>{str(p, "title", "Heads up")}</AlertTitle>
        <AlertDescription>{str(p, "description", "Your trial ends in 3 days.")}</AlertDescription>
      </Alert>
    </div>
  )
}

// ---------- Inputs / Controls ----------

function ButtonWidget(p: Props) {
  return (
    <div className="flex h-full items-center justify-center p-2">
      <Button
        variant={str(p, "variant", "default") as "default"}
        size={str(p, "size", "default") as "default"}
        className="h-full max-h-full w-full"
      >
        {str(p, "text", "Button")}
      </Button>
    </div>
  )
}

function InputWidget(p: Props) {
  return (
    <div className="grid h-full content-center gap-2 p-6">
      <Label>{str(p, "label", "Email")}</Label>
      <Input placeholder={str(p, "placeholder", "name@example.com")} />
    </div>
  )
}

function SelectWidget(p: Props) {
  const options = list(str(p, "options", "Last 7 days,Last 30 days,Last 90 days"))
  const [value, setValue] = useState(options[0] ?? "")
  return (
    <div className="grid h-full content-center gap-2 p-6">
      <Label>{str(p, "label", "Range")}</Label>
      <Select value={value} onValueChange={setValue}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder={str(p, "placeholder", "Select")} />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o} value={o}>
              {o}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function SwitchWidget(p: Props) {
  return (
    <div className="flex h-full items-center justify-between gap-4 p-6">
      <Label>{str(p, "label", "Notifications")}</Label>
      <Switch defaultChecked={bool(p, "checked")} />
    </div>
  )
}

function CheckboxWidget(p: Props) {
  return (
    <div className="flex h-full items-center gap-3 p-6">
      <Checkbox defaultChecked={bool(p, "checked")} id="cb" />
      <Label htmlFor="cb">{str(p, "label", "Accept terms")}</Label>
    </div>
  )
}

function TabsWidget(p: Props) {
  const tabs = list(str(p, "tabs", "Overview,Analytics,Reports")).slice(0, 4)
  const first = tabs[0] ?? "tab"
  return (
    <div className="h-full p-4">
      <Tabs defaultValue={first} className="h-full">
        <TabsList>
          {tabs.map((t) => (
            <TabsTrigger key={t} value={t}>
              {t}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((t) => (
          <TabsContent key={t} value={t} className="text-sm text-muted-foreground">
            {str(p, "body", "Tab content goes here.")}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}

function CalendarWidget() {
  return (
    <div className="flex h-full items-start justify-center p-2">
      <Calendar mode="single" selected={new Date()} className="rounded-lg border" />
    </div>
  )
}

function SliderWidget(p: Props) {
  const value = Math.min(100, Math.max(0, num(p, "value", 40)))
  return (
    <div className="grid h-full content-center gap-4 p-6">
      <div className="flex justify-between text-sm font-medium">
        <Label>{str(p, "label", "Volume")}</Label>
        <span className="tabular-nums">{value}</span>
      </div>
      <Slider defaultValue={[value]} max={100} step={1} />
    </div>
  )
}

function ToggleGroupWidget(p: Props) {
  const items = list(str(p, "items", "Day,Week,Month")).slice(0, 5)
  return (
    <div className="flex h-full items-center justify-center p-4">
      <ToggleGroup type="single" variant="outline" defaultValue={items[0]}>
        {items.map((i) => (
          <ToggleGroupItem key={i} value={i}>
            {i}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}

// ---------- Layout / Typography ----------

const HEADING_CLASS: Record<string, string> = {
  h1: "scroll-m-20 text-4xl font-extrabold tracking-tight text-balance",
  h2: "scroll-m-20 text-3xl font-semibold tracking-tight",
  h3: "scroll-m-20 text-2xl font-semibold tracking-tight",
}

function HeadingWidget(p: Props) {
  const level = str(p, "level", "h2")
  const Tag = (level === "h1" ? "h1" : level === "h3" ? "h3" : "h2") as "h1" | "h2" | "h3"
  return (
    <div className="flex h-full items-center">
      <Tag className={HEADING_CLASS[Tag]}>{str(p, "text", "Dashboard")}</Tag>
    </div>
  )
}

function ParagraphWidget(p: Props) {
  return (
    <div className="h-full overflow-hidden">
      <p className={bool(p, "muted") ? "leading-7 text-muted-foreground" : "leading-7"}>
        {str(p, "text", "Paragraph text. Double-click the widget to edit it inline.")}
      </p>
    </div>
  )
}

function ListWidget(p: Props) {
  const items = str(p, "items", "First item\nSecond item\nThird item")
    .split("\n")
    .filter((s) => s.trim())
  return (
    <ul className="my-0 ml-6 list-disc space-y-2 p-2 [&>li]:mt-2">
      {items.map((i, idx) => (
        <li key={idx}>{i}</li>
      ))}
    </ul>
  )
}

function SeparatorWidget(p: Props) {
  const vertical = str(p, "orientation", "horizontal") === "vertical"
  return (
    <div className={vertical ? "flex h-full items-center justify-center" : "flex h-full items-center"}>
      <Separator orientation={vertical ? "vertical" : "horizontal"} className={vertical ? "h-full" : "w-full"} />
    </div>
  )
}

// ---------- Field helpers ----------

const F = {
  text: (key: string, label: string, placeholder?: string): FieldSpec => ({ key, label, kind: "text", placeholder }),
  area: (key: string, label: string): FieldSpec => ({ key, label, kind: "textarea" }),
  num: (key: string, label: string, min: number, max: number, step = 1): FieldSpec => ({
    key,
    label,
    kind: "number",
    min,
    max,
    step,
  }),
  bool: (key: string, label: string): FieldSpec => ({ key, label, kind: "boolean" }),
  select: (key: string, label: string, options: { value: string; label: string }[]): FieldSpec => ({
    key,
    label,
    kind: "select",
    options,
  }),
}

const def = (
  d: Omit<WidgetDef, "description"> & { description?: string },
): WidgetDef => ({ description: "", ...d })

export const BASIC_WIDGETS: WidgetDef[] = [
  // Cards / KPI
  def({
    type: "stat-card",
    label: "Stat card",
    category: "cards",
    description: "KPI card with value and trend badge",
    size: { w: 432, h: 152 },
    defaults: { label: "Total revenue", value: "$45,231.89", delta: "+20.1% from last month" },
    fields: [F.text("label", "Label"), F.text("value", "Value"), F.text("delta", "Trend text (start with - for down)")],
    primaryText: "label",
    component: StatCard,
  }),
  def({
    type: "progress-card",
    label: "Progress card",
    category: "cards",
    description: "Card with progress bar",
    size: { w: 432, h: 200 },
    defaults: { title: "Goal progress", subtitle: "Quarterly target", label: "Completed", value: 68 },
    fields: [F.text("title", "Title"), F.text("subtitle", "Description"), F.text("label", "Caption"), F.num("value", "Value %", 0, 100)],
    primaryText: "title",
    component: ProgressCard,
  }),
  def({
    type: "text-card",
    label: "Text card",
    category: "cards",
    description: "Card with title and body text",
    size: { w: 432, h: 200 },
    defaults: { title: "Notes", subtitle: "Short summary", body: "Write a summary here." },
    fields: [F.text("title", "Title"), F.text("subtitle", "Description"), F.area("body", "Body")],
    primaryText: "title",
    component: TextCard,
  }),
  // Data
  def({
    type: "table",
    label: "Table",
    category: "data",
    description: "Data table, one row per line, comma separated",
    size: { w: 760, h: 312 },
    defaults: {
      title: "Recent invoices",
      subtitle: "Latest billing activity",
      headers: "Invoice,Status,Amount",
      rows: "INV-001,Paid,$250.00\nINV-002,Pending,$150.00\nINV-003,Paid,$350.00\nINV-004,Overdue,$450.00",
    },
    fields: [F.text("title", "Title"), F.text("subtitle", "Description"), F.text("headers", "Headers (comma)"), F.area("rows", "Rows (CSV lines)")],
    columns: (p) => invoiceTable(p).columns,
    primaryText: "title",
    component: TableWidget,
  }),
  def({
    type: "badge",
    label: "Badge",
    category: "data",
    description: "Status badge",
    size: { w: 200, h: 64 },
    defaults: { text: "Active", variant: "default" },
    fields: [F.text("text", "Text"), F.select("variant", "Variant", BADGE_VARIANTS)],
    primaryText: "text",
    component: BadgeWidget,
  }),
  def({
    type: "progress",
    label: "Progress",
    category: "data",
    description: "Progress bar with label",
    size: { w: 480, h: 120 },
    defaults: { label: "Storage used", value: 60 },
    fields: [F.text("label", "Label"), F.num("value", "Value %", 0, 100)],
    primaryText: "label",
    component: ProgressWidget,
  }),
  def({
    type: "avatar",
    label: "Avatar",
    category: "data",
    description: "User avatar with name and role",
    size: { w: 360, h: 112 },
    defaults: { name: "Jane Kim", role: "Product designer" },
    fields: [F.text("name", "Name"), F.text("role", "Role")],
    primaryText: "name",
    component: AvatarWidget,
  }),
  def({
    type: "alert",
    label: "Alert",
    category: "data",
    description: "Callout for attention",
    size: { w: 480, h: 120 },
    defaults: { title: "Heads up", description: "Your trial ends in 3 days.", variant: "default" },
    fields: [
      F.text("title", "Title"),
      F.text("description", "Description"),
      F.select("variant", "Variant", [
        { value: "default", label: "default" },
        { value: "destructive", label: "destructive" },
      ]),
    ],
    primaryText: "title",
    component: AlertWidget,
  }),
  // Inputs / Controls
  def({
    type: "button",
    label: "Button",
    category: "controls",
    description: "Button with variant and size",
    size: { w: 200, h: 56 },
    defaults: { text: "Export report", variant: "default", size: "default" },
    fields: [F.text("text", "Text"), F.select("variant", "Variant", BUTTON_VARIANTS), F.select("size", "Size", BUTTON_SIZES)],
    primaryText: "text",
    component: ButtonWidget,
  }),
  def({
    type: "input",
    label: "Input",
    category: "controls",
    description: "Text input with label",
    size: { w: 400, h: 112 },
    defaults: { label: "Email", placeholder: "name@example.com" },
    fields: [F.text("label", "Label"), F.text("placeholder", "Placeholder")],
    primaryText: "label",
    component: InputWidget,
  }),
  def({
    type: "select",
    label: "Select",
    category: "controls",
    description: "Dropdown select with options",
    size: { w: 400, h: 112 },
    defaults: { label: "Range", placeholder: "Select", options: "Last 7 days,Last 30 days,Last 90 days" },
    fields: [F.text("label", "Label"), F.text("placeholder", "Placeholder"), F.text("options", "Options (comma)")],
    primaryText: "label",
    component: SelectWidget,
  }),
  def({
    type: "switch",
    label: "Switch",
    category: "controls",
    description: "On/off switch with label",
    size: { w: 360, h: 100 },
    defaults: { label: "Notifications", checked: true },
    fields: [F.text("label", "Label"), F.bool("checked", "Checked by default")],
    primaryText: "label",
    component: SwitchWidget,
  }),
  def({
    type: "checkbox",
    label: "Checkbox",
    category: "controls",
    description: "Checkbox with label",
    size: { w: 360, h: 100 },
    defaults: { label: "Accept terms", checked: false },
    fields: [F.text("label", "Label"), F.bool("checked", "Checked by default")],
    primaryText: "label",
    component: CheckboxWidget,
  }),
  def({
    type: "tabs",
    label: "Tabs",
    category: "controls",
    description: "Tabs with panel text",
    size: { w: 560, h: 280 },
    defaults: { tabs: "Overview,Analytics,Reports", body: "Tab content goes here." },
    fields: [F.text("tabs", "Tabs (comma, max 4)"), F.area("body", "Panel text")],
    component: TabsWidget,
  }),
  def({
    type: "calendar",
    label: "Calendar",
    category: "controls",
    description: "Date picker calendar",
    size: { w: 360, h: 360 },
    defaults: {},
    fields: [],
    component: CalendarWidget,
  }),
  def({
    type: "slider",
    label: "Slider",
    category: "controls",
    description: "Range slider",
    size: { w: 440, h: 120 },
    defaults: { label: "Volume", value: 40 },
    fields: [F.text("label", "Label"), F.num("value", "Value", 0, 100)],
    primaryText: "label",
    component: SliderWidget,
  }),
  def({
    type: "toggle-group",
    label: "Toggle group",
    category: "controls",
    description: "Segmented single-select",
    size: { w: 420, h: 100 },
    defaults: { items: "Day,Week,Month" },
    fields: [F.text("items", "Items (comma, max 5)")],
    component: ToggleGroupWidget,
  }),
  // Layout / Typography
  def({
    type: "heading",
    label: "Heading",
    category: "layout",
    description: "Heading using shadcn typography styles",
    size: { w: 900, h: 64 },
    defaults: { text: "Dashboard", level: "h2" },
    fields: [
      F.text("text", "Text"),
      F.select("level", "Level", [
        { value: "h1", label: "h1" },
        { value: "h2", label: "h2" },
        { value: "h3", label: "h3" },
      ]),
    ],
    primaryText: "text",
    component: HeadingWidget,
  }),
  def({
    type: "paragraph",
    label: "Paragraph",
    category: "layout",
    description: "Body text block",
    size: { w: 640, h: 96 },
    defaults: { text: "Paragraph text. Double-click the widget to edit it inline.", muted: false },
    fields: [F.area("text", "Text"), F.bool("muted", "Muted color")],
    primaryText: "text",
    component: ParagraphWidget,
  }),
  def({
    type: "list",
    label: "List",
    category: "layout",
    description: "Bulleted list (one item per line)",
    size: { w: 400, h: 160 },
    defaults: { items: "First item\nSecond item\nThird item" },
    fields: [F.area("items", "Items (one per line)")],
    component: ListWidget,
  }),
  def({
    type: "separator",
    label: "Separator",
    category: "layout",
    description: "Horizontal or vertical divider",
    size: { w: 600, h: 24 },
    defaults: { orientation: "horizontal" },
    fields: [
      F.select("orientation", "Orientation", [
        { value: "horizontal", label: "horizontal" },
        { value: "vertical", label: "vertical" },
      ]),
    ],
    component: SeparatorWidget,
  }),
]
