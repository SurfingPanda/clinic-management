import { useEffect, useState } from "react"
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
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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
const inventoryItem = { label: "Inventory", to: "/dashboard/inventory", icon: Package, end: false }
const reportsItem = { label: "Reports", to: "/dashboard/reports", icon: BarChart3, end: false }
const auditItem = { label: "Audit Logs", to: "/dashboard/audit-logs", icon: History, end: false }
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
  inventoryItem,
  reportsItem,
  auditItem,
  settingsItem,
]

const NAV_GROUPS = [
  {
    label: "Clinic Operations",
    icon: Stethoscope,
    items: [visitationItem, consultationItem, bpItem, certificatesItem, incidentsItem],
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
    "flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
    isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
  )

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?"
}

export default function DashboardNavbar({ onLogout }: { onLogout: () => void }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const [user, setUser] = useState(getCurrentUser())
  const isAdmin = user?.role === "admin"

  useEffect(() => onCurrentUserChange(() => setUser(getCurrentUser())), [])

  function isGroupActive(items: typeof NAV_ITEMS) {
    return items.some((item) => location.pathname.startsWith(item.to))
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background">
      <div className="grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-1 px-4 sm:px-6">
        <Link to="/dashboard" className="flex shrink-0 items-center gap-2.5 justify-self-start">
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
                    <DropdownMenuTrigger
                      className={cn(
                        "flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium outline-none transition-colors data-popup-open:bg-muted",
                        active
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <group.icon className="size-4" />
                      {group.label}
                      <ChevronDown className="size-3.5" />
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
            </>
          )}
        </nav>

        <div className="col-start-3 flex items-center gap-2 justify-self-end">
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger className="flex items-center gap-2 rounded-full py-1 pr-3 pl-1 text-sm font-medium text-foreground outline-none hover:bg-muted">
              <Avatar size="sm">
                <AvatarFallback className="bg-primary/10 text-primary">
                  {initialsOf(user?.name ?? "?")}
                </AvatarFallback>
              </Avatar>
              <span className="hidden sm:inline">{user?.name ?? "Account"}</span>
              <ChevronDown className="size-3.5 text-muted-foreground" />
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
                      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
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
