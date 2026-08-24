import { useEffect, useMemo, useState, type FormEvent } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Pencil,
  Trash2,
  TriangleAlert,
  CalendarClock,
  CalendarDays,
  Clock,
  User,
  CalendarX2,
  FileText,
  Tag,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import { SectionLabel, FormSection } from "@/components/dashboard/form-kit"
import {
  getCalendarEvents,
  addCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
  CALENDAR_EVENT_TYPE_LABELS,
  type CalendarEvent,
  type CalendarEventInput,
  type CalendarEventType,
} from "@/lib/calendarEvents"
import { getCurrentUser } from "@/lib/auth"
import { getEmployees, type Employee } from "@/lib/employees"
import { cn } from "@/lib/utils"

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

const TYPE_OPTIONS = (Object.keys(CALENDAR_EVENT_TYPE_LABELS) as CalendarEventType[]).map((value) => ({
  value,
  label: CALENDAR_EVENT_TYPE_LABELS[value],
}))

const TYPE_STYLES: Record<CalendarEventType, { dot: string; chip: string; badge: string }> = {
  event: {
    dot: "bg-violet-500",
    chip: "bg-violet-100 text-violet-800 hover:bg-violet-200 dark:bg-violet-500/15 dark:text-violet-400 dark:hover:bg-violet-500/25",
    badge: "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-400",
  },
  appointment: {
    dot: "bg-blue-500",
    chip: "bg-blue-100 text-blue-800 hover:bg-blue-200 dark:bg-blue-500/15 dark:text-blue-400 dark:hover:bg-blue-500/25",
    badge: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-400",
  },
  visitation: {
    dot: "bg-emerald-500",
    chip: "bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:hover:bg-emerald-500/25",
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-400",
  },
}

type FormState = {
  title: string
  type: CalendarEventType
  date: string
  time: string
  employeeName: string
  department: string
  notes: string
}

const EMPTY_FORM: FormState = {
  title: "",
  type: "appointment",
  date: "",
  time: "",
  employeeName: "",
  department: "",
  notes: "",
}

function toDateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function buildMonthGrid(year: number, month: number) {
  const firstOfMonth = new Date(year, month, 1)
  const gridStart = new Date(year, month, 1 - firstOfMonth.getDay())
  return Array.from({ length: 42 }, (_, i) => {
    const date = new Date(gridStart)
    date.setDate(gridStart.getDate() + i)
    return date
  })
}

function formatTime(time: string | null) {
  if (!time) return ""
  const [hour, minute] = time.split(":").map(Number)
  const period = hour >= 12 ? "PM" : "AM"
  const hour12 = hour % 12 === 0 ? 12 : hour % 12
  return `${hour12}:${String(minute).padStart(2, "0")} ${period}`
}

function formatDateLong(dateKey: string) {
  return new Date(`${dateKey}T00:00:00`).toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  })
}

function formatDateShort(dateKey: string) {
  return new Date(`${dateKey}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again."
}

export default function CalendarPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")

  const today = new Date()
  const todayKey = toDateKey(today)
  const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1))

  const [open, setOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [formError, setFormError] = useState("")

  const [dayViewKey, setDayViewKey] = useState<string | null>(null)

  function loadEvents() {
    setLoading(true)
    setLoadError("")
    getCalendarEvents()
      .then(setEvents)
      .catch((error: unknown) => setLoadError(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadEvents()
    getEmployees()
      .then(setEmployees)
      .catch(() => {})
  }, [])

  useEffect(() => {
    const incomingDate = (location.state as { date?: string } | null)?.date
    if (incomingDate) {
      const jumpTo = new Date(`${incomingDate}T00:00:00`)
      setViewDate(new Date(jumpTo.getFullYear(), jumpTo.getMonth(), 1))
      setDayViewKey(incomingDate)
      navigate(location.pathname, { replace: true, state: {} })
    }
  }, [location.state])

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>()
    for (const event of events) {
      const list = map.get(event.date) ?? []
      list.push(event)
      map.set(event.date, list)
    }
    for (const list of map.values()) {
      list.sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""))
    }
    return map
  }, [events])

  const gridDays = useMemo(
    () => buildMonthGrid(viewDate.getFullYear(), viewDate.getMonth()),
    [viewDate]
  )

  const upcomingEvents = useMemo(
    () =>
      events
        .filter((event) => event.date >= todayKey)
        .sort((a, b) => (a.date === b.date ? (a.time ?? "").localeCompare(b.time ?? "") : a.date.localeCompare(b.date)))
        .slice(0, 8),
    [events, todayKey]
  )

  const monthLabel = viewDate.toLocaleDateString(undefined, { month: "long", year: "numeric" })

  function goToPrevMonth() {
    setViewDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
  }
  function goToNextMonth() {
    setViewDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
  }
  function goToToday() {
    setViewDate(new Date(today.getFullYear(), today.getMonth(), 1))
  }

  function updateField<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  function resetForm() {
    setForm(EMPTY_FORM)
    setEditingEvent(null)
    setFormError("")
  }

  function openAddDialog(dateKey: string) {
    setEditingEvent(null)
    setForm({ ...EMPTY_FORM, date: dateKey })
    setFormError("")
    setOpen(true)
  }

  function openEditDialog(event: CalendarEvent) {
    setEditingEvent(event)
    setForm({
      title: event.title,
      type: event.type,
      date: event.date,
      time: event.time ?? "",
      employeeName: event.employeeName ?? "",
      department: event.department ?? "",
      notes: event.notes ?? "",
    })
    setFormError("")
    setOpen(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError("")

    const payload: CalendarEventInput = {
      title: form.title,
      type: form.type,
      date: form.date,
      time: form.time || null,
      employeeName: form.employeeName.trim() || null,
      department: form.department.trim() || null,
      notes: form.notes.trim() || null,
      createdBy: editingEvent?.createdBy ?? getCurrentUser()?.name ?? "",
    }

    setSaving(true)
    try {
      if (editingEvent) {
        const updated = await updateCalendarEvent(editingEvent.id, payload)
        setEvents((prev) => prev.map((e) => (e.id === updated.id ? updated : e)))
      } else {
        const created = await addCalendarEvent(payload)
        setEvents((prev) => [created, ...prev])
      }
      resetForm()
      setOpen(false)
    } catch (error) {
      setFormError(getErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!editingEvent) return
    setDeleting(true)
    setFormError("")
    try {
      await deleteCalendarEvent(editingEvent.id)
      setEvents((prev) => prev.filter((e) => e.id !== editingEvent.id))
      resetForm()
      setOpen(false)
    } catch (error) {
      setFormError(getErrorMessage(error))
    } finally {
      setDeleting(false)
    }
  }

  const dayViewEvents = dayViewKey ? (eventsByDate.get(dayViewKey) ?? []) : []

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">Calendar</h2>
          <p className="mt-1 text-muted-foreground">
            Click any date to schedule an event, appointment, or visitation.
          </p>
        </div>
        <Button onClick={() => openAddDialog(todayKey)}>
          <Plus />
          Add Entry
        </Button>
      </div>

      {loading ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-24 text-center">
          <p className="text-sm text-muted-foreground">Loading calendar…</p>
        </div>
      ) : loadError ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-dashed border-destructive/30 bg-destructive/5 py-24 text-center">
          <TriangleAlert className="size-6 text-destructive" />
          <p className="mt-3 font-heading text-lg font-semibold text-foreground">Couldn't load calendar</p>
          <p className="mt-1 text-sm text-muted-foreground">{loadError}</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={loadEvents}>
            Try again
          </Button>
        </div>
      ) : (
        <div className="mt-6 grid min-h-0 flex-1 grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <div className="flex h-full min-h-0 flex-col rounded-xl border border-border/60 bg-background p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon-sm" aria-label="Previous month" onClick={goToPrevMonth}>
                <ChevronLeft className="size-4" />
              </Button>
              <h3 className="w-44 text-center font-heading text-base font-semibold text-foreground">
                {monthLabel}
              </h3>
              <Button variant="ghost" size="icon-sm" aria-label="Next month" onClick={goToNextMonth}>
                <ChevronRight className="size-4" />
              </Button>
              <Button variant="outline" size="sm" className="ml-2" onClick={goToToday}>
                Today
              </Button>
            </div>

            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              {TYPE_OPTIONS.map((option) => (
                <span key={option.value} className="flex items-center gap-1.5">
                  <span className={cn("size-2 rounded-full", TYPE_STYLES[option.value].dot)} />
                  {option.label}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-4 grid min-h-0 flex-1 grid-cols-7 grid-rows-[auto_repeat(6,1fr)] gap-px overflow-hidden rounded-lg border border-border/60 bg-border/60">
            {WEEKDAY_LABELS.map((label) => (
              <div
                key={label}
                className="bg-muted/40 py-2 text-center text-xs font-medium tracking-wide text-muted-foreground uppercase"
              >
                {label}
              </div>
            ))}

            {gridDays.map((day) => {
              const dateKey = toDateKey(day)
              const inCurrentMonth = day.getMonth() === viewDate.getMonth()
              const isToday = dateKey === todayKey
              const dayEvents = eventsByDate.get(dateKey) ?? []
              const visibleEvents = dayEvents.slice(0, 2)
              const overflowCount = dayEvents.length - visibleEvents.length

              return (
                <div
                  key={dateKey}
                  onClick={() => openAddDialog(dateKey)}
                  className={cn(
                    "flex min-h-14 cursor-pointer flex-col gap-1 overflow-hidden bg-background p-1.5 transition-colors hover:bg-muted/40",
                    !inCurrentMonth && "bg-muted/20 text-muted-foreground/50"
                  )}
                >
                  <span
                    className={cn(
                      "flex size-6 items-center justify-center rounded-full text-xs font-medium",
                      isToday && "bg-gradient-to-r from-blue-600 to-violet-600 text-white"
                    )}
                  >
                    {day.getDate()}
                  </span>

                  <div className="flex flex-col gap-1">
                    {visibleEvents.map((event) => (
                      <button
                        key={event.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          openEditDialog(event)
                        }}
                        className={cn(
                          "truncate rounded px-1.5 py-0.5 text-left text-[11px] font-medium transition-colors",
                          TYPE_STYLES[event.type].chip
                        )}
                        title={event.title}
                      >
                        {event.time && <span className="font-normal opacity-75">{formatTime(event.time)} </span>}
                        {event.title}
                      </button>
                    ))}
                    {overflowCount > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setDayViewKey(dateKey)
                        }}
                        className="truncate rounded px-1.5 py-0.5 text-left text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        +{overflowCount} more
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <aside className="self-start rounded-xl border border-border/60 bg-background p-4">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white">
              <CalendarClock className="size-4" />
            </span>
            <div className="min-w-0">
              <h3 className="font-heading text-base leading-tight font-semibold text-foreground">Upcoming</h3>
              <p className="text-xs text-muted-foreground">
                Next {upcomingEvents.length} scheduled entr{upcomingEvents.length === 1 ? "y" : "ies"}
              </p>
            </div>
          </div>

          {upcomingEvents.length === 0 ? (
            <div className="mt-4 flex flex-col items-center gap-2 rounded-lg border border-dashed border-border py-10 text-center">
              <span className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <CalendarX2 className="size-5" />
              </span>
              <p className="text-sm font-medium text-foreground">Nothing scheduled</p>
              <p className="px-4 text-xs text-muted-foreground">Click a date to add an event, appointment, or visitation.</p>
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-2">
              {upcomingEvents.map((event) => (
                <button
                  key={event.id}
                  type="button"
                  onClick={() => openEditDialog(event)}
                  className="group relative flex flex-col gap-1.5 overflow-hidden rounded-lg border border-border/60 bg-background py-2.5 pr-3 pl-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-border hover:shadow-md"
                >
                  <span className={cn("absolute inset-y-0 left-0 w-1", TYPE_STYLES[event.type].dot)} />

                  <div className="flex items-start justify-between gap-2">
                    <span className="truncate text-sm font-medium text-foreground">{event.title}</span>
                    <Badge className={cn("shrink-0", TYPE_STYLES[event.type].badge)}>
                      {CALENDAR_EVENT_TYPE_LABELS[event.type]}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="size-3" />
                      {event.date === todayKey ? "Today" : formatDateShort(event.date)}
                      {event.time && ` · ${formatTime(event.time)}`}
                    </span>
                    {event.employeeName && (
                      <span className="flex min-w-0 items-center gap-1">
                        <User className="size-3 shrink-0" />
                        <span className="truncate">{event.employeeName}</span>
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </aside>
        </div>
      )}

      {/* Day view — full list for a date with more entries than fit in the cell */}
      <Dialog open={dayViewKey !== null} onOpenChange={(next) => !next && setDayViewKey(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{dayViewKey ? formatDateLong(dayViewKey) : ""}</DialogTitle>
            <DialogDescription>
              {dayViewEvents.length} entr{dayViewEvents.length === 1 ? "y" : "ies"} scheduled.
            </DialogDescription>
          </DialogHeader>
          <div className="flex max-h-80 flex-col gap-2 overflow-y-auto">
            {dayViewEvents.map((event) => (
              <button
                key={event.id}
                type="button"
                onClick={() => {
                  setDayViewKey(null)
                  openEditDialog(event)
                }}
                className="flex items-start gap-2.5 rounded-lg border border-border/60 p-2.5 text-left transition-colors hover:bg-muted/50"
              >
                <span className={cn("mt-0.5 size-2 shrink-0 rounded-full", TYPE_STYLES[event.type].dot)} />
                <span className="flex-1 min-w-0">
                  <span className="block truncate text-sm font-medium text-foreground">{event.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {event.time && `${formatTime(event.time)} · `}
                    {CALENDAR_EVENT_TYPE_LABELS[event.type]}
                    {event.employeeName && ` · ${event.employeeName}`}
                  </span>
                </span>
              </button>
            ))}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const key = dayViewKey
                setDayViewKey(null)
                if (key) openAddDialog(key)
              }}
            >
              <Plus />
              Add another
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add / edit dialog */}
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen)
          if (!nextOpen) resetForm()
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                <CalendarClock className="size-5" />
              </span>
              <div>
                <DialogTitle>{editingEvent ? "Edit Calendar Entry" : "Add Calendar Entry"}</DialogTitle>
                <DialogDescription>
                  {editingEvent
                    ? "Update the details of this entry."
                    : "Schedule an event, appointment, or visitation for this date."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <FormSection>
              <SectionLabel icon={CalendarClock} tone="blue">
                Entry Details
              </SectionLabel>

              <div className="flex flex-col gap-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  placeholder="Annual physical exam"
                  value={form.title}
                  onChange={(event) => updateField("title", event.target.value)}
                  required
                  className="bg-background"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="type" className="flex items-center gap-1.5">
                    <Tag className="size-3.5 text-muted-foreground" />
                    Type
                  </Label>
                  <Select
                    items={TYPE_OPTIONS}
                    value={form.type}
                    onValueChange={(value) => updateField("type", (value ?? "appointment") as CalendarEventType)}
                  >
                    <SelectTrigger id="type" className="w-full bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TYPE_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="time">Time (optional)</Label>
                  <div className="relative">
                    <Clock className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="time"
                      type="time"
                      value={form.time}
                      onChange={(event) => updateField("time", event.target.value)}
                      className="bg-background pl-8"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="date">Date</Label>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="date"
                    type="date"
                    value={form.date}
                    onChange={(event) => updateField("date", event.target.value)}
                    required
                    className="bg-background pl-8"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="employeeName" className="flex items-center gap-1.5">
                    <User className="size-3.5 text-muted-foreground" />
                    Employee (optional)
                  </Label>
                  <Input
                    id="employeeName"
                    list="calendar-employee-names"
                    placeholder="Juan Dela Cruz"
                    value={form.employeeName}
                    onChange={(event) => {
                      const name = event.target.value
                      updateField("employeeName", name)
                      if (!form.department) {
                        const match = employees.find(
                          (employee) => employee.name.toLowerCase() === name.trim().toLowerCase()
                        )
                        if (match) updateField("department", match.department)
                      }
                    }}
                    className="bg-background"
                  />
                  <datalist id="calendar-employee-names">
                    {employees.map((employee) => (
                      <option key={employee.id} value={employee.name} />
                    ))}
                  </datalist>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="department">Department (optional)</Label>
                  <Input
                    id="department"
                    placeholder="IT Department"
                    value={form.department}
                    onChange={(event) => updateField("department", event.target.value)}
                    className="bg-background"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="notes" className="flex items-center gap-1.5">
                  <FileText className="size-3.5 text-muted-foreground" />
                  Notes (optional)
                </Label>
                <Textarea
                  id="notes"
                  placeholder="Any additional details"
                  value={form.notes}
                  onChange={(event) => updateField("notes", event.target.value)}
                  className="bg-background"
                />
              </div>

              <p className="text-xs text-muted-foreground">
                Scheduled by {editingEvent?.createdBy ?? getCurrentUser()?.name ?? "you"}
              </p>
            </FormSection>

            {formError && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                {formError}
              </div>
            )}

            <DialogFooter className="items-center sm:justify-between">
              {editingEvent ? (
                <Button
                  type="button"
                  variant="destructive"
                  disabled={saving || deleting}
                  onClick={handleDelete}
                >
                  <Trash2 />
                  {deleting ? "Deleting…" : "Delete"}
                </Button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <DialogClose render={<Button type="button" variant="outline" disabled={saving || deleting} />}>
                  Cancel
                </DialogClose>
                <Button type="submit" disabled={saving || deleting}>
                  {editingEvent ? <Pencil /> : <Plus />}
                  {saving ? "Saving…" : editingEvent ? "Save Changes" : "Add Entry"}
                </Button>
              </div>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
