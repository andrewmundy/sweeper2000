import type { Metadata } from "next"
import Minesweeper from "@/components/Minesweeper"
import { dailyDate, dailyMinePositions, dailySeed, parseShared, puzzleNumber } from "@/lib/daily"

// The home page is today's daily puzzle. Render per request so the board flips at midnight Pacific.
export const dynamic = "force-dynamic"

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

// A shared result (/?d=…&t=…) gets a preview image with the player's time on it.
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const shared = parseShared(await searchParams)
  const number = puzzleNumber(shared?.date ?? dailyDate())
  const title = shared ? `Minesweeper2000 Daily #${number}: ${shared.time}s` : `Minesweeper2000 Daily #${number}`
  const description = shared
    ? "Can you sweep today's board faster?"
    : "One new Minesweeper board a day, the same for everyone. How fast can you sweep it?"
  const images = shared
    ? [{ url: `/og/daily?${new URLSearchParams({ d: shared.date, t: String(shared.time), s: String(shared.streak) })}`, width: 1200, height: 630, alt: `Daily #${number} cleared in ${shared.time}s` }]
    : undefined
  return {
    title,
    description,
    openGraph: { title, description, ...(images && { images }) },
    twitter: { card: "summary_large_image", title, description, ...(images && { images }) },
  }
}

export default function Home() {
  const date = dailyDate()
  return <Minesweeper key={date} boardSeed={dailySeed(date)} minePositions={dailyMinePositions(date)} challengeTime={null} dailyDate={date} />
}
