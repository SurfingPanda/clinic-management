import { Link } from "react-router-dom"
import { ShieldCheck, Activity, FileCheck2, ArrowRight, LayoutGrid } from "lucide-react"
import DashboardPreview from "@/components/landing/DashboardPreview"
import Reveal from "@/components/landing/Reveal"

const FEATURES = [
  {
    icon: ShieldCheck,
    tint: "bg-blue-600",
    title: "Secure & Access Controlled",
    description: "Role-based access keeps employee health records safe and confidential.",
  },
  {
    icon: Activity,
    tint: "bg-emerald-500",
    title: "Real-time Monitoring",
    description: "Track vitals and BP in real-time and spot trends early.",
  },
  {
    icon: FileCheck2,
    tint: "bg-amber-500",
    title: "Reports & Certificates",
    description: "Generate medical certificates and incident reports in minutes.",
  },
]

export default function Hero() {
  return (
    <section id="home" className="relative overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-blue-50/80 via-background to-background" />
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-8">
          <div>
            <Reveal>
              <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold tracking-wide text-blue-700 uppercase">
                Internal Company Clinic System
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
                ClinicPortal gives our on-site clinic staff a single, secure system for employee
                checkups, vitals monitoring, medical certificates, incident reports, and supply
                inventory — replacing the paper trail with real-time records.
              </p>
            </Reveal>

            <Reveal delay={120}>
              <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-blue-600/20 transition-transform hover:-translate-y-0.5"
                >
                  Nurse Login
                  <ArrowRight className="size-4" />
                </Link>
                <a
                  href="#modules"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  View Modules
                  <LayoutGrid className="size-4" />
                </a>
              </div>
            </Reveal>

            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-3">
              {FEATURES.map(({ icon: Icon, tint, title, description }, index) => (
                <Reveal key={title} delay={200 + index * 100}>
                  <span className={`flex size-11 items-center justify-center rounded-2xl text-white ${tint}`}>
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
