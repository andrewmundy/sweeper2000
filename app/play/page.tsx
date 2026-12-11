import { redirect } from "next/navigation"
import { newSeed } from "@/lib/game"

// Free play: a fresh random board, picked on the server so no throwaway board flashes.
export const dynamic = "force-dynamic"

export default function FreePlay() {
  redirect(`/${newSeed()}`)
}
