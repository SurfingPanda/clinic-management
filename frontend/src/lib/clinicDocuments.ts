import type { VisitationRecord } from "@/lib/visitations"
import type { BloodPressureRecord } from "@/lib/bloodPressure"
import { getBpCategory } from "@/lib/bloodPressure"
import type { IncidentReport } from "@/lib/incidentReports"
import type { Medicine } from "@/lib/medicines"
import {
  escapeHtml,
  field,
  formatLongDate,
  letterhead,
  printDocument,
} from "@/lib/printDocument"

function medicineSummary(record: VisitationRecord): string {
  if (record.medicines.length === 0) return "None dispensed"
  return record.medicines
    .map((line) => `${line.medicineName ?? "Unknown"}${line.quantity ? ` x${line.quantity}` : ""}`)
    .join(", ")
}

export function printVisitationForm(record: VisitationRecord, nurseName: string): void {
  printDocument(
    `Clinic Visit - ${record.patientName}`,
    `${letterhead("Clinic Visitation Record")}
    <div class="title">Clinic Visit Form</div>
    <div class="grid">
      ${field("Patient / Employee", record.patientName)}
      ${field("Department / Designation", record.department)}
      ${field("Date of Visit", formatLongDate(record.date))}
      ${field("Time", record.time)}
    </div>
    <h2>Consultation</h2>
    <div class="grid" style="grid-template-columns:1fr">
      ${field("Complaint / Reason for Visit", record.complaint)}
      ${field("Assessment", record.assessment)}
      ${field("Medicine Dispensed", medicineSummary(record))}
      ${field("Intervention / Remarks", record.remarks)}
    </div>
    <div class="signatures">
      <div class="sig"><div class="line">${escapeHtml(record.patientName)}</div><div class="role">Employee's signature</div></div>
      <div class="sig"><div class="line">${escapeHtml(nurseName)}</div><div class="role">Attending nurse</div></div>
    </div>
    <div class="footer">Confidential medical record. Printed ${escapeHtml(new Date().toLocaleString())}.</div>`
  )
}

export interface MedicalCertificateData {
  employeeName: string
  department: string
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

export function printMedicalCertificate(data: MedicalCertificateData): void {
  const hasRest = Boolean(data.restFrom && data.restTo)
  const agePart = data.age ? `, ${escapeHtml(data.age)} years old` : ""
  const deptPart = data.department ? ` of the <b>${escapeHtml(data.department)}</b> department` : ""

  printDocument(
    `Medical Certificate - ${data.employeeName}`,
    `${letterhead("Medical Certificate")}
    <div class="title">Medical Certificate</div>
    <p style="text-align:right">Date: <b>${escapeHtml(formatLongDate(data.dateIssued))}</b></p>
    <p class="body-text"><b>TO WHOM IT MAY CONCERN:</b></p>
    <p class="body-text">
      This is to certify that <b>${escapeHtml(data.employeeName)}</b>${agePart}${deptPart}
      was seen and examined at the company clinic${data.diagnosis ? ` with the following findings / diagnosis: <b>${escapeHtml(data.diagnosis)}</b>` : ""}.
    </p>
    ${
      hasRest
        ? `<p class="body-text">The employee is advised to rest from <b>${escapeHtml(formatLongDate(data.restFrom))}</b> to <b>${escapeHtml(formatLongDate(data.restTo))}</b>.</p>`
        : ""
    }
    ${data.recommendation ? `<p class="body-text"><b>Recommendation:</b> ${escapeHtml(data.recommendation)}</p>` : ""}
    <p class="body-text">This certificate is issued upon the request of the employee${data.purpose ? ` for <b>${escapeHtml(data.purpose)}</b>` : ""}.</p>
    <div class="signatures">
      <div class="sig"></div>
      <div class="sig">
        <div class="line">${escapeHtml(data.issuerName)}</div>
        <div class="role">${escapeHtml(data.issuerTitle)}${data.licenseNo ? ` &middot; License No. ${escapeHtml(data.licenseNo)}` : ""}</div>
      </div>
    </div>
    <div class="footer">Not valid without the clinic's authorised signature. Printed ${escapeHtml(new Date().toLocaleString())}.</div>`
  )
}

function table(headers: string[], rows: string[][], emptyText: string): string {
  if (rows.length === 0) return `<p class="empty">${escapeHtml(emptyText)}</p>`
  return `<table><thead><tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead><tbody>${rows
    .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`)
    .join("")}</tbody></table>`
}

export interface ComplianceReportData {
  periodLabel: string
  generatedBy: string
  visitations: VisitationRecord[]
  bpRecords: BloodPressureRecord[]
  incidentReports: IncidentReport[]
  medicines: Medicine[]
}

export function printComplianceReport(data: ComplianceReportData): void {
  const visits = data.visitations.slice().sort((a, b) => a.date.localeCompare(b.date))
  const bps = data.bpRecords.slice().sort((a, b) => a.date.localeCompare(b.date))
  const incidents = data.incidentReports.slice().sort((a, b) => a.accidentDate.localeCompare(b.accidentDate))
  const elevated = bps.filter((r) => r.systolic >= 130 || r.diastolic > 80).length
  const reorder = data.medicines.filter((m) => m.reorderSoon).length

  printDocument(
    `Clinic Compliance Report - ${data.periodLabel}`,
    `${letterhead("Clinic Compliance Report")}
    <div class="grid">
      ${field("Reporting Period", data.periodLabel)}
      ${field("Generated", `${new Date().toLocaleString()} by ${data.generatedBy}`)}
    </div>
    <div class="kpis">
      <div class="kpi"><b>${visits.length}</b>Clinic visitations</div>
      <div class="kpi"><b>${bps.length}</b>BP checks (${elevated} elevated)</div>
      <div class="kpi"><b>${incidents.length}</b>Incident reports</div>
      <div class="kpi"><b>${reorder}</b>Medicines to reorder</div>
    </div>

    <h2>Clinic Visitations</h2>
    ${table(
      ["Date", "Employee", "Department", "Complaint", "Assessment", "Medicine"],
      visits.map((v) => [v.date, v.patientName, v.department, v.complaint, v.assessment, medicineSummary(v)]),
      "No visitations recorded for this period."
    )}

    <h2>Blood Pressure Monitoring</h2>
    ${table(
      ["Date", "Employee", "Department", "Reading", "Category"],
      bps.map((r) => [
        r.date,
        r.employeeName,
        r.department,
        `${r.systolic}/${r.diastolic}`,
        getBpCategory(r.systolic, r.diastolic).label,
      ]),
      "No BP checks recorded for this period."
    )}

    <h2>Incident Reports</h2>
    ${table(
      ["Date", "Employee", "Body Part", "Nature of Injury", "Location", "Treatment"],
      incidents.map((r) => [
        r.accidentDate,
        r.employeeName,
        r.affectedBodyPart,
        r.natureOfInjury,
        r.location,
        r.treatmentPerformed,
      ]),
      "No incidents logged for this period."
    )}

    <h2>Medicine Inventory (current snapshot)</h2>
    ${table(
      ["Medicine", "Unit", "Stock", "Expiry", "Status"],
      data.medicines.map((m) => [
        m.name,
        m.unit,
        String(m.stock),
        m.expiryDate ?? "—",
        m.isExpired ? "Expired" : m.reorderSoon ? "Reorder soon" : m.isExpiringSoon ? "Expiring soon" : "OK",
      ]),
      "No medicines on record."
    )}

    <div class="signatures">
      <div class="sig"><div class="line">${escapeHtml(data.generatedBy)}</div><div class="role">Prepared by</div></div>
      <div class="sig"><div class="line">&nbsp;</div><div class="role">Reviewed / approved by</div></div>
    </div>
    <div class="footer">Confidential. Contains employee health information &mdash; handle in accordance with company data-privacy policy.</div>`
  )
}
