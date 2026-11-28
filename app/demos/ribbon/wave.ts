import { positionLocal, sin, time, uniform, vec3 } from "three/tsl";
import { DoubleSide, MeshBasicNodeMaterial } from "three/webgpu";

/**
 * The ribbon's material, with a vertex shader that bends it.
 *
 * Everything below `positionNode` is TSL: it reads like JavaScript, but it doesn't run here. three.js turns it into a
 * small GPU program (a vertex shader) that runs once per vertex, every frame, all 258 vertices in parallel.
 */

// Uniforms: one value shared by every vertex, set from JavaScript, readable on the GPU. Change them any time.
export const wave = {
  height: uniform(0.5), // how far the ribbon swings up and down
  frequency: uniform(0.8), // how many waves fit along the ribbon (higher = tighter)
  speed: uniform(0.5), // how fast the wave travels (0 = frozen)
};

export function makeRibbonMaterial(color: string, wireframe = false) {
  const material = new MeshBasicNodeMaterial({ color, side: DoubleSide, wireframe });

  // For this vertex: its x along the ribbon, plus how much time has passed, go into a sine wave.
  // sin() swings smoothly between -1 and 1, so the result is a lift between -height and +height.
  const lift = sin(positionLocal.x.mul(wave.frequency).add(time.mul(wave.speed))).mul(wave.height);

  // The vertex's new position: where it was, moved up (y) by the lift. x and z stay put.
  material.positionNode = positionLocal.add(vec3(0, lift, 0));
  return material;
}
