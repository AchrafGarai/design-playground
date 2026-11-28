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
