'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { and, desc, eq } from 'drizzle-orm'
import { boolean, jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core'
import { headers } from 'next/headers'
import { z } from 'zod'
import { verifyInspection, type DocumentRecord, type Inspection } from '@/lib/verification'

const access = pgTable('sitesentry_reviewer_access', { userId: text('user_id').primaryKey(), enabled: boolean('enabled').notNull() })
const records = pgTable('sitesentry_demo_records', { id: text('id').primaryKey(), kind: text('kind').notNull(), payload: jsonb('payload').notNull() })
const events = pgTable('sitesentry_review_events', { id: text('id').primaryKey(), inspectionId: text('inspection_id').notNull(), reviewerId: text('reviewer_id').notNull(), reviewerName: text('reviewer_name').notNull(), outcome: text('outcome').notNull(), reason: text('reason').notNull(), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow() })
const inputSchema = z.object({ inspectionId: z.string().trim().min(1).max(100), outcome: z.enum(['CONFIRMED', 'REJECTED']), reason: z.string().trim().min(10).max(2000) }).strict()

async function session() { return auth.api.getSession({ headers: await headers() }) }

export async function getReviewHistory() {
  const current = await session()
  if (!current?.user) return { authorized: false, events: [] }
  const [permission] = await db.select().from(access).where(and(eq(access.userId, current.user.id), eq(access.enabled, true)))
  if (!permission) return { authorized: false, events: [] }
  const rows = await db.select({ inspectionId: events.inspectionId, reviewerName: events.reviewerName, outcome: events.outcome, reason: events.reason, createdAt: events.createdAt }).from(events).orderBy(desc(events.createdAt))
  return { authorized: true, events: rows.map(row => ({ ...row, createdAt: row.createdAt.toISOString() })) }
}

export async function recordReview(input: unknown) {
  const parsed = inputSchema.safeParse(input)
  if (!parsed.success) return { ok: false, message: 'Provide a decision and a rationale of at least 10 characters.' }
  const current = await session()
  if (!current?.user) return { ok: false, message: 'Sign in with an authorized reviewer account.' }
  try {
    return await db.transaction(async tx => {
      const [permission] = await tx.select().from(access).where(and(eq(access.userId, current.user.id), eq(access.enabled, true))).for('update')
      if (!permission) return { ok: false, message: 'Your account is not authorized to review cases.' }
      const [inspection] = await tx.select().from(records).where(and(eq(records.id, parsed.data.inspectionId), eq(records.kind, 'inspection'))).for('update')
      if (!inspection) return { ok: false, message: 'Inspection not found.' }
      const documentRows = await tx.select().from(records).where(eq(records.kind, 'document'))
      const documents = documentRows.map(row => ({ ...(row.payload as Omit<DocumentRecord, 'id'>), id: row.id }))
      const candidate = { ...(inspection.payload as Omit<Inspection, 'id'>), id: inspection.id }
      if (verifyInspection(candidate, documents).decision === 'CLEAR') return { ok: false, message: 'This inspection does not have a finding requiring review.' }
      const [previous] = await tx.select({ id: events.id }).from(events).where(eq(events.inspectionId, inspection.id)).limit(1)
      if (previous) return { ok: false, message: 'This case has already been reviewed. Refresh to see its audit history.' }
      await tx.insert(events).values({ id: crypto.randomUUID(), inspectionId: inspection.id, reviewerId: current.user.id, reviewerName: current.user.name, outcome: parsed.data.outcome, reason: parsed.data.reason })
      return { ok: true, message: 'Review decision recorded.' }
    })
  } catch {
    return { ok: false, message: 'The review could not be saved. Please try again.' }
  }
}
