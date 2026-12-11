"use client"

import { useCallback, useEffect, useState } from "react"
import type { SupabaseClient, User } from "@supabase/supabase-js"
import { getSupabase } from "@/lib/supabase/client"
import { randomEmoji, sillyName } from "@/lib/guest"
import type { DailyResult } from "@/lib/daily"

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
    const claimed = await sb.rpc("claim_guest", { p_guest_id: guestId }).maybeSingle<SweeperUser>()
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

// Guests live only in this browser; the database is for signed-in players.
function loadGuest(): SweeperUser {
  return { id: null, coin_count: 0, ...readGuestProfile() }
}

export function useSweeperUser() {
  const [user, setUser] = useState<SweeperUser | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [ready, setReady] = useState(false)
  const sb = getSupabase()
  const userId = user?.id ?? null

  const refresh = useCallback(async () => {
    const session = sb ? (await sb.auth.getSession()).data.session : null
    if (sb && session?.user) {
      const signedIn = await loadSignedInUser(sb, session.user)
      setIsAuthenticated(true)
      setUser(signedIn)
    } else {
      setIsAuthenticated(false)
      setUser(loadGuest())
    }
    setReady(true)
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

  // Google's own button hands us an ID token; Supabase verifies it (and the nonce) directly.
  const signInWithGoogleIdToken = useCallback(
    async (token: string, nonce: string) => {
      if (!sb) return
      const { error } = await sb.auth.signInWithIdToken({ provider: "google", token, nonce })
      if (error) throw error
    },
    [sb],
  )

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

  /** Called once per win. Only signed-in players earn coins; the server decides the total. */
  const recordWin = useCallback(
    async (seed: string, time: number, coins: number) => {
      if (!sb || !isAuthenticated || !userId) return
      const { data, error } = await sb.rpc("record_win", { p_seed: seed, p_time: time, p_coins: coins })
      if (error) return console.error("Could not save win", error)
      if (typeof data === "number") setUser((u) => (u ? { ...u, coin_count: data } : u))
    },
    [sb, isAuthenticated, userId],
  )

  /** Signed-in players' daily results from the server; [] for guests. */
  const loadDailyResults = useCallback(async (): Promise<DailyResult[]> => {
    if (!sb || !isAuthenticated || !userId) return []
    const { data, error } = await sb
      .from("sweeper_daily_results")
      .select("puzzle_date, time, mines_hit")
      .eq("user_id", userId)
      .order("puzzle_date", { ascending: false })
      .limit(1000)
    if (error) {
      console.error("Could not load daily results", error)
      return []
    }
    return data.map((r) => ({ date: r.puzzle_date, time: r.time, minesHit: r.mines_hit }))
  }, [sb, isAuthenticated, userId])

  /** Save a daily finish (first one per day counts) and collect coins. */
  const recordDaily = useCallback(
    async (result: DailyResult, coins: number) => {
      if (!sb || !isAuthenticated || !userId) return
      const { data, error } = await sb.rpc("record_daily", {
        p_date: result.date,
        p_time: result.time,
        p_mines_hit: result.minesHit,
        p_coins: coins,
      })
      if (error) return console.error("Could not save daily result", error)
      if (typeof data === "number") setUser((u) => (u ? { ...u, coin_count: data } : u))
    },
    [sb, isAuthenticated, userId],
  )

  return {
    user,
    ready,
    loadDailyResults,
    recordDaily,
    isAuthenticated,
    accountsEnabled: Boolean(sb),
    signInWithGoogle,
    signInWithGoogleIdToken,
    signOut,
    updateProfile,
    recordWin,
  }
}
