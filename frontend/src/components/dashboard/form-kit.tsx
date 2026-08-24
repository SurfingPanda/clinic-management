import type { ComponentType, ReactNode } from "react"
import { cn } from "@/lib/utils"

export const SECTION_TONES = {
  blue: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400",
  violet: "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-400",
  emerald: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400",
  amber: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
  rose: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400",
} as const

export type SectionTone = keyof typeof SECTION_TONES

export function SectionLabel({
  icon: Icon,
  tone = "blue",
  children,
}: {
  icon: ComponentType<{ className?: string }>
  tone?: SectionTone
  children: string
}) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={cn("flex size-6 shrink-0 items-center justify-center rounded-md", SECTION_TONES[tone])}
      >
        <Icon className="size-3.5" />
      </span>
      <span className="text-sm font-semibold text-foreground">{children}</span>
    </div>
  )
}

export function FormSection({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-4 rounded-xl border border-border/60 bg-muted/15 p-4", className)}>
      {children}
    </div>
  )
}

export function IconInputWrap({ icon: Icon, children }: { icon: ComponentType<{ className?: string }>; children: ReactNode }) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      {children}
    </div>
  )
}
