"use client"

import type React from "react"
import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Image from "next/image"
import { Plane, Lock, User, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { apiSend } from "@/lib/api"
import { toast } from "sonner"

export default function LoginPage() {
  const router = useRouter()
  const params = useSearchParams()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      await apiSend("/api/auth/login", "POST", { username, password })
      toast.success("Connexion réussie")
      router.push("/")
     
      router.refresh()
    } catch (err) {
      toast.error((err as Error).message || "Échec de la connexion")
      setLoading(false)
    }
  }

  function quickFill(u: string, p: string) {
    setUsername(u)
    setPassword(p)
  }

  return (
    <main className="grid min-h-svh lg:grid-cols-2">
      {/* Colonne visuelle */}
      <div className="relative hidden lg:block">
        <Image
          src="/airport-tower.png"
          alt="Vue aérienne d'un aéroport au crépuscule"
          fill
          priority
          className="object-cover"
        />
        <div className="absolute inset-0 bg-sidebar/70" />
        <div className="absolute inset-0 flex flex-col justify-between p-10 text-sidebar-foreground">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
              <Plane className="size-5" />
            </div>
            <span className="text-lg font-semibold tracking-tight">AeroOps</span>
          </div>
          <div className="max-w-md">
            <h2 className="text-balance text-3xl font-semibold leading-tight">
              Gestion des opérations aéroportuaires
            </h2>
            <p className="mt-3 text-pretty text-sm text-sidebar-foreground/80 leading-relaxed">
              Suivi des vols, statistiques en temps réel et reporting centralisé pour vos équipes d&apos;exploitation.
            </p>
          </div>
        </div>
      </div>

      {/* Colonne formulaire */}
      <div className="flex items-center justify-center p-6 lg:p-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Plane className="size-5" />
            </div>
            <span className="text-lg font-semibold tracking-tight">AeroOps</span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight">Connexion</h1>
          <p className="mt-1 text-sm text-muted-foreground">Accédez à votre espace d&apos;exploitation.</p>

          <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label htmlFor="username">Identifiant</Label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ex. admin"
                  autoComplete="username"
                  required
                  className="pl-9"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Mot de passe</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                  className="pl-9"
                />
              </div>
            </div>

            <Button type="submit" disabled={loading} className="mt-1 w-full">
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Connexion…
                </>
              ) : (
                "Se connecter"
              )}
            </Button>
          </form>

          <div className="mt-8 rounded-lg border border-border bg-muted/40 p-4">
            <p className="text-xs font-medium text-muted-foreground">Comptes de démonstration</p>
            <div className="mt-3 flex flex-col gap-2">
              {[
                { label: "Administrateur", u: "admin", p: "admin123" },
                { label: "Superviseur", u: "superviseur", p: "super123" },
                { label: "Agent", u: "agent", p: "agent123" },
              ].map((acc) => (
                <button
                  key={acc.u}
                  type="button"
                  onClick={() => quickFill(acc.u, acc.p)}
                  className="flex items-center justify-between rounded-md border border-border bg-card px-3 py-2 text-left text-xs transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  <span className="font-medium">{acc.label}</span>
                  <span className="font-mono text-muted-foreground">
                    {acc.u} / {acc.p}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
