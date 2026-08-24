import { useEffect, useState } from "react"
import { FileDown, Search, TriangleAlert, X, History, SlidersHorizontal } from "lucide-react"
import * as XLSX from "xlsx"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/ui/table"
import {
  useSortableTable,
  SortableTableHead,
  corporateHeaderRowClass,
  zebraRowClass,
  TableRangeFooter,
  toolbarOutlineButtonClass,
} from "@/components/dashboard/table-kit"
import {
  getAuditLogs,
  type AuditLogRecord,
  type AuditLogAction,
  type AuditLogModule,
} from "@/lib/auditLogs"

const ITEMS_PER_PAGE = 7

type SortColumn = "createdAt" | "userName" | "action" | "module" | "description"

const ACTION_STYLES: Record<AuditLogAction, { label: string; className: string }> = {
  created: {
    label: "Created",
    className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-400",
  },
  updated: {
    label: "Updated",
    className: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-400",
  },
  deleted: { label: "Deleted", className: "bg-destructive/10 text-destructive" },
  dispensed: {
    label: "Dispensed",
    className: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-400",
  },
  restocked: {
    label: "Restocked",
    className: "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-400",
  },
}

const MODULE_LABELS: Record<AuditLogModule, string> = {
  Employee: "Employee",
  Visitation: "Visitation",
  Consultation: "Consultation",
  BloodPressureRecord: "BP Record",
  IncidentReport: "Incident Report",
  Absence: "Absence",
  Medicine: "Medicine",
  CalendarEvent: "Calendar",
}

const ACTION_OPTIONS = [
  { value: "all", label: "All actions" },
  ...(Object.keys(ACTION_STYLES) as AuditLogAction[]).map((action) => ({
    value: action,
    label: ACTION_STYLES[action].label,
  })),
] as const

const MODULE_OPTIONS = [
  { value: "all", label: "All modules" },
  ...(Object.keys(MODULE_LABELS) as AuditLogModule[]).map((module) => ({
    value: module,
    label: MODULE_LABELS[module],
  })),
] as const

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again."
}

function getSortValue(log: AuditLogRecord, column: SortColumn): string {
  switch (column) {
    case "createdAt":
      return log.createdAt
    case "userName":
      return log.userName.toLowerCase()
    case "action":
      return ACTION_STYLES[log.action].label.toLowerCase()
    case "module":
      return MODULE_LABELS[log.module].toLowerCase()
    case "description":
      return log.description.toLowerCase()
  }
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

function exportToXlsx(logs: AuditLogRecord[]) {
  const rows = logs.map((log) => ({
    "Date/Time": formatDateTime(log.createdAt),
    User: log.userName,
    Action: ACTION_STYLES[log.action].label,
    Module: MODULE_LABELS[log.module],
    Description: log.description,
  }))

  const worksheet = XLSX.utils.json_to_sheet(rows)
  worksheet["!cols"] = [{ wch: 20 }, { wch: 18 }, { wch: 12 }, { wch: 16 }, { wch: 50 }]

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, "Audit Logs")

  const stamp = new Date().toISOString().slice(0, 10)
  XLSX.writeFile(workbook, `audit-logs-${stamp}.xlsx`)
}

export default function AuditLogs() {
  const [logs, setLogs] = useState<AuditLogRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")

  const [search, setSearch] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [actionFilter, setActionFilter] = useState<"all" | AuditLogAction>("all")
  const [moduleFilter, setModuleFilter] = useState<"all" | AuditLogModule>("all")
  const [currentPage, setCurrentPage] = useState(1)

  const hasFilters =
    search.trim() !== "" ||
    dateFrom !== "" ||
    dateTo !== "" ||
    actionFilter !== "all" ||
    moduleFilter !== "all"

  function clearFilters() {
    setSearch("")
    setDateFrom("")
    setDateTo("")
    setActionFilter("all")
    setModuleFilter("all")
  }

  function loadLogs() {
    setLoading(true)
    setLoadError("")
    getAuditLogs()
      .then(setLogs)
      .catch((error: unknown) => setLoadError(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadLogs()
  }, [])

  const filteredLogs = logs.filter((log) => {
    if (search.trim()) {
      const term = search.trim().toLowerCase()
      if (
        !log.description.toLowerCase().includes(term) &&
        !log.userName.toLowerCase().includes(term)
      ) {
        return false
      }
    }
    const logDate = log.createdAt.slice(0, 10)
    if (dateFrom && logDate < dateFrom) return false
    if (dateTo && logDate > dateTo) return false
    if (actionFilter !== "all" && log.action !== actionFilter) return false
    if (moduleFilter !== "all" && log.module !== moduleFilter) return false
    return true
  })

  const { sortColumn, sortDirection, sortedItems: sortedLogs, handleSort } = useSortableTable<
    AuditLogRecord,
    SortColumn
  >(filteredLogs, getSortValue)

  const totalPages = Math.max(1, Math.ceil(sortedLogs.length / ITEMS_PER_PAGE))
  const paginatedLogs = sortedLogs.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )
  const rangeStart = sortedLogs.length === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1
  const rangeEnd = Math.min(currentPage * ITEMS_PER_PAGE, sortedLogs.length)

  useEffect(() => {
    setCurrentPage(1)
  }, [search, dateFrom, dateTo, actionFilter, moduleFilter, sortColumn, sortDirection])

  useEffect(() => {
    setCurrentPage((prev) => Math.min(prev, totalPages))
  }, [totalPages])

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Audit Logs
          </h2>
          <p className="mt-1 text-muted-foreground">
            A trail of clinic activity — who added, changed, or dispensed what, and when.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="lg"
          className={toolbarOutlineButtonClass}
          disabled={sortedLogs.length === 0}
          onClick={() => exportToXlsx(sortedLogs)}
        >
          <FileDown />
          Export to Excel
        </Button>
      </div>

      <div className="mt-6 flex flex-wrap items-end gap-3 rounded-xl border border-border/60 bg-muted/25 p-4">
        <div className="flex items-center gap-1.5 pb-2 pr-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          <SlidersHorizontal className="size-3.5" />
          Filters
        </div>

        <div className="flex min-w-48 flex-1 flex-col gap-2">
          <Label htmlFor="search" className="text-xs text-muted-foreground">
            Search
          </Label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="search"
              placeholder="Search description or user…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="bg-background pl-8"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="dateFrom" className="text-xs text-muted-foreground">
            From
          </Label>
          <Input
            id="dateFrom"
            type="date"
            value={dateFrom}
            onChange={(event) => setDateFrom(event.target.value)}
            className="w-fit bg-background"
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="dateTo" className="text-xs text-muted-foreground">
            to
          </Label>
          <Input
            id="dateTo"
            type="date"
            value={dateTo}
            onChange={(event) => setDateTo(event.target.value)}
            className="w-fit bg-background"
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="action" className="text-xs text-muted-foreground">
            Action
          </Label>
          <Select
            items={ACTION_OPTIONS}
            value={actionFilter}
            onValueChange={(value) => setActionFilter((value as typeof actionFilter) ?? "all")}
          >
            <SelectTrigger id="action" className="bg-background">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ACTION_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="module" className="text-xs text-muted-foreground">
            Module
          </Label>
          <Select
            items={MODULE_OPTIONS}
            value={moduleFilter}
            onValueChange={(value) => setModuleFilter((value as typeof moduleFilter) ?? "all")}
          >
            <SelectTrigger id="module" className="bg-background">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MODULE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {hasFilters && (
          <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
            <X />
            Clear
          </Button>
        )}
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-24 text-center">
            <p className="text-sm text-muted-foreground">Loading audit logs…</p>
          </div>
        ) : loadError ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-destructive/30 bg-destructive/5 py-24 text-center">
            <TriangleAlert className="size-6 text-destructive" />
            <p className="mt-3 font-heading text-lg font-semibold text-foreground">
              Couldn't load audit logs
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{loadError}</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={loadLogs}>
              Try again
            </Button>
          </div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-24 text-center">
            <History className="size-6 text-muted-foreground" />
            <p className="mt-3 font-heading text-lg font-semibold text-foreground">
              No activity yet
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Actions across the clinic (visitations, records, inventory) will show up here.
            </p>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-24 text-center">
            <p className="font-heading text-lg font-semibold text-foreground">No matches</p>
            <p className="mt-1 text-sm text-muted-foreground">
              No log entries match your search or filters.
            </p>
            <Button variant="outline" size="sm" className="mt-4" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border/60 bg-background shadow-sm">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className={corporateHeaderRowClass}>
                    <SortableTableHead
                      column="createdAt"
                      active={sortColumn}
                      direction={sortDirection}
                      onSort={handleSort}
                    >
                      Date/Time
                    </SortableTableHead>
                    <SortableTableHead
                      column="userName"
                      active={sortColumn}
                      direction={sortDirection}
                      onSort={handleSort}
                    >
                      User
                    </SortableTableHead>
                    <SortableTableHead column="action" active={sortColumn} direction={sortDirection} onSort={handleSort}>
                      Action
                    </SortableTableHead>
                    <SortableTableHead column="module" active={sortColumn} direction={sortDirection} onSort={handleSort}>
                      Module
                    </SortableTableHead>
                    <SortableTableHead
                      column="description"
                      active={sortColumn}
                      direction={sortDirection}
                      onSort={handleSort}
                    >
                      Description
                    </SortableTableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedLogs.map((log, index) => (
                    <TableRow key={log.id} className={zebraRowClass(index)}>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDateTime(log.createdAt)}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">{log.userName}</TableCell>
                      <TableCell>
                        <Badge className={ACTION_STYLES[log.action].className}>
                          {ACTION_STYLES[log.action].label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {MODULE_LABELS[log.module]}
                      </TableCell>
                      <TableCell className="text-foreground">{log.description}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {!loading && !loadError && sortedLogs.length > 0 && (
          <TableRangeFooter
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            total={sortedLogs.length}
            currentPage={currentPage}
            totalPages={totalPages}
            onPrev={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
            onNext={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
            label="log entries"
          />
        )}
      </div>
    </div>
  )
}
