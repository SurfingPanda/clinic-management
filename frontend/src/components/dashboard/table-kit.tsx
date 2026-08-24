import { useState, type ComponentProps, type ReactNode } from "react"
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { TableHead } from "@/components/ui/table"

export type SortDirection = "asc" | "desc"

export function useSortableTable<T, C extends string>(
  items: T[],
  getValue: (item: T, column: C) => string
) {
  const [sortColumn, setSortColumn] = useState<C | null>(null)
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc")

  function handleSort(column: C) {
    if (sortColumn !== column) {
      setSortColumn(column)
      setSortDirection("asc")
      return
    }
    if (sortDirection === "asc") {
      setSortDirection("desc")
    } else {
      setSortColumn(null)
    }
  }

  const sortedItems = sortColumn
    ? [...items].sort((a, b) => {
        const cmp = getValue(a, sortColumn).localeCompare(getValue(b, sortColumn), undefined, {
          numeric: true,
        })
        return sortDirection === "asc" ? cmp : -cmp
      })
    : items

  return { sortColumn, sortDirection, sortedItems, handleSort, setSortColumn, setSortDirection }
}

export const corporateHeaderRowClass =
  "divide-x divide-border/60 border-b-2 border-border bg-muted/50 hover:bg-muted/50"

export const plainHeadClass = "text-xs font-semibold tracking-wide text-muted-foreground uppercase"

export function zebraRowClass(index: number, extra?: string) {
  return cn("divide-x divide-border/40", index % 2 === 1 && "bg-muted/25 hover:bg-muted/40", extra)
}

export function SortableTableHead<C extends string>({
  column,
  active,
  direction,
  onSort,
  children,
  className,
  align,
  suffix,
}: {
  column: C
  active: C | null
  direction: SortDirection
  onSort: (column: C) => void
  children: ReactNode
  className?: string
  align?: "right"
  suffix?: ReactNode
}) {
  const isActive = active === column
  return (
    <TableHead className={cn("p-0", plainHeadClass, className)}>
      <div className={cn("flex items-center", align === "right" && "justify-end")}>
        <button
          type="button"
          onClick={() => onSort(column)}
          className={cn(
            "group/sort flex h-10 flex-1 items-center gap-1.5 px-2 text-left transition-colors select-none hover:bg-muted/70 hover:text-foreground",
            align === "right" && "justify-end text-right",
            isActive && "text-foreground"
          )}
        >
          <span className="truncate">{children}</span>
          <span className="flex size-3.5 shrink-0 items-center justify-center">
            {isActive ? (
              direction === "asc" ? (
                <ArrowUp className="size-3.5 text-primary" />
              ) : (
                <ArrowDown className="size-3.5 text-primary" />
              )
            ) : (
              <ArrowUpDown className="size-3.5 text-muted-foreground/40 opacity-0 transition-opacity group-hover/sort:opacity-100" />
            )}
          </span>
        </button>
        {suffix && <span className="pr-2">{suffix}</span>}
      </div>
    </TableHead>
  )
}

export function RowActions({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "inline-flex divide-x divide-border/70 overflow-hidden rounded-lg border border-border/70 shadow-sm",
        className
      )}
    >
      {children}
    </div>
  )
}

export function RowActionButton({
  tone = "default",
  className,
  ...props
}: ComponentProps<typeof Button> & { tone?: "default" | "primary" | "destructive" }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      className={cn(
        "rounded-none hover:bg-muted",
        tone === "primary" && "hover:bg-primary/10 hover:text-primary",
        tone === "destructive" && "hover:bg-destructive/10 hover:text-destructive",
        className
      )}
      {...props}
    />
  )
}

export const gradientButtonClass =
  "border-0 bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-sm shadow-blue-600/25 hover:opacity-95 hover:shadow-md hover:-translate-y-px transition-all"

export const toolbarOutlineButtonClass =
  "border-border/80 bg-background shadow-sm hover:shadow-md hover:-translate-y-px transition-all"

export function TableRangeFooter({
  rangeStart,
  rangeEnd,
  total,
  currentPage,
  totalPages,
  onPrev,
  onNext,
  label = "records",
}: {
  rangeStart: number
  rangeEnd: number
  total: number
  currentPage: number
  totalPages: number
  onPrev: () => void
  onNext: () => void
  label?: string
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
      <p className="text-sm text-muted-foreground">
        Showing <span className="font-medium text-foreground">{rangeStart}–{rangeEnd}</span> of{" "}
        <span className="font-medium text-foreground">{total}</span> {label}
      </p>
      {totalPages > 1 && (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shadow-sm"
            disabled={currentPage === 1}
            onClick={onPrev}
          >
            <ChevronLeft />
            Previous
          </Button>
          <span className="rounded-lg border border-border/70 bg-muted/40 px-3 py-1.5 text-sm font-medium text-foreground">
            {currentPage} / {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shadow-sm"
            disabled={currentPage === totalPages}
            onClick={onNext}
          >
            Next
            <ChevronRight />
          </Button>
        </div>
      )}
    </div>
  )
}
