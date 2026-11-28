import { BufferAttribute, BufferGeometry } from "three/webgpu";

/**
 * A flat ribbon, built by hand from numbers.
 *
 * Picture a ladder lying flat: two rails (top edge and bottom edge) and `segments` gaps between the rungs.
 * Every rung has two points (vertices), and every gap between two rungs is filled with two triangles.
 *
 *   top:     1 ── 3 ── 5 ── 7      (vertex numbers)
 *            │ ╲  │ ╲  │ ╲  │
 *   bottom:  0 ── 2 ── 4 ── 6
 */
export function makeStrip(length: number, width: number, segments: number): BufferGeometry {
  // 1. Positions: three numbers (x, y, z) per vertex, all in one flat list.
  const positions: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const x = -length / 2 + (length * i) / segments; // walk from the left end to the right end
    positions.push(x, -width / 2, 0); // bottom edge (even numbers: 0, 2, 4…)
    positions.push(x, width / 2, 0); // top edge (odd numbers: 1, 3, 5…)
  }

  // 2. Triangles: three vertex numbers each. Two triangles fill one gap between rungs.
  const indices: number[] = [];
  for (let i = 0; i < segments; i++) {
    const bottomLeft = i * 2;
    const topLeft = i * 2 + 1;
    const bottomRight = i * 2 + 2;
    const topRight = i * 2 + 3;
    indices.push(bottomLeft, bottomRight, topLeft); // lower-right triangle
    indices.push(topLeft, bottomRight, topRight); // upper-left triangle
  }

  // 3. Hand both lists to three.js. Float32Array is the exact format the GPU reads.
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3)); // 3 = numbers per vertex
  geometry.setIndex(indices);
  return geometry;
}
