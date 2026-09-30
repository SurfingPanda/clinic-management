export function escapeHtml(value: string | number | null | undefined): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

const BASE_CSS = `
  @page { size: A4; margin: 16mm; }
  * { box-sizing: border-box; }
  body { font-family: "Segoe UI", Arial, sans-serif; color: #111827; font-size: 12px; line-height: 1.5; margin: 0; }
  h1 { font-size: 20px; margin: 0; }
  h2 { font-size: 14px; margin: 22px 0 8px; padding-bottom: 4px; border-bottom: 1px solid #d1d5db; }
  .letterhead { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #2563eb; padding-bottom: 10px; margin-bottom: 16px; }
  .org { font-size: 11px; color: #6b7280; text-align: right; }
  .title { text-align: center; font-size: 18px; font-weight: 700; letter-spacing: 1px; margin: 18px 0; text-transform: uppercase; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 24px; }
  .field .label { font-size: 9px; text-transform: uppercase; letter-spacing: .5px; color: #6b7280; }
  .field .value { border-bottom: 1px solid #9ca3af; min-height: 18px; padding-bottom: 2px; white-space: pre-wrap; }
  .kpis { display: flex; gap: 10px; margin: 12px 0; }
  .kpi { flex: 1; border: 1px solid #d1d5db; border-radius: 6px; padding: 8px 10px; }
  .kpi b { display: block; font-size: 18px; }
  table { width: 100%; border-collapse: collapse; margin-top: 6px; }
  th, td { border: 1px solid #d1d5db; padding: 4px 6px; text-align: left; vertical-align: top; }
  th { background: #f3f4f6; font-size: 10px; text-transform: uppercase; }
  tr { break-inside: avoid; }
  .empty { color: #6b7280; font-style: italic; }
  .body-text { font-size: 13px; line-height: 1.8; margin: 14px 0; text-align: justify; }
  .signatures { display: flex; justify-content: space-between; gap: 40px; margin-top: 60px; }
  .sig { flex: 1; text-align: center; }
  .sig .line { border-top: 1px solid #111827; padding-top: 4px; font-weight: 600; }
  .sig .role { font-size: 10px; color: #6b7280; }
  .footer { margin-top: 30px; font-size: 9px; color: #6b7280; border-top: 1px solid #e5e7eb; padding-top: 6px; }
`

/**
 * Prints an HTML fragment in an isolated hidden iframe, so the app's own
 * styles never leak into the printout. The browser's print dialog also offers
 * "Save as PDF".
 */
export function printDocument(title: string, bodyHtml: string): void {
  const iframe = document.createElement("iframe")
  iframe.setAttribute("aria-hidden", "true")
  iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;"
  document.body.appendChild(iframe)

  const doc = iframe.contentDocument
  const win = iframe.contentWindow
  if (!doc || !win) {
    iframe.remove()
    throw new Error("Unable to open the print preview.")
  }

  doc.open()
  doc.write(
    `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${BASE_CSS}</style></head><body>${bodyHtml}</body></html>`
  )
  doc.close()

  const cleanup = () => window.setTimeout(() => iframe.remove(), 500)
  win.addEventListener("afterprint", cleanup)

  window.setTimeout(() => {
    win.focus()
    win.print()
  }, 150)
}

export function letterhead(subtitle: string): string {
  return `<div class="letterhead">
    <div><h1>ClinicPortal</h1><div style="color:#6b7280">Eljin Corp. &mdash; Employee Clinic</div></div>
    <div class="org">${escapeHtml(subtitle)}</div>
  </div>`
}

export function field(label: string, value: string | number | null | undefined): string {
  return `<div class="field"><div class="label">${escapeHtml(label)}</div><div class="value">${escapeHtml(value)}</div></div>`
}

export function formatLongDate(date: string | null | undefined): string {
  if (!date) return ""
  return new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })
}
