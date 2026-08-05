import { API_URL, authHeaders, parseJsonError } from "@/lib/api"

export interface BloodPressureRecord {
  id: number
  date: string
  employeeName: string
  department: string
  systolic: number
  diastolic: number
  signature: string
  employeeId: number | null
}

export interface BloodPressureInput {
  date: string
  employeeName: string
  department: string
  systolic: number
  diastolic: number
  signature: string
}

export function getBpCategory(systolic: number, diastolic: number) {
  if (systolic > 180 || diastolic > 120) {
    return { label: "Hypertensive Crisis", className: "bg-destructive/10 text-destructive" }
  }
  if (systolic >= 140 || diastolic >= 90) {
    return { label: "High (Stage 2)", className: "bg-destructive/10 text-destructive" }
  }
  if (systolic >= 130 || diastolic > 80) {
    return {
      label: "High (Stage 1)",
      className: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-400",
    }
  }
  if (systolic >= 120 || diastolic === 80) {
    return {
      label: "Elevated",
      className: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-400",
    }
  }
  return { label: "Normal", className: "" }
}

export function getBpAdvice(systolic: number, diastolic: number) {
  if (systolic > 180 || diastolic > 120) {
    return "Hypertensive crisis. Have the employee rest, recheck in 5 minutes, and seek immediate medical attention if still elevated."
  }
  if (systolic >= 140 || diastolic >= 90) {
    return "Stage 2 hypertension. Advise a prompt follow-up with a physician within the month."
  }
  if (systolic >= 130 || diastolic > 80) {
    return "Stage 1 hypertension. Recheck within a week; refer to a physician if readings stay elevated."
  }
  if (systolic >= 120 || diastolic === 80) {
    return "Elevated reading. Advise lifestyle changes (diet, exercise, reduced salt) and recheck at the next visit."
  }
  return "Normal reading. No follow-up needed."
}

export async function getBloodPressureRecords(): Promise<BloodPressureRecord[]> {
  const response = await fetch(`${API_URL}/blood-pressure-records`, {
    headers: { Accept: "application/json", ...authHeaders() },
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  const body = await response.json()
  return body.data as BloodPressureRecord[]
}

export async function addBloodPressureRecord(
  input: BloodPressureInput
): Promise<BloodPressureRecord> {
  const response = await fetch(`${API_URL}/blood-pressure-records`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify(input),
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  const body = await response.json()
  return body.data as BloodPressureRecord
}

export async function updateBloodPressureRecord(
  id: number,
  input: BloodPressureInput
): Promise<BloodPressureRecord> {
  const response = await fetch(`${API_URL}/blood-pressure-records/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify(input),
  })

  if (!response.ok) {
    throw new Error(await parseJsonError(response))
  }

  const body = await response.json()
  return body.data as BloodPressureRecord
}
