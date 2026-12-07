import { SiteSentry } from '@/components/sitesentry'
import { getDemoData } from '@/lib/data'

export const dynamic = 'force-dynamic'
export default async function Page() {
  try {
    const data = await getDemoData()
    return <SiteSentry {...data} />
  } catch {
    return <main className="database-error"><h1>SiteSentry is temporarily unavailable.</h1><p>The synthetic project registry could not be loaded. Check the Neon connection and try again.</p></main>
  }
}
