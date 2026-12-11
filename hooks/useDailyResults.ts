"use client"

import { useCallback, useEffect, useState } from "react"
import { mergeResults, type DailyResult } from "@/lib/daily"
import type { GameState } from "@/lib/game"

const RESULTS_KEY = "ms2000_daily_results"
const GAME_KEY = "ms2000_daily_game"

const readLocal = (): DailyResult[] => {
  try {
    const stored = JSON.parse(localStorage.getItem(RESULTS_KEY) ?? "[]")
    return Array.isArray(stored)
      ? stored.filter((r) => typeof r?.date === "string" && Number.isFinite(r?.time) && Number.isFinite(r?.minesHit))
      : []
  } catch {
    return []
  }
}

/** The daily board in progress (or finished) on this browser, so a refresh doesn't reset it. */
export function loadDailyGame(date: string): GameState | null {
  try {
    const saved = JSON.parse(localStorage.getItem(GAME_KEY) ?? "null")
    return saved?.date === date && saved.state?.board ? saved.state : null
  } catch {
    return null
  }
}

export function saveDailyGame(date: string, state: GameState) {
  try {
    localStorage.setItem(GAME_KEY, JSON.stringify({ date, state }))
  } catch {}
}

type Account = {
  /** False until we know whether the player is signed in (and who they are). */
  ready: boolean
  isAuthenticated: boolean
  loadDailyResults: () => Promise<DailyResult[]>
  recordDaily: (result: DailyResult, coins: number) => Promise<void>
}

/**
 * Daily history: always kept in this browser, and also on the server for
 * signed-in players. The two are merged (server wins) so history follows a
 * player across devices and survives signing in.
 */
export function useDailyResults(account: Account) {
  const [results, setResults] = useState<DailyResult[]>([])
  const [loaded, setLoaded] = useState(false)
  const { ready, isAuthenticated, loadDailyResults, recordDaily } = account

  useEffect(() => {
    // Wait for sign-in to settle: loading before it would miss the server's history,
    // so a daily finished on another device would look unplayed here.
    if (!ready) return
    let cancelled = false
    void (async () => {
      const local = readLocal()
      const server = await loadDailyResults()
      if (cancelled) return
      setResults(mergeResults(server, local))
      setLoaded(true)
    })()
    return () => {
      cancelled = true
    }
  }, [ready, isAuthenticated, loadDailyResults])

  const record = useCallback(
    async (result: DailyResult, coins: number) => {
      const local = readLocal()
      if (!local.some((r) => r.date === result.date)) {
        localStorage.setItem(RESULTS_KEY, JSON.stringify(mergeResults(local, [result])))
      }
      setResults((prev) => (prev.some((r) => r.date === result.date) ? prev : mergeResults(prev, [result])))
      await recordDaily(result, coins)
    },
    [recordDaily],
  )

  return { results, loaded, record }
}
