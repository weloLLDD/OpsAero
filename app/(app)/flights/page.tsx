"use client"

import { useState } from "react"
import useSWR from "swr"
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Plane,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { exportFlightsToExcel, exportFlightsToPdf } from "@/lib/export"
import { fetcher, apiSend } from "@/lib/api"
import { useAuth } from "@/hooks/use-auth"
import type { Flight } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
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
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FlightFormDialog } from "@/components/flight-form-dialog"
import { toast } from "sonner"

interface FlightsResponse {
  flights: Flight[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
}

function hasDelay(f: Flight) {
  return [f.dl1, f.dl2, f.dl3, f.dl4].some((d) => d && d.trim() !== "" && d.trim() !== "0")
}

export default function FlightsPage() {
  const { user } = useAuth()
  const canDelete = user?.role === "Admin" || user?.role === "Superviseur"

  const [search, setSearch] = useState("")
  const [cie, setCie] = useState("")
  const [nat, setNat] = useState("all")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [showFilters, setShowFilters] = useState(false)
  const [page, setPage] = useState(1)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Flight | null>(null)
  const [deleting, setDeleting] = useState<Flight | null>(null)
  const [deletingBusy, setDeletingBusy] = useState(false)

  const qs = new URLSearchParams({ page: String(page), limit: "15" })
  if (search) qs.set("search", search)
  if (cie) qs.set("cie", cie)
  if (nat !== "all") qs.set("nat", nat)
  if (dateFrom) qs.set("dateFrom", dateFrom)
  if (dateTo) qs.set("dateTo", dateTo)

  const { data, isLoading, mutate } = useSWR<FlightsResponse>(`/api/flights?${qs.toString()}`, fetcher)

  function resetFilters() {
    setSearch("")
    setCie("")
    setNat("all")
    setDateFrom("")
    setDateTo("")
    setPage(1)
  }

  function openNew() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(f: Flight) {
    setEditing(f)
    setFormOpen(true)
  }

  async function confirmDelete() {
    if (!deleting?._id) return
    setDeletingBusy(true)
    try {
      await apiSend(`/api/flights/${deleting._id}`, "DELETE")
      toast.success("Vol supprimé")
      setDeleting(null)
      mutate()
    } catch (err) {
      toast.error((err as Error).message || "Erreur lors de la suppression")
    } finally {
      setDeletingBusy(false)
    }
  }

  const [exporting, setExporting] = useState(false)

  async function handleExport(format: "pdf" | "excel") {
    setExporting(true)
    try {
      const exportQs = new URLSearchParams(qs)
      exportQs.set("page", "1")
      exportQs.set("limit", "100")
      const res = await fetcher<FlightsResponse>(`/api/flights?${exportQs.toString()}`)
      if (!res.flights.length) {
        toast.error("Aucun vol à exporter.")
        return
      }
      if (format === "excel") {
        await exportFlightsToExcel(res.flights, "vols")
      } else {
        await exportFlightsToPdf(res.flights, "Liste des vols")
      }
      toast.success("Export généré")
    } catch (err) {
      toast.error((err as Error).message || "Erreur lors de l'export")
    } finally {
      setExporting(false)
    }
  }

  const flights = data?.flights ?? []
  const pagination = data?.pagination

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Gestion des vols</h1>
          <p className="text-sm text-muted-foreground">
            Recherchez, ajoutez et gérez les enregistrements de vols.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="outline" disabled={exporting}>
                  {exporting ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
                  Exporter
                </Button>
              }
            />
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleExport("excel")}>
                <FileSpreadsheet className="size-4" />
                Excel (.xlsx)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport("pdf")}>
                <FileText className="size-4" />
                PDF
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button onClick={openNew}>
            <Plus className="size-4" />
            Nouveau vol
          </Button>
        </div>
      </div>

      {/* Recherche & filtres */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                placeholder="Rechercher par n° de vol, compagnie, immat., route, avion…"
                className="pl-9"
              />
            </div>
            <Button variant="outline" onClick={() => setShowFilters((s) => !s)}>
              <SlidersHorizontal className="size-4" />
              Filtres
            </Button>
          </div>

          {showFilters && (
            <div className="grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs text-muted-foreground">Compagnie</Label>
                <Input
                  value={cie}
                  onChange={(e) => {
                    setCie(e.target.value.toUpperCase())
                    setPage(1)
                  }}
                  placeholder="AT"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs text-muted-foreground">Nature</Label>
                <Select
                  value={nat}
                  onValueChange={(v) => {
                    if (!v) return
                    setNat(v)
                    setPage(1)
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toutes</SelectItem>
                    <SelectItem value="National">National</SelectItem>
                    <SelectItem value="International">International</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs text-muted-foreground">Du</Label>
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => {
                    setDateFrom(e.target.value)
                    setPage(1)
                  }}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs text-muted-foreground">Au</Label>
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => {
                    setDateTo(e.target.value)
                    setPage(1)
                  }}
                />
              </div>
              <div className="flex items-end">
                <Button variant="ghost" onClick={resetFilters} className="w-full">
                  Réinitialiser
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tableau */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Vol</TableHead>
                  <TableHead>Avion</TableHead>
                  <TableHead>Route</TableHead>
                  <TableHead>Nature</TableHead>
                  <TableHead className="text-right">STA/STD</TableHead>
                  <TableHead className="text-right">Pax</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={9}>
                        <Skeleton className="h-6 w-full" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : flights.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-40 text-center">
                      <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <Plane className="size-8" />
                        <p>Aucun vol trouvé.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  flights.map((f) => (
                    <TableRow key={f._id}>
                      <TableCell className="whitespace-nowrap font-medium">{f.dte}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        <span className="font-medium">{f.cie}</span>{" "}
                        <span className="text-muted-foreground">{f.flightNo}</span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <span>{f.ac || "—"}</span>
                        <span className="block text-xs text-muted-foreground">{f.reg}</span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-mono text-sm">{f.route || "—"}</TableCell>
                      <TableCell>
                        <Badge variant={f.nat === "International" ? "default" : "secondary"}>{f.nat}</Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right font-mono text-sm">
                        {f.sta || "—"} / {f.std || "—"}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{(f.pa || 0) + (f.pd || 0)}</TableCell>
                      <TableCell>
                        {hasDelay(f) ? (
                          <Badge variant="destructive">Retard</Badge>
                        ) : (
                          <Badge variant="outline" className="text-[color:var(--chart-2)]">
                            À l&apos;heure
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEdit(f)} aria-label="Modifier">
                            <Pencil className="size-4" />
                          </Button>
                          {canDelete && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleting(f)}
                              aria-label="Supprimer"
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Pagination */}
      {pagination && pagination.total > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {pagination.total} vol(s) — page {pagination.page} / {pagination.totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="size-4" />
              Précédent
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Suivant
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}

      <FlightFormDialog open={formOpen} onOpenChange={setFormOpen} flight={editing} onSaved={() => mutate()} />

      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Supprimer ce vol ?</DialogTitle>
            <DialogDescription>
              Le vol {deleting?.cie} {deleting?.flightNo} du {deleting?.dte} sera définitivement supprimé. Cette
              action est irréversible.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Annuler
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={deletingBusy}>
              Supprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
