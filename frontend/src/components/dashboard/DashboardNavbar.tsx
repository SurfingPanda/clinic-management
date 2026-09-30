import { useEffect, useMemo, useState } from "react"
import { Link, NavLink, useLocation } from "react-router-dom"
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  Stethoscope,
  Activity,
  Package,
  FileCheck2,
  FileWarning,
  BarChart3,
  History,
  Settings,
  UserCog,
  ChevronDown,
  Menu,
  LogOut,
  Bell,
  PackageX,
  Clock,
  CalendarX,
  CalendarDays,
  UserX,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { getCurrentUser, onCurrentUserChange } from "@/lib/auth"
import { getMedicines, LOW_STOCK_THRESHOLD, type Medicine } from "@/lib/medicines"
import CommandPalette from "@/components/dashboard/CommandPalette"

const NOTIFICATION_POLL_INTERVAL = 2 * 60 * 1000
const READ_NOTIFICATIONS_KEY = "wellcare_read_notifications"

function loadReadIds(): Set<string> {
  try {
    const raw = localStorage.getItem(READ_NOTIFICATIONS_KEY)
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set()
  } catch {
    return new Set()
  }
}

function saveReadIds(ids: Set<string>) {
  try {
    localStorage.setItem(READ_NOTIFICATIONS_KEY, JSON.stringify([...ids]))
  } catch {
    // ignore storage errors (e.g. private browsing)
  }
}

function formatDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })
}

type StockNotification = {
  id: string
  name: string
  detail: string
  icon: typeof PackageX
  tone: "amber" | "destructive"
}

function buildNotifications(medicines: Medicine[]): StockNotification[] {
  const expired = medicines
    .filter((m) => m.isExpired)
    .map((m) => ({
      id: `expired-${m.id}`,
      name: m.name,
      detail: `Expired ${formatDate(m.expiryDate!)}`,
      icon: CalendarX,
      tone: "destructive" as const,
    }))

  const lowStock = medicines
    .filter((m) => m.status === "active" && m.stock <= LOW_STOCK_THRESHOLD)
    .sort((a, b) => a.stock - b.stock)
    .map((m) => ({
      id: `low-stock-${m.id}`,
      name: m.name,
      detail: m.stock <= 0 ? "Out of stock" : `Only ${m.stock} ${m.unit} left`,
      icon: PackageX,
      tone: (m.stock <= 0 ? "destructive" : "amber") as "amber" | "destructive",
    }))

  const expiringSoon = medicines
    .filter((m) => m.isExpiringSoon)
    .map((m) => ({
      id: `expiring-${m.id}`,
      name: m.name,
      detail: `Expiring soon (${formatDate(m.expiryDate!)})`,
      icon: Clock,
      tone: "amber" as const,
    }))

  return [...expired, ...lowStock, ...expiringSoon]
}

const dashboardItem = { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard, end: true }
const employeesItem = { label: "Employees", to: "/dashboard/employees", icon: Users, end: false }
const visitationItem = {
  label: "Employee Clinic Visitation",
  to: "/dashboard/employee-visitation",
  icon: ClipboardList,
  end: false,
}
const consultationItem = { label: "Consultation", to: "/dashboard/consultation", icon: Stethoscope, end: false }
const bpItem = { label: "BP Monitoring", to: "/dashboard/bp-monitoring", icon: Activity, end: false }
const certificatesItem = {
  label: "Medical Certificates",
  to: "/dashboard/medical-certificates",
  icon: FileCheck2,
  end: false,
}
const incidentsItem = { label: "Incident Reports", to: "/dashboard/incident-reports", icon: FileWarning, end: false }
const absenteeismItem = { label: "Absenteeism", to: "/dashboard/absenteeism", icon: UserX, end: false }
const inventoryItem = { label: "Inventory", to: "/dashboard/inventory", icon: Package, end: false }
const reportsItem = { label: "Reports", to: "/dashboard/reports", icon: BarChart3, end: false }
const auditItem = { label: "Audit Logs", to: "/dashboard/audit-logs", icon: History, end: false }
const calendarItem = { label: "Calendar", to: "/dashboard/calendar", icon: CalendarDays, end: false }
const settingsItem = { label: "Settings", to: "/dashboard/settings", icon: Settings, end: false }
const usersItem = { label: "Manage Users", to: "/dashboard/users", icon: UserCog, end: false }

export const NAV_ITEMS = [
  dashboardItem,
  employeesItem,
  visitationItem,
  consultationItem,
  bpItem,
  certificatesItem,
  incidentsItem,
  absenteeismItem,
  inventoryItem,
  reportsItem,
  auditItem,
  calendarItem,
  settingsItem,
]

const NAV_GROUPS = [
  {
    label: "Clinic Operations",
    icon: Stethoscope,
    items: [visitationItem, consultationItem, bpItem, certificatesItem, incidentsItem, absenteeismItem],
  },
  {
    label: "Management",
    icon: Users,
    items: [employeesItem, inventoryItem],
  },
  {
    label: "Insights",
    icon: BarChart3,
    items: [reportsItem, auditItem],
  },
]

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-all duration-200",
    isActive
      ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-sm shadow-blue-600/25"
      : "text-muted-foreground hover:bg-muted hover:text-foreground"
  )

function navGroupTriggerClass(active: boolean) {
  return cn(
    "group flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium outline-none transition-all duration-200",
    active
      ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-sm shadow-blue-600/25"
      : "text-muted-foreground hover:bg-muted hover:text-foreground data-popup-open:bg-muted data-popup-open:text-foreground"
  )
}

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?"
}

export default function DashboardNavbar({ onLogout }: { onLogout: () => void }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const [user, setUser] = useState(getCurrentUser())
  const isAdmin = user?.role === "admin"
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [medicinesLoaded, setMedicinesLoaded] = useState(false)
  const [readIds, setReadIds] = useState<Set<string>>(loadReadIds)

  useEffect(() => onCurrentUserChange(() => setUser(getCurrentUser())), [])

  useEffect(() => {
    if (isAdmin) return

    let cancelled = false
    function load() {
      getMedicines()
        .then((data) => {
          if (!cancelled) {
            setMedicines(data)
            setMedicinesLoaded(true)
          }
        })
        .catch(() => {})
    }

    load()
    const interval = setInterval(load, NOTIFICATION_POLL_INTERVAL)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [isAdmin])

  const notifications = useMemo(
    () => (isAdmin ? [] : buildNotifications(medicines)),
    [isAdmin, medicines]
  )

  useEffect(() => {
    if (!medicinesLoaded) return
    const currentIds = new Set(notifications.map((n) => n.id))
    setReadIds((prev) => {
      const next = new Set([...prev].filter((id) => currentIds.has(id)))
      if (next.size === prev.size) return prev
      saveReadIds(next)
      return next
    })
  }, [medicinesLoaded, notifications])

  const unreadNotifications = notifications.filter((n) => !readIds.has(n.id))

  function markAllAsRead() {
    const allIds = new Set(notifications.map((n) => n.id))
    setReadIds(allIds)
    saveReadIds(allIds)
  }

  function isGroupActive(items: typeof NAV_ITEMS) {
    return items.some((item) => location.pathname.startsWith(item.to))
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-md supports-backdrop-filter:bg-background/70">
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-blue-600/50 via-violet-600/50 to-transparent"
      />
      <div className="relative grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-1 px-4 sm:px-6">
        <Link
          to="/dashboard"
          className="flex shrink-0 items-center gap-2.5 justify-self-start transition-opacity hover:opacity-80"
        >
          <img src="/images/logo_main.webp" alt="Eljin Corp." className="h-8 w-auto" />
          <span className="hidden h-6 w-px bg-border sm:block" />
          <span className="hidden font-heading text-lg font-bold tracking-tight bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent sm:inline">
            ClinicPortal
          </span>
        </Link>

        <nav className="col-start-2 hidden items-center gap-1 justify-self-center lg:flex">
          {isAdmin ? (
            <NavLink to={usersItem.to} end={usersItem.end} className={navLinkClass}>
              <UserCog className="size-4" />
              Manage Users
            </NavLink>
          ) : (
            <>
              <NavLink to={dashboardItem.to} end={dashboardItem.end} className={navLinkClass}>
                <LayoutDashboard className="size-4" />
                Dashboard
              </NavLink>

              {NAV_GROUPS.map((group) => {
                const active = isGroupActive(group.items)
                return (
                  <DropdownMenu key={group.label} modal={false}>
                    <DropdownMenuTrigger className={navGroupTriggerClass(active)}>
                      <group.icon className="size-4" />
                      {group.label}
                      <ChevronDown className="size-3.5 transition-transform duration-200 group-data-popup-open:rotate-180" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      {group.items.map((item) => (
                        <DropdownMenuItem key={item.to} render={<NavLink to={item.to} end={item.end} />}>
                          <item.icon className="size-4" />
                          {item.label}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )
              })}

              <NavLink to={calendarItem.to} end={calendarItem.end} className={navLinkClass}>
                <CalendarDays className="size-4" />
                Calendar
              </NavLink>
            </>
          )}
        </nav>

        <div className="col-start-3 flex items-center gap-2 justify-self-end">
          {!isAdmin && <CommandPalette />}

          {!isAdmin && (
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger
                className="relative flex size-9 items-center justify-center rounded-full text-muted-foreground outline-none transition-all duration-200 hover:bg-muted hover:text-foreground data-popup-open:bg-muted data-popup-open:text-foreground"
                aria-label="Notifications"
              >
                <Bell className="size-5" />
                {unreadNotifications.length > 0 && (
                  <span className="absolute top-1 right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground ring-2 ring-background">
                    {unreadNotifications.length > 9 ? "9+" : unreadNotifications.length}
                  </span>
                )}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <div className="flex items-center justify-between px-2 py-1.5">
                  <p className="text-sm font-semibold text-foreground">Notifications</p>
                  {unreadNotifications.length > 0 ? (
                    <button
                      type="button"
                      onClick={markAllAsRead}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      Mark all as read
                    </button>
                  ) : (
                    notifications.length > 0 && (
                      <span className="text-xs text-muted-foreground">All read</span>
                    )
                  )}
                </div>
                <DropdownMenuSeparator />
                {notifications.length === 0 ? (
                  <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                    You're all caught up.
                  </p>
                ) : (
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.slice(0, 8).map((notification) => {
                      const isRead = readIds.has(notification.id)
                      return (
                        <DropdownMenuItem
                          key={notification.id}
                          render={<Link to="/dashboard/inventory" />}
                          className="items-start gap-2.5 py-2"
                        >
                          <notification.icon
                            className={cn(
                              "mt-0.5 size-4 shrink-0",
                              notification.tone === "destructive"
                                ? "text-destructive"
                                : "text-amber-600 dark:text-amber-400",
                              isRead && "opacity-50"
                            )}
                          />
                          <span className="flex flex-1 flex-col">
                            <span
                              className={cn(
                                "font-medium",
                                isRead ? "text-muted-foreground" : "text-foreground"
                              )}
                            >
                              {notification.name}
                            </span>
                            <span className="text-xs text-muted-foreground">{notification.detail}</span>
                          </span>
                          {!isRead && (
                            <span
                              className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary"
                              aria-hidden="true"
                            />
                          )}
                        </DropdownMenuItem>
                      )
                    })}
                  </div>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem render={<Link to="/dashboard/inventory" />} className="justify-center text-primary">
                  View inventory
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <DropdownMenu modal={false}>
            <DropdownMenuTrigger className="group flex items-center gap-2 rounded-full py-1 pr-3 pl-1 text-sm font-medium text-foreground outline-none transition-all duration-200 hover:bg-muted data-popup-open:bg-muted">
              <span className="flex items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-violet-600 p-[1.5px]">
                <Avatar size="sm">
                  {user?.profile_photo_url && (
                    <AvatarImage src={user.profile_photo_url} alt={user.name} />
                  )}
                  <AvatarFallback className="bg-background text-primary">
                    {initialsOf(user?.name ?? "?")}
                  </AvatarFallback>
                </Avatar>
              </span>
              <span className="hidden sm:inline">{user?.name ?? "Account"}</span>
              <ChevronDown className="size-3.5 text-muted-foreground transition-transform duration-200 group-data-popup-open:rotate-180" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem render={<NavLink to={settingsItem.to} />}>
                <Settings className="size-4" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={onLogout}
                className="text-destructive focus:bg-destructive/10 focus:text-destructive"
              >
                <LogOut className="size-4" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger
              render={
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu" />
              }
            >
              <Menu className="size-5" />
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0">
              <SheetHeader className="sr-only">
                <SheetTitle>Navigation</SheetTitle>
              </SheetHeader>
              <div className="flex h-16 items-center gap-2.5 border-b border-border/60 px-4">
                <img src="/images/logo_main.webp" alt="Eljin Corp." className="h-8 w-auto" />
                <span className="h-6 w-px bg-border" />
                <span className="font-heading text-base font-bold tracking-tight bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                  ClinicPortal
                </span>
              </div>
              <nav className="flex flex-col gap-1 overflow-y-auto p-4">
                {isAdmin ? (
                  <NavLink
                    to={usersItem.to}
                    end={usersItem.end}
                    onClick={() => setMobileOpen(false)}
                    className={navLinkClass}
                  >
                    <UserCog className="size-4.5 shrink-0" />
                    Manage Users
                  </NavLink>
                ) : (
                  <>
                    <NavLink
                      to={dashboardItem.to}
                      end={dashboardItem.end}
                      onClick={() => setMobileOpen(false)}
                      className={navLinkClass}
                    >
                      <LayoutDashboard className="size-4.5 shrink-0" />
                      Dashboard
                    </NavLink>

                    {NAV_GROUPS.map((group) => (
                      <div key={group.label} className="mt-3">
                        <p className="px-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                          {group.label}
                        </p>
                        <div className="mt-1 flex flex-col gap-1">
                          {group.items.map((item) => (
                            <NavLink
                              key={item.to}
                              to={item.to}
                              end={item.end}
                              onClick={() => setMobileOpen(false)}
                              className={navLinkClass}
                            >
                              <item.icon className="size-4.5 shrink-0" />
                              {item.label}
                            </NavLink>
                          ))}
                        </div>
                      </div>
                    ))}

                    <NavLink
                      to={calendarItem.to}
                      end={calendarItem.end}
                      onClick={() => setMobileOpen(false)}
                      className={(props) => cn(navLinkClass(props), "mt-3")}
                    >
                      <CalendarDays className="size-4.5 shrink-0" />
                      Calendar
                    </NavLink>
                  </>
                )}

                <div className="mt-3">
                  <p className="px-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    Account
                  </p>
                  <div className="mt-1 flex flex-col gap-1">
                    <NavLink
                      to={settingsItem.to}
                      onClick={() => setMobileOpen(false)}
                      className={navLinkClass}
                    >
                      <Settings className="size-4.5 shrink-0" />
                      Settings
                    </NavLink>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false)
                        onLogout()
                      }}
                      className="flex items-center gap-3 rounded-full px-3.5 py-2.5 text-left text-sm font-medium text-destructive transition-all duration-200 hover:bg-destructive/10"
                    >
                      <LogOut className="size-4.5 shrink-0" />
                      Logout
                    </button>
                  </div>
                </div>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
