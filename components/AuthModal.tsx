"use client"

import { useEffect, useRef, useState } from "react"
import { EMOJIS, randomEmoji, sillyName } from "@/lib/guest"
import type { SweeperUser } from "@/hooks/useSweeperUser"
import { GOOGLE_CLIENT_ID } from "@/lib/googleIdentity"
import { GoogleSignInButton } from "./GoogleSignInButton"
import { winButton, closeOnBackdrop } from "./styles"

type Props = {
  open: boolean
  onClose: () => void
  user: SweeperUser | null
  isAuthenticated: boolean
  accountsEnabled: boolean
  onGoogle: () => Promise<void>
  onGoogleIdToken: (idToken: string, nonce: string) => Promise<void>
  onSignOut: () => Promise<void>
  onSave: (username: string, emoji: string) => Promise<void>
}

export function AuthModal({ open, onClose, user, isAuthenticated, accountsEnabled, onGoogle, onGoogleIdToken, onSignOut, onSave }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [name, setName] = useState("")
  const [emoji, setEmoji] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  // Native <dialog>: focus trap, Esc to close and a backdrop for free.
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      setName(user?.username ?? "") // v1 kept stale values from the first render
      setEmoji(user?.emoji ?? "")
      setError("")
      d.showModal()
    } else if (!open && d.open) d.close()
  }, [open, user])

  const google = async () => {
    setBusy(true)
    try {
      await onGoogle()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign-in failed")
      setBusy(false)
    }
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
        onClick={closeOnBackdrop}
      aria-labelledby="profile-title"
      style={{ padding: 2, border: "3px outset #fff", backgroundColor: "#c0c0c0", width: "min(320px, 90vw)" }}
    >
      <div style={{ backgroundColor: "#000080", color: "#fff", fontWeight: "bold", padding: "3px 4px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span id="profile-title">{isAuthenticated ? "Account" : "Player"}</span>
        <button type="button" onClick={onClose} aria-label="Close" style={{ ...winButton, padding: "0 5px", fontSize: 11 }}>
          X
        </button>
      </div>
      <form
        style={{ padding: 10, display: "grid", gap: 10 }}
        onSubmit={async (e) => {
          e.preventDefault()
          await onSave(name, emoji)
          onClose()
        }}
      >
        <label style={{ display: "grid", gap: 4 }}>
          Name
          <input value={name} maxLength={32} onChange={(e) => setName(e.target.value)} style={{ padding: 5, border: "2px inset #fff", fontFamily: "inherit" }} />
        </label>
        <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
          <legend style={{ marginBottom: 4 }}>Emoji</legend>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
            {EMOJIS.map((e) => (
              <button key={e} type="button" aria-pressed={emoji === e} onClick={() => setEmoji(e)} style={{ ...winButton, fontSize: 22, width: 40, height: 40, padding: 0, backgroundColor: emoji === e ? "#add8e6" : "#c0c0c0" }}>
                {e}
              </button>
            ))}
          </div>
        </fieldset>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <button type="button" style={winButton} onClick={() => { setName(sillyName()); setEmoji(randomEmoji()) }}>
            Randomize
          </button>
          <button type="submit" style={winButton}>
            Save
          </button>
        </div>
        {accountsEnabled &&
          (isAuthenticated ? (
            <button type="button" style={winButton} onClick={async () => { await onSignOut(); onClose() }}>
              Log out
            </button>
          ) : (
            <>
              {GOOGLE_CLIENT_ID ? (
                open && (
                  <GoogleSignInButton
                    onCredential={async (token, nonce) => {
                      setError("")
                      await onGoogleIdToken(token, nonce)
                      onClose()
                    }}
                    onError={setError}
                  />
                )
              ) : (
                <button type="button" style={winButton} disabled={busy} onClick={google}>
                  {busy ? "Redirecting…" : "Sign in with Google to collect coins"}
                </button>
              )}
              <small>Guests can play and share challenges. Sign in to keep coins.</small>
            </>
          ))}
        {error && <p role="alert" style={{ color: "#800000", margin: 0 }}>{error}</p>}
      </form>
    </dialog>
  )
}
