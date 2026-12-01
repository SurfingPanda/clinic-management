import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Search, TriangleAlert, X, SlidersHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
} from "@/components/dashboard/table-kit"
import { getEmployees, type Employee } from "@/lib/employees"

const ALL_DEPARTMENTS = "all"
const ITEMS_PER_PAGE = 10

type SortColumn = "name" | "department" | "visitCount" | "lastVisitDate"

function getSortValue(employee: Employee, column: SortColumn): string {
  switch (column) {
    case "name":
      return employee.name.toLowerCase()
    case "department":
      return employee.department.toLowerCase()
    case "visitCount":
      return String(employee.visitCount).padStart(10, "0")
    case "lastVisitDate":
      return employee.lastVisitDate ?? ""
  }
}

function formatDate(date: string | null) {
  if (!date) return "—"
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again."
}

export default function Employees() {
  const navigate = useNavigate()
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [search, setSearch] = useState("")
  const [department, setDepartment] = useState(ALL_DEPARTMENTS)
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const hasFilters =
    search.trim() !== "" || department !== ALL_DEPARTMENTS || dateFrom !== "" || dateTo !== ""

  function clearFilters() {
    setSearch("")
    setDepartment(ALL_DEPARTMENTS)
    setDateFrom("")
    setDateTo("")
  }

  function loadEmployees() {
    setLoading(true)
    setLoadError("")
    getEmployees()
      .then(setEmployees)
      .catch((error: unknown) => setLoadError(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadEmployees()
  }, [])

  const departmentOptions = [
    { value: ALL_DEPARTMENTS, label: "All departments" },
    ...Array.from(new Set(employees.map((employee) => employee.department)))
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b))
      .map((value) => ({ value, label: value })),
  ]

  const filteredEmployees = employees.filter((employee) => {
    if (
      search.trim() &&
      !employee.name.toLowerCase().includes(search.trim().toLowerCase())
    ) {
      return false
    }
    if (department !== ALL_DEPARTMENTS && employee.department !== department) return false
    if (dateFrom && (!employee.lastVisitDate || employee.lastVisitDate < dateFrom)) return false
    if (dateTo && (!employee.lastVisitDate || employee.lastVisitDate > dateTo)) return false
    return true
  })

  const { sortColumn, sortDirection, sortedItems: sortedEmployees, handleSort } = useSortableTable<
    Employee,
    SortColumn
  >(filteredEmployees, getSortValue)

  const totalPages = Math.max(1, Math.ceil(sortedEmployees.length / ITEMS_PER_PAGE))
  const paginatedEmployees = sortedEmployees.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )
  const rangeStart = sortedEmployees.length === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1
  const rangeEnd = Math.min(currentPage * ITEMS_PER_PAGE, sortedEmployees.length)

  useEffect(() => {
    setCurrentPage(1)
  }, [search, department, dateFrom, dateTo, sortColumn, sortDirection])

  useEffect(() => {
    setCurrentPage((prev) => Math.min(prev, totalPages))
  }, [totalPages])

  return (
    <div>
      <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
        Employees
      </h2>
      <p className="mt-1 text-muted-foreground">
        Look up an employee to see their past visits and BP checks.
      </p>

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
              placeholder="Search employee name…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="bg-background pl-8"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="department" className="text-xs text-muted-foreground">
            Department
          </Label>
          <Select
            items={departmentOptions}
            value={department}
            onValueChange={(value) => setDepartment(value ?? ALL_DEPARTMENTS)}
          >
            <SelectTrigger id="department" className="w-48 bg-background">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {departmentOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="dateFrom" className="text-xs text-muted-foreground">
            Last visit from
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
            <p className="text-sm text-muted-foreground">Loading employees…</p>
          </div>
        ) : loadError ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-destructive/30 bg-destructive/5 py-24 text-center">
            <TriangleAlert className="size-6 text-destructive" />
            <p className="mt-3 font-heading text-lg font-semibold text-foreground">
              Couldn't load employees
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{loadError}</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={loadEmployees}>
              Try again
            </Button>
          </div>
        ) : employees.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-24 text-center">
            <p className="font-heading text-lg font-semibold text-foreground">No employees yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Employees appear here automatically once a visitation or BP record is logged for
              them.
            </p>
          </div>
        ) : filteredEmployees.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-24 text-center">
            <p className="font-heading text-lg font-semibold text-foreground">No matches</p>
            <p className="mt-1 text-sm text-muted-foreground">
              No employees match your search or filters.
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
                    <SortableTableHead column="name" active={sortColumn} direction={sortDirection} onSort={handleSort}>
                      Name
                    </SortableTableHead>
                    <SortableTableHead
                      column="department"
                      active={sortColumn}
                      direction={sortDirection}
                      onSort={handleSort}
                    >
                      Department
                    </SortableTableHead>
                    <SortableTableHead
                      column="visitCount"
                      active={sortColumn}
                      direction={sortDirection}
                      onSort={handleSort}
                    >
                      Total Visits
                    </SortableTableHead>
                    <SortableTableHead
                      column="lastVisitDate"
                      active={sortColumn}
                      direction={sortDirection}
                      onSort={handleSort}
                    >
                      Last Visit
                    </SortableTableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedEmployees.map((employee, index) => (
                    <TableRow
                      key={employee.id}
                      className={zebraRowClass(index, "cursor-pointer")}
                      onClick={() => navigate(`/dashboard/employees/${employee.id}`)}
                    >
                      <TableCell>
                        <button
                          type="button"
                          onClick={() => navigate(`/dashboard/employees/${employee.id}`)}
                          className="font-medium text-primary underline decoration-primary/50 underline-offset-4 transition-colors hover:text-primary/80 hover:decoration-primary focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {employee.name}
                        </button>
                      </TableCell>
                      <TableCell>{employee.department}</TableCell>
                      <TableCell>{employee.visitCount}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatDate(employee.lastVisitDate)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {!loading && !loadError && sortedEmployees.length > 0 && (
          <TableRangeFooter
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            total={sortedEmployees.length}
            currentPage={currentPage}
            totalPages={totalPages}
            onPrev={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
            onNext={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
            label="employees"
          />
        )}
      </div>
    </div>
  )
}
