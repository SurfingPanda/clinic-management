import { ShieldPlus } from "lucide-react"
import CtaButton from "@/components/landing/CtaButton"
import Reveal from "@/components/landing/Reveal"

export default function CtaBanner() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
      <Reveal from="scale">
        <div className="relative flex flex-col items-center gap-6 overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-12 text-center shadow-xl shadow-blue-600/20 ring-1 ring-white/10 sm:flex-row sm:justify-between sm:px-12 sm:text-left">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.35) 1px, transparent 0)",
              backgroundSize: "20px 20px",
              maskImage: "radial-gradient(ellipse at top left, black, transparent 70%)",
            }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-white/10 blur-2xl"
          />

          <div className="relative flex flex-col items-center gap-4 sm:flex-row">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white ring-1 ring-inset ring-white/20">
              <ShieldPlus className="size-7" />
            </span>
            <div>
              <p className="font-heading text-xl font-semibold text-white sm:text-2xl">
                Empowering a healthier workplace.
              </p>
              <p className="mt-1.5 max-w-md text-sm text-blue-50">
                ClinicPortal is built for our people, so our people can focus on what matters most.
              </p>
            </div>
          </div>

          <CtaButton variant="inverted" className="relative shrink-0" />
        </div>
      </Reveal>
    </section>
  )
}
