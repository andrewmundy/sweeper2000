"use client"

import { useEffect, useRef } from "react"
import { GOOGLE_CLIENT_ID, loadGsi, makeNonce } from "@/lib/googleIdentity"

type Props = {
  onCredential: (idToken: string, nonce: string) => Promise<void>
  onError: (message: string) => void
}

/** Google's own "Sign in with Google" button (rendered by Google in an iframe). */
export function GoogleSignInButton({ onCredential, onError }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  // Keep the latest callbacks without re-rendering Google's button on every render.
  const handlers = useRef({ onCredential, onError })
  useEffect(() => {
    handlers.current = { onCredential, onError }
  })

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [gsi, nonce] = await Promise.all([loadGsi(), makeNonce()])
        if (cancelled || !ref.current) return
        gsi.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          nonce: nonce.hashed,
          ux_mode: "popup",
          use_fedcm_for_button: true,
          itp_support: true,
          callback: ({ credential }) => {
            if (!credential) return handlers.current.onError("Sign-in failed")
            handlers.current.onCredential(credential, nonce.raw).catch((e) =>
              handlers.current.onError(e instanceof Error ? e.message : "Sign-in failed"),
            )
          },
        })
        gsi.accounts.id.renderButton(ref.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "signin_with",
          shape: "rectangular",
          logo_alignment: "left",
          width: 276,
        })
      } catch (e) {
        if (!cancelled) handlers.current.onError(e instanceof Error ? e.message : "Sign-in failed")
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return <div ref={ref} style={{ minHeight: 44, display: "flex", justifyContent: "center" }} />
}
