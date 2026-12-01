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
  Lightbulb,
  ClipboardList,
  CalendarDays,
  Clock,
  Stethoscope,
  Pill,
  SlidersHorizontal,
  MessageCircle,
  ClipboardCheck,
  FileText,
  Printer,
} from "lucide-react"
import { getCurrentUser } from "@/lib/auth"
import { printVisitationForm } from "@/lib/clinicDocuments"
import * as XLSX from "xlsx"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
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
import { SectionLabel } from "@/components/dashboard/form-kit"
import {
  addVisitation,
  getVisitations,
  updateVisitation,
  type VisitationInput,
  type VisitationRecord,
} from "@/lib/visitations"
import { getMedicines, type Medicine } from "@/lib/medicines"
import { getEmployees, type Employee } from "@/lib/employees"
import { findSuggestedMedicine, getComplaintSuggestion } from "@/lib/complaintSuggestions"

const NO_MEDICINE = "none"
const ITEMS_PER_PAGE = 10

type SortColumn =
  | "date"
  | "time"
  | "patientName"
  | "department"
  | "complaint"
  | "assessment"
  | "medicine"
  | "remarks"

function getSortValue(record: VisitationRecord, column: SortColumn): string {
  switch (column) {
    case "date":
      return `${record.date}T${record.time}`
    case "time":
      return record.time
    case "patientName":
      return record.patientName.toLowerCase()
    case "department":
      return record.department.toLowerCase()
    case "complaint":
      return record.complaint.toLowerCase()
    case "assessment":
      return record.assessment.toLowerCase()
    case "medicine":
      return record.medicines
        .map((line) => line.medicineName ?? "")
        .join(", ")
        .toLowerCase()
    case "remarks":
      return record.remarks.toLowerCase()
  }
}

interface MedicineLine {
  medicineId: string
  quantity: string
}

type FormState = Omit<VisitationInput, "medicines"> & {
  medicines: MedicineLine[]
}

const EMPTY_FORM: FormState = {
  date: "",
  time: "",
  patientName: "",
  department: "",
  complaint: "",
  assessment: "",
  remarks: "",
  medicines: [],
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

function formatDate(date: string) {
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

function exportToXlsx(records: VisitationRecord[]) {
  const rows = records.map((record) => ({
    Date: formatDate(record.date),
    Time: formatTime(record.time),
    "Patient Name": record.patientName,
    "Department / Designation": record.department,
    "Complaint / Visit": record.complaint,
    Assessment: record.assessment,
    Medicine:
      record.medicines.length > 0
        ? record.medicines
            .map((line) => `${line.medicineName ?? "Unknown"}${line.quantity ? ` ×${line.quantity}` : ""}`)
            .join(", ")
        : "—",
    "Intervention / Remarks": record.remarks,
  }))

  const worksheet = XLSX.utils.json_to_sheet(rows)
  worksheet["!cols"] = [
    { wch: 12 },
    { wch: 10 },
    { wch: 22 },
    { wch: 26 },
    { wch: 30 },
    { wch: 30 },
    { wch: 20 },
    { wch: 30 },
  ]

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, "Visitations")

  const stamp = new Date().toISOString().slice(0, 10)
  XLSX.writeFile(workbook, `employee-clinic-visitation-${stamp}.xlsx`)
}

export default function EmployeeVisitation() {
  const location = useLocation()
  const navigate = useNavigate()

  const [records, setRecords] = useState<VisitationRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")

  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [medicinesError, setMedicinesError] = useState("")

  const [employees, setEmployees] = useState<Employee[]>([])

  const [open, setOpen] = useState(false)
  const [editingRecord, setEditingRecord] = useState<VisitationRecord | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [suggestionDismissed, setSuggestionDismissed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState("")

  const [viewingRecord, setViewingRecord] = useState<VisitationRecord | null>(null)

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
    if (search.trim() && !record.patientName.toLowerCase().includes(search.trim().toLowerCase())) {
      return false
    }
    if (dateFrom && record.date < dateFrom) return false
    if (dateTo && record.date > dateTo) return false
    return true
  })

  const { sortColumn, sortDirection, sortedItems: sortedRecords, handleSort } = useSortableTable<
    VisitationRecord,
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
    getVisitations()
      .then(setRecords)
      .catch((error: unknown) => setLoadError(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadRecords()
    getMedicines()
      .then(setMedicines)
      .catch((error: unknown) => setMedicinesError(getErrorMessage(error)))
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

  function addMedicineLine() {
    setForm((prev) => ({
      ...prev,
      medicines: [...prev.medicines, { medicineId: NO_MEDICINE, quantity: "" }],
    }))
  }

  function removeMedicineLine(index: number) {
    setForm((prev) => ({
      ...prev,
      medicines: prev.medicines.filter((_, i) => i !== index),
    }))
  }

  function updateMedicineLine<K extends keyof MedicineLine>(index: number, field: K, value: MedicineLine[K]) {
    setForm((prev) => ({
      ...prev,
      medicines: prev.medicines.map((line, i) => (i === index ? { ...line, [field]: value } : line)),
    }))
  }

  const medicineOptions = medicines.map((medicine) => ({ value: String(medicine.id), label: medicine.name }))

  const complaintSuggestion = getComplaintSuggestion(form.complaint)
  const suggestedMedicine = complaintSuggestion
    ? findSuggestedMedicine(medicines, complaintSuggestion.medicineKeywords)
    : null

  function applySuggestion() {
    if (!complaintSuggestion) return
    updateField("assessment", complaintSuggestion.assessment)
    updateField("remarks", complaintSuggestion.remarks)
    if (suggestedMedicine) {
      setForm((prev) => {
        const alreadyAdded = prev.medicines.some((line) => line.medicineId === String(suggestedMedicine.id))
        if (alreadyAdded) return prev
        return {
          ...prev,
          medicines: [
            ...prev.medicines,
            { medicineId: String(suggestedMedicine.id), quantity: String(complaintSuggestion.quantity) },
          ],
        }
      })
    }
    setSuggestionDismissed(true)
  }

  function resetForm() {
    setForm(EMPTY_FORM)
    setEditingRecord(null)
    setSuggestionDismissed(false)
  }

  function openAddDialog() {
    setEditingRecord(null)
    setForm({ ...EMPTY_FORM, date: getCurrentDate(), time: getCurrentTime() })
    setFormError("")
    setSuggestionDismissed(false)
    setOpen(true)
  }

  function openEditDialog(record: VisitationRecord) {
    setEditingRecord(record)
    setForm({
      date: record.date,
      time: record.time,
      patientName: record.patientName,
      department: record.department,
      complaint: record.complaint,
      assessment: record.assessment,
      remarks: record.remarks,
      medicines: record.medicines.map((line) => ({
        medicineId: String(line.medicineId),
        quantity: String(line.quantity),
      })),
    })
    setFormError("")
    setSuggestionDismissed(true)
    setOpen(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setFormError("")

    const medicineLines = form.medicines
      .filter((line) => line.medicineId !== NO_MEDICINE && line.medicineId !== "")
      .map((line) => ({ medicineId: Number(line.medicineId), quantity: Number(line.quantity) }))

    const payload: VisitationInput = {
      date: form.date,
      time: form.time,
      patientName: form.patientName,
      department: form.department,
      complaint: form.complaint,
      assessment: form.assessment,
      remarks: form.remarks,
      medicines: medicineLines,
    }

    try {
      if (editingRecord) {
        const record = await updateVisitation(editingRecord.id, payload)
        setRecords((prev) => prev.map((r) => (r.id === record.id ? record : r)))
        getMedicines()
          .then(setMedicines)
          .catch(() => {})
      } else {
        const record = await addVisitation(payload)
        setRecords((prev) => [record, ...prev])
        if (medicineLines.length > 0) {
          setMedicines((prev) =>
            prev.map((medicine) => {
              const dispensed = medicineLines.find((line) => line.medicineId === medicine.id)
              return dispensed ? { ...medicine, stock: medicine.stock - dispensed.quantity } : medicine
            })
          )
        }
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
            Employee Clinic Visitation
          </h2>
          <p className="mt-1 text-muted-foreground">Log every employee visit to the clinic.</p>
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
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                  <ClipboardList className="size-5" />
                </span>
                <div>
                  <DialogTitle>
                    {editingRecord ? "Edit Visitation Record" : "Add Visitation Record"}
                  </DialogTitle>
                  <DialogDescription>
                    {editingRecord
                      ? "Update the details of this employee's clinic visit."
                      : "Log the details of an employee's clinic visit."}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex max-h-[65vh] flex-col gap-4 overflow-y-auto px-1 py-0.5">
                <div className="flex flex-col gap-4 rounded-xl border border-border/60 bg-muted/15 p-4">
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
                    <Label htmlFor="patientName">Patient Name</Label>
                    <Input
                      id="patientName"
                      list="employee-names"
                      placeholder="Juan Dela Cruz"
                      value={form.patientName}
                      onChange={(event) => {
                        const name = event.target.value
                        updateField("patientName", name)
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
                    <Label htmlFor="department">Department / Designation</Label>
                    <Input
                      id="department"
                      placeholder="IT Department - Software Engineer"
                      value={form.department}
                      onChange={(event) => updateField("department", event.target.value)}
                      required
                      className="bg-background"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-4 rounded-xl border border-border/60 bg-muted/15 p-4">
                  <SectionLabel icon={Stethoscope} tone="violet">
                    Clinical Details
                  </SectionLabel>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="complaint" className="flex items-center gap-1.5">
                      <MessageCircle className="size-3.5 text-muted-foreground" />
                      Complaint / Visit
                    </Label>
                    <Textarea
                      id="complaint"
                      placeholder="Reason for the visit"
                      value={form.complaint}
                      onChange={(event) => {
                        updateField("complaint", event.target.value)
                        setSuggestionDismissed(false)
                      }}
                      required
                      className="bg-background"
                    />
                  </div>

                  {complaintSuggestion && !suggestionDismissed && (
                    <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-sm dark:border-blue-500/30 dark:bg-blue-500/10">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400">
                        <Lightbulb className="size-3.5" />
                      </span>
                      <div className="flex-1">
                        <p className="font-medium text-foreground">Suggested assessment</p>
                        <p className="mt-0.5 text-muted-foreground">{complaintSuggestion.assessment}</p>
                        <p className="mt-1 text-muted-foreground">
                          Medicine:{" "}
                          <span className="font-medium text-foreground">
                            {suggestedMedicine
                              ? `${suggestedMedicine.name} (${suggestedMedicine.stock} in stock)`
                              : "none in stock"}
                          </span>
                        </p>
                      </div>
                      <Button type="button" variant="outline" size="sm" onClick={applySuggestion}>
                        Apply
                      </Button>
                    </div>
                  )}

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="assessment" className="flex items-center gap-1.5">
                      <ClipboardCheck className="size-3.5 text-muted-foreground" />
                      Assessment
                    </Label>
                    <Textarea
                      id="assessment"
                      placeholder="Clinical assessment"
                      value={form.assessment}
                      onChange={(event) => updateField("assessment", event.target.value)}
                      required
                      className="bg-background"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="remarks" className="flex items-center gap-1.5">
                      <FileText className="size-3.5 text-muted-foreground" />
                      Intervention / Remarks
                    </Label>
                    <Textarea
                      id="remarks"
                      placeholder="Actions taken and remarks"
                      value={form.remarks}
                      onChange={(event) => updateField("remarks", event.target.value)}
                      required
                      className="bg-background"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-4 rounded-xl border border-border/60 bg-muted/15 p-4">
                  <div className="flex items-center justify-between">
                    <SectionLabel icon={Pill} tone="emerald">
                      Treatment
                    </SectionLabel>
                    <Button type="button" variant="default" size="sm" className="border-emerald-500 bg-emerald-500 text-white hover:bg-emerald-600 hover:text-white" onClick={addMedicineLine}>
                      <Plus />
                      Add Medicine
                    </Button>
                  </div>

                  {form.medicines.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-border/60 bg-background px-3 py-4 text-center text-sm text-muted-foreground">
                      No medicine dispensed for this visit.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {form.medicines.map((line, index) => {
                        const lineMedicine = medicines.find(
                          (medicine) => String(medicine.id) === line.medicineId
                        )
                        return (
                          <div
                            key={index}
                            className="grid grid-cols-[1fr_100px_auto] items-end gap-2 rounded-lg border border-border/60 bg-background p-3 shadow-sm"
                          >
                            <div className="flex flex-col gap-2">
                              <Label htmlFor={`medicine-${index}`}>Medicine given</Label>
                              <Select
                                items={medicineOptions}
                                value={line.medicineId}
                                onValueChange={(value) => {
                                  updateMedicineLine(index, "medicineId", value ?? NO_MEDICINE)
                                }}
                              >
                                <SelectTrigger id={`medicine-${index}`} className="w-full">
                                  <SelectValue placeholder="Select medicine" />
                                </SelectTrigger>
                                <SelectContent>
                                  {medicines.map((medicine) => (
                                    <SelectItem
                                      key={medicine.id}
                                      value={String(medicine.id)}
                                      disabled={medicine.stock <= 0 || medicine.isExpired}
                                    >
                                      {medicine.name}{" "}
                                      {medicine.isExpired
                                        ? "(expired)"
                                        : `(${medicine.stock} in stock)`}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="flex flex-col gap-2">
                              <Label htmlFor={`quantity-${index}`}>Quantity</Label>
                              <Input
                                id={`quantity-${index}`}
                                type="number"
                                min={1}
                                max={lineMedicine?.stock}
                                value={line.quantity}
                                onChange={(event) =>
                                  updateMedicineLine(index, "quantity", event.target.value)
                                }
                                required
                              />
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label="Remove medicine"
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                              onClick={() => removeMedicineLine(index)}
                            >
                              <X />
                            </Button>
                          </div>
                        )
                      })}
                    </div>
                  )}
                  {medicinesError && <p className="text-xs text-destructive">{medicinesError}</p>}
                </div>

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
              placeholder="Search patient name…"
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
            <p className="mt-1 text-sm text-muted-foreground">
              Add the first employee clinic visitation record.
            </p>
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
                    <SortableTableHead column="time" active={sortColumn} direction={sortDirection} onSort={handleSort}>
                      Time
                    </SortableTableHead>
                    <SortableTableHead
                      column="patientName"
                      active={sortColumn}
                      direction={sortDirection}
                      onSort={handleSort}
                    >
                      Patient Name
                    </SortableTableHead>
                    <SortableTableHead
                      column="department"
                      active={sortColumn}
                      direction={sortDirection}
                      onSort={handleSort}
                    >
                      Department / Designation
                    </SortableTableHead>
                    <SortableTableHead
                      column="complaint"
                      active={sortColumn}
                      direction={sortDirection}
                      onSort={handleSort}
                    >
                      Complaint / Visit
                    </SortableTableHead>
                    <SortableTableHead
                      column="assessment"
                      active={sortColumn}
                      direction={sortDirection}
                      onSort={handleSort}
                    >
                      Assessment
                    </SortableTableHead>
                    <SortableTableHead column="medicine" active={sortColumn} direction={sortDirection} onSort={handleSort}>
                      Medicine
                    </SortableTableHead>
                    <SortableTableHead column="remarks" active={sortColumn} direction={sortDirection} onSort={handleSort}>
                      Intervention / Remarks
                    </SortableTableHead>
                    <TableHead className="text-right text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedRecords.map((record, index) => (
                    <TableRow key={record.id} className={zebraRowClass(index)}>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDate(record.date)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatTime(record.time)}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">
                        {record.employeeId ? (
                          <Link
                            to={`/dashboard/employees/${record.employeeId}`}
                            className="hover:text-primary hover:underline"
                          >
                            {record.patientName}
                          </Link>
                        ) : (
                          record.patientName
                        )}
                      </TableCell>
                      <TableCell>{record.department}</TableCell>
                      <TableCell className="max-w-56 whitespace-normal">{record.complaint}</TableCell>
                      <TableCell className="max-w-56 whitespace-normal">{record.assessment}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {record.medicines.length > 0
                          ? record.medicines
                              .map(
                                (line) =>
                                  `${line.medicineName ?? "Unknown"}${line.quantity ? ` ×${line.quantity}` : ""}`
                              )
                              .join(", ")
                          : "—"}
                      </TableCell>
                      <TableCell className="max-w-56 whitespace-normal">{record.remarks}</TableCell>
                      <TableCell className="text-right">
                        <RowActions>
                          <RowActionButton
                            className="text-sky-600 hover:bg-sky-50 hover:text-sky-700"
                            aria-label="View visitation record"
                            onClick={() => setViewingRecord(record)}
                          >
                            <Eye />
                          </RowActionButton>
                          <RowActionButton
                            className="text-violet-600 hover:bg-violet-50 hover:text-violet-700"
                            aria-label="Print visit form"
                            onClick={() => printVisitationForm(record, getCurrentUser()?.name ?? "")}
                          >
                            <Printer />
                          </RowActionButton>
                          <RowActionButton
                            tone="primary"
                            aria-label="Edit visitation record"
                            onClick={() => openEditDialog(record)}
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
                    <ClipboardList className="size-5" />
                  </span>
                  <div>
                    <DialogTitle>Visitation Record</DialogTitle>
                    <DialogDescription>
                      {viewingRecord.patientName} · {formatDate(viewingRecord.date)} ·{" "}
                      {formatTime(viewingRecord.time)}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="max-h-[70vh] overflow-y-auto pr-1">
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                    <FormField label="Patient Name" value={viewingRecord.patientName} />
                    <FormField label="Department / Designation" value={viewingRecord.department} />
                  </div>
                  <FormField label="Complaint / Visit" value={viewingRecord.complaint} />
                  <FormField label="Assessment" value={viewingRecord.assessment} />
                  <FormField
                    label="Medicine"
                    value={
                      viewingRecord.medicines.length > 0
                        ? viewingRecord.medicines
                            .map(
                              (line) =>
                                `${line.medicineName ?? "Unknown"}${line.quantity ? ` ×${line.quantity}` : ""}`
                            )
                            .join(", ")
                        : "—"
                    }
                  />
                  <FormField label="Intervention / Remarks" value={viewingRecord.remarks} />
                </div>
              </div>

              <DialogFooter className="-mx-1">
                <DialogClose render={<Button type="button" variant="outline" />}>Close</DialogClose>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => printVisitationForm(viewingRecord, getCurrentUser()?.name ?? "")}
                >
                  <Printer />
                  Print
                </Button>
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
