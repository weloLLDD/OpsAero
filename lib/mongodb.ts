import { MongoClient, type Db } from "mongodb"

const uri = process.env.MONGODB_URI

if (!uri) {
  throw new Error('La variable d\'environnement "MONGODB_URI" est manquante.')
}

if (!/^mongodb(\+srv)?:\/\//.test(uri)) {
  throw new Error(
    'La variable "MONGODB_URI" est invalide : elle doit commencer par "mongodb+srv://" ou "mongodb://". ' +
      "Vous avez probablement saisi uniquement le mot de passe au lieu de la chaîne de connexion complète. " +
      "Copiez la chaîne depuis Atlas > Connect > Drivers.",
  )
}

// Fail fast (5s) instead of hanging forever when the cluster is unreachable.
const options = {
  serverSelectionTimeoutMS: 5000,
  connectTimeoutMS: 5000,
}

let client: MongoClient
let clientPromise: Promise<MongoClient>

// Use a global variable in development to preserve the connection across HMR reloads.
const globalWithMongo = globalThis as typeof globalThis & {
  _mongoClientPromise?: Promise<MongoClient>
}

if (process.env.NODE_ENV === "development") {
  if (!globalWithMongo._mongoClientPromise) {
    client = new MongoClient(uri, options)
    globalWithMongo._mongoClientPromise = client.connect()
  }
  clientPromise = globalWithMongo._mongoClientPromise
} else {
  client = new MongoClient(uri, options)
  clientPromise = client.connect()
}

export async function getDb(): Promise<Db> {
  const connectedClient = await clientPromise
  return connectedClient.db("airport_ops")
}

export default clientPromise
