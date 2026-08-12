import { API_URL, authHeaders, parseJsonError } from "@/lib/api"

export type AbsenceType =
  | "sick"
  | "vacation"
  | "emergency"
  | "bereavement"
  | "maternity_paternity"
  | "unauthorized"
  | "other"

export const ABSENCE_TYPE_LABELS: Record<AbsenceType, string> = {
  sick: "Sick Leave",
  vacation: "Vacation Leave",
  emergency: "Emergency Leave",
  bereavement: "Bereavement Leave",
  maternity_paternity: "Maternity/Paternity Leave",
  unauthorized: "Unauthorized Absence",
  other: "Other",
}

export type AbsenceStatus = "pending" | "approved" | "denied"

export const ABSENCE_STATUS_LABELS: Record<AbsenceStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  denied: "Denied",
}

export const ABSENCE_STATUS_BADGE_CLASS: Record<AbsenceStatus, string> = {
  approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-400",
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-400",
  denied: "bg-destructive/10 text-destructive",
}

export interface Absence {
  id: number
  employeeId: number | null
  employeeName: string
  department: string
  dateFrom: string
  dateTo: string
  type: AbsenceType
  reason: string
  status: AbsenceStatus
  documentedBy: string
}

export type AbsenceInput = Omit<Absence, "id" | "employeeId">

export async function getAbsences(): Promise<Absence[]> {
  const response = await fetch(`${API_URL}/absences`, {
    headers: { Accept: "application/json", ...authHeaders() },
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  const body = await response.json()
  return body.data as Absence[]
}

export async function addAbsence(input: AbsenceInput): Promise<Absence> {
  const response = await fetch(`${API_URL}/absences`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify(input),
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  const body = await response.json()
  return body.data as Absence
}

export async function updateAbsenceStatus(id: number, status: AbsenceStatus): Promise<Absence> {
  const response = await fetch(`${API_URL}/absences/${id}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify({ status }),
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  const body = await response.json()
  return body.data as Absence
}

export async function updateAbsence(id: number, input: AbsenceInput): Promise<Absence> {
  const response = await fetch(`${API_URL}/absences/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify(input),
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  const body = await response.json()
  return body.data as Absence
}
