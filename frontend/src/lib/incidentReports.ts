import { API_URL, authHeaders, parseJsonError } from "@/lib/api"

export type Gender = "male" | "female" | "other"

export interface IncidentReport {
  id: number
  employeeId: number | null
  employeeName: string
  age: number
  gender: Gender
  affectedBodyPart: string
  natureOfInjury: string
  accidentDate: string
  accidentTime: string
  location: string
  description: string
  treatmentPerformed: string
  nurseName: string
  nurseSignature: string
}

export type IncidentReportInput = Omit<IncidentReport, "id" | "employeeId">

export async function getIncidentReports(): Promise<IncidentReport[]> {
  const response = await fetch(`${API_URL}/incident-reports`, {
    headers: { Accept: "application/json", ...authHeaders() },
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  const body = await response.json()
  return body.data as IncidentReport[]
}

export async function addIncidentReport(input: IncidentReportInput): Promise<IncidentReport> {
  const response = await fetch(`${API_URL}/incident-reports`, {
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
  return body.data as IncidentReport
}

export async function updateIncidentReport(
  id: number,
  input: IncidentReportInput
): Promise<IncidentReport> {
  const response = await fetch(`${API_URL}/incident-reports/${id}`, {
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
  return body.data as IncidentReport
}
