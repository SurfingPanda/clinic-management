import {
  Users,
  CalendarClock,
  Activity,
  FileCheck2,
  FileWarning,
  Package,
  ArrowRight,
} from "lucide-react"
import Reveal from "@/components/landing/Reveal"

const MODULES = [
  {
    icon: Users,
    title: "Employee Records",
    description: "A centralized, up-to-date profile for every employee's health history.",
    card: "bg-blue-50/60",
    iconTint: "bg-blue-600",
  },
  {
    icon: CalendarClock,
    title: "Clinic Visitation",
    description: "Log walk-in and scheduled clinic visits with full consultation notes.",
    card: "bg-emerald-50/60",
    iconTint: "bg-emerald-500",
  },
  {
    icon: Activity,
    title: "BP Monitoring",
    description: "Track blood pressure readings over time and flag out-of-range trends.",
    card: "bg-violet-50/60",
    iconTint: "bg-violet-600",
  },
  {
    icon: FileCheck2,
    title: "Medical Certificates",
    description: "Issue and archive digital medical certificates in a few clicks.",
    card: "bg-amber-50/60",
    iconTint: "bg-amber-500",
  },
  {
    icon: FileWarning,
    title: "Incident Reports",
    description: "Document workplace incidents with a consistent, auditable record.",
    card: "bg-rose-50/60",
    iconTint: "bg-rose-500",
  },
  {
    icon: Package,
    title: "Inventory Management",
    description: "Keep clinic supplies and medicines stocked with real-time tracking.",
    card: "bg-sky-50/60",
    iconTint: "bg-sky-500",
  },
]

export default function Services() {
  return (
    <section id="modules" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <Reveal className="mx-auto max-w-2xl text-center">
        <h2 className="font-heading text-3xl font-semibold tracking-tight text-foreground">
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
        {MODULES.map(({ icon: Icon, title, description, card, iconTint }, index) => (
          <Reveal key={title} delay={(index % 3) * 120}>
            <div
              className={`rounded-2xl border border-border/60 p-5 transition-shadow hover:shadow-md ${card}`}
            >
              <span className={`flex size-10 items-center justify-center rounded-xl text-white ${iconTint}`}>
                <Icon className="size-5" />
              </span>
              <p className="mt-4 font-heading text-base font-semibold text-foreground">{title}</p>
              <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
              <a
                href="#modules"
                className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline"
              >
                Learn more
                <ArrowRight className="size-3.5" />
              </a>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
