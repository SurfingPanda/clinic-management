import { API_URL, authHeaders, parseJsonError } from "@/lib/api"

export type CalendarEventType = "event" | "appointment" | "visitation"

export const CALENDAR_EVENT_TYPE_LABELS: Record<CalendarEventType, string> = {
  event: "Event",
  appointment: "Appointment",
  visitation: "Visitation",
}

export interface CalendarEvent {
  id: number
  title: string
  type: CalendarEventType
  date: string
  time: string | null
  employeeName: string | null
  department: string | null
  notes: string | null
  createdBy: string
}

export type CalendarEventInput = Omit<CalendarEvent, "id">

export async function getCalendarEvents(): Promise<CalendarEvent[]> {
  const response = await fetch(`${API_URL}/calendar-events`, {
    headers: { Accept: "application/json", ...authHeaders() },
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  const body = await response.json()
  return body.data as CalendarEvent[]
}

export async function addCalendarEvent(input: CalendarEventInput): Promise<CalendarEvent> {
  const response = await fetch(`${API_URL}/calendar-events`, {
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
  return body.data as CalendarEvent
}

export async function updateCalendarEvent(
  id: number,
  input: CalendarEventInput
): Promise<CalendarEvent> {
  const response = await fetch(`${API_URL}/calendar-events/${id}`, {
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
  return body.data as CalendarEvent
}

export async function deleteCalendarEvent(id: number): Promise<void> {
  const response = await fetch(`${API_URL}/calendar-events/${id}`, {
    method: "DELETE",
    headers: { Accept: "application/json", ...authHeaders() },
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }
}
