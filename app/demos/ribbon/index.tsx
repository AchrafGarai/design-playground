import { OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { type BufferGeometry, WebGPURenderer } from "three/webgpu";
import { useDemoLifecycle } from "~/lib/useDemoLifecycle";
import { makeCloth } from "./strip";
import { type Layer, MAIN_LAYER, makeClothMaterial, wave } from "./wave";

// The ribbon: one big sheet of soft cloth, twisted and fanned, moving like fabric in the wind.
// Bent in the vertex shader; coloured, lit and feathered in the fragment shader.
const LENGTH = 24;
const WIDTH = 1; // the shader sets the real width (it fans out along the length); this is just the grid's 0…1
const SEGMENTS = 280; // slices along: the twist needs many to stay smooth
const ROWS = 56; // slices across: the cloth is wide now, and the wind waves cross it
const SEGMENTS_LITE = 140; // small screens: a quarter of the vertices
const ROWS_LITE = 24;

// One sheet. The shader supports extra intertwined layers (see Layer in wave.ts, and the decisions doc); we tried
// three and they read as colliding, so it's one sheet with more detail instead.
const LAYERS: Layer[] = [MAIN_LAYER];

const SPEED = wave.speed.value; // the normal drift speed
const SPEED_REDUCED = 0.015; // prefers-reduced-motion: almost still, a very slow breath

/** Small screens or touch devices get the lighter version: fewer segments, one noise layer less, lower resolution. */
const isLite = () => window.matchMedia("(max-width: 768px), (pointer: coarse)").matches;

/** WebGPU, or WebGL 2 to fall back on. Without either, there is nothing to draw with. */
function canRender() {
  if ("gpu" in navigator) return true;
  try {
    return document.createElement("canvas").getContext("webgl2") !== null;
  } catch {
    return false;
  }
}

function ClothLayer({ geometry, layer }: { geometry: BufferGeometry; layer: Layer }) {
  const life = useDemoLifecycle();
  const material = useMemo(() => makeClothMaterial(LENGTH, WIDTH, layer), [layer]);
  useEffect(() => life.onCleanup(() => material.dispose()), [life, material]);
  return <mesh geometry={geometry} material={material} />;
}

function Cloth({ lite }: { lite: boolean }) {
  const life = useDemoLifecycle();
  // One grid shared by every layer: the shader gives each layer its own shape.
  const geometry = useMemo(
    () => makeCloth(LENGTH, WIDTH, lite ? SEGMENTS_LITE : SEGMENTS, lite ? ROWS_LITE : ROWS),
    [lite],
  );
  // Geometry and materials (with their compiled shaders) live on the GPU: free them on unmount.
  useEffect(() => life.onCleanup(() => geometry.dispose()), [life, geometry]);
  const layers = LAYERS;
  // A diagonal from the top right: the wide, open end sits up in the top-right corner and the narrow end sweeps
  // down toward the bottom, balancing the headline on the left.
  return (
    <group position={[4.6, 2.4, 0]} rotation={[0.3, -0.2, 0.95]}>
      {layers.map((layer) => (
        <ClothLayer key={layer.seed} geometry={geometry} layer={layer} />
      ))}
    </group>
  );
}

/** Without WebGPU or WebGL 2: a still drawing of the ribbon in the same palette. */
function StaticRibbon() {
  return (
    <svg viewBox="0 0 1000 400" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="ribbon-still" x1="0" x2="1">
          <stop offset="0" stopColor="#aebcff" />
          <stop offset="0.45" stopColor="#8a5cff" />
          <stop offset="0.75" stopColor="#f26bd0" />
          <stop offset="1" stopColor="#ff8a2b" />
        </linearGradient>
      </defs>
      <path
        d="M-20 190 C 180 110, 330 250, 520 205 S 820 120, 1020 170 L 1020 205 C 820 155, 700 245, 520 240 S 180 145, -20 225 Z"
        fill="url(#ribbon-still)"
      />
    </svg>
  );
}

export default function Demo() {
  const life = useDemoLifecycle();
  const box = useRef<HTMLDivElement>(null);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [lite, setLite] = useState(false);
  const [onScreen, setOnScreen] = useState(true);

  useEffect(() => {
    setSupported(canRender());
    setLite(isLite());

    // prefers-reduced-motion: slow the drift to almost nothing, and follow the setting if it changes.
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const applyMotion = () => {
      wave.speed.value = reduce.matches ? SPEED_REDUCED : SPEED;
    };
    applyMotion();
    life.listen(reduce, "change", applyMotion);
    life.onCleanup(() => {
      wave.speed.value = SPEED;
    });

    // Nothing runs off screen: stop the render loop when the ribbon is scrolled out of view.
    if (box.current) {
      const watch = new IntersectionObserver(([entry]) => setOnScreen(entry?.isIntersecting ?? true));
      watch.observe(box.current);
      life.onCleanup(() => watch.disconnect());
    }
  }, [life]);

  return (
    // A touch lighter than the stage in light mode (white at 70% over it); unchanged in dark mode.
    <div ref={box} className="absolute inset-0 bg-bg/70 dark:bg-transparent">
      <div
        className="absolute inset-0"
        role="img"
        aria-label="A huge, twisted sheet of cloth in lavender, violet, pink and orange, rippling slowly"
      >
        {supported === false && <StaticRibbon />}
        {supported && (
          <Canvas
            // flat = no tone mapping. R3F's default (ACES filmic) is a film-like colour curve that desaturates bright
            // colours and turns yellow toward khaki; our colours are designed directly, so we want them as they are.
            flat
            frameloop={onScreen ? "always" : "never"}
            dpr={lite ? [1, 1.5] : [1, 2]} // fewer pixels to colour on phones
            camera={{ position: [0, 0, 9.5], fov: 40 }}
            gl={async ({ canvas }) => {
              // WebGPURenderer understands TSL shaders. It uses WebGPU where available, and WebGL 2 otherwise.
              const renderer = new WebGPURenderer({ canvas: canvas as HTMLCanvasElement, antialias: !lite });
              await renderer.init();
              return renderer;
            }}
          >
            <Cloth lite={lite} />
            {/* Drag to turn it; no zoom, so scrolling the page never gets hijacked. */}
            <OrbitControls enablePan={false} enableZoom={false} enableDamping />
          </Canvas>
        )}
      </div>
      {/* A hero headline in front of the ribbon, long enough to run into it. The second sentence uses a hard-light
          blend: where it crosses the ribbon it takes on the ribbon's colour instead of sitting on top of it. Its
          colour is the contrast colour at 55%: dark enough to stay readable on plain white (about 4.8:1), light
          enough that the ribbon's colour shows through. pointer-events-none so dragging still turns the ribbon. */}
      <div className="pointer-events-none absolute inset-y-0 left-0 flex max-w-[46rem] flex-col justify-center gap-4 px-8 sm:px-12">
        <p className="text-sm text-secondary-text">Generated from maths</p>
        <h2 className="text-4xl leading-[1.1] tracking-tight sm:text-[3.25rem]">
          <span className="text-contrast">Calm motion, woven on the GPU.</span>{" "}
          <span className="text-contrast/55 mix-blend-hard-light">
            One sheet of cloth, twisted by noise, lit by hand-written shaders and coloured in OKLab, drawn live from
            nothing but maths.
          </span>
        </h2>
      </div>
    </div>
  );
}
