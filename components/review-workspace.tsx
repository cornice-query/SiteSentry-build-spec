'use client'

import { useState } from 'react'
import { authClient } from '@/lib/auth-client'
import { getReviewHistory, recordReview } from '@/app/actions/review'
import type { Inspection } from '@/lib/verification'

type History = Awaited<ReturnType<typeof getReviewHistory>>

export function ReviewWorkspace({ inspections }: { inspections: Inspection[] }) {
  const { data: session, isPending } = authClient.useSession()
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [history, setHistory] = useState<History | null>(null)
  const [inspectionId, setInspectionId] = useState(inspections[0]?.id ?? '')
  const [outcome, setOutcome] = useState<'CONFIRMED' | 'REJECTED'>('CONFIRMED')
  const [reason, setReason] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function authenticate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage('')
    try {
      const result = mode === 'sign-in' ? await authClient.signIn.email({ email, password }) : await authClient.signUp.email({ email, password, name })
      setMessage(result.error ? 'Unable to authenticate. Check your details and try again.' : 'Signed in. Check reviewer access to continue.')
    } catch { setMessage('Unable to authenticate. Please try again.') }
    setBusy(false)
  }
  async function load() {
    setBusy(true); setMessage('')
    try { const result = await getReviewHistory(); setHistory(result); if (!result.authorized) setMessage('This account has not been granted reviewer access.') }
    catch { setMessage('Review history is temporarily unavailable.') }
    setBusy(false)
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!window.confirm(`Record this ${outcome.toLowerCase()} decision for ${inspectionId}? This action cannot be undone.`)) return
    setBusy(true); setMessage('')
    try { const result = await recordReview({ inspectionId, outcome, reason }); setMessage(result.message); if (result.ok) { setReason(''); setHistory(await getReviewHistory()) } }
    catch { setMessage('The review could not be saved. Please try again.') }
    setBusy(false)
  }
  if (isPending) return <div className="review-access">Checking session…</div>
  return <section className="panel review-access" aria-labelledby="review-access-title">
    <h2 id="review-access-title">Reviewer access</h2>
    {!session ? <><p>Sign in to check access to the review audit trail. A trusted administrator must authorize new accounts.</p><form className="review-form" onSubmit={authenticate}>
      {mode === 'sign-up' && <label>Name<input value={name} onChange={e => setName(e.target.value)} required maxLength={100} autoComplete="name" /></label>}
      <label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required maxLength={254} autoComplete="email" /></label>
      <label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={8} autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'} /></label>
      <div className="review-actions"><button className="button primary" disabled={busy}>{mode === 'sign-in' ? 'Sign in' : 'Create account'}</button><button className="text-link" type="button" onClick={() => { setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in'); setMessage('') }}>{mode === 'sign-in' ? 'Create an account' : 'Already have an account? Sign in'}</button></div>
    </form></> : <><p>Signed in as {session.user.name}. Reviewer access must be explicitly granted by an administrator.</p><div className="review-actions"><button className="button secondary" onClick={load} disabled={busy}>Check reviewer access</button><button className="text-link" onClick={async () => { await authClient.signOut(); setHistory(null); setMessage('Signed out.') }}>Sign out</button></div>
      {history?.authorized && <><form className="review-form" onSubmit={submit}><label>Inspection<select value={inspectionId} onChange={e => setInspectionId(e.target.value)} required>{inspections.map(i => <option key={i.id} value={i.id}>{i.id} — {i.title}</option>)}</select></label><label>Decision<select value={outcome} onChange={e => setOutcome(e.target.value as 'CONFIRMED' | 'REJECTED')}><option value="CONFIRMED">Confirm recommendation</option><option value="REJECTED">Reject recommendation</option></select></label><label>Rationale<textarea value={reason} onChange={e => setReason(e.target.value)} minLength={10} maxLength={2000} required rows={3} /></label><button className="button primary" disabled={busy || !inspectionId}>Record decision</button></form><h3>Review audit history</h3>{history.events.length ? <ul className="review-history">{history.events.map((event, index) => <li key={`${event.inspectionId}-${index}`}><strong>{event.inspectionId} · {event.outcome.toLowerCase()}</strong><span>{event.reviewerName} · {new Date(event.createdAt).toLocaleString()}</span><p>{event.reason}</p></li>)}</ul> : <p>No review decisions have been recorded.</p>}</>}
    </>}
    {message && <p className="review-message" role="status">{message}</p>}
  </section>
}
