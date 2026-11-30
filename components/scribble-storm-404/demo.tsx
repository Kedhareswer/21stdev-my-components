"use client"

import ScribbleStorm404 from "@/components/ui/scribble-storm-404"

// The story plays once when it scrolls into view (about 5.5 s), then idles.
// Move the pointer through the paper storm; hover "take me home" to cheer Blot up.
export default function Demo() {
  return (
    // w-full: 21st centres demos in a flex wrapper that would shrink this to 0px.
    <div className="w-full">
      <ScribbleStorm404 height={720} />
    </div>
  )
}
