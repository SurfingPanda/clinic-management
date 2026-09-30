import { useEffect, useState, type ComponentType } from "react"
import { Link } from "react-router-dom"
import {
  ClipboardList,
  Activity,
  FileWarning,
  Package,
  TriangleAlert,
  ArrowRight,
  CalendarRange,
  X,
  FileDown,
  Printer,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { downloadCsv } from "@/lib/csv"
import { printComplianceReport } from "@/lib/clinicDocuments"
import { getCurrentUser } from "@/lib/auth"
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table"
import { corporateHeaderRowClass, zebraRowClass } from "@/components/dashboard/table-kit"
import { getVisitations, type VisitationRecord } from "@/lib/visitations"
import { getBpCategory, getBloodPressureRecords, type BloodPressureRecord } from "@/lib/bloodPressure"
import { getMedicines, type Medicine } from "@/lib/medicines"
import { getIncidentReports, type IncidentReport } from "@/lib/incidentReports"
import { STATUS } from "@/lib/chartTheme"
import {
  buildVisitationsTrend,
  buildBpCategoryCounts,
  buildDepartmentVisits,
  buildMedicineStock,
  buildIncidentsTrend,
  buildBodyPartCounts,
  buildDailyTrendForMonth,
  formatMonthLabel,
} from "@/lib/chartData"
import VisitationsTrendChart from "@/components/dashboard/charts/VisitationsTrendChart"
import BpCategoryChart from "@/components/dashboard/charts/BpCategoryChart"
import DepartmentVisitsChart from "@/components/dashboard/charts/DepartmentVisitsChart"
import MedicineStockChart from "@/components/dashboard/charts/MedicineStockChart"

const RECENT_LIMIT = 8

function formatDate(date: string) {
  if (!date) return ""
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again."
}

interface ReportData {
  visitations: VisitationRecord[]
  bpRecords: BloodPressureRecord[]
  medicines: Medicine[]
  incidentReports: IncidentReport[]
}

function StatTile({
  icon: Icon,
  tint,
  value,
  label,
}: {
  icon: ComponentType<{ className?: string }>
  tint: string
  value: number
  label: string
}) {
  return (
    <Card className="ring-border/60">
      <CardHeader>
        <span className={`flex size-10 items-center justify-center rounded-lg text-white ${tint}`}>
          <Icon className="size-5" />
        </span>
        <CardTitle className="mt-3 text-2xl">{value}</CardTitle>
        <CardDescription>{label}</CardDescription>
      </CardHeader>
    </Card>
  )
}

function SectionHeader({
  icon: Icon,
  tint,
  title,
  description,
  href,
}: {
  icon: ComponentType<{ className?: string }>
  tint: string
  title: string
  description: string
  href: string
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl text-white ${tint}`}>
          <Icon className="size-5" />
        </span>
        <div>
          <h3 className="font-heading text-lg font-semibold text-foreground">{title}</h3>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      <Link
        to={href}
        className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
      >
        View full page
        <ArrowRight className="size-3.5" />
      </Link>
    </div>
  )
}

function RecentTableNote({ shown, total }: { shown: number; total: number }) {
  if (total <= shown) return null
  return (
    <p className="mt-2 text-xs text-muted-foreground">
      Showing latest {shown} of {total}.
    </p>
  )
}

export default function Reports() {
  const [data, setData] = useState<ReportData | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [selectedMonth, setSelectedMonth] = useState("")

  function load() {
    setLoading(true)
    setLoadError("")
    Promise.all([getVisitations(), getBloodPressureRecords(), getMedicines(), getIncidentReports()])
      .then(([visitations, bpRecords, medicines, incidentReports]) =>
        setData({ visitations, bpRecords, medicines, incidentReports })
      )
      .catch((error: unknown) => setLoadError(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const periodLabel = selectedMonth ? formatMonthLabel(selectedMonth) : "All time"

  function scopedData() {
    if (!data) return null
    const inMonth = (date: string) => !selectedMonth || date.startsWith(selectedMonth)
    return {
      visitations: data.visitations.filter((v) => inMonth(v.date)),
      bpRecords: data.bpRecords.filter((r) => inMonth(r.date)),
      incidentReports: data.incidentReports.filter((r) => inMonth(r.accidentDate)),
      medicines: data.medicines,
    }
  }

  function exportCsv(kind: "visitations" | "bp" | "incidents" | "inventory") {
    const scoped = scopedData()
    if (!scoped) return
    const stamp = selectedMonth || new Date().toISOString().slice(0, 10)

    if (kind === "visitations") {
      downloadCsv(
        `visitations-${stamp}.csv`,
        ["Date", "Time", "Employee", "Department", "Complaint", "Assessment", "Medicine", "Remarks"],
        scoped.visitations.map((v) => [
          v.date,
          v.time,
          v.patientName,
          v.department,
          v.complaint,
          v.assessment,
          v.medicines.map((m) => `${m.medicineName ?? "Unknown"} x${m.quantity}`).join("; "),
          v.remarks,
        ])
      )
    } else if (kind === "bp") {
      downloadCsv(
        `bp-monitoring-${stamp}.csv`,
        ["Date", "Employee", "Department", "Systolic", "Diastolic", "Category"],
        scoped.bpRecords.map((r) => [
          r.date,
          r.employeeName,
          r.department,
          r.systolic,
          r.diastolic,
          getBpCategory(r.systolic, r.diastolic).label,
        ])
      )
    } else if (kind === "incidents") {
      downloadCsv(
        `incident-reports-${stamp}.csv`,
        ["Date", "Time", "Employee", "Age", "Gender", "Body Part", "Nature of Injury", "Location", "Description", "Treatment", "Nurse"],
        scoped.incidentReports.map((r) => [
          r.accidentDate,
          r.accidentTime,
          r.employeeName,
          r.age,
          r.gender,
          r.affectedBodyPart,
          r.natureOfInjury,
          r.location,
          r.description,
          r.treatmentPerformed,
          r.nurseName,
        ])
      )
    } else {
      downloadCsv(
        `inventory-${new Date().toISOString().slice(0, 10)}.csv`,
        ["Medicine", "Unit", "Stock", "Expiry Date", "Status", "Days Remaining", "Reorder Soon"],
        scoped.medicines.map((m) => [
          m.name,
          m.unit,
          m.stock,
          m.expiryDate,
          m.status,
          m.daysRemaining,
          m.reorderSoon ? "Yes" : "No",
        ])
      )
    }
  }

  function printReport() {
    const scoped = scopedData()
    if (!scoped) return
    printComplianceReport({
      periodLabel,
      generatedBy: getCurrentUser()?.name ?? "Clinic staff",
      ...scoped,
    })
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Reports &amp; Analytics
          </h2>
          <p className="mt-1 text-muted-foreground">
            A complete view of clinic activity across visitations, vitals, incidents, and inventory.
          </p>
        </div>

        <div className="flex items-end gap-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="reportMonth" className="text-xs text-muted-foreground">
              Month
            </Label>
            <div className="relative">
              <CalendarRange className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="reportMonth"
                type="month"
                value={selectedMonth}
                onChange={(event) => setSelectedMonth(event.target.value)}
                className="w-44 pl-8"
              />
            </div>
          </div>
          {selectedMonth && (
            <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedMonth("")}>
              <X />
              All Time
            </Button>
          )}
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger
              disabled={!data}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border/80 bg-background px-3 text-sm font-medium shadow-sm outline-none transition-all hover:bg-muted disabled:pointer-events-none disabled:opacity-50"
            >
              <FileDown className="size-4" />
              Export CSV
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => exportCsv("visitations")}>Visitations</DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportCsv("bp")}>BP monitoring</DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportCsv("incidents")}>Incident reports</DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportCsv("inventory")}>Inventory</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button type="button" size="sm" disabled={!data} onClick={printReport}>
            <Printer />
            Print / PDF
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-24 text-center">
          <p className="text-sm text-muted-foreground">Loading reports…</p>
        </div>
      ) : loadError ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-dashed border-destructive/30 bg-destructive/5 py-24 text-center">
          <TriangleAlert className="size-6 text-destructive" />
          <p className="mt-3 font-heading text-lg font-semibold text-foreground">
            Couldn't load reports
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{loadError}</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={load}>
            Try again
          </Button>
        </div>
      ) : (
        data && (
          (() => {
            const visitations = selectedMonth
              ? data.visitations.filter((v) => v.date.startsWith(selectedMonth))
              : data.visitations
            const bpRecords = selectedMonth
              ? data.bpRecords.filter((r) => r.date.startsWith(selectedMonth))
              : data.bpRecords
            const incidentReports = selectedMonth
              ? data.incidentReports.filter((r) => r.accidentDate.startsWith(selectedMonth))
              : data.incidentReports

            const recentVisitations = visitations
              .slice()
              .sort((a, b) => b.date.localeCompare(a.date))
              .slice(0, RECENT_LIMIT)
            const elevatedReadings = bpRecords
              .filter((r) => r.systolic >= 130 || r.diastolic > 80)
              .slice()
              .sort((a, b) => b.date.localeCompare(a.date))
              .slice(0, RECENT_LIMIT)
            const recentIncidents = incidentReports
              .slice()
              .sort((a, b) => b.accidentDate.localeCompare(a.accidentDate))
              .slice(0, RECENT_LIMIT)
            const reorderList = data.medicines
              .filter((m) => m.reorderSoon)
              .slice()
              .sort((a, b) => (a.daysRemaining ?? 0) - (b.daysRemaining ?? 0))
              .slice(0, 6)

            const visitationsTrendData = selectedMonth
              ? buildDailyTrendForMonth(visitations.map((v) => v.date), selectedMonth)
              : buildVisitationsTrend(visitations, 14)
            const incidentsTrendData = selectedMonth
              ? (() => {
                  const daily = buildDailyTrendForMonth(
                    incidentReports.map((r) => r.accidentDate),
                    selectedMonth
                  )
                  return { ...daily, colors: daily.values.map(() => STATUS.critical) }
                })()
              : buildIncidentsTrend(incidentReports, 6)

            return (
              <>
                {/* KPI overview */}
                <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  <StatTile
                    icon={ClipboardList}
                    tint="bg-emerald-500"
                    value={visitations.length}
                    label={`Visitations — ${periodLabel}`}
                  />
                  <StatTile
                    icon={Activity}
                    tint="bg-violet-600"
                    value={bpRecords.length}
                    label={`BP Checks — ${periodLabel}`}
                  />
                  <StatTile
                    icon={FileWarning}
                    tint="bg-rose-500"
                    value={incidentReports.length}
                    label={`Incidents — ${periodLabel}`}
                  />
                  <StatTile
                    icon={Package}
                    tint="bg-sky-500"
                    value={data.medicines.filter((m) => m.reorderSoon).length}
                    label="Medicines Needing Reorder"
                  />
                </div>

                {/* Employee Visitation */}
                <div className="mt-12">
                  <SectionHeader
                    icon={ClipboardList}
                    tint="bg-emerald-500"
                    title="Employee Visitation"
                    description="Clinic visits, trends, and department breakdown."
                    href="/dashboard/employee-visitation"
                  />

                  <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-3">
                    <Card className="ring-border/60 lg:col-span-2">
                      <CardHeader>
                        <CardTitle className="text-base">Visits Over Time</CardTitle>
                        <CardDescription>
                          {selectedMonth ? periodLabel : "Last 14 days."}
                        </CardDescription>
                      </CardHeader>
                      <div className="h-64 px-(--card-spacing)">
                        <VisitationsTrendChart {...visitationsTrendData} />
                      </div>
                    </Card>

                    <Card className="ring-border/60">
                      <CardHeader>
                        <CardTitle className="text-base">Top Departments</CardTitle>
                        <CardDescription>By visitation count.</CardDescription>
                      </CardHeader>
                      <div className="h-64 px-(--card-spacing)">
                        <DepartmentVisitsChart {...buildDepartmentVisits(visitations)} />
                      </div>
                    </Card>
                  </div>

                  {visitations.length === 0 ? (
                    <p className="mt-5 text-sm text-muted-foreground">
                      No visitations recorded for {periodLabel.toLowerCase()}.
                    </p>
                  ) : (
                    <>
                      <div className="mt-5 overflow-hidden rounded-xl border border-border/60 bg-background shadow-sm">
                        <div className="overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow className={corporateHeaderRowClass}>
                                <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                  Date
                                </TableHead>
                                <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                  Patient Name
                                </TableHead>
                                <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                  Department
                                </TableHead>
                                <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                  Medicine
                                </TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {recentVisitations.map((visitation, index) => (
                                <TableRow key={visitation.id} className={zebraRowClass(index)}>
                                  <TableCell className="whitespace-nowrap">
                                    {formatDate(visitation.date)}
                                  </TableCell>
                                  <TableCell className="font-medium text-foreground">
                                    {visitation.patientName}
                                  </TableCell>
                                  <TableCell>{visitation.department}</TableCell>
                                  <TableCell>
                                    {visitation.medicines.length > 0
                                      ? visitation.medicines.map((line) => line.medicineName ?? "Unknown").join(", ")
                                      : "—"}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </div>
                      <RecentTableNote shown={recentVisitations.length} total={visitations.length} />
                    </>
                  )}
                </div>

                {/* BP Monitoring */}
                <div className="mt-12">
                  <SectionHeader
                    icon={Activity}
                    tint="bg-violet-600"
                    title="BP Monitoring"
                    description="Blood pressure readings by clinical category."
                    href="/dashboard/bp-monitoring"
                  />

                  <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-3">
                    <Card className="ring-border/60 lg:col-span-2">
                      <CardHeader>
                        <CardTitle className="text-base">Readings by Category</CardTitle>
                        <CardDescription>{periodLabel}.</CardDescription>
                      </CardHeader>
                      <div className="h-64 px-(--card-spacing)">
                        <BpCategoryChart {...buildBpCategoryCounts(bpRecords)} />
                      </div>
                    </Card>

                    <Card className="ring-border/60">
                      <CardHeader>
                        <CardTitle className="text-base">Elevated Readings</CardTitle>
                        <CardDescription>Systolic ≥ 130 or diastolic &gt; 80.</CardDescription>
                      </CardHeader>
                      <div className="px-(--card-spacing) pb-(--card-spacing)">
                        {elevatedReadings.length === 0 ? (
                          <p className="text-sm text-muted-foreground">No elevated readings.</p>
                        ) : (
                          <ul className="space-y-2.5">
                            {elevatedReadings.map((record) => {
                              const category = getBpCategory(record.systolic, record.diastolic)
                              return (
                                <li key={record.id} className="flex items-center justify-between text-sm">
                                  <span className="text-foreground">{record.employeeName}</span>
                                  <span className="flex items-center gap-2 text-muted-foreground">
                                    {record.systolic}/{record.diastolic}
                                    <Badge className={category.className}>{category.label}</Badge>
                                  </span>
                                </li>
                              )
                            })}
                          </ul>
                        )}
                      </div>
                    </Card>
                  </div>
                </div>

                {/* Incident Reports */}
                <div className="mt-12">
                  <SectionHeader
                    icon={FileWarning}
                    tint="bg-rose-500"
                    title="Incident Reports"
                    description="Workplace incidents over time and by affected body part."
                    href="/dashboard/incident-reports"
                  />

                  <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-3">
                    <Card className="ring-border/60 lg:col-span-2">
                      <CardHeader>
                        <CardTitle className="text-base">
                          {selectedMonth ? "Incidents by Day" : "Incidents Per Month"}
                        </CardTitle>
                        <CardDescription>
                          {selectedMonth ? periodLabel : "Last 6 months."}
                        </CardDescription>
                      </CardHeader>
                      <div className="h-64 px-(--card-spacing)">
                        <BpCategoryChart {...incidentsTrendData} unitLabel="incident" />
                      </div>
                    </Card>

                    <Card className="ring-border/60">
                      <CardHeader>
                        <CardTitle className="text-base">Top Affected Body Parts</CardTitle>
                        <CardDescription>Most common across incidents.</CardDescription>
                      </CardHeader>
                      <div className="h-64 px-(--card-spacing)">
                        <DepartmentVisitsChart
                          {...buildBodyPartCounts(incidentReports)}
                          color={STATUS.critical}
                          unitLabel="incident"
                        />
                      </div>
                    </Card>
                  </div>

                  {incidentReports.length === 0 ? (
                    <p className="mt-5 text-sm text-muted-foreground">
                      No incidents logged for {periodLabel.toLowerCase()}.
                    </p>
                  ) : (
                    <>
                      <div className="mt-5 overflow-hidden rounded-xl border border-border/60 bg-background shadow-sm">
                        <div className="overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow className={corporateHeaderRowClass}>
                                <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                  Date
                                </TableHead>
                                <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                  Employee
                                </TableHead>
                                <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                  Body Part
                                </TableHead>
                                <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                  Nature of Injury
                                </TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {recentIncidents.map((report, index) => (
                                <TableRow key={report.id} className={zebraRowClass(index)}>
                                  <TableCell className="whitespace-nowrap">
                                    {formatDate(report.accidentDate)}
                                  </TableCell>
                                  <TableCell className="font-medium text-foreground">
                                    {report.employeeName}
                                  </TableCell>
                                  <TableCell>{report.affectedBodyPart}</TableCell>
                                  <TableCell>{report.natureOfInjury}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </div>
                      <RecentTableNote shown={recentIncidents.length} total={incidentReports.length} />
                    </>
                  )}
                </div>

                {/* Inventory */}
                <div className="mt-12">
                  <SectionHeader
                    icon={Package}
                    tint="bg-sky-500"
                    title="Inventory"
                    description="Current stock snapshot — not affected by the month filter."
                    href="/dashboard/inventory"
                  />

                  <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-3">
                    <Card className="ring-border/60 lg:col-span-2">
                      <CardHeader>
                        <CardTitle className="text-base">Lowest Stock on Hand</CardTitle>
                        <CardDescription>
                          <span className="text-rose-600">Red</span> bars need reordering soon.
                        </CardDescription>
                      </CardHeader>
                      <div className="h-64 px-(--card-spacing)">
                        <MedicineStockChart {...buildMedicineStock(data.medicines)} />
                      </div>
                    </Card>

                    <Card className="ring-border/60">
                      <CardHeader>
                        <CardTitle className="text-base">Needs Reorder</CardTitle>
                        <CardDescription>Projected to run out soonest.</CardDescription>
                      </CardHeader>
                      <div className="px-(--card-spacing) pb-(--card-spacing)">
                        {reorderList.length === 0 ? (
                          <p className="text-sm text-muted-foreground">Nothing needs reordering.</p>
                        ) : (
                          <ul className="space-y-2.5">
                            {reorderList.map((medicine) => (
                              <li
                                key={medicine.id}
                                className="flex items-center justify-between text-sm text-muted-foreground"
                              >
                                <span className="text-foreground">{medicine.name}</span>
                                <span>
                                  {medicine.daysRemaining === 0
                                    ? "Out of supply"
                                    : `~${medicine.daysRemaining} day${medicine.daysRemaining === 1 ? "" : "s"} left`}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </Card>
                  </div>
                </div>
              </>
            )
          })()
        )
      )}
    </div>
  )
}
