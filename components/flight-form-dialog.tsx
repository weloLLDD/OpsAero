"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Flight, FlightInput } from "@/lib/types"
import { apiSend } from "@/lib/api"
import { toast } from "sonner"

const EMPTY: FlightInput = {
  dte: "",
  cie: "",
  flightNo: "",
  ac: "",
  reg: "",
  sta: "",
  std: "",
  aa: "",
  ad: "",
  dl1: "",
  dl2: "",
  dl3: "",
  dl4: "",
  t1: "",
  t2: "",
  t3: "",
  t4: "",
  pa: 0,
  pd: 0,
  pc: 0,
  fa: 0,
  fd: 0,
  nat: "National",
  route: "",
  observations: "",
}

export function FlightFormDialog({
  open,
  onOpenChange,
  flight,
  onSaved,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  flight?: Flight | null
  onSaved: () => void
}) {
  const [form, setForm] = useState<FlightInput>(EMPTY)
  const [saving, setSaving] = useState(false)
  const isEdit = !!flight?._id

  useEffect(() => {
    if (open) {
      if (flight) {
        const { _id, createdAt, updatedAt, ...rest } = flight
        setForm({ ...EMPTY, ...rest })
      } else {
        setForm({ ...EMPTY, dte: new Date().toISOString().slice(0, 10) })
      }
    }
  }, [open, flight])

  function set<K extends keyof FlightInput>(key: K, value: FlightInput[K]) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.dte || !form.cie || !form.flightNo) {
      toast.error("Date, compagnie et n° de vol sont obligatoires.")
      return
    }
    setSaving(true)
    try {
      if (isEdit) {
        await apiSend(`/api/flights/${flight!._id}`, "PUT", form)
        toast.success("Vol mis à jour")
      } else {
        await apiSend("/api/flights", "POST", form)
        toast.success("Vol créé")
      }
      onOpenChange(false)
      onSaved()
    } catch (err) {
      toast.error((err as Error).message || "Erreur lors de l'enregistrement")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Modifier le vol" : "Nouveau vol"}</DialogTitle>
          <DialogDescription>
            Renseignez les informations du vol. Les champs Date, Compagnie et N° de vol sont obligatoires.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <Section title="Identification">
            <Field label="Date" required>
              <Input type="date" value={form.dte} onChange={(e) => set("dte", e.target.value)} required />
            </Field>
            <Field label="Compagnie (CIE)" required>
              <Input value={form.cie} onChange={(e) => set("cie", e.target.value.toUpperCase())} placeholder="AT" required />
            </Field>
            <Field label="N° de vol" required>
              <Input value={form.flightNo} onChange={(e) => set("flightNo", e.target.value.toUpperCase())} placeholder="AT201" required />
            </Field>
            <Field label="Type avion (A/C)">
              <Input value={form.ac} onChange={(e) => set("ac", e.target.value.toUpperCase())} placeholder="B738" />
            </Field>
            <Field label="Immatriculation">
              <Input value={form.reg} onChange={(e) => set("reg", e.target.value.toUpperCase())} placeholder="CN-RGA" />
            </Field>
            <Field label="Nature">
              <Select value={form.nat} onValueChange={(v) => v && set("nat", v as FlightInput["nat"])}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="National">National</SelectItem>
                  <SelectItem value="International">International</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Route">
              <Input value={form.route} onChange={(e) => set("route", e.target.value.toUpperCase())} placeholder="CMN-ORY" />
            </Field>
          </Section>

          <Section title="Horaires">
            <Field label="STA (prévue arr.)">
              <Input type="time" value={form.sta} onChange={(e) => set("sta", e.target.value)} />
            </Field>
            <Field label="STD (prévu dép.)">
              <Input type="time" value={form.std} onChange={(e) => set("std", e.target.value)} />
            </Field>
            <Field label="AA (réelle arr.)">
              <Input type="time" value={form.aa} onChange={(e) => set("aa", e.target.value)} />
            </Field>
            <Field label="AD (réel dép.)">
              <Input type="time" value={form.ad} onChange={(e) => set("ad", e.target.value)} />
            </Field>
          </Section>

          <Section title="Retards (codes & durées)">
            <Field label="Code retard 1">
              <Input value={form.dl1} onChange={(e) => set("dl1", e.target.value.toUpperCase())} placeholder="WX" />
            </Field>
            <Field label="Durée 1 (min)">
              <Input value={form.t1} onChange={(e) => set("t1", e.target.value)} placeholder="15" />
            </Field>
            <Field label="Code retard 2">
              <Input value={form.dl2} onChange={(e) => set("dl2", e.target.value.toUpperCase())} />
            </Field>
            <Field label="Durée 2 (min)">
              <Input value={form.t2} onChange={(e) => set("t2", e.target.value)} />
            </Field>
            <Field label="Code retard 3">
              <Input value={form.dl3} onChange={(e) => set("dl3", e.target.value.toUpperCase())} />
            </Field>
            <Field label="Durée 3 (min)">
              <Input value={form.t3} onChange={(e) => set("t3", e.target.value)} />
            </Field>
            <Field label="Code retard 4">
              <Input value={form.dl4} onChange={(e) => set("dl4", e.target.value.toUpperCase())} />
            </Field>
            <Field label="Durée 4 (min)">
              <Input value={form.t4} onChange={(e) => set("t4", e.target.value)} />
            </Field>
          </Section>

          <Section title="Trafic">
            <Field label="Pax arrivée">
              <Input type="number" min={0} value={form.pa} onChange={(e) => set("pa", Number(e.target.value))} />
            </Field>
            <Field label="Pax départ">
              <Input type="number" min={0} value={form.pd} onChange={(e) => set("pd", Number(e.target.value))} />
            </Field>
            <Field label="Pax correspondance">
              <Input type="number" min={0} value={form.pc} onChange={(e) => set("pc", Number(e.target.value))} />
            </Field>
            <Field label="Fret arrivée (kg)">
              <Input type="number" min={0} value={form.fa} onChange={(e) => set("fa", Number(e.target.value))} />
            </Field>
            <Field label="Fret départ (kg)">
              <Input type="number" min={0} value={form.fd} onChange={(e) => set("fd", Number(e.target.value))} />
            </Field>
          </Section>

          <div className="flex flex-col gap-2">
            <Label htmlFor="obs">Observations</Label>
            <Input id="obs" value={form.observations} onChange={(e) => set("observations", e.target.value)} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {isEdit ? "Enregistrer" : "Créer le vol"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{children}</div>
    </div>
  )
}

function Field({
  label,
  required,
  children,
}: {
  label: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs text-muted-foreground">
        {label}
        {required && <span className="text-destructive"> *</span>}
      </Label>
      {children}
    </div>
  )
}
