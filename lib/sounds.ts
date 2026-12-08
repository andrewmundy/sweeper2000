// Tiny synthesized sound effects. One shared AudioContext, created on first use
// (browsers only allow audio after a user gesture, which every caller is).

let ctx: AudioContext | null = null

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null
  try {
    ctx ??= new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    if (ctx.state === "suspended") void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

function tone(type: OscillatorType, freqs: number[], gain: number, dur: number) {
  const c = audio()
  if (!c) return
  const osc = c.createOscillator()
  const amp = c.createGain()
  osc.connect(amp)
  amp.connect(c.destination)
  osc.type = type
  const step = dur / freqs.length
  freqs.forEach((f, i) => {
    const t = c.currentTime + i * step
    osc.frequency.setValueAtTime(f, t)
    amp.gain.setValueAtTime(gain, t)
    amp.gain.exponentialRampToValueAtTime(0.01, t + step)
  })
  osc.start()
  osc.stop(c.currentTime + dur)
}

export const sounds = {
  flag: () => tone("sine", [800], 0.1, 0.1),
  clear: () => tone("sine", [880], 0.1, 0.1),
  refresh: () => tone("triangle", [523.25, 987.77], 0.1, 0.2),
  boom: () => tone("sawtooth", [100, 40, 10], 0.3, 0.5),
  win: () => tone("sine", [523.25, 659.25, 783.99, 1046.5], 0.2, 0.6),
}
