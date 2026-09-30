import { Mail } from "lucide-react"
import { Avatar, AvatarFallback, AvatarBadge } from "@/components/ui/avatar"
import Reveal from "@/components/landing/Reveal"

const NURSE = {
  name: "Andrea Robles, RN",
  role: "Company Nurse",
  bio: "Andrea runs day-to-day clinic operations — checkups, vitals monitoring, medical certificates, and everything in between.",
  initials: "AR",
  email: "clinic@company.com",
  focus: ["Checkups", "Vitals & BP", "Medical certificates", "Inventory"],
}

export default function Doctors() {
  return (
    <section id="team" className="relative overflow-hidden border-y border-border/60 bg-muted/25 py-20 sm:py-24">
      <div className="pointer-events-none absolute -bottom-40 left-1/2 -z-10 size-[36rem] -translate-x-1/2 rounded-full bg-gradient-to-br from-blue-100/60 to-violet-100/50 blur-3xl" />

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Meet the{" "}
            <span className="bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
              Clinic Nurse
            </span>
          </h2>
          <p className="mt-3 text-muted-foreground">
            The nurse who keeps our company clinic running and your records in good hands.
          </p>
        </Reveal>

        <div className="mx-auto mt-12 max-w-2xl">
          <Reveal>
            <div className="flex flex-col items-center gap-6 rounded-2xl border border-border/70 bg-card p-8 text-center shadow-sm ring-1 ring-foreground/[0.04] sm:flex-row sm:items-start sm:p-10 sm:text-left">
              <div className="shrink-0 rounded-full bg-gradient-to-br from-blue-600 to-violet-600 p-[3px]">
                <Avatar size="lg" className="size-20">
                  <AvatarFallback className="bg-card text-lg font-semibold text-blue-700">
                    {NURSE.initials}
                  </AvatarFallback>
                  <AvatarBadge className="bg-emerald-500" aria-label="On duty" />
                </Avatar>
              </div>

              <div className="flex-1">
                <div className="flex flex-col items-center gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-heading text-lg font-semibold text-foreground">{NURSE.name}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">{NURSE.role}</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                    <span className="size-1.5 rounded-full bg-emerald-500" />
                    On duty
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{NURSE.bio}</p>

                <div className="mt-4 flex flex-wrap justify-center gap-1.5 sm:justify-start">
                  {NURSE.focus.map((item) => (
                    <span
                      key={item}
                      className="rounded-full border border-border/70 bg-background px-2.5 py-1 text-xs text-muted-foreground"
                    >
                      {item}
                    </span>
                  ))}
                </div>

                <a
                  href={`mailto:${NURSE.email}`}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  <Mail className="size-4" />
                  Contact the clinic
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
