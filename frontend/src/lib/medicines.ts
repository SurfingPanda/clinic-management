import { API_URL, authHeaders, parseJsonError } from "@/lib/api"

export const LOW_STOCK_THRESHOLD = 10

export type MedicineStatus = "active" | "inactive"

export interface MedicineBatch {
  id: number
  quantityReceived: number
  quantityRemaining: number
  expiryDate: string | null
  receivedAt: string
  isExpired: boolean
}

export interface Medicine {
  batches: MedicineBatch[]
  /** Units in expired batches (still counted in `stock`, but can't be dispensed). */
  expiredQuantity: number
  id: number
  name: string
  unit: string
  stock: number
  expiryDate: string | null
  isExpired: boolean
  isExpiringSoon: boolean
  status: MedicineStatus
  avgDailyUsage: number | null
  daysRemaining: number | null
  reorderSoon: boolean
  updatedAt: string
}

export interface MedicineInput {
  name: string
  unit: string
  stock: number
  expiryDate: string | null
  status: MedicineStatus
}

export async function getMedicines(): Promise<Medicine[]> {
  const response = await fetch(`${API_URL}/medicines`, {
    headers: { Accept: "application/json", ...authHeaders() },
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  const body = await response.json()
  return body.data as Medicine[]
}

export async function addMedicine(input: MedicineInput): Promise<Medicine> {
  const response = await fetch(`${API_URL}/medicines`, {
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
  return body.data as Medicine
}

export async function updateMedicine(id: number, input: MedicineInput): Promise<Medicine> {
  const response = await fetch(`${API_URL}/medicines/${id}`, {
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
  return body.data as Medicine
}

export async function restockMedicine(
  id: number,
  quantity: number,
  expiryDate: string | null
): Promise<Medicine> {
  const response = await fetch(`${API_URL}/medicines/${id}/restock`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify({ quantity, expiryDate }),
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  const body = await response.json()
  return body.data as Medicine
}

export async function deleteMedicine(id: number): Promise<void> {
  const response = await fetch(`${API_URL}/medicines/${id}`, {
    method: "DELETE",
    headers: { Accept: "application/json", ...authHeaders() },
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }
}
