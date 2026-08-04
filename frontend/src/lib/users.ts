import { API_URL, authHeaders, parseJsonError } from "@/lib/api"
import type { UserRole } from "@/lib/auth"

export interface ManagedUser {
  id: number
  name: string
  email: string
  role: UserRole
  isActive: boolean
  createdAt: string
}

export interface NewUserInput {
  name: string
  email: string
  password: string
  role: UserRole
}

export async function getUsers(): Promise<ManagedUser[]> {
  const response = await fetch(`${API_URL}/users`, {
    headers: { Accept: "application/json", ...authHeaders() },
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  const body = await response.json()
  return body.data as ManagedUser[]
}

export async function addUser(input: NewUserInput): Promise<ManagedUser> {
  const response = await fetch(`${API_URL}/users`, {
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
  return body.data as ManagedUser
}

export async function resetUserPassword(id: number, password: string): Promise<ManagedUser> {
  const response = await fetch(`${API_URL}/users/${id}/password`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify({ password }),
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  const body = await response.json()
  return body.data as ManagedUser
}

export async function setUserActive(id: number, isActive: boolean): Promise<ManagedUser> {
  const response = await fetch(`${API_URL}/users/${id}/status`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify({ isActive }),
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  const body = await response.json()
  return body.data as ManagedUser
}
