import { PrismaClient } from '@prisma/client'
import { PrismaLibSQL } from '@prisma/adapter-libsql'
import { createClient } from '@libsql/client'

const globalForPrisma = global as unknown as { prisma: PrismaClient | undefined }

function createPrisma() {
  // Production (Vercel/serverless): Turso over HTTP — the local SQLite file
  // isn't bundled and the filesystem is read-only anyway.
  const tursoUrl = process.env.TURSO_DATABASE_URL
  if (tursoUrl) {
    const adapter = new PrismaLibSQL(
      createClient({
        url: tursoUrl,
        authToken: process.env.TURSO_AUTH_TOKEN,
      })
    )
    return new PrismaClient({ adapter })
  }
  return new PrismaClient()
}

export const prisma = globalForPrisma.prisma ?? createPrisma()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
