import type { Metadata } from 'next'
import { Inter, Roboto_Mono } from 'next/font/google'
import { createServerComponentClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import Link from 'next/link'

const inter = Inter({ subsets: ['latin'] })
const robotoMono = Roboto_Mono({ subsets: ['latin'], weight: ['400', '700'] })

const OG_IMAGE = 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Frame%201%20(1)-uxZMLIjJ0A98b1Ykt89KGQN8qjbblB.png'

export const metadata: Metadata = {
  title: 'Minesweeper2000',
  description: 'Can you beat my Minesweeper time? Try this challenge!',
  openGraph: {
    title: 'Minesweeper2000',
    description: 'Can you beat my Minesweeper time? Try this challenge!',
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: 'Minesweeper 2000 game board with cool emoji' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Minesweeper2000',
    description: 'Can you beat my Minesweeper time? Try this challenge!',
    images: [OG_IMAGE],
  },
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const supabase = createServerComponentClient({ cookies })
  const {
    data: { session },
  } = await supabase.auth.getSession()

  return (
    <html lang="en">
      <head>
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>😎</text></svg>" />
      </head>
      <body className={`${inter.className} ${robotoMono.className}`}>
        {children}
        <footer className="mt-8 py-4 bg-gray-100">
          <div className="container mx-auto px-4 text-center">
            <Link href="/terms-of-service" className="text-blue-600 hover:underline mr-4">Terms of Service</Link>
            <Link href="/privacy-policy" className="text-blue-600 hover:underline">Privacy Policy</Link>
          </div>
        </footer>
      </body>
    </html>
  )
}

import './globals.css'
