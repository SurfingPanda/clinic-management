import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Menu, ArrowRight } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import CtaButton from "@/components/landing/CtaButton"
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
  const [scrolled, setScrolled] = useState(false)
  const [activeHref, setActiveHref] = useState(NAV_LINKS[0].href)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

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
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-all duration-300",
        scrolled
          ? "border-border/70 bg-background/85 shadow-sm shadow-black/[0.03] backdrop-blur-md"
          : "border-transparent bg-background/60 backdrop-blur-sm"
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <a href="#home" className="flex items-center gap-2.5">
          <img src="/images/logo_main.webp" alt="Eljin Corp." className="h-9 w-auto" />
          <span className="h-6 w-px bg-border" />
          <span className="font-heading text-lg font-bold tracking-tight bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
            ClinicPortal
          </span>
        </a>

        <nav className="hidden h-16 items-center gap-8 md:flex">
          {NAV_LINKS.map((link) => {
            const active = activeHref === link.href
            return (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setActiveHref(link.href)}
                className={cn(
                  "group/nav relative flex h-full items-center text-sm font-medium transition-colors",
                  active ? "text-blue-600" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {link.label}
                <span
                  className={cn(
                    "absolute inset-x-0 -bottom-px h-0.5 origin-left rounded-full bg-gradient-to-r from-blue-600 to-violet-600 transition-transform duration-300",
                    active ? "scale-x-100" : "scale-x-0 group-hover/nav:scale-x-100"
                  )}
                />
              </a>
            )
          })}
        </nav>

        <CtaButton className="hidden px-4 py-2 md:inline-flex" />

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
