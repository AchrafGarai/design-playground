import { mx_noise_float, positionLocal, time, uniform, vec3 } from "three/tsl";
import { DoubleSide, MeshBasicNodeMaterial } from "three/webgpu";

/**
 * The ribbon's material, with a vertex shader that bends it.
 *
 * Step 3: noise instead of a sine wave. Noise is a smooth, endless, never-repeating landscape of hills and valleys.
 * Each vertex looks up the height of that landscape at "its place along the ribbon", while we slowly walk through
 * the landscape over time. Same input, same answer: it is smooth, not random.
 */

// Uniforms: one value shared by every vertex, set from JavaScript, readable on the GPU.
export const wave = {
  height: uniform(0.9), // how far the ribbon drifts from its rest position
  scale: uniform(0.25), // how wide the hills in the landscape are (lower = longer, lazier curves)
  speed: uniform(0.12), // how fast we walk through the landscape (0 = frozen)
  detail: uniform(0.35), // strength of the second, smaller layer (0 = one smooth layer only)
};

export function makeRibbonMaterial(color: string, wireframe = false) {
  const material = new MeshBasicNodeMaterial({ color, side: DoubleSide, wireframe });

  // Where this vertex looks in the landscape: along the ribbon (x), and forward in time (the second axis).
  const where = vec3(positionLocal.x.mul(wave.scale), time.mul(wave.speed), 0);

  // Layer 1: big, slow shapes. mx_noise_float returns roughly -1…1, smoothly.
  const broad = mx_noise_float(where);
  // Layer 2: twice as fine, weaker. The + vec3(0, 0, 7) reads from a different part of the landscape,
  // so it doesn't just echo layer 1.
  const fine = mx_noise_float(where.mul(2).add(vec3(0, 0, 7))).mul(wave.detail);

  // Up/down (y) from both layers, and toward/away from you (z) from yet another place in the landscape,
  // so the ribbon also moves in depth instead of only swinging in a flat plane.
  const lift = broad.add(fine).mul(wave.height);
  const depth = mx_noise_float(where.add(vec3(0, 0, 21))).mul(wave.height);

  material.positionNode = positionLocal.add(vec3(0, lift, depth));
  return material;
}
