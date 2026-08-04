import { useState } from "react"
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
  { label: "Overview", href: "#home", active: true },
  { label: "Modules", href: "#modules", active: false },
  { label: "Clinic Nurse", href: "#team", active: false },
  { label: "Contact", href: "#contact", active: false },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <a href="#home" className="flex items-center gap-2.5">
          <img src="/images/logo_main.webp" alt="Eljin Corp." className="h-9 w-auto" />
          <span className="h-6 w-px bg-border" />
          <span className="font-heading text-lg font-semibold text-foreground">ClinicPortal</span>
        </a>

        <nav className="hidden h-16 items-center gap-8 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={cn(
                "flex h-full items-center border-b-2 text-sm font-medium transition-colors",
                link.active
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
          className="hidden items-center gap-1.5 rounded-full bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-sm font-medium text-white shadow-md shadow-blue-600/20 transition-transform hover:-translate-y-0.5 md:inline-flex"
        >
          Nurse Login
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
                <span className="font-heading text-base font-semibold text-foreground">ClinicPortal</span>
              </div>
            </SheetHeader>
            <nav className="flex flex-col gap-1 px-4">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="rounded-md px-2 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            <div className="mt-2 px-4">
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className={buttonVariants({ className: "w-full rounded-full" })}
              >
                Nurse Login
                <ArrowRight />
              </Link>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  )
}
