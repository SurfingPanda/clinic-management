import { clearToken, getToken } from "@/lib/auth"
import { API_URL } from "@/lib/config"

export { API_URL }

export function authHeaders(): HeadersInit {
  const token = getToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export async function parseJsonError(response: Response): Promise<string> {
  if (response.status === 401) {
    clearToken()
    return "Your session has expired. Please log in again."
  }

  if (response.status === 403) {
    const body = await response.json().catch(() => null)
    const message: string = body?.message ?? "You do not have permission to access this resource."
    clearToken()
    return message
  }

  try {
    const body = await response.json()
    return body?.message ?? "Something went wrong. Please try again."
  } catch {
    return "Something went wrong. Please try again."
  }
}
