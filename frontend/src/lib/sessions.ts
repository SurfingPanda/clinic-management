import { API_URL, authHeaders, parseJsonError } from "@/lib/api"

export interface Session {
  id: number
  device: string
  ipAddress: string | null
  lastActiveAt: string
  createdAt: string
  isCurrent: boolean
}

export async function getSessions(): Promise<Session[]> {
  const response = await fetch(`${API_URL}/sessions`, {
    headers: { Accept: "application/json", ...authHeaders() },
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  const body = await response.json()
  return body.data as Session[]
}

export async function revokeSession(id: number): Promise<void> {
  const response = await fetch(`${API_URL}/sessions/${id}`, {
    method: "DELETE",
    headers: { Accept: "application/json", ...authHeaders() },
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }
}
