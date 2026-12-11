// Pure Minesweeper engine. No React, no I/O, no randomness except where a
// random source is passed in, so every rule here is unit-tested.

export const ROWS = 9
export const COLS = 9
export const MINES = 10
export const MINE_PENALTY = 10
export const MAX_TIME = 999

export type Cell = {
  isMine: boolean
  isRevealed: boolean
  isFlagged: boolean
  /** A mine the player clicked on (shown as 💥). */
  exploded: boolean
  neighborMines: number
}

export type Board = Cell[][]

export type Status = "ready" | "playing" | "won"

export type GameState = {
  board: Board
  status: Status
  /** ms timestamp of the first reveal; null until the game starts. */
  startedAt: number | null
  /** Seconds added for mines clicked. */
  penaltySeconds: number
  minesHit: number
  /** Frozen final time once the game is won. */
  finalTime: number | null
}

/** Something the UI should react to (sound, penalty flash). */
export type GameEvent = "flag" | "unflag" | "clear" | "boom" | "win"

// ---------------------------------------------------------------------------
// Seeds: "<rows><cols><mines><pos,2 chars each>[T<time>]", all base62.
// Example: 99A030C0D0G0K0S0W0Z0r12 is 9x9 with 10 mines. Unchanged from v1 so
// existing challenge links keep working.
// ---------------------------------------------------------------------------

const BASE62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"

export const encodeBase62 = (num: number): string => {
  if (!Number.isInteger(num) || num < 0) throw new Error(`Cannot encode ${num}`)
  if (num === 0) return "0"
  let out = ""
  while (num > 0) {
    out = BASE62[num % 62] + out
    num = Math.floor(num / 62)
  }
  return out
}

/** Returns NaN for any character outside the alphabet. */
export const decodeBase62 = (str: string): number => {
  if (!str) return Number.NaN
  let n = 0
  for (const ch of str) {
    const v = BASE62.indexOf(ch)
    if (v === -1) return Number.NaN
    n = n * 62 + v
  }
  return n
}

export type ParsedSeed = {
  boardSeed: string
  minePositions: number[]
  /** Challenge time in seconds, if the link carries one and it is sane. */
  challengeTime: number | null
}

export function parseSeed(seed: string): ParsedSeed | null {
  let raw: string
  try {
    raw = decodeURIComponent(seed)
  } catch {
    return null
  }
  const rows = decodeBase62(raw[0] ?? "")
  const cols = decodeBase62(raw[1] ?? "")
  const mines = decodeBase62(raw[2] ?? "")
  if (rows !== ROWS || cols !== COLS || mines !== MINES) return null

  // Split by length, not on "T": "T" is also a base62 digit (cell 29, or a
  // 29-second time), and v1's split("T") broke those boards and challenge links.
  const boardLength = 3 + mines * 2
  const boardSeed = raw.slice(0, boardLength)
  const tail = raw.slice(boardLength)
  if (boardSeed.length !== boardLength) return null
  if (tail !== "" && (tail[0] !== "T" || tail.length < 2)) return null

  const positions: number[] = []
  for (let i = 3; i < boardLength; i += 2) {
    const pos = decodeBase62(boardSeed.slice(i, i + 2))
    if (Number.isNaN(pos) || pos >= rows * cols) return null
    positions.push(pos)
  }
  if (new Set(positions).size !== positions.length) return null

  let challengeTime: number | null = null
  if (tail) {
    const t = decodeBase62(tail.slice(1))
    if (Number.isNaN(t) || t > MAX_TIME) return null
    challengeTime = t
  }
  return { boardSeed, minePositions: positions, challengeTime }
}

export function encodeSeed(minePositions: number[], time?: number): string {
  const head = encodeBase62(ROWS) + encodeBase62(COLS) + encodeBase62(MINES)
  const body = [...minePositions]
    .sort((a, b) => a - b)
    .map((p) => encodeBase62(p).padStart(2, "0"))
    .join("")
  return time === undefined ? head + body : `${head}${body}T${encodeBase62(time)}`
}

export function randomMinePositions(random: () => number = Math.random): number[] {
  // Partial Fisher-Yates: uniform, no retry loop.
  const cells = Array.from({ length: ROWS * COLS }, (_, i) => i)
  for (let i = 0; i < MINES; i++) {
    const j = i + Math.floor(random() * (cells.length - i))
    ;[cells[i], cells[j]] = [cells[j], cells[i]]
  }
  return cells.slice(0, MINES).sort((a, b) => a - b)
}

export const newSeed = (random?: () => number) => encodeSeed(randomMinePositions(random))

// ---------------------------------------------------------------------------
// Board
// ---------------------------------------------------------------------------

const neighbors = (row: number, col: number): [number, number][] => {
  const out: [number, number][] = []
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue
      const r = row + dr
      const c = col + dc
      if (r >= 0 && r < ROWS && c >= 0 && c < COLS) out.push([r, c])
    }
  return out
}

export function createBoard(minePositions: number[]): Board {
  const mines = new Set(minePositions)
  const board: Board = Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLS }, (_, c) => ({
      isMine: mines.has(r * COLS + c),
      isRevealed: false,
      isFlagged: false,
      exploded: false,
      neighborMines: 0,
    })),
  )
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      board[r][c].neighborMines = neighbors(r, c).filter(([nr, nc]) => board[nr][nc].isMine).length
  return board
}

export function initialState(minePositions: number[]): GameState {
  return {
    board: createBoard(minePositions),
    status: "ready",
    startedAt: null,
    penaltySeconds: 0,
    minesHit: 0,
    finalTime: null,
  }
}

const cloneBoard = (board: Board): Board => board.map((row) => row.map((cell) => ({ ...cell })))

export const isWon = (board: Board) => board.every((row) => row.every((c) => c.isMine || c.isRevealed))

export const flagsPlaced = (board: Board) => board.flat().filter((c) => c.isFlagged).length

/** Mines still unaccounted for: may go negative if the player over-flags. */
export const minesLeft = (s: GameState) => MINES - flagsPlaced(s.board) - s.minesHit

export function elapsedSeconds(s: GameState, now: number): number {
  if (s.finalTime !== null) return s.finalTime
  if (s.startedAt === null) return Math.min(MAX_TIME, s.penaltySeconds)
  return Math.min(MAX_TIME, Math.floor((now - s.startedAt) / 1000) + s.penaltySeconds)
}

/** Coins for a win: 10 + unused flags - 3 per mine hit, never negative. */
export const coinsForWin = (s: GameState) => Math.max(0, 10 + Math.max(0, minesLeft(s)) - s.minesHit * 3)

// ---------------------------------------------------------------------------
// Moves. Each returns a new state (never mutates) plus the events it caused.
// ---------------------------------------------------------------------------

export type MoveResult = { state: GameState; events: GameEvent[] }

const unchanged = (state: GameState): MoveResult => ({ state, events: [] })

function flood(board: Board, row: number, col: number) {
  const stack: [number, number][] = [[row, col]]
  while (stack.length) {
    const [r, c] = stack.pop()!
    const cell = board[r][c]
    if (cell.isRevealed || cell.isFlagged) continue
    cell.isRevealed = true
    if (!cell.isMine && cell.neighborMines === 0) stack.push(...neighbors(r, c))
  }
}

function openCells(state: GameState, cells: [number, number][], now: number): MoveResult {
  const board = cloneBoard(state.board)
  let { penaltySeconds, minesHit } = state
  const events: GameEvent[] = []
  let opened = false

  for (const [r, c] of cells) {
    const cell = board[r][c]
    if (cell.isRevealed || cell.isFlagged) continue
    opened = true
    if (cell.isMine) {
      // House rule: a mine costs time instead of ending the game.
      cell.isRevealed = true
      cell.exploded = true
      penaltySeconds += MINE_PENALTY
      minesHit += 1
      events.push("boom")
    } else {
      flood(board, r, c)
    }
  }
  if (!opened) return unchanged(state)
  if (!events.includes("boom")) events.push("clear")

  const startedAt = state.startedAt ?? now
  const next: GameState = { ...state, board, penaltySeconds, minesHit, startedAt, status: "playing" }

  if (isWon(board)) {
    next.status = "won"
    next.finalTime = elapsedSeconds({ ...next, finalTime: null }, now)
    events.push("win")
  }
  return { state: next, events }
}

export function reveal(state: GameState, row: number, col: number, now: number): MoveResult {
  if (state.status === "won") return unchanged(state)
  const cell = state.board[row]?.[col]
  if (!cell) return unchanged(state)
  // Clicking an open number chords, like classic Minesweeper.
  if (cell.isRevealed) return chord(state, row, col, now)
  return openCells(state, [[row, col]], now)
}

/** Open all unflagged neighbours of a number once enough flags surround it. */
export function chord(state: GameState, row: number, col: number, now: number): MoveResult {
  if (state.status === "won") return unchanged(state)
  const cell = state.board[row]?.[col]
  if (!cell || !cell.isRevealed || cell.isMine || cell.neighborMines === 0) return unchanged(state)
  const around = neighbors(row, col)
  const marked = around.filter(([r, c]) => state.board[r][c].isFlagged || state.board[r][c].exploded).length
  if (marked !== cell.neighborMines) return unchanged(state)
  return openCells(state, around, now)
}

export function toggleFlag(state: GameState, row: number, col: number): MoveResult {
  if (state.status === "won") return unchanged(state)
  const cell = state.board[row]?.[col]
  if (!cell || cell.isRevealed) return unchanged(state)
  const board = cloneBoard(state.board)
  board[row][col].isFlagged = !cell.isFlagged
  return { state: { ...state, board }, events: [board[row][col].isFlagged ? "flag" : "unflag"] }
}

/** A finished board, for showing a result that was played elsewhere (e.g. on another device). */
export function solvedState(minePositions: number[], time: number, minesHit: number): GameState {
  const board = createBoard(minePositions)
  let hits = minesHit // show the mines that were hit as exploded, flag the rest
  for (const row of board)
    for (const cell of row) {
      if (!cell.isMine) cell.isRevealed = true
      else if (hits > 0) {
        hits--
        cell.isRevealed = cell.exploded = true
      } else cell.isFlagged = true
    }
  return { board, status: "won", startedAt: 0, penaltySeconds: minesHit * MINE_PENALTY, minesHit, finalTime: time }
}
