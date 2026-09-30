import { API_URL } from "@/lib/config"

const TOKEN_KEY = "wellcare_token"
const USER_KEY = "wellcare_user"
const EXPIRY_KEY = "wellcare_token_expires_at"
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
  profile_photo_url: string | null
}

function normalizeUser(user: AuthUser): AuthUser {
  if (!user.profile_photo_url) return { ...user, profile_photo_url: null }

  try {
    const apiOrigin = new URL(API_URL, window.location.origin).origin
    const photoUrl = new URL(user.profile_photo_url, apiOrigin)

    // Profile photos are served by Laravel, so always use the same origin as
    // the configured API. This also repairs older cached localhost URLs.
    return {
      ...user,
      profile_photo_url: `${apiOrigin}${photoUrl.pathname}${photoUrl.search}`,
    }
  } catch {
    return user
  }
}

async function parseJsonError(response: Response) {
  try {
    const body = await response.json()
    return body?.message ?? "Something went wrong. Please try again."
  } catch {
    return "Something went wrong. Please try again."
  }
}

async function loginErrorMessage(response: Response): Promise<string> {
  if (response.status === 429) {
    const body = await response.json().catch(() => null)
    return body?.message ?? "Too many failed login attempts. Please wait a few minutes and try again."
  }

  if (response.status === 422) {
    const body = await response.json().catch(() => null)
    return body?.errors?.email?.[0] ?? body?.message ?? "The email or password is incorrect."
  }

  if (response.status >= 500) {
    return "The server ran into a problem. Please try again shortly."
  }

  return parseJsonError(response)
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

/**
 * Epoch milliseconds at which the current token stops being accepted by the
 * API, or null when no expiry was recorded (older sessions, or a missing value).
 */
export function getTokenExpiry(): number | null {
  const raw = localStorage.getItem(EXPIRY_KEY)
  if (!raw) return null
  const ms = Date.parse(raw)
  return Number.isNaN(ms) ? null : ms
}

export function isAuthenticated(): boolean {
  if (getToken() === null) return false

  const expiry = getTokenExpiry()
  if (expiry !== null && Date.now() >= expiry) {
    clearToken()
    return false
  }

  return true
}

export function getCurrentUser(): AuthUser | null {
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null
  try {
    return normalizeUser(JSON.parse(raw) as AuthUser)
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
  localStorage.removeItem(EXPIRY_KEY)
}

function storeUser(user: AuthUser): void {
  localStorage.setItem(USER_KEY, JSON.stringify(normalizeUser(user)))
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

export async function login(
  email: string,
  password: string,
  remember = true
): Promise<AuthUser> {
  let response: Response
  try {
    response = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ email, password, remember }),
    })
  } catch {
    throw new Error("Cannot reach the server. Check your connection or contact your administrator.")
  }

  if (!response.ok) {
    throw new Error(await loginErrorMessage(response))
  }

  const body = await response.json()
  localStorage.setItem(TOKEN_KEY, body.token)
  if (typeof body.expires_at === "string") {
    localStorage.setItem(EXPIRY_KEY, body.expires_at)
  } else {
    localStorage.removeItem(EXPIRY_KEY)
  }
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

export async function uploadProfilePhoto(photo: File): Promise<AuthUser> {
  const formData = new FormData()
  formData.append("photo", photo)

  const response = await fetch(`${API_URL}/me/photo`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
    body: formData,
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  const body = await response.json()
  const user = body.user as AuthUser
  storeUser(user)
  return user
}

export async function removeProfilePhoto(): Promise<AuthUser> {
  const response = await fetch(`${API_URL}/me/photo`, {
    method: "DELETE",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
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
