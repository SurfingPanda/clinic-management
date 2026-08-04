const API_URL = import.meta.env.VITE_API_URL
const TOKEN_KEY = "wellcare_token"
const USER_KEY = "wellcare_user"
const USER_UPDATED_EVENT = "clinicportal:user-updated"

export type UserRole = "admin" | "staff"

export function roleLabel(role: UserRole): string {
  return role === "admin" ? "Admin" : "Nurse"
}

export interface AuthUser {
  id: number
  name: string
  email: string
  role: UserRole
}

async function parseJsonError(response: Response) {
  try {
    const body = await response.json()
    return body?.message ?? "Something went wrong. Please try again."
  } catch {
    return "Something went wrong. Please try again."
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function isAuthenticated(): boolean {
  return getToken() !== null
}

export function getCurrentUser(): AuthUser | null {
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}

export function isAdmin(): boolean {
  return getCurrentUser()?.role === "admin"
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

function storeUser(user: AuthUser): void {
  localStorage.setItem(USER_KEY, JSON.stringify(user))
  window.dispatchEvent(new Event(USER_UPDATED_EVENT))
}

/**
 * Subscribes to changes made to the cached current user (e.g. after a
 * profile edit) so components like the navbar can refresh without a reload.
 */
export function onCurrentUserChange(callback: () => void): () => void {
  window.addEventListener(USER_UPDATED_EVENT, callback)
  return () => window.removeEventListener(USER_UPDATED_EVENT, callback)
}

export async function login(email: string, password: string): Promise<AuthUser> {
  const response = await fetch(`${API_URL}/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ email, password }),
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  const body = await response.json()
  localStorage.setItem(TOKEN_KEY, body.token)
  storeUser(body.user as AuthUser)
  return body.user as AuthUser
}

export async function updateProfile(name: string, email: string): Promise<AuthUser> {
  const response = await fetch(`${API_URL}/me`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify({ name, email }),
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  const body = await response.json()
  const user = body.user as AuthUser
  storeUser(user)
  return user
}

export async function updatePassword(currentPassword: string, password: string): Promise<void> {
  const response = await fetch(`${API_URL}/me/password`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify({ currentPassword, password }),
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }
}

export async function logout(): Promise<void> {
  const token = getToken()
  clearToken()

  if (!token) return

  try {
    await fetch(`${API_URL}/logout`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    })
  } catch {
    // Token is already cleared locally; a failed revoke call is not actionable here.
  }
}
