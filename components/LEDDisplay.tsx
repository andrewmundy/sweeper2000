const digit = {
  backgroundColor: "#320000",
  color: "#ff0000",
  fontFamily: "Digital, Monaco, monospace",
  fontSize: 24,
  fontWeight: "bold",
  width: 20,
  height: 30,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
} as const

type Props = { value: number; icon?: string; prefix?: string; label: string }

/** Classic 3-digit counter. Negative values show a leading minus, like the original. */
export function LEDDisplay({ value, icon, prefix, label }: Props) {
  const clamped = Math.max(-99, Math.min(999, Math.trunc(value)))
  const text = clamped < 0 ? `-${String(-clamped).padStart(2, "0")}` : String(clamped).padStart(3, "0")
  return (
    <div role="status" aria-label={`${label}: ${clamped}`} style={{ backgroundColor: "#000", padding: "2px 4px", display: "inline-flex", gap: 1, alignItems: "center" }}>
      {icon && <span aria-hidden style={{ fontSize: 20, marginRight: 2 }}>{icon}</span>}
      {prefix && <span aria-hidden style={digit}>{prefix}</span>}
      {text.split("").map((d, i) => (
        <span aria-hidden key={i} style={digit}>
          {d}
        </span>
      ))}
    </div>
  )
}
