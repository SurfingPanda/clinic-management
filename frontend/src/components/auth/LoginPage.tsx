import { useState, type FormEvent, type SVGProps } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  Lock,
  ShieldCheck,
  Mail,
  Loader2,
  TriangleAlert,
  Users,
  Calendar,
  Pill,
  BarChart3,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { login } from "@/lib/auth"

const FEATURES = [
  {
    icon: Users,
    title: "Employee Records",
    description: "Centralized profiles and visit history for every employee.",
  },
  {
    icon: Calendar,
    title: "Clinic Visitation",
    description: "Log visits, consultations, and treatments as they happen.",
  },
  {
    icon: Pill,
    title: "Medicine Inventory",
    description: "Track stock, dispensing, and expiry automatically.",
  },
  {
    icon: BarChart3,
    title: "Reports & Audit Trail",
    description: "Compliance-ready analytics with a full activity log.",
  },
]

// lucide-react no longer ships brand/logo icons, so the Google mark is inlined here.
function GoogleIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" {...props}>
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.57-5.17 3.57-8.82Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.88-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.26v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28A7.2 7.2 0 0 1 4.89 12c0-.79.14-1.56.38-2.28V6.61H1.26A12 12 0 0 0 0 12c0 1.94.46 3.77 1.26 5.39l4.01-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.35.61 4.6 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.26 6.61l4.01 3.11C6.22 6.88 8.87 4.77 12 4.77Z"
      />
    </svg>
  )
}

export default function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError("")

    try {
      await login(email, password, remember)
      navigate("/dashboard")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-svh flex-col lg:flex-row">
      <div className="relative hidden overflow-hidden border-r border-border/60 bg-gradient-to-br from-slate-50 via-background to-blue-50/60 lg:flex lg:w-1/2 lg:items-center lg:justify-center lg:px-16 xl:px-24">
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(37,99,235,0.15) 1px, transparent 0)",
            backgroundSize: "22px 22px",
            maskImage: "linear-gradient(to bottom, black, transparent)",
          }}
        />
        <div className="pointer-events-none absolute -top-24 -left-16 size-96 rounded-full bg-gradient-to-br from-blue-200/50 to-violet-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-0 size-96 rounded-full bg-gradient-to-br from-violet-200/40 to-blue-100/40 blur-3xl" />

        <div className="relative w-full max-w-lg">
          <div className="flex items-center justify-between gap-4">
            <Link to="/" className="inline-flex items-center gap-3">
              <img src="/images/logo_main.webp" alt="Eljin Corp." className="h-10 w-auto" />
              <span className="h-7 w-px bg-border" />
              <span className="font-heading text-xl font-bold tracking-tight bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                ClinicPortal
              </span>
            </Link>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
              </span>
              System Operational
            </span>
          </div>

          <div className="mt-8">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-semibold tracking-wide text-blue-700 uppercase">
              <ShieldCheck className="size-3" />
              Employee Clinic Management System
            </span>
          </div>

          <h1 className="mt-4 font-heading text-3xl font-semibold tracking-tight text-foreground xl:text-4xl">
            Company clinic operations,
            <br />
            <span className="bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
              unified in one system.
            </span>
          </h1>
          <div className="mt-4 h-1 w-14 rounded-full bg-gradient-to-r from-blue-600 to-violet-600" />

          <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground">
            ClinicPortal is Eljin Corp&apos;s occupational health platform. Clinic staff use it
            to log employee visitations, consultations, and BP checks, manage medicine
            inventory, file incident reports, and generate compliance-ready analytics — all
            from one secure workspace.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-4">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="rounded-lg border border-border/70 bg-background/70 p-4 backdrop-blur-sm transition-colors hover:border-blue-200"
              >
                <span className="flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-50 to-violet-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                  <Icon className="size-4.5" />
                </span>
                <p className="mt-3 text-sm font-semibold text-foreground">{title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{description}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex items-start gap-2 border-t border-border/60 pt-5 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-blue-600" />
            <span>
              Access is restricted to authorized clinic staff. All activity is encrypted and
              logged for compliance.
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-6 bg-muted/20 px-4 py-10 sm:px-8 lg:px-16 xl:px-24">
        <div className="w-full max-w-md">
          <Link to="/" className="flex items-center justify-center gap-2.5 lg:hidden">
            <img src="/images/logo_main.webp" alt="Eljin Corp." className="h-9 w-auto" />
            <span className="h-6 w-px bg-border" />
            <span className="font-heading text-lg font-bold tracking-tight bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
              ClinicPortal
            </span>
          </Link>
          <p className="mt-2 text-center text-xs text-muted-foreground lg:hidden">
            Eljin Corp&apos;s occupational health &amp; clinic management platform.
          </p>
        </div>

        <div className="w-full max-w-md rounded-2xl border border-border/70 bg-background p-8 shadow-sm sm:p-10">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-sm">
              <Lock className="size-5" />
            </span>
            <div>
              <h2 className="font-heading text-lg font-semibold text-foreground">
                Sign in to ClinicPortal
              </h2>
              <p className="text-sm text-muted-foreground">
                Enter your staff credentials to access the internal portal.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-7 flex flex-col gap-4">
            <fieldset disabled={submitting} className="contents">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="text-sm font-medium text-foreground">
                Work Email Address
              </label>
              <div className="relative">
                <Mail className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  className="h-11 rounded-lg pl-9"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="text-sm font-medium text-foreground">
                  Password
                </label>
                <a href="#" className="text-xs font-medium text-blue-600 hover:underline">
                  Forgot password?
                </a>
              </div>
              <div className="relative">
                <Lock className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  className="h-11 rounded-lg pr-10 pl-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((show) => !show)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  tabIndex={-1}
                  className="absolute top-1/2 right-1 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <label htmlFor="remember" className="flex items-center gap-2 text-sm text-foreground">
              <input
                id="remember"
                type="checkbox"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
                className="size-4 rounded border-border accent-blue-600"
              />
              Keep me signed in for 12 hours
            </label>

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
              className="mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 text-sm font-medium text-white shadow-sm shadow-blue-600/25 transition-all hover:-translate-y-px hover:shadow-md hover:opacity-95 disabled:pointer-events-none disabled:opacity-70"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Signing in…
                </>
              ) : (
                <>
                  Sign in to Dashboard
                  <ArrowRight className="size-4" />
                </>
              )}
            </button>

            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              or
              <span className="h-px flex-1 bg-border" />
            </div>

            <button
              type="button"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-border text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-70"
            >
              <GoogleIcon className="size-4" />
              Google Workspace SSO
            </button>
            </fieldset>
          </form>
        </div>

        <p className="max-w-md text-center text-sm text-muted-foreground">
          Need account access or password reset? Contact your clinic admin.
        </p>
      </div>
    </div>
  )
}
