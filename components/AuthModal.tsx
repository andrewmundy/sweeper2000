import type React from "react"
import { useState } from "react"
import Auth from "./Auth"
import type { SweeperUser } from "@supabase/supabase-js"
import { generateSillyName } from "../utils/guestUtils"

interface AuthModalProps {
  showAuth: boolean
  handleCloseAuth: () => void
  isAuthenticated: boolean
  user: SweeperUser | null
  handleLogout: () => void
  onGuestLogin: (name: string, icon: string) => void
  onUserUpdate: (newUsername: string, newEmoji: string) => void
}

const EMOJIS = ["😀", "😎", "🤠", "🤓", "🥳", "😺", "🐵", "🦄", "🐼", "🐨", "🦥", "🦙"]
const bevel = {
  backgroundColor: "#c0c0c0",
  border: "outset 2px #fff",
  boxShadow: "inset -1px -1px #0a0a0a, inset 1px 1px #fff, inset -2px -2px grey, inset 2px 2px #dfdfdf",
  cursor: "pointer",
}

export function AuthModal({ showAuth, handleCloseAuth, isAuthenticated, user, handleLogout, onGuestLogin, onUserUpdate }: AuthModalProps) {
  const [newUsername, setNewUsername] = useState(user?.username || "")
  const [newEmoji, setNewEmoji] = useState(user?.emoji || "")

  const handleRandomize = () => {
    setNewUsername(generateSillyName())
    setNewEmoji(EMOJIS[Math.floor(Math.random() * 12)])
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onUserUpdate(newUsername, newEmoji)
    handleCloseAuth()
  }

  if (!showAuth) return null

  return (
    <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0, 0, 0, 0.5)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 1000 }}>
      <div style={{ backgroundColor: "#c0c0c0", border: "outset 3px #ffffff", padding: "2px", maxWidth: "300px", width: "90%", maxHeight: "90vh", overflow: "auto", fontFamily: '"MS Sans Serif", Arial, sans-serif' }}>
        <div style={{ backgroundColor: "#000080", color: "white", fontWeight: "bold", padding: "3px 2px 3px 3px", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2px" }}>
          <span>{isAuthenticated ? "Account" : "Login / Sign Up"}</span>
          <button onClick={handleCloseAuth} style={{ ...bevel, width: "16px", height: "14px", padding: 0, fontSize: "10px", fontWeight: "bold" }}>X</button>
        </div>
        <div style={{ padding: "10px" }}>
          {isAuthenticated ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
              <form onSubmit={handleSubmit} style={{ width: "100%" }}>
                <div style={{ marginBottom: "10px" }}>
                  <label htmlFor="username" style={{ display: "block", marginBottom: "5px" }}>Username:</label>
                  <input type="text" id="username" value={newUsername} onChange={(e) => setNewUsername(e.target.value)} placeholder={user?.username || "Enter username"} style={{ width: "100%", padding: "5px", border: "inset 2px #fff" }} />
                </div>
                <div style={{ marginBottom: "10px" }}>
                  <label htmlFor="emoji" style={{ display: "block", marginBottom: "5px" }}>Emoji:</label>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
                    {EMOJIS.map((emoji) => (
                      <button key={emoji} onClick={() => setNewEmoji(emoji)} style={{ ...bevel, fontSize: "24px", width: "40px", height: "40px", backgroundColor: newEmoji === emoji ? "#add8e6" : "#c0c0c0" }}>
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
                  <button type="button" onClick={handleRandomize} style={{ ...bevel, padding: "5px 10px" }}>Randomize</button>
                  <button type="submit" style={{ ...bevel, padding: "5px 10px" }}>Update Profile</button>
                </div>
              </form>
              <button onClick={handleLogout} style={{ ...bevel, padding: "8px 16px", fontSize: "14px", width: "100%" }}>Log out</button>
            </div>
          ) : (
            <Auth onClose={handleCloseAuth} onGuestLogin={onGuestLogin} />
          )}
        </div>
      </div>
    </div>
  )
}
