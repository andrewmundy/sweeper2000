// Daily puzzle: one board per day, the same for every player.
//
// The day rolls over at midnight US Pacific time (America/Los_Angeles), the
// same for everyone, so "Daily #12" means one board worldwide. The database
// function record_daily() uses the same zone; change both together.

import { COLS, MINES, ROWS, encodeSeed } from "./game"
import { DEFAULT_DESKTOP, WALLPAPERS, type DesktopSettings } from "./desktop"

export const DAILY_TIME_ZONE = "America/Los_Angeles"
/** Daily #1. Numbers count up one per day from here. */
export const DAILY_EPOCH = "2026-12-11"

export type DailyResult = {
  /** Puzzle day, YYYY-MM-DD in DAILY_TIME_ZONE. */
  date: string
  /** Final time in seconds, penalties included. */
  time: number
  minesHit: number
}

const DAY_MS = 86_400_000

const dateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: DAILY_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

/** Today's puzzle day ("YYYY-MM-DD") for the given instant. */
export const dailyDate = (now: number = Date.now()): string => dateFormat.format(now)

const dayIndex = (date: string) => Math.round(Date.parse(`${date}T00:00:00Z`) / DAY_MS)

export const addDays = (date: string, days: number): string =>
  new Date((dayIndex(date) + days) * DAY_MS).toISOString().slice(0, 10)

export const isDailyDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && addDays(s, 0) === s

export const puzzleNumber = (date: string) => dayIndex(date) - dayIndex(DAILY_EPOCH) + 1

/** "Dec 11, 2026" without touching the viewer's own time zone. */
export const formatDailyDate = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  })

const clockParts = new Intl.DateTimeFormat("en-US", {
  timeZone: DAILY_TIME_ZONE,
  hour12: false,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
})

/** Milliseconds until the next puzzle unlocks (midnight Pacific). */
export function msUntilNextPuzzle(now: number = Date.now()): number {
  const p = Object.fromEntries(clockParts.formatToParts(now).map((x) => [x.type, x.value]))
  const elapsed = ((Number(p.hour) % 24) * 3600 + Number(p.minute) * 60 + Number(p.second)) * 1000 + (now % 1000)
  return Math.max(0, DAY_MS - elapsed)
}

// ---------------------------------------------------------------------------
// Board. Never change this: it would change every past and future daily board.
// ---------------------------------------------------------------------------

/** FNV-1a: string -> 32-bit seed. */
function hash(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** mulberry32: small, fast, deterministic PRNG. */
function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function dailyMinePositions(date: string): number[] {
  const random = mulberry32(hash(`ms2000-daily:${date}`))
  const cells = Array.from({ length: ROWS * COLS }, (_, i) => i)
  for (let i = 0; i < MINES; i++) {
    const j = i + Math.floor(random() * (cells.length - i))
    ;[cells[i], cells[j]] = [cells[j], cells[i]]
  }
  return cells.slice(0, MINES).sort((a, b) => a - b)
}

export const dailySeed = (date: string) => encodeSeed(dailyMinePositions(date))

// ---------------------------------------------------------------------------
// Stats
// ---------------------------------------------------------------------------

/** Time buckets for the distribution chart, in seconds (upper bound exclusive). */
export const BUCKETS = [
  { label: "<30s", max: 30 },
  { label: "30-59", max: 60 },
  { label: "60-89", max: 90 },
  { label: "90-119", max: 120 },
  { label: "2-3m", max: 180 },
  { label: "3m+", max: Infinity },
] as const

export type DailyStats = {
  played: number
  currentStreak: number
  maxStreak: number
  best: number | null
  average: number | null
  /** Count per BUCKETS entry. */
  distribution: number[]
}

export function computeStats(results: DailyResult[], today: string): DailyStats {
  const dates = [...new Set(results.map((r) => r.date))].sort()
  const times = results.map((r) => r.time)

  let maxStreak = 0
  let run = 0
  for (let i = 0; i < dates.length; i++) {
    run = i > 0 && addDays(dates[i - 1], 1) === dates[i] ? run + 1 : 1
    maxStreak = Math.max(maxStreak, run)
  }

  // A streak stays alive until a whole day passes without a solve.
  const played = new Set(dates)
  let currentStreak = 0
  let day = played.has(today) ? today : addDays(today, -1)
  while (played.has(day)) {
    currentStreak++
    day = addDays(day, -1)
  }

  return {
    played: dates.length,
    currentStreak,
    maxStreak,
    best: times.length ? Math.min(...times) : null,
    average: times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : null,
    distribution: BUCKETS.map((b, i) => times.filter((t) => t < b.max && t >= (BUCKETS[i - 1]?.max ?? 0)).length),
  }
}

export const bucketIndex = (time: number) => BUCKETS.findIndex((b) => time < b.max)

/** Merge two result lists, one entry per day; the first list wins on conflicts. */
export function mergeResults(primary: DailyResult[], secondary: DailyResult[]): DailyResult[] {
  const byDate = new Map<string, DailyResult>()
  for (const r of secondary) byDate.set(r.date, r)
  for (const r of primary) byDate.set(r.date, r)
  return [...byDate.values()].sort((a, b) => b.date.localeCompare(a.date))
}

/** Shared result: just a link. The preview image (og:image) shows the time. */
export function shareUrl(origin: string, result: DailyResult, streak: number, desktop: DesktopSettings = DEFAULT_DESKTOP): string {
  return `${origin}/?${sharedQuery({ ...result, streak, desktop })}`
}

/**
 * Query string for a shared result. The sharer's desktop background rides along
 * (bg, wp) so the preview image matches their screen; it only styles the image,
 * never the page the recipient opens.
 */
export function sharedQuery(r: SharedResult): URLSearchParams {
  const q = new URLSearchParams({ d: r.date, t: String(r.time) })
  if (r.streak > 1) q.set("s", String(r.streak))
  if (r.desktop.color.toLowerCase() !== DEFAULT_DESKTOP.color) q.set("bg", r.desktop.color.slice(1).toLowerCase())
  if (r.desktop.wallpaper !== DEFAULT_DESKTOP.wallpaper) q.set("wp", r.desktop.wallpaper)
  return q
}

export type SharedResult = DailyResult & { streak: number; desktop: DesktopSettings }

/** Read a shared result from a link's query string; null if anything is off. */
export function parseShared(params: Record<string, string | string[] | undefined>): SharedResult | null {
  const one = (k: string) => (typeof params[k] === "string" ? (params[k] as string) : "")
  const int = (k: string, max: number) => {
    const v = one(k)
    return /^\d{1,4}$/.test(v) && Number(v) <= max ? Number(v) : null
  }
  const date = one("d")
  const time = int("t", 999)
  if (!isDailyDate(date) || puzzleNumber(date) < 1 || time === null) return null
  const bg = one("bg")
  const wp = one("wp")
  const desktop = {
    color: /^[0-9a-f]{6}$/i.test(bg) ? `#${bg.toLowerCase()}` : DEFAULT_DESKTOP.color,
    wallpaper: WALLPAPERS.some((w) => w.id === wp) ? wp : DEFAULT_DESKTOP.wallpaper,
  }
  return { date, time, minesHit: int("m", 10) ?? 0, streak: int("s", 9999) ?? 0, desktop }
}
