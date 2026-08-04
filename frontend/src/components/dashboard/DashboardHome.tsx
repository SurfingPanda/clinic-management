import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  ClipboardList,
  CalendarCheck,
  Activity,
  Package,
  TriangleAlert,
  HeartPulse,
  Plus,
  FileWarning,
  ChevronDown,
  Stethoscope,
} from "lucide-react"
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
import { getDashboard, type DashboardData } from "@/lib/dashboard"
import { getCurrentUser } from "@/lib/auth"
import { getBpCategory, getBloodPressureRecords, type BloodPressureRecord } from "@/lib/bloodPressure"
import { getVisitations, type VisitationRecord } from "@/lib/visitations"
import { getMedicines, type Medicine } from "@/lib/medicines"
import {
  buildVisitationsTrend,
  buildBpCategoryCounts,
  buildDepartmentVisits,
  buildMedicineStock,
} from "@/lib/chartData"
import VisitationsTrendChart from "@/components/dashboard/charts/VisitationsTrendChart"
import BpCategoryChart from "@/components/dashboard/charts/BpCategoryChart"
import DepartmentVisitsChart from "@/components/dashboard/charts/DepartmentVisitsChart"
import MedicineStockChart from "@/components/dashboard/charts/MedicineStockChart"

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

const QUICK_ADD_ITEMS = [
  { label: "Add Visitation", to: "/dashboard/employee-visitation", icon: ClipboardList },
  { label: "Add Consultation", to: "/dashboard/consultation", icon: Stethoscope },
  { label: "Add BP Record", to: "/dashboard/bp-monitoring", icon: Activity },
  { label: "Add Incident Report", to: "/dashboard/incident-reports", icon: FileWarning },
]

export default function DashboardHome() {
  const navigate = useNavigate()
  const [data, setData] = useState<DashboardData | null>(null)
  const [visitations, setVisitations] = useState<VisitationRecord[]>([])
  const [bpRecords, setBpRecords] = useState<BloodPressureRecord[]>([])
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")

  function load() {
    setLoading(true)
    setLoadError("")
    Promise.all([getDashboard(), getVisitations(), getBloodPressureRecords(), getMedicines()])
      .then(([dashboard, visitationRecords, bpRecords, medicineRecords]) => {
        setData(dashboard)
        setVisitations(visitationRecords)
        setBpRecords(bpRecords)
        setMedicines(medicineRecords)
      })
      .catch((error: unknown) => setLoadError(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const user = getCurrentUser()

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Welcome back, {user?.name ?? "there"}
          </h2>
          <p className="mt-1 text-muted-foreground">Here's what's happening at your clinic today.</p>
        </div>

        <DropdownMenu modal={false}>
          <DropdownMenuTrigger render={<Button />}>
            <Plus />
            Quick Add
            <ChevronDown className="size-3.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {QUICK_ADD_ITEMS.map((item) => (
              <DropdownMenuItem
                key={item.to}
                onClick={() => navigate(item.to, { state: { openAdd: true } })}
              >
                <item.icon className="size-4" />
                {item.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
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
            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="ring-border/60">
                <CardHeader>
                  <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <ClipboardList className="size-5" />
                  </span>
                  <CardTitle className="mt-3 text-2xl">{data.stats.totalVisitations}</CardTitle>
                  <CardDescription>Total Visitations</CardDescription>
                </CardHeader>
              </Card>

              <Card className="ring-border/60">
                <CardHeader>
                  <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <CalendarCheck className="size-5" />
                  </span>
                  <CardTitle className="mt-3 text-2xl">{data.stats.visitationsToday}</CardTitle>
                  <CardDescription>Today's Visitations</CardDescription>
                </CardHeader>
              </Card>

              <Card className="ring-border/60">
                <CardHeader>
                  <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Activity className="size-5" />
                  </span>
                  <CardTitle className="mt-3 text-2xl">{data.stats.bpChecksToday}</CardTitle>
                  <CardDescription>BP Checks Today</CardDescription>
                </CardHeader>
              </Card>

              <Link to="/dashboard/inventory">
                <Card
                  className={
                    data.stats.reorderCount > 0
                      ? "ring-destructive/30 bg-destructive/5 transition-colors hover:bg-destructive/10"
                      : "ring-border/60 transition-colors hover:bg-muted/40"
                  }
                >
                  <CardHeader>
                    <span
                      className={
                        data.stats.reorderCount > 0
                          ? "flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive"
                          : "flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary"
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

            {(data.reorderItems.length > 0 || data.recentBpAlerts.length > 0) && (
              <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
                {data.reorderItems.length > 0 && (
                  <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <TriangleAlert className="size-4.5 shrink-0 text-destructive" />
                        <p className="font-heading text-sm font-semibold text-foreground">
                          Medicines to reorder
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
                      {data.reorderItems.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between text-sm text-muted-foreground"
                        >
                          <span className="text-foreground">{item.name}</span>
                          <span>
                            {item.daysRemaining === 0
                              ? "Out of supply"
                              : `~${item.daysRemaining} day${item.daysRemaining === 1 ? "" : "s"} left`}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {data.recentBpAlerts.length > 0 && (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <HeartPulse className="size-4.5 shrink-0 text-amber-600 dark:text-amber-400" />
                        <p className="font-heading text-sm font-semibold text-foreground">
                          Elevated BP readings
                        </p>
                      </div>
                      <Link
                        to="/dashboard/bp-monitoring"
                        className="text-xs font-medium text-primary hover:underline"
                      >
                        View all
                      </Link>
                    </div>
                    <ul className="mt-3 space-y-1.5">
                      {data.recentBpAlerts.map((alert) => {
                        const category = getBpCategory(alert.systolic, alert.diastolic)
                        return (
                          <li key={alert.id} className="flex items-center justify-between text-sm">
                            <span className="text-foreground">{alert.employeeName}</span>
                            <span className="flex items-center gap-2 text-muted-foreground">
                              {alert.systolic}/{alert.diastolic}
                              <Badge className={category.className}>{category.label}</Badge>
                            </span>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
              <Card className="ring-border/60 lg:col-span-2">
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

              <Card className="ring-border/60 lg:col-span-2">
                <CardHeader>
                  <CardTitle className="text-base">Medicines Running Low</CardTitle>
                  <CardDescription>
                    Lowest stock on hand — <span className="text-rose-600">red</span> bars need reordering soon.
                  </CardDescription>
                </CardHeader>
                <div className="h-64 px-(--card-spacing)">
                  <MedicineStockChart {...buildMedicineStock(medicines)} />
                </div>
              </Card>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-heading text-lg font-semibold text-foreground">
                  Recent Visitations
                </h3>
                <Link
                  to="/dashboard/employee-visitation"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  View all
                </Link>
              </div>

              {data.recentVisitations.length === 0 ? (
                <div className="mt-3 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-16 text-center">
                  <p className="text-sm text-muted-foreground">No visitation records yet.</p>
                </div>
              ) : (
                <div className="mt-3 overflow-x-auto rounded-xl border border-border/60 bg-background">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Patient Name</TableHead>
                        <TableHead>Department</TableHead>
                        <TableHead>Medicine</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.recentVisitations.map((visitation) => (
                        <TableRow key={visitation.id}>
                          <TableCell className="whitespace-nowrap">
                            {formatDate(visitation.date)}
                          </TableCell>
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
                          <TableCell>{visitation.medicineName ?? "—"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </>
        )
      )}
    </div>
  )
}
