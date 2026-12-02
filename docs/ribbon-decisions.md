# Ribbon: decisions

Every decision made while building the ribbon, with the alternatives and the reasoning. This becomes the case study write-up.

## Feel (before any code)

**Decision**: calm, like silk drifting underwater, with a touch of precise engineering.

**Alternatives**: confident and fully engineered (a crisp object, controlled motion); playful (a streamer in the wind, quick and loose).

**Why**: calm motion reads as premium and doesn't compete with the content around it. The engineering edge keeps it from feeling vague: clean edges, deliberate curves, motion that drifts but never wobbles. In practice: slow timing, organic noise kept in a narrow range, crisp geometry.

## Step 1: the strip

**Decision (deferred)**: length 10, width 0.6, 128 segments. Achraf deferred this call, so these are the senior's defaults.

**Tech**: React Three Fiber 9.8.2 (three.js as React components), three 0.187.0 (the 3D engine), drei 10.7.9 (ready-made helpers; only `OrbitControls` so far, to drag around the strip). The strip is a hand-built `BufferGeometry`, not a built-in plane, so every number is visible and ours.

**Why these defaults**: long and thin reads as a thread or silk, not a banner, which suits "calm underwater". 128 segments is enough that a bend never shows facets (folded-card corners), and still trivial work for a GPU: 258 vertices.

**Open**: the step-1 ticket (predict vertex and triangle counts) was skipped. It is folded into the step-2 ticket.

## Step 2: the bend

**Tech**: switched to `WebGPURenderer` so the material can be written in TSL. Shader code reads like JavaScript and keeps the WebGPU door open; it falls back to WebGL 2 automatically.

**Starting values**: height 0.5, frequency 0.8, speed 0.5. A single sine wave along the length, moving up and down only.

**Decision (deferred)**: the character of the wave was not chosen; the sine was replaced by noise in step 3, so the question moves there.

## Step 3: noise

**Change**: the sine wave became layered noise: one broad layer plus a finer, weaker one for up and down, and a separate noise read for depth. The ribbon now drifts in 3D and never visibly repeats.

**Starting values**: height 0.9, scale 0.25, speed 0.12, detail 0.35. Slow and broad, aimed at "calm underwater".

**Pending**: how organic (where it sits between alive and seasick).

## Ember palette

**Trigger**: Achraf: wants better colour, maybe not two-tone, maybe orange to red.

**Decision**: `PALETTES.ember` is active: one warm family in Tailwind colours. Front amber-300 → orange-500 → red-600; back orange-300 → red-500 → rose-700, the same story a step deeper, so folds read as a deeper shade instead of a second colour family. Warm hues sit next to each other on the colour wheel, so the OKLab blend never passes through grey (unlike orange to blue). The other palettes stay in `PALETTES`.
