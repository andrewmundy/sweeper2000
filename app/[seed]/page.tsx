import type { Metadata } from "next"
import { redirect } from "next/navigation"
import Minesweeper from "@/components/Minesweeper"
import { newSeed, parseSeed } from "@/lib/game"

type Props = { params: Promise<{ seed: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const parsed = parseSeed((await params).seed)
  const t = parsed?.challengeTime
  const title = t != null ? `Minesweeper2000: try to beat ${t}s` : "Minesweeper2000"
  const description =
    t != null
      ? `Can you beat my Minesweeper time of ${t} seconds? Try this challenge!`
      : "Can you beat my Minesweeper time? Try this challenge!"
  return { title, description, openGraph: { title, description }, twitter: { title, description } }
}

export default async function SeededGame({ params }: Props) {
  const { seed } = await params
  const parsed = parseSeed(seed)
  if (!parsed) redirect(`/${newSeed()}`)
  return (
    <Minesweeper
      key={parsed.boardSeed}
      boardSeed={parsed.boardSeed}
      minePositions={parsed.minePositions}
      challengeTime={parsed.challengeTime}
    />
  )
}
