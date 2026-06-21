"use client"

import useSWR from "swr"
import { useState } from "react"
import {
  Plane,
  PlaneLanding,
  PlaneTakeoff,
  Users,
  Package,
  Building2,
  Globe,
  Timer,
  AlertTriangle,
} from "lucide-react"
import { fetcher } from "@/lib/api"
import { StatCard } from "@/components/stat-card"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

interface DashboardData {
  totalFlights: number
  arrivals: number
  departures: number
  totalPax: number
  totalCargo: number
  companies: number
  national: number
  international: number
  punctualityRate: number
  delays: number
}

const nf = new Intl.NumberFormat("fr-FR")

export default function DashboardPage() {
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")

  const qs = new URLSearchParams()
  if (dateFrom) qs.set("dateFrom", dateFrom)
  if (dateTo) qs.set("dateTo", dateTo)
  const { data, isLoading } = useSWR<DashboardData>(`/api/dashboard?${qs.toString()}`, fetcher)

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Tableau de bord</h1>
        <p className="text-sm text-muted-foreground">Vue d&apos;ensemble de l&apos;activité aéroportuaire.</p>
      </div>

      {/* Filtre période */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-end">
          <div className="flex flex-1 flex-col gap-2">
            <Label htmlFor="from">Du</Label>
            <Input id="from" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          </div>
          <div className="flex flex-1 flex-col gap-2">
            <Label htmlFor="to">Au</Label>
            <Input id="to" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </div>
          <Button
            variant="outline"
            onClick={() => {
              setDateFrom("")
              setDateTo("")
            }}
          >
            Réinitialiser
          </Button>
        </CardContent>
      </Card>

      {isLoading || !data ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total des vols" value={nf.format(data.totalFlights)} icon={Plane} accent="primary" />
            <StatCard label="Arrivées" value={nf.format(data.arrivals)} icon={PlaneLanding} accent="chart-2" />
            <StatCard label="Départs" value={nf.format(data.departures)} icon={PlaneTakeoff} accent="chart-4" />
            <StatCard
              label="Taux de ponctualité"
              value={`${data.punctualityRate}%`}
              hint={`${nf.format(data.delays)} vol(s) retardé(s)`}
              icon={Timer}
              accent={data.punctualityRate >= 80 ? "chart-2" : "destructive"}
            />
            <StatCard
              label="Passagers"
              value={nf.format(data.totalPax)}
              hint="arrivée + départ + correspondance"
              icon={Users}
              accent="chart-3"
            />
            <StatCard label="Fret (kg)" value={nf.format(data.totalCargo)} icon={Package} accent="chart-4" />
            <StatCard label="Compagnies" value={nf.format(data.companies)} icon={Building2} accent="primary" />
            <StatCard
              label="Vols en retard"
              value={nf.format(data.delays)}
              icon={AlertTriangle}
              accent="destructive"
            />
          </div>

          {/* Répartition nat/intl */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Globe className="size-4 text-muted-foreground" />
                  Répartition National / International
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Distribution
                  items={[
                    { label: "National", value: data.national, color: "var(--chart-2)" },
                    { label: "International", value: data.international, color: "var(--chart-4)" },
                  ]}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Plane className="size-4 text-muted-foreground" />
                  Mouvements Arrivées / Départs
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Distribution
                  items={[
                    { label: "Arrivées", value: data.arrivals, color: "var(--chart-2)" },
                    { label: "Départs", value: data.departures, color: "var(--chart-3)" },
                  ]}
                />
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}

function Distribution({ items }: { items: { label: string; value: number; color: string }[] }) {
  const total = items.reduce((s, i) => s + i.value, 0) || 1
  return (
    <div className="flex flex-col gap-4">
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
        {items.map((i) => (
          <div
            key={i.label}
            style={{ width: `${(i.value / total) * 100}%`, backgroundColor: i.color }}
            className="h-full"
          />
        ))}
      </div>
      <div className="flex flex-col gap-2">
        {items.map((i) => (
          <div key={i.label} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2">
              <span className="size-3 rounded-sm" style={{ backgroundColor: i.color }} />
              {i.label}
            </span>
            <span className="font-medium tabular-nums">
              {nf.format(i.value)} ({Math.round((i.value / total) * 100)}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
