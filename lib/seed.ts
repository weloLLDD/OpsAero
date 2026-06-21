import "server-only"
import bcrypt from "bcryptjs"
import { getDb } from "./mongodb"
import type { FlightInput, Role } from "./types"

const COMPANIES = ["AT", "AF", "TK", "EK", "QR", "TU", "BJ", "U2"]
const AIRCRAFT = ["B738", "A320", "A332", "B789", "A319", "AT72"]
const ROUTES = ["CMN-ORY", "CMN-CDG", "CMN-IST", "CMN-DXB", "CMN-DOH", "RAK-MAD", "AGA-LGW", "TNG-BCN"]
const DELAY_CODES = ["", "", "", "WX", "TC", "AM", "ZZ"]

function rand<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}
function pad(n: number) {
  return String(n).padStart(2, "0")
}
function randomTime() {
  return `${pad(Math.floor(Math.random() * 24))}:${pad(Math.floor(Math.random() * 60))}`
}

function buildDemoFlights(): FlightInput[] {
  const flights: FlightInput[] = []
  const now = new Date()
  // 12 derniers mois
  for (let monthBack = 0; monthBack < 12; monthBack++) {
    const base = new Date(now.getFullYear(), now.getMonth() - monthBack, 1)
    const flightsThisMonth = 15 + Math.floor(Math.random() * 25)
    for (let i = 0; i < flightsThisMonth; i++) {
      const day = 1 + Math.floor(Math.random() * 27)
      const dte = `${base.getFullYear()}-${pad(base.getMonth() + 1)}-${pad(day)}`
      const cie = rand(COMPANIES)
      const isIntl = Math.random() > 0.4
      const dl1 = rand(DELAY_CODES)
      flights.push({
        dte,
        cie,
        flightNo: `${cie}${100 + Math.floor(Math.random() * 800)}`,
        ac: rand(AIRCRAFT),
        reg: `CN-${rand(["RGA", "RGB", "NMK", "ROE", "RNX"])}`,
        sta: randomTime(),
        std: randomTime(),
        aa: randomTime(),
        ad: randomTime(),
        dl1,
        dl2: "",
        dl3: "",
        dl4: "",
        t1: dl1 ? String(5 + Math.floor(Math.random() * 60)) : "",
        t2: "",
        t3: "",
        t4: "",
        pa: Math.floor(Math.random() * 180),
        pd: Math.floor(Math.random() * 180),
        pc: Math.floor(Math.random() * 30),
        fa: Math.floor(Math.random() * 5000),
        fd: Math.floor(Math.random() * 5000),
        nat: isIntl ? "International" : "National",
        route: rand(ROUTES),
        observations: "",
      })
    }
  }
  return flights
}

const DEFAULT_USERS: { username: string; name: string; password: string; role: Role }[] = [
  { username: "admin", name: "Administrateur", password: "admin123", role: "Admin" },
  { username: "superviseur", name: "Chef de Quart", password: "super123", role: "Superviseur" },
  { username: "agent", name: "Agent d'Escale", password: "agent123", role: "Agent" },
]

let seeded = false

/** Crée les utilisateurs et index par défaut si la base est vide. Idempotent. */
export async function ensureSeed() {
  if (seeded) return
  const db = await getDb()
  const users = db.collection("users")
  const count = await users.countDocuments()

  if (count === 0) {
    const docs = await Promise.all(
      DEFAULT_USERS.map(async (u) => ({
        username: u.username,
        name: u.name,
        passwordHash: await bcrypt.hash(u.password, 10),
        role: u.role,
        createdAt: new Date().toISOString(),
      })),
    )
    await users.insertMany(docs)
  }

  const flightsCount = await db.collection("flights").countDocuments()
  if (flightsCount === 0) {
    const now = new Date().toISOString()
    const demo = buildDemoFlights().map((f) => ({ ...f, createdAt: now, updatedAt: now }))
    await db.collection("flights").insertMany(demo)
  }

  await users.createIndex({ username: 1 }, { unique: true })
  await db.collection("flights").createIndex({ dte: -1 })
  await db.collection("auditLogs").createIndex({ createdAt: -1 })

  seeded = true
}
