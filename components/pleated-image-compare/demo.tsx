"use client"

import PleatedImageCompare from "@/components/ui/pleated-image-compare"

export default function PleatedImageCompareDemo() {
  return (
    <div style={{ width: "100%" }}>
      <PleatedImageCompare
        height="100svh"
        line="Pull the bridge across"
        beforeAlt="An old town on a green river, with no bridge"
        afterAlt="The same view with a stone arch bridge over the river"
        defaultValue={56}
      />
    </div>
  )
}
