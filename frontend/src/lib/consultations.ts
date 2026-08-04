import { API_URL, authHeaders, parseJsonError } from "@/lib/api"

export interface Consultation {
  id: number
  employeeId: number | null
  employeeName: string
  department: string
  date: string
  time: string
  chiefComplaint: string
  history: string
  diagnosis: string
  treatmentPlan: string
  followUpDate: string | null
  nurseName: string
}

export type ConsultationInput = Omit<Consultation, "id" | "employeeId">

export async function getConsultations(): Promise<Consultation[]> {
  const response = await fetch(`${API_URL}/consultations`, {
    headers: { Accept: "application/json", ...authHeaders() },
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  const body = await response.json()
  return body.data as Consultation[]
}

export async function addConsultation(input: ConsultationInput): Promise<Consultation> {
  const response = await fetch(`${API_URL}/consultations`, {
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
  return body.data as Consultation
}

export async function updateConsultation(
  id: number,
  input: ConsultationInput
): Promise<Consultation> {
  const response = await fetch(`${API_URL}/consultations/${id}`, {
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
  return body.data as Consultation
}
