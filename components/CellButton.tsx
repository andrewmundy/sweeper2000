"use client"

import { memo, useRef } from "react"
import type { Cell } from "@/lib/game"
import { NUMBER_COLORS } from "./styles"

const HOLD_MS = 350

type Props = {
  cell: Cell
  row: number
  col: number
  won: boolean
  focused: boolean
  onReveal: (row: number, col: number) => void
  onFlag: (row: number, col: number) => void
  onFocus: (row: number, col: number) => void
}

function label(cell: Cell, row: number, col: number) {
  const where = `Row ${row + 1}, column ${col + 1}`
  if (cell.isFlagged) return `${where}, flagged`
  if (!cell.isRevealed) return `${where}, hidden`
  if (cell.isMine) return `${where}, mine`
  return `${where}, ${cell.neighborMines || "empty"}`
}

function CellButtonImpl({ cell, row, col, won, focused, onReveal, onFlag, onFocus }: Props) {
  // One pointer path for mouse, pen and touch: tap reveals, long-press flags.
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null)
  const longPressed = useRef(false)

  const cancelHold = () => {
    if (hold.current) clearTimeout(hold.current)
    hold.current = null
  }

  const open = cell.isRevealed && !cell.isMine
  const face = cell.isFlagged || (won && cell.isMine && !cell.isRevealed)
    ? "🚩"
    : cell.isRevealed
      ? cell.isMine
        ? cell.exploded
          ? "💥"
          : "💣"
        : cell.neighborMines || ""
      : ""

  return (
    <button
      type="button"
      role="gridcell"
      className="cell"
      tabIndex={focused ? 0 : -1}
      aria-label={label(cell, row, col)}
      data-row={row}
      data-col={col}
      onFocus={() => onFocus(row, col)}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        longPressed.current = false
        cancelHold()
        if (!cell.isRevealed) {
          hold.current = setTimeout(() => {
            hold.current = null
            longPressed.current = true
            onFlag(row, col)
            navigator.vibrate?.(15)
          }, HOLD_MS)
        }
      }}
      onPointerUp={(e) => {
        if (e.button !== 0) return
        const wasHolding = hold.current !== null || cell.isRevealed
        cancelHold()
        if (wasHolding && !longPressed.current) onReveal(row, col)
      }}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onContextMenu={(e) => {
        e.preventDefault()
        // Touch browsers fire contextmenu after a long press we already handled.
        if (longPressed.current) return
        cancelHold()
        onFlag(row, col)
      }}
      style={{
        aspectRatio: "1 / 1",
        width: "100%",
        padding: 0,
        margin: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "var(--font-mono), monospace",
        fontSize: "clamp(14px, 5vw, 22px)",
        fontWeight: 700,
        lineHeight: 1,
        cursor: won ? "default" : "pointer",
        userSelect: "none",
        WebkitUserSelect: "none",
        WebkitTouchCallout: "none",
        touchAction: "manipulation",
        color: open ? NUMBER_COLORS[cell.neighborMines] : "#000",
        backgroundColor: cell.exploded ? "#ff0000" : "#c0c0c0",
        borderStyle: open ? "solid" : "outset",
        borderWidth: open ? 1 : 4,
        borderColor: open ? "#808080" : "#ffffff #808080 #808080 #ffffff",
      }}
    >
      <span aria-hidden style={cell.isFlagged ? { animation: "flagDrop 0.25s ease-out" } : undefined}>
        {face}
      </span>
    </button>
  )
}

// Only cells whose data changed re-render (the old board re-rendered all 81 on every tick).
export const CellButton = memo(CellButtonImpl)
