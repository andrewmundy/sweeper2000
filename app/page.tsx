import { redirect } from "next/navigation"
import { newSeed } from "@/lib/game"

// Pick the board on the server so the player never sees a throwaway board flash.
export const dynamic = "force-dynamic"

export default function Home() {
  redirect(`/${newSeed()}`)
}
