import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Menu, ArrowRight } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"

const NAV_LINKS = [
  { label: "Overview", href: "#home" },
  { label: "Modules", href: "#modules" },
  { label: "Clinic Nurse", href: "#team" },
  { label: "Contact", href: "#contact" },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [activeHref, setActiveHref] = useState(NAV_LINKS[0].href)

  useEffect(() => {
    const sections = NAV_LINKS.map((link) => document.querySelector(link.href)).filter(
      (el): el is HTMLElement => el !== null
    )
    if (sections.length === 0) return

    // IntersectionObserver callbacks only report entries whose state changed
    // in that batch, not every currently-intersecting element — so track
    // intersection state ourselves and recompute the active link from the
    // full picture each time, instead of just the entries in one callback.
    const intersecting = new Map<string, boolean>()

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          intersecting.set(entry.target.id, entry.isIntersecting)
        })

        const visible = sections.filter((section) => intersecting.get(section.id))
        if (visible.length === 0) {
          const lastSection = sections[sections.length - 1]
          const scrolledToBottom =
            window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
          if (scrolledToBottom) setActiveHref(`#${lastSection.id}`)
          return
        }

        const topMost = visible.reduce((a, b) =>
          a.getBoundingClientRect().top < b.getBoundingClientRect().top ? a : b
        )
        setActiveHref(`#${topMost.id}`)
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    )

    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [])

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <a href="#home" className="flex items-center gap-2.5">
          <img src="/images/logo_main.webp" alt="Eljin Corp." className="h-9 w-auto" />
          <span className="h-6 w-px bg-border" />
          <span className="font-heading text-lg font-bold tracking-tight bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
            ClinicPortal
          </span>
        </a>

        <nav className="hidden h-16 items-center gap-8 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setActiveHref(link.href)}
              className={cn(
                "flex h-full items-center border-b-2 text-sm font-medium transition-colors",
                activeHref === link.href
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <Link
          to="/login"
          className="hidden items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-sm font-medium text-white shadow-sm shadow-blue-600/25 transition-all hover:-translate-y-px hover:shadow-md hover:opacity-95 md:inline-flex"
        >
          Staff Sign In
          <ArrowRight className="size-4" />
        </Link>

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            render={
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu" />
            }
          >
            <Menu className="size-5" />
          </SheetTrigger>
          <SheetContent side="right">
            <SheetHeader>
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <div className="flex items-center gap-2.5">
                <img src="/images/logo_main.webp" alt="Eljin Corp." className="h-8 w-auto" />
                <span className="h-5 w-px bg-border" />
                <span className="font-heading text-base font-bold tracking-tight bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                  ClinicPortal
                </span>
              </div>
            </SheetHeader>
            <nav className="flex flex-col gap-1 px-4">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => {
                    setActiveHref(link.href)
                    setOpen(false)
                  }}
                  className={cn(
                    "rounded-md px-2 py-2.5 text-sm font-medium transition-colors",
                    activeHref === link.href
                      ? "bg-blue-50 text-blue-600"
                      : "text-foreground hover:bg-muted"
                  )}
                >
                  {link.label}
                </a>
              ))}
            </nav>
            <div className="mt-2 px-4">
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className={buttonVariants({ className: "w-full" })}
              >
                Staff Sign In
                <ArrowRight />
              </Link>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  )
}
