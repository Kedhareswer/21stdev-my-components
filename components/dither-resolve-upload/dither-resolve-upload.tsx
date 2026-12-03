"use client"

import * as React from "react"

/**
 * DitherResolveUpload
 *
 * An image dropzone that shows the upload as the picture arriving.
 *
 * The empty drop target is a dotted grid. Drag a file over it and the grid
 * under the pointer swells into a dithered patch of ink squares that follows
 * you. Let go and the photo spreads out from the drop point as a coarse 1-bit
 * print. Then, while the bytes go up, a scan line sweeps down the frame once per
 * pass, and each sweep leaves a finer print behind it: 1-bit, then grey, then a
 * rough colour dither, then a fine one, and finally the photo itself. The
 * progress bar under it is dithered too. Remove the file and the passes run
 * backwards, the print dissolves into the grid, and the dropzone comes back.
 *
 * It is a working control: drop or browse a real image, Enter/Space opens the
 * picker, `onUpload` receives the File plus a progress callback and an abort
 * signal (a simulated upload is used when it is left out), and progress is
 * announced to screen readers. `autoplay` runs a looping demo with a ghost
 * cursor carrying `sample`; any real drag, click or key press takes over.
 */

export type DitherResolveUploadSample = {
  /** Image URL. A data: or same-origin URL dithers best; a remote one needs CORS. */
  src: string
  /** File name shown on the ghost chip and in the meta row. */
  name: string
  /** Size to report, in bytes. */
  bytes: number
  /** Dimensions to report; the decoded size is used when left out. */
  width?: number
  height?: number
}

export type DitherResolveUploadProps = {
  /** Any CSS length. Keep it definite: the card sizes itself against it. */
  height?: number | string
  /** Passed to the file input. */
  accept?: string
  /** Largest file accepted, in bytes. */
  maxBytes?: number
  /**
   * Upload the file. Call onProgress with 0..1 as it goes and resolve when it
   * is stored; reject to show an error. Left out, a simulated upload runs.
   */
  onUpload?: (
    file: File,
    ctx: { onProgress: (fraction: number) => void; signal: AbortSignal },
  ) => Promise<void>
  /** Called after the remove button is pressed. */
  onRemove?: () => void
  /** Image the autoplay demo drops in. */
  sample?: DitherResolveUploadSample
  /** Loop a ghost-cursor demo until the visitor drags, clicks or types. */
  autoplay?: boolean
  title?: string
  dragTitle?: string
  browseLabel?: string
  hint?: string
  className?: string
}

// Fixed palette, set on the root so the host's colours never leak in.
const STAGE = "#ecebe7"
const CARD = "#ffffff"
const PANEL = "#f5f2ec"
const INK = "#1d1c1a"
const MUTED = "#8b867d"
const DOT = "#cdc7bc"
const OK = "#3d7a4e"
const BAD = "#b0473a"

// #region engine
/** 4x4 Bayer matrix: the ordered-dither thresholds. */
export const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

/** Threshold for cell (x, y), strictly inside (0, 1). */
export function bayer(x: number, y: number): number {
  return (BAYER4[(y & 3) * 4 + (x & 3)] + 0.5) / 16
}

/** `mix`: how far a colour cell moves from its true average to the dithered value. */
export type PassSpec = { cols: number; mode: "bit" | "grey" | "colour"; levels: number; fill: number; mix: number }

/** The prints, coarse to fine. The photo itself follows the last one. */
export const PASSES: PassSpec[] = [
  { cols: 28, mode: "bit", levels: 2, fill: 0.8, mix: 1 },
  { cols: 56, mode: "grey", levels: 4, fill: 0.84, mix: 1 },
  { cols: 84, mode: "colour", levels: 4, fill: 0.88, mix: 0.55 },
  { cols: 140, mode: "colour", levels: 6, fill: 0.92, mix: 0.35 },
]

/**
 * Where the sweeps stand at upload progress p (0..1). One sweep per pass:
 * rows above the scan line `y` (0..1 of the frame) show layer `above`, rows
 * below still show `below`. Layer PASSES.length is the photo.
 */
export function sweepAt(p: number): { below: number; above: number; y: number } {
  const n = PASSES.length
  const q = Math.min(Math.max(p, 0), 1) * n
  if (q >= n) return { below: n, above: n, y: 1 }
  const i = Math.floor(q)
  return { below: i, above: i + 1, y: q - i }
}

/** Ordered-dither quantise v (0..1) to `levels` steps with threshold t. */
export function quantise(v: number, levels: number, t: number): number {
  const s = v * (levels - 1) + (t - 0.5)
  return Math.min(levels - 1, Math.max(0, Math.round(s))) / (levels - 1)
}

/** Field strength of the drag patch at distance d, radius r (Gaussian, 0..1). */
export function falloff(d: number, r: number): number {
  const k = d / r
  return Math.exp(-k * k * 2.2)
}

export const easeOut = (t: number) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3)
export const easeInOut = (t: number) => {
  const x = Math.min(Math.max(t, 0), 1)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

/** Simulated upload: monotonic progress with a little speed wobble. */
export function simulated(u: number): number {
  const x = Math.min(Math.max(u, 0), 1)
  const p = easeInOut(x) * 0.2 + x * 0.8 + 0.06 * Math.sin(x * Math.PI * 3) * (1 - x) * x
  return Math.min(1, Math.max(0, p))
}

export const REVEAL_S = 0.5
export const REMOVE_S = 1.0
/** Share of the remove spent running the passes backwards; the rest dissolves. */
export const REMOVE_SWEEP = 0.6

/** Autoplay beats, in seconds from the start of a loop. */
export const LOOP = {
  length: 8.8,
  enter: [0.3, 1.1],
  hover: [1.1, 1.75],
  drop: 1.8,
  upload: 3.4,
  rest: [1.9, 2.8],
  toRemove: [6.55, 7.1],
  click: 7.2,
  exit: [7.6, 8.6],
} as const
// #endregion

type Phase = "idle" | "reveal" | "upload" | "done" | "error" | "remove"

type Meta = { name: string; bytes: number; w: number; h: number }

type Layers = {
  /** filled lazily, coarse first */
  passes: (HTMLCanvasElement | null)[]
  photo: HTMLCanvasElement
  px: Uint8ClampedArray | null
  sw: number
  sh: number
  wd: number
  hd: number
  /** pass 0 as booleans, for the dissolve */
  bits: Uint8Array
  cols: number
  rows: number
}

const CSS = [
  ".dru-root{position:relative;overflow:hidden;display:grid;place-items:center;container-type:size;font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:var(--dru-ink);background:var(--dru-stage);-webkit-font-smoothing:antialiased;user-select:none}",
  ".dru-root img{max-width:none}",
  ".dru-card{position:relative;box-sizing:border-box;width:min(560px,92cqw,calc((88cqh - 112px) * 1.6 + 20px),max(400px,calc(100cqw - 272px)));padding:10px;border-radius:22px;background:var(--dru-card);box-shadow:0 1px 1px rgba(30,28,24,.04),0 10px 24px -8px rgba(30,28,24,.14),0 34px 60px -28px rgba(30,28,24,.22)}",
  ".dru-panel{position:relative;width:100%;aspect-ratio:1.6;border-radius:14px;overflow:hidden;background:var(--dru-panel);outline:none;cursor:pointer}",
  ".dru-panel:focus-visible{box-shadow:0 0 0 2px var(--dru-card),0 0 0 4px var(--dru-ink)}",
  ".dru-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;image-rendering:pixelated}",
  ".dru-dash{position:absolute;inset:6px;border:1.5px dashed var(--dru-dot);border-radius:10px;pointer-events:none;transition:opacity .35s ease,border-color .3s ease}",
  ".dru-over .dru-dash{border-color:var(--dru-ink)}",
  ".dru-copy{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;padding:0 18px;text-align:center;pointer-events:none;transition:opacity .4s ease}",
  ".dru-hide .dru-copy{opacity:0}",
  ".dru-tile{display:grid;place-items:center;width:50px;height:50px;border-radius:14px;background:var(--dru-card);color:var(--dru-ink);box-shadow:0 1px 2px rgba(30,28,24,.08),0 6px 16px -6px rgba(30,28,24,.18);margin-bottom:16px;transition:transform .45s cubic-bezier(.2,.8,.2,1)}",
  ".dru-over .dru-tile{transform:translateY(-3px)}",
  ".dru-title{margin:0;font-size:15.5px;line-height:20px;font-weight:600;letter-spacing:-.01em;text-shadow:0 0 3px var(--dru-panel)}",
  ".dru-sub{margin:6px 0 0;font-size:12.5px;line-height:17px;color:var(--dru-muted);text-shadow:0 0 3px var(--dru-panel)}",
  ".dru-sub u{color:var(--dru-ink);text-underline-offset:3px;text-decoration-thickness:1px}",
  ".dru-sub.dru-err{color:var(--dru-bad)}",
  ".dru-meta{display:grid;grid-template-rows:0fr;transition:grid-template-rows .55s cubic-bezier(.2,.8,.2,1)}",
  ".dru-open .dru-meta{grid-template-rows:1fr}",
  ".dru-meta-in{overflow:hidden;min-height:0}",
  ".dru-meta-box{padding:12px 6px 4px;opacity:0;transition:opacity .3s ease}",
  ".dru-open .dru-meta-box{opacity:1;transition:opacity .4s ease .15s}",
  ".dru-row{display:flex;align-items:center;justify-content:space-between;gap:12px;height:28px}",
  ".dru-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:ui-monospace,'SF Mono',Menlo,Consolas,'Liberation Mono',monospace;font-size:14px;line-height:28px;letter-spacing:-.01em}",
  ".dru-slot{position:relative;flex:none;height:28px;min-width:28px;display:flex;align-items:center;justify-content:flex-end}",
  ".dru-rate{font-size:12.5px;line-height:28px;color:var(--dru-muted);white-space:nowrap;font-variant-numeric:tabular-nums;transition:opacity .25s ease}",
  ".dru-x{position:absolute;right:0;top:0;width:28px;height:28px;display:grid;place-items:center;border:0;border-radius:8px;background:#f1eee8;color:var(--dru-ink);cursor:pointer;opacity:0;transform:scale(.8);pointer-events:none;transition:opacity .3s ease,transform .35s cubic-bezier(.2,.8,.2,1),background .2s ease}",
  ".dru-x:hover{background:#e6e2da}",
  ".dru-x:focus-visible{outline:2px solid var(--dru-ink);outline-offset:2px}",
  ".dru-done .dru-x{opacity:1;transform:scale(1);pointer-events:auto}",
  ".dru-done .dru-rate{opacity:0}",
  ".dru-line{margin:0;font-size:12.5px;line-height:18px;color:var(--dru-muted);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".dru-line.dru-ok{color:var(--dru-ok)}",
  ".dru-line.dru-err{color:var(--dru-bad)}",
  ".dru-line svg{display:inline-block;vertical-align:-2px;margin-right:6px}",
  ".dru-bar{display:block;width:100%;height:8px;margin-top:10px}",
  ".dru-ghost{position:absolute;left:0;top:0;pointer-events:none;z-index:3;will-change:transform}",
  ".dru-arrow{display:block;width:20px;height:22px;transition:transform .12s ease;transform-origin:3px 2px}",
  ".dru-press .dru-arrow{transform:scale(.82)}",
  ".dru-chip{position:absolute;left:14px;top:18px;display:flex;align-items:center;gap:9px;padding:5px 12px 5px 5px;border-radius:11px;background:var(--dru-card);box-shadow:0 2px 4px rgba(30,28,24,.08),0 12px 26px -10px rgba(30,28,24,.3);transform:rotate(-4deg);transform-origin:0 0;transition:opacity .18s ease,transform .25s cubic-bezier(.2,.8,.2,1);white-space:nowrap}",
  ".dru-chip img{display:block;width:32px;height:32px;border-radius:7px;object-fit:cover}",
  ".dru-chip span{font-family:ui-monospace,'SF Mono',Menlo,Consolas,'Liberation Mono',monospace;font-size:12px;line-height:16px;color:var(--dru-ink)}",
  ".dru-dropped .dru-chip{opacity:0;transform:rotate(-4deg) scale(.86)}",
  ".dru-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
  "@media (prefers-reduced-motion:reduce){.dru-copy,.dru-meta,.dru-meta-box,.dru-tile,.dru-x,.dru-rate,.dru-chip,.dru-dash{transition:none}}",
].join("\n")

function hexRgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function canvasOf(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas")
  c.width = Math.max(1, w)
  c.height = Math.max(1, h)
  return c
}

/**
 * Cover-fit the image into a w x h canvas. The resize runs off the main thread
 * (createImageBitmap) where the browser has it; `cpu` keeps the canvas readable
 * without waiting on the GPU.
 */
async function coverInto(pic: Pic, w: number, h: number, cpu = false): Promise<HTMLCanvasElement> {
  const c = canvasOf(w, h)
  const g = c.getContext("2d", cpu ? { willReadFrequently: true } : undefined)!
  const img = pic.src
  const iw = pic.w
  const ih = pic.h
  const s = Math.min(iw / w, ih / h)
  const cw = w * s
  const ch = h * s
  const sx = (iw - cw) / 2
  const sy = (ih - ch) / 2
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = "high"
  try {
    const bmp = await createImageBitmap(img, sx, sy, cw, ch, { resizeWidth: w, resizeHeight: h, resizeQuality: "high" })
    g.drawImage(bmp, 0, 0)
    bmp.close()
  } catch {
    g.drawImage(img, sx, sy, cw, ch, 0, 0, w, h)
  }
  return c
}

/** Pixels across the averaging sample: two per cell of the finest pass. */
const SAMPLE_W = 280

/**
 * Start the layers for an image: the photo, the averaging sample and the
 * coarse 1-bit print, all cheap. The finer prints are filled in one per task
 * afterwards (fillPass), during the reveal, so the drop never stalls.
 */
async function buildLayers(img: Pic, wd: number, hd: number): Promise<Layers> {
  const sw = SAMPLE_W
  const sh = Math.max(1, Math.round((SAMPLE_W * hd) / wd))
  // read the sample first, from its own CPU canvas: reading pixels back from
  // a GPU canvas would wait on the big photo draw
  const [small, photo] = await Promise.all([coverInto(img, sw, sh, true), coverInto(img, wd, hd)])
  let px: Uint8ClampedArray | null = null
  try {
    px = small.getContext("2d")!.getImageData(0, 0, sw, sh).data
  } catch {
    px = null // cross-origin image without CORS: plain mosaics instead
  }
  const L: Layers = { passes: PASSES.map(() => null), photo, bits: new Uint8Array(0), cols: 0, rows: 0, px, sw, sh, wd, hd }
  fillPass(L, 0)
  return L
}

function fillPass(L: Layers, k: number) {
  if (L.passes[k]) return
  const spec = PASSES[k]
  const { wd, hd, sw, sh, px } = L
  const cols = spec.cols
  const rows = Math.max(1, Math.round((cols * hd) / wd))
  const out = canvasOf(wd, hd)
  const og = out.getContext("2d")!
  // one pixel per cell, scaled up nearest-neighbour; the gaps are paper lines
  const tiny = canvasOf(cols, rows)
  const tg = tiny.getContext("2d")!
  const on = new Uint8Array(cols * rows)
  if (!px) {
    tg.imageSmoothingEnabled = true
    tg.drawImage(L.photo, 0, 0, cols, rows)
    on.fill(1)
  } else {
    // average colour per cell, from the small sample
    const sum = new Float64Array(cols * rows * 4)
    for (let y = 0; y < sh; y++) {
      const cj = Math.min(rows - 1, Math.floor((y * rows) / sh))
      for (let x = 0; x < sw; x++) {
        const ci = Math.min(cols - 1, Math.floor((x * cols) / sw))
        const o = (y * sw + x) * 4
        const q = (cj * cols + ci) * 4
        sum[q] += px[o]
        sum[q + 1] += px[o + 1]
        sum[q + 2] += px[o + 2]
        sum[q + 3] += 1
      }
    }
    const ink = hexRgb(INK)
    const paper = hexRgb(PANEL)
    const id = tg.createImageData(cols, rows)
    const d = id.data
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const q = (j * cols + i) * 4
        const n = sum[q + 3] || 1
        const r = sum[q] / n / 255
        const gr = sum[q + 1] / n / 255
        const b = sum[q + 2] / n / 255
        const t = bayer(i, j)
        const lum = Math.min(1, Math.max(0, (0.299 * r + 0.587 * gr + 0.114 * b - 0.5) * 1.3 + 0.54))
        let col: number[]
        if (spec.mode === "bit") {
          const dark = lum < t
          col = dark ? ink : paper
          on[j * cols + i] = dark ? 1 : 0
        } else if (spec.mode === "grey") {
          const v = quantise(lum, spec.levels, t)
          col = [0, 1, 2].map((m) => ink[m] + (paper[m] - ink[m]) * v)
          on[j * cols + i] = 1
        } else {
          const m = spec.mix
          col = [r, gr, b].map((v) => (v + (quantise(v, spec.levels, t) - v) * m) * 255)
          on[j * cols + i] = 1
        }
        d[q] = col[0]
        d[q + 1] = col[1]
        d[q + 2] = col[2]
        d[q + 3] = 255
      }
    }
    tg.putImageData(id, 0, 0)
  }
  og.imageSmoothingEnabled = false
  og.drawImage(tiny, 0, 0, wd, hd)
  og.fillStyle = PANEL
  const cw = wd / cols
  const ch = hd / rows
  for (let i = 0; i < cols; i++) {
    const x0 = Math.round((i + spec.fill) * cw)
    og.fillRect(x0, 0, Math.max(1, Math.round((i + 1) * cw) - x0), hd)
  }
  for (let j = 0; j < rows; j++) {
    const y0 = Math.round((j + spec.fill) * ch)
    og.fillRect(0, y0, wd, Math.max(1, Math.round((j + 1) * ch) - y0))
  }
  if (k === 0) {
    L.bits = on
    L.cols = cols
    L.rows = rows
  }
  L.passes[k] = out
}

/** A decoded picture: an ImageBitmap where the browser can, else an <img>. */
type Pic = { src: ImageBitmap | HTMLImageElement; w: number; h: number; key: string }

/**
 * Decode a picture. Blobs (dropped files, data: and same-origin URLs) go
 * through createImageBitmap, which decodes off the main thread; anything that
 * can't be fetched falls back to an <img> with CORS.
 */
async function loadPic(url: string, file?: Blob): Promise<Pic> {
  let blob: Blob | null = file ?? null
  if (!blob) {
    try {
      const r = await fetch(url)
      if (r.ok) blob = await r.blob()
    } catch {
      blob = null
    }
  }
  if (blob && typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(blob)
      return { src: bmp, w: bmp.width, h: bmp.height, key: url }
    } catch {
      if (file) throw new Error("not an image")
    }
  }
  const img = await loadImage(url)
  return { src: img, w: img.naturalWidth, h: img.naturalHeight, key: url }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    if (!/^(data:|blob:)/.test(src)) img.crossOrigin = "anonymous"
    img.decoding = "async"
    // decode off the main thread, so the first draw doesn't stall on it
    img.onload = () => img.decode().then(() => resolve(img), () => resolve(img))
    img.onerror = () => reject(new Error("image failed to load"))
    img.src = src
  })
}

function mb(bytes: number): string {
  const v = bytes / (1024 * 1024)
  return v >= 10 ? v.toFixed(0) + " MB" : v.toFixed(1) + " MB"
}

function hash(i: number, j: number): number {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453
  return s - Math.floor(s)
}

function UploadGlyph() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 15V4m0 0L7.5 8.5M12 4l4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 14v3.5A2.5 2.5 0 0 0 7.5 20h9a2.5 2.5 0 0 0 2.5-2.5V14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export default function DitherResolveUpload({
  height = "100svh",
  accept = "image/*",
  maxBytes = 20 * 1024 * 1024,
  onUpload,
  onRemove,
  sample,
  autoplay = false,
  title = "Drop a photo here",
  dragTitle = "Let go to start",
  browseLabel = "choose a file",
  hint = "PNG, JPG or WebP · 20 MB max",
  className,
}: DitherResolveUploadProps) {
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const panelRef = React.useRef(null as HTMLDivElement | null)
  const canvasRef = React.useRef(null as HTMLCanvasElement | null)
  const barRef = React.useRef(null as HTMLCanvasElement | null)
  const inputRef = React.useRef(null as HTMLInputElement | null)
  const ghostRef = React.useRef(null as HTMLDivElement | null)
  const xRef = React.useRef(null as HTMLButtonElement | null)
  const rateRef = React.useRef(null as HTMLSpanElement | null)
  const lineRef = React.useRef(null as HTMLParagraphElement | null)

  const [phase, setPhaseState] = React.useState("idle" as Phase)
  const [meta, setMeta] = React.useState(null as Meta | null)
  const [over, setOverState] = React.useState(false)
  const setOver = React.useCallback((v: boolean) => {
    S.current.over = v
    setOverState(v)
  }, [])
  const [notice, setNotice] = React.useState("")
  const [say, setSay] = React.useState("")
  const [ghost, setGhost] = React.useState({ on: false, dropped: false, press: false })

  // Everything the frame loop reads lives here, so it never waits on React.
  const S = React.useRef({
    phase: "idle" as Phase,
    w: 0,
    h: 0,
    dpr: 1,
    layers: null as Layers | null,
    img: null as Pic | null,
    /** the sample, kept decoded between demo loops */
    keep: null as Pic | null,
    field: 0,
    fieldTarget: 0,
    cx: 0.5,
    cy: 0.5,
    tx: 0.5,
    ty: 0.5,
    dropX: 0.5,
    dropY: 0.5,
    phaseAt: 0,
    target: 0,
    shown: 0,
    bytes: 0,
    rateHist: [] as { t: number; p: number }[],
    lastText: 0,
    abort: null as AbortController | null,
    token: 0,
    auto: false,
    autoStart: 0,
    autoFired: { drop: false, click: false },
    visible: true,
    reduced: false,
    dirty: true,
    lastAnnounce: -1,
    meta: null as Meta | null,
    over: false,
    /** title and hint boxes, in panel px: the drag patch keeps out from under them */
    copy: [] as { l: number; t: number; r: number; b: number }[],
    objUrl: "",
    xp: { x: 0, y: 0 },
    cache: null as { key: string; layers: Layers } | null,
  })

  // Prints are built once per image and size; the demo loop reuses them.
  const layersFor = React.useCallback(async (img: Pic, key: string) => {
    const s = S.current
    const wd = Math.round(s.w * s.dpr)
    const hd = Math.round(s.h * s.dpr)
    const k = key + "@" + wd + "x" + hd
    if (s.cache && s.cache.key === k) return s.cache.layers
    const layers = await buildLayers(img, wd, hd)
    s.cache = { key: k, layers }
    // one finer print per task, so no frame waits on all of them
    let next = 1
    const step = () => {
      if (s.cache?.layers !== layers || next >= PASSES.length) return
      fillPass(layers, next++)
      s.dirty = true
      window.setTimeout(step, 16)
    }
    window.setTimeout(step, 16)
    return layers
  }, [])

  const setPhase = React.useCallback((p: Phase) => {
    S.current.phase = p
    S.current.phaseAt = performance.now()
    S.current.dirty = true
    setPhaseState(p)
  }, [])

  // ---- upload --------------------------------------------------------------
  const begin = React.useCallback(
    async (
      src: { file?: File; url: string; name: string; bytes: number; fixed?: number; w?: number; h?: number },
      at: { x: number; y: number },
    ) => {
      const s = S.current
      s.abort?.abort()
      const token = ++s.token
      const ac = new AbortController()
      s.abort = ac
      let img: Pic
      try {
        // the demo's sample is decoded once and reused every loop
        img = s.img && s.img.key === src.url && !src.file ? s.img : s.keep && s.keep.key === src.url ? s.keep : await loadPic(src.url, src.file)
      } catch {
        if (token !== s.token) return
        setNotice("That file isn't an image we can read")
        return
      }
      if (token !== s.token) return
      const m: Meta = { name: src.name, bytes: src.bytes, w: src.w ?? img.w, h: src.h ?? img.h }
      if (s.img && s.img !== img && s.img !== s.keep && s.img.src instanceof ImageBitmap) s.img.src.close()
      s.img = img
      if (!src.file) s.keep = img
      s.meta = m
      s.layers = s.w > 0 ? await layersFor(img, src.url) : null
      if (token !== s.token) return
      s.dropX = at.x
      s.dropY = at.y
      s.target = 0
      s.shown = 0
      s.bytes = src.bytes
      s.rateHist = []
      s.lastAnnounce = -1
      setMeta(m)
      setNotice("")
      setOver(false)
      s.fieldTarget = 0
      setPhase("reveal")
      setSay("Uploading " + src.name)

      const onProgress = (f: number) => {
        if (token !== s.token) return
        s.target = Math.max(s.target, Math.min(1, Math.max(0, f)))
        s.dirty = true
      }
      // the reveal plays before bytes start to show
      await new Promise((r) => setTimeout(r, s.reduced ? 0 : REVEAL_S * 1000))
      if (token !== s.token) return
      setPhase("upload")
      try {
        if (src.file && onUpload) {
          await onUpload(src.file, { onProgress, signal: ac.signal })
        } else {
          const dur = src.fixed ?? Math.min(5.5, Math.max(3.2, 2.6 + src.bytes / (4 * 1024 * 1024)))
          await new Promise<void>((resolve, reject) => {
            const t0 = performance.now()
            const id = window.setInterval(() => {
              const u = (performance.now() - t0) / (dur * 1000)
              onProgress(simulated(u))
              if (u >= 1) {
                window.clearInterval(id)
                resolve()
              }
            }, 50)
            ac.signal.addEventListener("abort", () => {
              window.clearInterval(id)
              reject(new Error("aborted"))
            })
          })
        }
        if (token !== s.token) return
        onProgress(1)
      } catch {
        if (token !== s.token || ac.signal.aborted) return
        setPhase("error")
        setSay("Upload failed")
      }
    },
    [onUpload, setPhase, setOver, layersFor],
  )

  const remove = React.useCallback(() => {
    const s = S.current
    s.abort?.abort()
    s.token++
    s.abort = null
    if (s.phase === "idle" || s.phase === "remove") return
    if (!s.layers) {
      setPhase("idle")
      return
    }
    // freeze the print that is on screen; the remove runs back from there
    s.target = s.phase === "done" ? 1 : s.shown
    setPhase("remove")
    setSay("Removed")
    onRemove?.()
  }, [onRemove, setPhase])

  const takeFile = React.useCallback(
    (file: File | undefined, at: { x: number; y: number }) => {
      if (!file) return
      if (!file.type.startsWith("image/")) {
        setNotice("Only images, please")
        return
      }
      if (file.size > maxBytes) {
        setNotice("That one is over " + mb(maxBytes))
        return
      }
      const url = URL.createObjectURL(file)
      if (S.current.objUrl) URL.revokeObjectURL(S.current.objUrl)
      S.current.objUrl = url
      begin({ file, url, name: file.name, bytes: file.size }, at)
    },
    [begin, maxBytes],
  )

  const stopAuto = React.useCallback(() => {
    const s = S.current
    if (!s.auto) return
    s.auto = false
    setGhost({ on: false, dropped: false, press: false })
    if (s.over) setOver(false)
    s.fieldTarget = 0
  }, [setOver])

  // ---- events ----------------------------------------------------------------
  const local = (e: { clientX: number; clientY: number }) => {
    const r = panelRef.current!.getBoundingClientRect()
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }
  }

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    stopAuto()
    const s = S.current
    if (s.phase !== "idle") return
    const p = local(e)
    s.tx = p.x
    s.ty = p.y
    s.fieldTarget = 1
    if (!s.over) setOver(true)
  }
  const onDragLeave = (e: React.DragEvent) => {
    if (panelRef.current && e.relatedTarget instanceof Node && panelRef.current.contains(e.relatedTarget)) return
    S.current.fieldTarget = 0
    setOver(false)
  }
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    stopAuto()
    setOver(false)
    S.current.fieldTarget = 0
    if (S.current.phase !== "idle") return
    takeFile(e.dataTransfer.files?.[0], local(e))
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const s = S.current
    if (s.auto || s.phase !== "idle" || e.pointerType === "touch") return
    const p = local(e)
    s.tx = p.x
    s.ty = p.y
    if (!s.over) s.fieldTarget = 0.42
  }
  const onPointerLeave = () => {
    if (!S.current.auto && !S.current.over) S.current.fieldTarget = 0
  }
  const open = () => {
    if (S.current.phase !== "idle") return
    inputRef.current?.click()
  }

  // ---- size, visibility, reduced motion --------------------------------------
  React.useEffect(() => {
    const s = S.current
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    s.reduced = mq.matches
    const onMq = () => {
      s.reduced = mq.matches
      s.dirty = true
    }
    mq.addEventListener("change", onMq)
    const panel = panelRef.current!
    const ro = new ResizeObserver(() => {
      const r = panel.getBoundingClientRect()
      s.w = r.width
      s.h = r.height
      s.dpr = Math.min(2, window.devicePixelRatio || 1)
      const c = canvasRef.current!
      c.width = Math.round(s.w * s.dpr)
      c.height = Math.round(s.h * s.dpr)
      const b = barRef.current
      if (b) {
        const br = b.getBoundingClientRect()
        b.width = Math.round(br.width * s.dpr)
        b.height = Math.round(8 * s.dpr)
      }
      const img = s.img
      if (img)
        layersFor(img, img.key).then((L) => {
          if (s.img === img) {
            s.layers = L
            s.dirty = true
          }
        })
      s.dirty = true
    })
    ro.observe(panel)
    const io = new IntersectionObserver(([en]) => {
      s.visible = en.isIntersecting
      s.dirty = true
    })
    io.observe(rootRef.current!)
    return () => {
      ro.disconnect()
      io.disconnect()
      mq.removeEventListener("change", onMq)
      s.abort?.abort()
    }
  }, [layersFor])

  // ---- autoplay ---------------------------------------------------------------
  React.useEffect(() => {
    const s = S.current
    if (!autoplay || !sample || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    s.auto = true
    s.autoStart = performance.now()
    s.autoFired = { drop: false, click: false }
    setGhost({ on: true, dropped: false, press: false })
    return () => {
      s.auto = false
    }
  }, [autoplay, sample])

  // ---- frame loop -------------------------------------------------------------
  React.useEffect(() => {
    const s = S.current
    let raf = 0
    let last = performance.now()
    const paper = PANEL

    const drawGrid = (g: CanvasRenderingContext2D, W: number, H: number, amount: number, dissolve: number) => {
      const cols = 32
      const gap = W / cols
      const rows = Math.round(H / gap)
      const gy = H / rows
      const R = W * 0.34
      const fx = s.cx * W
      const fy = s.cy * H
      const base = Math.max(1.2, gap * 0.12)
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const x = (i + 0.5) * gap
          const y = (j + 0.5) * gy
          const f = amount > 0.001 ? amount * falloff(Math.hypot(x - fx, y - fy), R) : 0
          if (dissolve < 1 && hash(i, j) > dissolve) continue
          const sq = gap * (0.34 + 0.42 * Math.min(1, f * 1.4))
          const under = s.copy.some((c) => x + sq / 2 > c.l && x - sq / 2 < c.r && y + sq / 2 > c.t && y - sq / 2 < c.b)
          if (!under && f > bayer(i, j) * 0.92 + 0.05) {
            g.fillStyle = INK
            g.fillRect(x - sq / 2, y - sq / 2, sq, sq)
          } else {
            const sz = base * (1 + f * 0.9)
            g.fillStyle = DOT
            g.fillRect(x - sz / 2, y - sz / 2, sz, sz)
          }
        }
      }
    }

    // a print still being built shows the nearest coarser one
    const layer = (L: Layers, k: number): HTMLCanvasElement => {
      if (k >= L.passes.length) return L.photo
      for (let i = k; i >= 0; i--) {
        const c = L.passes[i]
        if (c) return c
      }
      return L.photo
    }

    const drawSweep = (g: CanvasRenderingContext2D, L: Layers, W: number, H: number, p: number) => {
      const sw = sweepAt(p)
      g.drawImage(layer(L, sw.below), 0, 0, W, H)
      if (sw.above !== sw.below && sw.y > 0) {
        const yy = Math.round(sw.y * H * s.dpr) / s.dpr
        g.save()
        g.beginPath()
        g.rect(0, 0, W, yy)
        g.clip()
        g.drawImage(layer(L, sw.above), 0, 0, W, H)
        g.restore()
        g.fillStyle = "rgba(255,255,255,0.75)"
        g.fillRect(0, yy - 0.5, W, 1)
      }
    }

    const drawBits = (g: CanvasRenderingContext2D, L: Layers, W: number, H: number, keep: number) => {
      const cw = W / L.cols
      const ch = H / L.rows
      const fill = PASSES[0].fill
      g.fillStyle = INK
      for (let j = 0; j < L.rows; j++) {
        for (let i = 0; i < L.cols; i++) {
          if (!L.bits[j * L.cols + i]) continue
          if (hash(i + 7, j + 3) > keep) continue
          g.fillRect(i * cw, j * ch, cw * fill, ch * fill)
        }
      }
    }

    const drawBar = (p: number, done: boolean) => {
      const c = barRef.current
      if (!c || !c.width) return
      const g = c.getContext("2d")!
      const d = s.dpr
      const W = c.width / d
      g.setTransform(d, 0, 0, d, 0, 0)
      g.clearRect(0, 0, W, 8)
      const pitch = 2.5
      const cols = Math.floor(W / pitch)
      const fillTo = done ? W : p * W
      const edge = 26
      for (let i = 0; i < cols; i++) {
        const x = i * pitch
        for (let j = 0; j < 3; j++) {
          const y = j * 2.75
          let ink = x < fillTo
          if (!done && ink && x > fillTo - edge) ink = bayer(i, j) < (fillTo - x) / edge
          if (!done && !ink && x < fillTo + 10 && x >= fillTo) ink = bayer(i + 1, j + 2) < 0.18 * (1 - (x - fillTo) / 10)
          g.fillStyle = ink ? INK : "#e7e2d9"
          g.fillRect(x, y, ink ? 2 : 1.4, ink ? 2.2 : 1.4)
        }
      }
    }

    const text = (now: number) => {
      // meta text is written straight to the DOM a few times a second
      if (now - s.lastText < 110) return
      s.lastText = now
      const m = s.meta
      if (!m) return
      const loaded = s.shown * m.bytes
      s.rateHist.push({ t: now, p: s.shown })
      while (s.rateHist.length > 2 && now - s.rateHist[0].t > 900) s.rateHist.shift()
      const h0 = s.rateHist[0]
      const dt = (now - h0.t) / 1000
      const rate = dt > 0.2 ? ((s.shown - h0.p) * m.bytes) / dt : 0
      if (s.phase === "upload" || s.phase === "reveal") {
        if (rateRef.current) {
          const left = rate > 1 ? Math.max(1, Math.ceil(((1 - s.shown) * m.bytes) / rate)) : 0
          rateRef.current.textContent = rate > 1 && s.shown > 0.04 ? mb(rate) + "/s · " + left + " s left" : "starting…"
        }
        if (lineRef.current) lineRef.current.textContent = mb(loaded).replace(" MB", "") + " of " + mb(m.bytes)
        const step = Math.floor(s.shown * 4)
        if (step !== s.lastAnnounce && step > 0 && step < 4) {
          s.lastAnnounce = step
          setSay("Uploading " + m.name + ", " + step * 25 + " percent")
        }
      }
    }

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!s.visible) return
      const c = canvasRef.current
      if (!c || !s.w) return

      // autoplay: ghost cursor and its beats
      if (s.auto && sample) runAuto(now)

      // lerps
      const k = 1 - Math.exp(-dt * 9)
      const fk = 1 - Math.exp(-dt * (s.fieldTarget > s.field ? 6 : 4))
      const moved = Math.abs(s.tx - s.cx) + Math.abs(s.ty - s.cy) + Math.abs(s.fieldTarget - s.field) > 0.0005
      s.cx += (s.tx - s.cx) * k
      s.cy += (s.ty - s.cy) * k
      s.field += (s.fieldTarget - s.field) * fk
      if (s.reduced) s.field = 0

      const el = (now - s.phaseAt) / 1000
      if (s.phase === "upload") {
        const before = s.shown
        s.shown = s.reduced ? s.target : s.shown + (s.target - s.shown) * (1 - Math.exp(-dt * 5))
        if (s.target - s.shown < 0.002) s.shown = s.target
        if (s.shown !== before) s.dirty = true
        if (s.target >= 1 && s.shown >= 1) {
          s.shown = 1
          setPhase("done")
          const m = s.meta
          setSay(m ? "Uploaded " + m.name : "Uploaded")
        }
      }
      const animating =
        moved ||
        s.phase === "reveal" ||
        s.phase === "upload" ||
        (s.phase === "remove" && el < REMOVE_S + 0.1) ||
        s.auto
      if (!animating && !s.dirty) return
      s.dirty = false

      const g = c.getContext("2d")!
      const W = s.w
      const H = s.h
      g.setTransform(s.dpr, 0, 0, s.dpr, 0, 0)
      g.imageSmoothingEnabled = false
      g.fillStyle = paper
      g.fillRect(0, 0, W, H)
      const L = s.layers

      if (s.phase === "idle" || !L) {
        // the copy's boxes change with its text, so measure them while the patch is up
        const panel = panelRef.current
        if (s.field > 0.001 && panel) {
          const r = panel.getBoundingClientRect()
          s.copy = [...panel.querySelectorAll(".dru-title,.dru-sub")].map((e) => {
            const b = e.getBoundingClientRect()
            return { l: b.left - r.left - 4, t: b.top - r.top - 3, r: b.right - r.left + 4, b: b.bottom - r.top + 3 }
          })
        }
        drawGrid(g, W, H, s.field, 1)
      } else if (s.phase === "reveal") {
        drawGrid(g, W, H, 0, 1)
        const t = s.reduced ? 1 : easeOut(el / REVEAL_S)
        const fx = s.dropX * W
        const fy = s.dropY * H
        const far = Math.max(Math.hypot(fx, fy), Math.hypot(W - fx, fy), Math.hypot(fx, H - fy), Math.hypot(W - fx, H - fy))
        g.save()
        g.beginPath()
        g.arc(fx, fy, Math.max(0.1, far * t), 0, Math.PI * 2)
        g.clip()
        g.drawImage(layer(L, 0), 0, 0, W, H)
        g.restore()
      } else if (s.phase === "upload" || s.phase === "error") {
        drawSweep(g, L, W, H, s.shown)
      } else if (s.phase === "done") {
        g.imageSmoothingEnabled = true
        g.drawImage(L.photo, 0, 0, W, H)
      } else if (s.phase === "remove") {
        const u = s.reduced ? 1 : el / REMOVE_S
        if (u < REMOVE_SWEEP) {
          // passes run backwards, from whatever was on screen
          const back = s.target * (1 - easeInOut(u / REMOVE_SWEEP))
          drawSweep(g, L, W, H, back)
        } else {
          const v = Math.min(1, (u - REMOVE_SWEEP) / (1 - REMOVE_SWEEP))
          drawGrid(g, W, H, 0, easeInOut(v))
          drawBits(g, L, W, H, 1 - easeInOut(v))
          if (u >= 1) {
            s.layers = null
            if (s.img && s.img !== s.keep && s.img.src instanceof ImageBitmap) s.img.src.close()
            s.img = null
            if (s.objUrl) {
              URL.revokeObjectURL(s.objUrl)
              s.objUrl = ""
              s.cache = null
            }
            s.meta = null
            s.shown = 0
            s.target = 0
            setMeta(null)
            setPhase("idle")
          }
        }
      }

      if (s.phase === "upload" || s.phase === "reveal" || s.phase === "error") drawBar(s.shown, false)
      else if (s.phase === "done") drawBar(1, true)
      text(now)
    }

    const runAuto = (now: number) => {
      const t = ((now - s.autoStart) / 1000) % LOOP.length
      const loopNo = Math.floor((now - s.autoStart) / 1000 / LOOP.length)
      const root = rootRef.current
      const panel = panelRef.current
      const gh = ghostRef.current
      if (!root || !panel || !gh) return
      const rr = root.getBoundingClientRect()
      const pr = panel.getBoundingClientRect()
      const P = (fx: number, fy: number) => ({ x: pr.left - rr.left + fx * pr.width, y: pr.top - rr.top + fy * pr.height })
      const start = { x: -60, y: rr.height + 40 }
      const a = P(0.7, 0.76)
      const b = P(0.56, 0.58)
      const rest = P(0.74, 0.88)
      let pos = start
      if (t < LOOP.enter[0]) pos = start
      else if (t < LOOP.enter[1]) {
        const e = easeOut((t - LOOP.enter[0]) / (LOOP.enter[1] - LOOP.enter[0]))
        pos = { x: start.x + (a.x - start.x) * e, y: start.y + (a.y - start.y) * e }
      } else if (t < LOOP.drop) {
        const e = easeInOut((t - LOOP.hover[0]) / (LOOP.hover[1] - LOOP.hover[0]))
        pos = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e }
      } else if (t < LOOP.toRemove[0]) {
        const e = easeInOut((t - LOOP.rest[0]) / (LOOP.rest[1] - LOOP.rest[0]))
        pos = { x: b.x + (rest.x - b.x) * e, y: b.y + (rest.y - b.y) * e }
      } else if (t < LOOP.exit[0]) {
        const xr = xRef.current?.getBoundingClientRect()
        const xp = xr ? { x: xr.left - rr.left + xr.width / 2 - 3, y: xr.top - rr.top + xr.height / 2 - 2 } : rest
        const e = easeInOut((t - LOOP.toRemove[0]) / (LOOP.toRemove[1] - LOOP.toRemove[0]))
        pos = { x: rest.x + (xp.x - rest.x) * e, y: rest.y + (xp.y - rest.y) * e }
        s.xp = xp
      } else {
        const px = s.xp.x
        const py = s.xp.y
        const e = easeInOut((t - LOOP.exit[0]) / (LOOP.exit[1] - LOOP.exit[0]))
        pos = { x: px + (start.x - px) * e, y: py + (start.y - py) * e }
      }
      gh.style.transform = "translate3d(" + pos.x.toFixed(1) + "px," + pos.y.toFixed(1) + "px,0)"

      // drag field follows the ghost while the chip is over the panel
      if (t < LOOP.drop && s.phase === "idle") {
        s.tx = (pos.x - (pr.left - rr.left)) / pr.width
        s.ty = (pos.y - (pr.top - rr.top)) / pr.height
        if (t < LOOP.enter[0] + 0.05) {
          s.cx = s.tx
          s.cy = s.ty
        }
        const inside = s.tx > -0.05 && s.tx < 1.05 && s.ty > -0.05 && s.ty < 1.05
        s.fieldTarget = inside ? 1 : 0
        if (inside !== s.over) setOver(inside)
      }

      const fired = s.autoFired as { drop: boolean; click: boolean; loop?: number }
      if (fired.loop !== loopNo) {
        fired.loop = loopNo
        fired.drop = false
        fired.click = false
        setGhost({ on: true, dropped: false, press: false })
      }
      if (!fired.drop && t >= LOOP.drop && t < LOOP.toRemove[0]) {
        fired.drop = true
        setOver(false)
        s.fieldTarget = 0
        setGhost({ on: true, dropped: true, press: false })
        if (S.current.phase === "idle") {
          begin(
            { url: sample!.src, name: sample!.name, bytes: sample!.bytes, w: sample!.width, h: sample!.height, fixed: LOOP.upload },
            { x: s.tx, y: s.ty },
          )
        }
      }
      if (!fired.click && t >= LOOP.click && t < LOOP.exit[1]) {
        fired.click = true
        setGhost({ on: true, dropped: true, press: true })
        window.setTimeout(() => S.current.auto && setGhost({ on: true, dropped: true, press: false }), 140)
        remove()
      }
    }

    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [begin, remove, setPhase, setOver, sample])

  // Real input takes over from the demo.
  React.useEffect(() => {
    const root = rootRef.current!
    const stop = (e: Event) => {
      if (e.isTrusted) stopAuto()
    }
    root.addEventListener("pointerdown", stop, true)
    root.addEventListener("keydown", stop, true)
    root.addEventListener("dragenter", stop, true)
    return () => {
      root.removeEventListener("pointerdown", stop, true)
      root.removeEventListener("keydown", stop, true)
      root.removeEventListener("dragenter", stop, true)
    }
  }, [stopAuto])

  // seed the loop-owned text whenever a new file starts
  React.useEffect(() => {
    if (phase !== "reveal" && phase !== "error") return
    if (rateRef.current) rateRef.current.textContent = phase === "error" ? "" : "starting…"
    if (lineRef.current && meta) lineRef.current.textContent = "0 of " + mb(meta.bytes)
  }, [phase, meta])

  React.useEffect(() => {
    if (!notice) return
    const id = window.setTimeout(() => setNotice(""), 2600)
    return () => window.clearTimeout(id)
  }, [notice])

  // the card opens its meta row once the reveal has filled the frame
  const open_ = phase === "upload" || phase === "done" || phase === "error"
  const busy = phase !== "idle"
  const rootStyle = {
    height,
    width: "100%",
    "--dru-stage": STAGE,
    "--dru-card": CARD,
    "--dru-panel": PANEL,
    "--dru-ink": INK,
    "--dru-muted": MUTED,
    "--dru-dot": DOT,
    "--dru-ok": OK,
    "--dru-bad": BAD,
    "--color-foreground": INK,
    "--color-background": STAGE,
  } as React.CSSProperties

  return (
    <div
      ref={rootRef}
      className={"dru-root" + (className ? " " + className : "")}
      style={rootStyle}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => e.preventDefault()}
    >
      <style>{CSS}</style>
      <div
        className={
          "dru-card" +
          (open_ ? " dru-open" : "") +
          (phase === "done" ? " dru-done" : "") +
          (over ? " dru-over" : "") +
          (busy ? " dru-hide" : "")
        }
      >
        <div
          ref={panelRef}
          className="dru-panel"
          role="button"
          tabIndex={busy ? -1 : 0}
          aria-label={busy ? (meta ? meta.name : "Photo") : title + ", or press Enter to " + browseLabel}
          aria-disabled={busy || undefined}
          onClick={open}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              open()
            }
          }}
          onDragOver={onDragOver}
          onDragEnter={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          onPointerMove={onPointerMove}
          onPointerLeave={onPointerLeave}
          style={{ cursor: busy ? "default" : "pointer" }}
        >
          <canvas ref={canvasRef} className="dru-canvas" aria-hidden="true" />
          <span className="dru-dash" aria-hidden="true" style={{ opacity: busy ? 0 : 1 }} />
          <div className="dru-copy">
            <span className="dru-tile">
              <UploadGlyph />
            </span>
            <p className="dru-title">{over || phase === "reveal" ? dragTitle : title}</p>
            {notice ? (
              <p className="dru-sub dru-err">{notice}</p>
            ) : (
              <p className="dru-sub">
                or <u>{browseLabel}</u> · {hint}
              </p>
            )}
          </div>
        </div>

        <div className="dru-meta" aria-hidden={!open_}>
          <div className="dru-meta-in">
            <div className="dru-meta-box">
              <div className="dru-row">
                <span className="dru-name">{meta?.name ?? " "}</span>
                <span className="dru-slot">
                  {/* written by the frame loop, never by React */}
                  <span ref={rateRef} className="dru-rate" />
                  <button
                    ref={xRef}
                    type="button"
                    className="dru-x"
                    aria-label={"Remove " + (meta?.name ?? "photo")}
                    tabIndex={phase === "done" || phase === "error" ? 0 : -1}
                    onClick={remove}
                    style={phase === "error" ? { opacity: 1, transform: "scale(1)", pointerEvents: "auto" } : undefined}
                  >
                    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                      <path d="M2.5 2.5l7 7m0-7l-7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    </svg>
                  </button>
                </span>
              </div>
              {phase === "done" && meta ? (
                <p className="dru-line dru-ok">
                  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                    <path d="M2 6.4l2.6 2.6L10 3.4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Uploaded · {mb(meta.bytes)} · {meta.w} × {meta.h}
                </p>
              ) : phase === "error" ? (
                <p className="dru-line dru-err">Upload didn't finish · remove and try again</p>
              ) : (
                <p ref={lineRef} className="dru-line" key="progress" />
              )}
              <canvas ref={barRef} className="dru-bar" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        hidden
        onChange={(e) => {
          stopAuto()
          const f = e.target.files?.[0]
          e.target.value = ""
          takeFile(f, { x: 0.5, y: 0.5 })
        }}
      />

      {sample && ghost.on ? (
        <div
          ref={ghostRef}
          className={"dru-ghost" + (ghost.dropped ? " dru-dropped" : "") + (ghost.press ? " dru-press" : "")}
          aria-hidden="true"
          style={{ transform: "translate3d(-80px,120%,0)" }}
        >
          <span className="dru-chip">
            <img src={sample.src} alt="" width={32} height={32} />
            <span>{sample.name}</span>
          </span>
          <svg className="dru-arrow" viewBox="0 0 20 22" aria-hidden="true">
            <path d="M3 2l13.5 11.2-6.1.6 3.6 6.4-2.6 1.4-3.6-6.5L3.6 19.6z" fill={INK} stroke="#fff" strokeWidth="1.3" strokeLinejoin="round" />
          </svg>
        </div>
      ) : null}

      <span className="dru-sr" aria-live="polite">
        {say}
      </span>
    </div>
  )
}
