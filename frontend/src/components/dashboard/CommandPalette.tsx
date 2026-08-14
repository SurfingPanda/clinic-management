import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Search, Users, Package, CalendarDays, Loader2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { searchAll, type SearchResults } from "@/lib/search"
import { CALENDAR_EVENT_TYPE_LABELS, type CalendarEventType } from "@/lib/calendarEvents"

const EMPTY_RESULTS: SearchResults = { employees: [], medicines: [], calendarEvents: [] }
const DEBOUNCE_MS = 250

function formatEventDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" })
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again."
}

export default function CommandPalette() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<SearchResults>(EMPTY_RESULTS)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const requestId = useRef(0)

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener("keydown", handleShortcut)
    return () => window.removeEventListener("keydown", handleShortcut)
  }, [])

  useEffect(() => {
    if (!open) return
    setQuery("")
    setResults(EMPTY_RESULTS)
    setError("")
  }, [open])

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed === "") {
      setResults(EMPTY_RESULTS)
      setLoading(false)
      setError("")
      return
    }

    setLoading(true)
    setError("")
    const id = ++requestId.current
    const timeout = setTimeout(() => {
      searchAll(trimmed)
        .then((data) => {
          if (requestId.current === id) setResults(data)
        })
        .catch((err: unknown) => {
          if (requestId.current === id) setError(getErrorMessage(err))
        })
        .finally(() => {
          if (requestId.current === id) setLoading(false)
        })
    }, DEBOUNCE_MS)

    return () => clearTimeout(timeout)
  }, [query])

  function go(to: string, state?: Record<string, unknown>) {
    setOpen(false)
    navigate(to, state ? { state } : undefined)
  }

  const trimmedQuery = query.trim()
  const hasResults = results.employees.length > 0 || results.medicines.length > 0 || results.calendarEvents.length > 0

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-full border border-border/60 px-3 py-1.5 text-sm text-muted-foreground outline-none transition-all duration-200 hover:bg-muted hover:text-foreground max-lg:size-9 max-lg:justify-center max-lg:rounded-full max-lg:border-0 max-lg:p-0 lg:w-56"
        aria-label="Search"
      >
        <Search className="size-4 shrink-0" />
        <span className="hidden lg:inline">Search…</span>
        <kbd className="ml-auto hidden shrink-0 rounded border border-border/60 bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground lg:inline">
          {navigator.platform.toLowerCase().includes("mac") ? "⌘K" : "Ctrl K"}
        </kbd>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="top-24 max-h-[70vh] -translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl">
          <DialogHeader className="sr-only">
            <DialogTitle>Search</DialogTitle>
            <DialogDescription>Search employees, medicines, and calendar entries.</DialogDescription>
          </DialogHeader>

          <div className="flex items-center gap-2.5 border-b border-border/60 px-4 py-3">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <Input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search employees, medicines, calendar…"
              className="h-auto border-0 p-0 text-sm shadow-none focus-visible:ring-0"
            />
            {loading && <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" />}
          </div>

          <div className="max-h-[calc(70vh-56px)] overflow-y-auto p-2">
            {trimmedQuery === "" ? (
              <p className="px-2 py-8 text-center text-sm text-muted-foreground">
                Type to search employees, medicines, or calendar entries.
              </p>
            ) : error ? (
              <p className="px-2 py-8 text-center text-sm text-destructive">{error}</p>
            ) : !loading && !hasResults ? (
              <p className="px-2 py-8 text-center text-sm text-muted-foreground">
                No results for "{trimmedQuery}".
              </p>
            ) : (
              <>
                {results.employees.length > 0 && (
                  <div className="mb-2">
                    <p className="px-2 py-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      Employees
                    </p>
                    {results.employees.map((employee) => (
                      <button
                        key={employee.id}
                        type="button"
                        onClick={() => go(`/dashboard/employees/${employee.id}`)}
                        className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm transition-colors hover:bg-muted"
                      >
                        <Users className="size-4 shrink-0 text-muted-foreground" />
                        <span className="min-w-0 flex-1 truncate text-foreground">{employee.name}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">{employee.department}</span>
                      </button>
                    ))}
                  </div>
                )}

                {results.medicines.length > 0 && (
                  <div className="mb-2">
                    <p className="px-2 py-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      Medicines
                    </p>
                    {results.medicines.map((medicine) => (
                      <button
                        key={medicine.id}
                        type="button"
                        onClick={() => go("/dashboard/inventory", { search: medicine.name })}
                        className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm transition-colors hover:bg-muted"
                      >
                        <Package className="size-4 shrink-0 text-muted-foreground" />
                        <span className="min-w-0 flex-1 truncate text-foreground">{medicine.name}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {medicine.stock} {medicine.unit}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {results.calendarEvents.length > 0 && (
                  <div className="mb-2">
                    <p className="px-2 py-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      Calendar
                    </p>
                    {results.calendarEvents.map((event) => (
                      <button
                        key={event.id}
                        type="button"
                        onClick={() => go("/dashboard/calendar", { date: event.date })}
                        className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm transition-colors hover:bg-muted"
                      >
                        <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
                        <span className="min-w-0 flex-1 truncate text-foreground">{event.title}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {CALENDAR_EVENT_TYPE_LABELS[event.type as CalendarEventType]} ·{" "}
                          {formatEventDate(event.date)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
