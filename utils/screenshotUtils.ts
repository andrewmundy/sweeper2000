import html2canvas from "html2canvas"

export const takeSnapshot = async (element: HTMLElement | null, setSnapshotFeedback: (feedback: string) => void) => {
  if (element) {
    try {
      const padding = 80 // Padding for background on all sides
      const textAdjustment = 60 // Pixels to move text upward

      // Store original styles
      const originalTransform = element.style.transform
      const originalPosition = element.style.position
      const originalTop = element.style.top

      // Apply transformations
      element.style.transform = "scale(0.9)"
      element.style.position = "relative"
      element.style.top = `-${textAdjustment}px`

      const canvas = await html2canvas(element.parentElement!, {
        backgroundColor: "#008080", // Minesweeper background color
        width: element.offsetWidth + padding * 2,
        height: element.offsetHeight + padding * 2,
        x: -padding,
        y: -padding - textAdjustment, // Adjust capture area upward
        scrollX: -window.scrollX,
        scrollY: -window.scrollY,
      })

      // Reset the styles
      element.style.transform = originalTransform
      element.style.position = originalPosition
      element.style.top = originalTop

      // Create a new canvas with the desired size
      const croppedCanvas = document.createElement("canvas")
      const ctx = croppedCanvas.getContext("2d")!
      croppedCanvas.width = element.offsetWidth + padding * 2
      croppedCanvas.height = element.offsetHeight + padding * 2

      // Draw the captured image onto the new canvas
      ctx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, croppedCanvas.width, croppedCanvas.height)

      croppedCanvas.toBlob((blob) => {
        if (blob) {
          navigator.clipboard
            .write([
              new ClipboardItem({
                "image/png": blob,
              }),
            ])
            .then(() => {
              setSnapshotFeedback("Snapshot copied to clipboard!")
              setTimeout(() => setSnapshotFeedback(""), 2000)
            })
            .catch((err) => {
              console.error("Error copying snapshot to clipboard:", err)
              setSnapshotFeedback("Failed to copy snapshot")
              setTimeout(() => setSnapshotFeedback(""), 2000)
            })
        }
      }, "image/png")
    } catch (error) {
      console.error("Error taking snapshot:", error)
      setSnapshotFeedback("Failed to take snapshot")
      setTimeout(() => setSnapshotFeedback(""), 2000)
    }
  }
}
