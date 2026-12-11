"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import { COLORS, DEFAULT_DESKTOP, DESKTOP_KEY, WALLPAPERS, applyDesktop, cssFor, readDesktop, type DesktopSettings } from "@/lib/desktop"
import { raised, sunken, winButton, closeOnBackdrop } from "./styles"

const MonitorIcon = ({ size = 32 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden shapeRendering="crispEdges">
    <rect x="3" y="3" width="26" height="20" fill="#c0c0c0" stroke="#000" />
    <rect x="6" y="6" width="20" height="14" fill="#008080" />
    <rect x="9" y="9" width="6" height="4" fill="#fff" opacity=".7" />
    <rect x="12" y="23" width="8" height="3" fill="#808080" />
    <rect x="8" y="26" width="16" height="3" fill="#c0c0c0" stroke="#000" />
  </svg>
)

const isDesktop = (t: EventTarget | null) => t instanceof Element && ["HTML", "BODY", "MAIN", "FOOTER"].includes(t.tagName)

export function DisplayProperties() {
  const ref = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const [saved, setSaved] = useState<DesktopSettings>(DEFAULT_DESKTOP)
  const [draft, setDraft] = useState<DesktopSettings>(DEFAULT_DESKTOP)
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)

  useEffect(() => applyDesktop(readDesktop()), [])

  const openDialog = () => {
    const s = readDesktop()
    setSaved(s)
    setDraft(s)
    setOpen(true)
  }

  // Right-click on empty desktop → Win98-style context menu.
  useEffect(() => {
    const onContext = (e: MouseEvent) => {
      if (!isDesktop(e.target)) return
      e.preventDefault()
      setMenu({ x: e.clientX, y: e.clientY })
    }
    const close = () => setMenu(null)
    document.addEventListener("contextmenu", onContext)
    document.addEventListener("click", close)
    window.addEventListener("blur", close)
    return () => {
      document.removeEventListener("contextmenu", onContext)
      document.removeEventListener("click", close)
      window.removeEventListener("blur", close)
    }
  }, [])

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    else if (!open && d.open) d.close()
  }, [open])

  const apply = () => {
    localStorage.setItem(DESKTOP_KEY, JSON.stringify(draft))
    applyDesktop(draft)
    setSaved(draft)
  }

  const preview = cssFor(draft)
  const dirty = draft.color !== saved.color || draft.wallpaper !== saved.wallpaper

  return (
    <>
      <button type="button" className="desktop-icon" onClick={openDialog}>
        <MonitorIcon />
        <span>Display</span>
      </button>

      {menu && (
        <div role="menu" style={{ ...raised, position: "fixed", left: menu.x, top: menu.y, zIndex: 50, padding: 2, boxShadow: "1px 1px 0 #000", minWidth: 140 }}>
          <button
            type="button"
            role="menuitem"
            className="menu-item"
            onClick={() => {
              setMenu(null)
              openDialog()
            }}
          >
            Properties
          </button>
        </div>
      )}

      <dialog
        ref={ref}
        onClose={() => setOpen(false)}
        onClick={closeOnBackdrop}
        aria-labelledby="display-title"
        style={{ margin: "auto", padding: 2, border: "3px outset #fff", backgroundColor: "#c0c0c0", width: "min(380px, 94vw)", fontSize: 13 }}
      >
        <div style={{ background: "linear-gradient(90deg, #000080, #1084d0)", color: "#fff", fontWeight: "bold", padding: "3px 4px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span id="display-title">Display Properties</span>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close" style={{ ...winButton, padding: "0 5px", fontSize: 11 }}>
            X
          </button>
        </div>

        <div style={{ padding: "8px 8px 0" }}>
          <div style={{ display: "flex" }}>
            <span style={{ ...raised, borderBottom: "none", padding: "3px 10px", position: "relative", top: 2, background: "#c0c0c0", zIndex: 1 }}>Background</span>
          </div>
          <div style={{ ...raised, padding: 12, display: "grid", gap: 10 }}>
            {/* Monitor preview */}
            <div aria-hidden style={{ display: "grid", justifyItems: "center" }}>
              <div style={{ ...raised, padding: "10px 10px 14px", borderRadius: 4, boxShadow: "inset -1px -1px #0a0a0a" }}>
                <div style={{ ...sunken, padding: 0, width: 168, height: 112, ...preview, imageRendering: "pixelated" }} />
              </div>
              <div style={{ width: 50, height: 8, background: "#a0a0a0", borderLeft: "1px solid #fff", borderRight: "1px solid #404040" }} />
              <div style={{ ...raised, width: 110, height: 8 }} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div>
                <div id="wp-label" style={{ marginBottom: 4 }}>
                  <u>W</u>allpaper:
                </div>
                <div role="listbox" aria-labelledby="wp-label" style={{ ...sunken, background: "#fff", height: 150, overflowY: "auto", padding: 1 }}>
                  {WALLPAPERS.map((w) => {
                    const sel = w.id === draft.wallpaper
                    return (
                      <div
                        key={w.id}
                        role="option"
                        aria-selected={sel}
                        tabIndex={0}
                        onClick={() => setDraft({ ...draft, wallpaper: w.id })}
                        onDoubleClick={() => {
                          apply()
                          setOpen(false)
                        }}
                        onKeyDown={(e) => {
                          const i = WALLPAPERS.indexOf(w)
                          const next = e.key === "ArrowDown" ? i + 1 : e.key === "ArrowUp" ? i - 1 : -1
                          if (next >= 0 && next < WALLPAPERS.length) {
                            e.preventDefault()
                            setDraft({ ...draft, wallpaper: WALLPAPERS[next].id })
                            ;(e.currentTarget.parentElement?.children[next] as HTMLElement)?.focus()
                          }
                        }}
                        style={{ padding: "1px 4px", cursor: "default", whiteSpace: "nowrap", background: sel ? "#000080" : undefined, color: sel ? "#fff" : "#000" }}
                      >
                        {w.name}
                      </div>
                    )
                  })}
                </div>
              </div>

              <div>
                <div style={{ marginBottom: 4 }}>
                  <u>C</u>olor:
                </div>
                <div role="radiogroup" aria-label="Desktop color" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 4 }}>
                  {COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      role="radio"
                      aria-checked={draft.color === c.value}
                      title={c.name}
                      aria-label={c.name}
                      onClick={() => setDraft({ ...draft, color: c.value })}
                      style={swatch(c.value, draft.color === c.value)}
                    />
                  ))}
                </div>
                <label style={{ ...winButton, marginTop: 8, padding: "3px 6px", fontSize: 13, display: "flex", alignItems: "center", gap: 6, justifyContent: "center" }}>
                  <input
                    type="color"
                    value={draft.color}
                    onChange={(e) => setDraft({ ...draft, color: e.target.value })}
                    style={{ width: 18, height: 18, padding: 0, border: "1px solid #000" }}
                  />
                  Other…
                </label>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 6, padding: 8 }}>
          <button
            type="button"
            style={dlgBtn}
            onClick={() => {
              apply()
              setOpen(false)
            }}
          >
            OK
          </button>
          <button type="button" style={dlgBtn} onClick={() => setOpen(false)}>
            Cancel
          </button>
          <button type="button" style={{ ...dlgBtn, color: dirty ? "#000" : "#808080" }} disabled={!dirty} onClick={apply}>
            <u>A</u>pply
          </button>
        </div>
      </dialog>
    </>
  )
}

const dlgBtn: CSSProperties = { ...winButton, padding: "4px 0", width: 74, fontSize: 13 }

const swatch = (color: string, selected: boolean): CSSProperties => ({
  ...raised,
  padding: 3,
  height: 24,
  cursor: "pointer",
  backgroundColor: "#c0c0c0",
  backgroundImage: `linear-gradient(${color}, ${color})`,
  backgroundOrigin: "content-box",
  backgroundClip: "content-box",
  outline: selected ? "1px dotted #000" : undefined,
  outlineOffset: 1,
})
