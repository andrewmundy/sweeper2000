import { ImageResponse } from "next/og"
import { createBoard } from "@/lib/game"
import { formatDailyDate, parseShared } from "@/lib/daily"
import { DEFAULT_DESKTOP, cssFor } from "@/lib/desktop"

// Link-preview image for a shared daily result: a Win98 Minesweeper window on
// the teal desktop, with the player's time on the timer.

const GRAY = "#c0c0c0"
const NUMBER = ["", "#0000ff", "#008000", "#ff0000", "#000080", "#800000", "#008080", "#000000", "#808080"]

// A fixed, made-up board: never today's real one, so the preview spoils nothing.
const DECOR = createBoard([2, 12, 22, 31, 38, 49, 57, 63, 70, 78])

const raised = { borderStyle: "solid", borderWidth: 4, borderColor: "#fff #808080 #808080 #fff" } as const
const sunken = { borderStyle: "solid", borderWidth: 4, borderColor: "#808080 #fff #fff #808080" } as const

function Led({ value }: { value: number }) {
  const text = String(Math.max(0, Math.min(999, value))).padStart(3, "0")
  return (
    <div style={{ display: "flex", backgroundColor: "#000", padding: 4, gap: 3 }}>
      {text.split("").map((d, i) => (
        <div key={i} style={{ display: "flex", width: 40, height: 62, alignItems: "center", justifyContent: "center", backgroundColor: "#320000", color: "#ff0000", fontSize: 54, fontWeight: 700 }}>
          {d}
        </div>
      ))}
    </div>
  )
}

function Smiley() {
  return (
    <div style={{ display: "flex", ...raised, width: 70, height: 70, alignItems: "center", justifyContent: "center", backgroundColor: GRAY }}>
      <div style={{ display: "flex", position: "relative", width: 46, height: 46, borderRadius: 23, backgroundColor: "#ffd700", border: "3px solid #000" }}>
        {/* sunglasses */}
        <div style={{ position: "absolute", top: 11, left: 5, width: 14, height: 9, backgroundColor: "#000", borderRadius: 3 }} />
        <div style={{ position: "absolute", top: 11, right: 5, width: 14, height: 9, backgroundColor: "#000", borderRadius: 3 }} />
        <div style={{ position: "absolute", top: 13, left: 17, width: 8, height: 3, backgroundColor: "#000" }} />
        {/* grin */}
        <div style={{ position: "absolute", top: 18, left: 10, width: 20, height: 14, borderBottom: "3px solid #000", borderRadius: 10 }} />
      </div>
    </div>
  )
}

function Flag() {
  return (
    <div style={{ display: "flex", position: "relative", width: 22, height: 26 }}>
      <div style={{ position: "absolute", left: 10, top: 2, width: 3, height: 18, backgroundColor: "#000" }} />
      <div style={{ position: "absolute", left: 0, top: 2, width: 0, height: 0, borderTop: "6px solid transparent", borderBottom: "6px solid transparent", borderRight: "12px solid #ff0000" }} />
      <div style={{ position: "absolute", left: 4, top: 20, width: 16, height: 4, backgroundColor: "#000" }} />
    </div>
  )
}

export function GET(request: Request) {
  const shared = parseShared(Object.fromEntries(new URL(request.url).searchParams))
  const time = shared?.time ?? 0
  const cell = 39
  // The sharer's desktop background (preview only).
  const desk = cssFor(shared?.desktop ?? DEFAULT_DESKTOP)
  const background = { backgroundColor: desk.backgroundColor, ...(desk.backgroundImage !== "none" && { backgroundImage: desk.backgroundImage.replaceAll("transparent", "rgba(255,255,255,0)"), backgroundSize: desk.backgroundSize, backgroundRepeat: "repeat" }) }

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", ...background, alignItems: "center", justifyContent: "center", gap: 56, fontFamily: "monospace" }}>
        {/* Game window */}
        <div style={{ display: "flex", flexDirection: "column", ...raised, backgroundColor: GRAY, padding: 4 }}>
          <div style={{ display: "flex", backgroundColor: "#000080", color: "#fff", fontSize: 24, fontWeight: 700, padding: "4px 10px" }}>Minesweeper2000</div>
          <div style={{ display: "flex", flexDirection: "column", padding: 12, gap: 12 }}>
            <div style={{ display: "flex", ...sunken, padding: 8, alignItems: "center", justifyContent: "space-between" }}>
              <Led value={shared ? 0 : 10} />
              <Smiley />
              <Led value={time} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", ...sunken }}>
              {DECOR.map((row, r) => (
                <div key={r} style={{ display: "flex", width: "100%" }}>
                  {row.map((c, i) => (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        flexGrow: 1,
                        flexBasis: 0,
                        height: cell,
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: GRAY,
                        border: "1px solid #808080",
                        color: NUMBER[c.neighborMines],
                        fontSize: 26,
                        fontWeight: 700,
                      }}
                    >
                      {c.isMine ? <Flag /> : c.neighborMines || ""}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Result */}
        <div style={{ display: "flex", flexDirection: "column", color: "#fff", textShadow: "4px 4px 0 rgba(0,0,0,.45)" }}>
          {shared && <div style={{ fontSize: 44 }}>{formatDailyDate(shared.date)}</div>}
          <div style={{ fontSize: 220, lineHeight: 1, marginTop: 8 }}>{shared ? `${time}s` : "?"}</div>
          {shared && shared.streak > 1 && <div style={{ fontSize: 60, marginTop: 12 }}>{`${shared.streak} day streak`}</div>}
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      // Results never change, so let CDNs and chat apps keep the image.
      headers: { "Cache-Control": "public, max-age=31536000, immutable" },
    },
  )
}
