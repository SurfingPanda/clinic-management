import { API_URL, authHeaders, parseJsonError } from "@/lib/api"
import type { AbsenceType, AbsenceStatus } from "@/lib/absences"

export interface Employee {
  id: number
  name: string
  department: string
  visitCount: number
  lastVisitDate: string | null
}

export interface EmployeeVisitationMedicineEntry {
  medicineId: number
  medicineName: string | null
  quantity: number
}

export interface EmployeeVisitationEntry {
  id: number
  date: string
  time: string
  complaint: string
  assessment: string
  remarks: string
  medicines: EmployeeVisitationMedicineEntry[]
}

export interface EmployeeBpEntry {
  id: number
  date: string
  systolic: number
  diastolic: number
}

export interface EmployeeIncidentEntry {
  id: number
  date: string
  time: string
  affectedBodyPart: string
  natureOfInjury: string
  location: string
  description: string
  treatmentPerformed: string
  nurseName: string
}

export interface EmployeeConsultationEntry {
  id: number
  date: string
  time: string
  chiefComplaint: string
  history: string
  diagnosis: string
  treatmentPlan: string
  followUpDate: string | null
  nurseName: string
}

export interface EmployeeAbsenceEntry {
  id: number
  date: string
  dateTo: string
  type: AbsenceType
  reason: string
  status: AbsenceStatus
  documentedBy: string
}

export interface EmployeeDetail {
  employee: {
    id: number
    name: string
    department: string
  }
  visitations: EmployeeVisitationEntry[]
  bpRecords: EmployeeBpEntry[]
  incidentReports: EmployeeIncidentEntry[]
  consultations: EmployeeConsultationEntry[]
  absences: EmployeeAbsenceEntry[]
}

export async function getEmployees(): Promise<Employee[]> {
  const response = await fetch(`${API_URL}/employees`, {
    headers: { Accept: "application/json", ...authHeaders() },
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  const body = await response.json()
  return body.data as Employee[]
}

export async function getEmployee(id: number): Promise<EmployeeDetail> {
  const response = await fetch(`${API_URL}/employees/${id}`, {
    headers: { Accept: "application/json", ...authHeaders() },
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  return response.json() as Promise<EmployeeDetail>
}
