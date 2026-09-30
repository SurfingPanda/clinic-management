import { Link } from "react-router-dom"
import { ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"

type CtaButtonProps = {
  label?: string
  to?: string
  variant?: "solid" | "inverted"
  className?: string
}

/**
 * Primary "Staff Sign In" action, shared by the navbar, hero, and CTA banner so
 * the gradient treatment and hover motion stay identical everywhere.
 */
export default function CtaButton({
  label = "Staff Sign In",
  to = "/login",
  variant = "solid",
  className,
}: CtaButtonProps) {
  return (
    <Link
      to={to}
      className={cn(
        "group/cta inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-all",
        variant === "solid"
          ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-sm shadow-blue-600/25 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-600/30"
          : "bg-white text-blue-700 shadow-sm hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/10",
        className
      )}
    >
      {label}
      <ArrowRight className="size-4 transition-transform group-hover/cta:translate-x-0.5" />
    </Link>
  )
}
