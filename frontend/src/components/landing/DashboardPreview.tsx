import {
  HeartPulse,
  LayoutDashboard,
  Users,
  Activity,
  FileCheck2,
  FileWarning,
  Package,
  Settings,
  Bell,
  ChevronDown,
  UserPlus,
  ClipboardPlus,
  TriangleAlert,
  PackageSearch,
} from "lucide-react"
import { cn } from "@/lib/utils"

const RAIL_ICONS = [
  { icon: LayoutDashboard, active: true },
  { icon: Users, active: false },
  { icon: Activity, active: false },
  { icon: FileCheck2, active: false },
  { icon: FileWarning, active: false },
  { icon: Package, active: false },
  { icon: Settings, active: false },
]

const STATS = [
  { label: "Today's Visits", value: "24", delta: "+12% vs yesterday", icon: Users, tint: "bg-blue-50 text-blue-600" },
  { label: "Vitals Taken", value: "24", delta: "+8% vs yesterday", icon: Activity, tint: "bg-emerald-50 text-emerald-600" },
  { label: "Incidents", value: "2", delta: "-33% vs yesterday", icon: FileWarning, tint: "bg-amber-50 text-amber-600" },
]

const ACTIVITIES = [
  { name: "Juan Dela Cruz", action: "Vitals recorded", time: "09:32 AM" },
  { name: "Maria Santos", action: "Medical certificate issued", time: "09:15 AM" },
  { name: "Pedro Garcia", action: "Incident report created", time: "08:45 AM" },
  { name: "Ana Reyes", action: "BP monitoring", time: "08:20 AM" },
]

const LOW_STOCK = [
  { name: "Paracetamol", left: "12 tablets left", tone: "bg-rose-500" },
  { name: "Alcohol", left: "1 bottle left", tone: "bg-amber-500" },
  { name: "Gauze", left: "2 packs left", tone: "bg-rose-500" },
]

const QUICK_ACTIONS = [
  { label: "New Visit", icon: UserPlus },
  { label: "Issue Certificate", icon: ClipboardPlus },
  { label: "New Incident", icon: TriangleAlert },
  { label: "View Inventory", icon: PackageSearch },
]

export default function DashboardPreview() {
  return (
    <div className="relative hidden lg:block">
      <div className="absolute -top-16 -right-16 -z-10 size-[26rem] rounded-full bg-gradient-to-br from-blue-200 via-violet-200 to-purple-200 opacity-60 blur-3xl" />
      <div className="absolute -bottom-10 -left-10 -z-10 size-40 rounded-full bg-emerald-200/50 blur-2xl" />

      <div className="flex overflow-hidden rounded-3xl bg-white shadow-2xl shadow-violet-950/10 ring-1 ring-black/5">
        <div className="flex w-14 flex-col items-center gap-3 border-r border-border/60 bg-muted/30 py-5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white">
            <HeartPulse className="size-4" />
          </span>
          <div className="mt-2 flex flex-col items-center gap-1.5">
            {RAIL_ICONS.map(({ icon: Icon, active }, index) => (
              <span
                key={index}
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg",
                  active ? "bg-blue-50 text-blue-600" : "text-muted-foreground/60"
                )}
              >
                <Icon className="size-4" />
              </span>
            ))}
          </div>
        </div>

        <div className="flex-1 p-5">
          <div className="flex items-center justify-between">
            <p className="font-heading text-sm font-semibold text-foreground">Dashboard</p>
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1 rounded-full border border-border/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                This Week
                <ChevronDown className="size-3" />
              </span>
              <span className="relative flex size-7 items-center justify-center rounded-full border border-border/60 text-muted-foreground">
                <Bell className="size-3.5" />
                <span className="absolute -top-0.5 -right-0.5 flex size-2.5 items-center justify-center rounded-full bg-rose-500 ring-2 ring-white" />
              </span>
            </div>
          </div>

          <p className="mt-3 text-sm font-medium text-foreground">Good morning, Nurse Maria! 👋</p>
          <p className="text-xs text-muted-foreground">Here's what's happening in the clinic today.</p>

          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {STATS.map(({ label, value, delta, icon: Icon, tint }) => (
              <div key={label} className="rounded-xl border border-border/60 p-2.5">
                <span className={cn("flex size-6 items-center justify-center rounded-md", tint)}>
                  <Icon className="size-3.5" />
                </span>
                <p className="mt-1.5 font-heading text-lg font-semibold text-foreground">{value}</p>
                <p className="text-[10px] leading-tight text-muted-foreground">{label}</p>
                <p className="text-[10px] leading-tight text-emerald-600">{delta}</p>
              </div>
            ))}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-border/60 p-3">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold text-foreground">Recent Activities</p>
                <span className="text-[10px] font-medium text-blue-600">View all</span>
              </div>
              <ul className="mt-2 space-y-2">
                {ACTIVITIES.map((activity) => (
                  <li key={activity.name} className="flex items-center gap-1.5">
                    <span className="size-4 shrink-0 rounded-full bg-gradient-to-br from-blue-200 to-violet-200" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[10px] font-medium text-foreground">
                        {activity.name}
                      </span>
                      <span className="block truncate text-[9px] text-muted-foreground">
                        {activity.action}
                      </span>
                    </span>
                    <span className="shrink-0 text-[9px] text-muted-foreground">{activity.time}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-border/60 p-3">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold text-foreground">Low Stock Alerts</p>
                <span className="text-[10px] font-medium text-blue-600">View inventory</span>
              </div>
              <ul className="mt-2 space-y-2.5">
                {LOW_STOCK.map((item) => (
                  <li key={item.name} className="flex items-center gap-1.5">
                    <span className={cn("size-1.5 shrink-0 rounded-full", item.tone)} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[10px] font-medium text-foreground">
                        {item.name}
                      </span>
                    </span>
                    <span className="shrink-0 text-[9px] text-muted-foreground">{item.left}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-3">
            <p className="text-[11px] font-semibold text-foreground">Quick Actions</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_ACTIONS.map(({ label, icon: Icon }) => (
                <span
                  key={label}
                  className="flex items-center gap-1 rounded-lg border border-border/60 px-2 py-1 text-[10px] font-medium text-foreground"
                >
                  <Icon className="size-3" />
                  {label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
