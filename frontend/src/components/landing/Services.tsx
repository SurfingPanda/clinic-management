import {
  Users,
  Building2,
  Activity,
  FileText,
  ShieldAlert,
  Package,
  ArrowRight,
} from "lucide-react"
import Reveal from "@/components/landing/Reveal"

const MODULES = [
  {
    icon: Users,
    title: "Employee Records",
    description: "A centralized, up-to-date profile for every employee's health history.",
  },
  {
    icon: Building2,
    title: "Clinic Visitation",
    description: "Log walk-in and scheduled clinic visits with full consultation notes.",
  },
  {
    icon: Activity,
    title: "BP Monitoring",
    description: "Track blood pressure readings over time and flag out-of-range trends.",
  },
  {
    icon: FileText,
    title: "Medical Certificates",
    description: "Issue and archive digital medical certificates in a few clicks.",
  },
  {
    icon: ShieldAlert,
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
    <section id="modules" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
      <Reveal className="mx-auto max-w-2xl text-center">
        <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-semibold tracking-[0.08em] text-blue-700 uppercase">
          Modules
        </span>
        <h2 className="mt-4 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Everything the clinic needs,{" "}
          <span className="bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
            in one place
          </span>
        </h2>
        <p className="mt-3 text-muted-foreground">
          ClinicPortal covers the full day-to-day of running our company clinic, end to end.
        </p>
      </Reveal>

      <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {MODULES.map(({ icon: Icon, title, description }, index) => (
          <Reveal key={title} delay={(index % 3) * 120}>
            <div className="group relative h-full overflow-hidden rounded-xl border border-border/70 bg-card p-6 ring-1 ring-foreground/[0.04] transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-600/[0.06]">
              <span
                aria-hidden
                className="absolute right-5 top-5 font-heading text-xs font-semibold tabular-nums text-muted-foreground/40"
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-50 to-violet-50 text-blue-600 ring-1 ring-inset ring-blue-100 transition-transform duration-300 group-hover:scale-105">
                <Icon className="size-5" />
              </span>
              <div className="mt-5 flex items-center gap-1.5">
                <p className="font-heading text-base font-semibold text-foreground">{title}</p>
                <ArrowRight className="size-4 -translate-x-1 text-blue-600 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" />
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{description}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
