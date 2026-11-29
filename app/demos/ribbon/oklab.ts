import { dot, max, mix, pow, vec3 } from "three/tsl";
import type { Node } from "three/webgpu";

/**
 * Mixing colours in OKLab instead of RGB.
 *
 * RGB describes a colour as amounts of red, green and blue light. Halfway between a blue and an orange in RGB is a
 * muddy grey, because the channels cancel out. OKLab describes a colour the way eyes perceive it: lightness (L), and
 * two colour axes (a: green ↔ red, b: blue ↔ yellow). Halfway in OKLab looks halfway to a person, so gradients stay
 * clean and evenly bright.
 *
 * The numbers below are the published OKLab conversion (Björn Ottosson, 2020). You don't need to know them: think of
 * them as a fixed recipe, like the formula that turns °F into °C. Each row turns three numbers into one new number.
 */
type Rows = readonly [readonly number[], readonly number[], readonly number[]];

// Linear RGB → cone response (roughly: how much each of the three colour sensors in the eye reacts).
const RGB_TO_LMS: Rows = [
  [0.4122214708, 0.5363325363, 0.0514459929],
  [0.2119034982, 0.6806995451, 0.1073969566],
  [0.0883024619, 0.2817188376, 0.6299787005],
];
// Cone response (after a cube root, which models how perception compresses brightness) → OKLab.
const LMS_TO_LAB: Rows = [
  [0.2104542553, 0.793617785, -0.0040720468],
  [1.9779984951, -2.428592205, 0.4505937099],
  [0.0259040371, 0.7827717662, -0.808675766],
];
// …and the same two steps backwards.
const LAB_TO_LMS: Rows = [
  [1, 0.3963377774, 0.2158037573],
  [1, -0.1055613458, -0.0638541728],
  [1, -0.0894841775, -1.291485548],
];
const LMS_TO_RGB: Rows = [
  [4.0767416621, -3.3077115913, 0.2309699292],
  [-1.2684380046, 2.6097574011, -0.3413193965],
  [-0.0041960863, -0.7034186147, 1.707614701],
];

/** Apply a 3×3 recipe: each output number is one row's weights times the three input numbers, added up (a dot). */
function apply([r0, r1, r2]: Rows, v: Node<"vec3">) {
  const row = (r: readonly number[]) => vec3(r[0] ?? 0, r[1] ?? 0, r[2] ?? 0);
  return vec3(dot(row(r0), v), dot(row(r1), v), dot(row(r2), v));
}

function toOklab(rgb: Node<"vec3">) {
  const lms = apply(RGB_TO_LMS, rgb);
  // Cube root. WebGPU wants both sides of max() and pow() to be the same shape, so the 0 and the ⅓ are vec3 too.
  return apply(LMS_TO_LAB, pow(max(lms, vec3(0)), vec3(1 / 3)));
}

function fromOklab(lab: Node<"vec3">) {
  const lms = apply(LAB_TO_LMS, lab);
  return apply(LMS_TO_RGB, lms.mul(lms).mul(lms)); // undo the cube root: cube it
}

/** Blend two colours by t (0 = a, 1 = b), the perceptual way. */
export function mixOklab(a: Node<"vec3">, b: Node<"vec3">, t: Node<"float">) {
  return fromOklab(mix(toOklab(a), toOklab(b), t));
}
