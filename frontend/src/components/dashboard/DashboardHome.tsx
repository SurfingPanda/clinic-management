import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  ClipboardList,
  Stethoscope,
  Activity,
  UserX,
  Package,
  PackageX,
  CalendarX,
  Clock,
  TriangleAlert,
  FileWarning,
  FileCheck2,
} from "lucide-react"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table"
import { corporateHeaderRowClass, zebraRowClass } from "@/components/dashboard/table-kit"
import { getDashboard, type DashboardData } from "@/lib/dashboard"
import { getBloodPressureRecords, getBpCategory, type BloodPressureRecord } from "@/lib/bloodPressure"
import { getVisitations, type VisitationRecord } from "@/lib/visitations"
import { getMedicines, LOW_STOCK_THRESHOLD, type Medicine } from "@/lib/medicines"
import { getConsultations, type Consultation } from "@/lib/consultations"
import { getAbsences, type Absence } from "@/lib/absences"
import { getAuditLogs, type AuditLogRecord } from "@/lib/auditLogs"
import {
  buildVisitationsTrend,
  buildBpCategoryCounts,
  buildDepartmentVisits,
  buildAbsenceTypeBreakdown,
} from "@/lib/chartData"
import VisitationsTrendChart from "@/components/dashboard/charts/VisitationsTrendChart"
import BpCategoryChart from "@/components/dashboard/charts/BpCategoryChart"
import DepartmentVisitsChart from "@/components/dashboard/charts/DepartmentVisitsChart"
import AbsenceTypeChart from "@/components/dashboard/charts/AbsenceTypeChart"

function formatDate(date: string) {
  if (!date) return ""
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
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

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again."
}

type InventoryAlert = {
  id: string
  name: string
  detail: string
  icon: typeof PackageX
  tone: "amber" | "destructive"
}

/**
 * One alert per medicine, not one per reason — a medicine that's both low on
 * stock and expiring soon should nag the dashboard once, not twice. Reasons
 * are checked in priority order and the first match wins; the resulting list
 * is sorted destructive-first so the worst problems surface at the top.
 */
function buildInventoryAlerts(medicines: Medicine[]): InventoryAlert[] {
  const alerts = medicines.flatMap((m): InventoryAlert[] => {
    if (m.isExpired) {
      return [
        {
          id: `medicine-${m.id}`,
          name: m.name,
          detail: `Expired ${formatDate(m.expiryDate!)}`,
          icon: CalendarX,
          tone: "destructive",
        },
      ]
    }
    if (m.status === "active" && m.stock <= 0) {
      return [{ id: `medicine-${m.id}`, name: m.name, detail: "Out of stock", icon: PackageX, tone: "destructive" }]
    }
    if (m.status === "active" && m.reorderSoon && m.daysRemaining !== null) {
      return [
        {
          id: `medicine-${m.id}`,
          name: m.name,
          detail: `~${m.daysRemaining} day${m.daysRemaining === 1 ? "" : "s"} left`,
          icon: PackageX,
          tone: "amber",
        },
      ]
    }
    if (m.status === "active" && m.stock <= LOW_STOCK_THRESHOLD) {
      return [
        {
          id: `medicine-${m.id}`,
          name: m.name,
          detail: `Only ${m.stock} ${m.unit} left`,
          icon: PackageX,
          tone: "amber",
        },
      ]
    }
    if (m.isExpiringSoon) {
      return [
        {
          id: `medicine-${m.id}`,
          name: m.name,
          detail: `Expires ${formatDate(m.expiryDate!)}`,
          icon: Clock,
          tone: "amber",
        },
      ]
    }
    return []
  })

  return alerts.sort((a, b) => (a.tone === b.tone ? 0 : a.tone === "destructive" ? -1 : 1))
}

const QUICK_ADD_ITEMS: { label: string; to: string; icon: typeof ClipboardList; state?: { openAdd: true } }[] = [
  { label: "Visitation", to: "/dashboard/employee-visitation", icon: ClipboardList, state: { openAdd: true } },
  { label: "Consultation", to: "/dashboard/consultation", icon: Stethoscope, state: { openAdd: true } },
  { label: "BP Record", to: "/dashboard/bp-monitoring", icon: Activity, state: { openAdd: true } },
  { label: "Incident Report", to: "/dashboard/incident-reports", icon: FileWarning, state: { openAdd: true } },
  { label: "Medical Certificate", to: "/dashboard/medical-certificates", icon: FileCheck2 },
]

export default function DashboardHome() {
  const navigate = useNavigate()
  const [data, setData] = useState<DashboardData | null>(null)
  const [visitations, setVisitations] = useState<VisitationRecord[]>([])
  const [bpRecords, setBpRecords] = useState<BloodPressureRecord[]>([])
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [consultations, setConsultations] = useState<Consultation[]>([])
  const [absences, setAbsences] = useState<Absence[]>([])
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")

  function load() {
    setLoading(true)
    setLoadError("")
    Promise.all([
      getDashboard(),
      getVisitations(),
      getBloodPressureRecords(),
      getMedicines(),
      getConsultations(),
      getAbsences(),
      getAuditLogs(),
    ])
      .then(([dashboard, visitationRecords, bpRecords, medicineRecords, consultationRecords, absenceRecords, auditLogRecords]) => {
        setData(dashboard)
        setVisitations(visitationRecords)
        setBpRecords(bpRecords)
        setMedicines(medicineRecords)
        setConsultations(consultationRecords)
        setAbsences(absenceRecords)
        setAuditLogs(auditLogRecords)
      })
      .catch((error: unknown) => setLoadError(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const today = new Date()
  const todayKey = toDateKey(today)
  const currentMonthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`
  const todayLabel = today.toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  })

  const todaysVisitations = [...visitations]
    .filter((v) => v.date === todayKey)
    .sort((a, b) => b.time.localeCompare(a.time))

  const consultationsToday = consultations.filter((c) => c.date === todayKey).length

  const absentToday = absences.filter(
    (a) => a.status !== "denied" && a.dateFrom <= todayKey && a.dateTo >= todayKey
  ).length

  const thisMonthAbsences = absences.filter((a) => monthKeyOf(a.dateFrom) === currentMonthKey)
  const absenceBreakdown = buildAbsenceTypeBreakdown(thisMonthAbsences)
  const pendingAbsences = thisMonthAbsences.filter((a) => a.status === "pending").length

  const recentAuditLogs = [...auditLogs]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 4)

  const inventoryAlerts = buildInventoryAlerts(medicines)

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{todayLabel}</p>
          <h2 className="mt-1 font-heading text-2xl font-semibold tracking-tight text-foreground">
            Clinic overview
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {QUICK_ADD_ITEMS.map((item) => (
            <Button
              key={item.to}
              variant="outline"
              size="sm"
              onClick={() => navigate(item.to, item.state ? { state: item.state } : undefined)}
            >
              <item.icon className="size-4" />
              {item.label}
            </Button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-24 text-center">
          <p className="text-sm text-muted-foreground">Loading dashboard…</p>
        </div>
      ) : loadError ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-dashed border-destructive/30 bg-destructive/5 py-24 text-center">
          <TriangleAlert className="size-6 text-destructive" />
          <p className="mt-3 font-heading text-lg font-semibold text-foreground">
            Couldn't load dashboard
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{loadError}</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={load}>
            Try again
          </Button>
        </div>
      ) : (
        data && (
          <>
            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
              <Card className="ring-border/60 bg-blue-50/60 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:bg-blue-500/10">
                <CardHeader>
                  <span className="flex size-10 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                    <ClipboardList className="size-5" />
                  </span>
                  <CardTitle className="mt-3 text-2xl">{data.stats.visitationsToday}</CardTitle>
                  <CardDescription>Visitations Today</CardDescription>
                </CardHeader>
              </Card>

              <Card className="ring-border/60 bg-emerald-50/60 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:bg-emerald-500/10">
                <CardHeader>
                  <span className="flex size-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                    <Stethoscope className="size-5" />
                  </span>
                  <CardTitle className="mt-3 text-2xl">{consultationsToday}</CardTitle>
                  <CardDescription>Consultations Today</CardDescription>
                </CardHeader>
              </Card>

              <Card className="ring-border/60 bg-violet-50/60 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:bg-violet-500/10">
                <CardHeader>
                  <span className="flex size-10 items-center justify-center rounded-lg bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400">
                    <Activity className="size-5" />
                  </span>
                  <CardTitle className="mt-3 text-2xl">{data.stats.bpChecksToday}</CardTitle>
                  <CardDescription>BP Checks Today</CardDescription>
                </CardHeader>
              </Card>

              <Card className="ring-border/60 bg-amber-50/60 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:bg-amber-500/10">
                <CardHeader>
                  <span className="flex size-10 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
                    <UserX className="size-5" />
                  </span>
                  <CardTitle className="mt-3 text-2xl">{absentToday}</CardTitle>
                  <CardDescription>Absent Today</CardDescription>
                </CardHeader>
              </Card>

              <Link to="/dashboard/inventory">
                <Card
                  className={
                    data.stats.reorderCount > 0
                      ? "ring-destructive/30 bg-destructive/5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:bg-destructive/10"
                      : "ring-border/60 bg-sky-50/60 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:bg-sky-500/10"
                  }
                >
                  <CardHeader>
                    <span
                      className={
                        data.stats.reorderCount > 0
                          ? "flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive"
                          : "flex size-10 items-center justify-center rounded-lg bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400"
                      }
                    >
                      <Package className="size-5" />
                    </span>
                    <CardTitle className="mt-3 text-2xl">{data.stats.reorderCount}</CardTitle>
                    <CardDescription>Needs Reorder</CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            </div>

            {inventoryAlerts.length > 0 && (
              <div className="mt-6">
                <div
                  className={
                    inventoryAlerts[0].tone === "destructive"
                      ? "rounded-xl border border-destructive/30 bg-destructive/5 p-4"
                      : "rounded-xl border border-amber-500/30 bg-amber-500/5 p-4"
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <TriangleAlert
                        className={
                          inventoryAlerts[0].tone === "destructive"
                            ? "size-4.5 shrink-0 text-destructive"
                            : "size-4.5 shrink-0 text-amber-600 dark:text-amber-400"
                        }
                      />
                      <p className="font-heading text-sm font-semibold text-foreground">
                        Inventory alerts — {inventoryAlerts.length} medicine
                        {inventoryAlerts.length === 1 ? "" : "s"} need attention
                      </p>
                    </div>
                    <Link
                      to="/dashboard/inventory"
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      View inventory
                    </Link>
                  </div>
                  <ul className="mt-3 space-y-1.5">
                    {inventoryAlerts.slice(0, 6).map((alert) => (
                      <li
                        key={alert.id}
                        className="flex items-center justify-between gap-3 text-sm text-muted-foreground"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <alert.icon
                            className={
                              alert.tone === "destructive"
                                ? "size-4 shrink-0 text-destructive"
                                : "size-4 shrink-0 text-amber-600 dark:text-amber-400"
                            }
                          />
                          <span className="truncate text-foreground">{alert.name}</span>
                        </span>
                        <span className="shrink-0">{alert.detail}</span>
                      </li>
                    ))}
                  </ul>
                  {inventoryAlerts.length > 6 && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      +{inventoryAlerts.length - 6} more —{" "}
                      <Link to="/dashboard/inventory" className="font-medium text-primary hover:underline">
                        view inventory
                      </Link>
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="flex flex-col gap-6 lg:col-span-2">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-heading text-lg font-semibold text-foreground">
                      Today's visitation log
                    </h3>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        {todaysVisitations.length} record{todaysVisitations.length === 1 ? "" : "s"}
                      </span>
                      <Link
                        to="/dashboard/employee-visitation"
                        className="text-xs font-medium text-primary hover:underline"
                      >
                        Open register →
                      </Link>
                    </div>
                  </div>

                  {todaysVisitations.length === 0 ? (
                    <div className="mt-3 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-16 text-center">
                      <p className="text-sm text-muted-foreground">No visitations logged today.</p>
                    </div>
                  ) : (
                    <div className="mt-3 overflow-hidden rounded-xl border border-border/60 bg-background shadow-sm">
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
                                Department
                              </TableHead>
                              <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                Complaint
                              </TableHead>
                              <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                Disposition
                              </TableHead>
                              <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                Medicine
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {todaysVisitations.slice(0, 5).map((visitation, index) => (
                              <TableRow key={visitation.id} className={zebraRowClass(index)}>
                                <TableCell className="whitespace-nowrap">{formatDate(visitation.date)}</TableCell>
                                <TableCell className="font-medium text-foreground">
                                  {visitation.employeeId ? (
                                    <Link
                                      to={`/dashboard/employees/${visitation.employeeId}`}
                                      className="hover:text-primary hover:underline"
                                    >
                                      {visitation.patientName}
                                    </Link>
                                  ) : (
                                    visitation.patientName
                                  )}
                                </TableCell>
                                <TableCell>{visitation.department}</TableCell>
                                <TableCell>{visitation.complaint}</TableCell>
                                <TableCell>
                                  {visitation.medicines.length > 0 ? (
                                    <Badge variant="secondary">Treated</Badge>
                                  ) : (
                                    <Badge variant="outline">Recorded</Badge>
                                  )}
                                </TableCell>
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
                  )}
                  {todaysVisitations.length > 5 && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      +{todaysVisitations.length - 5} more today —{" "}
                      <Link to="/dashboard/employee-visitation" className="font-medium text-primary hover:underline">
                        open the register
                      </Link>{" "}
                      to see the rest.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <Card className="ring-border/60 sm:col-span-2">
                    <CardHeader>
                      <CardTitle className="text-base">Visitations Trend</CardTitle>
                      <CardDescription>Clinic visits over the last 14 days.</CardDescription>
                    </CardHeader>
                    <div className="h-64 px-(--card-spacing)">
                      <VisitationsTrendChart {...buildVisitationsTrend(visitations, 14)} />
                    </div>
                  </Card>

                  <Card className="ring-border/60">
                    <CardHeader>
                      <CardTitle className="text-base">BP Readings by Category</CardTitle>
                      <CardDescription>All recorded blood pressure checks.</CardDescription>
                    </CardHeader>
                    <div className="h-64 px-(--card-spacing)">
                      <BpCategoryChart {...buildBpCategoryCounts(bpRecords)} />
                    </div>
                  </Card>

                  <Card className="ring-border/60">
                    <CardHeader>
                      <CardTitle className="text-base">Visits by Department</CardTitle>
                      <CardDescription>Top departments by visitation count.</CardDescription>
                    </CardHeader>
                    <div className="h-64 px-(--card-spacing)">
                      <DepartmentVisitsChart {...buildDepartmentVisits(visitations)} />
                    </div>
                  </Card>
                </div>
              </div>

              <aside className="flex flex-col gap-6">
                <Card className="ring-border/60">
                  <CardHeader>
                    <div className="flex items-baseline justify-between gap-2">
                      <CardTitle className="text-base">BP Above Threshold</CardTitle>
                      <Link
                        to="/dashboard/bp-monitoring"
                        className="text-xs font-medium text-primary hover:underline"
                      >
                        All
                      </Link>
                    </div>
                    <CardDescription>Latest readings at or above 130/80.</CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3">
                    {data.recentBpAlerts.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No elevated readings recorded.</p>
                    ) : (
                      data.recentBpAlerts.map((alert) => {
                        const category = getBpCategory(alert.systolic, alert.diastolic)
                        return (
                          <div
                            key={alert.id}
                            className="flex items-center justify-between gap-3 border-b border-border/60 pb-2.5 last:border-0 last:pb-0"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-foreground">
                                {alert.employeeName}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {alert.department} · {formatDate(alert.date)}
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="font-heading text-base font-semibold text-foreground">
                                {alert.systolic}/{alert.diastolic}
                              </p>
                              <Badge className={category.className || undefined}>{category.label}</Badge>
                            </div>
                          </div>
                        )
                      })
                    )}
                  </CardContent>
                </Card>

                <Card className="ring-border/60">
                  <CardHeader>
                    <CardTitle className="text-base">Absence Breakdown</CardTitle>
                    <CardDescription>
                      By type · {thisMonthAbsences.length} case{thisMonthAbsences.length === 1 ? "" : "s"} this
                      month{pendingAbsences > 0 ? ` · ${pendingAbsences} pending approval` : ""}
                    </CardDescription>
                  </CardHeader>
                  {thisMonthAbsences.length === 0 ? (
                    <p className="px-(--card-spacing) text-sm text-muted-foreground">
                      No absences recorded this month.
                    </p>
                  ) : (
                    <>
                      <div className="h-6 px-(--card-spacing)">
                        <AbsenceTypeChart segments={absenceBreakdown.segments} />
                      </div>
                      <ul className="flex flex-col gap-1.5 px-(--card-spacing)">
                        {absenceBreakdown.segments.map((segment) => (
                          <li key={segment.type} className="flex items-center gap-2 text-xs">
                            <span
                              className="size-2 shrink-0 rounded-full"
                              style={{ backgroundColor: segment.color }}
                              aria-hidden="true"
                            />
                            <span className="flex-1 text-foreground">{segment.label}</span>
                            <span className="text-muted-foreground">{segment.count}</span>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </Card>

                <Card className="ring-border/60">
                  <CardHeader>
                    <CardTitle className="text-base">Recent Audit Activity</CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-2.5">
                    {recentAuditLogs.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No audit activity recorded yet.</p>
                    ) : (
                      recentAuditLogs.map((log) => (
                        <div key={log.id} className="flex items-start gap-2.5 text-sm">
                          <span className="mt-0.5 shrink-0 text-xs whitespace-nowrap text-muted-foreground">
                            {formatDateTime(log.createdAt)}
                          </span>
                          <span className="text-foreground">{log.description}</span>
                        </div>
                      ))
                    )}
                    <Link
                      to="/dashboard/audit-logs"
                      className="mt-1 text-xs font-medium text-primary hover:underline"
                    >
                      Full audit log →
                    </Link>
                  </CardContent>
                </Card>
              </aside>
            </div>
          </>
        )
      )}
    </div>
  )
}
