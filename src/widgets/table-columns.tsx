import { cn } from "cn"

import { Badge } from "@/components/ui/badge"
import { TableCell } from "@/components/ui/table"
import type { Props } from "@/widgets/types"

export const CELL_TYPES = [
  { value: "text", label: "Text" },
  { value: "badge", label: "Badge" },
  { value: "number", label: "Number" },
  { value: "muted", label: "Muted text" },
] as const

export const COLUMN_ALIGNMENTS = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
] as const

export const TABLE_BADGE_VARIANTS = [
  { value: "auto", label: "Auto by value" },
  { value: "default", label: "Default" },
  { value: "secondary", label: "Secondary" },
  { value: "outline", label: "Outline" },
  { value: "destructive", label: "Destructive" },
] as const

type CellType = (typeof CELL_TYPES)[number]["value"]
type Alignment = (typeof COLUMN_ALIGNMENTS)[number]["value"]
type BadgeVariant = (typeof TABLE_BADGE_VARIANTS)[number]["value"]

export const ALIGNMENT_CLASS: Record<Alignment, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
}

export interface TableColumn {
  header: string
  type: CellType
  alignment: Alignment
  headerAlignment: Alignment
  badgeVariant: BadgeVariant
  tabular: boolean
}

export const columnKey = (index: number, field: "header" | "type" | "alignment" | "badgeVariant") =>
  `column:${index}:${field}`

export function readColumn(props: Props, index: number, header: string, defaultType: CellType = "text", legacyNumeric = false): TableColumn {
  const savedHeader = props[columnKey(index, "header")]
  const savedType = CELL_TYPES.find(({ value }) => value === props[columnKey(index, "type")])?.value
  const alignment = COLUMN_ALIGNMENTS.find(({ value }) => value === props[columnKey(index, "alignment")])?.value
  const badgeVariant = TABLE_BADGE_VARIANTS.find(({ value }) => value === props[columnKey(index, "badgeVariant")])?.value
  const type = savedType ?? defaultType
  const tabular = type === "number" || (!savedType && legacyNumeric)

  return {
    header: typeof savedHeader === "string" ? savedHeader : header,
    type,
    alignment: alignment ?? (tabular ? "right" : "left"),
    // Older tables aligned the amount cells to the right and left the header on the left.
    headerAlignment: alignment ?? (savedType === "number" ? "right" : "left"),
    badgeVariant: badgeVariant ?? "auto",
    tabular,
  }
}

export function ColumnCell({ column, value, className, autoVariant = "outline" }: {
  column: TableColumn
  value: string | undefined
  className?: string
  autoVariant?: Exclude<BadgeVariant, "auto">
}) {
  return (
    <TableCell className={cn(
      ALIGNMENT_CLASS[column.alignment],
      column.tabular && "tabular-nums",
      column.type === "muted" && "text-muted-foreground",
      className,
    )}>
      {column.type === "badge"
        ? <Badge variant={column.badgeVariant === "auto" ? autoVariant : column.badgeVariant}>{value}</Badge>
        : value}
    </TableCell>
  )
}
