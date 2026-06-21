"use client"

import { useState } from "react"
import useSWR from "swr"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from "recharts"
import { Download, FileSpreadsheet, Printer } from "lucide-react"
import { fetcher } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { exportRowsToExcel } from "@/lib/export"
import { cn } from "@/lib/utils"

interface ReportData {
  year: string
  years: string[]
  monthly: { month: string; flights: number; pax: number; cargo: number; delays: number }[]
  natVsIntl: { name: string; value: number }[]
  arrVsDep: { name: string; value: number }[]
  topCompanies: { name: string; value: number }[]
  topRoutes: { name: string; value: number }[]
  topAircraft: { name: string; value: number }[]
  matrix: {
    months: string[]
    rows: { company: string; values: number[]; total: number }[]
    colTotals: number[]
    grandTotal: number
  }
}

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"]

export default function ReportsPage() {
  const currentYear = String(new Date().getFullYear())
  const [year, setYear] = useState(currentYear)
  const { data, isLoading } = useSWR<ReportData>(`/api/reports?year=${year}`, fetcher)

  function handlePrint() {
    window.print()
  }

  async function handleExport() {
    if (!data) return
    await exportRowsToExcel(data.monthly, "Statistiques", `statistiques-${year}`)
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Statistiques & rapports</h1>
          <p className="text-sm text-muted-foreground">Analyse annuelle de l&apos;activité aéroportuaire.</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs text-muted-foreground">Année</Label>
            <Select value={year} onValueChange={(v) => v && setYear(v)}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(data?.years ?? [currentYear]).map((y) => (
                  <SelectItem key={y} value={y}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button variant="outline" onClick={handleExport}>
            <FileSpreadsheet className="size-4" />
            Excel
          </Button>
          <Button variant="outline" onClick={handlePrint}>
            <Printer className="size-4" />
            Imprimer
          </Button>
        </div>
      </div>

      {isLoading || !data ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-72 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {/* Évolution mensuelle des vols */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Évolution mensuelle des vols ({data.year})</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartFrame>
                <LineChart data={data.monthly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                  <Tooltip content={<ChartTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="flights"
                    name="Vols"
                    stroke="var(--chart-1)"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="delays"
                    name="Retards"
                    stroke="var(--destructive)"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ChartFrame>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Passagers par mois */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Passagers par mois</CardTitle>
              </CardHeader>
              <CardContent>
                <ChartFrame>
                  <BarChart data={data.monthly}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                    <Tooltip content={<ChartTooltip />} />
                    <Bar dataKey="pax" name="Passagers" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ChartFrame>
              </CardContent>
            </Card>

            {/* Fret par mois */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Fret par mois (kg)</CardTitle>
              </CardHeader>
              <CardContent>
                <ChartFrame>
                  <BarChart data={data.monthly}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                    <Tooltip content={<ChartTooltip />} />
                    <Bar dataKey="cargo" name="Fret" fill="var(--chart-4)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ChartFrame>
              </CardContent>
            </Card>

            {/* National vs International */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">National vs International</CardTitle>
              </CardHeader>
              <CardContent>
                <ChartFrame>
                  <PieChart>
                    <Pie
                      data={data.natVsIntl}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={3}
                    >
                      {data.natVsIntl.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                    <Legend />
                  </PieChart>
                </ChartFrame>
              </CardContent>
            </Card>

            {/* Top compagnies */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Top 5 compagnies</CardTitle>
              </CardHeader>
              <CardContent>
                <ChartFrame>
                  <BarChart data={data.topCompanies} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis type="number" stroke="var(--muted-foreground)" fontSize={12} />
                    <YAxis dataKey="name" type="category" stroke="var(--muted-foreground)" fontSize={12} width={50} />
                    <Tooltip content={<ChartTooltip />} />
                    <Bar dataKey="value" name="Vols" fill="var(--chart-1)" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ChartFrame>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <TopList title="Top 5 routes" items={data.topRoutes} unit="vols" />
            <TopList title="Top 5 types d'avion" items={data.topAircraft} unit="vols" />
          </div>

          {/* Tableau croisé : compagnie × mois */}
          <MatrixTable matrix={data.matrix} year={data.year} />
        </div>
      )}
    </div>
  )
}

function MatrixTable({ matrix, year }: { matrix: ReportData["matrix"]; year: string }) {
  const { months, rows, colTotals, grandTotal } = matrix
  const nf = new Intl.NumberFormat("fr-FR")

  async function handleExportMatrix() {
    const exportRows = rows.map((r) => {
      const obj: Record<string, string | number> = { Compagnie: r.company }
      months.forEach((m, i) => {
        obj[m] = r.values[i]
      })
      obj.Total = r.total
      return obj
    })
    const totalsRow: Record<string, string | number> = { Compagnie: "TOTAL" }
    months.forEach((m, i) => {
      totalsRow[m] = colTotals[i]
    })
    totalsRow.Total = grandTotal
    exportRows.push(totalsRow)
    await exportRowsToExcel(exportRows, "Matrice", `matrice-vols-${year}`)
  }

  // Échelle de couleur pour la "heatmap" : plus la valeur est élevée, plus la cellule est teintée
  const maxCell = Math.max(...rows.flatMap((r) => r.values), 1)

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <CardTitle className="text-base">Tableau croisé — Vols par compagnie et par mois ({year})</CardTitle>
          <p className="text-sm text-muted-foreground">Nombre de vols à l&apos;intersection compagnie × mois.</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExportMatrix} className="print:hidden">
          <FileSpreadsheet className="size-4" />
          Excel
        </Button>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucune donnée pour cette année.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="sticky left-0 bg-card font-semibold">Compagnie</TableHead>
                  {months.map((m) => (
                    <TableHead key={m} className="text-center font-medium">
                      {m}
                    </TableHead>
                  ))}
                  <TableHead className="text-right font-semibold">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.company}>
                    <TableCell className="sticky left-0 bg-card font-mono font-medium">{r.company}</TableCell>
                    {r.values.map((v, i) => (
                      <TableCell
                        key={i}
                        className={cn(
                          "text-center tabular-nums",
                          v === 0 && "text-muted-foreground/40",
                        )}
                        style={
                          v > 0
                            ? { backgroundColor: `color-mix(in oklch, var(--chart-1) ${Math.round((v / maxCell) * 70)}%, transparent)` }
                            : undefined
                        }
                      >
                        {v === 0 ? "·" : nf.format(v)}
                      </TableCell>
                    ))}
                    <TableCell className="text-right font-semibold tabular-nums">{nf.format(r.total)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell className="sticky left-0 bg-muted font-semibold">TOTAL</TableCell>
                  {colTotals.map((t, i) => (
                    <TableCell key={i} className="text-center font-semibold tabular-nums">
                      {nf.format(t)}
                    </TableCell>
                  ))}
                  <TableCell className="text-right font-bold tabular-nums">{nf.format(grandTotal)}</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function ChartFrame({ children }: { children: React.ReactElement }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  )
}

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md">
      {label && <p className="mb-1 font-medium">{label}</p>}
      {payload.map((p: any) => (
        <p key={p.dataKey} className="flex items-center gap-2">
          <span className="size-2 rounded-full" style={{ backgroundColor: p.color || p.fill }} />
          <span className="text-muted-foreground">{p.name}:</span>
          <span className="font-medium tabular-nums">{new Intl.NumberFormat("fr-FR").format(p.value)}</span>
        </p>
      ))}
    </div>
  )
}

function TopList({ title, items, unit }: { title: string; items: { name: string; value: number }[]; unit: string }) {
  const max = Math.max(...items.map((i) => i.value), 1)
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {items.length === 0 && <p className="text-sm text-muted-foreground">Aucune donnée.</p>}
        {items.map((i, idx) => (
          <div key={i.name} className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-sm">
              <span className="font-mono font-medium">{i.name}</span>
              <span className="text-muted-foreground">
                {new Intl.NumberFormat("fr-FR").format(i.value)} {unit}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full"
                style={{ width: `${(i.value / max) * 100}%`, backgroundColor: COLORS[idx % COLORS.length] }}
              />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
