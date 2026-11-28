import { OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { DoubleSide } from "three";
import { useDemoLifecycle } from "~/lib/useDemoLifecycle";
import { makeStrip } from "./strip";

// Step 1: a flat, grey strip built from raw numbers. Nothing moves yet.
const LENGTH = 8;
const WIDTH = 1;
const SEGMENTS = 32;

function Ribbon() {
  const life = useDemoLifecycle();
  const geometry = useMemo(() => makeStrip(LENGTH, WIDTH, SEGMENTS), []);
  // The vertex lists live in GPU memory; free them when the demo unmounts.
  useEffect(() => life.onCleanup(() => geometry.dispose()), [life, geometry]);

  return (
    <>
      {/* The surface: flat grey, no light involved. DoubleSide = visible from the back too. */}
      <mesh geometry={geometry}>
        <meshBasicMaterial color="#8a8f98" side={DoubleSide} />
      </mesh>
      {/* The same triangles drawn as lines, so you can see how the strip is built. */}
      <mesh geometry={geometry}>
        <meshBasicMaterial color="#ffffff" wireframe />
      </mesh>
    </>
  );
}

export default function Demo() {
  return (
    <div className="absolute inset-0">
      {/* frameloop="demand": nothing moves, so only draw when something changes (like dragging the camera). */}
      <Canvas frameloop="demand" camera={{ position: [0, 0, 7], fov: 45 }}>
        <Ribbon />
        <OrbitControls enablePan={false} />
      </Canvas>
    </div>
  );
}
