import {
  Users,
  CalendarClock,
  Activity,
  FileCheck2,
  FileWarning,
  Package,
} from "lucide-react"
import Reveal from "@/components/landing/Reveal"

const MODULES = [
  {
    icon: Users,
    title: "Employee Records",
    description: "A centralized, up-to-date profile for every employee's health history.",
  },
  {
    icon: CalendarClock,
    title: "Clinic Visitation",
    description: "Log walk-in and scheduled clinic visits with full consultation notes.",
  },
  {
    icon: Activity,
    title: "BP Monitoring",
    description: "Track blood pressure readings over time and flag out-of-range trends.",
  },
  {
    icon: FileCheck2,
    title: "Medical Certificates",
    description: "Issue and archive digital medical certificates in a few clicks.",
  },
  {
    icon: FileWarning,
    title: "Incident Reports",
    description: "Document workplace incidents with a consistent, auditable record.",
  },
  {
    icon: Package,
    title: "Inventory Management",
    description: "Keep clinic supplies and medicines stocked with real-time tracking.",
  },
]

export default function Services() {
  return (
    <section id="modules" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <Reveal className="mx-auto max-w-2xl text-center">
        <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-semibold tracking-wide text-blue-700 uppercase">
          Modules
        </span>
        <h2 className="mt-4 font-heading text-3xl font-semibold tracking-tight text-foreground">
          Everything the clinic needs,{" "}
          <span className="bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
            in one place
          </span>
        </h2>
        <p className="mt-3 text-muted-foreground">
          ClinicPortal covers the full day-to-day of running our company clinic, end to end.
        </p>
      </Reveal>

      <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {MODULES.map(({ icon: Icon, title, description }, index) => (
          <Reveal key={title} delay={(index % 3) * 120}>
            <div className="h-full rounded-xl border border-border/70 bg-background p-5 transition-shadow hover:shadow-md">
              <span className="flex size-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                <Icon className="size-5" />
              </span>
              <p className="mt-4 font-heading text-base font-semibold text-foreground">{title}</p>
              <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
