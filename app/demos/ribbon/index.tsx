import { OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { WebGPURenderer } from "three/webgpu";
import { useDemoLifecycle } from "~/lib/useDemoLifecycle";
import { makeStrip } from "./strip";
import { makeRibbonMaterial } from "./wave";

// Step 3: the strip, bent by layered noise in a vertex shader, drifting with time.
// Size: deferred by Achraf in step 1, so these are the senior's defaults (long, thin, smooth enough to bend).
const LENGTH = 10;
const WIDTH = 0.6;
const SEGMENTS = 128;

function Ribbon() {
  const life = useDemoLifecycle();
  const geometry = useMemo(() => makeStrip(LENGTH, WIDTH, SEGMENTS), []);
  const surface = useMemo(() => makeRibbonMaterial("#8a8f98"), []);
  const lines = useMemo(() => makeRibbonMaterial("#ffffff", true), []);
  // Geometry and materials (with their compiled shaders) live on the GPU: free them on unmount.
  useEffect(
    () =>
      life.onCleanup(() => {
        geometry.dispose();
        surface.dispose();
        lines.dispose();
      }),
    [life, geometry, surface, lines],
  );

  return (
    <>
      <mesh geometry={geometry} material={surface} />
      <mesh geometry={geometry} material={lines} />
    </>
  );
}

export default function Demo() {
  return (
    <div className="absolute inset-0">
      {/* WebGPURenderer understands TSL shaders. It uses WebGPU where the browser has it, and WebGL 2 otherwise. */}
      <Canvas
        camera={{ position: [0, 0, 9], fov: 45 }}
        gl={async ({ canvas }) => {
          const renderer = new WebGPURenderer({ canvas: canvas as HTMLCanvasElement, antialias: true });
          await renderer.init();
          return renderer;
        }}
      >
        <Ribbon />
        <OrbitControls enablePan={false} />
      </Canvas>
    </div>
  );
}
