import type { CSSProperties, MouseEvent as ReactMouseEvent } from "react"

export const raised: CSSProperties = {
  backgroundColor: "#c0c0c0",
  borderStyle: "solid",
  borderWidth: 2,
  borderColor: "#ffffff #808080 #808080 #ffffff",
}

export const sunken: CSSProperties = {
  backgroundColor: "#c0c0c0",
  borderStyle: "solid",
  borderWidth: 2,
  borderColor: "#808080 #ffffff #ffffff #808080",
}

export const winButton: CSSProperties = {
  ...raised,
  boxShadow: "inset -1px -1px #0a0a0a, inset 1px 1px #fff",
  padding: "6px 12px",
  fontFamily: "inherit",
  fontSize: 14,
  cursor: "pointer",
  color: "#000",
}

export const NUMBER_COLORS = ["", "#0000ff", "#008000", "#ff0000", "#000080", "#800000", "#008080", "#000000", "#808080"]

/** Close a native <dialog> when the click lands on its backdrop (outside the box). */
export function closeOnBackdrop(e: ReactMouseEvent<HTMLDialogElement>) {
  const d = e.currentTarget
  if (e.target !== d) return
  const r = d.getBoundingClientRect()
  const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
  if (!inside) d.close()
}
