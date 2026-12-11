import type { Metadata } from "next"
import Minesweeper from "@/components/Minesweeper"
import { dailyDate, dailyMinePositions, dailySeed, puzzleNumber } from "@/lib/daily"

// The home page is today's daily puzzle. Render per request so the board flips at midnight Pacific.
export const dynamic = "force-dynamic"

export async function generateMetadata(): Promise<Metadata> {
  const title = `Minesweeper2000 Daily #${puzzleNumber(dailyDate())}`
  const description = "One new Minesweeper board a day, the same for everyone. How fast can you sweep it?"
  return { title, description, openGraph: { title, description }, twitter: { title, description } }
}

export default function Home() {
  const date = dailyDate()
  return <Minesweeper key={date} boardSeed={dailySeed(date)} minePositions={dailyMinePositions(date)} challengeTime={null} dailyDate={date} />
}
