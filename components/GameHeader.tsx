import type React from "react"
import { LEDDisplay } from "./led-display"
import { styles } from "../styles/minesweeperStyles"
import { refreshSound } from "../utils/soundEffects"
import { RefreshCw, Camera } from "lucide-react"

interface GameHeaderProps {
  minesLeft: number
  time: number
  gameState: "playing" | "won" | "lost"
  resetGame: () => void
  handleLogin: () => void
  session: any
  takeSnapshot: () => void
}

export function GameHeader({
  minesLeft,
  time,
  gameState,
  resetGame,
  handleLogin,
  session,
  takeSnapshot,
}: GameHeaderProps) {
  const handleResetClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    resetGame()
    refreshSound.play()
    const button = event.currentTarget
    button.style.animation = "buttonPress 0.3s ease-in-out"
    button.querySelector("svg").style.animation = "spin 1s linear"
    setTimeout(() => {
      button.style.animation = ""
      button.querySelector("svg").style.animation = ""
    }, 300)
  }

  const buttonStyle = {
    width: "40px",
    height: "40px",
    backgroundColor: "#c0c0c0",
    border: "2px outset",
    borderColor: "#ffffff #808080 #808080 #ffffff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 0,
    cursor: "pointer",
  }

  return (
    <div style={{ ...styles.gameHeader, justifyContent: "space-between" }}>
      <div style={{ display: "flex", alignItems: "center" }}>
        <LEDDisplay value={minesLeft} icon={"🚩"} />
      </div>
      <div style={{ display: "flex", gap: "10px" }}>
        <button onClick={handleResetClick} style={buttonStyle} title="New game">
          <RefreshCw size={24} />
        </button>
        <button onClick={takeSnapshot} style={buttonStyle} title="Take snapshot">
          <Camera size={24} />
        </button>
      </div>
      <LEDDisplay value={time} icon={"⏱️"} />
    </div>
  )
}

