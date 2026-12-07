export type DocumentRecord = { id: string; name: string; type: string; revision: string; status: string; effectiveDate: string; location: string; equipmentId?: string; specification?: string; quantity?: number; supersedes?: string; supersededBy?: string }
export type Inspection = { id: string; project: string; location: string; observedId: string | null; observedSpec: string | null; observedQuantity: number | null; date: string; decision: 'CLEAR' | 'REVIEW' | 'HOLD'; title: string; reviewStatus: string; observation: string; evidence: string }
export type Finding = { field: string; observed: string; expected: string; severity: 'high' | 'medium'; evidenceRefs: string[]; explanation: string }
export type Result = { decision: 'CLEAR' | 'REVIEW' | 'HOLD'; findings: Finding[]; uncertainties: string[]; documents: DocumentRecord[]; expected: Record<string, string>; recommendedAction: string }

export function applicableDocuments(documents: DocumentRecord[], location: string, date: string): DocumentRecord[] {
  const day = date.slice(0, 10)
  return documents.filter(d => {
    if (d.location !== location || d.effectiveDate > day || !['Approved', 'Superseded'].includes(d.status)) return false
    if (d.status === 'Superseded') {
      const successor = documents.find(x => x.id === d.supersededBy && x.status === 'Approved' && x.effectiveDate <= day)
      if (successor || !d.supersededBy) return false
    }
    return true
  })
}

export function verifyInspection(inspection: Inspection, documents: DocumentRecord[]): Result {
  const applicable = applicableDocuments(documents, inspection.location, inspection.date)
  const findings: Finding[] = []
  const uncertainties: string[] = []
  const expected: Record<string, string> = {}
  const fields = [
    { field: 'equipmentId', label: 'Equipment ID', observed: inspection.observedId },
    { field: 'specification', label: 'Specification', observed: inspection.observedSpec },
    { field: 'quantity', label: 'Quantity', observed: inspection.observedQuantity },
  ] as const
  for (const field of fields) {
    const sources = applicable.filter(d => d.type !== 'Change request' && d[field.field] != null)
    const values = [...new Set(sources.map(d => String(d[field.field]).trim().toUpperCase()))]
    if (!values.length) { uncertainties.push(`No applicable approved record specifies ${field.label.toLowerCase()}.`); continue }
    if (values.length > 1) { uncertainties.push(`Applicable records conflict on ${field.label.toLowerCase()}; resolve the registry before verification.`); continue }
    expected[field.field] = values[0]
    if (field.observed == null || String(field.observed).trim() === '') { uncertainties.push(`${field.label} was not legible or was not observed.`); continue }
    if (String(field.observed).trim().toUpperCase() !== values[0]) findings.push({ field: field.label, observed: String(field.observed), expected: values[0], severity: 'high', evidenceRefs: sources.map(d => d.id), explanation: `The observed ${field.label.toLowerCase()} differs from the applicable approved records.` })
  }
  const decision = findings.length ? 'HOLD' : uncertainties.length ? 'REVIEW' : 'CLEAR'
  return { decision, findings, uncertainties, documents: applicable, expected, recommendedAction: decision === 'HOLD' ? 'Request authorized verification before acceptance. A hold recommendation does not stop work.' : decision === 'REVIEW' ? 'Collect clearer evidence and request human review.' : 'Record the match and proceed through normal acceptance procedures.' }
}
