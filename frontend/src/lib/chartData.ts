import { getBpCategory, type BloodPressureRecord } from "@/lib/bloodPressure"
import type { VisitationRecord } from "@/lib/visitations"
import type { Medicine } from "@/lib/medicines"
import type { IncidentReport } from "@/lib/incidentReports"
import { ABSENCE_TYPE_LABELS, type Absence, type AbsenceType } from "@/lib/absences"
import { STATUS, SEQUENTIAL_BLUE, CATEGORICAL } from "@/lib/chartTheme"

// Fixed slot order — identity color per type never changes, regardless of
// which types are present or how many records each has.
const ABSENCE_TYPE_ORDER: AbsenceType[] = [
  "sick",
  "vacation",
  "emergency",
  "bereavement",
  "maternity_paternity",
  "unauthorized",
  "other",
]

export const ABSENCE_TYPE_COLORS: Record<AbsenceType, string> = Object.fromEntries(
  ABSENCE_TYPE_ORDER.map((type, slot) => [type, CATEGORICAL[slot]])
) as Record<AbsenceType, string>

export const BP_CATEGORY_ORDER = ["Normal", "Elevated", "High (Stage 1)", "High (Stage 2)", "Hypertensive Crisis"]
export const BP_CATEGORY_COLORS = [STATUS.good, STATUS.warning, STATUS.warning, STATUS.serious, STATUS.critical]

function toDateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function buildVisitationsTrend(visitations: VisitationRecord[], days: number) {
  const counts = new Map<string, number>()
  for (const visitation of visitations) {
    counts.set(visitation.date, (counts.get(visitation.date) ?? 0) + 1)
  }

  const labels: string[] = []
  const values: number[] = []
  const today = new Date()
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)
    labels.push(date.toLocaleDateString(undefined, { month: "short", day: "numeric" }))
    values.push(counts.get(toDateKey(date)) ?? 0)
  }
  return { labels, values }
}

export function buildBpCategoryCounts(records: BloodPressureRecord[]) {
  const counts = new Map<string, number>(BP_CATEGORY_ORDER.map((label) => [label, 0]))
  for (const record of records) {
    const { label } = getBpCategory(record.systolic, record.diastolic)
    counts.set(label, (counts.get(label) ?? 0) + 1)
  }
  return {
    labels: BP_CATEGORY_ORDER,
    values: BP_CATEGORY_ORDER.map((label) => counts.get(label) ?? 0),
    colors: BP_CATEGORY_COLORS,
  }
}

export function buildDepartmentVisits(visitations: VisitationRecord[], limit = 6) {
  const counts = new Map<string, number>()
  for (const visitation of visitations) {
    const department = visitation.department || "Unspecified"
    counts.set(department, (counts.get(department) ?? 0) + 1)
  }
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit)
  return { labels: sorted.map(([label]) => label), values: sorted.map(([, count]) => count) }
}

export function buildMedicineStock(medicines: Medicine[], limit = 8) {
  const sorted = [...medicines].sort((a, b) => a.stock - b.stock).slice(0, limit)
  return {
    labels: sorted.map((medicine) => medicine.name),
    values: sorted.map((medicine) => medicine.stock),
    colors: sorted.map((medicine) => (medicine.reorderSoon ? STATUS.critical : SEQUENTIAL_BLUE)),
  }
}

export function buildIncidentsTrend(reports: IncidentReport[], months: number) {
  const counts = new Map<string, number>()
  for (const report of reports) {
    const monthKey = report.accidentDate.slice(0, 7)
    counts.set(monthKey, (counts.get(monthKey) ?? 0) + 1)
  }

  const labels: string[] = []
  const values: number[] = []
  const today = new Date()
  for (let i = months - 1; i >= 0; i--) {
    const date = new Date(today.getFullYear(), today.getMonth() - i, 1)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
    labels.push(date.toLocaleDateString(undefined, { month: "short", year: "2-digit" }))
    values.push(counts.get(key) ?? 0)
  }
  return { labels, values, colors: values.map(() => STATUS.critical) }
}

/**
 * Daily counts for every day of the given "YYYY-MM" month, so a bar/line
 * chart always spans the full month regardless of where the data falls.
 */
export function buildDailyTrendForMonth(dates: string[], monthKey: string) {
  const [year, month] = monthKey.split("-").map(Number)
  const daysInMonth = new Date(year, month, 0).getDate()

  const counts = new Map<string, number>()
  for (const date of dates) {
    counts.set(date, (counts.get(date) ?? 0) + 1)
  }

  const labels: string[] = []
  const values: number[] = []
  for (let day = 1; day <= daysInMonth; day++) {
    const key = `${monthKey}-${String(day).padStart(2, "0")}`
    labels.push(String(day))
    values.push(counts.get(key) ?? 0)
  }
  return { labels, values }
}

export function formatMonthLabel(monthKey: string) {
  const [year, month] = monthKey.split("-").map(Number)
  return new Date(year, month - 1, 1).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  })
}

export function buildAbsenceTypeBreakdown(records: Absence[]) {
  const counts = new Map<AbsenceType, number>()
  for (const record of records) {
    counts.set(record.type, (counts.get(record.type) ?? 0) + 1)
  }

  const total = records.length

  return {
    total,
    segments: ABSENCE_TYPE_ORDER.map((type) => ({
      type,
      label: ABSENCE_TYPE_LABELS[type],
      count: counts.get(type) ?? 0,
      color: ABSENCE_TYPE_COLORS[type],
    }))
      .filter((segment) => segment.count > 0)
      .map((segment) => ({
        ...segment,
        percent: total > 0 ? (segment.count / total) * 100 : 0,
      })),
  }
}

export function buildBodyPartCounts(reports: IncidentReport[], limit = 6) {
  const counts = new Map<string, number>()
  for (const report of reports) {
    const part = report.affectedBodyPart || "Unspecified"
    counts.set(part, (counts.get(part) ?? 0) + 1)
  }
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit)
  return { labels: sorted.map(([label]) => label), values: sorted.map(([, count]) => count) }
}
