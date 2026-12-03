import DuskCrtAuth from "@/components/ui/dusk-crt-auth"

// 21st's preview frame is about 674 × 420 and scrolls anything taller, so wide frames
// get at most 440 px. Phones (under ~600 px wide) get the full screen height.
export default function DuskCrtAuthDemo() {
  return (
    <DuskCrtAuth
      height="min(100svh, max(440px, (720px - 100vw) * 8))"
      brand="Vesper"
      onSubmit={(v) => new Promise((resolve) => setTimeout(() => resolve(v), 1400))}
      onSocial={(provider) => console.log("continue with", provider)}
    />
  )
}
