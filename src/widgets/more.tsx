import { useState } from "react"
import { Tooltip as TooltipPrimitive, HoverCard as HoverCardPrimitive } from "radix-ui"

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { AspectRatio } from "@/components/ui/aspect-ratio"
import { Badge } from "@/components/ui/badge"
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel"
import { Checkbox } from "@/components/ui/checkbox"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { Menubar, MenubarMenu, MenubarTrigger } from "@/components/ui/menubar"
import { NavigationMenu, NavigationMenuItem, NavigationMenuLink, NavigationMenuList } from "@/components/ui/navigation-menu"
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { Toggle } from "@/components/ui/toggle"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { ALIGNMENT_CLASS, ColumnCell, readColumn } from "@/widgets/table-columns"
import { bool, num, str, type FieldSpec, type Props, type WidgetDef } from "@/widgets/types"
import { Bell, BarChart3, FileText, House, Inbox, LayoutDashboard, Settings, Users } from "lucide-react"

const list = (value: string) =>
  value
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter(Boolean)

const f = {
  text: (key: string, label: string): FieldSpec => ({ key, label, kind: "text" }),
  area: (key: string, label: string): FieldSpec => ({ key, label, kind: "textarea" }),
  bool: (key: string, label: string): FieldSpec => ({ key, label, kind: "boolean" }),
  num: (key: string, label: string, min: number, max: number): FieldSpec => ({ key, label, kind: "number", min, max }),
  select: (key: string, label: string, options: string[]): FieldSpec => ({
    key,
    label,
    kind: "select",
    options: options.map((o) => ({ value: o, label: o })),
  }),
}

// ---------- components ----------

function CardWidget(p: Props) {
  return (
    <Card className="h-full gap-3 py-5">
      <CardHeader>
        <CardTitle>{str(p, "title", "Card title")}</CardTitle>
        <CardDescription>{str(p, "subtitle", "Card description")}</CardDescription>
      </CardHeader>
      <CardContent className="text-sm">{str(p, "body", "Card content.")}</CardContent>
      <CardFooter className="text-xs text-muted-foreground">{str(p, "footer", "Footer text")}</CardFooter>
    </Card>
  )
}

// Static previews: Radix primitives are used without a portal so the bubble stays inside the artboard.
const bubbleClass =
  "z-50 w-max max-w-64 rounded-md bg-foreground px-3 py-1.5 text-xs text-balance text-background shadow-md"

function TooltipWidget(p: Props) {
  return (
    <div className="flex h-full items-center justify-center p-6">
      <TooltipPrimitive.Provider>
        <TooltipPrimitive.Root open>
          <TooltipPrimitive.Trigger asChild>
            <Button variant="outline">{str(p, "text", "Hover me")}</Button>
          </TooltipPrimitive.Trigger>
          <TooltipPrimitive.Content side="top" sideOffset={6} className={bubbleClass}>
            {str(p, "tip", "Helpful tooltip text")}
            <TooltipPrimitive.Arrow className="fill-foreground" />
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Root>
      </TooltipPrimitive.Provider>
    </div>
  )
}

function HoverCardWidget(p: Props) {
  return (
    <div className="flex h-full items-center justify-center p-6">
      <HoverCardPrimitive.Root open>
        <HoverCardPrimitive.Trigger asChild>
          <Button variant="link">{str(p, "text", "@shadcn")}</Button>
        </HoverCardPrimitive.Trigger>
        <HoverCardPrimitive.Content side="bottom" sideOffset={6} className="z-50 w-64 rounded-md border bg-popover p-4 text-popover-foreground shadow-md">
          <div className="grid gap-1">
            <div className="font-semibold">{str(p, "name", "shadcn")}</div>
            <div className="text-sm text-muted-foreground">{str(p, "bio", "Built for beautiful interfaces.")}</div>
          </div>
        </HoverCardPrimitive.Content>
      </HoverCardPrimitive.Root>
    </div>
  )
}

function SkeletonWidget(p: Props) {
  const lines = Math.min(6, Math.max(1, num(p, "lines", 3)))
  return (
    <div className="flex h-full items-center gap-4 p-6">
      <Skeleton className="size-12 shrink-0 rounded-full" />
      <div className="grid w-full gap-2">
        {Array.from({ length: lines }).map((_, i) => (
          <Skeleton key={i} className="h-4" style={{ width: `${100 - i * 15}%` }} />
        ))}
      </div>
    </div>
  )
}

function SpinnerWidget(p: Props) {
  return (
    <div className="flex h-full items-center justify-center gap-3 p-6 text-sm">
      <Spinner />
      <span>{str(p, "label", "Loading data…")}</span>
    </div>
  )
}

function EmptyWidget(p: Props) {
  return (
    <div className="flex h-full items-center justify-center p-4">
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Inbox />
          </EmptyMedia>
          <EmptyTitle>{str(p, "title", "No messages")}</EmptyTitle>
          <EmptyDescription>{str(p, "description", "New messages will show up here.")}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  )
}

function ItemWidget(p: Props) {
  return (
    <div className="h-full p-4">
      <Item variant="outline" className="h-full">
        <ItemMedia variant="icon">
          <Bell />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>{str(p, "title", "New comment")}</ItemTitle>
          <ItemDescription>{str(p, "description", "Mina replied to your note.")}</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Badge variant="secondary">{str(p, "badge", "New")}</Badge>
        </ItemActions>
      </Item>
    </div>
  )
}

function KbdWidget(p: Props) {
  const keys = str(p, "keys", "⌘,K").split(",").map((k) => k.trim())
  return (
    <div className="flex h-full items-center justify-center gap-3 p-6 text-sm">
      <span>{str(p, "label", "Open command menu")}</span>
      <KbdGroup>
        {keys.map((k, i) => (
          <Kbd key={i}>{k}</Kbd>
        ))}
      </KbdGroup>
    </div>
  )
}

function BreadcrumbWidget(p: Props) {
  const items = list(str(p, "items", "Home,Dashboards,Sales"))
  return (
    <div className="flex h-full items-center px-4">
      <Breadcrumb>
        <BreadcrumbList>
          {items.map((i, idx) => (
            <BreadcrumbItem key={idx}>
              <BreadcrumbLink href="#" onClick={(e) => e.preventDefault()}>
                {i}
              </BreadcrumbLink>
              <BreadcrumbSeparator />
            </BreadcrumbItem>
          ))}
          <BreadcrumbItem>
            <BreadcrumbPage>{str(p, "current", "Overview")}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </div>
  )
}

function PaginationWidget(p: Props) {
  const total = Math.max(1, num(p, "total", 12))
  const page = Math.min(total, Math.max(1, num(p, "page", 1)))
  const pages = [page - 1, page, page + 1].filter((n) => n >= 1 && n <= total)
  return (
    <div className="flex h-full items-center justify-center">
      <Pagination>
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious href="#" onClick={(e) => e.preventDefault()} />
          </PaginationItem>
          {pages[0] > 1 && (
            <PaginationItem>
              <PaginationLink href="#" onClick={(e) => e.preventDefault()}>
                1
              </PaginationLink>
            </PaginationItem>
          )}
          {pages[0] > 2 && (
            <PaginationItem>
              <PaginationEllipsis />
            </PaginationItem>
          )}
          {pages.map((n) => (
            <PaginationItem key={n}>
              <PaginationLink href="#" isActive={n === page} onClick={(e) => e.preventDefault()}>
                {n}
              </PaginationLink>
            </PaginationItem>
          ))}
          {pages[pages.length - 1] < total - 1 && (
            <PaginationItem>
              <PaginationEllipsis />
            </PaginationItem>
          )}
          <PaginationItem>
            <PaginationNext href="#" onClick={(e) => e.preventDefault()} />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  )
}

function RadioWidget(p: Props) {
  const options = list(str(p, "options", "Email,SMS,Push"))
  return (
    <div className="grid h-full content-center gap-3 p-6">
      <Label>{str(p, "label", "Notify me by")}</Label>
      <RadioGroup defaultValue={options[0]}>
        {options.map((o) => (
          <div key={o} className="flex items-center gap-2">
            <RadioGroupItem value={o} id={`r-${o}`} />
            <Label htmlFor={`r-${o}`} className="font-normal">
              {o}
            </Label>
          </div>
        ))}
      </RadioGroup>
    </div>
  )
}

function ToggleWidget(p: Props) {
  const [on, setOn] = useState(bool(p, "pressed"))
  return (
    <div className="flex h-full items-center justify-center p-6">
      <Toggle variant={str(p, "variant", "default") === "outline" ? "outline" : "default"} pressed={on} onPressedChange={setOn}>
        {str(p, "text", "Bold")}
      </Toggle>
    </div>
  )
}

function FieldWidget(p: Props) {
  return (
    <div className="grid h-full content-center p-6">
      <Field>
        <FieldLabel htmlFor="fld">{str(p, "label", "Username")}</FieldLabel>
        <Input id="fld" placeholder={str(p, "placeholder", "shadcn")} />
        <FieldDescription>{str(p, "description", "This is your public display name.")}</FieldDescription>
      </Field>
    </div>
  )
}

function ButtonGroupWidget(p: Props) {
  const items = list(str(p, "items", "Day,Week,Month")).slice(0, 5)
  return (
    <div className="flex h-full items-center justify-center p-4">
      <ButtonGroup>
        {items.map((i, idx) => (
          <Button key={i} variant={idx === 0 ? "default" : "outline"} size="sm">
            {i}
          </Button>
        ))}
      </ButtonGroup>
    </div>
  )
}

function InputGroupWidget(p: Props) {
  return (
    <div className="grid h-full content-center p-6">
      <InputGroup>
        <InputGroupAddon>
          <InputGroupText>{str(p, "addon", "https://")}</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput placeholder={str(p, "placeholder", "example.com")} />
      </InputGroup>
    </div>
  )
}

function ScrollListWidget(p: Props) {
  const items = list(str(p, "items", "Revenue up 12%,New signup: Ada,Invoice #1042 paid,Server restarted,Deploy succeeded,Comment on report,Weekly digest sent,Backup complete"))
  return (
    <Card className="h-full gap-0 py-0">
      <CardHeader className="pt-4 pb-2">
        <CardTitle className="text-base">{str(p, "title", "Activity")}</CardTitle>
      </CardHeader>
      <ScrollArea className="min-h-0 flex-1">
        <div className="px-6 pb-4">
          {items.map((i, idx) => (
            <div key={idx}>
              <div className="py-2 text-sm">{i}</div>
              {idx < items.length - 1 && <Separator />}
            </div>
          ))}
        </div>
      </ScrollArea>
    </Card>
  )
}

function NavigationMenuWidget(p: Props) {
  const items = list(str(p, "items", "Overview,Reports,Customers"))
  return (
    <div className="flex h-full items-center px-4">
      <NavigationMenu viewport={false}>
        <NavigationMenuList>
          {items.map((i) => (
            <NavigationMenuItem key={i}>
              <NavigationMenuLink href="#" onClick={(e) => e.preventDefault()} className="rounded-md px-3 py-2">
                {i}
              </NavigationMenuLink>
            </NavigationMenuItem>
          ))}
        </NavigationMenuList>
      </NavigationMenu>
    </div>
  )
}

function MenubarWidget(p: Props) {
  const menus = list(str(p, "menus", "File,Edit,View,Help"))
  return (
    <div className="flex h-full items-center px-2">
      <Menubar className="h-9">
        {menus.map((m) => (
          <MenubarMenu key={m}>
            <MenubarTrigger>{m}</MenubarTrigger>
          </MenubarMenu>
        ))}
      </Menubar>
    </div>
  )
}

function CarouselWidget(p: Props) {
  const slides = list(str(p, "slides", "Q1 highlights,Top products,Customer quotes")).slice(0, 6)
  return (
    <div className="flex h-full items-center px-12">
      <Carousel className="w-full">
        <CarouselContent>
          {slides.map((s, i) => (
            <CarouselItem key={i}>
              <div className="flex aspect-video items-center justify-center rounded-xl border bg-muted text-lg font-medium">{s}</div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
    </div>
  )
}

const RATIOS: Record<string, number> = { "16:9": 16 / 9, "4:3": 4 / 3, "1:1": 1, "3:4": 3 / 4 }
function AspectRatioWidget(p: Props) {
  return (
    <div className="h-full p-4">
      <AspectRatio ratio={RATIOS[str(p, "ratio", "16:9")] ?? 16 / 9} className="h-full overflow-hidden rounded-xl">
        <div className="flex size-full items-center justify-center bg-gradient-to-br from-primary/80 to-chart-2 text-primary-foreground">
          <span className="text-sm font-medium tracking-wide">{str(p, "label", "Image placeholder")}</span>
        </div>
      </AspectRatio>
    </div>
  )
}

function AccordionWidget(p: Props) {
  const titles = list(str(p, "titles", "Is it accessible?,Is it styled?,Is it animated?")).slice(0, 4)
  return (
    <div className="h-full overflow-hidden p-4">
      <Accordion type="single" collapsible defaultValue={titles[0]}>
        {titles.map((t) => (
          <AccordionItem key={t} value={t}>
            <AccordionTrigger>{t}</AccordionTrigger>
            <AccordionContent>{str(p, "body", "Yes. It adheres to the WAI-ARIA design pattern.")}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  )
}

const NAV_ICONS = [House, LayoutDashboard, BarChart3, Users, FileText, Settings]
function SidebarNavWidget(p: Props) {
  const items = list(str(p, "items", "Home,Dashboard,Analytics,Customers,Documents,Settings"))
  const active = str(p, "active", items[1] ?? "")
  return (
    <div className="flex h-full flex-col gap-1 p-3">
      <div className="px-2 pb-2 text-sm font-semibold">{str(p, "brand", "Acme Inc.")}</div>
      {items.map((i, idx) => {
        const Icon = NAV_ICONS[idx % NAV_ICONS.length]
        return (
          <Button key={i} variant={i === active ? "secondary" : "ghost"} className="justify-start gap-2" size="sm">
            <Icon /> {i}
          </Button>
        )
      })}
    </div>
  )
}

function dataTableColumns(p: Props) {
  return [
    readColumn(p, 0, "Name"),
    readColumn(p, 1, "Status", "badge"),
    readColumn(p, 2, "Email", "muted"),
  ]
}

function DataTableWidget(p: Props) {
  const columns = dataTableColumns(p)
  const rows = str(p, "rows", "Ada Lovelace,Active,ada@acme.io\nGrace Hopper,Invited,grace@acme.io\nAlan Turing,Active,alan@acme.io\nKatherine J.,Suspended,kat@acme.io")
    .split("\n")
    .map((l) => l.split(",").map((c) => c.trim()))
    .filter((r) => r.some(Boolean))
  return (
    <Card className="h-full gap-3 py-4">
      <CardHeader>
        <CardTitle>{str(p, "title", "Team members")}</CardTitle>
        <CardDescription>{str(p, "subtitle", "Select rows to bulk-edit")}</CardDescription>
      </CardHeader>
      <CardContent className="min-h-0 flex-1 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox aria-label="Select all" />
              </TableHead>
              {columns.map((column, i) => (
                <TableHead key={i} className={ALIGNMENT_CLASS[column.headerAlignment]}>{column.header}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r, i) => (
              <TableRow key={i}>
                <TableCell>
                  <Checkbox aria-label={`Select ${r[0]}`} />
                </TableCell>
                {columns.map((column, j) => (
                  <ColumnCell
                    key={j}
                    column={column}
                    value={r[j]}
                    className={j === 0 ? "font-medium" : undefined}
                    autoVariant={r[j] === "Suspended" ? "destructive" : "outline"}
                  />
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
      <CardFooter className="justify-between text-xs text-muted-foreground">
        <span>{str(p, "footer", "2 of 4 row(s) selected")}</span>
        <Pagination className="mx-0 w-auto">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious href="#" onClick={(e) => e.preventDefault()} />
            </PaginationItem>
            <PaginationItem>
              <PaginationNext href="#" onClick={(e) => e.preventDefault()} />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </CardFooter>
    </Card>
  )
}

function TextareaWidget(p: Props) {
  return (
    <div className="grid h-full content-center gap-2 p-6">
      <Label>{str(p, "label", "Message")}</Label>
      <Textarea placeholder={str(p, "placeholder", "Type your message here.")} />
    </div>
  )
}

// ---------- defs ----------

const def = (d: Omit<WidgetDef, "description"> & { description?: string }): WidgetDef => ({ description: "", ...d })

export const MORE_WIDGETS: WidgetDef[] = [
  def({ type: "card", label: "Card", category: "cards", description: "Generic card with header, content and footer", size: { w: 432, h: 240 }, defaults: { title: "Card title", subtitle: "Card description", body: "Card content.", footer: "Footer text" }, fields: [f.text("title", "Title"), f.text("subtitle", "Description"), f.area("body", "Content"), f.text("footer", "Footer")], primaryText: "title", component: CardWidget }),
  def({ type: "tooltip", label: "Tooltip (preview)", category: "controls", description: "Static tooltip preview", size: { w: 360, h: 160 }, defaults: { text: "Hover me", tip: "Helpful tooltip text" }, fields: [f.text("text", "Trigger text"), f.text("tip", "Tooltip text")], primaryText: "tip", component: TooltipWidget }),
  def({ type: "hover-card", label: "Hover card (preview)", category: "controls", description: "Static hover card preview", size: { w: 360, h: 200 }, defaults: { text: "@shadcn", name: "shadcn", bio: "Built for beautiful interfaces." }, fields: [f.text("text", "Trigger text"), f.text("name", "Name"), f.area("bio", "Bio")], primaryText: "name", component: HoverCardWidget }),
  def({ type: "skeleton", label: "Skeleton", category: "data", description: "Loading placeholder", size: { w: 400, h: 140 }, defaults: { lines: 3 }, fields: [f.num("lines", "Lines", 1, 6)], component: SkeletonWidget }),
  def({ type: "spinner", label: "Spinner", category: "data", description: "Loading indicator with label", size: { w: 300, h: 100 }, defaults: { label: "Loading data…" }, fields: [f.text("label", "Label")], primaryText: "label", component: SpinnerWidget }),
  def({ type: "empty", label: "Empty state", category: "data", description: "Empty state with icon", size: { w: 420, h: 240 }, defaults: { title: "No messages", description: "New messages will show up here." }, fields: [f.text("title", "Title"), f.text("description", "Description")], primaryText: "title", component: EmptyWidget }),
  def({ type: "item", label: "Item", category: "data", description: "Media, content and action row", size: { w: 480, h: 120 }, defaults: { title: "New comment", description: "Mina replied to your note.", badge: "New" }, fields: [f.text("title", "Title"), f.text("description", "Description"), f.text("badge", "Badge")], primaryText: "title", component: ItemWidget }),
  def({ type: "kbd", label: "Keyboard shortcut", category: "layout", description: "Kbd keys with label", size: { w: 420, h: 96 }, defaults: { label: "Open command menu", keys: "⌘,K" }, fields: [f.text("label", "Label"), f.text("keys", "Keys (comma)")], primaryText: "label", component: KbdWidget }),
  def({ type: "breadcrumb", label: "Breadcrumb", category: "layout", description: "Path navigation", size: { w: 480, h: 56 }, defaults: { items: "Home,Dashboards,Sales", current: "Overview" }, fields: [f.text("items", "Items (comma)"), f.text("current", "Current page")], component: BreadcrumbWidget }),
  def({ type: "pagination", label: "Pagination", category: "controls", description: "Page navigation", size: { w: 480, h: 72 }, defaults: { page: 3, total: 12 }, fields: [f.num("page", "Current page", 1, 99), f.num("total", "Total pages", 1, 99)], component: PaginationWidget }),
  def({ type: "radio-group", label: "Radio group", category: "controls", description: "Single choice from options", size: { w: 360, h: 200 }, defaults: { label: "Notify me by", options: "Email,SMS,Push" }, fields: [f.text("label", "Label"), f.text("options", "Options (comma)")], primaryText: "label", component: RadioWidget }),
  def({ type: "toggle", label: "Toggle", category: "controls", description: "Two-state toggle button", size: { w: 240, h: 100 }, defaults: { text: "Bold", pressed: false, variant: "default" }, fields: [f.text("text", "Text"), f.bool("pressed", "Pressed by default"), f.select("variant", "Variant", ["default", "outline"])], primaryText: "text", component: ToggleWidget }),
  def({ type: "field", label: "Field", category: "controls", description: "Label, input and help text", size: { w: 400, h: 160 }, defaults: { label: "Username", placeholder: "shadcn", description: "This is your public display name." }, fields: [f.text("label", "Label"), f.text("placeholder", "Placeholder"), f.text("description", "Help text")], primaryText: "label", component: FieldWidget }),
  def({ type: "button-group", label: "Button group", category: "controls", description: "Grouped buttons", size: { w: 360, h: 80 }, defaults: { items: "Day,Week,Month" }, fields: [f.text("items", "Items (comma, max 5)")], component: ButtonGroupWidget }),
  def({ type: "input-group", label: "Input group", category: "controls", description: "Input with addon", size: { w: 420, h: 120 }, defaults: { addon: "https://", placeholder: "example.com" }, fields: [f.text("addon", "Addon text"), f.text("placeholder", "Placeholder")], component: InputGroupWidget }),
  def({ type: "textarea", label: "Textarea", category: "controls", description: "Multi-line input with label", size: { w: 400, h: 200 }, defaults: { label: "Message", placeholder: "Type your message here." }, fields: [f.text("label", "Label"), f.text("placeholder", "Placeholder")], primaryText: "label", component: TextareaWidget }),
  def({ type: "scroll-list", label: "Scroll list", category: "data", description: "Scrollable activity list", size: { w: 400, h: 360 }, defaults: { title: "Activity", items: "Revenue up 12%,New signup: Ada,Invoice #1042 paid,Server restarted,Deploy succeeded,Comment on report,Weekly digest sent,Backup complete" }, fields: [f.text("title", "Title"), f.area("items", "Items (one per line or comma)")], primaryText: "title", component: ScrollListWidget }),
  def({ type: "navigation-menu", label: "Navigation menu", category: "layout", description: "Static top navigation", size: { w: 560, h: 56 }, defaults: { items: "Overview,Reports,Customers" }, fields: [f.text("items", "Items (comma)")], component: NavigationMenuWidget }),
  def({ type: "menubar", label: "Menubar", category: "layout", description: "Static menubar", size: { w: 420, h: 48 }, defaults: { menus: "File,Edit,View,Help" }, fields: [f.text("menus", "Menus (comma)")], component: MenubarWidget }),
  def({ type: "carousel", label: "Carousel", category: "cards", description: "Swipeable slides", size: { w: 640, h: 300 }, defaults: { slides: "Q1 highlights,Top products,Customer quotes" }, fields: [f.area("slides", "Slides (comma or line)")], component: CarouselWidget }),
  def({ type: "aspect-ratio", label: "Aspect ratio", category: "layout", description: "Media placeholder in a fixed ratio", size: { w: 480, h: 270 }, defaults: { ratio: "16:9", label: "Image placeholder" }, fields: [f.select("ratio", "Ratio", ["16:9", "4:3", "1:1", "3:4"]), f.text("label", "Label")], primaryText: "label", component: AspectRatioWidget }),
  def({ type: "accordion", label: "Accordion", category: "layout", description: "Collapsible sections", size: { w: 480, h: 280 }, defaults: { titles: "Is it accessible?,Is it styled?,Is it animated?", body: "Yes. It adheres to the WAI-ARIA design pattern." }, fields: [f.text("titles", "Section titles (comma)"), f.area("body", "Section body")], component: AccordionWidget }),
  def({ type: "sidebar-nav", label: "Sidebar nav", category: "layout", description: "Vertical navigation (Button variants)", size: { w: 260, h: 440 }, defaults: { brand: "Acme Inc.", items: "Home,Dashboard,Analytics,Customers,Documents,Settings", active: "Dashboard" }, fields: [f.text("brand", "Brand"), f.text("items", "Items (comma)"), f.text("active", "Active item")], primaryText: "brand", component: SidebarNavWidget }),
  def({ type: "data-table", label: "Data table", category: "data", description: "Table with checkboxes, badges and pagination", size: { w: 760, h: 380 }, defaults: { title: "Team members", subtitle: "Select rows to bulk-edit", rows: "Ada Lovelace,Active,ada@acme.io\nGrace Hopper,Invited,grace@acme.io\nAlan Turing,Active,alan@acme.io\nKatherine J.,Suspended,kat@acme.io", footer: "2 of 4 row(s) selected" }, fields: [f.text("title", "Title"), f.text("subtitle", "Description"), f.area("rows", "Rows (name,status,email)"), f.text("footer", "Footer")], columns: dataTableColumns, primaryText: "title", component: DataTableWidget }),
]
