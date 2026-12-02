// Turns a spring (stiffness, damping, mass 1) into a CSS linear() curve plus the time it takes to settle.
// Usage: node spring.mjs <stiffness> <damping> [precision]
// Paste the output into tokens.css. CSS transitions retarget but don't carry velocity (docs/decisions.md §2).
const [k = 300, c = 20, eps = 0.002] = process.argv.slice(2).map(Number);
const dt = 1 / 1000;
let x = 0;
let v = 0;
let t = 0;
let step = 0;
let lastOut = 0;
const samples = [];
while (t < 3) {
  const a = -k * (x - 1) - c * v;
  v += a * dt;
  x += v * dt;
  t += dt;
  step += 1;
  if (step % 16 === 0) samples.push([t, x]);
  if (Math.abs(1 - x) > eps || Math.abs(v) > eps * 10) lastOut = t;
}
const settle = Math.ceil((lastOut * 1000) / 10) * 10;
const pts = samples.filter(([s]) => s <= settle / 1000);
const curve = ["0", ...pts.map(([, y]) => y.toFixed(3).replace(/\.?0+$/, "")), "1"].join(", ");
const zeta = (c / (2 * Math.sqrt(k))).toFixed(2);
process.stdout.write(`/* stiffness ${k}, damping ${c} (ζ ${zeta}), settles in ${settle}ms */\n`);
process.stdout.write(`linear(${curve})\n`);
process.stdout.write(`${settle}ms\n`);
