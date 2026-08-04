import { Mail } from "lucide-react"
import { Avatar, AvatarFallback, AvatarBadge } from "@/components/ui/avatar"
import Reveal from "@/components/landing/Reveal"

const NURSE = {
  name: "Andrea Robles, RN",
  role: "Company Nurse",
  bio: "Andrea runs day-to-day clinic operations — checkups, vitals monitoring, medical certificates, and everything in between.",
  initials: "AR",
  tint: "bg-emerald-500",
}

export default function Doctors() {
  return (
    <section id="team" className="relative overflow-hidden bg-violet-50/50 py-20">
      <div className="absolute -left-16 bottom-0 -z-10 size-56 rounded-full bg-emerald-200/40 blur-3xl" />
      <div className="absolute -right-16 top-10 -z-10 size-56 rounded-full bg-violet-200/50 blur-3xl" />

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="font-heading text-3xl font-semibold tracking-tight text-foreground">
            Meet the{" "}
            <span className="bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
              Clinic Nurse
            </span>
          </h2>
          <p className="mt-3 text-muted-foreground">
            The nurse who keeps our company clinic running and your records in good hands.
          </p>
        </Reveal>

        <div className="mx-auto mt-12 max-w-xl">
          <Reveal>
            <div className="flex flex-col items-center gap-5 rounded-2xl border border-border/60 bg-background p-8 text-center shadow-sm sm:flex-row sm:text-left">
              <Avatar size="lg" className="size-20 shrink-0">
                <AvatarFallback className="bg-muted text-lg font-medium text-foreground">
                  {NURSE.initials}
                </AvatarFallback>
                <AvatarBadge className={`size-6 text-xs font-semibold text-white ${NURSE.tint}`}>
                  {NURSE.initials}
                </AvatarBadge>
              </Avatar>
              <div className="flex-1">
                <p className="font-heading text-lg font-medium text-foreground">{NURSE.name}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{NURSE.role}</p>
                <p className="mt-2 text-sm text-muted-foreground">{NURSE.bio}</p>
              </div>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border/60 text-muted-foreground">
                <Mail className="size-4" />
              </span>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
