import { describe, expect, it } from "vitest"
import { MINES, parseSeed } from "./game"
import {
  addDays,
  computeStats,
  dailyDate,
  dailyMinePositions,
  dailySeed,
  isDailyDate,
  mergeResults,
  msUntilNextPuzzle,
  puzzleNumber,
  parseShared,
  shareUrl,
} from "./daily"

describe("daily dates", () => {
  it("rolls over at midnight Pacific, not UTC", () => {
    // 07:59 UTC on Dec 12 is 23:59 Dec 11 in Los Angeles (PST, UTC-8).
    expect(dailyDate(Date.parse("2026-12-12T07:59:00Z"))).toBe("2026-12-11")
    expect(dailyDate(Date.parse("2026-12-12T08:00:00Z"))).toBe("2026-12-12")
    // Summer time (PDT, UTC-7).
    expect(dailyDate(Date.parse("2027-07-01T06:59:00Z"))).toBe("2027-06-30")
    expect(dailyDate(Date.parse("2027-07-01T07:00:00Z"))).toBe("2027-07-01")
  })

  it("numbers puzzles from the epoch", () => {
    expect(puzzleNumber("2026-12-11")).toBe(1)
    expect(puzzleNumber("2026-12-12")).toBe(2)
    expect(puzzleNumber("2027-12-11")).toBe(366)
  })

  it("does date math across months and DST", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01")
    expect(addDays("2027-03-14", 1)).toBe("2027-03-15")
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28")
    expect(isDailyDate("2027-02-30")).toBe(false)
    expect(isDailyDate("2027-02-28")).toBe(true)
  })

  it("counts down to the next midnight Pacific", () => {
    expect(msUntilNextPuzzle(Date.parse("2026-12-12T07:59:00Z"))).toBe(60_000)
    expect(msUntilNextPuzzle(Date.parse("2026-12-12T08:00:00Z"))).toBe(86_400_000)
  })
})

describe("daily board", () => {
  it("is the same for everyone on a given day", () => {
    expect(dailySeed("2026-12-11")).toBe(dailySeed("2026-12-11"))
    expect(dailySeed("2026-12-11")).not.toBe(dailySeed("2026-12-12"))
  })

  it("never changes for a past day", () => {
    // Pinned: if this fails, every player's history now points at a different board.
    expect(dailySeed("2026-12-11")).toMatchInlineSnapshot(`"99A0F0M0b0e0f0j0s0x1115"`)
  })

  it("is always a valid board", () => {
    let date = "2026-12-11"
    for (let i = 0; i < 400; i++) {
      const positions = dailyMinePositions(date)
      expect(new Set(positions).size).toBe(MINES)
      expect(parseSeed(dailySeed(date))?.minePositions).toEqual(positions)
      date = addDays(date, 1)
    }
  })
})

describe("stats", () => {
  const r = (date: string, time = 60, minesHit = 0) => ({ date, time, minesHit })

  it("counts current and best streaks", () => {
    const results = [r("2026-12-01"), r("2026-12-02"), r("2026-12-03"), r("2026-12-08"), r("2026-12-09")]
    expect(computeStats(results, "2026-12-09")).toMatchObject({ played: 5, currentStreak: 2, maxStreak: 3 })
    // Not played today yet: yesterday's streak is still alive.
    expect(computeStats(results, "2026-12-10").currentStreak).toBe(2)
    // Missed a whole day: streak broken.
    expect(computeStats(results, "2026-12-11").currentStreak).toBe(0)
  })

  it("computes best, average and distribution", () => {
    const s = computeStats([r("2026-12-01", 25), r("2026-12-02", 61), r("2026-12-03", 200)], "2026-12-03")
    expect(s.best).toBe(25)
    expect(s.average).toBe(95)
    expect(s.distribution).toEqual([1, 0, 1, 0, 0, 1])
  })

  it("handles no games", () => {
    expect(computeStats([], "2026-12-03")).toMatchObject({ played: 0, currentStreak: 0, best: null, average: null })
  })

  it("merges server and local results, server first", () => {
    const merged = mergeResults([r("2026-12-02", 40)], [r("2026-12-02", 99), r("2026-12-01", 50)])
    expect(merged).toEqual([r("2026-12-02", 40), r("2026-12-01", 50)])
  })

  it("shares a link that round-trips", () => {
    const url = shareUrl("https://www.minesweeper2000.com", r("2026-12-12", 48, 1), 3)
    expect(url).toBe("https://www.minesweeper2000.com/?d=2026-12-12&t=48&s=3")
    const params = Object.fromEntries(new URL(url).searchParams)
    expect(parseShared(params)).toEqual({ date: "2026-12-12", time: 48, minesHit: 0, streak: 3, desktop: { color: "#008080", wallpaper: "none" } })
  })

  it("carries the sharer's background for the preview only", () => {
    const url = shareUrl("https://x.test", r("2026-12-12", 48), 0, { color: "#000080", wallpaper: "stars" })
    expect(url).toBe("https://x.test/?d=2026-12-12&t=48&bg=000080&wp=stars")
    const parsed = parseShared(Object.fromEntries(new URL(url).searchParams))
    expect(parsed?.desktop).toEqual({ color: "#000080", wallpaper: "stars" })
    // Junk falls back to the default teal.
    expect(parseShared({ d: "2026-12-12", t: "5", bg: "zzz", wp: "nope" })?.desktop).toEqual({ color: "#008080", wallpaper: "none" })
  })

  it("ignores bad shared links", () => {
    expect(parseShared({})).toBeNull()
    expect(parseShared({ d: "2026-12-12", t: "abc" })).toBeNull()
    expect(parseShared({ d: "2026-02-30", t: "5" })).toBeNull()
    expect(parseShared({ d: "2020-01-01", t: "5" })).toBeNull()
    expect(parseShared({ d: "2026-12-12", t: "5000" })).toBeNull()
  })
})
