import { Metadata } from 'next'
import Minesweeper from '../../components/minesweeper'
import { extractTimeFromSeed } from '../../utils/minesweeperUtils'

interface Props {
  params: { seed: string }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const challengeTime = extractTimeFromSeed(params.seed)

  const title = challengeTime 
    ? `Minesweeper2000 try to beat ${challengeTime}s`
    : 'Minesweeper2000'
  const description = challengeTime
    ? `Can you beat my Minesweeper time of ${challengeTime} seconds? Try this challenge!`
    : 'Can you beat my Minesweeper time? Try this challenge!'

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [
        {
          url: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Frame%201%20(1)-uxZMLIjJ0A98b1Ykt89KGQN8qjbblB.png',
          width: 1200,
          height: 630,
          alt: 'Minesweeper 2000 game board with cool emoji',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Frame%201%20(1)-uxZMLIjJ0A98b1Ykt89KGQN8qjbblB.png'],
    },
  }
}

export default function SeededGame({ params }: Props) {
  return <Minesweeper initialSeed={params.seed} />
}

