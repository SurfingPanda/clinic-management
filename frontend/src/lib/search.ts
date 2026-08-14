import { API_URL, authHeaders, parseJsonError } from "@/lib/api"

export interface SearchEmployeeResult {
  id: number
  name: string
  department: string
}

export interface SearchMedicineResult {
  id: number
  name: string
  stock: number
  unit: string
}

export interface SearchCalendarEventResult {
  id: number
  title: string
  date: string
  type: string
}

export interface SearchResults {
  employees: SearchEmployeeResult[]
  medicines: SearchMedicineResult[]
  calendarEvents: SearchCalendarEventResult[]
}

export async function searchAll(query: string): Promise<SearchResults> {
  const response = await fetch(`${API_URL}/search?q=${encodeURIComponent(query)}`, {
    headers: { Accept: "application/json", ...authHeaders() },
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  return response.json() as Promise<SearchResults>
}
