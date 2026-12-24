// One-shot migration: creates the schema on Turso and copies every row from
// the local dev.db across. Safe to re-run (CREATE IF NOT EXISTS + INSERT OR REPLACE).
//
//   TURSO_DATABASE_URL=libsql://… TURSO_AUTH_TOKEN=… node scripts/push-to-turso.mjs
import { createClient } from '@libsql/client'
import { execSync } from 'node:child_process'

const url = process.env.TURSO_DATABASE_URL
const authToken = process.env.TURSO_AUTH_TOKEN
if (!url) {
  console.error('Set TURSO_DATABASE_URL (and TURSO_AUTH_TOKEN) first.')
  process.exit(1)
}

const ddl = execSync(
  'npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script',
  { encoding: 'utf8' }
)
  .replace(/^--.*$/gm, '')
  .replace(/CREATE TABLE/g, 'CREATE TABLE IF NOT EXISTS')

const local = createClient({ url: 'file:./prisma/dev.db' })
const remote = createClient({ url, authToken })

await remote.executeMultiple(ddl)
console.log('Schema applied.')

for (const table of ['Release', 'Submission']) {
  const { rows } = await local.execute(`SELECT * FROM "${table}"`)
  for (const row of rows) {
    const cols = Object.keys(row)
    const sql = `INSERT OR REPLACE INTO "${table}" (${cols.map((c) => `"${c}"`).join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`
    await remote.execute({ sql, args: cols.map((c) => row[c]) })
  }
  console.log(`${table}: ${rows.length} rows copied.`)
}
