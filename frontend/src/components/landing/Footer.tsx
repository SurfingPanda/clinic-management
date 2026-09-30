import { Link } from "react-router-dom"
import { MapPin, Phone, Mail, Clock } from "lucide-react"
import { Separator } from "@/components/ui/separator"

const QUICK_LINKS = [
  { label: "Overview", href: "#home" },
  { label: "Modules", href: "#modules" },
  { label: "Clinic Nurse", href: "#team" },
  { label: "Staff Sign In", href: "/login" },
]

export default function Footer() {
  return (
    <footer id="contact" className="relative border-t border-border/60 bg-card">
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-border to-transparent"
      />
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-3">
          <div>
            <div className="flex items-center gap-2.5">
              <img src="/images/logo_main.webp" alt="Eljin Corp." className="h-9 w-auto" />
              <span className="h-6 w-px bg-border" />
              <span className="font-heading text-lg font-bold tracking-tight bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                ClinicPortal
              </span>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              The internal system our company clinic uses to manage employee health records,
              vitals monitoring, certificates, and clinic supplies.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground">Quick Links</h3>
            <ul className="mt-4 space-y-2.5">
              {QUICK_LINKS.map((link) =>
                link.href.startsWith("/") ? (
                  <li key={link.href}>
                    <Link
                      to={link.href}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ) : (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </a>
                  </li>
                )
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground">Clinic Office</h3>
            <ul className="mt-4 space-y-3">
              <li className="flex items-start gap-2.5 text-sm text-muted-foreground">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                Ground Floor, Main Building — Company Clinic
              </li>
              <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                <Clock className="size-4 shrink-0 text-primary" />
                Mon–Fri, 8:00 AM – 5:00 PM
              </li>
              <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                <Phone className="size-4 shrink-0 text-primary" />
                Local ext. 1234
              </li>
              <li>
                <a
                  href="mailto:clinic@company.com"
                  className="flex items-center gap-2.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  <Mail className="size-4 shrink-0 text-primary" />
                  clinic@company.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        <Separator className="my-8" />

        <p className="text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Eljin Corp. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
