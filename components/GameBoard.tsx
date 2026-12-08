"use client"

import { useCallback, useState, type KeyboardEvent } from "react"
import { COLS, ROWS, type Board } from "@/lib/game"
import { CellButton } from "./CellButton"

type Props = {
  board: Board
  won: boolean
  onReveal: (row: number, col: number) => void
  onFlag: (row: number, col: number) => void
}

const MOVES: Record<string, [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
}

/** Arrow keys move, Enter/Space reveal (or chord), F flags. */
export function GameBoard({ board, won, onReveal, onFlag }: Props) {
  const [focus, setFocus] = useState<[number, number]>([0, 0])
  const onCellFocus = useCallback((r: number, c: number) => setFocus([r, c]), [])

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const [r, c] = focus
    const move = MOVES[e.key]
    if (move) {
      e.preventDefault()
      const nr = Math.min(ROWS - 1, Math.max(0, r + move[0]))
      const nc = Math.min(COLS - 1, Math.max(0, c + move[1]))
      setFocus([nr, nc])
      e.currentTarget.querySelector<HTMLButtonElement>(`[data-row="${nr}"][data-col="${nc}"]`)?.focus()
    } else if (e.key === "f" || e.key === "F") {
      e.preventDefault()
      onFlag(r, c)
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      onReveal(r, c)
    }
  }

  return (
    <div
      role="grid"
      aria-label="Minesweeper board"
      onKeyDown={onKeyDown}
      style={{ display: "grid", gridTemplateColumns: `repeat(${COLS}, 1fr)`, border: "1px solid #808080" }}
    >
      {board.map((row, r) =>
        row.map((cell, c) => (
          <CellButton
            key={`${r}-${c}`}
            cell={cell}
            row={r}
            col={c}
            won={won}
            focused={focus[0] === r && focus[1] === c}
            onReveal={onReveal}
            onFlag={onFlag}
            onFocus={onCellFocus}
          />
        )),
      )}
    </div>
  )
}
