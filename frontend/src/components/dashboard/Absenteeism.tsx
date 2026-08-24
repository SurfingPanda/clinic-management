import { useEffect, useState, type FormEvent } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import {
  Plus,
  TriangleAlert,
  Search,
  X,
  Eye,
  Pencil,
  FileDown,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Check,
  Ban,
  CalendarDays,
  UserX,
  Percent,
  CalendarCheck,
  TrendingUp,
  TrendingDown,
  SlidersHorizontal,
  CalendarX,
  MessageCircle,
  UserRound,
} from "lucide-react"
import * as XLSX from "xlsx"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table"
import {
  useSortableTable,
  SortableTableHead,
  corporateHeaderRowClass,
  zebraRowClass,
  gradientButtonClass,
  toolbarOutlineButtonClass,
} from "@/components/dashboard/table-kit"
import { SectionLabel, FormSection } from "@/components/dashboard/form-kit"
import {
  addAbsence,
  getAbsences,
  updateAbsence,
  updateAbsenceStatus,
  ABSENCE_TYPE_LABELS,
  ABSENCE_STATUS_LABELS,
  ABSENCE_STATUS_BADGE_CLASS,
  type Absence,
  type AbsenceInput,
  type AbsenceType,
  type AbsenceStatus,
} from "@/lib/absences"
import { getEmployees, type Employee } from "@/lib/employees"
import { getCurrentUser } from "@/lib/auth"
import { buildAbsenceTypeBreakdown, ABSENCE_TYPE_COLORS } from "@/lib/chartData"
import AbsenceTypeChart from "@/components/dashboard/charts/AbsenceTypeChart"

const ITEMS_PER_PAGE = 7
const ALL_DEPARTMENTS = "all"
const ALL_STATUSES = "all"

type SortColumn = "employeeName" | "department" | "dateFrom" | "days" | "type" | "status"

function getSortValue(record: Absence, column: SortColumn): string {
  switch (column) {
    case "employeeName":
      return record.employeeName.toLowerCase()
    case "department":
      return record.department.toLowerCase()
    case "dateFrom":
      return record.dateFrom
    case "days":
      return String(daysBetween(record.dateFrom, record.dateTo)).padStart(10, "0")
    case "type":
      return ABSENCE_TYPE_LABELS[record.type].toLowerCase()
    case "status":
      return ABSENCE_STATUS_LABELS[record.status].toLowerCase()
  }
}

const TYPE_OPTIONS = (Object.keys(ABSENCE_TYPE_LABELS) as AbsenceType[]).map((value) => ({
  value,
  label: ABSENCE_TYPE_LABELS[value],
}))

const STATUS_OPTIONS = (Object.keys(ABSENCE_STATUS_LABELS) as AbsenceStatus[]).map((value) => ({
  value,
  label: ABSENCE_STATUS_LABELS[value],
}))

type FormState = AbsenceInput

const EMPTY_FORM: FormState = {
  employeeName: "",
  department: "",
  dateFrom: "",
  dateTo: "",
  type: "sick",
  reason: "",
  status: "pending",
  documentedBy: "",
}

function formatDate(date: string) {
  if (!date) return ""
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

function toDateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function monthKeyOf(date: string) {
  return date.slice(0, 7)
}

function weekdaysInMonth(year: number, monthIndex: number) {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  let count = 0
  for (let day = 1; day <= daysInMonth; day++) {
    const weekday = new Date(year, monthIndex, day).getDay()
    if (weekday !== 0 && weekday !== 6) count++
  }
  return count
}

function daysBetween(dateFrom: string, dateTo: string) {
  if (!dateFrom || !dateTo) return 0
  const from = new Date(`${dateFrom}T00:00:00`)
  const to = new Date(`${dateTo}T00:00:00`)
  return Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1
}

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?"
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again."
}

function getPageNumbers(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const pages = new Set([1, total, current - 1, current, current + 1])
  const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b)
  const result: (number | "ellipsis")[] = []
  let previous = 0
  for (const page of sorted) {
    if (previous && page - previous > 1) result.push("ellipsis")
    result.push(page)
    previous = page
  }
  return result
}

function exportToXlsx(records: Absence[]) {
  const rows = records.map((record) => ({
    "Date From": formatDate(record.dateFrom),
    "Date To": formatDate(record.dateTo),
    Days: daysBetween(record.dateFrom, record.dateTo),
    "Employee Name": record.employeeName,
    Department: record.department,
    Type: ABSENCE_TYPE_LABELS[record.type],
    Status: ABSENCE_STATUS_LABELS[record.status],
    Reason: record.reason,
    "Documented By": record.documentedBy,
  }))

  const worksheet = XLSX.utils.json_to_sheet(rows)
  worksheet["!cols"] = [
    { wch: 12 },
    { wch: 12 },
    { wch: 8 },
    { wch: 22 },
    { wch: 22 },
    { wch: 22 },
    { wch: 12 },
    { wch: 30 },
    { wch: 20 },
  ]

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, "Absences")

  const stamp = new Date().toISOString().slice(0, 10)
  XLSX.writeFile(workbook, `absenteeism-${stamp}.xlsx`)
}

export default function Absenteeism() {
  const location = useLocation()
  const navigate = useNavigate()

  const [records, setRecords] = useState<Absence[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")

  const [employees, setEmployees] = useState<Employee[]>([])

  const [open, setOpen] = useState(false)
  const [editingRecord, setEditingRecord] = useState<Absence | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState("")

  const [viewingRecord, setViewingRecord] = useState<Absence | null>(null)

  const [search, setSearch] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [department, setDepartment] = useState(ALL_DEPARTMENTS)
  const [status, setStatus] = useState(ALL_STATUSES)
  const [currentPage, setCurrentPage] = useState(1)
  const [statusError, setStatusError] = useState("")
  const [statusBusyId, setStatusBusyId] = useState<number | null>(null)

  const hasFilters =
    search.trim() !== "" ||
    dateFrom !== "" ||
    dateTo !== "" ||
    department !== ALL_DEPARTMENTS ||
    status !== ALL_STATUSES

  function clearFilters() {
    setSearch("")
    setDateFrom("")
    setDateTo("")
    setDepartment(ALL_DEPARTMENTS)
    setStatus(ALL_STATUSES)
  }

  const departmentOptions = [
    { value: ALL_DEPARTMENTS, label: "All Departments" },
    ...Array.from(new Set(employees.map((employee) => employee.department)))
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b))
      .map((value) => ({ value, label: value })),
  ]

  const statusFilterOptions = [
    { value: ALL_STATUSES, label: "All Status" },
    ...STATUS_OPTIONS,
  ]

  const filteredRecords = records.filter((record) => {
    if (search.trim() && !record.employeeName.toLowerCase().includes(search.trim().toLowerCase())) {
      return false
    }
    if (dateFrom && record.dateFrom < dateFrom) return false
    if (dateTo && record.dateFrom > dateTo) return false
    if (department !== ALL_DEPARTMENTS && record.department !== department) return false
    if (status !== ALL_STATUSES && record.status !== status) return false
    return true
  })

  const { sortColumn, sortDirection, sortedItems: sortedRecords, handleSort } = useSortableTable<
    Absence,
    SortColumn
  >(filteredRecords, getSortValue)

  const totalPages = Math.max(1, Math.ceil(sortedRecords.length / ITEMS_PER_PAGE))
  const paginatedRecords = sortedRecords.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )
  const rangeStart = sortedRecords.length === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1
  const rangeEnd = Math.min(currentPage * ITEMS_PER_PAGE, sortedRecords.length)

  useEffect(() => {
    setCurrentPage(1)
  }, [search, dateFrom, dateTo, department, status, sortColumn, sortDirection])

  useEffect(() => {
    setCurrentPage((prev) => Math.min(prev, totalPages))
  }, [totalPages])

  function loadRecords() {
    setLoading(true)
    setLoadError("")
    getAbsences()
      .then(setRecords)
      .catch((error: unknown) => setLoadError(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadRecords()
    getEmployees()
      .then(setEmployees)
      .catch(() => {})
  }, [])

  useEffect(() => {
    if ((location.state as { openAdd?: boolean } | null)?.openAdd) {
      openAddDialog()
      navigate(location.pathname, { replace: true, state: {} })
    }
  }, [location.state])

  function updateField<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  function resetForm() {
    setForm(EMPTY_FORM)
    setEditingRecord(null)
  }

  function openAddDialog() {
    setEditingRecord(null)
    setForm({ ...EMPTY_FORM, documentedBy: getCurrentUser()?.name ?? "" })
    setFormError("")
    setOpen(true)
  }

  function openEditDialog(record: Absence) {
    setEditingRecord(record)
    setForm({
      employeeName: record.employeeName,
      department: record.department,
      dateFrom: record.dateFrom,
      dateTo: record.dateTo,
      type: record.type,
      reason: record.reason,
      status: record.status,
      documentedBy: record.documentedBy,
    })
    setFormError("")
    setOpen(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError("")

    const payload: AbsenceInput = {
      employeeName: form.employeeName,
      department: form.department,
      dateFrom: form.dateFrom,
      dateTo: form.dateTo,
      type: form.type,
      reason: form.reason,
      status: form.status,
      documentedBy: form.documentedBy,
    }

    setSaving(true)
    try {
      if (editingRecord) {
        const record = await updateAbsence(editingRecord.id, payload)
        setRecords((prev) => prev.map((r) => (r.id === record.id ? record : r)))
      } else {
        const record = await addAbsence(payload)
        setRecords((prev) => [record, ...prev])
      }
      resetForm()
      setOpen(false)
    } catch (error) {
      setFormError(getErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  async function handleStatusChange(record: Absence, nextStatus: AbsenceStatus) {
    setStatusError("")
    setStatusBusyId(record.id)
    try {
      const updated = await updateAbsenceStatus(record.id, nextStatus)
      setRecords((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
    } catch (error) {
      setStatusError(getErrorMessage(error))
    } finally {
      setStatusBusyId(null)
    }
  }

  const today = new Date()
  const todayKey = toDateKey(today)
  const currentMonthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`
  const previousMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1)
  const previousMonthKey = `${previousMonthDate.getFullYear()}-${String(previousMonthDate.getMonth() + 1).padStart(2, "0")}`

  const thisMonthRecords = records.filter((r) => monthKeyOf(r.dateFrom) === currentMonthKey)
  const lastMonthRecords = records.filter((r) => monthKeyOf(r.dateFrom) === previousMonthKey)

  const totalAbsencesThisMonth = thisMonthRecords.length
  const totalAbsencesLastMonth = lastMonthRecords.length
  const absencesDelta =
    totalAbsencesLastMonth > 0
      ? ((totalAbsencesThisMonth - totalAbsencesLastMonth) / totalAbsencesLastMonth) * 100
      : null

  const absentToday = records.filter((r) => r.dateFrom <= todayKey && r.dateTo >= todayKey).length

  const totalWorkingDays = weekdaysInMonth(today.getFullYear(), today.getMonth()) * Math.max(employees.length, 1)
  const totalAbsentDaysThisMonth = thisMonthRecords.reduce(
    (sum, r) => sum + daysBetween(r.dateFrom, r.dateTo),
    0
  )
  const absenceRate = totalWorkingDays > 0 ? (totalAbsentDaysThisMonth / totalWorkingDays) * 100 : 0

  const lastMonthWorkingDays =
    weekdaysInMonth(previousMonthDate.getFullYear(), previousMonthDate.getMonth()) *
    Math.max(employees.length, 1)
  const totalAbsentDaysLastMonth = lastMonthRecords.reduce(
    (sum, r) => sum + daysBetween(r.dateFrom, r.dateTo),
    0
  )
  const lastMonthAbsenceRate =
    lastMonthWorkingDays > 0 ? (totalAbsentDaysLastMonth / lastMonthWorkingDays) * 100 : 0
  const absenceRateDelta = absenceRate - lastMonthAbsenceRate

  const typeBreakdown = buildAbsenceTypeBreakdown(thisMonthRecords)

  const mostAbsentEmployees = Object.values(
    thisMonthRecords.reduce<Record<string, { name: string; employeeId: number | null; days: number }>>(
      (acc, record) => {
        const key = record.employeeName.toLowerCase()
        if (!acc[key]) {
          acc[key] = { name: record.employeeName, employeeId: record.employeeId, days: 0 }
        }
        acc[key].days += daysBetween(record.dateFrom, record.dateTo)
        return acc
      },
      {}
    )
  )
    .sort((a, b) => b.days - a.days)
    .slice(0, 5)

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Absenteeism Tracking
          </h2>
          <p className="mt-1 text-muted-foreground">Monitor and track employee absences.</p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className={toolbarOutlineButtonClass}
            disabled={sortedRecords.length === 0}
            onClick={() => exportToXlsx(sortedRecords)}
          >
            <FileDown />
            Export Report
          </Button>
          <Button size="lg" className={gradientButtonClass} onClick={openAddDialog}>
            <Plus />
            Add Record
          </Button>
        </div>

        <Dialog
          open={open}
          onOpenChange={(nextOpen) => {
            setOpen(nextOpen)
            if (!nextOpen) {
              setFormError("")
              resetForm()
            }
          }}
        >
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                  <UserX className="size-5" />
                </span>
                <div>
                  <DialogTitle>{editingRecord ? "Edit Absence Record" : "Add Absence Record"}</DialogTitle>
                  <DialogDescription>
                    {editingRecord
                      ? "Update the details of this employee's absence."
                      : "Log the details of an employee's absence."}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex max-h-[65vh] flex-col gap-4 overflow-y-auto px-1 py-0.5">
                <FormSection>
                  <SectionLabel icon={CalendarX} tone="amber">
                    Absence Details
                  </SectionLabel>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="employeeName">Employee Name</Label>
                    <Input
                      id="employeeName"
                      list="employee-names"
                      placeholder="Juan Dela Cruz"
                      value={form.employeeName}
                      onChange={(event) => {
                        const name = event.target.value
                        updateField("employeeName", name)
                        if (!form.department) {
                          const match = employees.find(
                            (employee) => employee.name.toLowerCase() === name.trim().toLowerCase()
                          )
                          if (match) updateField("department", match.department)
                        }
                      }}
                      required
                      className="bg-background"
                    />
                    <datalist id="employee-names">
                      {employees.map((employee) => (
                        <option key={employee.id} value={employee.name} />
                      ))}
                    </datalist>
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="department">Department</Label>
                    <Input
                      id="department"
                      placeholder="IT Department"
                      value={form.department}
                      onChange={(event) => updateField("department", event.target.value)}
                      required
                      className="bg-background"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="dateFrom">Absent From</Label>
                      <div className="relative">
                        <CalendarDays className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="dateFrom"
                          type="date"
                          value={form.dateFrom}
                          onChange={(event) => {
                            const value = event.target.value
                            updateField("dateFrom", value)
                            if (form.dateTo && form.dateTo < value) updateField("dateTo", value)
                          }}
                          required
                          className="bg-background pl-8"
                        />
                      </div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="dateTo">Absent To</Label>
                      <div className="relative">
                        <CalendarDays className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="dateTo"
                          type="date"
                          min={form.dateFrom || undefined}
                          value={form.dateTo}
                          onChange={(event) => updateField("dateTo", event.target.value)}
                          required
                          className="bg-background pl-8"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="type">Type of Absence</Label>
                      <Select
                        items={TYPE_OPTIONS}
                        value={form.type}
                        onValueChange={(value) => updateField("type", (value ?? "sick") as AbsenceType)}
                      >
                        <SelectTrigger id="type" className="w-full bg-background">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {TYPE_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="status">Status</Label>
                      <Select
                        items={STATUS_OPTIONS}
                        value={form.status}
                        onValueChange={(value) => updateField("status", (value ?? "pending") as AbsenceStatus)}
                      >
                        <SelectTrigger id="status" className="w-full bg-background">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUS_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="reason" className="flex items-center gap-1.5">
                      <MessageCircle className="size-3.5 text-muted-foreground" />
                      Reason / Details
                    </Label>
                    <Textarea
                      id="reason"
                      placeholder="Explain the reason for the absence"
                      value={form.reason}
                      onChange={(event) => updateField("reason", event.target.value)}
                      required
                      className="bg-background"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="documentedBy" className="flex items-center gap-1.5">
                      <UserRound className="size-3.5 text-muted-foreground" />
                      Documented By
                    </Label>
                    <Input
                      id="documentedBy"
                      placeholder="Nurse Joy"
                      value={form.documentedBy}
                      onChange={(event) => updateField("documentedBy", event.target.value)}
                      required
                      className="bg-background"
                    />
                  </div>
                </FormSection>

                {formError && (
                  <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                    {formError}
                  </div>
                )}
              </div>

              <DialogFooter>
                <DialogClose render={<Button type="button" variant="outline" disabled={saving} />}>
                  Cancel
                </DialogClose>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving…" : editingRecord ? "Save Changes" : "Save Record"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="ring-border/60">
          <CardHeader>
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <CalendarDays className="size-5" />
            </span>
            <CardTitle className="mt-3 text-2xl">{totalAbsencesThisMonth}</CardTitle>
            <CardDescription>Total Absences · This Month</CardDescription>
            {absencesDelta !== null && (
              <p
                className={
                  "mt-1 flex items-center gap-1 text-xs font-medium " +
                  (absencesDelta <= 0 ? "text-emerald-600" : "text-destructive")
                }
              >
                {absencesDelta <= 0 ? <TrendingDown className="size-3.5" /> : <TrendingUp className="size-3.5" />}
                {Math.abs(absencesDelta).toFixed(0)}% from last month
              </p>
            )}
          </CardHeader>
        </Card>

        <Card className="ring-border/60">
          <CardHeader>
            <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
              <UserX className="size-5" />
            </span>
            <CardTitle className="mt-3 text-2xl">{absentToday}</CardTitle>
            <CardDescription>Absent Today · of {employees.length} Employees</CardDescription>
          </CardHeader>
        </Card>

        <Card className="ring-border/60">
          <CardHeader>
            <span className="flex size-10 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
              <Percent className="size-5" />
            </span>
            <CardTitle className="mt-3 text-2xl">{absenceRate.toFixed(2)}%</CardTitle>
            <CardDescription>Absence Rate · This Month</CardDescription>
            {lastMonthWorkingDays > 0 && (
              <p
                className={
                  "mt-1 flex items-center gap-1 text-xs font-medium " +
                  (absenceRateDelta <= 0 ? "text-emerald-600" : "text-destructive")
                }
              >
                {absenceRateDelta <= 0 ? <TrendingDown className="size-3.5" /> : <TrendingUp className="size-3.5" />}
                {Math.abs(absenceRateDelta).toFixed(1)}pp from last month
              </p>
            )}
          </CardHeader>
        </Card>

        <Card className="ring-border/60">
          <CardHeader>
            <span className="flex size-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
              <CalendarCheck className="size-5" />
            </span>
            <CardTitle className="mt-3 text-2xl">{totalWorkingDays}</CardTitle>
            <CardDescription>Total Working Days · This Month</CardDescription>
          </CardHeader>
        </Card>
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
              placeholder="Search employee name…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="bg-background pl-8"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="dateFromFilter" className="text-xs text-muted-foreground">
            Date from
          </Label>
          <Input
            id="dateFromFilter"
            type="date"
            value={dateFrom}
            onChange={(event) => setDateFrom(event.target.value)}
            className="w-fit bg-background"
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="dateToFilter" className="text-xs text-muted-foreground">
            to
          </Label>
          <Input
            id="dateToFilter"
            type="date"
            value={dateTo}
            onChange={(event) => setDateTo(event.target.value)}
            className="w-fit bg-background"
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="departmentFilter" className="text-xs text-muted-foreground">
            Department
          </Label>
          <Select
            items={departmentOptions}
            value={department}
            onValueChange={(value) => setDepartment(value ?? ALL_DEPARTMENTS)}
          >
            <SelectTrigger id="departmentFilter" className="w-44 bg-background">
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
          <Label htmlFor="statusFilter" className="text-xs text-muted-foreground">
            Status
          </Label>
          <Select
            items={statusFilterOptions}
            value={status}
            onValueChange={(value) => setStatus(value ?? ALL_STATUSES)}
          >
            <SelectTrigger id="statusFilter" className="w-36 bg-background">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statusFilterOptions.map((option) => (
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

      {statusError && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          {statusError}
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="ring-border/60 lg:col-span-2" size="sm">
          <CardHeader>
            <CardTitle className="text-base">Employee Absence List</CardTitle>
          </CardHeader>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <p className="text-sm text-muted-foreground">Loading records…</p>
            </div>
          ) : loadError ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <TriangleAlert className="size-6 text-destructive" />
              <p className="mt-3 font-heading text-lg font-semibold text-foreground">
                Couldn't load records
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{loadError}</p>
              <Button variant="outline" size="sm" className="mt-4" onClick={loadRecords}>
                Try again
              </Button>
            </div>
          ) : records.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <p className="font-heading text-lg font-semibold text-foreground">No records yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Add the first absenteeism record.
              </p>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <p className="font-heading text-lg font-semibold text-foreground">No matches</p>
              <p className="mt-1 text-sm text-muted-foreground">
                No records match your search or filters.
              </p>
              <Button variant="outline" size="sm" className="mt-4" onClick={clearFilters}>
                Clear filters
              </Button>
            </div>
          ) : (
            <>
              <div className="overflow-hidden rounded-xl border border-border/60">
                <Table>
                  <TableHeader>
                    <TableRow className={corporateHeaderRowClass}>
                      <SortableTableHead
                        column="employeeName"
                        active={sortColumn}
                        direction={sortDirection}
                        onSort={handleSort}
                      >
                        Employee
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
                        column="dateFrom"
                        active={sortColumn}
                        direction={sortDirection}
                        onSort={handleSort}
                      >
                        Absent Dates
                      </SortableTableHead>
                      <SortableTableHead column="days" active={sortColumn} direction={sortDirection} onSort={handleSort}>
                        Days
                      </SortableTableHead>
                      <SortableTableHead column="type" active={sortColumn} direction={sortDirection} onSort={handleSort}>
                        Reason
                      </SortableTableHead>
                      <SortableTableHead column="status" active={sortColumn} direction={sortDirection} onSort={handleSort}>
                        Status
                      </SortableTableHead>
                      <TableHead className="text-right text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedRecords.map((record, index) => {
                      return (
                        <TableRow key={record.id} className={zebraRowClass(index)}>
                          <TableCell className="font-medium text-foreground">
                            <div className="flex items-center gap-2.5">
                              <Avatar size="sm">
                                <AvatarFallback className="bg-primary/10 text-primary">
                                  {initialsOf(record.employeeName)}
                                </AvatarFallback>
                              </Avatar>
                              {record.employeeId ? (
                                <Link
                                  to={`/dashboard/employees/${record.employeeId}`}
                                  className="hover:text-primary hover:underline"
                                >
                                  {record.employeeName}
                                </Link>
                              ) : (
                                <span>{record.employeeName}</span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>{record.department}</TableCell>
                          <TableCell className="whitespace-nowrap">
                            {record.dateFrom === record.dateTo
                              ? formatDate(record.dateFrom)
                              : `${formatDate(record.dateFrom)} – ${formatDate(record.dateTo)}`}
                          </TableCell>
                          <TableCell>{daysBetween(record.dateFrom, record.dateTo)}</TableCell>
                          <TableCell className="whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className="size-2 shrink-0 rounded-full"
                                style={{ backgroundColor: ABSENCE_TYPE_COLORS[record.type] }}
                                aria-hidden="true"
                              />
                              {ABSENCE_TYPE_LABELS[record.type]}
                            </span>
                          </TableCell>
                          <TableCell>
                            <Badge className={ABSENCE_STATUS_BADGE_CLASS[record.status]}>
                              {ABSENCE_STATUS_LABELS[record.status]}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu modal={false}>
                              <DropdownMenuTrigger
                                render={
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label="Absence record actions"
                                    disabled={statusBusyId === record.id}
                                  />
                                }
                              >
                                <MoreVertical />
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => setViewingRecord(record)}>
                                  <Eye />
                                  View
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => openEditDialog(record)}>
                                  <Pencil />
                                  Edit
                                </DropdownMenuItem>
                                {record.status !== "approved" && (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      className="text-emerald-600 focus:bg-emerald-500/10 focus:text-emerald-600"
                                      onClick={() => handleStatusChange(record, "approved")}
                                    >
                                      <Check />
                                      Approve
                                    </DropdownMenuItem>
                                  </>
                                )}
                                {record.status !== "denied" && (
                                  <DropdownMenuItem
                                    className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                                    onClick={() => handleStatusChange(record, "denied")}
                                  >
                                    <Ban />
                                    Deny
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 px-(--card-spacing) pt-1">
                <p className="text-sm text-muted-foreground">
                  Showing <span className="font-medium text-foreground">{rangeStart}–{rangeEnd}</span> of{" "}
                  <span className="font-medium text-foreground">{sortedRecords.length}</span> entries
                </p>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    className="shadow-sm"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                    aria-label="Previous page"
                  >
                    <ChevronLeft />
                  </Button>
                  {getPageNumbers(currentPage, totalPages).map((page, index) =>
                    page === "ellipsis" ? (
                      <span
                        key={`ellipsis-${index}`}
                        className="px-1.5 text-sm text-muted-foreground"
                      >
                        …
                      </span>
                    ) : (
                      <Button
                        key={page}
                        type="button"
                        variant={page === currentPage ? "default" : "outline"}
                        size="icon-sm"
                        className="shadow-sm"
                        onClick={() => setCurrentPage(page)}
                      >
                        {page}
                      </Button>
                    )
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    className="shadow-sm"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                    aria-label="Next page"
                  >
                    <ChevronRight />
                  </Button>
                </div>
              </div>
            </>
          )}
        </Card>

        <div className="flex flex-col gap-5">
          <Card className="ring-border/60">
            <CardHeader>
              <CardTitle className="text-base">Absence Overview</CardTitle>
              <CardDescription>By type · This Month</CardDescription>
            </CardHeader>

            {typeBreakdown.total === 0 ? (
              <p className="px-(--card-spacing) text-sm text-muted-foreground">
                No absences recorded this month.
              </p>
            ) : (
              <>
                <div className="h-8 px-(--card-spacing)">
                  <AbsenceTypeChart segments={typeBreakdown.segments} />
                </div>
                <ul className="flex flex-col gap-2 px-(--card-spacing)">
                  {typeBreakdown.segments.map((segment) => (
                    <li key={segment.type} className="flex items-center gap-2 text-sm">
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: segment.color }}
                        aria-hidden="true"
                      />
                      <span className="flex-1 text-foreground">{segment.label}</span>
                      <span className="text-muted-foreground">
                        {segment.count} ({segment.percent.toFixed(1)}%)
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="px-(--card-spacing) text-sm font-medium text-foreground">
                  {typeBreakdown.total} total absence{typeBreakdown.total === 1 ? "" : "s"} this month
                </p>
              </>
            )}
          </Card>

          <Card className="ring-border/60">
            <CardHeader>
              <CardTitle className="text-base">Most Absent Employees</CardTitle>
              <CardDescription>This Month</CardDescription>
            </CardHeader>

            {mostAbsentEmployees.length === 0 ? (
              <p className="px-(--card-spacing) text-sm text-muted-foreground">No data yet.</p>
            ) : (
              <ul className="flex flex-col gap-3 px-(--card-spacing)">
                {mostAbsentEmployees.map((entry) => (
                  <li key={entry.name} className="flex items-center gap-2.5">
                    <Avatar size="sm">
                      <AvatarFallback className="bg-primary/10 text-primary">
                        {initialsOf(entry.name)}
                      </AvatarFallback>
                    </Avatar>
                    {entry.employeeId ? (
                      <Link
                        to={`/dashboard/employees/${entry.employeeId}`}
                        className="flex-1 truncate text-sm font-medium text-foreground hover:text-primary hover:underline"
                      >
                        {entry.name}
                      </Link>
                    ) : (
                      <span className="flex-1 truncate text-sm font-medium text-foreground">
                        {entry.name}
                      </span>
                    )}
                    <span className="text-sm text-muted-foreground">
                      {entry.days} day{entry.days === 1 ? "" : "s"}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <div className="px-(--card-spacing)">
              <Button
                type="button"
                variant="outline"
                className="w-full justify-center"
                onClick={clearFilters}
              >
                View All Absences
                <ChevronRight />
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <Dialog open={viewingRecord !== null} onOpenChange={(next) => !next && setViewingRecord(null)}>
        <DialogContent className="sm:max-w-lg">
          {viewingRecord && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                    <UserX className="size-5" />
                  </span>
                  <div>
                    <DialogTitle>Absence Record</DialogTitle>
                    <DialogDescription>
                      {viewingRecord.employeeName} ·{" "}
                      {viewingRecord.dateFrom === viewingRecord.dateTo
                        ? formatDate(viewingRecord.dateFrom)
                        : `${formatDate(viewingRecord.dateFrom)} – ${formatDate(viewingRecord.dateTo)}`}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="max-h-[70vh] overflow-y-auto pr-1">
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                    <FormField label="Employee Name" value={viewingRecord.employeeName} />
                    <FormField label="Department" value={viewingRecord.department} />
                  </div>
                  <div className="grid grid-cols-3 gap-x-6 gap-y-4">
                    <FormField
                      label="Type of Absence"
                      value={ABSENCE_TYPE_LABELS[viewingRecord.type]}
                    />
                    <FormField
                      label="Total Days"
                      value={String(daysBetween(viewingRecord.dateFrom, viewingRecord.dateTo))}
                    />
                    <FormField
                      label="Status"
                      value={ABSENCE_STATUS_LABELS[viewingRecord.status]}
                    />
                  </div>
                  <FormField label="Reason / Details" value={viewingRecord.reason} />
                  <FormField label="Documented By" value={viewingRecord.documentedBy} />
                </div>
              </div>

              <DialogFooter className="-mx-1">
                <DialogClose render={<Button type="button" variant="outline" />}>Close</DialogClose>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const record = viewingRecord
                    setViewingRecord(null)
                    openEditDialog(record)
                  }}
                >
                  <Pencil />
                  Edit
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function FormField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">{label}</p>
      <p className="mt-1 border-b border-foreground/15 pb-1.5 text-sm whitespace-pre-wrap text-foreground">
        {value}
      </p>
    </div>
  )
}
