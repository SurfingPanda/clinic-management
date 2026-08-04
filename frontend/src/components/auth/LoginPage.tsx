import { useState, type FormEvent, type SVGProps } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  ShieldPlus,
  ShieldCheck,
  Mail,
  Lock,
  Loader2,
  TriangleAlert,
  Users,
  CalendarClock,
  Pill,
  BarChart3,
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { login } from "@/lib/auth"

const FEATURES = [
  {
    icon: Users,
    title: "Employee Records",
    description: "Store and manage health records securely.",
  },
  {
    icon: CalendarClock,
    title: "Clinic Visitation",
    description: "Schedule and track employee visits.",
  },
  {
    icon: Pill,
    title: "Medicine Inventory",
    description: "Manage inventory and dispense medicines.",
  },
  {
    icon: BarChart3,
    title: "Reports & Analytics",
    description: "Generate accurate reports and insights.",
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
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError("")

    try {
      await login(email, password)
      navigate("/dashboard")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-svh flex-col lg:flex-row">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-blue-50 via-background to-violet-50 lg:flex lg:w-1/2 lg:items-center lg:justify-center lg:px-16 xl:px-24">
        <div className="absolute -top-24 -left-24 -z-10 size-96 rounded-full bg-blue-200/40 blur-3xl" />
        <div className="absolute -bottom-24 -left-10 -z-10 size-96 rounded-full bg-violet-200/40 blur-3xl" />

        <div className="w-full max-w-lg">
          <Link to="/" className="inline-flex items-center gap-3">
            <img src="/images/logo_main.webp" alt="Eljin Corp." className="h-10 w-auto" />
            <span className="h-7 w-px bg-border" />
            <span className="font-heading text-xl font-bold tracking-tight bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
              ClinicPortal
            </span>
          </Link>

          <h1 className="mt-10 font-heading text-4xl font-semibold tracking-tight text-foreground xl:text-5xl">
            Better care.
            <br />
            <span className="bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
              Smarter management.
            </span>
          </h1>
          <div className="mt-4 h-1 w-14 rounded-full bg-gradient-to-r from-blue-600 to-violet-600" />

          <p className="mt-5 max-w-md text-base text-muted-foreground">
            ClinicPortal helps our clinic staff manage employee records, visitations,
            medicines, and reports in one secure place.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-4">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div key={title} className="rounded-xl bg-background p-4 shadow-sm ring-1 ring-border/60">
                <span className="flex size-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <Icon className="size-4.5" />
                </span>
                <p className="mt-3 text-sm font-semibold text-foreground">{title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{description}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="size-4 shrink-0 text-blue-600" />
            Employee health data is secure, private, and protected.
          </div>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center bg-background px-4 py-10 sm:px-8 lg:px-16 xl:px-24">
        <div className="w-full max-w-md">
          <Link to="/" className="flex items-center justify-center gap-2.5 lg:hidden">
            <img src="/images/logo_main.webp" alt="Eljin Corp." className="h-9 w-auto" />
            <span className="h-6 w-px bg-border" />
            <span className="font-heading text-lg font-bold tracking-tight bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
              ClinicPortal
            </span>
          </Link>

          <div className="mt-2 flex justify-center lg:mt-0">
            <span className="flex size-20 items-center justify-center rounded-full bg-blue-50">
              <span className="flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-lg shadow-blue-600/20">
                <ShieldPlus className="size-7" />
              </span>
            </span>
          </div>

          <h2 className="mt-4 text-center font-heading text-xl font-semibold text-foreground">
            Welcome back!
          </h2>
          <p className="mt-1 text-center text-sm text-muted-foreground">
            Sign in to continue to ClinicPortal.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
            <fieldset disabled={submitting} className="contents">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="text-sm font-medium text-foreground">
                Email address
              </label>
              <div className="relative">
                <Mail className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  className="h-11 rounded-xl pl-9"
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
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  className="h-11 rounded-xl pl-9"
                />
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
              Remember me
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
              className="mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-sm font-medium text-white shadow-lg shadow-blue-600/20 transition-transform hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-70"
            >
              {submitting ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-4" />}
              {submitting ? "Signing in…" : "Sign in"}
            </button>

            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              or
              <span className="h-px flex-1 bg-border" />
            </div>

            <button
              type="button"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-70"
            >
              <GoogleIcon className="size-4" />
              Continue with Google
            </button>
            </fieldset>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Need an account? Contact your clinic administrator for access.
          </p>
        </div>
      </div>
    </div>
  )
}
