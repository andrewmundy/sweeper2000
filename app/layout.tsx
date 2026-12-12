import type { Metadata, Viewport } from "next"
import { Roboto_Mono } from "next/font/google"
import Link from "next/link"
import { Analytics } from "@vercel/analytics/next"
import "./globals.css"
import { DisplayProperties } from "@/components/DisplayProperties"
import { preloadScript } from "@/lib/desktop"

const mono = Roboto_Mono({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-mono" })

export const OG_IMAGE =
  "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Frame%201%20(1)-uxZMLIjJ0A98b1Ykt89KGQN8qjbblB.png"

export const metadata: Metadata = {
  metadataBase: new URL("https://www.minesweeper2000.com"),
  title: "Minesweeper2000",
  description: "Can you beat my Minesweeper time? Try this challenge!",
  icons: {
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>😎</text></svg>",
  },
  openGraph: { images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: "Minesweeper 2000 game board" }] },
  twitter: { card: "summary_large_image", images: [OG_IMAGE] },
}

export const viewport: Viewport = { themeColor: "#008080", width: "device-width", initialScale: 1 }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={mono.variable} suppressHydrationWarning>
      <head>
        {/* Apply the saved desktop background before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: preloadScript }} />
      </head>
      <body>
        <DisplayProperties />
        {children}
        <footer className="py-4 text-center text-sm text-white/90">
          <Link href="/terms-of-service" className="mr-4 hover:underline">
            Terms of Service
          </Link>
          <Link href="/privacy-policy" className="hover:underline">
            Privacy Policy
          </Link>
        </footer>
        <Analytics />
      </body>
    </html>
  )
}
