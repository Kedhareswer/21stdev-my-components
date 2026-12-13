"use client"

/**
 * Pomo assistant app: one working mini app in a phone. Home (a throwable mascot, a handwritten question,
 * three starters, a composer), a send that carries the typed text into its bubble, a scripted assistant, a
 * plan card you can skip and book, a note card, a tray sheet and a menu that goes home. Install-safe: one
 * file, react and the Pomo kit only, every style scoped under .pma.
 */
import * as React from "react"
import { Pomo, PomoPhone, PomoRoot, PomoIcon, PomoRound, PomoInkButton, PomoChip, PomoSticker, PomoUnderline, PomoRoll, PomoBubble, clamp, damp, fmtHours, type PomoIconName, type PomoPose, type PomoTone } from "@/components/ui/pomo-kit"

// #region pomo-script
/* The assistant's whole brain: plain data and one pure function, lifted out and run by tests. */
export const POMO_PLAN = [
  { id: "gym", label: "Gym", time: "7:00", tone: "leaf", icon: "gym", min: 60 },
  { id: "standup", label: "Standup", time: "9:30", tone: "mustard", icon: "chat", min: 30 },
  { id: "lunch", label: "Lunch", time: "12:30", tone: "tomato", icon: "bowl", min: 60 },
  { id: "dentist", label: "Dentist", time: "3:00", tone: "blue", icon: "tooth", min: 90 },
  { id: "mum", label: "Call mum", time: "6:00", tone: "plum", icon: "heart", min: 30 },
]
export const POMO_STARTERS = [
  { text: "Plan my Thursday", icon: "calendar" },
  { text: "Draft a note", icon: "note" },
  { text: "What's next?", icon: "clock" },
]
export const POMO_BOOKED_CHIPS = ["Plan another day", "Draft a note", "What's next?"]
export function keptTotals(skipped: boolean[]) {
  let n = 0
  let min = 0
  POMO_PLAN.forEach((p, i) => {
    if (!skipped[i]) {
      n++
      min += p.min
    }
  })
  return { n, min }
}
export function bookedText(n: number) {
  return n + (n === 1 ? " thing" : " things") + " on Thursday. I'll nudge you ten minutes before each."
}
export function reply(text: string) {
  const t = String(text).toLowerCase()
  const has = (...w: string[]) => w.some((k) => t.includes(k))
  if (has("thursday", "plan", "day")) return { kind: "plan", text: "Done. I moved two things and kept your lunch free.", chips: ["Draft a note", "What's next?"] }
  if (has("note", "draft", "write")) return { kind: "note", text: "Here's a first pass. Tap a line to change it.", chips: ["Plan my Thursday", "What's next?"] }
  if (has("next", "now", "today")) return { kind: "next", text: "Next up is your standup at 9:30. After that you're free until lunch.", chips: ["Plan my Thursday", "Draft a note"] }
  return { kind: "other", text: "I can plan a day, draft a note or tell you what's next. Which one?", chips: POMO_STARTERS.map((s) => s.text) }
}
// #endregion

const PROMPT = "Plan my Thursday around the dentist at 3"
const NOTE = [
  ["Hi, quick check-in on Project 01.", "Hello, a short update on Project 01."],
  ["Could we move our call to Thursday?", "Are you free to talk on Thursday?"],
  ["Thanks, Kedhareswer", "Best, Kedhareswer"],
]
const OUT = "cubic-bezier(.23,1,.32,1)"
const INOUT = "cubic-bezier(.77,0,.175,1)"
const S = 76
const H = S * 1.083
const HX = 195
const HY = 372
const G = 2600
const CE = 56 + H
const DS = 44 / 76
const REGION_TOP = 150
const FLOOR = 758

const CSS = [
  ".pma{overflow:hidden}",
  ".pma .pma-screen{position:absolute;inset:0;overflow:hidden}",
  ".pma .pma-hd{position:absolute;top:64px;z-index:30}",
  ".pma .pma-tag{position:absolute;left:0;right:0;top:112px;display:flex;justify-content:center;z-index:25;pointer-events:none;opacity:0;transform:translateY(-6px);transition:opacity .27s var(--pm-out),transform .27s var(--pm-out)}",
  ".pma .pma-screen[data-chat=true] .pma-tag{opacity:1;transform:none;transition-delay:.15s}",
  ".pma .pma-tag span{background:var(--pm-surface);border-radius:12px;padding:1px 12px 3px;font-size:16px}",
  ".pma .pma-home{position:absolute;inset:0;pointer-events:none;transform-origin:50% 50%;transition:opacity .42s var(--pm-out),transform .42s var(--pm-out),visibility 0s}",
  ".pma .pma-screen[data-chat=true] .pma-home{opacity:0;transform:scale(.96);visibility:hidden;transition:opacity .42s var(--pm-out),transform .42s var(--pm-out),visibility 0s linear .42s}",
  ".pma .pma-q{position:absolute;left:0;right:0;top:392px;text-align:center;animation:pma-up .5s var(--pm-out) .07s both}",
  ".pma .pma-st{position:absolute;left:0;right:0;top:480px;display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:0 16px}",
  ".pma .pma-st>div{pointer-events:auto;animation:pma-up .4s var(--pm-out) both}",
  /* mascot */
  ".pma .pma-tom{position:absolute;left:0;top:0;z-index:40;cursor:grab;touch-action:none;transform-origin:50% 50%;animation:pma-fade .5s var(--pm-out) both}",
  ".pma .pma-tom:active{cursor:grabbing}",
  /* thread */
  ".pma .pma-thread{position:absolute;left:0;right:0;top:150px;bottom:144px;overflow:clip;z-index:10;-webkit-mask-image:linear-gradient(transparent,#000 24px);mask-image:linear-gradient(transparent,#000 24px)}",
  // The thread only takes taps once the chat is open; on the home screen the starter chips sit under it.
  ".pma .pma-screen[data-chat=false] .pma-thread{pointer-events:none}",
  ".pma .pma-col{position:relative;display:flex;flex-direction:column;gap:8px;padding:0 16px 4px}",
  ".pma .pma-it{display:flex;flex-direction:column}",
  ".pma .pma-it[data-k=me]{animation:pma-fade .42s var(--pm-out) both}",
  ".pma .pma-it[data-k=pomo]{transform-origin:0 100%;animation:pma-dotin .32s var(--pm-out) both}",
  ".pma .pma-it[data-k=stamp]{animation:pma-up .32s var(--pm-out) .1s both}",
  ".pma .pma-stamp{align-self:center;color:var(--pm-soft)}",
  ".pma .pm-bubble{line-height:22px}",
  ".pma .pm-bubble[data-from=pomo]{border-bottom-left-radius:5px;transform-origin:0 100%}",
  ".pma .pma-dots{display:flex;gap:5px;height:22px;align-items:center}",
  ".pma .pma-dots i{width:7px;height:7px;border-radius:50%;background:var(--pm-soft);animation:pma-wave 1s ease-in-out infinite}",
  ".pma .pma-dots i:nth-child(2){animation-delay:.15s}.pma .pma-dots i:nth-child(3){animation-delay:.3s}",
  ".pma .pma-w{display:inline-block;animation:pma-w .25s var(--pm-out) both}",
  ".pma .pma-card{align-self:stretch;transform-origin:0 100%;transition:opacity .3s var(--pm-out),transform .3s var(--pm-out)}",
  ".pma .pma-card[data-leaving=true]{opacity:0;transform:scale(.9) translateY(10px)}",
  ".pma .pma-rise{animation:pma-rise .42s var(--pm-out) both}",
  ".pma .pma-tiles{display:flex;justify-content:space-between}",
  ".pma .pma-tile{animation:pma-pop .38s var(--pm-out) both}",
  ".pma .pma-tile[data-gone=true] .pm-sticker{opacity:0;transition:none}",
  ".pma .pma-lines{display:grid;gap:2px}",
  ".pma .pma-line{display:block;width:100%;text-align:left;padding:7px 0;font-size:16px;line-height:22px}",
  ".pma .pma-line:active{opacity:.6}",
  ".pma .pma-fly{position:absolute;left:0;top:0;z-index:45;pointer-events:none}",
  ".pma .pma-fly .pm-sticker{transition:none}",
  ".pma .pma-ft{font-size:16px;line-height:22px;color:var(--pm-ink)}",
  ".pma .pma-ft span{display:block}",
  ".pma .pma-ft .b{position:absolute;left:0;top:0;width:100%;color:#fff;opacity:0}",
  ".pma .pma-ico{width:32px;height:32px;border-radius:50%;background:var(--pm-ink);color:var(--pm-on-ink);display:grid;place-items:center}",
  ".pma .pm-badge{animation:pma-badge .22s var(--pm-out) both}",
  ".pma .pm-under path{animation-name:pma-draw!important}",
  /* chips */
  ".pma .pma-chips{position:absolute;left:0;right:0;bottom:98px;display:flex;gap:8px;padding:0 16px;z-index:20;overflow-x:auto;scrollbar-width:none;touch-action:pan-x;transition:opacity .2s var(--pm-out),visibility 0s}",
  ".pma .pma-chips::-webkit-scrollbar{display:none}",
  ".pma .pma-chips[data-show=false]{opacity:0;visibility:hidden;pointer-events:none;transition:opacity .2s var(--pm-out),visibility 0s linear .2s}",
  ".pma .pma-chips>div{flex:none;animation:pma-slide .36s var(--pm-out) both}",
  /* composer */
  ".pma .pma-comp{position:absolute;left:16px;right:16px;bottom:34px;height:140px;z-index:20;pointer-events:none}",
  ".pma .pma-comp>*{pointer-events:auto}",
  ".pma .pma-comp .pma-cbg{position:absolute;inset:0;background:var(--pm-surface);pointer-events:none;transition:clip-path .42s var(--pm-out)}",
  ".pma .pma-comp .pma-pill{position:absolute;left:62px;right:0;bottom:0;flex:none;background:transparent;transition:opacity .2s var(--pm-out)}",
  ".pma .pma-comp[data-open=true] .pma-pill{opacity:0;pointer-events:none}",
  ".pma .pma-ta{position:absolute;left:20px;right:20px;bottom:52px;resize:none;border:0;outline:0;background:transparent;color:var(--pm-ink);font:inherit;font-size:16px;line-height:22px;padding:0;margin:0;overflow:hidden;opacity:0;pointer-events:none;transition:opacity .25s var(--pm-out) .1s}",
  ".pma .pma-ta::placeholder{color:var(--pm-soft)}",
  ".pma .pma-comp[data-open=true] .pma-ta{opacity:1;pointer-events:auto}",
  ".pma .pma-send{position:absolute;right:8px;bottom:8px;width:36px;height:36px;border-radius:50%;background:var(--pm-me);color:#fff;display:grid;place-items:center;opacity:0;transform:scale(.9);pointer-events:none;transition:opacity .25s var(--pm-out) .15s,transform .25s var(--pm-out) .15s}",
  ".pma .pm-phone[data-platform=android] .pma-send{border-radius:14px}",
  ".pma .pma-comp[data-open=true] .pma-send{opacity:1;transform:none;pointer-events:auto}",
  ".pma .pma-comp[data-open=true] .pma-send:disabled{opacity:.35}",
  /* tray sheet */
  ".pma .pma-sheetwrap{position:absolute;inset:0;z-index:50}",
  ".pma .pma-back{position:absolute;inset:0;background:color-mix(in srgb, var(--pm-ink) 30%, transparent);opacity:0;transition:opacity .36s var(--pm-out)}",
  ".pma .pma-sheetwrap[data-open=true] .pma-back{opacity:1}",
  ".pma .pma-sheet{position:absolute;left:0;right:0;bottom:0;min-height:330px;padding:10px 16px 48px;background:var(--pm-card);border-radius:var(--pm-r-card) var(--pm-r-card) 0 0;transform:translateY(100%);transition:transform .36s cubic-bezier(.32,.72,0,1)}",
  ".pma .pma-sheetwrap[data-open=true] .pma-sheet{transform:none}",
  ".pma .pma-grab{width:40px;height:5px;border-radius:3px;background:var(--pm-soft);opacity:.4;margin:0 auto 8px}",
  ".pma .pma-sh{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}",
  ".pma .pma-list{display:grid;gap:8px;max-height:440px;overflow:auto;overscroll-behavior:contain}",
  ".pma .pma-row{display:flex;align-items:center;gap:12px;padding:8px 12px;border-radius:var(--pm-r-bubble);background:var(--pm-shelf)}",
  ".pma .pma-row i{width:40px;height:40px;flex:none;border-radius:12px;background:var(--pm-tone);color:#fff;display:grid;place-items:center}",
  ".pma .pma-row span:first-of-type{flex:1;min-width:0}",
  /* keyframes */
  "@keyframes pma-fade{from{opacity:0}}",
  "@keyframes pma-up{from{opacity:0;transform:translateY(10px)}}",
  "@keyframes pma-rise{from{opacity:0;transform:translateY(36px)}}",
  "@keyframes pma-pop{from{opacity:0;transform:translateY(26px) scale(.9)}}",
  "@keyframes pma-dotin{from{opacity:0;transform:translateY(8px) scale(.9)}}",
  "@keyframes pma-slide{from{opacity:0;transform:translateX(-36px)}}",
  "@keyframes pma-w{from{opacity:0;filter:blur(4px)}}",
  "@keyframes pma-wave{0%,60%,100%{transform:none}30%{transform:translateY(-5px)}}",
  "@keyframes pma-badge{from{opacity:0;transform:scale(.9)}}",
  "@keyframes pma-draw{from{clip-path:inset(-100% 100% -100% -5%)}to{clip-path:inset(-100% -5% -100% -5%)}}",
  "@media (prefers-reduced-motion:reduce){.pma .pma-screen *,.pma .pma-screen *::before{animation:none!important}.pma .pma-home,.pma .pma-tag,.pma .pma-card,.pma .pma-send,.pma .pma-sheet{transform:none!important;transition:opacity .15s linear!important}.pma .pma-cbg{transition:none}.pma .pma-sheetwrap[data-open=false] .pma-sheet{opacity:0}}",
].join("\n")

const useIso = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
const eio = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2)
const ABORT = { abort: true }

interface Item { id: number; k: "stamp" | "me" | "pomo" | "plan" | "note"; text?: string; hide?: boolean; dots?: boolean; head?: boolean; leaving?: boolean; auto?: boolean }
interface TrayItem { id: number; icon: PomoIconName; label: string; time: string; tone: string }
interface Rect { x: number; y: number; w: number; h: number }
interface Mx { st: string; x: number; y: number; vx: number; vy: number; rot: number; sc: number; t: number; T: number; dx: number; dy: number; arc: number; hop: number; floor: number; docked: boolean; pose: string; hist: { t: number; x: number; y: number }[]; j: { x: number; y: number; sc: number }; down: { t: number; x: number; y: number; on: boolean } }

function Words(p: { text: string }) {
  return (
    <>
      {p.text.split(" ").map((w, i) => (
        <React.Fragment key={i}>
          <span className="pma-w" style={{ animationDelay: 150 + i * 55 + "ms" }}>{w}</span>{" "}
        </React.Fragment>
      ))}
    </>
  )
}

/** The assistant bubble. When its content changes (dots to text) it grows from its old size, no cut. */
function Msg(p: { it: Item }) {
  const ref = React.useRef(null as HTMLDivElement | null)
  const prev = React.useRef(null as { w: number; h: number } | null)
  useIso(() => {
    const el = ref.current
    if (!el) return
    const n = { w: el.offsetWidth, h: el.offsetHeight }
    const o = prev.current
    prev.current = n
    if (o && !p.it.dots && el.animate && !reduced() && (o.w !== n.w || o.h !== n.h))
      el.animate([{ transform: "scale(" + o.w / n.w + "," + o.h / n.h + ")" }, { transform: "none" }], { duration: 320, easing: OUT })
  }, [!!p.it.dots])
  return (
    <div ref={ref} className="pm-bubble" data-from="pomo">
      {p.it.dots ? (
        <div className="pma-dots" role="status" aria-label="Pomo is typing"><i /><i /><i /></div>
      ) : (
        <>
          {p.it.head ? <div className="pm-h" style={{ marginBottom: 10 }}><PomoUnderline draw>All booked!</PomoUnderline></div> : null}
          <Words text={p.it.text || ""} />
        </>
      )}
    </div>
  )
}

function PlanCard(p: { it: Item; onBook: (id: number, kept: number[], els: HTMLElement[]) => void; autoSkip?: () => boolean; onSkip?: () => void }) {
  const [skipped, setSkipped] = React.useState(POMO_PLAN.map(() => false))
  const [booked, setBooked] = React.useState(false)
  const els = React.useRef([] as (HTMLElement | null)[])
  const { n, min } = keptTotals(skipped)
  const flip = (i: number) => setSkipped((s) => s.map((v, j) => (j === i ? !v : v)))
  React.useEffect(() => {
    const live = p.autoSkip
    if (!live) return
    const t = window.setTimeout(() => {
      if (live()) setSkipped((s) => s.map((v, j) => (j === 0 ? true : v)))
    }, 2140)
    return () => window.clearTimeout(t)
  }, [])
  const book = () => {
    if (booked || !n) return
    const kept = POMO_PLAN.map((_, i) => i).filter((i) => !skipped[i])
    setBooked(true)
    p.onBook(p.it.id, kept, kept.map((i) => (els.current[i] as HTMLElement).firstElementChild as HTMLElement))
  }
  return (
    <div className="pma-card" data-leaving={p.it.leaving ? "true" : "false"}>
      <div className="pm-card pma-rise">
        <div className="pm-shelf">
          <h2 className="pm-h">Your Thursday</h2>
          <p className="pm-x pm-soft" style={{ margin: "2px 0 12px" }}>Tap to skip anything you'd rather keep.</p>
          <div className="pma-tiles">
            {POMO_PLAN.map((t, i) => (
              <div key={t.id} className="pma-tile" ref={(e) => { els.current[i] = e }} data-gone={booked && !skipped[i] ? "true" : "false"} style={{ animationDelay: 260 + i * 70 + "ms" }}>
                <PomoSticker tone={t.tone as PomoTone} icon={t.icon as PomoIconName} label={t.label} sub={t.time} skipped={skipped[i]} onClick={() => { if (!booked) { flip(i); if (p.onSkip) p.onSkip() } }} />
              </div>
            ))}
          </div>
        </div>
        <PomoInkButton style={{ marginTop: 6 }} disabled={!n} onClick={book}>
          <span>Book <PomoRoll value={String(n)} /> · <PomoRoll value={fmtHours(min)} /></span>
        </PomoInkButton>
      </div>
    </div>
  )
}

function NoteCard(p: { onSave: (svg: SVGElement) => void }) {
  const [v, setV] = React.useState([0, 0, 0])
  const [saved, setSaved] = React.useState(false)
  const wrap = React.useRef(null as HTMLDivElement | null)
  return (
    <div className="pma-card">
      <div className="pm-card pma-rise">
        <div className="pm-shelf">
          <h2 className="pm-h">Note to Client 1</h2>
          <div className="pma-lines">
            {NOTE.map((l, i) => (
              <button key={i} type="button" className="pma-line" onClick={() => setV((a) => a.map((x, j) => (j === i ? (x + 1) % 2 : x)))}>{l[v[i]]}</button>
            ))}
          </div>
        </div>
        <div ref={wrap}>
          <PomoInkButton
            style={{ marginTop: 6 }}
            disabled={saved}
            icon={saved ? "check" : "note"}
            onClick={() => {
              const svg = wrap.current ? wrap.current.querySelector("svg") : null
              setSaved(true)
              if (svg) p.onSave(svg as unknown as SVGElement)
            }}
          >
            {saved ? "Saved" : "Save to notes"}
          </PomoInkButton>
        </div>
      </div>
    </div>
  )
}

export function PomoAssistantAppTemplate(props: { height?: string; platform?: "ios" | "android"; autoplay?: boolean; onEvent?: (name: "toss" | "send" | "skip" | "book" | "tray") => void }) {
  const height = props.height ?? "100svh"
  const evRef = React.useRef(props.onEvent)
  evRef.current = props.onEvent
  const autoSub = React.useRef(false)
  const platform = props.platform ?? "ios"
  const autoplay = props.autoplay ?? false

  const phoneRef = React.useRef(null as HTMLDivElement | null)
  const screenRef = React.useRef(null as HTMLDivElement | null)
  const tomRef = React.useRef(null as HTMLDivElement | null)
  const regionRef = React.useRef(null as HTMLDivElement | null)
  const colRef = React.useRef(null as HTMLDivElement | null)
  const taRef = React.useRef(null as HTMLTextAreaElement | null)
  const trayBtn = React.useRef(null as HTMLButtonElement | null)
  const closeBtn = React.useRef(null as HTMLButtonElement | null)

  const [chat, setChat] = React.useState(false)
  const [items, setItems] = React.useState([] as Item[])
  const [chips, setChips] = React.useState({ list: [] as string[], show: false, n: 0 })
  const [tray, setTray] = React.useState([] as TrayItem[])
  const [sheet, setSheet] = React.useState(0)
  const [dragY, setDragY] = React.useState(null as number | null)
  const [open, setOpen] = React.useState(false)
  const [text, setText] = React.useState("")
  const [taH, setTaH] = React.useState(22)
  const [busy, setBusy] = React.useState(false)
  const [pose, setPose] = React.useState("idle" as PomoPose)
  const [homeKey, setHomeKey] = React.useState(0)

  const mRef = React.useRef({ st: "idle", x: HX, y: HY, vx: 0, vy: 0, rot: 0, sc: 1, t: 0, T: 0, dx: 0, dy: 0, arc: 0, hop: 36, floor: FLOOR, docked: false, pose: "idle", hist: [], j: { x: HX, y: HY, sc: 1 }, down: { t: 0, x: 0, y: 0, on: false } } as Mx)
  const mx = React.useRef({ dock: () => {}, home: () => {}, cheer: () => {}, say: (_p: PomoPose) => {} })
  const api = React.useRef({ submit: (_t: string, _f?: boolean) => {} })
  const offRef = React.useRef(0)
  const stick = React.useRef(true)
  const drag = React.useRef({ on: false, cap: false, y0: 0, o0: 0 })
  const sdrag = React.useRef({ on: false, y0: 0, ly: 0, lt: 0, v: 0 })
  const epoch = React.useRef(0)
  const alive = React.useRef(true)
  const touched = React.useRef(false)
  const autoMsg = React.useRef(false)
  const busyRef = React.useRef(false)
  const chatRef = React.useRef(false)
  const idc = React.useRef(0)
  const timers = React.useRef(new Set() as Set<number>)

  // ------------------------------------------------------------ small helpers
  const sc = () => (phoneRef.current ? phoneRef.current.getBoundingClientRect().width / 390 : 1) || 1
  const rel = (el: Element): Rect => {
    const p = (phoneRef.current as HTMLDivElement).getBoundingClientRect()
    const s = p.width / 390 || 1
    const r = el.getBoundingClientRect()
    return { x: (r.left - p.left) / s, y: (r.top - p.top) / s, w: r.width / s, h: r.height / s }
  }
  const wait = (ms: number) => {
    const ep = epoch.current
    return new Promise<void>((res, rej) => {
      const t = window.setTimeout(() => {
        timers.current.delete(t)
        if (!alive.current || ep !== epoch.current) rej(ABORT)
        else res()
      }, ms)
      timers.current.add(t)
    })
  }
  const later = (fn: () => void, ms: number) => {
    const t = window.setTimeout(() => {
      timers.current.delete(t)
      if (alive.current) fn()
    }, ms)
    timers.current.add(t)
  }
  const frames = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))
  const guard = async (fn: () => Promise<void>) => {
    try {
      await fn()
    } catch (e) {
      if (e !== ABORT) throw e
    }
  }
  const add = (it: Omit<Item, "id">) => {
    const id = ++idc.current
    stick.current = true
    setItems((p) => [...p, { ...it, id }])
    return id
  }
  const patch = (id: number, o: Partial<Item>) => setItems((p) => p.map((i) => (i.id === id ? { ...i, ...o } : i)))
  const showChips = (list: string[]) => setChips((c) => ({ list, show: true, n: c.n + 1 }))
  const hideChips = () => setChips((c) => ({ ...c, show: false }))

  // thread offset: translate the column so the newest content is visible; the user can drag or wheel it
  const maxUp = () => {
    const c = colRef.current
    const r = regionRef.current
    return c && r ? Math.max(0, c.offsetHeight - r.clientHeight) : 0
  }
  const setOff = (v: number, anim: boolean) => {
    const c = colRef.current
    if (!c) return
    offRef.current = v
    c.style.transition = anim && !reduced() ? "transform .3s var(--pm-out)" : "none"
    c.style.transform = "translateY(" + v + "px)"
  }

  // a flight: the node travels from one box to another on an arc, shrinking, then is removed by the caller
  const flight = (node: Node, from: Rect, to: Rect, delay: number, end: number, arc: number) => {
    const outer = document.createElement("div")
    const inner = document.createElement("div")
    outer.className = "pma-fly"
    outer.style.cssText = "left:" + from.x + "px;top:" + from.y + "px;width:" + from.w + "px;height:" + from.h + "px"
    inner.appendChild(node)
    outer.appendChild(inner)
    ;(screenRef.current as HTMLDivElement).appendChild(outer)
    const dx = to.x + to.w / 2 - (from.x + from.w / 2)
    const dy = to.y + to.h / 2 - (from.y + from.h / 2)
    outer.animate([{ transform: "none" }, { transform: "translate(" + dx + "px," + dy + "px) scale(" + end + ")" }], { duration: 500, delay, easing: INOUT, fill: "both" })
    inner.animate([{ transform: "none", easing: "ease-in-out" }, { transform: "translateY(" + -arc + "px)", easing: "ease-in-out" }, { transform: "none" }], { duration: 500, delay, easing: "linear", fill: "both" })
    return outer
  }
  const land = (it: Omit<TrayItem, "id">, node: HTMLElement | null) => {
    if (node) node.remove()
    setTray((p) => [...p, { ...it, id: ++idc.current }])
    const b = trayBtn.current
    if (b && !reduced()) b.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 260, easing: OUT })
  }

  // ------------------------------------------------------------ the conversation
  const book = (id: number, kept: number[], els: HTMLElement[]) =>
    guard(async () => {
      if (evRef.current) evRef.current("book")
      busyRef.current = true
      setBusy(true)
      hideChips()
      const rm = reduced()
      const tb = trayBtn.current
      const to = tb ? rel(tb) : null
      kept.forEach((pi, k) => {
        const t = POMO_PLAN[pi]
        const item = { icon: t.icon as PomoIconName, label: t.label, time: t.time, tone: t.tone }
        if (rm || !to) return later(() => land(item, null), 0)
        const node = flight(els[k].cloneNode(true), rel(els[k]), to, k * 70, 0.3, 70)
        later(() => land(item, node), 500 + k * 70)
      })
      const N = kept.length
      await wait(rm ? 150 : 500 + N * 70 + 200)
      patch(id, { leaving: true })
      await wait(rm ? 150 : 300)
      const d = ++idc.current
      setItems((p) => p.map((i) => (i.id === id ? { id: d, k: "pomo", dots: true } : i)))
      mx.current.say("think")
      await wait(900)
      mx.current.say("idle")
      mx.current.cheer()
      const line = bookedText(N)
      patch(d, { dots: false, head: true, text: line })
      await wait(150 + line.split(" ").length * 55 + 280)
      showChips(POMO_BOOKED_CHIPS)
      busyRef.current = false
      setBusy(false)
    })

  const saveNote = (svg: SVGElement) => {
    const tb = trayBtn.current
    const item = { icon: "note" as PomoIconName, label: "Note to Client 1", time: "Today", tone: "me" }
    if (reduced() || !tb) return land(item, null)
    const r = rel(svg)
    const ico = document.createElement("div")
    ico.className = "pma-ico"
    ico.innerHTML = svg.outerHTML
    const node = flight(ico, { x: r.x - 6, y: r.y - 6, w: 32, h: 32 }, rel(tb), 0, 0.6, 50)
    later(() => land(item, node), 500)
  }

  const submit = (raw: string, force?: boolean) =>
    guard(async () => {
      const msg = raw.trim()
      if (!msg || (busyRef.current && !force)) return
      const wasAuto = autoSub.current
      autoSub.current = false
      if (!wasAuto && evRef.current) evRef.current("send")
      busyRef.current = true
      setBusy(true)
      const rm = reduced()
      const ta = taRef.current
      const a = ta ? rel(ta) : null
      let fly = null as HTMLDivElement | null
      try {
        hideChips()
        if (a && !rm) {
          fly = document.createElement("div")
          fly.className = "pma-fly pma-ft"
          fly.style.cssText = "left:" + a.x + "px;top:" + a.y + "px;width:" + Math.min(a.w, 262) + "px"
          fly.innerHTML = '<span class="a"></span><span class="b"></span>'
          ;(fly.firstChild as HTMLElement).textContent = msg
          ;(fly.lastChild as HTMLElement).textContent = msg
          ;(screenRef.current as HTMLDivElement).appendChild(fly)
        }
        if (!chatRef.current) {
          chatRef.current = true
          setChat(true)
          add({ k: "stamp" })
        }
        mx.current.dock()
        if (ta) ta.blur()
        setOpen(false)
        setText("")
        const id = add({ k: "me", text: msg, hide: !rm })
        if (fly && a) {
          await frames()
          const col = colRef.current
          const rg = regionRef.current
          const node = col ? (col.querySelector('[data-id="' + id + '"] .pma-t') as HTMLElement | null) : null
          if (col && rg && node) {
            const dx = node.offsetLeft - a.x
            const dy = REGION_TOP - Math.max(0, col.offsetHeight - rg.clientHeight) + node.offsetTop - a.y
            const o = { duration: 420, easing: INOUT, fill: "forwards" as const }
            fly.animate([{ transform: "none" }, { transform: "translate(" + dx + "px," + dy + "px)" }], o)
            ;(fly.firstChild as HTMLElement).animate([{ opacity: 1 }, { opacity: 0 }], { ...o, easing: "linear" })
            ;(fly.lastChild as HTMLElement).animate([{ opacity: 0 }, { opacity: 1 }], { ...o, easing: "linear" })
          }
          await wait(430)
          patch(id, { hide: false })
          await frames()
        } else await wait(rm ? 150 : 0)
      } finally {
        if (fly) fly.remove()
      }
      await wait(120)
      const r = reply(msg)
      mx.current.say("think")
      const d = add({ k: "pomo", dots: true })
      await wait(1100)
      patch(d, { dots: false, text: r.text })
      mx.current.say("idle")
      await wait(150 + r.text.split(" ").length * 55 + 280)
      if (r.kind === "plan") {
        add({ k: "plan", auto: autoMsg.current && !touched.current })
        await wait(900)
      } else if (r.kind === "note") {
        add({ k: "note" })
        await wait(500)
      }
      showChips(r.chips)
      busyRef.current = false
      setBusy(false)
    })

  const viaComposer = (label: string) => {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    setOpen(true)
    setText(label)
    guard(async () => {
      await wait(260)
      await api.current.submit(label, true)
    })
  }

  const reset = () => {
    epoch.current++
    busyRef.current = false
    chatRef.current = false
    setBusy(false)
    setChat(false)
    setItems([])
    setChips((c) => ({ ...c, show: false }))
    setOpen(false)
    setText("")
    setPose("idle")
    stick.current = true
    setOff(0, false)
    setHomeKey((k) => k + 1)
    mx.current.home()
  }
  api.current.submit = submit

  // ------------------------------------------------------------ tray sheet
  const openTray = () => {
    if (evRef.current) evRef.current("tray")
    setSheet(1)
    frames().then(() => {
      if (alive.current) setSheet(2)
    })
  }
  const closeTray = () => {
    setDragY(null)
    setSheet((s) => (s === 2 ? 1 : s))
  }
  React.useEffect(() => {
    if (sheet === 2 && closeBtn.current) closeBtn.current.focus({ preventScroll: true })
    if (sheet !== 1) return
    const t = window.setTimeout(() => {
      setSheet(0)
      if (trayBtn.current) trayBtn.current.focus({ preventScroll: true })
    }, 380)
    return () => window.clearTimeout(t)
  }, [sheet])
  React.useEffect(() => {
    if (sheet !== 2) return
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeTray()
    }
    window.addEventListener("keydown", k)
    return () => window.removeEventListener("keydown", k)
  }, [sheet])
  const sDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return
    sdrag.current = { on: true, y0: e.clientY, ly: 0, lt: performance.now(), v: 0 }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const sMove = (e: React.PointerEvent) => {
    const d = sdrag.current
    if (!d.on) return
    const dy = Math.max(0, (e.clientY - d.y0) / sc())
    const now = performance.now()
    if (now - d.lt > 16) {
      d.v = (dy - d.ly) / ((now - d.lt) / 1000)
      d.ly = dy
      d.lt = now
    }
    setDragY(dy)
  }
  const sUp = (e: React.PointerEvent) => {
    const d = sdrag.current
    if (!d.on) return
    d.on = false
    const dy = Math.max(0, (e.clientY - d.y0) / sc())
    if (dy > 80 || d.v > 600) closeTray()
    else setDragY(null)
  }

  // ------------------------------------------------------------ thread drag and wheel
  const tDown = (e: React.PointerEvent) => {
    drag.current = { on: true, cap: false, y0: e.clientY, o0: offRef.current }
  }
  const tMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d.on) return
    const dy = (e.clientY - d.y0) / sc()
    if (!d.cap && Math.abs(dy) < 6) return
    if (!d.cap) {
      d.cap = true
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    const v = clamp(d.o0 + dy, -maxUp(), 0)
    setOff(v, false)
    stick.current = v <= -maxUp() + 2
  }
  const tUp = () => {
    drag.current.on = false
  }
  const tWheel = (e: React.WheelEvent) => {
    const v = clamp(offRef.current - e.deltaY, -maxUp(), 0)
    setOff(v, false)
    stick.current = v <= -maxUp() + 2
  }

  // keep the newest content in view as the column grows or shrinks
  React.useEffect(() => {
    const c = colRef.current
    const r = regionRef.current
    if (!c || !r || typeof ResizeObserver === "undefined") return
    const fit = () => {
      if (stick.current) setOff(-maxUp(), true)
      else setOff(clamp(offRef.current, -maxUp(), 0), false)
    }
    const ro = new ResizeObserver(fit)
    ro.observe(c)
    ro.observe(r)
    return () => ro.disconnect()
  }, [])

  // composer: auto-grow the textarea, focus on open, tell the mascot where the floor is
  useIso(() => {
    const ta = taRef.current
    if (!ta) return
    ta.style.height = "auto"
    const h = clamp(ta.scrollHeight, 22, 66)
    ta.style.height = h + "px"
    setTaH(h)
  }, [text, open])
  React.useEffect(() => {
    if (open && taRef.current) taRef.current.focus({ preventScroll: true })
  }, [open])
  React.useEffect(() => {
    mRef.current.floor = open ? 810 - (14 + taH + 52) : FLOOR
  }, [open, taH])

  // ------------------------------------------------------------ mascot: grab, throw, wall, pancake, hop home
  useIso(() => {
    const el = tomRef.current
    const phone = phoneRef.current
    if (!el || !phone) return
    const o = mRef.current
    const W = 40
    const poseTo = (p: PomoPose) => {
      if (o.pose !== p) {
        o.pose = p
        setPose(p)
      }
    }
    const go = (st: string, p?: PomoPose) => {
      o.st = st
      o.t = 0
      if (p) poseTo(p)
    }
    const P = (e: PointerEvent) => {
      const r = phone.getBoundingClientRect()
      const s = r.width / 390 || 1
      return [(e.clientX - r.left) / s, (e.clientY - r.top) / s]
    }
    const vel = () => {
      const now = performance.now()
      const h = o.hist.filter((a) => now - a.t <= 80)
      if (h.length < 2) return [0, 0]
      const a = h[0]
      const b = h[h.length - 1]
      const d = (b.t - a.t) / 1000
      return d < 0.01 ? [0, 0] : [(b.x - a.x) / d, (b.y - a.y) / d]
    }
    const hopNow = () => {
      o.hop = o.docked ? 14 : 36
      go("hop", "crouch")
    }
    const down = (e: PointerEvent) => {
      if (o.st === "dock") return
      e.preventDefault()
      try {
        el.setPointerCapture(e.pointerId)
      } catch (_) {}
      const p = P(e)
      o.down = { t: performance.now(), x: p[0], y: p[1], on: true }
      if (o.docked) return
      o.dx = o.x - p[0]
      o.dy = o.y - p[1]
      o.hist = [{ t: performance.now(), x: p[0], y: p[1] }]
      o.vx = o.vy = 0
      go("held", "held")
    }
    const move = (e: PointerEvent) => {
      if (!o.down.on || o.st !== "held") return
      const p = P(e)
      o.hist.push({ t: performance.now(), x: p[0], y: p[1] })
      if (o.hist.length > 30) o.hist.shift()
      o.x = clamp(p[0] + o.dx, 46, 344)
      o.y = clamp(p[1] + o.dy, CE, o.floor)
    }
    const up = (e: PointerEvent) => {
      if (!o.down.on) return
      o.down.on = false
      try {
        el.releasePointerCapture(e.pointerId)
      } catch (_) {}
      const p = P(e)
      const tap = Math.hypot(p[0] - o.down.x, p[1] - o.down.y) < 6 && performance.now() - o.down.t < 250
      if (o.docked) {
        if (tap && o.st !== "dock") hopNow()
        return
      }
      if (o.st !== "held") return
      if (tap) return hopNow()
      if (evRef.current) evRef.current("toss")
      if (reduced()) {
        o.x = HX
        o.y = HY
        o.rot = 0
        return go("idle", "idle")
      }
      const v = vel()
      o.vx = clamp(v[0], -3500, 3500)
      o.vy = clamp(v[1], -3500, 3500)
      go("fly")
    }
    el.addEventListener("pointerdown", down)
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerup", up)
    el.addEventListener("pointercancel", up)

    mx.current = {
      dock: () => {
        if (o.docked) return
        o.down.on = false
        o.docked = true
        if (reduced()) {
          o.x = HX
          o.y = 110
          o.sc = DS
          o.rot = 0
          return go("docked", "idle")
        }
        o.j = { x: o.x, y: o.y, sc: o.sc }
        go("dock", "idle")
      },
      home: () => {
        o.down.on = false
        o.docked = false
        if (reduced()) {
          o.x = HX
          o.y = HY
          o.rot = 0
          o.sc = 1
          return go("idle", "idle")
        }
        o.j = { x: o.x, y: o.y, sc: o.sc }
        go("jump", "cheer")
      },
      cheer: () => {
        if (o.docked) go("dockcheer", "cheer")
      },
      say: (p: PomoPose) => {
        if (o.st === "docked" || o.st === "idle") poseTo(p)
      },
    }

    const stickWall = () => {
      o.vx = o.vy = 0
      o.rot = 0
      o.x = o.x < 195 ? 20 : 370
      go("stick", "wall")
    }
    const step = (dt: number) => {
      o.t += dt
      o.T += dt
      let rt = 0
      let tau = 0.125
      o.arc = 0
      if (o.st === "held") {
        rt = clamp(vel()[0] * 0.02, -25, 25)
        tau = 1 / 12
      } else if (o.st === "fly") {
        o.vy += G * dt
        o.x += o.vx * dt
        o.y += o.vy * dt
        if (o.x < W) {
          o.x = W
          if (o.vx < 0) {
            if (-o.vx > 500) return stickWall()
            o.vx = -o.vx * 0.45
          }
        }
        if (o.x > 390 - W) {
          o.x = 390 - W
          if (o.vx > 0) {
            if (o.vx > 500) return stickWall()
            o.vx = -o.vx * 0.45
          }
        }
        if (o.y < CE) {
          o.y = CE
          if (o.vy < 0) o.vy = -o.vy * 0.45
        }
        if (o.y > o.floor) {
          o.y = o.floor
          if (o.vy > 700) {
            o.vx = o.vy = 0
            o.rot = 0
            o.x = clamp(o.x, S * 0.9, 390 - S * 0.9) // pancake is 1.75x wide: keep it inside the phone
            return go("pancake", "pancake")
          }
          o.vy = -o.vy * 0.45
          o.vx *= 0.7
          if (Math.abs(o.vy) < 160) {
            o.vx = o.vy = 0
            go("rest", "idle")
          }
        }
        tau = 1 / 6
      } else if (o.st === "stick") {
        if (o.t > 0.35) {
          o.vy = 0
          go("slide")
        }
      } else if (o.st === "slide") {
        o.vy += 1400 * dt
        o.y += o.vy * dt
        if (o.y >= o.floor) {
          o.y = o.floor
          o.vy = 0
          go("rest", "idle")
        }
      } else if (o.st === "pancake") {
        if (o.t > 0.7) go("rest", "idle")
      } else if (o.st === "rest") {
        if (o.t > 0.25 && o.pose === "idle") poseTo("crouch")
        if (o.t > 0.47) {
          o.j = { x: o.x, y: o.y, sc: o.sc }
          go("jump", "cheer")
        }
      } else if (o.st === "jump") {
        const u = Math.min(1, o.t / 0.6)
        o.x = o.j.x + (HX - o.j.x) * u
        o.y = o.j.y + (HY - o.j.y) * u - 480 * u * (1 - u)
        o.rot = 360 * u
        o.sc = o.j.sc + (1 - o.j.sc) * u
        if (u >= 1) {
          o.x = HX
          o.y = HY
          o.rot = 0
          o.sc = 1
          go("land", "crouch")
        }
      } else if (o.st === "land") {
        if (o.t > 0.12) go("idle", "idle")
      } else if (o.st === "hop") {
        const u = (o.t - 0.12) / 0.5
        if (u >= 0 && u <= 1) {
          if (o.pose === "crouch") poseTo("cheer")
          o.arc = reduced() ? 0 : o.hop * 4 * u * (1 - u)
        }
        if (o.t > 0.62) {
          if (o.docked) go("docked", "idle")
          else if (Math.hypot(o.x - HX, o.y - HY) > 3) go("rest", "idle")
          else go("idle", "idle")
        }
      } else if (o.st === "dock") {
        const e = eio(Math.min(1, o.t / 0.42))
        o.x = o.j.x + (HX - o.j.x) * e
        o.y = o.j.y + (110 - o.j.y) * e
        o.sc = o.j.sc + (DS - o.j.sc) * e
        if (o.t >= 0.42) go("docked", "idle")
      } else if (o.st === "dockcheer") {
        if (o.t > 1) go("docked", "idle")
      }
      if (o.st !== "jump" && o.st !== "dock") {
        o.rot = damp(o.rot, rt, dt, tau)
        o.sc = damp(o.sc, o.st === "held" ? 1.3 : o.docked ? DS : 1, dt, 1 / 14)
      }
    }
    const render = () => {
      const bob = o.st === "idle" || o.st === "docked" ? -(Math.sin(o.T * 3) + 1) * (o.docked ? 0.5 : 1) : 0
      const k = o.sc - 1
      el.style.transform = "translate(" + (o.x - S / 2).toFixed(2) + "px," + (o.y + bob - o.arc - H - (k * H) / 2).toFixed(2) + "px) rotate(" + o.rot.toFixed(2) + "deg) scale(" + o.sc.toFixed(3) + ")"
      el.style.filter = k > 0.003 ? "drop-shadow(0 " + (k * 50).toFixed(1) + "px " + (k * 40).toFixed(1) + "px color-mix(in srgb, var(--pm-line) 35%, transparent))" : ""
    }
    let last = performance.now()
    let raf = 0
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      step(dt)
      render()
      raf = requestAnimationFrame(loop)
    }
    render()
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener("pointerdown", down)
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerup", up)
      el.removeEventListener("pointercancel", up)
    }
  }, [])

  // ------------------------------------------------------------ autoplay and unmount
  React.useEffect(() => {
    alive.current = true
    const stop = () => {
      touched.current = true
    }
    let i = 0
    let t = 0
    const typeStep = () => {
      if (touched.current || !alive.current) return
      i++
      setText(PROMPT.slice(0, i))
      if (i < PROMPT.length) t = window.setTimeout(typeStep, 36)
      else
        t = window.setTimeout(() => {
          if (touched.current) return
          autoMsg.current = true
          autoSub.current = true
          api.current.submit(PROMPT)
        }, 350)
    }
    if (autoplay) {
      window.addEventListener("pointerdown", stop, true)
      window.addEventListener("keydown", stop, true)
      t = window.setTimeout(() => {
        if (touched.current) return
        setOpen(true)
        typeStep()
      }, 1200)
    }
    const ts = timers.current
    return () => {
      alive.current = false
      window.clearTimeout(t)
      window.removeEventListener("pointerdown", stop, true)
      window.removeEventListener("keydown", stop, true)
      ts.forEach((x) => window.clearTimeout(x))
      ts.clear()
    }
  }, [])

  // ------------------------------------------------------------ render
  const cardH = 14 + taH + 52
  const clip = open ? "inset(" + (140 - cardH) + "px 0px 0px 0px round var(--pm-r-card))" : "inset(88px 0px 0px 62px round var(--pm-r-pill))"
  const canSend = open && !busy && text.trim().length > 0
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      if (canSend) submit(text)
    } else if (e.key === "Escape" && !text.trim()) setOpen(false)
  }

  return (
    <PomoRoot className="pma" style={{ height, background: "color-mix(in srgb, var(--pm-paper) 88%, var(--pm-ink))" }}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <PomoPhone platform={platform} height={height} phoneRef={phoneRef}>
        <div className="pma-screen" ref={screenRef} data-chat={chat ? "true" : "false"}>
          <div className="pma-home" key={homeKey} aria-hidden={chat}>
            <div className="pma-q pm-h">
              So, what's on your<br />plate <PomoUnderline draw>today</PomoUnderline>?
            </div>
            <div className="pma-st">
              {POMO_STARTERS.map((s, i) => (
                <div key={s.text} style={{ animationDelay: 200 + i * 70 + "ms" }}>
                  <PomoChip icon={s.icon as PomoIconName} onClick={() => viaComposer(s.text)}>{s.text}</PomoChip>
                </div>
              ))}
            </div>
          </div>

          <PomoRound icon="menu" label="Menu" onClick={reset} style={{ position: "absolute", left: 16, top: 64, zIndex: 30 }} />
          <PomoRound icon="tray" label="Your tray" badge={tray.length || undefined} onClick={openTray} btnRef={trayBtn} style={{ position: "absolute", right: 16, top: 64, zIndex: 30 }} />
          <div className="pma-tag"><span className="pm-hand">Pomo</span></div>

          <div className="pma-thread" ref={regionRef} onPointerDown={tDown} onPointerMove={tMove} onPointerUp={tUp} onPointerCancel={tUp} onWheel={tWheel}>
            <div className="pma-col" ref={colRef}>
              {items.map((it) => (
                <div key={it.id} className="pma-it" data-id={it.id} data-k={it.k}>
                  {it.k === "stamp" ? <div className="pma-stamp pm-hand pm-b">Today · 9:41</div> : null}
                  {it.k === "me" ? (
                    <PomoBubble from="me"><span className="pma-t" style={{ display: "block", opacity: it.hide ? 0 : 1 }}>{it.text}</span></PomoBubble>
                  ) : null}
                  {it.k === "pomo" ? <Msg it={it} /> : null}
                  {it.k === "plan" ? <PlanCard it={it} onBook={book} onSkip={() => { if (evRef.current) evRef.current("skip") }} autoSkip={it.auto ? () => !touched.current : undefined} /> : null}
                  {it.k === "note" ? <NoteCard onSave={saveNote} /> : null}
                </div>
              ))}
            </div>
          </div>

          <div className="pma-chips" data-show={chips.show && !open ? "true" : "false"} onWheel={(e) => { e.currentTarget.scrollLeft += e.deltaY }}>
            {chips.list.map((c, i) => (
              <div key={chips.n + c} style={{ animationDelay: i * 70 + "ms" }}>
                <PomoChip onClick={() => viaComposer(c)}>{c}</PomoChip>
              </div>
            ))}
          </div>

          <div className="pma-comp" data-open={open ? "true" : "false"}>
            <div className="pma-cbg" style={{ clipPath: clip }} />
            <PomoRound icon="plus" label="Add" onClick={() => setOpen(true)} style={{ position: "absolute", left: 0, bottom: 0, width: 52, height: 52 }} />
            <button type="button" className="pm-pill pma-pill" onClick={() => setOpen(true)} tabIndex={open ? -1 : 0}>
              <span style={{ opacity: busy ? 0 : 1, transition: busy ? "none" : "opacity .2s var(--pm-out)" }}>Ask Pomo anything</span>
              <PomoIcon name="mic" />
            </button>
            <textarea ref={taRef} className="pma-ta" rows={1} value={text} placeholder={busy ? "" : "Ask Pomo anything"} aria-label="Message Pomo" aria-hidden={!open} tabIndex={open ? 0 : -1} onChange={(e) => setText(e.target.value)} onKeyDown={onKey} />
            <button type="button" className="pma-send" aria-label="Send" disabled={!canSend} onClick={() => submit(text)}>
              <PomoIcon name="send" size={18} />
            </button>
          </div>

          <div className="pma-tom" ref={tomRef}>
            <Pomo size={S} pose={pose} />
          </div>

          {sheet > 0 ? (
            <div className="pma-sheetwrap" data-open={sheet === 2 ? "true" : "false"}>
              <div className="pma-back" onClick={closeTray} />
              <div
                className="pma-sheet"
                role="dialog"
                aria-modal="true"
                aria-label="Your tray"
                style={dragY !== null ? { transform: "translateY(" + dragY + "px)", transition: "none" } : undefined}
                onPointerDown={sDown}
                onPointerMove={sMove}
                onPointerUp={sUp}
                onPointerCancel={sUp}
              >
                <div className="pma-grab" />
                <div className="pma-sh">
                  <h2 className="pm-h">Your tray</h2>
                  <PomoRound icon="close" label="Close tray" onClick={closeTray} btnRef={closeBtn} />
                </div>
                {tray.length ? (
                  <div className="pma-list">
                    {tray.map((r) => (
                      <div key={r.id} className="pma-row">
                        <i style={{ ["--pm-tone" as string]: "var(--pm-" + r.tone + ")" } as React.CSSProperties}><PomoIcon name={r.icon} size={22} /></i>
                        <span className="pm-b">{r.label}</span>
                        <span className="pm-s pm-soft">{r.time}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="pm-b pm-soft" style={{ margin: 0 }}>Nothing here yet. Ask me to plan something.</p>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </PomoPhone>
    </PomoRoot>
  )
}

export default PomoAssistantAppTemplate
