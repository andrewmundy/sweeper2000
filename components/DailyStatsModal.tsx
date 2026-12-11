"use client"

import { useEffect, useRef, useState } from "react"
import {
  BUCKETS,
  bucketIndex,
  computeStats,
  dailyDate,
  formatDailyDate,
  msUntilNextPuzzle,
  puzzleNumber,
  type DailyResult,
} from "@/lib/daily"
import { sunken, winButton } from "./styles"

type Props = {
  open: boolean
  onClose: () => void
  date: string
  results: DailyResult[]
  isAuthenticated: boolean
  accountsEnabled: boolean
  onSignIn: () => void
  onShare: () => void
}

const pad = (n: number) => String(n).padStart(2, "0")
const countdown = (ms: number) => {
  const s = Math.ceil(ms / 1000)
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`
}

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div style={{ textAlign: "center", flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 24, fontWeight: 700 }}>{value}</div>
      <div style={{ fontSize: 11, lineHeight: 1.2 }}>{label}</div>
    </div>
  )
}

/** Daily result: time, streaks, past times (collapsed), next-puzzle countdown, share. */
export function DailyStatsModal({ open, onClose, date, results, isAuthenticated, accountsEnabled, onSignIn, onShare }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  // Clock starts when the dialog opens: rendering a live time on the server would not match the client.
  const [now, setNow] = useState<number | null>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    else if (!open && d.open) d.close()
  }, [open])

  useEffect(() => {
    if (!open) return
    const tick = () => setNow(Date.now())
    void Promise.resolve().then(tick)
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [open])

  const today = now === null ? date : dailyDate(now)
  const stats = computeStats(results, today)
  const mine = results.find((r) => r.date === date)
  const highlight = mine ? bucketIndex(mine.time) : -1
  const tallest = Math.max(1, ...stats.distribution)
  const rolledOver = today !== date

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="daily-stats-title"
      style={{ padding: 2, border: "3px outset #fff", backgroundColor: "#c0c0c0", width: "min(320px, 92vw)" }}
    >
      <div style={{ backgroundColor: "#000080", color: "#fff", fontWeight: "bold", padding: "3px 4px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span id="daily-stats-title">Daily #{puzzleNumber(date)} · {formatDailyDate(date).replace(/, \d{4}$/, "")}</span>
        <button type="button" onClick={onClose} aria-label="Close" style={{ ...winButton, padding: "0 5px", fontSize: 11 }}>
          X
        </button>
      </div>

      <div style={{ padding: 10, display: "grid", gap: 12 }}>
        {mine && (
          <div style={{ ...sunken, backgroundColor: "#fff", padding: 8, textAlign: "center" }}>
            <div style={{ fontSize: 30, fontWeight: 700 }}>{mine.time}s</div>
            <div style={{ fontSize: 13 }}>{mine.minesHit === 0 ? "No mines hit" : `💥 ${mine.minesHit} mine${mine.minesHit > 1 ? "s" : ""} hit`}</div>
          </div>
        )}

        <div style={{ display: "flex", gap: 4 }}>
          <Stat value={stats.played} label="Played" />
          <Stat value={stats.currentStreak} label="Streak" />
          <Stat value={stats.maxStreak} label="Max" />
          <Stat value={stats.best === null ? "-" : `${stats.best}s`} label="Best" />
        </div>

        <div aria-label="Time distribution" style={{ display: "grid", gap: 2 }}>
          {BUCKETS.map((b, i) => {
            const n = stats.distribution[i]
            return (
              <div key={b.label} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11 }}>
                <span style={{ width: 44, textAlign: "right" }}>{b.label}</span>
                <span
                  style={{
                    width: `${Math.max(6, (n / tallest) * 100)}%`,
                    maxWidth: "calc(100% - 50px)",
                    backgroundColor: i === highlight ? "#008000" : "#808080",
                    color: "#fff",
                    textAlign: "right",
                    padding: "0 4px",
                    fontWeight: 700,
                  }}
                >
                  {n}
                </span>
              </div>
            )
          })}
        </div>

        {results.length > 1 && (
          <details>
            <summary style={{ cursor: "pointer", fontSize: 13 }}>Past times</summary>
            <ol style={{ ...sunken, backgroundColor: "#fff", listStyle: "none", margin: "6px 0 0", padding: 4, maxHeight: 140, overflowY: "auto", fontSize: 13 }}>
              {results.slice(0, 60).map((r) => (
                <li key={r.date} style={{ display: "flex", justifyContent: "space-between", padding: "2px 4px" }}>
                  <span>#{puzzleNumber(r.date)}</span>
                  <span>
                    {r.time}s{r.minesHit ? ` 💥${r.minesHit}` : ""}
                  </span>
                </li>
              ))}
            </ol>
          </details>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          {rolledOver ? (
            <button type="button" style={winButton} onClick={() => window.location.reload()}>
              New puzzle ready!
            </button>
          ) : (
            <div style={{ fontSize: 12 }}>
              Next puzzle
              <div style={{ fontSize: 20, fontWeight: 700 }}>{now === null ? "--:--:--" : countdown(msUntilNextPuzzle(now))}</div>
            </div>
          )}
          {mine && (
            <button type="button" style={{ ...winButton, backgroundColor: "#4CAF50", color: "#fff", fontWeight: 700 }} onClick={onShare}>
              Share
            </button>
          )}
        </div>

        {accountsEnabled && !isAuthenticated && (
          <button type="button" onClick={onSignIn} style={{ background: "none", border: "none", padding: 0, fontFamily: "inherit", fontSize: 12, textDecoration: "underline", cursor: "pointer", justifySelf: "start" }}>
            Sign in to keep your streak
          </button>
        )}
      </div>
    </dialog>
  )
}
