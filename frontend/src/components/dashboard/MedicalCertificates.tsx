import { useEffect, useMemo, useState } from "react"
import { Printer, TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import { gradientButtonClass } from "@/components/dashboard/table-kit"
import { getEmployees, type Employee } from "@/lib/employees"
import { getConsultations, type Consultation } from "@/lib/consultations"
import { getCurrentUser } from "@/lib/auth"
import { printMedicalCertificate } from "@/lib/clinicDocuments"

const today = () => new Date().toISOString().slice(0, 10)

interface FormState {
  employeeId: string
  age: string
  dateIssued: string
  diagnosis: string
  recommendation: string
  restFrom: string
  restTo: string
  purpose: string
  issuerName: string
  issuerTitle: string
  licenseNo: string
}

function initialForm(): FormState {
  return {
    employeeId: "",
    age: "",
    dateIssued: today(),
    diagnosis: "",
    recommendation: "",
    restFrom: "",
    restTo: "",
    purpose: "",
    issuerName: getCurrentUser()?.name ?? "",
    issuerTitle: "Clinic Nurse",
    licenseNo: "",
  }
}

export default function MedicalCertificates() {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [consultations, setConsultations] = useState<Consultation[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [form, setForm] = useState<FormState>(initialForm)
  const [error, setError] = useState("")

  function load() {
    setLoading(true)
    setLoadError("")
    Promise.all([getEmployees(), getConsultations()])
      .then(([emps, cons]) => {
        setEmployees(emps)
        setConsultations(cons)
      })
      .catch((err: unknown) =>
        setLoadError(err instanceof Error ? err.message : "Something went wrong. Please try again.")
      )
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const employeeOptions = useMemo(
    () => employees.map((e) => ({ value: String(e.id), label: e.name })),
    [employees]
  )
  const employee = employees.find((e) => String(e.id) === form.employeeId) ?? null

  const latestConsultation = useMemo(
    () =>
      employee
        ? consultations
            .filter((c) => c.employeeId === employee.id)
            .sort((a, b) => `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`))[0] ?? null
        : null,
    [consultations, employee]
  )

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function handlePrint() {
    if (!employee) {
      setError("Select an employee first.")
      return
    }
    if (form.restFrom && form.restTo && form.restTo < form.restFrom) {
      setError("The rest end date can't be before the start date.")
      return
    }
    if (!form.issuerName.trim()) {
      setError("Enter the name of the person issuing the certificate.")
      return
    }
    setError("")
    printMedicalCertificate({
      employeeName: employee.name,
      department: employee.department,
      age: form.age,
      dateIssued: form.dateIssued,
      diagnosis: form.diagnosis.trim(),
      recommendation: form.recommendation.trim(),
      restFrom: form.restFrom,
      restTo: form.restTo,
      purpose: form.purpose.trim(),
      issuerName: form.issuerName.trim(),
      issuerTitle: form.issuerTitle.trim(),
      licenseNo: form.licenseNo.trim(),
    })
  }

  return (
    <div>
      <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
        Medical Certificates
      </h2>
      <p className="mt-1 text-muted-foreground">
        Fill in the details, then print or save the certificate as a PDF.
      </p>

      {loading ? (
        <div className="mt-8 rounded-xl border border-dashed border-border bg-background py-24 text-center text-sm text-muted-foreground">
          Loading…
        </div>
      ) : loadError ? (
        <div className="mt-8 flex flex-col items-center rounded-xl border border-dashed border-destructive/30 bg-destructive/5 py-24 text-center">
          <TriangleAlert className="size-6 text-destructive" />
          <p className="mt-3 font-heading text-lg font-semibold text-foreground">Couldn't load employees</p>
          <p className="mt-1 text-sm text-muted-foreground">{loadError}</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={load}>
            Try again
          </Button>
        </div>
      ) : (
        <div className="mt-8 grid max-w-3xl gap-5 rounded-xl border border-border/60 bg-background p-6 shadow-sm sm:grid-cols-2">
          <div className="flex flex-col gap-2 sm:col-span-2">
            <Label htmlFor="mcEmployee">Employee</Label>
            <Select
              items={employeeOptions}
              value={form.employeeId || null}
              onValueChange={(value) => set("employeeId", value ?? "")}
            >
              <SelectTrigger id="mcEmployee" className="w-full">
                <SelectValue placeholder="Select employee" />
              </SelectTrigger>
              <SelectContent>
                {employees.map((e) => (
                  <SelectItem key={e.id} value={String(e.id)}>
                    {e.name} — {e.department}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="mcAge">Age (optional)</Label>
            <Input
              id="mcAge"
              type="number"
              min={0}
              max={120}
              value={form.age}
              onChange={(e) => set("age", e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="mcDate">Date issued</Label>
            <Input
              id="mcDate"
              type="date"
              value={form.dateIssued}
              onChange={(e) => set("dateIssued", e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2 sm:col-span-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="mcDiagnosis">Findings / diagnosis</Label>
              {latestConsultation?.diagnosis && (
                <button
                  type="button"
                  className="text-xs font-medium text-primary hover:underline"
                  onClick={() => {
                    set("diagnosis", latestConsultation.diagnosis)
                    if (!form.recommendation) set("recommendation", latestConsultation.treatmentPlan)
                  }}
                >
                  Use latest consultation ({latestConsultation.date})
                </button>
              )}
            </div>
            <Textarea
              id="mcDiagnosis"
              rows={2}
              value={form.diagnosis}
              onChange={(e) => set("diagnosis", e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="mcRestFrom">Rest from (optional)</Label>
            <Input
              id="mcRestFrom"
              type="date"
              value={form.restFrom}
              onChange={(e) => set("restFrom", e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="mcRestTo">Rest until</Label>
            <Input
              id="mcRestTo"
              type="date"
              value={form.restTo}
              min={form.restFrom || undefined}
              onChange={(e) => set("restTo", e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2 sm:col-span-2">
            <Label htmlFor="mcRecommendation">Recommendation</Label>
            <Textarea
              id="mcRecommendation"
              rows={2}
              placeholder="e.g. Fit to return to work; avoid heavy lifting for one week."
              value={form.recommendation}
              onChange={(e) => set("recommendation", e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2 sm:col-span-2">
            <Label htmlFor="mcPurpose">Purpose (optional)</Label>
            <Input
              id="mcPurpose"
              placeholder="e.g. leave of absence, return to work"
              value={form.purpose}
              onChange={(e) => set("purpose", e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="mcIssuer">Issued by</Label>
            <Input id="mcIssuer" value={form.issuerName} onChange={(e) => set("issuerName", e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="mcTitle">Title</Label>
            <Input id="mcTitle" value={form.issuerTitle} onChange={(e) => set("issuerTitle", e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="mcLicense">License no. (optional)</Label>
            <Input id="mcLicense" value={form.licenseNo} onChange={(e) => set("licenseNo", e.target.value)} />
          </div>

          {error && (
            <p className="text-sm text-destructive sm:col-span-2" role="alert">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => setForm(initialForm())}>
              Reset
            </Button>
            <Button type="button" className={gradientButtonClass} onClick={handlePrint}>
              <Printer />
              Print / Save as PDF
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
