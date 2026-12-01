import { useEffect, useRef, useState, type FormEvent } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import {
  Plus,
  TriangleAlert,
  Search,
  X,
  Eye,
  Printer,
  Pencil,
  FileWarning,
  Users,
  Stethoscope,
  SlidersHorizontal,
  HeartPulse,
  MapPin,
  FileText,
  UserRound,
  CalendarDays,
  Clock,
} from "lucide-react"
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
import SignaturePad, { type SignaturePadHandle } from "@/components/dashboard/SignaturePad"
import {
  useSortableTable,
  SortableTableHead,
  corporateHeaderRowClass,
  zebraRowClass,
  RowActions,
  RowActionButton,
  TableRangeFooter,
  gradientButtonClass,
} from "@/components/dashboard/table-kit"
import { SectionLabel, FormSection } from "@/components/dashboard/form-kit"
import {
  addIncidentReport,
  getIncidentReports,
  updateIncidentReport,
  type IncidentReport,
  type IncidentReportInput,
} from "@/lib/incidentReports"
import { getEmployees, type Employee } from "@/lib/employees"
import { getCurrentUser } from "@/lib/auth"
import { cn } from "@/lib/utils"

const ITEMS_PER_PAGE = 10

type SortColumn = "date" | "time" | "employeeName"

function getSortValue(report: IncidentReport, column: SortColumn): string {
  switch (column) {
    case "date":
      return `${report.accidentDate}T${report.accidentTime}`
    case "time":
      return report.accidentTime
    case "employeeName":
      return report.employeeName.toLowerCase()
  }
}

const GENDER_OPTIONS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
] as const

type FormState = Omit<IncidentReportInput, "age" | "nurseSignature"> & { age: string }

const EMPTY_FORM: FormState = {
  employeeName: "",
  age: "",
  gender: "male",
  affectedBodyPart: "",
  natureOfInjury: "",
  accidentDate: "",
  accidentTime: "",
  location: "",
  description: "",
  treatmentPerformed: "",
  nurseName: "",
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

function escapeHtml(value: string) {
  const div = document.createElement("div")
  div.textContent = value
  return div.innerHTML
}

let logoDataUrlPromise: Promise<string | null> | null = null

// Print opens in a fresh popup window whose document.write()'d HTML can't
// reliably fetch /images/logo_main.webp over the network (breaks depending
// on host/path setup) — inlining it as a data URL sidesteps that entirely.
function getLogoDataUrl(): Promise<string | null> {
  if (!logoDataUrlPromise) {
    logoDataUrlPromise = fetch("/images/logo_main.webp")
      .then((response) => (response.ok ? response.blob() : Promise.reject()))
      .then(
        (blob) =>
          new Promise<string>((resolve, reject) => {
            const reader = new FileReader()
            reader.onloadend = () => resolve(reader.result as string)
            reader.onerror = () => reject(reader.error)
            reader.readAsDataURL(blob)
          })
      )
      .catch(() => null)
  }
  return logoDataUrlPromise
}

async function printReport(report: IncidentReport) {
  // IMPORTANT: no "noopener" here — with it, browsers return null from
  // window.open() and we lose the ability to write content or call print().
  // Also must be called synchronously (before any await) or popup blockers
  // will treat it as not user-initiated.
  const printWindow = window.open("", "_blank")
  if (!printWindow) {
    window.alert("Please allow pop-ups for this site to print the incident report.")
    return
  }

  const logoSrc = (await getLogoDataUrl()) ?? `${window.location.origin}/images/logo_main.webp`

  const field = (label: string, value: string) => `
    <div class="field">
      <div class="field-label">${escapeHtml(label)}</div>
      <div class="field-value">${escapeHtml(value)}</div>
    </div>
  `

  printWindow.document.write(`
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Incident Report - ${escapeHtml(report.employeeName)}</title>
        <style>
          @page { size: letter; margin: 0.75in; }
          * { box-sizing: border-box; }
          body {
            font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
            color: #1a1a1a;
            margin: 0;
            padding: 40px;
            max-width: 780px;
            margin-inline: auto;
          }

          .header {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            border-bottom: 3px solid #2563eb;
            padding-bottom: 16px;
            margin-bottom: 28px;
          }
          .brand { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; }
          .brand-row { display: flex; align-items: center; gap: 8px; }
          .brand-logo { height: 30px; width: auto; display: block; }
          .brand-divider { width: 1px; height: 20px; background: #d1d5db; }
          .brand-name { font-size: 15px; font-weight: 700; }
          .brand-sub { font-size: 11px; color: #777; }
          .doc-title { text-align: right; }
          .doc-title h1 {
            margin: 0; font-size: 17px; letter-spacing: 0.04em;
            text-transform: uppercase; color: #2563eb;
          }
          .doc-title p { margin: 3px 0 0; font-size: 11px; color: #777; }

          .section { margin-bottom: 22px; }
          .section-title {
            font-size: 11px; font-weight: 700; text-transform: uppercase;
            letter-spacing: 0.06em; color: #2563eb;
            margin-bottom: 12px; padding-bottom: 5px;
            border-bottom: 1px solid #e5e7eb;
          }

          .field-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px 28px; }
          .field-label {
            font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em;
            color: #888; margin-bottom: 4px;
          }
          .field-value {
            font-size: 13.5px; padding-bottom: 5px;
            border-bottom: 1px solid #ccc; min-height: 18px;
          }

          .narrative {
            font-size: 13.5px; line-height: 1.6; white-space: pre-wrap;
            border: 1px solid #e5e7eb; border-radius: 6px;
            padding: 12px 14px; background: #fafafa;
          }

          .signoff {
            display: flex; justify-content: space-between; align-items: flex-end;
            margin-top: 32px; gap: 48px;
          }
          .signoff-block { flex: 1; }
          .signature-img { display: block; height: 56px; object-fit: contain; margin-bottom: 6px; }
          .signature-line { border-top: 1px solid #333; padding-top: 5px; font-size: 11px; color: #555; }

          .footer-note {
            margin-top: 44px; font-size: 10px; color: #999;
            text-align: center; border-top: 1px solid #eee; padding-top: 12px;
          }

          @media print {
            body { padding: 0; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="brand">
            <div class="brand-row">
              <img class="brand-logo" src="${logoSrc}" alt="Eljin Corp." />
              <div class="brand-divider"></div>
              <div class="brand-name">ClinicPortal</div>
            </div>
            <div class="brand-sub">Employee Health &amp; Safety Record</div>
          </div>
          <div class="doc-title">
            <h1>Incident Report</h1>
            <p>Printed ${escapeHtml(new Date().toLocaleString())}</p>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Employee Information</div>
          <div class="field-grid">
            ${field("Full Name", report.employeeName)}
            ${field("Age / Gender", `${report.age} / ${report.gender}`)}
          </div>
        </div>

        <div class="section">
          <div class="section-title">Accident Details</div>
          <div class="field-grid">
            ${field("Date of Accident", formatDate(report.accidentDate))}
            ${field("Time of Accident", formatTime(report.accidentTime))}
            ${field("Location of Accident", report.location)}
            ${field("Affected Body Part", report.affectedBodyPart)}
            ${field("Nature of Injury", report.natureOfInjury)}
          </div>
        </div>

        <div class="section">
          <div class="section-title">Incident Description</div>
          <div class="narrative">${escapeHtml(report.description)}</div>
        </div>

        <div class="section">
          <div class="section-title">Medical Treatment Performed</div>
          <div class="narrative">${escapeHtml(report.treatmentPerformed)}</div>
        </div>

        <div class="section signoff">
          <div class="signoff-block">
            <img class="signature-img" src="${report.nurseSignature}" alt="Nurse signature" />
            <div class="signature-line">Nurse Signature — ${escapeHtml(report.nurseName)}</div>
          </div>
          <div class="signoff-block" style="text-align: right;">
            <div class="signature-line">Date Signed: ${escapeHtml(formatDate(report.accidentDate))}</div>
          </div>
        </div>

        <div class="footer-note">
          This document was generated electronically by ClinicPortal.
        </div>
      </body>
    </html>
  `)
  printWindow.document.close()

  printWindow.onload = () => {
    // Small delay so the inline signature image has finished painting before print.
    setTimeout(() => {
      printWindow.focus()
      printWindow.print()
    }, 250)
  }
}

export default function IncidentReports() {
  const location = useLocation()
  const navigate = useNavigate()

  const [reports, setReports] = useState<IncidentReport[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")

  const [employees, setEmployees] = useState<Employee[]>([])

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingReport, setEditingReport] = useState<IncidentReport | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState("")
  const signaturePadRef = useRef<SignaturePadHandle>(null)

  const [search, setSearch] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const hasFilters = search.trim() !== "" || dateFrom !== "" || dateTo !== ""

  const [viewingReport, setViewingReport] = useState<IncidentReport | null>(null)

  function clearFilters() {
    setSearch("")
    setDateFrom("")
    setDateTo("")
  }

  const filteredReports = reports.filter((report) => {
    if (
      search.trim() &&
      !report.employeeName.toLowerCase().includes(search.trim().toLowerCase())
    ) {
      return false
    }
    if (dateFrom && report.accidentDate < dateFrom) return false
    if (dateTo && report.accidentDate > dateTo) return false
    return true
  })

  const { sortColumn, sortDirection, sortedItems: sortedReports, handleSort } = useSortableTable<
    IncidentReport,
    SortColumn
  >(filteredReports, getSortValue)

  const totalPages = Math.max(1, Math.ceil(sortedReports.length / ITEMS_PER_PAGE))
  const paginatedReports = sortedReports.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )
  const rangeStart = sortedReports.length === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1
  const rangeEnd = Math.min(currentPage * ITEMS_PER_PAGE, sortedReports.length)

  useEffect(() => {
    setCurrentPage(1)
  }, [search, dateFrom, dateTo, sortColumn, sortDirection])

  useEffect(() => {
    setCurrentPage((prev) => Math.min(prev, totalPages))
  }, [totalPages])

  function loadReports() {
    setLoading(true)
    setLoadError("")
    getIncidentReports()
      .then(setReports)
      .catch((error: unknown) => setLoadError(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadReports()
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
    setEditingReport(null)
    signaturePadRef.current?.clear()
  }

  function openAddDialog() {
    setEditingReport(null)
    setForm({ ...EMPTY_FORM, nurseName: getCurrentUser()?.name ?? "" })
    setFormError("")
    setDialogOpen(true)
  }

  function openEditDialog(report: IncidentReport) {
    setEditingReport(report)
    setForm({
      employeeName: report.employeeName,
      age: String(report.age),
      gender: report.gender,
      affectedBodyPart: report.affectedBodyPart,
      natureOfInjury: report.natureOfInjury,
      accidentDate: report.accidentDate,
      accidentTime: report.accidentTime,
      location: report.location,
      description: report.description,
      treatmentPerformed: report.treatmentPerformed,
      nurseName: report.nurseName,
    })
    setFormError("")
    setDialogOpen(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError("")

    const nurseSignature = signaturePadRef.current?.toDataURL()
    if (!nurseSignature) {
      setFormError("Please have the nurse sign before saving.")
      return
    }

    const payload: IncidentReportInput = {
      employeeName: form.employeeName,
      age: Number(form.age),
      gender: form.gender,
      affectedBodyPart: form.affectedBodyPart,
      natureOfInjury: form.natureOfInjury,
      accidentDate: form.accidentDate,
      accidentTime: form.accidentTime,
      location: form.location,
      description: form.description,
      treatmentPerformed: form.treatmentPerformed,
      nurseName: form.nurseName,
      nurseSignature,
    }

    setSaving(true)
    try {
      if (editingReport) {
        const updated = await updateIncidentReport(editingReport.id, payload)
        setReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
      } else {
        const created = await addIncidentReport(payload)
        setReports((prev) => [created, ...prev])
      }
      resetForm()
      setDialogOpen(false)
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
            Incident Reports
          </h2>
          <p className="mt-1 text-muted-foreground">
            Log workplace accidents and the treatment given.
          </p>
        </div>

        <Button size="lg" className={gradientButtonClass} onClick={openAddDialog}>
          <Plus />
          Add Record
        </Button>

        <Dialog
          open={dialogOpen}
          onOpenChange={(nextOpen) => {
            setDialogOpen(nextOpen)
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
                  <FileWarning className="size-5" />
                </span>
                <div>
                  <DialogTitle>{editingReport ? "Edit Incident Report" : "Add Incident Report"}</DialogTitle>
                  <DialogDescription>
                    {editingReport
                      ? "Update the details of this incident."
                      : "Log the details of a workplace accident."}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex max-h-[65vh] flex-col gap-4 overflow-y-auto px-1 py-0.5">
                <FormSection>
                  <SectionLabel icon={Users} tone="blue">
                    Employee
                  </SectionLabel>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="employeeName">Employee Name</Label>
                    <Input
                      id="employeeName"
                      list="employee-names"
                      placeholder="Juan Dela Cruz"
                      value={form.employeeName}
                      onChange={(event) => updateField("employeeName", event.target.value)}
                      required
                      className="bg-background"
                    />
                    <datalist id="employee-names">
                      {employees.map((employee) => (
                        <option key={employee.id} value={employee.name} />
                      ))}
                    </datalist>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="age">Age</Label>
                      <Input
                        id="age"
                        type="number"
                        min={16}
                        max={100}
                        value={form.age}
                        onChange={(event) => updateField("age", event.target.value)}
                        required
                        className="bg-background"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="gender">Gender</Label>
                      <Select
                        items={GENDER_OPTIONS}
                        value={form.gender}
                        onValueChange={(value) => updateField("gender", value ?? "male")}
                      >
                        <SelectTrigger id="gender" className="w-full bg-background">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {GENDER_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </FormSection>

                <FormSection>
                  <SectionLabel icon={TriangleAlert} tone="rose">
                    Incident Details
                  </SectionLabel>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="affectedBodyPart">Affected Body Part</Label>
                      <Input
                        id="affectedBodyPart"
                        placeholder="Left hand"
                        value={form.affectedBodyPart}
                        onChange={(event) => updateField("affectedBodyPart", event.target.value)}
                        required
                        className="bg-background"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="natureOfInjury" className="flex items-center gap-1.5">
                        <HeartPulse className="size-3.5 text-muted-foreground" />
                        Nature of Injury
                      </Label>
                      <Input
                        id="natureOfInjury"
                        placeholder="Cut, sprain, burn…"
                        value={form.natureOfInjury}
                        onChange={(event) => updateField("natureOfInjury", event.target.value)}
                        required
                        className="bg-background"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="accidentDate">Date of Accident</Label>
                      <div className="relative">
                        <CalendarDays className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="accidentDate"
                          type="date"
                          value={form.accidentDate}
                          onChange={(event) => updateField("accidentDate", event.target.value)}
                          required
                          className="bg-background pl-8"
                        />
                      </div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="accidentTime">Time of Accident</Label>
                      <div className="relative">
                        <Clock className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="accidentTime"
                          type="time"
                          value={form.accidentTime}
                          onChange={(event) => updateField("accidentTime", event.target.value)}
                          required
                          className="bg-background pl-8"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="location" className="flex items-center gap-1.5">
                      <MapPin className="size-3.5 text-muted-foreground" />
                      Location of Accident
                    </Label>
                    <Input
                      id="location"
                      placeholder="Warehouse Floor 2"
                      value={form.location}
                      onChange={(event) => updateField("location", event.target.value)}
                      required
                      className="bg-background"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="description" className="flex items-center gap-1.5">
                      <FileText className="size-3.5 text-muted-foreground" />
                      Incident Description
                    </Label>
                    <Textarea
                      id="description"
                      placeholder="What happened"
                      value={form.description}
                      onChange={(event) => updateField("description", event.target.value)}
                      required
                      className="bg-background"
                    />
                  </div>
                </FormSection>

                <FormSection>
                  <SectionLabel icon={Stethoscope} tone="emerald">
                    Treatment &amp; Sign-off
                  </SectionLabel>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="treatmentPerformed" className="flex items-center gap-1.5">
                      <Stethoscope className="size-3.5 text-muted-foreground" />
                      Medical Treatment Performed
                    </Label>
                    <Textarea
                      id="treatmentPerformed"
                      placeholder="Treatment given"
                      value={form.treatmentPerformed}
                      onChange={(event) => updateField("treatmentPerformed", event.target.value)}
                      required
                      className="bg-background"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="nurseName" className="flex items-center gap-1.5">
                      <UserRound className="size-3.5 text-muted-foreground" />
                      Nurse Name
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

                  <div className="flex flex-col gap-2">
                    <Label>Nurse Signature</Label>
                    <SignaturePad
                      key={editingReport?.id ?? "new"}
                      ref={signaturePadRef}
                      initialImage={editingReport?.nurseSignature ?? null}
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
                  {saving ? "Saving…" : editingReport ? "Save Changes" : "Save Record"}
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
            <Button variant="outline" size="sm" className="mt-4" onClick={loadReports}>
              Try again
            </Button>
          </div>
        ) : reports.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-24 text-center">
            <p className="font-heading text-lg font-semibold text-foreground">No records yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Add the first incident report.</p>
          </div>
        ) : filteredReports.length === 0 ? (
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
                    <TableHead className="text-right text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedReports.map((report, index) => (
                    <TableRow key={report.id} className={zebraRowClass(index)}>
                      <TableCell className="whitespace-nowrap">
                        {formatDate(report.accidentDate)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatTime(report.accidentTime)}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">
                        {report.employeeId ? (
                          <Link
                            to={`/dashboard/employees/${report.employeeId}`}
                            className="hover:text-primary hover:underline"
                          >
                            {report.employeeName}
                          </Link>
                        ) : (
                          report.employeeName
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <RowActions className="ml-auto">
                          <RowActionButton
                            className="text-sky-600 hover:bg-sky-50 hover:text-sky-700"
                            aria-label="View incident report"
                            onClick={() => setViewingReport(report)}
                          >
                            <Eye />
                          </RowActionButton>
                          <RowActionButton
                            tone="primary"
                            aria-label="Edit incident report"
                            onClick={() => openEditDialog(report)}
                          >
                            <Pencil />
                          </RowActionButton>
                          <RowActionButton
                            className="text-violet-600 hover:bg-violet-50 hover:text-violet-700"
                            aria-label="Print incident report"
                            onClick={() => printReport(report)}
                          >
                            <Printer />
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

        {!loading && !loadError && sortedReports.length > 0 && (
          <TableRangeFooter
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            total={sortedReports.length}
            currentPage={currentPage}
            totalPages={totalPages}
            onPrev={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
            onNext={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
          />
        )}
      </div>

      <Dialog open={viewingReport !== null} onOpenChange={(next) => !next && setViewingReport(null)}>
        <DialogContent className="sm:max-w-2xl">
          {viewingReport && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                    <FileWarning className="size-5" />
                  </span>
                  <div>
                    <DialogTitle>Incident Report</DialogTitle>
                    <DialogDescription>
                      {viewingReport.employeeName} · {formatDate(viewingReport.accidentDate)} ·{" "}
                      {formatTime(viewingReport.accidentTime)}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="max-h-[70vh] overflow-y-auto pr-1">
                <div className="flex flex-col gap-6">
                  <section>
                    <h3 className="mb-3 border-b border-foreground/15 pb-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                      Employee Information
                    </h3>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                      <FormField label="Full Name" value={viewingReport.employeeName} />
                      <FormField
                        label="Age / Gender"
                        value={`${viewingReport.age} / ${viewingReport.gender}`}
                        className="capitalize"
                      />
                    </div>
                  </section>

                  <section>
                    <h3 className="mb-3 border-b border-foreground/15 pb-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                      Accident Details
                    </h3>
                    <div className="grid grid-cols-3 gap-x-6 gap-y-4">
                      <FormField label="Date of Accident" value={formatDate(viewingReport.accidentDate)} />
                      <FormField label="Time of Accident" value={formatTime(viewingReport.accidentTime)} />
                      <FormField label="Location" value={viewingReport.location} />
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4">
                      <FormField label="Affected Body Part" value={viewingReport.affectedBodyPart} />
                      <FormField label="Nature of Injury" value={viewingReport.natureOfInjury} />
                    </div>
                  </section>

                  <section>
                    <h3 className="mb-2 border-b border-foreground/15 pb-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                      Incident Description
                    </h3>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground">
                      {viewingReport.description}
                    </p>
                  </section>

                  <section>
                    <h3 className="mb-2 border-b border-foreground/15 pb-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                      Medical Treatment Performed
                    </h3>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground">
                      {viewingReport.treatmentPerformed}
                    </p>
                  </section>

                  <section className="flex items-end justify-between gap-10 pt-2">
                    <div className="min-w-40">
                      <img
                        src={viewingReport.nurseSignature}
                        alt={`${viewingReport.nurseName}'s signature`}
                        className="h-14 w-auto object-contain object-left mix-blend-multiply"
                      />
                      <p className="mt-1 border-t border-foreground/40 pt-1.5 text-xs text-muted-foreground">
                        Nurse Signature — {viewingReport.nurseName}
                      </p>
                    </div>
                    <div className="min-w-32 text-right">
                      <p className="border-t border-foreground/40 pt-1.5 text-xs text-muted-foreground">
                        Date Signed: {formatDate(viewingReport.accidentDate)}
                      </p>
                    </div>
                  </section>
                </div>
              </div>

              <DialogFooter className="-mx-1">
                <DialogClose render={<Button type="button" variant="outline" />}>Close</DialogClose>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const report = viewingReport
                    setViewingReport(null)
                    openEditDialog(report)
                  }}
                >
                  <Pencil />
                  Edit
                </Button>
                <Button type="button" variant="outline" onClick={() => printReport(viewingReport)}>
                  <Printer />
                  Print
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}


function FormField({
  label,
  value,
  className,
}: {
  label: string
  value: string
  className?: string
}) {
  return (
    <div>
      <p className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">{label}</p>
      <p
        className={cn(
          "mt-1 border-b border-foreground/15 pb-1.5 text-sm text-foreground",
          className
        )}
      >
        {value}
      </p>
    </div>
  )
}
