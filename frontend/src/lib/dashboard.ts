import { API_URL, authHeaders, parseJsonError } from "@/lib/api"

export interface DashboardStats {
  totalVisitations: number
  visitationsToday: number
  bpChecksToday: number
  reorderCount: number
}

export interface DashboardVisitation {
  id: number
  date: string
  patientName: string
  department: string
  medicineName: string | null
  employeeId: number | null
}

export interface DashboardReorderItem {
  id: number
  name: string
  unit: string
  stock: number
  daysRemaining: number | null
}

export interface DashboardBpAlert {
  id: number
  date: string
  employeeName: string
  department: string
  systolic: number
  diastolic: number
}

export interface DashboardData {
  stats: DashboardStats
  recentVisitations: DashboardVisitation[]
  reorderItems: DashboardReorderItem[]
  recentBpAlerts: DashboardBpAlert[]
}

export async function getDashboard(): Promise<DashboardData> {
  const response = await fetch(`${API_URL}/dashboard`, {
    headers: { Accept: "application/json", ...authHeaders() },
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  return response.json() as Promise<DashboardData>
}
