import type { Metadata, Viewport } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })
export const metadata: Metadata = { title: 'SiteSentry | Construction Intelligence', description: 'Evidence-backed construction inspection reconciliation. Synthetic demonstration.' }
export const viewport: Viewport = { themeColor: '#F5F6F8', colorScheme: 'light' }
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en" className={`bg-background ${geist.variable}`}><body className="font-sans antialiased">{children}</body></html> }
