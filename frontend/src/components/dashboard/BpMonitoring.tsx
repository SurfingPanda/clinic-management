import { useEffect, useRef, useState, type FormEvent } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import {
  Plus,
  TriangleAlert,
  Info,
  Search,
  X,
  Eye,
  Pencil,
  FileDown,
  Stethoscope,
  Activity,
  SlidersHorizontal,
  CalendarDays,
  HeartPulse,
} from "lucide-react"
import * as XLSX from "xlsx"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"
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
  RowActions,
  RowActionButton,
  TableRangeFooter,
  gradientButtonClass,
  toolbarOutlineButtonClass,
} from "@/components/dashboard/table-kit"
import { SectionLabel, FormSection } from "@/components/dashboard/form-kit"
import SignaturePad, { type SignaturePadHandle } from "@/components/dashboard/SignaturePad"
import {
  addBloodPressureRecord,
  getBloodPressureRecords,
  getBpAdvice,
  getBpCategory,
  updateBloodPressureRecord,
  type BloodPressureInput,
  type BloodPressureRecord,
} from "@/lib/bloodPressure"
import { getEmployees, type Employee } from "@/lib/employees"
import { cn } from "@/lib/utils"

const ITEMS_PER_PAGE = 10

type SortColumn = "date" | "employeeName" | "department" | "bloodPressure"

function getSortValue(record: BloodPressureRecord, column: SortColumn): string {
  switch (column) {
    case "date":
      return record.date
    case "employeeName":
      return record.employeeName.toLowerCase()
    case "department":
      return record.department.toLowerCase()
    case "bloodPressure":
      return `${String(record.systolic).padStart(3, "0")}${String(record.diastolic).padStart(3, "0")}`
  }
}

type FormState = Omit<BloodPressureInput, "systolic" | "diastolic" | "signature"> & {
  systolic: string
  diastolic: string
}

const EMPTY_FORM: FormState = {
  date: "",
  employeeName: "",
  department: "",
  systolic: "",
  diastolic: "",
}

function getCurrentDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, "0")
  const day = String(now.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function formatDate(date: string) {
  if (!date) return ""
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again."
}

function exportToXlsx(records: BloodPressureRecord[]) {
  const rows = records.map((record) => {
    const category = getBpCategory(record.systolic, record.diastolic)
    return {
      Date: formatDate(record.date),
      "Employee Name": record.employeeName,
      Department: record.department,
      "Blood Pressure": `${record.systolic}/${record.diastolic}`,
      Category: category.label,
    }
  })

  const worksheet = XLSX.utils.json_to_sheet(rows)
  worksheet["!cols"] = [{ wch: 12 }, { wch: 22 }, { wch: 20 }, { wch: 16 }, { wch: 18 }]

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, "BP Monitoring")

  const stamp = new Date().toISOString().slice(0, 10)
  XLSX.writeFile(workbook, `bp-monitoring-${stamp}.xlsx`)
}

export default function BpMonitoring() {
  const location = useLocation()
  const navigate = useNavigate()

  const [records, setRecords] = useState<BloodPressureRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")

  const [open, setOpen] = useState(false)
  const [editingRecord, setEditingRecord] = useState<BloodPressureRecord | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState("")
  const signaturePadRef = useRef<SignaturePadHandle>(null)

  const [viewingRecord, setViewingRecord] = useState<BloodPressureRecord | null>(null)

  const [employees, setEmployees] = useState<Employee[]>([])

  const [search, setSearch] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const hasFilters = search.trim() !== "" || dateFrom !== "" || dateTo !== ""

  function clearFilters() {
    setSearch("")
    setDateFrom("")
    setDateTo("")
  }

  const filteredRecords = records.filter((record) => {
    if (search.trim() && !record.employeeName.toLowerCase().includes(search.trim().toLowerCase())) {
      return false
    }
    if (dateFrom && record.date < dateFrom) return false
    if (dateTo && record.date > dateTo) return false
    return true
  })

  const { sortColumn, sortDirection, sortedItems: sortedRecords, handleSort } = useSortableTable<
    BloodPressureRecord,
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
  }, [search, dateFrom, dateTo, sortColumn, sortDirection])

  useEffect(() => {
    setCurrentPage((prev) => Math.min(prev, totalPages))
  }, [totalPages])

  function loadRecords() {
    setLoading(true)
    setLoadError("")
    getBloodPressureRecords()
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
    signaturePadRef.current?.clear()
  }

  function openAddDialog() {
    setEditingRecord(null)
    setForm({ ...EMPTY_FORM, date: getCurrentDate() })
    setFormError("")
    setOpen(true)
  }

  function openEditDialog(record: BloodPressureRecord) {
    setEditingRecord(record)
    setForm({
      date: record.date,
      employeeName: record.employeeName,
      department: record.department,
      systolic: String(record.systolic),
      diastolic: String(record.diastolic),
    })
    setFormError("")
    setOpen(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError("")

    const signature = signaturePadRef.current?.toDataURL()
    if (!signature) {
      setFormError("Please have the employee sign before saving.")
      return
    }

    const payload: BloodPressureInput = {
      date: form.date,
      employeeName: form.employeeName,
      department: form.department,
      systolic: Number(form.systolic),
      diastolic: Number(form.diastolic),
      signature,
    }

    setSaving(true)
    try {
      if (editingRecord) {
        const record = await updateBloodPressureRecord(editingRecord.id, payload)
        setRecords((prev) => prev.map((r) => (r.id === record.id ? record : r)))
      } else {
        const record = await addBloodPressureRecord(payload)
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

  const liveSystolic = Number(form.systolic)
  const liveDiastolic = Number(form.diastolic)
  const hasLiveReading =
    form.systolic !== "" &&
    form.diastolic !== "" &&
    !Number.isNaN(liveSystolic) &&
    !Number.isNaN(liveDiastolic)
  const liveCategory = hasLiveReading ? getBpCategory(liveSystolic, liveDiastolic) : null
  const liveAdvice = hasLiveReading ? getBpAdvice(liveSystolic, liveDiastolic) : null

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            BP Monitoring
          </h2>
          <p className="mt-1 text-muted-foreground">
            Log employee blood pressure readings with signed attestation.
          </p>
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
            Export to Excel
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
                  <Activity className="size-5" />
                </span>
                <div>
                  <DialogTitle>{editingRecord ? "Edit BP Record" : "Add BP Record"}</DialogTitle>
                  <DialogDescription>
                    {editingRecord
                      ? "Update this employee's blood pressure reading."
                      : "Log an employee's blood pressure reading."}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex max-h-[65vh] flex-col gap-4 overflow-y-auto px-1 py-0.5">
                <FormSection>
                  <SectionLabel icon={CalendarDays} tone="blue">
                    Visit Info
                  </SectionLabel>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="date">Date</Label>
                    <div className="relative">
                      <CalendarDays className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="date"
                        type="date"
                        value={form.date}
                        onChange={(event) => updateField("date", event.target.value)}
                        required
                        className="bg-background pl-8"
                      />
                    </div>
                  </div>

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
                </FormSection>

                <FormSection>
                  <SectionLabel icon={HeartPulse} tone="rose">
                    Vitals &amp; Sign-off
                  </SectionLabel>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="systolic">Systolic (mmHg)</Label>
                      <Input
                        id="systolic"
                        type="number"
                        min={60}
                        max={260}
                        placeholder="120"
                        value={form.systolic}
                        onChange={(event) => updateField("systolic", event.target.value)}
                        required
                        className="bg-background"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="diastolic">Diastolic (mmHg)</Label>
                      <Input
                        id="diastolic"
                        type="number"
                        min={30}
                        max={160}
                        placeholder="80"
                        value={form.diastolic}
                        onChange={(event) => updateField("diastolic", event.target.value)}
                        required
                        className="bg-background"
                      />
                    </div>
                  </div>

                  {liveCategory && liveAdvice && (
                    <BpAdviceNotice category={liveCategory} advice={liveAdvice} />
                  )}

                  <div className="flex flex-col gap-2">
                    <Label>Employee Signature</Label>
                    <SignaturePad
                      key={editingRecord?.id ?? "new"}
                      ref={signaturePadRef}
                      initialImage={editingRecord?.signature ?? null}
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
          <Label htmlFor="dateFrom" className="text-xs text-muted-foreground">
            Date from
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
            <p className="text-sm text-muted-foreground">Loading records…</p>
          </div>
        ) : loadError ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-destructive/30 bg-destructive/5 py-24 text-center">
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
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-24 text-center">
            <p className="font-heading text-lg font-semibold text-foreground">No records yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Add the first BP monitoring record.</p>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-24 text-center">
            <p className="font-heading text-lg font-semibold text-foreground">No matches</p>
            <p className="mt-1 text-sm text-muted-foreground">
              No records match your search or date filter.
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
                    <SortableTableHead column="date" active={sortColumn} direction={sortDirection} onSort={handleSort}>
                      Date
                    </SortableTableHead>
                    <SortableTableHead
                      column="employeeName"
                      active={sortColumn}
                      direction={sortDirection}
                      onSort={handleSort}
                    >
                      Employee Name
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
                      column="bloodPressure"
                      active={sortColumn}
                      direction={sortDirection}
                      onSort={handleSort}
                      suffix={
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <button
                                type="button"
                                className="text-muted-foreground hover:text-foreground"
                                aria-label="Blood pressure category ranges"
                              />
                            }
                          >
                            <Info className="size-3.5" />
                          </TooltipTrigger>
                          <TooltipContent side="top" className="max-w-64">
                            <div className="space-y-1">
                              <p className="font-medium">
                                Categories (based on AHA/ACC 2017 guidelines)
                              </p>
                              <p>Normal: below 120/80</p>
                              <p>Elevated: 120–129, and 80 or below</p>
                              <p>Stage 1: 130–139, or 81–89</p>
                              <p>Stage 2: 140+, or 90+</p>
                              <p>Crisis: over 180 and/or over 120</p>
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      }
                    >
                      Blood Pressure
                    </SortableTableHead>
                    <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      Signature
                    </TableHead>
                    <TableHead className="text-right text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedRecords.map((record, index) => {
                    const category = getBpCategory(record.systolic, record.diastolic)
                    return (
                      <TableRow key={record.id} className={zebraRowClass(index)}>
                        <TableCell className="whitespace-nowrap">{formatDate(record.date)}</TableCell>
                        <TableCell className="font-medium text-foreground">
                          {record.employeeId ? (
                            <Link
                              to={`/dashboard/employees/${record.employeeId}`}
                              className="hover:text-primary hover:underline"
                            >
                              {record.employeeName}
                            </Link>
                          ) : (
                            record.employeeName
                          )}
                        </TableCell>
                        <TableCell>{record.department}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span>
                              {record.systolic}/{record.diastolic}
                            </span>
                            {category.label !== "Normal" ? (
                              <Badge className={category.className}>{category.label}</Badge>
                            ) : (
                              <Badge variant="secondary">Normal</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <img
                            src={record.signature}
                            alt={`${record.employeeName}'s signature`}
                            className="h-10 w-20 object-contain object-left mix-blend-multiply"
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          <RowActions className="ml-auto">
                            <RowActionButton
                              aria-label="View BP record"
                              onClick={() => setViewingRecord(record)}
                            >
                              <Eye />
                            </RowActionButton>
                            <RowActionButton
                              tone="primary"
                              aria-label="Edit BP record"
                              onClick={() => openEditDialog(record)}
                            >
                              <Pencil />
                            </RowActionButton>
                          </RowActions>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {!loading && !loadError && sortedRecords.length > 0 && (
          <TableRangeFooter
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            total={sortedRecords.length}
            currentPage={currentPage}
            totalPages={totalPages}
            onPrev={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
            onNext={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
          />
        )}
      </div>

      <Dialog open={viewingRecord !== null} onOpenChange={(next) => !next && setViewingRecord(null)}>
        <DialogContent className="sm:max-w-lg">
          {viewingRecord && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                    <Activity className="size-5" />
                  </span>
                  <div>
                    <DialogTitle>BP Record</DialogTitle>
                    <DialogDescription>
                      {viewingRecord.employeeName} · {formatDate(viewingRecord.date)}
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
                  <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                    <FormField
                      label="Blood Pressure"
                      value={`${viewingRecord.systolic}/${viewingRecord.diastolic}`}
                    />
                    <FormField
                      label="Category"
                      value={getBpCategory(viewingRecord.systolic, viewingRecord.diastolic).label}
                    />
                  </div>
                  <BpAdviceNotice
                    category={getBpCategory(viewingRecord.systolic, viewingRecord.diastolic)}
                    advice={getBpAdvice(viewingRecord.systolic, viewingRecord.diastolic)}
                  />
                  <div className="min-w-40">
                    <img
                      src={viewingRecord.signature}
                      alt={`${viewingRecord.employeeName}'s signature`}
                      className="h-14 w-auto object-contain object-left mix-blend-multiply"
                    />
                    <p className="mt-1 border-t border-foreground/40 pt-1.5 text-xs text-muted-foreground">
                      Employee Signature — {viewingRecord.employeeName}
                    </p>
                  </div>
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

function BpAdviceNotice({
  category,
  advice,
}: {
  category: ReturnType<typeof getBpCategory>
  advice: string
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-lg border border-transparent px-3 py-2 text-sm",
        category.label === "Normal"
          ? "border-border bg-muted/30 text-muted-foreground"
          : category.className
      )}
    >
      <Stethoscope className="mt-0.5 size-4 shrink-0" />
      <div>
        <p className="font-medium">{category.label}</p>
        <p className="mt-0.5">{advice}</p>
      </div>
    </div>
  )
}
