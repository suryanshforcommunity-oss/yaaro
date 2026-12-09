import type { Metadata, Viewport } from 'next'
import './globals.css'
import { PWARegistration } from '@/components/PWARegistration'
import RealtimeNotificationToast from '@/components/RealtimeNotificationToast'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://yaaro.live'),
  title: {
    default: 'YAARO — Find your people. Find your place.',
    template: '%s | YAARO',
  },
  description:
    'YAARO is a zero-brokerage shared-living platform combining verified flatmate discovery, compatibility matching, room listings, shared expenses, and digital rent compacts.',
  keywords: [
    'flatmate finder India',
    'verified roommate app',
    'zero brokerage rooms',
    'shared flat Pune Mumbai Bangalore',
    'co-living compatibility',
    'YAARO',
  ],
  applicationName: 'YAARO',
  manifest: '/manifest.webmanifest',
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: 'YAARO.live',
    title: 'YAARO — Find your people. Find your place.',
    description:
      'Zero-brokerage flatmate matching, verified rooms, mutual roommate confirmation, and shared expense ledgers for Urban India.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'YAARO — Find your people. Find your place.',
    description:
      'Find compatible, verified flatmates and zero-brokerage rooms across Urban India.',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'YAARO',
  },
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: '/icons/icon-192x192.svg',
  },
}

export const viewport: Viewport = {
  themeColor: '#263F32',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Caveat:wght@400;500;600;700&family=Dancing+Script:wght@500;600;700&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;0,800;0,900;1,400;1,600;1,700;1,900&family=Plus+Jakarta+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,600;1,700&display=swap"
          rel="stylesheet"
        />
        <link rel="manifest" href="/manifest.webmanifest" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      </head>
      <body className="min-h-screen bg-cream text-deepgreen antialiased selection:bg-tomato selection:text-white font-serif">
        <PWARegistration />
        <RealtimeNotificationToast />
        {children}
      </body>
    </html>
  )
}
