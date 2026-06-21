export type Role = "Admin" | "Superviseur" | "Agent"

export interface User {
  _id?: string
  username: string
  name: string
  passwordHash: string
  role: Role
  createdAt: string
}

export interface SessionUser {
  id: string
  username: string
  name: string
  role: Role
}

export interface Flight {
  _id?: string
  dte: string // Date (ISO yyyy-mm-dd)
  cie: string // Compagnie
  flightNo: string // N° Vol
  ac: string // Type avion (A/C)
  reg: string // Immatriculation
  sta: string // Scheduled Time Arrival (HH:mm)
  std: string // Scheduled Time Departure (HH:mm)
  aa: string // Actual Arrival (HH:mm)
  ad: string // Actual Departure (HH:mm)
  dl1: string
  dl2: string
  dl3: string
  dl4: string
  t1: string
  t2: string
  t3: string
  t4: string
  pa: number // Passagers arrivée
  pd: number // Passagers départ
  pc: number // Passagers correspondance
  fa: number // Fret arrivée
  fd: number // Fret départ
  nat: "National" | "International"
  route: string
  observations: string
  createdAt?: string
  updatedAt?: string
}

export type FlightInput = Omit<Flight, "_id" | "createdAt" | "updatedAt">

export type AuditAction = "Création" | "Modification" | "Suppression"

export interface AuditLog {
  _id?: string
  action: AuditAction
  entity: string
  entityId: string
  summary: string
  userId: string
  username: string
  createdAt: string
}
