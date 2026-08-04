import { ArrowRight, ShieldPlus } from "lucide-react"
import Reveal from "@/components/landing/Reveal"

export default function CtaBanner() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
      <Reveal from="scale">
        <div className="flex flex-col items-center gap-6 rounded-3xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-10 text-center sm:flex-row sm:justify-between sm:px-10 sm:text-left">
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white">
              <ShieldPlus className="size-7" />
            </span>
            <div>
              <p className="font-heading text-xl font-semibold text-white">
                Empowering a healthier workplace.
              </p>
              <p className="mt-1 max-w-md text-sm text-blue-50">
                ClinicPortal is built for our people, so our people can focus on what matters most.
              </p>
            </div>
          </div>

          <a
            href="#modules"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-blue-700 transition-transform hover:-translate-y-0.5"
          >
            Learn More About ClinicPortal
            <ArrowRight className="size-4" />
          </a>
        </div>
      </Reveal>
    </section>
  )
}
