import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { PwaRegister } from '@/components/pwa-register'
import { APP_NAME, APP_TAGLINE } from '@/lib/config'
import './globals.css'

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

export const metadata: Metadata = {
  title: `${APP_NAME} — ${APP_TAGLINE}`,
  description: 'Ton carnet d’entraînement : séances, progression et records, série après série.',
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: 'black' },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#101211',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="fr" className="dark">
      <head>
        <link rel="manifest" href={`${BASE_PATH}/manifest.webmanifest`} />
        <link rel="apple-touch-icon" href={`${BASE_PATH}/icons/apple-touch-icon.png`} />
      </head>
      <body className="antialiased">
        {children}
        <PwaRegister />
        {/* Statistiques Vercel : uniquement quand le site est construit sur Vercel */}
        {process.env.VERCEL && <Analytics />}
      </body>
    </html>
  )
}
