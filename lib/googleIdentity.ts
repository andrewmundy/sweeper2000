// Google Identity Services: Google's own sign-in button. Because the button runs on our
// page, Google's prompt names this site instead of the Supabase auth domain.
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? ""

type CredentialResponse = { credential?: string }
type Gsi = {
  accounts: {
    id: {
      initialize(config: {
        client_id: string
        callback: (r: CredentialResponse) => void
        nonce?: string
        ux_mode?: "popup" | "redirect"
        use_fedcm_for_button?: boolean
        itp_support?: boolean
      }): void
      renderButton(el: HTMLElement, options: Record<string, string | number>): void
    }
  }
}
declare global {
  interface Window {
    google?: Gsi
  }
}

let loading: Promise<Gsi> | null = null

export function loadGsi(): Promise<Gsi> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google)
  loading ??= new Promise<Gsi>((resolve, reject) => {
    const s = document.createElement("script")
    s.src = "https://accounts.google.com/gsi/client"
    s.async = true
    s.onload = () => (window.google ? resolve(window.google) : reject(new Error("Google sign-in failed to load")))
    s.onerror = () => {
      loading = null
      reject(new Error("Google sign-in failed to load"))
    }
    document.head.appendChild(s)
  })
  return loading
}

/** A random nonce, plus its SHA-256 hex digest. Google gets the hash, Supabase the raw value. */
export async function makeNonce(): Promise<{ raw: string; hashed: string }> {
  const raw = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw))
  const hashed = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("")
  return { raw, hashed }
}
