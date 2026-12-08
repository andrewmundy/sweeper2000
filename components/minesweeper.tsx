"use client"

import { useState, useCallback, useRef, useEffect } from "react"
import { useRouter } from "next/navigation"
import type { Board } from "../types/minesweeperTypes"
import { GameBoard } from "./GameBoard"
import { GameHeader } from "./GameHeader"
import { ChallengeButton } from "./ChallengeButton"
import { AuthModal } from "./AuthModal"
import { styles } from "../styles/minesweeperStyles"
import {
  ROWS, COLS, MINES, MINE_PENALTY, createBoard, revealCell, checkWin, generateSeed,
  extractTimeFromSeed, parseSeed, extractBoardSeed, appendTimeToSeed, validateSeed,
} from "../utils/minesweeperUtils"
import { RefreshCw, UserIcon } from "lucide-react"
import { supabase } from "../lib/supabase"
import { LEDDisplay } from "./led-display"
import { flagSound, clearSound, refreshSound, bombSound, winSound } from "../utils/soundEffects"
import { generateSillyName, generateRandomEmoji } from "../utils/guestUtils"
import type { SweeperUser } from "../types/sweeperTypes"
import { getUserIdentifier } from "../utils/userIdentifier"
import { takeSnapshot } from "../utils/screenshotUtils"

const LOCAL_USER_ID_KEY = "minesweeper_user_id"

interface MinesweeperProps {
  initialSeed: string | null
}

export default function Minesweeper({ initialSeed }: MinesweeperProps) {
  const router = useRouter()
  const [board, setBoard] = useState<Board>(() => createBoard(ROWS, COLS, MINES))
  const [gameWon, setGameWon] = useState(false)
  const [gameOver, setGameOver] = useState(false)
  const [minesLeft, setMinesLeft] = useState(MINES)
  const [time, setTime] = useState(0)
  const [penalty, setPenalty] = useState(0)
  const [challengeButtonText, setChallengeButtonText] = useState("Challenge a Friend")
  const [isChallenger, setIsChallenger] = useState(false)
  const [challengeTime, setChallengeTime] = useState<number | null>(null)
  const [beatChallengeTime, setBeatChallengeTime] = useState<boolean | null>(null)
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const gameStartedRef = useRef(false)
  const penaltyTimerRef = useRef<NodeJS.Timeout | null>(null)
  const [session, setSession] = useState<any>(null)
  const [showAuth, setShowAuth] = useState(false)
  const [user, setUser] = useState<SweeperUser | null>(null)
  const [guestIcon, setGuestIcon] = useState("")
  const [bombPenalties, setBombPenalties] = useState(0)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [snapshotFeedback, setSnapshotFeedback] = useState("")
  const gameBoardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const fetchOrCreateUser = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      const deviceId = getUserIdentifier()
      let userData

      if (session?.user) {
        setIsAuthenticated(true)
        const { data } = await supabase.from("sweeper_users").select("*").eq("auth_user_id", session.user.id).single()
        if (data) {
          userData = data
        } else {
          const { data: guestData } = await supabase.from("sweeper_users").select("*").eq("device_id", deviceId).is("auth_user_id", null).single()
          if (guestData) {
            const { data: updatedUser, error: updateError } = await supabase.from("sweeper_users").update({ auth_user_id: session.user.id }).eq("id", guestData.id).select().single()
            if (!updateError) userData = updatedUser
          }
          if (!userData) {
            const newUser = { username: generateSillyName(), emoji: generateRandomEmoji(), auth_user_id: session.user.id, device_id: deviceId }
            const { data: createdUser, error: createError } = await supabase.from("sweeper_users").insert(newUser).select().single()
            if (!createError) userData = createdUser
          }
        }
      } else {
        setIsAuthenticated(false)
        const localUserId = localStorage.getItem(LOCAL_USER_ID_KEY)
        if (localUserId) {
          const { data, error } = await supabase.from("sweeper_users").select("*").eq("id", localUserId).is("auth_user_id", null).single()
          if (data && !error) userData = data
        }
        if (!userData) {
          const guestUser = { username: generateSillyName(), emoji: generateRandomEmoji(), device_id: deviceId }
          const { data: createdUser, error: createError } = await supabase.from("sweeper_users").insert(guestUser).select().single()
          if (!createError) userData = createdUser
        }
      }

      if (userData) {
        setUser(userData)
        setGuestIcon(userData.emoji)
        if (!userData.auth_user_id) {
          localStorage.setItem(LOCAL_USER_ID_KEY, userData.id)
        } else {
          localStorage.removeItem(LOCAL_USER_ID_KEY)
        }
      }
    }

    fetchOrCreateUser()

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) fetchOrCreateUser()
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) fetchUserCoins()
  }, [session])

  const fetchUserCoins = async () => {
    if (user) {
      const { data, error } = await supabase.from("sweeper_users").select("coin_count").eq("id", user.id).single()
      if (error) {
        console.error("Error fetching user coins:", error)
      } else if (data) {
        setUser((prevUser) => ({ ...prevUser!, coin_count: data.coin_count }))
      }
    }
  }

  const handleGuestLogin = async (name: string, icon: string) => {
    if (user) {
      const { error } = await supabase.from("sweeper_users").update({ username: name, emoji: icon }).eq("id", user.id)
      if (error) {
        console.error("Error updating user:", error)
      } else {
        setUser((prevUser) => ({ ...prevUser!, username: name, emoji: icon }))
        setGuestIcon(icon)
      }
    }
    setShowAuth(false)
  }

  const saveGameHistory = async (won: boolean, timeSpent: number) => {
    if (won && user) {
      const unusedFlags = MINES - (MINES - minesLeft)
      const coinsEarned = Math.max(0, 10 + unusedFlags - bombPenalties * 3)
      const { data, error } = await supabase.from("sweeper_users").select("coin_count").eq("id", user.id).single()
      if (error) {
        console.error("Error fetching user coins:", error)
        return
      }
      const newTotalCoins = (data?.coin_count || 0) + coinsEarned
      const { error: updateError } = await supabase.from("sweeper_users").update({ coin_count: newTotalCoins }).eq("id", user.id)
      if (updateError) {
        console.error("Error updating user coins:", updateError)
      } else {
        setUser((prevUser) => ({ ...prevUser!, coin_count: newTotalCoins }))
      }
      const { error: historyError } = await supabase.from("game_history").insert({ user_id: user.id, seed: initialSeed, time: timeSpent })
      if (historyError) console.error("Error saving game history:", historyError)
    }
  }

  useEffect(() => {
    if (typeof window !== "undefined" && !initialSeed) {
      router.push(`/${generateSeed(ROWS, COLS, MINES)}`)
    }
  }, [initialSeed, router])

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (!initialSeed || !validateSeed(initialSeed)) {
        router.push(`/${generateSeed(ROWS, COLS, MINES)}`)
      } else {
        try {
          console.log("Initial seed:", initialSeed)
          const boardSeed = extractBoardSeed(initialSeed)
          console.log("Parsed mine positions:", parseSeed(boardSeed))
          setBoard(createBoard(ROWS, COLS, MINES, boardSeed))
          setMinesLeft(MINES)
          const extractedTime = extractTimeFromSeed(initialSeed)
          if (extractedTime !== null) setChallengeTime(extractedTime)
        } catch (error) {
          console.error("Invalid seed:", error)
          router.push(`/${generateSeed(ROWS, COLS, MINES)}`)
        }
      }
    }
  }, [initialSeed, router])

  useEffect(() => {
    const storedIsChallenger = localStorage.getItem("isChallenger")
    if (storedIsChallenger === null && initialSeed) {
      localStorage.setItem("isChallenger", "false")
      setIsChallenger(false)
    } else if (storedIsChallenger === "true") {
      setIsChallenger(true)
    }
  }, [initialSeed])

  useEffect(() => {
    if (gameWon) {
      if (challengeTime !== null) setBeatChallengeTime(time <= challengeTime)
      setChallengeButtonText(`Challenge a friend to beat this in ${time} sec`)
      localStorage.setItem("isChallenger", "true")
      setIsChallenger(true)
    } else {
      setChallengeButtonText("Challenge a Friend")
    }
  }, [gameWon, time, challengeTime])

  useEffect(() => {
    if (initialSeed) window.history.replaceState({}, "", `/${initialSeed}`)
  }, [initialSeed])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      if (penaltyTimerRef.current) clearTimeout(penaltyTimerRef.current)
    }
  }, [])

  const startTimer = useCallback(() => {
    if (!gameStartedRef.current && !timerRef.current) {
      gameStartedRef.current = true
      timerRef.current = setInterval(() => setTime((prev) => Math.min(999, prev + 1)), 1000)
    }
  }, [])

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const handleCellInteraction = useCallback(
    (row: number, col: number, action: "reveal" | "flag") => {
      if (gameWon || gameOver) return
      if (action === "reveal") startTimer()

      setBoard((prev) => {
        const newBoard = prev.map((r) => [...r])
        const cell = newBoard[row][col]

        if (action === "flag") {
          if (!cell.isRevealed) {
            cell.isFlagged = !cell.isFlagged
            setMinesLeft((prev) => prev + (cell.isFlagged ? -1 : 1))
            flagSound.play()
          }
        } else if (!cell.isFlagged) {
          if (cell.isMine) {
            cell.isRevealed = true
            setTime((prevTime) => Math.min(999, prevTime + MINE_PENALTY))
            setPenalty(MINE_PENALTY)
            setBombPenalties((prev) => prev + 1)
            setMinesLeft((prev) => Math.max(0, prev - 1))
            if (penaltyTimerRef.current) clearTimeout(penaltyTimerRef.current)
            penaltyTimerRef.current = setTimeout(() => setPenalty(0), 2000)
            bombSound.play()
          } else {
            revealCell(newBoard, row, col)
            clearSound.play()
          }

          if (checkWin(newBoard)) {
            setGameWon(true)
            winSound.play()
            setGameOver(true)
            stopTimer()
            newBoard.forEach((row) => row.forEach((cell) => { if (cell.isMine) cell.isRevealed = true }))
            const newSeed = appendTimeToSeed(initialSeed || generateSeed(ROWS, COLS, MINES), time)
            window.history.replaceState({}, "", `/${newSeed}`)
            saveGameHistory(true, time)
          }
        }

        return newBoard
      })
    },
    [gameWon, gameOver, startTimer, stopTimer, time, initialSeed, saveGameHistory, session],
  )

  const resetGame = useCallback(() => {
    const newSeed = generateSeed(ROWS, COLS, MINES)
    console.log("New seed generated:", newSeed)
    const boardSeed = extractBoardSeed(newSeed)
    console.log("New game mine positions:", parseSeed(boardSeed))
    setBoard(createBoard(ROWS, COLS, MINES, boardSeed))
    setGameWon(false)
    setGameOver(false)
    setMinesLeft(MINES)
    setTime(0)
    setPenalty(0)
    setBombPenalties(0)
    setBeatChallengeTime(null)
    setChallengeTime(null)
    stopTimer()
    gameStartedRef.current = false
    localStorage.removeItem("isChallenger")
    setIsChallenger(false)
    router.push(`/${newSeed}`)
    if (gameWon) saveGameHistory(false, time)
    refreshSound.play()
  }, [router, stopTimer, time, gameWon, saveGameHistory])

  const handleChallenge = useCallback(() => {
    const url = window.location.href
    const currentTime = gameWon ? time : extractTimeFromSeed(initialSeed || "") || 0
    const buttonText = isChallenger && currentTime > 0 ? `Challenge a friend to beat this in ${currentTime} sec` : "Challenge a Friend"
    navigator.clipboard
      .writeText(url)
      .then(() => {
        setChallengeButtonText("Challenge link copied!")
        setTimeout(() => setChallengeButtonText(buttonText), 2000)
      })
      .catch((err) => console.error("Failed to copy URL: ", err))
  }, [gameWon, time, initialSeed, isChallenger])

  const handleUserUpdate = async (newUsername: string, newEmoji: string) => {
    if (user) {
      const { error } = await supabase.from("sweeper_users").update({ username: newUsername, emoji: newEmoji }).eq("id", user.id)
      if (error) {
        console.error("Error updating user:", error)
      } else {
        setUser((prevUser) => ({ ...prevUser!, username: newUsername, emoji: newEmoji }))
        setGuestIcon(newEmoji)
      }
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setIsAuthenticated(false)
    localStorage.removeItem(LOCAL_USER_ID_KEY)
    fetchOrCreateUser()
  }

  const spinAnimation = `@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`
  const buttonPressAnimation = `@keyframes buttonPress { 0% { transform: scale(1); } 50% { transform: scale(0.95); } 100% { transform: scale(1); } }`

  return (
    <div style={{ ...styles.minesweeperContainer, justifyContent: "flex-start", paddingTop: "20px" }}>
      <style>{spinAnimation}</style>
      <style>{buttonPressAnimation}</style>
      <div style={{ ...styles.gameContainer, marginTop: 0 }}>
        <div style={{ position: "relative", display: "inline-block", width: "100%" }}>
          <div
            ref={(el) => {
              gameBoardRef.current = el
              if (el) el.setAttribute("ref", "gameBoardRef")
            }}
            style={{ ...styles.gameBoard, borderWidth: "3px", borderStyle: "outset", borderTopColor: "#ffffff", borderLeftColor: "#ffffff", borderBottomColor: "#808080", borderRightColor: "#808080" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px", borderBottom: "2px solid #808080" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontSize: "24px" }}>{user?.emoji || "👻"}</span>
                <span>{user?.username ? (isAuthenticated ? user.username : `${user.username} (guest)`) : "Anonymous"}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <div
                  style={{ display: "flex", alignItems: "center", gap: "4px", opacity: isAuthenticated ? 1 : 0.5, cursor: isAuthenticated ? "default" : "not-allowed" }}
                  title={isAuthenticated ? "Your coins" : "Login to collect coins"}
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="12" cy="12" r="10" fill="#FFD700" stroke="#000" strokeWidth="2" />
                    <text x="50%" y="50%" dominantBaseline="middle" textAnchor="middle" fontSize="14" fill="#000">$</text>
                  </svg>
                  <span style={{ fontWeight: "bold" }}>{user?.coin_count || 0}</span>
                </div>
                <button
                  onClick={() => setShowAuth(true)}
                  style={{ backgroundColor: "#c0c0c0", border: "outset 2px #fff", boxShadow: "inset -1px -1px #0a0a0a, inset 1px 1px #fff, inset -2px -2px grey, inset 2px 2px #dfdfdf", padding: "4px 8px", fontFamily: "inherit", fontSize: "12px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                  aria-label="Open profile"
                >
                  <UserIcon size={16} />
                </button>
              </div>
            </div>
            <GameHeader
              minesLeft={minesLeft}
              time={time}
              gameState={gameWon ? "won" : "playing"}
              resetGame={resetGame}
              handleLogin={() => setShowAuth(true)}
              session={session}
              takeSnapshot={() => takeSnapshot(gameBoardRef.current, setSnapshotFeedback)}
            />
            {snapshotFeedback && (
              <div style={{ color: "green", fontWeight: "bold", textAlign: "center", marginTop: "5px" }}>{snapshotFeedback}</div>
            )}
            <GameBoard board={board} handleCellInteraction={handleCellInteraction} gameWon={gameWon} gameOver={gameOver} />
            <div style={{ marginTop: "10px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", width: "100%" }}>
                <ChallengeButton challengeTime={challengeTime} isChallenger={isChallenger} challengeButtonText={challengeButtonText} handleChallenge={handleChallenge} />
              </div>
            </div>
          </div>
          {gameWon && challengeTime !== null && (
            <div
              style={{ position: "absolute", top: "100%", left: "0", right: "0", padding: "8px", backgroundColor: beatChallengeTime ? "#4CAF50" : "#F44336", color: "white", borderRadius: "0 0 4px 4px", fontWeight: "bold", textAlign: "center", marginTop: "10px", display: "flex", justifyContent: "center", alignItems: "center" }}
              role="status"
              aria-live="polite"
            >
              <span style={{ flex: 1 }}>
                {beatChallengeTime
                  ? `Congratulations! You beat the challenge time of ${challengeTime} seconds!`
                  : `You didn't beat the challenge time of ${challengeTime} seconds. Start a new game!`}
              </span>
              <button onClick={resetGame} style={{ background: "none", border: "none", cursor: "pointer", padding: "4px", marginLeft: "8px" }} aria-label="Start new game">
                <RefreshCw size={20} color="white" />
              </button>
            </div>
          )}
          {penalty > 0 && (
            <div style={styles.penaltyNotification}>
              <LEDDisplay value={penalty} isPenalty={true} />
            </div>
          )}
        </div>
      </div>
      <AuthModal
        showAuth={showAuth}
        handleCloseAuth={() => setShowAuth(false)}
        isAuthenticated={isAuthenticated}
        user={user}
        handleLogout={handleLogout}
        onGuestLogin={handleGuestLogin}
        onUserUpdate={handleUserUpdate}
      />
    </div>
  )
}
