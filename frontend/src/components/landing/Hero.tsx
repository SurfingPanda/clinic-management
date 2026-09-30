import { ShieldCheck, Activity, FileCheck2, LayoutGrid, HeartPulse } from "lucide-react"
import DashboardPreview from "@/components/landing/DashboardPreview"
import CtaButton from "@/components/landing/CtaButton"
import Reveal from "@/components/landing/Reveal"

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Secure & Access Controlled",
    detail: "Role-based access",
  },
  {
    icon: Activity,
    title: "Real-time Monitoring",
    detail: "Track vitals and BP",
  },
  {
    icon: FileCheck2,
    title: "Reports & Certificates",
    detail: "Generate certs in seconds",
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
      <div
        className="pointer-events-none absolute -top-32 right-0 -z-10 size-[32rem] rounded-full bg-gradient-to-br from-blue-200/50 to-violet-200/40 blur-3xl"
      />

      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-10">
          <div>
            <Reveal>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50 px-3 py-1 text-[11px] font-semibold tracking-[0.08em] text-blue-700 uppercase">
                <ShieldCheck className="size-3" />
                Employee Clinic Management System
              </span>
              <h1 className="mt-6 font-heading text-[2.5rem] leading-[1.05] font-semibold tracking-[-0.02em] text-foreground sm:text-5xl">
                Your company clinic,
                <br />
                run from{" "}
                <span className="bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                  one portal
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
                ClinicPortal is Eljin Corp&apos;s occupational health platform — used by our
                on-site clinic staff to manage employee visitations, consultations, BP
                monitoring, medical certificates, incident reports, and medicine inventory, with
                compliance-ready reporting and a full audit trail.
              </p>
            </Reveal>

            <Reveal delay={120}>
              <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                <CtaButton />
                <a
                  href="#modules"
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
                >
                  View Modules
                  <LayoutGrid className="size-4" />
                </a>
              </div>
            </Reveal>

            <div className="mt-10 flex flex-wrap gap-2.5">
              {FEATURES.map(({ icon: Icon, title, detail }, index) => (
                <Reveal key={title} delay={200 + index * 90}>
                  <span className="group/pill inline-flex items-center gap-2.5 rounded-full border border-border/70 bg-card/70 py-1.5 pr-4 pl-1.5 shadow-sm backdrop-blur-sm transition-colors hover:border-blue-200 hover:bg-card">
                    <span className="flex size-7 items-center justify-center rounded-full bg-gradient-to-br from-blue-50 to-violet-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                      <Icon className="size-3.5" />
                    </span>
                    <span className="leading-tight">
                      <span className="block text-xs font-semibold text-foreground">{title}</span>
                      <span className="block text-[11px] text-muted-foreground">{detail}</span>
                    </span>
                  </span>
                </Reveal>
              ))}
            </div>
          </div>

          <Reveal from="scale" delay={150}>
            <div className="relative motion-safe:animate-float-slow">
              <DashboardPreview />
              <div className="absolute -bottom-9 -left-10 hidden items-center gap-3 rounded-2xl border border-border/60 bg-white/95 px-4 py-3 shadow-xl shadow-violet-950/10 ring-1 ring-black/5 backdrop-blur xl:flex motion-safe:animate-float">
                <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <HeartPulse className="size-4.5" />
                </span>
                <span className="leading-tight">
                  <span className="block font-heading text-sm font-semibold text-foreground">
                    128 / 82 mmHg
                  </span>
                  <span className="block text-[11px] text-emerald-600">BP logged · Normal</span>
                </span>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
