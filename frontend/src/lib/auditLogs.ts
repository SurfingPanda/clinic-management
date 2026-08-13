import { API_URL, authHeaders, parseJsonError } from "@/lib/api"

export type AuditLogAction = "created" | "updated" | "deleted" | "dispensed" | "restocked"

export type AuditLogModule =
  | "Employee"
  | "Visitation"
  | "Consultation"
  | "BloodPressureRecord"
  | "IncidentReport"
  | "Absence"
  | "Medicine"
  | "CalendarEvent"

export interface AuditLogRecord {
  id: number
  createdAt: string
  userName: string
  action: AuditLogAction
  module: AuditLogModule
  subjectId: number | null
  description: string
}

export async function getAuditLogs(): Promise<AuditLogRecord[]> {
  const response = await fetch(`${API_URL}/audit-logs`, {
    headers: { Accept: "application/json", ...authHeaders() },
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  const body = await response.json()
  return body.data as AuditLogRecord[]
}
