import { Link } from "react-router-dom"
import { ShieldCheck, Activity, FileCheck2, ArrowRight, LayoutGrid } from "lucide-react"
import DashboardPreview from "@/components/landing/DashboardPreview"
import Reveal from "@/components/landing/Reveal"

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Secure & Access Controlled",
    description: "Role-based access keeps employee health records safe and confidential.",
  },
  {
    icon: Activity,
    title: "Real-time Monitoring",
    description: "Track vitals and BP in real-time and spot trends early.",
  },
  {
    icon: FileCheck2,
    title: "Reports & Certificates",
    description: "Generate medical certificates and incident reports in minutes.",
  },
]

export default function Hero() {
  return (
    <section id="home" className="relative overflow-hidden border-b border-border/60">
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-slate-50 via-background to-background" />
      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(37,99,235,0.14) 1px, transparent 0)",
          backgroundSize: "22px 22px",
          maskImage: "linear-gradient(to bottom, black, transparent)",
        }}
      />
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-8">
          <div>
            <Reveal>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold tracking-wide text-blue-700 uppercase">
                <ShieldCheck className="size-3" />
                Employee Clinic Management System
              </span>
              <h1 className="mt-6 font-heading text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
                Your company clinic,
                <br />
                run from{" "}
                <span className="bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                  one portal
                </span>
              </h1>
              <p className="mt-4 max-w-lg text-balance text-base text-muted-foreground sm:text-lg">
                ClinicPortal is Eljin Corp&apos;s occupational health platform — used by our
                on-site clinic staff to manage employee visitations, consultations, BP
                monitoring, medical certificates, incident reports, and medicine inventory, with
                compliance-ready reporting and a full audit trail.
              </p>
            </Reveal>

            <Reveal delay={120}>
              <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm shadow-blue-600/25 transition-all hover:-translate-y-px hover:shadow-md hover:opacity-95"
                >
                  Staff Sign In
                  <ArrowRight className="size-4" />
                </Link>
                <a
                  href="#modules"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  View Modules
                  <LayoutGrid className="size-4" />
                </a>
              </div>
            </Reveal>

            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, description }, index) => (
                <Reveal key={title} delay={200 + index * 100}>
                  <span className="flex size-11 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                    <Icon className="size-5" />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-foreground">{title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{description}</p>
                </Reveal>
              ))}
            </div>
          </div>

          <Reveal from="scale" delay={150}>
            <DashboardPreview />
          </Reveal>
        </div>
      </div>
    </section>
  )
}
