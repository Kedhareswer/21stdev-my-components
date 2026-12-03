import DuskCrtAuth from "@/components/ui/dusk-crt-auth"

// 420 px tall: 21st's preview frame is about 674 × 420, and anything taller scrolls there.
export default function DuskCrtAuthDemo() {
  return (
    <DuskCrtAuth
      height={420}
      brand="Vesper"
      onSubmit={(v) => new Promise((resolve) => setTimeout(() => resolve(v), 1400))}
      onSocial={(provider) => console.log("continue with", provider)}
    />
  )
}
