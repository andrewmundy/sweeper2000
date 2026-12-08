"use client"

import { useState } from "react"
import { supabase } from "../lib/supabase"
import { ChromeIcon as Google } from "lucide-react"
import { generateSillyName, generateRandomEmoji } from "../utils/guestUtils"

interface AuthProps {
  onClose: () => void
  onGuestLogin: (name: string, icon: string) => void
}

const winButton = {
  backgroundColor: "#c0c0c0",
  border: "outset 2px #fff",
  boxShadow: "inset -1px -1px #0a0a0a, inset 1px 1px #fff, inset -2px -2px grey, inset 2px 2px #dfdfdf",
  padding: "8px 16px",
  fontFamily: "inherit",
  fontSize: "14px",
  cursor: "pointer",
  width: "100%",
  maxWidth: "250px",
  margin: "0 auto",
}

export default function Auth({ onClose, onGuestLogin }: AuthProps) {
  const [loading, setLoading] = useState(false)

  const handleGoogleAuth = async () => {
    setLoading(true)
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
        },
      })
      if (error) throw error
    } catch (error) {
      alert(error.message)
    } finally {
      setLoading(false)
      onClose()
    }
  }

  const handleGuestLogin = () => {
    onGuestLogin(generateSillyName(), generateRandomEmoji())
    onClose()
  }

  return (
    <div style={{ fontFamily: '"MS Sans Serif", Arial, sans-serif', fontSize: "12px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: "16px" }}>
      <button onClick={handleGoogleAuth} disabled={loading} style={{ ...winButton, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Google size={20} style={{ marginRight: "8px" }} />
        {loading ? "Loading..." : "Sign in with Google"}
      </button>
      <button onClick={handleGuestLogin} style={winButton}>
        Continue as Guest
      </button>
    </div>
  )
}
