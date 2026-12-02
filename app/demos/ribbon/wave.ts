import {
  abs,
  cameraPosition,
  cos,
  cross,
  dot,
  faceDirection,
  float,
  max,
  mix,
  modelWorldMatrix,
  mx_noise_float,
  normalize,
  oneMinus,
  positionLocal,
  pow,
  reflect,
  sin,
  smoothstep,
  time,
  uniform,
  varying,
  vec3,
  vec4,
} from "three/tsl";
import { Color, DoubleSide, MeshBasicNodeMaterial, type Node, Vector3 } from "three/webgpu";
import { mixOklab } from "./oklab";

/**
 * The ribbon: one piece of soft cloth, twisted and fanned, moving like fabric in a light wind.
 *
 * Vertex shader: each point of the cloth grid is placed by its position along (x) and across (v, 0 to 1):
 * a shared drifting path, a twist, a fan that opens toward one end, and small billows that travel across it.
 * Fragment shader: colour flows across the cloth, one light from top to bottom, fine fibre lines, soft edges.
 */

// Motion. Uniforms: one value shared by every vertex, set from JavaScript, readable on the GPU.
export const wave = {
  height: uniform(2), // how far the path drifts up/down and toward/away
  scale: uniform(0.05), // how long the path's curves are (lower = longer, slower bends)
  speed: uniform(0.045), // how fast the large shapes drift (0 = frozen)
  twist: uniform(3.2), // uneven roll from slow noise (radians): some stretches lie flat, others turn over
  turns: uniform(1.2), // a gentle steady twist underneath, in full turns along the whole length
  spin: uniform(0.04), // how fast that steady twist creeps along the cloth
};

// The cloth: how it fans and billows.
export const cloth = {
  pinch: uniform(6), // width at the narrow end
  open: uniform(12), // width at the wide end (a flag, not a ribbon)
  billow: uniform(0.9), // how deep the soft folds across the width are
  gust: uniform(0.5), // waves that travel along the cloth, like wind through a flag
  gustSpeed: uniform(0.35), // how fast that ripple travels
};

// A colour on the GPU is just three numbers (red, green, blue, each 0–1, in "linear" light: see the glossary).
const rgb = (hex: string) => uniform(new Vector3(...new Color(hex).toArray()));

// Colour: a two-sided cloth, three stops on the front and three on the back.
// STUDY is matched by eye to the reference homepage, for learning. ORIGINAL is our own palette.
// CITRUS uses Tailwind palette colours (names in the comments), blue on the back to citrus on the front.
export const PALETTES = {
  // Active: one warm family, Tailwind colours. The back is the same story a step deeper, so folds read as a deeper
  // shade rather than a different colour.
  ember: {
    front: ["#fcd34d", "#f97316", "#dc2626"], // amber-300 → orange-500 → red-600
    back: ["#fdba74", "#ef4444", "#be123c"], // orange-300 → red-500 → rose-700
  },
  // Tailwind colours, orange → blue → purple. The back runs the same way in lighter shades.
  dusk: {
    front: ["#fb923c", "#38bdf8", "#8b5cf6"], // orange-400 → sky-400 → violet-500
    back: ["#fdba74", "#60a5fa", "#a855f7"], // orange-300 → blue-400 → purple-500
  },
  citrus: {
    front: ["#38bdf8", "#a3e635", "#facc15"], // sky-400 → lime-400 → yellow-400
    back: ["#0369a1", "#0ea5e9", "#a5f3fc"], // sky-700 → sky-500 → cyan-200
  },
  study: {
    front: ["#f26bd0", "#ff8a2b", "#ffc54d"], // pink-magenta → orange → amber
    back: ["#aebcff", "#8a5cff", "#e46be0"], // lavender → violet → pink
  },
  original: {
    front: ["#14d4ec", "#7fdc2a", "#ffb21f"], // cyan → lime → amber
    back: ["#4a2cf0", "#2f6bff", "#b9c8ff"], // violet → cobalt → periwinkle
  },
};
const ACTIVE = PALETTES.ember;

export const palette = {
  front: ACTIVE.front.map(rgb),
  back: ACTIVE.back.map(rgb),
  white: rgb("#ffffff"),
};

// Light. Faked: one fixed direction plus a vertical gradient, no real light objects in the scene.
export const light = {
  direction: uniform(new Vector3(-0.2, 0.9, 0.4).normalize()), // mostly from above
  topLift: uniform(0.06), // how much the top of the cloth leans toward white
  bottomDrop: uniform(0.14), // how much the bottom of the cloth loses brightness
  span: uniform(5), // the height over which top fades to bottom (world units)
  shadow: uniform(0.82), // brightness of the side facing away from the light (1 = no shading)
  gloss: uniform(0), // 0 = no round sheen: the reference has fold lines, not glare spots. Raise for a glossier cloth
  rim: uniform(0.9), // bright light along folds and edges seen side-on (Fresnel)
};

// Surface: what makes it read as silk.
export const surface = {
  streaks: uniform(0.2), // strength of the fibre lines running along the length (0 = smooth)
  density: uniform(180), // how many lines fit across the cloth
  feather: uniform(0.025), // how soft the long edges are (fraction of the width): just a clean, slightly soft edge
};

/**
 * Where a point of the cloth goes. x: along the length. v: across the width, 0 to 1.
 * Everything except the billow is shared across the width, so the cloth twists and fans as one piece.
 */
/**
 * One layer of the cloth. Every layer shares the big drifting path, so they move together like one piece; each has
 * its own share of the width, its own starting roll, its own slice of the noise (seed) and its own weave: a slow
 * push in and out of the surface, so layers pass through each other and intertwine.
 */
export type Layer = {
  seed: number; // which part of the noise this layer reads for its own details
  phase: number; // its starting roll around the length (radians)
  width: number; // share of the full width (1 = the whole cloth)
  weave: number; // how far it moves in and out of the shared surface
  tint: number; // slides it along the palette, so layers don't match exactly
};

export const MAIN_LAYER: Layer = { seed: 0, phase: 0, width: 1, weave: 0, tint: 0 };

function clothAt(x: Node<"float">, v: Node<"float">, length: number, layer: Layer) {
  const where = vec3(x.mul(wave.scale), time.mul(wave.speed), 0);
  // The path: a broad drift plus a finer one moving at its own pace, so the big shape never settles into a loop.
  const fineWhere = vec3(x.mul(wave.scale.mul(2.3)), time.mul(wave.speed.mul(1.6)), 9);
  const path = vec3(0, mx_noise_float(where), mx_noise_float(where.add(vec3(0, 0, 21))))
    .add(vec3(0, mx_noise_float(fineWhere), mx_noise_float(fineWhere.add(vec3(0, 0, 13)))).mul(0.35))
    .mul(wave.height);

  // Twist: mostly from slow, low-frequency noise, so the rate of twisting changes along the cloth and over time:
  // some stretches lie nearly flat, others roll over. A gentle steady twist underneath keeps it turning at all.
  const unevenTwist = mx_noise_float(vec3(x.mul(0.09), time.mul(wave.speed.mul(1.3)), 35)).mul(wave.twist);
  const steadyTwist = x.mul(wave.turns.mul((2 * Math.PI) / length)).add(time.mul(wave.spin));
  // Each layer adds its own starting roll and a little roll of its own, so the layers fan apart and cross.
  const ownTwist = mx_noise_float(vec3(x.mul(0.12), time.mul(wave.speed), 200 + layer.seed)).mul(0.8);
  const angle = unevenTwist
    .add(steadyTwist)
    .add(layer.phase)
    .add(ownTwist.mul(Math.min(1, layer.weave))); // the main layer (weave 0) keeps the shared twist
  const across = vec3(0, cos(angle), sin(angle)); // across the cloth
  const out = vec3(0, sin(angle).negate(), cos(angle)); // out of the cloth's surface

  // Fan: narrow at one end, wide at the other, and the width breathes a little along the cloth over time.
  const breathe = float(1).add(mx_noise_float(vec3(x.mul(0.07), time.mul(wave.speed), 110)).mul(0.18));
  const spread = mix(cloth.pinch, cloth.open, smoothstep(length * -0.5, length * 0.5, x))
    .mul(breathe)
    .mul(layer.width);

  // Billow: soft folds across the width that drift slowly, plus wind waves travelling along the cloth.
  const folds = mx_noise_float(vec3(x.mul(0.18), v.mul(1.6), time.mul(wave.speed).add(50 + layer.seed)))
    .mul(cloth.billow)
    .mul(mix(float(0.7), float(1.3), abs(v.sub(0.5)).mul(2))); // deeper toward the edges
  // Gusts travel from the narrow end to the wide end and grow as they go, like a flag from its pole. They come
  // from noise sliding along the cloth (x − time), not sine waves, so there is no regular rhythm: gusts arrive,
  // swell and fade unevenly. Three layers, each finer and faster.
  const free = smoothstep(length * -0.5, length * 0.5, x); // 0 at the narrow end, 1 at the wide end
  const flow = x.sub(time.mul(cloth.gustSpeed.mul(4)));
  const gust1 = mx_noise_float(vec3(flow.mul(0.3), v.mul(1.2), 60 + layer.seed));
  const gust2 = mx_noise_float(vec3(flow.mul(0.65), v.mul(2.4), 80 + layer.seed)).mul(0.45);
  // A third, finer layer: short ripples whose crests run across the cloth, the small waves you see on a flag.
  const gust3 = mx_noise_float(vec3(flow.mul(1.4), v.mul(0.8), 95 + layer.seed)).mul(0.22);
  // Gustiness: the wind's strength itself rises and falls, over time and along the cloth (gusty spells, then calm).
  const gustiness = smoothstep(-0.35, 0.55, mx_noise_float(vec3(x.mul(0.05).sub(time.mul(0.08)), 0, 90)))
    .mul(0.75)
    .add(0.25);
  // Edges flutter more than the middle, like real fabric.
  const edge = mix(float(0.6), float(1.5), abs(v.sub(0.5)).mul(2));
  const ripple = gust1.add(gust2).add(gust3).mul(cloth.gust).mul(free.mul(0.75).add(0.25)).mul(gustiness).mul(edge);

  // Weave: a slow push in and out of the shared surface, different for each layer, so they pass through each other.
  const weave = mx_noise_float(vec3(x.mul(0.15), time.mul(wave.speed.mul(1.2)), 300 + layer.seed)).mul(layer.weave);

  return path.add(across.mul(spread.mul(v.sub(0.5)))).add(out.mul(folds.add(ripple).add(weave)));
}

/** Three-stop gradient, mixed in OKLab. */
function threeStops([a, b, c]: Node<"vec3">[], t: Node<"float">) {
  if (!a || !b || !c) throw new Error("a side of the cloth needs three colours");
  return mixOklab(mixOklab(a, b, smoothstep(0, 0.5, t)), c, smoothstep(0.5, 1, t));
}
const frontColour = (t: Node<"float">) => threeStops(palette.front, t);
const backColour = (t: Node<"float">) => threeStops(palette.back, t);

export function makeClothMaterial(length: number, width: number, layer: Layer = MAIN_LAYER) {
  // Transparent only for the soft edges and ends; depth write stays on, so folds in front hide folds behind.
  const material = new MeshBasicNodeMaterial({ side: DoubleSide, transparent: true });

  // ── Vertex shader ────────────────────────────────────────────────────────────────
  const x = positionLocal.x;
  const v = positionLocal.y.div(width).add(0.5); // 0 at one long edge, 1 at the other
  const here = clothAt(x, v, length, layer);
  const bent = vec3(x, 0, 0).add(here);
  material.positionNode = bent;

  // The normal, the honest way now that the cloth curves both ways: step a tiny bit along and a tiny bit across,
  // and take the direction perpendicular to both steps.
  const EPS = 0.01;
  const alongStep = vec3(EPS, 0, 0).add(clothAt(x.add(EPS), v, length, layer).sub(here));
  const acrossStep = clothAt(x, v.add(EPS), length, layer).sub(here);
  const normal = normalize(cross(alongStep, acrossStep));

  // ── Hand-off to the fragment shader ──────────────────────────────────────────────
  const along = varying(x.div(length).add(0.5)); // 0 at the narrow end, 1 at the wide end
  const acrossT = varying(v);
  const surfaceNormal = varying(modelWorldMatrix.mul(vec4(normal, 0)).xyz);
  const worldPosition = varying(modelWorldMatrix.mul(vec4(bent, 1)).xyz);

  // ── Fragment shader ──────────────────────────────────────────────────────────────
  const n = normalize(surfaceNormal).mul(faceDirection); // both sides of the cloth light up
  const toCamera = normalize(cameraPosition.sub(worldPosition));
  const facing = abs(dot(n, toCamera)); // 1 = facing you, 0 = edge-on

  // Two-sided cloth: the front and the back are different colour families, so every curl and fold shows a change
  // of colour. faceDirection is +1 when we see the front, -1 for the back.
  const t = acrossT.mul(0.7).add(along.mul(0.3)).add(layer.tint);
  const front = smoothstep(-0.2, 0.2, faceDirection); // 1 on the front, 0 on the back
  const base = mixOklab(backColour(t), frontColour(t), front);

  // One light from top to bottom; darker means less light, never a different hue.
  const height = smoothstep(light.span.negate(), light.span, worldPosition.y);
  const graded = mixOklab(base, palette.white, height.mul(light.topLift)).mul(
    mix(oneMinus(light.bottomDrop), float(1), height),
  );
  const facingLight = dot(n, light.direction).mul(0.5).add(0.5);
  const shaded = graded.mul(mix(light.shadow, float(1), facingLight));

  // Silk: fibre lines along the length (noise dense across, slow along), a white sheen, a soft tinted rim.
  const grain = mx_noise_float(vec3(acrossT.mul(surface.density), along.mul(3), 0));
  const fibre = float(1).add(grain.mul(surface.streaks));
  const bounce = max(dot(reflect(light.direction.negate(), n), toCamera), float(0));
  const sheen = pow(bounce, mix(float(8), float(90), light.gloss)).mul(light.gloss);
  // Fold highlight: where the cloth turns side-on to us (a fold or a curling edge) it reflects a crisp, bright line.
  const rim = pow(oneMinus(facing), float(10)).mul(light.rim); // high power: only the true fold line lights up
  material.colorNode = shaded.mul(fibre).add(palette.white.mul(sheen.add(rim)));

  // Soft long edges, and the cloth fades in at both ends.
  const edges = smoothstep(0, surface.feather, acrossT).mul(smoothstep(1, oneMinus(surface.feather), acrossT));
  const ends = smoothstep(0, 0.06, along).mul(smoothstep(1, 0.94, along));
  material.opacityNode = edges.mul(ends);
  return material;
}
