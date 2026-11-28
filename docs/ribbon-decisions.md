# Ribbon: decisions

Every decision made while building the ribbon, with the alternatives and the reasoning. This becomes the case study write-up.

## Feel (before any code)

**Decision**: calm, like silk drifting underwater, with a touch of precise engineering.

**Alternatives**: confident and fully engineered (a crisp object, controlled motion); playful (a streamer in the wind, quick and loose).

**Why**: calm motion reads as premium and doesn't compete with the content around it. The engineering edge keeps it from feeling vague: clean edges, deliberate curves, motion that drifts but never wobbles. In practice: slow timing, organic noise kept in a narrow range, crisp geometry.

## Step 1: the strip

**Starting values**: length 8, width 1, 32 segments (placeholders until the decision below).

**Tech**: React Three Fiber 9.8.2 (three.js as React components), three 0.187.0 (the 3D engine), drei 10.7.9 (ready-made helpers; only `OrbitControls` so far, to drag around the strip). The strip is a hand-built `BufferGeometry`, not a built-in plane, so every number is visible and ours.

**Pending**: length, width and segment count.
