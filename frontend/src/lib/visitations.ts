import { API_URL, authHeaders, parseJsonError } from "@/lib/api"

export interface VisitationMedicineEntry {
  medicineId: number
  medicineName: string | null
  quantity: number
}

export interface VisitationRecord {
  id: number
  date: string
  time: string
  patientName: string
  department: string
  complaint: string
  assessment: string
  remarks: string
  medicines: VisitationMedicineEntry[]
  employeeId: number | null
}

export interface VisitationInput {
  date: string
  time: string
  patientName: string
  department: string
  complaint: string
  assessment: string
  remarks: string
  medicines: { medicineId: number; quantity: number }[]
}

export async function getVisitations(): Promise<VisitationRecord[]> {
  const response = await fetch(`${API_URL}/visitations`, {
    headers: { Accept: "application/json", ...authHeaders() },
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  const body = await response.json()
  return body.data as VisitationRecord[]
}

export async function addVisitation(input: VisitationInput): Promise<VisitationRecord> {
  const response = await fetch(`${API_URL}/visitations`, {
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
  return body.data as VisitationRecord
}

export async function updateVisitation(
  id: number,
  input: VisitationInput
): Promise<VisitationRecord> {
  const response = await fetch(`${API_URL}/visitations/${id}`, {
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
  return body.data as VisitationRecord
}
