"use client"

import type { Flight } from "./types"

const FLIGHT_COLUMNS: { key: keyof Flight; label: string }[] = [
  { key: "dte", label: "Date" },
  { key: "cie", label: "Compagnie" },
  { key: "flightNo", label: "N° Vol" },
  { key: "ac", label: "Avion" },
  { key: "reg", label: "Immat." },
  { key: "route", label: "Route" },
  { key: "nat", label: "Nature" },
  { key: "sta", label: "STA" },
  { key: "std", label: "STD" },
  { key: "aa", label: "AA" },
  { key: "ad", label: "AD" },
  { key: "pa", label: "Pax Arr." },
  { key: "pd", label: "Pax Dép." },
  { key: "pc", label: "Pax Corr." },
  { key: "fa", label: "Fret Arr." },
  { key: "fd", label: "Fret Dép." },
]

export async function exportFlightsToExcel(flights: Flight[], filename = "vols") {
  const XLSX = await import("xlsx")
  const rows = flights.map((f) =>
    Object.fromEntries(FLIGHT_COLUMNS.map((c) => [c.label, f[c.key] ?? ""])),
  )
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "Vols")
  XLSX.writeFile(wb, `${filename}.xlsx`)
}

export async function exportFlightsToPdf(flights: Flight[], title = "Liste des vols") {
  const { default: jsPDF } = await import("jspdf")
  const autoTable = (await import("jspdf-autotable")).default
  const doc = new jsPDF({ orientation: "landscape" })

  doc.setFontSize(14)
  doc.text(title, 14, 16)
  doc.setFontSize(9)
  doc.text(`Généré le ${new Date().toLocaleString("fr-FR")} — ${flights.length} vol(s)`, 14, 22)

  autoTable(doc, {
    startY: 26,
    head: [FLIGHT_COLUMNS.map((c) => c.label)],
    body: flights.map((f) => FLIGHT_COLUMNS.map((c) => String(f[c.key] ?? ""))),
    styles: { fontSize: 7, cellPadding: 1.5 },
    headStyles: { fillColor: [37, 70, 130] },
  })

  doc.save(`${title.toLowerCase().replace(/\s+/g, "-")}.pdf`)
}

export async function exportRowsToExcel(rows: Record<string, unknown>[], sheet: string, filename: string) {
  const XLSX = await import("xlsx")
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, sheet)
  XLSX.writeFile(wb, `${filename}.xlsx`)
}
