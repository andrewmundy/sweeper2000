"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Camera, RefreshCw, UserIcon } from "lucide-react"
import {
  coinsForWin,
  elapsedSeconds,
  encodeSeed,
  initialState,
  minesLeft,
  newSeed,
  reveal,
  toggleFlag,
  MINE_PENALTY,
  type GameEvent,
  type GameState,
  type MoveResult,
} from "@/lib/game"
import { sounds } from "@/lib/sounds"
import { takeSnapshot } from "@/lib/snapshot"
import { useSweeperUser } from "@/hooks/useSweeperUser"
import { AuthModal } from "./AuthModal"
import { GameBoard } from "./GameBoard"
import { LEDDisplay } from "./LEDDisplay"
import { raised, sunken, winButton } from "./styles"

type Props = {
  boardSeed: string
  minePositions: number[]
  challengeTime: number | null
}

const SOUND_FOR: Record<GameEvent, () => void> = {
  flag: sounds.flag,
  unflag: sounds.flag,
  clear: sounds.clear,
  boom: sounds.boom,
  win: sounds.win,
}

export default function Minesweeper({ boardSeed, minePositions, challengeTime }: Props) {
  const router = useRouter()
  const account = useSweeperUser()
  const [game, setGame] = useState<GameState>(() => initialState(minePositions))
  const gameRef = useRef(game) // latest state for event handlers, so nothing reads a stale closure
  const [now, setNow] = useState(() => Date.now())
  const [penaltyFlash, setPenaltyFlash] = useState(false)
  const [toast, setToast] = useState("")
  const [showProfile, setShowProfile] = useState(false)
  const boardRef = useRef<HTMLDivElement>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const recordWin = account.recordWin

  const flash = useCallback((msg: string) => {
    setToast(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(""), 2000)
  }, [])

  // All side effects (sound, saving, URL) happen here, once per move, outside
  // React's state updaters. v1 ran them inside setBoard, so they could fire twice.
  const apply = useCallback(
    (result: MoveResult) => {
      if (result.state === gameRef.current) return
      gameRef.current = result.state
      setGame(result.state)
      const t = Date.now()
      setNow(t)
      for (const e of result.events) SOUND_FOR[e]()
      if (result.events.includes("boom")) {
        setPenaltyFlash(true)
        setTimeout(() => setPenaltyFlash(false), 2000)
      }
      if (result.events.includes("win")) {
        const time = result.state.finalTime ?? elapsedSeconds(result.state, t)
        // Put my time in the URL so "Challenge a friend" shares it.
        window.history.replaceState(null, "", `/${encodeSeed(minePositions, time)}`)
        void recordWin(boardSeed, time, coinsForWin(result.state))
      }
    },
    [boardSeed, minePositions, recordWin],
  )

  const onReveal = useCallback((r: number, c: number) => apply(reveal(gameRef.current, r, c, Date.now())), [apply])
  const onFlag = useCallback((r: number, c: number) => apply(toggleFlag(gameRef.current, r, c)), [apply])

  // Tick the clock only while a game is running.
  useEffect(() => {
    if (game.status !== "playing") return
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [game.status])

  const newGame = () => {
    sounds.refresh() // once (v1 played it twice)
    router.push(`/${newSeed()}`)
  }

  const won = game.status === "won"
  const time = elapsedSeconds(game, now)
  const beat = won && challengeTime !== null ? time <= challengeTime : null

  const share = async () => {
    const url = window.location.href
    const text = won ? `I swept this board in ${time}s. Can you beat it?` : "Try this Minesweeper board!"
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: "Minesweeper2000", text, url })
        return
      }
      await navigator.clipboard.writeText(url)
      flash("Challenge link copied!")
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") flash("Couldn't copy link")
    }
  }

  const user = account.user

  return (
    <main style={{ display: "flex", justifyContent: "center", padding: "40px 12px 0" }}>
      <div style={{ width: "100%", maxWidth: 500, position: "relative" }}>
        <div ref={boardRef} style={{ ...raised, borderWidth: 3, padding: 12 }}>
          {/* Player bar */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 0 8px", marginBottom: 8, borderBottom: "2px solid #808080" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
              <span aria-hidden style={{ fontSize: 24 }}>{user?.emoji ?? "👻"}</span>
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {user ? (account.isAuthenticated ? user.username : `${user.username} (guest)`) : "…"}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span
                title={account.isAuthenticated ? "Your coins" : "Sign in to collect coins"}
                style={{ display: "flex", alignItems: "center", gap: 4, opacity: account.isAuthenticated ? 1 : 0.5 }}
              >
                <span aria-hidden style={{ width: 22, height: 22, borderRadius: "50%", background: "#FFD700", border: "2px solid #000", display: "grid", placeItems: "center", fontSize: 12, fontWeight: 700 }}>
                  $
                </span>
                <b aria-label="coins">{user?.coin_count ?? 0}</b>
              </span>
              <button type="button" onClick={() => setShowProfile(true)} aria-label="Open profile" style={{ ...winButton, padding: "4px 8px", display: "flex" }}>
                <UserIcon size={16} />
              </button>
            </div>
          </div>

          {/* Counters */}
          <div style={{ ...sunken, padding: 6, marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <LEDDisplay value={minesLeft(game)} icon="🚩" label="Mines left" />
            <div style={{ display: "flex", gap: 10 }}>
              <button type="button" onClick={newGame} title="New game" aria-label="New game" style={{ ...winButton, width: 40, height: 40, padding: 0, display: "grid", placeItems: "center" }}>
                <RefreshCw size={22} />
              </button>
              <button
                type="button"
                onClick={async () => flash(await takeSnapshot(boardRef.current))}
                title="Take snapshot"
                aria-label="Take snapshot"
                style={{ ...winButton, width: 40, height: 40, padding: 0, display: "grid", placeItems: "center" }}
              >
                <Camera size={22} />
              </button>
            </div>
            <LEDDisplay value={time} icon="⏱️" label="Seconds" />
          </div>

          <GameBoard board={game.board} won={won} onReveal={onReveal} onFlag={onFlag} />

          <div style={{ marginTop: 10, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            {challengeTime !== null && !won ? (
              <div style={{ ...sunken, padding: "6px 12px", fontSize: 14 }}>Try to beat {challengeTime} seconds</div>
            ) : (
              <button type="button" onClick={share} style={winButton}>
                {won ? `Challenge a friend to beat ${time}s` : "Challenge a Friend"}
              </button>
            )}
            <span aria-live="polite" style={{ color: "#006400", fontWeight: "bold", fontSize: 13 }}>
              {toast}
            </span>
          </div>
        </div>

        {penaltyFlash && (
          <div aria-hidden style={{ position: "absolute", top: -34, right: 0 }}>
            <LEDDisplay value={MINE_PENALTY} prefix="+" label="Penalty" />
          </div>
        )}

        {won && (
          <div
            role="status"
            style={{
              marginTop: 10,
              padding: 8,
              backgroundColor: beat === false ? "#F44336" : "#4CAF50",
              color: "#fff",
              fontWeight: "bold",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span style={{ flex: 1, textAlign: "center" }}>
              {beat === null
                ? `You cleared it in ${time}s${game.minesHit ? ` (${game.minesHit} mine${game.minesHit > 1 ? "s" : ""} hit)` : ""}!`
                : beat
                  ? `You beat the challenge time of ${challengeTime}s!`
                  : `You didn't beat ${challengeTime}s this time.`}
            </span>
            <button type="button" onClick={newGame} aria-label="Start new game" style={{ background: "none", border: "none", cursor: "pointer", color: "#fff", display: "flex" }}>
              <RefreshCw size={20} />
            </button>
          </div>
        )}
      </div>

      <AuthModal
        open={showProfile}
        onClose={() => setShowProfile(false)}
        user={user}
        isAuthenticated={account.isAuthenticated}
        accountsEnabled={account.accountsEnabled}
        onGoogle={account.signInWithGoogle}
        onSignOut={account.signOut}
        onSave={account.updateProfile}
      />
    </main>
  )
}
