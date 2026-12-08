/** Copy a picture of the board to the clipboard, falling back to a download. */
export async function takeSnapshot(element: HTMLElement | null): Promise<string> {
  if (!element) return "Nothing to capture"
  try {
    const { default: html2canvas } = await import("html2canvas") // loaded only when used
    const pad = 40
    const shot = await html2canvas(element, { backgroundColor: "#c0c0c0", scale: 2 })
    const canvas = document.createElement("canvas")
    canvas.width = shot.width + pad * 4
    canvas.height = shot.height + pad * 4
    const g = canvas.getContext("2d")!
    g.fillStyle = "#008080"
    g.fillRect(0, 0, canvas.width, canvas.height)
    g.drawImage(shot, pad * 2, pad * 2)

    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"))
    if (!blob) throw new Error("Could not encode image")

    if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })])
        return "Snapshot copied to clipboard!"
      } catch {
        // fall through to download (e.g. Firefox without image clipboard support)
      }
    }
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "minesweeper2000.png"
    a.click()
    URL.revokeObjectURL(a.href)
    return "Snapshot saved"
  } catch (err) {
    console.error("Snapshot failed", err)
    return "Failed to take snapshot"
  }
}
