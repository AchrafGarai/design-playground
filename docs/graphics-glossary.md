# Graphics glossary

Terms from the ribbon demo, in plain words. Added as they come up.

## Step 0: the big picture

- **Vertex**: a single point in 3D space, stored as three numbers (x, y, z). The plural is vertices.
- **Triangle**: three vertices joined up. The only shape a GPU knows how to fill, so every surface is made of them.
- **Mesh**: a shape made of many triangles. Our ribbon is one mesh.
- **GPU**: the graphics chip. It runs thousands of tiny programs at the same time, which is why it is fast at "do this for every point" or "do this for every pixel".
- **Shader**: a small program that runs on the GPU. There are two kinds that matter to us (below).
- **Vertex shader**: runs once per vertex and decides where that point ends up on screen. Where the bending will happen.
- **Fragment shader**: runs once per pixel a triangle covers and decides that pixel's colour. Where colour and light will happen.
- **Frame**: one finished picture. The browser aims for 60 frames per second.

## Step 1: a flat strip

- **Geometry**: the raw data of a shape: the vertex positions and the list of triangles. In three.js, a `BufferGeometry`.
- **Attribute**: one list of per-vertex data inside a geometry. `position` is the main one; later we add others (like colour or direction).
- **Index**: the list that says which vertices make each triangle, three numbers per triangle. It lets neighbouring triangles share vertices instead of repeating them.
- **Segments**: how many slices the strip is cut into along its length. More segments means smoother bends later, and more work for the GPU.
- **Material**: the recipe for how a surface is drawn (colour, wireframe, how it reacts to light). `meshBasicMaterial` ignores light completely.
- **Wireframe**: drawing only the edges of the triangles as lines, so you can see how the mesh is built.
- **DoubleSide**: by default a triangle is only drawn from its front; double-sided draws it from the back too, which a twisting ribbon needs.
- **Camera**: the point of view. `fov` (field of view) is how wide its lens is, in degrees.
- **Render loop**: redrawing the scene every frame. `frameloop="demand"` turns it off, so we only redraw when something changes.
- **Dispose**: freeing GPU memory by hand. JavaScript's garbage collector can't see GPU memory, so we free geometry ourselves on unmount.

## Step 2: bending with a vertex shader

- **TSL (Three.js Shading Language)**: shader code written as JavaScript function calls (`sin(x).mul(y)`). It doesn't run in JavaScript: three.js translates it into a real GPU program.
- **Node material**: a three.js material whose behaviour is described with TSL. `positionNode` replaces where each vertex goes; later, `colorNode` will replace its colour.
- **positionLocal**: inside the vertex shader, "this vertex's original position", straight from the geometry we built. The shader runs once per vertex, so it always means the current one.
- **Uniform**: one value shared by every vertex (or pixel) in a single draw, set from JavaScript. Like a CSS custom property the shader reads.
- **time**: a built-in uniform that three.js updates every frame with the seconds since start. Feeding it into the maths is what makes things move.
- **Sine wave (`sin`)**: a function that swings smoothly between -1 and 1 and repeats. Multiply the input to change how tight the waves are (frequency); multiply the output to change how big they are (height, or amplitude).
- **WebGPURenderer**: the three.js renderer that understands TSL. It uses WebGPU (the newer browser graphics API) when available, and WebGL 2 (the older one) otherwise.
- **Render loop (again)**: now that things move, the scene redraws every frame, so the default `frameloop="always"` is back.

## Step 3: noise

- **Noise**: a smooth, endless landscape of hills and valleys you can look up at any point. Nearby points give similar values, so it changes gently; the same point always gives the same value, so it is not random.
- **Randomness**: a fresh, unrelated value every time. Used for motion it jitters; noise is what you want instead.
- **Sampling**: looking up the noise value at a given point (`mx_noise_float(where)`). Moving that point over time is "walking through the landscape".
- **Layer (octave)**: one copy of the noise at a given size. Stacking a big, strong layer with smaller, weaker ones gives broad shapes with fine detail, like hills with ripples on them.
- **Frequency / scale**: how big the hills are. Multiplying the lookup point by more makes smaller, busier hills.
- **Offset**: adding a fixed amount to the lookup point (like `+ vec3(0, 0, 7)`) reads a different part of the same landscape, so two layers don't move in lockstep.
