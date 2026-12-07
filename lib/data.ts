import 'server-only'
import { pgTable, text, jsonb, timestamp } from 'drizzle-orm/pg-core'
import { db } from './db'
import type { DocumentRecord, Inspection } from './verification'

const records = pgTable('sitesentry_demo_records', { id: text('id').primaryKey(), kind: text('kind').notNull(), payload: jsonb('payload').notNull(), createdAt: timestamp('created_at', { withTimezone: true }).notNull() })

export async function getDemoData(): Promise<{ documents: DocumentRecord[]; inspections: Inspection[] }> {
  const rows = await db.select().from(records)
  return {
    documents: rows.filter(r => r.kind === 'document').map(r => ({ ...(r.payload as Omit<DocumentRecord, 'id'>), id: r.id })),
    inspections: rows.filter(r => r.kind === 'inspection').map(r => ({ ...(r.payload as Omit<Inspection, 'id'>), id: r.id })).sort ( (a, b) => b.date.localeCompare(a.date)),
  }
}
