import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import {
  ChevronRight,
  TriangleAlert,
  X,
  MessageCircle,
  ClipboardCheck,
  FileText,
  Pill,
  MapPin,
  HeartPulse,
  Stethoscope,
  UserRound,
  History,
  ClipboardList,
  CalendarClock,
  CalendarX,
  type LucideIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { getEmployee, type EmployeeDetail as EmployeeDetailData } from "@/lib/employees"
import { getBpCategory } from "@/lib/bloodPressure"
import { ABSENCE_TYPE_LABELS, ABSENCE_STATUS_LABELS, ABSENCE_STATUS_BADGE_CLASS } from "@/lib/absences"

const PAGE_SIZE = 8

function formatDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

function formatTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number)
  const period = hours >= 12 ? "PM" : "AM"
  const hour12 = hours % 12 === 0 ? 12 : hours % 12
  return `${hour12}:${String(minutes).padStart(2, "0")} ${period}`
}

function daysSince(date: string) {
  const diff = Date.now() - new Date(`${date}T00:00:00`).getTime()
  return Math.max(0, Math.floor(diff / 86_400_000))
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again."
}

type Tab = "visitation" | "consultation" | "bp" | "incident" | "absence"

const TAB_CONFIG: Record<
  Tab,
  {
    label: string
    icon: LucideIcon
    textClass: string
    iconChipClass: string
    dotClass: string
    accentClass: string
    badgeClass: string
  }
> = {
  visitation: {
    label: "Visitations",
    icon: ClipboardList,
    textClass: "text-primary",
    iconChipClass: "bg-primary/10 text-primary",
    dotClass: "border-primary",
    accentClass: "border-l-primary",
    badgeClass: "bg-primary/10 text-primary",
  },
  consultation: {
    label: "Consultations",
    icon: Stethoscope,
    textClass: "text-violet-600 dark:text-violet-400",
    iconChipClass: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
    dotClass: "border-violet-500",
    accentClass: "border-l-violet-500",
    badgeClass: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  },
  bp: {
    label: "BP Checks",
    icon: HeartPulse,
    textClass: "text-rose-600 dark:text-rose-400",
    iconChipClass: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
    dotClass: "border-rose-500",
    accentClass: "border-l-rose-500",
    badgeClass: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  },
  incident: {
    label: "Incident Reports",
    icon: TriangleAlert,
    textClass: "text-destructive",
    iconChipClass: "bg-destructive/10 text-destructive",
    dotClass: "border-destructive",
    accentClass: "border-l-destructive",
    badgeClass: "bg-destructive/10 text-destructive",
  },
  absence: {
    label: "Absences",
    icon: CalendarX,
    textClass: "text-amber-600 dark:text-amber-400",
    iconChipClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    dotClass: "border-amber-500",
    accentClass: "border-l-amber-500",
    badgeClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
}

const TAB_ORDER: Tab[] = ["visitation", "consultation", "bp", "incident", "absence"]

export default function EmployeeDetail() {
  const { id } = useParams<{ id: string }>()
  const [data, setData] = useState<EmployeeDetailData | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")

  const [tab, setTab] = useState<Tab>("visitation")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const hasFilters = dateFrom !== "" || dateTo !== ""

  function clearFilters() {
    setDateFrom("")
    setDateTo("")
  }

  function load() {
    if (!id) return
    setLoading(true)
    setLoadError("")
    getEmployee(Number(id))
      .then(setData)
      .catch((error: unknown) => setLoadError(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [id])

  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [tab, dateFrom, dateTo])

  const visitations = data
    ? [...data.visitations].sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time))
    : []
  const consultations = data
    ? [...data.consultations].sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time))
    : []
  const bpRecords = data ? [...data.bpRecords].sort((a, b) => b.date.localeCompare(a.date)) : []
  const incidentReports = data
    ? [...data.incidentReports].sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time))
    : []
  const absences = data ? [...data.absences].sort((a, b) => b.date.localeCompare(a.date)) : []
  const totalRecords =
    visitations.length + consultations.length + bpRecords.length + incidentReports.length

  const tabCounts: Record<Tab, number> = {
    visitation: visitations.length,
    consultation: consultations.length,
    bp: bpRecords.length,
    incident: incidentReports.length,
    absence: absences.length,
  }

  const lastVisitDate = [
    visitations[0]?.date,
    consultations[0]?.date,
    bpRecords[0]?.date,
    incidentReports[0]?.date,
  ]
    .filter((date): date is string => Boolean(date))
    .sort()
    .at(-1)

  const activeList =
    tab === "visitation"
      ? visitations
      : tab === "consultation"
        ? consultations
        : tab === "bp"
          ? bpRecords
          : tab === "incident"
            ? incidentReports
            : absences
  const filteredList = activeList.filter((entry) => {
    if (dateFrom && entry.date < dateFrom) return false
    if (dateTo && entry.date > dateTo) return false
    return true
  })
  const visibleList = filteredList.slice(0, visibleCount)

  return (
    <div>
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link to="/dashboard/employees" className="hover:text-foreground">
          Employees
        </Link>
        {data && (
          <>
            <ChevronRight className="size-3.5" />
            <span className="text-foreground">{data.employee.name}</span>
          </>
        )}
      </nav>

      {loading ? (
        <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-24 text-center">
          <p className="text-sm text-muted-foreground">Loading employee…</p>
        </div>
      ) : loadError ? (
        <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-destructive/30 bg-destructive/5 py-24 text-center">
          <TriangleAlert className="size-6 text-destructive" />
          <p className="mt-3 font-heading text-lg font-semibold text-foreground">
            Couldn't load employee
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{loadError}</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={load}>
            Try again
          </Button>
        </div>
      ) : (
        data && (
          <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <div className="overflow-hidden rounded-xl border border-border/60 bg-background shadow-sm">
                <div className="flex items-center gap-4 bg-muted/25 p-5">
                  <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-violet-600 font-heading text-lg font-semibold text-white shadow-sm ring-4 ring-background">
                    {initials(data.employee.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-heading text-xl font-semibold tracking-tight text-foreground">
                      {data.employee.name}
                    </p>
                    <Badge variant="secondary" className="mt-1.5">
                      {data.employee.department || "No department"}
                    </Badge>
                  </div>
                </div>

                <div className="grid grid-cols-2 divide-x divide-border/60 border-t border-border/60">
                  <div className="p-4">
                    <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      Total Visits
                    </p>
                    <p className="mt-1 font-heading text-xl font-semibold text-foreground">
                      {totalRecords}
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      Last Visit
                    </p>
                    <p className="mt-1 font-heading text-xl font-semibold text-foreground">
                      {lastVisitDate ? formatDate(lastVisitDate) : "—"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-1 rounded-xl border border-border/60 bg-muted/25 p-1.5">
                {TAB_ORDER.map((key) => {
                  const config = TAB_CONFIG[key]
                  const Icon = config.icon
                  const active = tab === key
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setTab(key)}
                      className={cn(
                        "flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-all",
                        active
                          ? cn("bg-background shadow-sm", config.textClass)
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Icon className="size-4" />
                      {config.label}
                      <span className={active ? "opacity-70" : "opacity-60"}>({tabCounts[key]})</span>
                    </button>
                  )
                })}
              </div>

              {activeList.length > 0 && (
                <div className="mt-4 flex flex-wrap items-end gap-3 rounded-lg border border-border/60 bg-muted/15 p-3">
                  <div className="flex flex-col gap-1.5">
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
                  <div className="flex flex-col gap-1.5">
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
              )}

              <div className="mt-4">
                {activeList.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-20 text-center">
                    <span
                      className={cn(
                        "flex size-10 items-center justify-center rounded-full",
                        TAB_CONFIG[tab].iconChipClass
                      )}
                    >
                      {(() => {
                        const Icon = TAB_CONFIG[tab].icon
                        return <Icon className="size-5" />
                      })()}
                    </span>
                    <p className="mt-3 font-heading text-base font-semibold text-foreground">
                      No {TAB_CONFIG[tab].label.toLowerCase()} yet
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Nothing logged for {data.employee.name} yet.
                    </p>
                  </div>
                ) : filteredList.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-20 text-center">
                    <p className="font-heading text-base font-semibold text-foreground">
                      No matches
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      No records in the selected date range.
                    </p>
                    <Button variant="outline" size="sm" className="mt-4" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col">
                      {visibleList.map((entry, index) => {
                        const Icon = TAB_CONFIG[tab].icon
                        return (
                        <div key={entry.id} className="flex gap-3">
                          <div className="flex flex-col items-center">
                            <span
                              className={cn(
                                "flex size-7 shrink-0 items-center justify-center rounded-full ring-4 ring-background",
                                TAB_CONFIG[tab].iconChipClass
                              )}
                            >
                              <Icon className="size-3.5" />
                            </span>
                            {index !== visibleList.length - 1 && (
                              <span className="w-px flex-1 bg-border" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1 pb-4">
                            <div
                              className={cn(
                                "rounded-xl border border-l-4 border-border/60 bg-background p-4 transition-shadow hover:shadow-sm",
                                TAB_CONFIG[tab].accentClass
                              )}
                            >
                              {tab === "visitation" ? (
                                <VisitationCard entry={entry as EmployeeDetailData["visitations"][number]} />
                              ) : tab === "consultation" ? (
                                <ConsultationCard
                                  entry={entry as EmployeeDetailData["consultations"][number]}
                                />
                              ) : tab === "bp" ? (
                                <BpCard entry={entry as EmployeeDetailData["bpRecords"][number]} />
                              ) : tab === "incident" ? (
                                <IncidentCard
                                  entry={entry as EmployeeDetailData["incidentReports"][number]}
                                />
                              ) : (
                                <AbsenceCard entry={entry as EmployeeDetailData["absences"][number]} />
                              )}
                            </div>
                          </div>
                        </div>
                        )
                      })}
                    </div>

                    {visibleCount < filteredList.length && (
                      <div className="mt-2 flex flex-col items-center gap-2">
                        <p className="text-xs text-muted-foreground">
                          Showing {visibleList.length} of {filteredList.length} records
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                        >
                          Load more
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <div className="rounded-xl border border-border/60 bg-background p-4 shadow-sm">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <History className="size-4.5" />
                  </span>
                  <h3 className="font-heading text-base font-semibold text-foreground">
                    Activity Overview
                  </h3>
                </div>

                <div className="mt-4 flex flex-col gap-1.5">
                  {TAB_ORDER.map((key) => {
                    const config = TAB_CONFIG[key]
                    const Icon = config.icon
                    const active = tab === key
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setTab(key)}
                        className={cn(
                          "flex items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors",
                          active
                            ? "border-border bg-muted/40"
                            : "border-transparent hover:bg-muted/30"
                        )}
                      >
                        <span className="flex items-center gap-2.5">
                          <span
                            className={cn(
                              "flex size-7 shrink-0 items-center justify-center rounded-md",
                              config.iconChipClass
                            )}
                          >
                            <Icon className="size-3.5" />
                          </span>
                          <span className="text-sm text-foreground">{config.label}</span>
                        </span>
                        <span className="font-heading text-base font-semibold text-foreground">
                          {tabCounts[key]}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {(() => {
                  const days = lastVisitDate ? daysSince(lastVisitDate) : null
                  const overdue = days !== null && days > 60
                  return (
                    <div
                      className={cn(
                        "mt-4 rounded-lg border p-4",
                        overdue
                          ? "border-amber-300 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10"
                          : "border-border/60 bg-muted/20"
                      )}
                    >
                      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        Days Since Last Visit
                      </p>
                      <p
                        className={cn(
                          "mt-1 font-heading text-2xl font-semibold",
                          overdue ? "text-amber-700 dark:text-amber-400" : "text-foreground"
                        )}
                      >
                        {days !== null ? `${days} days` : "—"}
                      </p>
                      {overdue && (
                        <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                          Overdue for a routine check-in.
                        </p>
                      )}
                    </div>
                  )
                })()}
              </div>
            </div>
          </div>
        )
      )}
    </div>
  )
}

function VisitationCard({ entry }: { entry: EmployeeDetailData["visitations"][number] }) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge className={TAB_CONFIG.visitation.badgeClass}>Visitation</Badge>
        <span className="text-sm text-muted-foreground">
          {formatDate(entry.date)} · {formatTime(entry.time)}
        </span>
      </div>

      <div className="mt-3 space-y-1.5 text-sm">
        <div className="flex gap-2">
          <MessageCircle className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p>
            <span className="font-medium text-foreground">Complaint: </span>
            <span className="text-muted-foreground">{entry.complaint}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <ClipboardCheck className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p>
            <span className="font-medium text-foreground">Assessment: </span>
            <span className="text-muted-foreground">{entry.assessment}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <FileText className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p>
            <span className="font-medium text-foreground">Remarks: </span>
            <span className="text-muted-foreground">{entry.remarks}</span>
          </p>
        </div>
        {entry.medicines.length > 0 && (
          <div className="flex gap-2">
            <Pill className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <p>
              <span className="font-medium text-foreground">Medicine given: </span>
              <span className="text-muted-foreground">
                {entry.medicines
                  .map((line) => `${line.medicineName ?? "Unknown"}${line.quantity ? ` ×${line.quantity}` : ""}`)
                  .join(", ")}
              </span>
            </p>
          </div>
        )}
      </div>
    </>
  )
}

function ConsultationCard({ entry }: { entry: EmployeeDetailData["consultations"][number] }) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge className={TAB_CONFIG.consultation.badgeClass}>Consultation</Badge>
        <span className="text-sm text-muted-foreground">
          {formatDate(entry.date)} · {formatTime(entry.time)}
        </span>
      </div>

      <div className="mt-3 space-y-1.5 text-sm">
        <div className="flex gap-2">
          <MessageCircle className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p>
            <span className="font-medium text-foreground">Chief complaint: </span>
            <span className="text-muted-foreground">{entry.chiefComplaint}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <History className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p>
            <span className="font-medium text-foreground">History: </span>
            <span className="text-muted-foreground">{entry.history}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <ClipboardList className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p>
            <span className="font-medium text-foreground">Diagnosis: </span>
            <span className="text-muted-foreground">{entry.diagnosis}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <ClipboardCheck className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p>
            <span className="font-medium text-foreground">Treatment plan: </span>
            <span className="text-muted-foreground">{entry.treatmentPlan}</span>
          </p>
        </div>
        {entry.followUpDate && (
          <div className="flex gap-2">
            <CalendarClock className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <p>
              <span className="font-medium text-foreground">Follow-up: </span>
              <span className="text-muted-foreground">{formatDate(entry.followUpDate)}</span>
            </p>
          </div>
        )}
        <div className="flex gap-2">
          <UserRound className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p>
            <span className="font-medium text-foreground">Attending: </span>
            <span className="text-muted-foreground">{entry.nurseName}</span>
          </p>
        </div>
      </div>
    </>
  )
}

function BpCard({ entry }: { entry: EmployeeDetailData["bpRecords"][number] }) {
  const category = getBpCategory(entry.systolic, entry.diastolic)
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge className={TAB_CONFIG.bp.badgeClass}>BP Check</Badge>
        <span className="text-sm text-muted-foreground">{formatDate(entry.date)}</span>
      </div>
      <div className="mt-3 flex items-center gap-2 text-sm">
        <span className="font-medium text-foreground">
          {entry.systolic}/{entry.diastolic} mmHg
        </span>
        <Badge className={category.className}>{category.label}</Badge>
      </div>
    </>
  )
}

function IncidentCard({ entry }: { entry: EmployeeDetailData["incidentReports"][number] }) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge className={TAB_CONFIG.incident.badgeClass}>Incident</Badge>
        <span className="text-sm text-muted-foreground">
          {formatDate(entry.date)} · {formatTime(entry.time)}
        </span>
      </div>

      <div className="mt-3 space-y-1.5 text-sm">
        <div className="flex gap-2">
          <HeartPulse className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p>
            <span className="font-medium text-foreground">Injury: </span>
            <span className="text-muted-foreground">
              {entry.natureOfInjury} ({entry.affectedBodyPart})
            </span>
          </p>
        </div>
        <div className="flex gap-2">
          <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p>
            <span className="font-medium text-foreground">Location: </span>
            <span className="text-muted-foreground">{entry.location}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <FileText className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p>
            <span className="font-medium text-foreground">Description: </span>
            <span className="text-muted-foreground">{entry.description}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Stethoscope className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p>
            <span className="font-medium text-foreground">Treatment: </span>
            <span className="text-muted-foreground">{entry.treatmentPerformed}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <UserRound className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p>
            <span className="font-medium text-foreground">Attending nurse: </span>
            <span className="text-muted-foreground">{entry.nurseName}</span>
          </p>
        </div>
      </div>
    </>
  )
}

function AbsenceCard({ entry }: { entry: EmployeeDetailData["absences"][number] }) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge className={TAB_CONFIG.absence.badgeClass}>{ABSENCE_TYPE_LABELS[entry.type]}</Badge>
        <span className="text-sm text-muted-foreground">
          {entry.date === entry.dateTo
            ? formatDate(entry.date)
            : `${formatDate(entry.date)} – ${formatDate(entry.dateTo)}`}
        </span>
      </div>

      <div className="mt-3 space-y-1.5 text-sm">
        <div className="flex gap-2">
          <MessageCircle className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p>
            <span className="font-medium text-foreground">Reason: </span>
            <span className="text-muted-foreground">{entry.reason}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ClipboardCheck className="size-4 shrink-0 text-muted-foreground" />
          <span className="font-medium text-foreground">Status:</span>
          <Badge className={ABSENCE_STATUS_BADGE_CLASS[entry.status]}>
            {ABSENCE_STATUS_LABELS[entry.status]}
          </Badge>
        </div>
        <div className="flex gap-2">
          <UserRound className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p>
            <span className="font-medium text-foreground">Documented by: </span>
            <span className="text-muted-foreground">{entry.documentedBy}</span>
          </p>
        </div>
      </div>
    </>
  )
}
