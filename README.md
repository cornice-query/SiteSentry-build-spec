# SiteSentry

A synthetic construction-document reconciliation prototype for the Kaya AI Grand Challenge. It is not validated for construction safety and must not be used to make real site decisions.

## What works

The overview, inspection list, registry, reports and synthetic scenario runner use records stored in Neon. The deterministic engine resolves records using approval status and effective dates, reports conflicts and missing observations as uncertainty, and cites only applicable stored records. It never performs external actions. The seeded project describes a switchgear change from SWGR-204 to SWGR-205. INS-1003 produces HOLD, INS-1002 CLEAR and INS-1001 REVIEW.

Email/password accounts use Better Auth. Reviewer access is denied by default and must be explicitly provisioned in `sitesentry_reviewer_access` by a trusted administrator after verifying the account identity. Authorized reviewers can confirm or reject a recommendation with a rationale; the server checks permission and case eligibility and records an audit event. Only one decision per case is accepted. These records are synthetic and are not a production authorization or site safety system.

## Important limitations

This is an incomplete prototype. Photo upload, live AI extraction, persistent new inspections, review assignment or reopening, MCP, execution monitoring, and a measured live evaluation are not implemented. Reviewed cases remain in the recommendation list and its counts. The scenarios are fixtures, not model results. Seed data is public synthetic demonstration content; do not enter sensitive project data. The deterministic comparison is not a substitute for engineering review.

## Configuration and operation

The Neon integration supplies `DATABASE_URL` to the server. Do not expose it in client code. Install dependencies with `pnpm install`, start the app with `pnpm dev`, run the tests with `pnpm test`, and build with `pnpm build`. The demo table and records were provisioned in the connected Neon database; see `schema.sql` for a portable schema. Deploy on Vercel with the Neon integration attached. For a fresh Neon database, apply `schema.sql` followed by `seed.sql` using the Neon SQL editor; the seed is idempotent and contains only synthetic data.
