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

## Step 4: colour in the fragment shader

- **Fragment / pixel**: one small square the triangle covers on screen. The fragment shader runs once for each, deciding its colour.
- **colorNode**: the TSL slot for "what colour is this pixel"; the fragment-shader counterpart of `positionNode`.
- **Varying**: a value worked out per vertex and handed to the fragment shader. The GPU blends it smoothly across each triangle, so every pixel gets an in-between value. That blending is called interpolation.
- **Interpolation**: filling in the values between known points. Between two vertices that are 0 and 1, a pixel halfway along gets 0.5.
- **Linear RGB**: colour as actual amounts of light, which is what the GPU computes in. Hex codes are "sRGB", a brightness-compressed version for screens; three.js converts between them for us.
- **OKLab**: a colour space laid out the way eyes perceive colour: lightness plus two colour axes. Mixing in it gives clean, evenly bright gradients instead of muddy middles.
- **mix (lerp)**: blend from a to b by an amount t between 0 and 1.
- **smoothstep**: a 0-to-1 ramp between two edges that eases in and out, like `ease-in-out` in CSS.
- **Matrix (3×3)**: a grid of numbers that turns three numbers into three new ones. Each output is one row of weights times the inputs, added up. Here: converting a colour between colour spaces.
- **Dot product (`dot`)**: multiply two lists of three numbers pair by pair and add the results. Also measures how much two directions agree: 1 = same way, 0 = at right angles, -1 = opposite.

## Step 5: fake lighting

- **Normal**: the direction a surface faces at a point, as an arrow of length 1 sticking straight out of it. All lighting starts from it.
- **Tangent**: the direction the surface runs along at a point. We find it by sampling the shape a tiny step further along and looking at the difference.
- **Cross product (`cross`)**: from two directions, the direction at right angles to both. Tangent × across = the normal.
- **Normalize**: rescale an arrow to length 1 without changing its direction, so dot products compare directions only.
- **Diffuse (Lambert)**: how bright a matte surface is: the dot of its normal and the light direction. Facing the light = bright, side-on = dark.
- **Half-Lambert**: the same, remapped from -1…1 to 0…1, so the dark side fades softly instead of going black. A cheap, soft look.
- **Specular / sheen**: the highlight where light bounces straight into your eye. Raising it to a power (`pow`) makes it tighter and glossier.
- **reflect**: the direction light bounces off a surface, like a ball off a wall.
- **faceDirection**: +1 when you see a triangle's front, -1 for its back. Multiplying the normal by it lights both sides of a double-sided ribbon.
- **Twist**: rolling the ribbon around its own length. Without it the surface always faces you and light can't play across it.

## Step 6: polish

- **Frame time**: how long one frame takes. 60 fps leaves 16.7 ms per frame for everything.
- **Fill cost**: the fragment shader runs once per pixel, so a big, high-resolution canvas multiplies its cost. That is why phones get a lower `dpr`.
- **DPR (device pixel ratio)**: how many real screen pixels make one CSS pixel. Retina screens are 2 or 3; drawing at 1.5 on phones colours far fewer pixels.
- **frameloop "never"**: stop drawing entirely. Used when the ribbon is scrolled off screen.
- **IntersectionObserver**: a browser API that tells you when an element enters or leaves the screen.
- **prefers-reduced-motion**: a user setting asking for less motion. We slow the drift to almost still.
- **WGSL**: the shader language WebGPU actually runs; TSL is translated into it. It is strict: `max(vec3, 0)` must be `max(vec3, vec3(0))`.
- **Fallback**: what people see when the 3D can't run (no WebGPU and no WebGL 2): a still SVG drawing in the same palette.

## The richer pass

- **Iridescence**: colour that changes with viewing angle, like a soap bubble. Faked here by sliding along the palette as the surface turns away.
- **Fresnel (rim light)**: surfaces seen at a grazing angle reflect more light, so edges and folds glow. Measured as `1 - facing`, raised to a power.
- **World space**: the scene's shared coordinate system, where the camera and the light live. A rotated object's own space differs from it, so normals and positions are converted with the model matrix.
- **Model matrix**: the object's position, rotation and scale packed into a 4×4 grid. Multiplying by it moves a point (w = 1) or turns a direction (w = 0) into world space.
- **Seed**: an offset into the noise that gives each band its own motion from the same recipe.
- **Intersection**: two surfaces passing through each other leave a hard, jagged seam. Spacing the bands in depth avoids it.

## The silk pass

- **Transparency / opacity**: how much of what's behind shows through (opacity 1 = solid, 0 = invisible). `opacityNode` sets it per pixel.
- **Blending**: mixing a see-through pixel with what's already drawn behind it. Many faint sheets blended together build up colour, like layers of tissue paper.
- **Depth write**: whether a surface records "I'm in front here" so things behind it get hidden. Turned off for the sheets so they blend instead of blocking each other.
- **Feather**: fading opacity to zero toward an edge, so the edge looks soft and blurred without an actual blur.
- **Anisotropic noise**: noise stretched much more in one direction than the other. Very dense across and slow along gives fine lines (grain, fibres, brushed metal).
- **Overdraw**: colouring the same screen pixel several times, once per overlapping sheet. It's the main cost of stacking translucent layers, which is why phones get fewer sheets.

## The braid

- **Braid / helix**: points that circle around a line while moving along it, like a spiral staircase. `cos(angle)` and `sin(angle)` give the position around the circle.
- **Phase**: where on the circle a strand starts. Three strands a third of a turn apart (2π/3 radians) interleave evenly.
- **Radian**: the unit for angles in maths code. A full turn is 2π (about 6.28) radians.
- **Analogous palette**: colours that sit next to each other on the colour wheel (blue, cyan, green), so they harmonise.
- **Scaling vs mixing a colour**: multiplying a colour by 0.6 makes it darker but keeps its hue; mixing it toward a different colour changes its hue and can pass through grey.

## One cloth

- **Grid mesh**: a strip with slices across its width as well as along its length. Needed for anything that curves in two directions, like cloth.
- **Ruled surface**: a surface made of straight lines, like our earlier strips (straight across, bent along). Cloth isn't one, so it needs the grid.
- **Billow**: soft folds across a fabric, here from slow noise pushed out of the surface.
- **Surface normal from two steps**: step a tiny bit along and a tiny bit across, and the cross product of those two steps is the direction the surface faces.

## Looking properly

- **Tone mapping**: a curve applied after the shader that squeezes very bright values into what a screen can show, like a camera's film look. Great for realistic lighting; for designed colours it desaturates them. `flat` in React Three Fiber turns it off.
- **Two-sided material**: different colours for the front and the back of a surface, chosen with `faceDirection`.
- **Crease / fold highlight**: Fresnel raised to a high power, so only surfaces almost exactly side-on to you light up: a thin, crisp line along folds.
