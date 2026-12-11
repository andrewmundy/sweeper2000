import { describe, expect, it } from "vitest"
import {
  COLS,
  MINES,
  MINE_PENALTY,
  chord,
  coinsForWin,
  createBoard,
  elapsedSeconds,
  encodeSeed,
  initialState,
  minesLeft,
  newSeed,
  parseSeed,
  randomMinePositions,
  reveal,
  toggleFlag,
  solvedState,
} from "./game"

// The link Andrew shared.
const LIVE_SEED = "99A030C0D0G0K0S0W0Z0r12"
const MINES_AT = [3, 12, 13, 16, 20, 28, 32, 35, 53, 64]
const at = (p: number): [number, number] => [Math.floor(p / COLS), p % COLS]

describe("seeds", () => {
  it("parses existing live links unchanged", () => {
    const parsed = parseSeed(LIVE_SEED)
    expect(parsed?.minePositions).toEqual(MINES_AT)
    expect(parsed?.challengeTime).toBeNull()
  })

  it("round-trips with a challenge time", () => {
    const seed = encodeSeed(MINES_AT, 42)
    expect(seed.startsWith(LIVE_SEED)).toBe(true)
    expect(parseSeed(seed)?.challengeTime).toBe(42)
  })

  it("rejects garbage, duplicates, out-of-range cells and absurd times", () => {
    expect(parseSeed("hello")).toBeNull()
    expect(parseSeed("99A0303030303030303030303")).toBeNull()
    expect(parseSeed("99A030C0D0G0K0S0W0Z0rzz")).toBeNull()
    expect(parseSeed(`${LIVE_SEED}Tzz`)).toBeNull()
    expect(parseSeed(`${LIVE_SEED}T!`)).toBeNull()
    expect(parseSeed(`${LIVE_SEED}X1`)).toBeNull()
  })

  it("handles the letter T inside seeds (v1 bug)", () => {
    // Cell 29 encodes as "0T" and 29 seconds as "T".
    const withT = [1, 2, 3, 4, 5, 6, 7, 8, 9, 29]
    const seed = encodeSeed(withT, 29)
    expect(seed).toContain("0TT")
    const parsed = parseSeed(seed)
    expect(parsed?.minePositions).toEqual(withT)
    expect(parsed?.challengeTime).toBe(29)
  })

  it("generates valid random boards", () => {
    for (let i = 0; i < 200; i++) {
      const positions = randomMinePositions()
      expect(new Set(positions).size).toBe(MINES)
      expect(parseSeed(newSeed())).not.toBeNull()
    }
  })
})

describe("moves", () => {
  const fresh = () => initialState(MINES_AT)

  it("counts neighbours", () => {
    const b = createBoard(MINES_AT)
    expect(b[0][2].neighborMines).toBe(2) // touches mines 3 and 12
    expect(b[8][8].neighborMines).toBe(0)
  })

  it("never mutates the previous state", () => {
    const s0 = fresh()
    const snapshot = JSON.stringify(s0)
    toggleFlag(s0, 0, 0)
    reveal(s0, 8, 8, 1000)
    expect(JSON.stringify(s0)).toBe(snapshot)
  })

  it("flood-fills from an empty cell and starts the clock", () => {
    const { state, events } = reveal(fresh(), 8, 8, 5_000)
    expect(state.board[8][8].isRevealed).toBe(true)
    expect(state.board.flat().filter((c) => c.isRevealed).length).toBeGreaterThan(10)
    expect(state.startedAt).toBe(5_000)
    expect(events).toEqual(["clear"])
  })

  it("a mine costs time, not the game", () => {
    const [r, c] = at(3)
    const { state, events } = reveal(fresh(), r, c, 0)
    expect(events).toEqual(["boom"])
    expect(state.status).toBe("playing")
    expect(state.penaltySeconds).toBe(MINE_PENALTY)
    expect(minesLeft(state)).toBe(MINES - 1)
    expect(elapsedSeconds(state, 2_000)).toBe(2 + MINE_PENALTY)
  })

  it("flags toggle once per call and block reveals", () => {
    let s = toggleFlag(fresh(), 0, 0).state
    expect(s.board[0][0].isFlagged).toBe(true)
    expect(reveal(s, 0, 0, 0).state).toBe(s)
    s = toggleFlag(s, 0, 0).state
    expect(s.board[0][0].isFlagged).toBe(false)
  })

  it("lets the counter go negative when over-flagging", () => {
    let t = fresh()
    for (let c = 0; c < COLS; c++) t = toggleFlag(t, 8, c).state
    for (let c = 0; c < 3; c++) t = toggleFlag(t, 7, c).state
    expect(minesLeft(t)).toBe(MINES - 12)
  })

  it("chords when the flag count matches", () => {
    const b = createBoard(MINES_AT)
    // Find a "1" cell and the one mine next to it.
    let target: [number, number] | null = null
    let mine: [number, number] | null = null
    for (let r = 0; r < 9 && !target; r++)
      for (let c = 0; c < 9 && !target; c++) {
        if (b[r][c].isMine || b[r][c].neighborMines !== 1) continue
        for (let dr = -1; dr <= 1; dr++)
          for (let dc = -1; dc <= 1; dc++) if (b[r + dr]?.[c + dc]?.isMine) mine = [r + dr, c + dc]
        target = [r, c]
      }
    const [r, c] = target!
    let s = reveal(fresh(), r, c, 0).state
    expect(chord(s, r, c, 0).state).toBe(s) // no flag yet: nothing happens
    s = toggleFlag(s, ...mine!).state
    const after = chord(s, r, c, 0)
    expect(after.events).not.toContain("boom")
    expect(after.state.board.flat().filter((x) => x.isRevealed).length).toBeGreaterThan(
      s.board.flat().filter((x) => x.isRevealed).length,
    )
  })

  it("wins exactly once with a frozen time", () => {
    let s = fresh()
    const events: string[] = []
    for (let p = 0; p < 81; p++) {
      if (MINES_AT.includes(p)) continue
      const [r, c] = at(p)
      const res = reveal(s, r, c, 10_000 + p * 100)
      s = res.state
      events.push(...res.events)
    }
    expect(s.status).toBe("won")
    expect(events.filter((e) => e === "win")).toHaveLength(1)
    const t = s.finalTime
    expect(elapsedSeconds(s, 999_999_999)).toBe(t)
    expect(reveal(s, 0, 0, 0).state).toBe(s)
    expect(coinsForWin(s)).toBe(20)
  })

  it("docks coins for mines hit", () => {
    let s = fresh()
    for (const p of MINES_AT.slice(0, 2)) s = reveal(s, ...at(p), 0).state
    expect(coinsForWin(s)).toBe(10 + 8 - 6)
  })
})

describe("solvedState", () => {
  it("shows hit mines as exploded so the mine counter reads zero", () => {
    const s = solvedState(MINES_AT, 75, 4)
    expect(s.status).toBe("won")
    expect(minesLeft(s)).toBe(0)
    expect(s.board.flat().filter((c) => c.exploded)).toHaveLength(4)
  })
})
