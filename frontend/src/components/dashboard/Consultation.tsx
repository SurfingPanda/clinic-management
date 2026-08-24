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
  Stethoscope,
  CalendarDays,
  Clock,
  ClipboardList,
  SlidersHorizontal,
  MessageCircle,
  History,
  ClipboardCheck,
  CalendarClock,
  UserRound,
} from "lucide-react"
import * as XLSX from "xlsx"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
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
import {
  addConsultation,
  getConsultations,
  updateConsultation,
  type Consultation,
  type ConsultationInput,
} from "@/lib/consultations"
import { getEmployees, type Employee } from "@/lib/employees"
import { getCurrentUser } from "@/lib/auth"

const ITEMS_PER_PAGE = 10

type SortColumn = "date" | "time" | "employeeName" | "diagnosis" | "followUpDate"

function getSortValue(consultation: Consultation, column: SortColumn): string {
  switch (column) {
    case "date":
      return `${consultation.date}T${consultation.time}`
    case "time":
      return consultation.time
    case "employeeName":
      return consultation.employeeName.toLowerCase()
    case "diagnosis":
      return consultation.diagnosis.toLowerCase()
    case "followUpDate":
      return consultation.followUpDate ?? ""
  }
}

type FormState = ConsultationInput

const EMPTY_FORM: FormState = {
  employeeName: "",
  department: "",
  date: "",
  time: "",
  chiefComplaint: "",
  history: "",
  diagnosis: "",
  treatmentPlan: "",
  followUpDate: "",
  nurseName: "",
}

function getCurrentDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, "0")
  const day = String(now.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function getCurrentTime() {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
}

function formatDate(date: string | null) {
  if (!date) return ""
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

function formatTime(time: string) {
  if (!time) return ""
  const [hours, minutes] = time.split(":").map(Number)
  const period = hours >= 12 ? "PM" : "AM"
  const hour12 = hours % 12 === 0 ? 12 : hours % 12
  return `${hour12}:${String(minutes).padStart(2, "0")} ${period}`
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again."
}

function exportToXlsx(consultations: Consultation[]) {
  const rows = consultations.map((consultation) => ({
    Date: formatDate(consultation.date),
    Time: formatTime(consultation.time),
    "Employee Name": consultation.employeeName,
    Department: consultation.department,
    "Chief Complaint": consultation.chiefComplaint,
    History: consultation.history,
    Diagnosis: consultation.diagnosis,
    "Treatment Plan": consultation.treatmentPlan,
    "Follow-up Date": consultation.followUpDate ? formatDate(consultation.followUpDate) : "—",
    "Attending Nurse": consultation.nurseName,
  }))

  const worksheet = XLSX.utils.json_to_sheet(rows)
  worksheet["!cols"] = [
    { wch: 12 },
    { wch: 10 },
    { wch: 22 },
    { wch: 22 },
    { wch: 30 },
    { wch: 30 },
    { wch: 30 },
    { wch: 30 },
    { wch: 14 },
    { wch: 20 },
  ]

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, "Consultations")

  const stamp = new Date().toISOString().slice(0, 10)
  XLSX.writeFile(workbook, `consultations-${stamp}.xlsx`)
}

export default function Consultation() {
  const location = useLocation()
  const navigate = useNavigate()

  const [consultations, setConsultations] = useState<Consultation[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")

  const [employees, setEmployees] = useState<Employee[]>([])

  const [open, setOpen] = useState(false)
  const [editingConsultation, setEditingConsultation] = useState<Consultation | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState("")

  const [viewingConsultation, setViewingConsultation] = useState<Consultation | null>(null)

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

  const filteredConsultations = consultations.filter((consultation) => {
    if (
      search.trim() &&
      !consultation.employeeName.toLowerCase().includes(search.trim().toLowerCase())
    ) {
      return false
    }
    if (dateFrom && consultation.date < dateFrom) return false
    if (dateTo && consultation.date > dateTo) return false
    return true
  })

  const { sortColumn, sortDirection, sortedItems: sortedConsultations, handleSort } = useSortableTable<
    Consultation,
    SortColumn
  >(filteredConsultations, getSortValue)

  const totalPages = Math.max(1, Math.ceil(sortedConsultations.length / ITEMS_PER_PAGE))
  const paginatedConsultations = sortedConsultations.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )
  const rangeStart = sortedConsultations.length === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1
  const rangeEnd = Math.min(currentPage * ITEMS_PER_PAGE, sortedConsultations.length)

  useEffect(() => {
    setCurrentPage(1)
  }, [search, dateFrom, dateTo, sortColumn, sortDirection])

  useEffect(() => {
    setCurrentPage((prev) => Math.min(prev, totalPages))
  }, [totalPages])

  function loadConsultations() {
    setLoading(true)
    setLoadError("")
    getConsultations()
      .then(setConsultations)
      .catch((error: unknown) => setLoadError(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadConsultations()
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
    setEditingConsultation(null)
  }

  function openAddDialog() {
    setEditingConsultation(null)
    setForm({
      ...EMPTY_FORM,
      date: getCurrentDate(),
      time: getCurrentTime(),
      nurseName: getCurrentUser()?.name ?? "",
    })
    setFormError("")
    setOpen(true)
  }

  function openEditDialog(consultation: Consultation) {
    setEditingConsultation(consultation)
    setForm({
      employeeName: consultation.employeeName,
      department: consultation.department,
      date: consultation.date,
      time: consultation.time,
      chiefComplaint: consultation.chiefComplaint,
      history: consultation.history,
      diagnosis: consultation.diagnosis,
      treatmentPlan: consultation.treatmentPlan,
      followUpDate: consultation.followUpDate ?? "",
      nurseName: consultation.nurseName,
    })
    setFormError("")
    setOpen(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError("")

    const payload: ConsultationInput = {
      employeeName: form.employeeName,
      department: form.department,
      date: form.date,
      time: form.time,
      chiefComplaint: form.chiefComplaint,
      history: form.history,
      diagnosis: form.diagnosis,
      treatmentPlan: form.treatmentPlan,
      followUpDate: form.followUpDate || null,
      nurseName: form.nurseName,
    }

    setSaving(true)
    try {
      if (editingConsultation) {
        const updated = await updateConsultation(editingConsultation.id, payload)
        setConsultations((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
      } else {
        const created = await addConsultation(payload)
        setConsultations((prev) => [created, ...prev])
      }
      resetForm()
      setOpen(false)
    } catch (error) {
      setFormError(getErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Consultation
          </h2>
          <p className="mt-1 text-muted-foreground">
            Log structured clinical consultations with diagnosis and treatment plans.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className={toolbarOutlineButtonClass}
            disabled={sortedConsultations.length === 0}
            onClick={() => exportToXlsx(sortedConsultations)}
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
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                  <Stethoscope className="size-5" />
                </span>
                <div>
                  <DialogTitle>
                    {editingConsultation ? "Edit Consultation" : "Add Consultation"}
                  </DialogTitle>
                  <DialogDescription>
                    {editingConsultation
                      ? "Update the details of this consultation."
                      : "Log a structured clinical consultation."}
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

                  <div className="grid grid-cols-2 gap-4">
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
                      <Label htmlFor="time">Time</Label>
                      <div className="relative">
                        <Clock className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="time"
                          type="time"
                          value={form.time}
                          onChange={(event) => updateField("time", event.target.value)}
                          required
                          className="bg-background pl-8"
                        />
                      </div>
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
                  <SectionLabel icon={ClipboardList} tone="violet">
                    Clinical Notes
                  </SectionLabel>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="chiefComplaint" className="flex items-center gap-1.5">
                      <MessageCircle className="size-3.5 text-muted-foreground" />
                      Chief Complaint
                    </Label>
                    <Textarea
                      id="chiefComplaint"
                      placeholder="Primary reason for the consultation"
                      value={form.chiefComplaint}
                      onChange={(event) => updateField("chiefComplaint", event.target.value)}
                      required
                      className="bg-background"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="history" className="flex items-center gap-1.5">
                      <History className="size-3.5 text-muted-foreground" />
                      History / Background
                    </Label>
                    <Textarea
                      id="history"
                      placeholder="Relevant medical history"
                      value={form.history}
                      onChange={(event) => updateField("history", event.target.value)}
                      required
                      className="bg-background"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="diagnosis" className="flex items-center gap-1.5">
                      <ClipboardList className="size-3.5 text-muted-foreground" />
                      Diagnosis
                    </Label>
                    <Textarea
                      id="diagnosis"
                      placeholder="Clinical diagnosis"
                      value={form.diagnosis}
                      onChange={(event) => updateField("diagnosis", event.target.value)}
                      required
                      className="bg-background"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="treatmentPlan" className="flex items-center gap-1.5">
                      <ClipboardCheck className="size-3.5 text-muted-foreground" />
                      Treatment Plan
                    </Label>
                    <Textarea
                      id="treatmentPlan"
                      placeholder="Recommended treatment"
                      value={form.treatmentPlan}
                      onChange={(event) => updateField("treatmentPlan", event.target.value)}
                      required
                      className="bg-background"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="followUpDate" className="flex items-center gap-1.5">
                        <CalendarClock className="size-3.5 text-muted-foreground" />
                        Follow-up Date (optional)
                      </Label>
                      <Input
                        id="followUpDate"
                        type="date"
                        value={form.followUpDate ?? ""}
                        onChange={(event) => updateField("followUpDate", event.target.value)}
                        className="bg-background"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="nurseName" className="flex items-center gap-1.5">
                        <UserRound className="size-3.5 text-muted-foreground" />
                        Attending Nurse / Doctor
                      </Label>
                      <Input
                        id="nurseName"
                        placeholder="Nurse Joy"
                        value={form.nurseName}
                        onChange={(event) => updateField("nurseName", event.target.value)}
                        required
                        className="bg-background"
                      />
                    </div>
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
                  {saving ? "Saving…" : editingConsultation ? "Save Changes" : "Save Record"}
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
            <Button variant="outline" size="sm" className="mt-4" onClick={loadConsultations}>
              Try again
            </Button>
          </div>
        ) : consultations.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-24 text-center">
            <p className="font-heading text-lg font-semibold text-foreground">No records yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Add the first consultation record.</p>
          </div>
        ) : filteredConsultations.length === 0 ? (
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
                    <SortableTableHead column="time" active={sortColumn} direction={sortDirection} onSort={handleSort}>
                      Time
                    </SortableTableHead>
                    <SortableTableHead
                      column="employeeName"
                      active={sortColumn}
                      direction={sortDirection}
                      onSort={handleSort}
                    >
                      Employee
                    </SortableTableHead>
                    <SortableTableHead
                      column="diagnosis"
                      active={sortColumn}
                      direction={sortDirection}
                      onSort={handleSort}
                    >
                      Diagnosis
                    </SortableTableHead>
                    <SortableTableHead
                      column="followUpDate"
                      active={sortColumn}
                      direction={sortDirection}
                      onSort={handleSort}
                    >
                      Follow-up
                    </SortableTableHead>
                    <TableHead className="text-right text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedConsultations.map((consultation, index) => (
                    <TableRow key={consultation.id} className={zebraRowClass(index)}>
                      <TableCell className="whitespace-nowrap">
                        {formatDate(consultation.date)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatTime(consultation.time)}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">
                        {consultation.employeeId ? (
                          <Link
                            to={`/dashboard/employees/${consultation.employeeId}`}
                            className="hover:text-primary hover:underline"
                          >
                            {consultation.employeeName}
                          </Link>
                        ) : (
                          consultation.employeeName
                        )}
                      </TableCell>
                      <TableCell className="max-w-56 whitespace-normal">{consultation.diagnosis}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {consultation.followUpDate ? formatDate(consultation.followUpDate) : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <RowActions className="ml-auto">
                          <RowActionButton
                            aria-label="View consultation"
                            onClick={() => setViewingConsultation(consultation)}
                          >
                            <Eye />
                          </RowActionButton>
                          <RowActionButton
                            tone="primary"
                            aria-label="Edit consultation"
                            onClick={() => openEditDialog(consultation)}
                          >
                            <Pencil />
                          </RowActionButton>
                        </RowActions>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {!loading && !loadError && sortedConsultations.length > 0 && (
          <TableRangeFooter
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            total={sortedConsultations.length}
            currentPage={currentPage}
            totalPages={totalPages}
            onPrev={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
            onNext={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
          />
        )}
      </div>

      <Dialog
        open={viewingConsultation !== null}
        onOpenChange={(next) => !next && setViewingConsultation(null)}
      >
        <DialogContent className="sm:max-w-lg">
          {viewingConsultation && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                    <Stethoscope className="size-5" />
                  </span>
                  <div>
                    <DialogTitle>Consultation</DialogTitle>
                    <DialogDescription>
                      {viewingConsultation.employeeName} · {formatDate(viewingConsultation.date)} ·{" "}
                      {formatTime(viewingConsultation.time)}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="max-h-[70vh] overflow-y-auto pr-1">
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                    <FormField label="Employee Name" value={viewingConsultation.employeeName} />
                    <FormField label="Department" value={viewingConsultation.department} />
                  </div>
                  <FormField label="Chief Complaint" value={viewingConsultation.chiefComplaint} />
                  <FormField label="History / Background" value={viewingConsultation.history} />
                  <FormField label="Diagnosis" value={viewingConsultation.diagnosis} />
                  <FormField label="Treatment Plan" value={viewingConsultation.treatmentPlan} />
                  <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                    <FormField
                      label="Follow-up Date"
                      value={
                        viewingConsultation.followUpDate
                          ? formatDate(viewingConsultation.followUpDate)
                          : "—"
                      }
                    />
                    <FormField label="Attending Nurse" value={viewingConsultation.nurseName} />
                  </div>
                </div>
              </div>

              <DialogFooter className="-mx-1">
                <DialogClose render={<Button type="button" variant="outline" />}>Close</DialogClose>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const consultation = viewingConsultation
                    setViewingConsultation(null)
                    openEditDialog(consultation)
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
