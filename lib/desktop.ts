// Desktop background settings (Win98 "Display Properties" style).
// Everything here is plain data so the layout can inline it into a
// pre-paint script and avoid a teal flash before React hydrates.

export const DESKTOP_KEY = "ms2000.desktop"

export type DesktopSettings = { color: string; wallpaper: string }

export const DEFAULT_DESKTOP: DesktopSettings = { color: "#008080", wallpaper: "none" }

export const COLORS: { name: string; value: string }[] = [
  { name: "Teal", value: "#008080" },
  { name: "Navy", value: "#000080" },
  { name: "Black", value: "#000000" },
  { name: "Gray", value: "#808080" },
  { name: "Green", value: "#008000" },
  { name: "Olive", value: "#808000" },
  { name: "Maroon", value: "#800000" },
  { name: "Purple", value: "#800080" },
  { name: "Plum", value: "#5a3d6e" },
  { name: "Slate", value: "#3a6ea5" },
  { name: "Rust", value: "#a0522d" },
  { name: "Pine", value: "#1f4d3a" },
]

const svg = (w: number, h: number, body: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' shape-rendering='crispEdges'>${body}</svg>`)}")`

const mine = (x: number, y: number) =>
  `<g transform='translate(${x} ${y})' fill='rgba(0,0,0,.28)'><circle r='4'/><rect x='-6' y='-.75' width='12' height='1.5'/><rect x='-.75' y='-6' width='1.5' height='12'/><rect x='-1.5' y='-2' width='1.5' height='1.5' fill='rgba(255,255,255,.35)'/></g>`

const flag = (x: number, y: number) =>
  `<g transform='translate(${x} ${y})'><rect x='0' y='0' width='1.5' height='10' fill='rgba(0,0,0,.35)'/><path d='M1.5 0 L8 3 L1.5 6 Z' fill='rgba(255,255,255,.3)'/></g>`

// Wallpapers are original tiles drawn in translucent black/white so they work on any color.
export const WALLPAPERS: { id: string; name: string; image: string; size: string }[] = [
  { id: "none", name: "(None)", image: "none", size: "auto" },
  { id: "minefield", name: "Mine Field", image: svg(40, 40, mine(10, 10) + mine(30, 30)), size: "40px 40px" },
  { id: "flags", name: "Flag Day", image: svg(36, 36, flag(6, 4) + flag(24, 22)), size: "36px 36px" },
  {
    id: "bricks",
    name: "Bricks",
    image: svg(32, 16, "<g fill='rgba(0,0,0,.3)'><rect y='7' width='32' height='1'/><rect y='15' width='32' height='1'/><rect x='8' width='1' height='7'/><rect x='24' y='8' width='1' height='7'/></g>"),
    size: "32px 16px",
  },
  {
    id: "checkers",
    name: "Checkers",
    image: svg(16, 16, "<rect width='8' height='8' fill='rgba(0,0,0,.18)'/><rect x='8' y='8' width='8' height='8' fill='rgba(0,0,0,.18)'/>"),
    size: "16px 16px",
  },
  {
    id: "weave",
    name: "Weave",
    image: svg(8, 8, "<g fill='rgba(255,255,255,.18)'><rect width='4' height='1'/><rect x='4' y='4' width='4' height='1'/></g><g fill='rgba(0,0,0,.22)'><rect x='4' width='1' height='4'/><rect y='4' width='1' height='4'/></g>"),
    size: "8px 8px",
  },
  {
    id: "waves",
    name: "Waves",
    image: svg(40, 20, "<path d='M0 10 Q10 2 20 10 T40 10' fill='none' stroke='rgba(255,255,255,.25)' stroke-width='2' shape-rendering='auto'/>"),
    size: "40px 20px",
  },
  {
    id: "stars",
    name: "Night Sky",
    image: svg(
      64,
      64,
      "<g fill='rgba(255,255,255,.7)'><rect x='5' y='9' width='1' height='1'/><rect x='41' y='3' width='2' height='2'/><rect x='22' y='27' width='1' height='1'/><rect x='55' y='35' width='1' height='1'/><rect x='12' y='50' width='2' height='2'/><rect x='35' y='57' width='1' height='1'/><rect x='48' y='18' width='1' height='1'/></g>",
    ),
    size: "64px 64px",
  },
  {
    id: "clouds",
    name: "Daydream",
    image:
      "radial-gradient(ellipse 18% 7% at 20% 25%, rgba(255,255,255,.85), transparent 70%), radial-gradient(ellipse 14% 6% at 28% 22%, rgba(255,255,255,.8), transparent 70%), radial-gradient(ellipse 22% 8% at 72% 55%, rgba(255,255,255,.8), transparent 70%), radial-gradient(ellipse 15% 6% at 40% 80%, rgba(255,255,255,.7), transparent 70%), linear-gradient(#5d8fd6, #bcd6f5)",
    size: "cover",
  },
]

export function cssFor(s: DesktopSettings) {
  const w = WALLPAPERS.find((p) => p.id === s.wallpaper) ?? WALLPAPERS[0]
  return { backgroundColor: s.color, backgroundImage: w.image, backgroundSize: w.size }
}

export function readDesktop(): DesktopSettings {
  try {
    const raw = JSON.parse(localStorage.getItem(DESKTOP_KEY) ?? "null")
    if (raw && /^#[0-9a-f]{6}$/i.test(raw.color) && WALLPAPERS.some((p) => p.id === raw.wallpaper)) return raw
  } catch {}
  return DEFAULT_DESKTOP
}

export function applyDesktop(s: DesktopSettings) {
  const { backgroundColor, backgroundImage, backgroundSize } = cssFor(s)
  const st = document.documentElement.style
  st.setProperty("--desktop-color", backgroundColor)
  st.setProperty("--desktop-image", backgroundImage)
  st.setProperty("--desktop-size", backgroundSize)
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", backgroundColor)
}

// Runs before first paint (inlined in <head>).
export const preloadScript = `(function(){try{var W=${JSON.stringify(
  Object.fromEntries(WALLPAPERS.map((w) => [w.id, [w.image, w.size]])),
)};var s=JSON.parse(localStorage.getItem(${JSON.stringify(DESKTOP_KEY)})||"null");if(!s||!W[s.wallpaper]||!/^#[0-9a-f]{6}$/i.test(s.color))return;var r=document.documentElement.style;r.setProperty("--desktop-color",s.color);r.setProperty("--desktop-image",W[s.wallpaper][0]);r.setProperty("--desktop-size",W[s.wallpaper][1]);}catch(e){}})()`
