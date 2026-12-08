"use client"

import { useCallback, useEffect, useState } from "react"
import type { SupabaseClient, User } from "@supabase/supabase-js"
import { getSupabase } from "@/lib/supabase/client"
import { randomEmoji, sillyName } from "@/lib/guest"

export type SweeperUser = {
  id: string | null // null for a guest that only lives in this browser
  username: string
  emoji: string
  coin_count: number
}

// v1 stored BOTH the device id and the guest row id under this one key, so each
// overwrote the other. We read it once to carry old guests over, then stop using it.
const LEGACY_KEY = "minesweeper_user_id"
const GUEST_ROW_KEY = "ms2000_guest_row_id"
const GUEST_PROFILE_KEY = "ms2000_guest_profile"

const readGuestProfile = (): Pick<SweeperUser, "username" | "emoji"> => {
  try {
    const stored = JSON.parse(localStorage.getItem(GUEST_PROFILE_KEY) ?? "null")
    if (stored?.username && stored?.emoji) return stored
  } catch {}
  const profile = { username: sillyName(), emoji: randomEmoji() }
  localStorage.setItem(GUEST_PROFILE_KEY, JSON.stringify(profile))
  return profile
}

const legacyGuestRowId = () => localStorage.getItem(GUEST_ROW_KEY) ?? localStorage.getItem(LEGACY_KEY)

async function loadSignedInUser(sb: SupabaseClient, authUser: User): Promise<SweeperUser | null> {
  const own = await sb.from("sweeper_users").select("*").eq("auth_user_id", authUser.id).maybeSingle()
  if (own.data) return own.data

  // First sign-in on this browser: adopt the old guest row (keeps its name and coins).
  const guestId = legacyGuestRowId()
  if (guestId) {
    const claimed = await sb
      .from("sweeper_users")
      .update({ auth_user_id: authUser.id })
      .eq("id", guestId)
      .is("auth_user_id", null)
      .select()
      .maybeSingle()
    if (claimed.data) return claimed.data
  }

  const guest = readGuestProfile()
  const created = await sb
    .from("sweeper_users")
    .insert({ ...guest, auth_user_id: authUser.id, device_id: crypto.randomUUID() })
    .select()
    .maybeSingle()
  if (created.error) console.error("Could not create player", created.error)
  return created.data
}

async function loadGuest(sb: SupabaseClient | null): Promise<SweeperUser> {
  const guestId = sb ? legacyGuestRowId() : null
  if (sb && guestId) {
    // Keep the name/emoji an old guest already had. No new rows are created for guests.
    const row = await sb.from("sweeper_users").select("*").eq("id", guestId).is("auth_user_id", null).maybeSingle()
    if (row.data) {
      localStorage.setItem(GUEST_ROW_KEY, row.data.id)
      return { ...row.data, coin_count: 0 }
    }
  }
  return { id: null, coin_count: 0, ...readGuestProfile() }
}

export function useSweeperUser() {
  const [user, setUser] = useState<SweeperUser | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const sb = getSupabase()
  const userId = user?.id ?? null

  const refresh = useCallback(async () => {
    const session = sb ? (await sb.auth.getSession()).data.session : null
    if (sb && session?.user) {
      setIsAuthenticated(true)
      setUser(await loadSignedInUser(sb, session.user))
    } else {
      setIsAuthenticated(false)
      setUser(await loadGuest(sb))
    }
  }, [sb])

  useEffect(() => {
    // Defer to a microtask so the first load never sets state synchronously in the effect.
    void Promise.resolve().then(refresh)
    if (!sb) return
    const { data } = sb.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") void refresh()
    })
    return () => data.subscription.unsubscribe()
  }, [sb, refresh])

  const signInWithGoogle = useCallback(async () => {
    if (!sb) return
    const next = window.location.pathname
    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    })
    if (error) throw error
  }, [sb])

  const signOut = useCallback(async () => {
    await sb?.auth.signOut()
    await refresh() // v1 called an out-of-scope function here and crashed
  }, [sb, refresh])

  const updateProfile = useCallback(
    async (username: string, emoji: string) => {
      const name = username.trim().slice(0, 32)
      if (!name) return
      if (sb && isAuthenticated && userId) {
        const { error } = await sb.from("sweeper_users").update({ username: name, emoji }).eq("id", userId)
        if (error) return console.error("Could not update profile", error)
      } else {
        localStorage.setItem(GUEST_PROFILE_KEY, JSON.stringify({ username: name, emoji }))
      }
      setUser((u) => (u ? { ...u, username: name, emoji } : u))
    },
    [sb, isAuthenticated, userId],
  )

  /** Called once per win. Only signed-in players earn coins, as the UI says. */
  const recordWin = useCallback(
    async (seed: string, time: number, coins: number) => {
      if (!sb || !isAuthenticated || !userId) return
      const current = await sb.from("sweeper_users").select("coin_count").eq("id", userId).maybeSingle()
      if (current.error || !current.data) return console.error("Could not read coins", current.error)
      const total = current.data.coin_count + coins
      const [update, history] = await Promise.all([
        sb.from("sweeper_users").update({ coin_count: total }).eq("id", userId),
        sb.from("game_history").insert({ user_id: userId, seed, time }),
      ])
      if (update.error) console.error("Could not save coins", update.error)
      else setUser((u) => (u ? { ...u, coin_count: total } : u))
      if (history.error) console.error("Could not save game", history.error)
    },
    [sb, isAuthenticated, userId],
  )

  return {
    user,
    isAuthenticated,
    accountsEnabled: Boolean(sb),
    signInWithGoogle,
    signOut,
    updateProfile,
    recordWin,
  }
}
