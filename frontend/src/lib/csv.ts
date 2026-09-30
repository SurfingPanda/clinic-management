type CsvCell = string | number | null | undefined

function escapeCell(value: CsvCell): string {
  let text = value === null || value === undefined ? "" : String(value)

  // Neutralise spreadsheet formula injection (=, +, -, @ at the start of a cell).
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`
  }

  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** Downloads rows as a UTF-8 CSV (with BOM so Excel reads accents correctly). */
export function downloadCsv(filename: string, header: string[], rows: CsvCell[][]): void {
  const lines = [header, ...rows].map((row) => row.map(escapeCell).join(","))
  const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)

  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
