# Particle nodes: ports, defaults, menus

Read from the app (R3NE 0.10.0). Format: `port` default. Menus are set by index. Colours are `[r, g, b, a]`. Positions and sizes are in scene units; emitter `rotationX/Y/Z` are in degrees (−180…180).

The category in the node browser is **Particles** (Emitters, Affectors, Render).

## Emitters

All three emitters share the same emission, motion and look ports:

Shared: `rate` 300 · `burst` 200 · `burstOn` 0 (0 Trigger only · 1 Every 1/16 · 2 Every 1/8 · 3 Every beat · 4 Every bar · 5 Every 2 bars · 6 Every 4 bars) · `trigger` 0 (bool) · `maxParticles` 100000 · `positionX` 0 · `positionY` 0 · `positionZ` 0 · `rotationX` 0 · `rotationY` 0 · `rotationZ` 0 · `scaleX` 0.05 · `scaleY` 0.05 · `scaleZ` 0.05 · `velocity` 0 (0 Directional · 1 Outward · 2 Random) · `directionX` 0 · `directionY` 1 · `directionZ` 0 · `spread` 15 · `speed` 0.6 · `speedVariation` 0.3 · `inheritVelocity` 0 · `life` 2 · `lifeVariation` 0.3 · `lifeUnit` 0 (0 Seconds · 1 Beats) · `color` [4, 1, 1, 1, 1] · `hueVariation` 0 · `saturationVariation` 0 · `brightnessVariation` 0.2 · `alphaVariation` 0 · `size` 0.03 · `sizeVariation` 0.4 · `spin` 0 · `spinVariation` 0.5 · `seed` random.

Defaults that differ per emitter are listed with each one. `rate` is particles per second; `burst` is the count released by `trigger` or `burstOn`; `maxParticles` caps how many of this emitter's particles are alive (up to 4,194,304). `inheritVelocity` passes the emitter's own movement to new particles when its position is animated.

### `particleEmitter` — shape emitter

GPU particle emitter (chain start): point / sphere / box / disc / line shape; continuous rate + bursts on trigger or locked to the beat (burstOn every 1/16…4 bars, pre-aged to the exact beat); life in seconds or beats; up to 4M particles. Output `particles` → affectors → a Particle renderer

Inputs: `shape` 1 (0 Point · 1 Sphere · 2 Box · 3 Disc · 4 Line) · `surface` 0 (bool) · `innerRadius` 0.

Outputs: `particles`.

Shape size is `scaleX/Y/Z` (default 0.05). `surface` emits from the shell only; `innerRadius` hollows a sphere or disc.

### `meshEmitter` — from a 3D geometry

Particle emitter on a 3D geometry's surface or vertices (wire any geometry node); Outward velocity follows the normals

Inputs: `geometry` (**geometry input**) · `emitFrom` 0 (0 Surface · 1 Vertices) · `useGeometryTransform` 1 (bool) · `velocity` 1 (0 Directional · 1 Outward · 2 Random) · `speed` 0.2.

Outputs: `particles`.

Wire any geometry node (`meshLoader3d`, `text3d`, `torus3d`…) into `geometry`. `useGeometryTransform` 1 follows the geometry node's own position / rotation / scale. Defaults here: `velocity` 1 (Outward = along the normals), `speed` 0.2, scale 1.

### `imageEmitter` — from an image or video

Particle emitter on an image / live video: bright, opaque pixels emit more (threshold), particles take the pixel colour — dissolve a picture or a silhouette into particles

Inputs: `texture` (**texture input**) · `threshold` 0.1 · `useImageColor` 1 (bool) · `depthJitter` 0 · `rate` 5000 · `velocity` 2 (0 Directional · 1 Outward · 2 Random) · `speed` 0.05 · `size` 0.012.

Outputs: `particles`.

The picture is mapped on a plane of `scaleX` × `scaleY` units. Pixels brighter than `threshold` (and opaque) emit; `useImageColor` gives each particle its pixel's colour; `depthJitter` spreads births in Z.

## Affectors

Each takes `particles` in and gives `particles` out. They run in chain order every frame.

### `particleForce` — gravity, drag, wind

Particle affector: gravity vector, drag, max speed, wind

Inputs: `particles` (**particles input**) · `gravityX` 0 · `gravityY` -0.5 · `gravityZ` 0 · `drag` 0.2 · `maxSpeed` 0 · `windX` 0 · `windY` 0 · `windZ` 0 · `windCoupling` 0.

Outputs: `particles`.

### `particleTurbulence` — curl-noise flow

Particle affector: curl-noise flow field (divergence-free swirls); evolves in seconds or in beats; force or advect; planar option for 2D

Inputs: `particles` (**particles input**) · `strength` 1 · `frequency` 1.5 · `evolution` 0.3 · `evolveIn` 0 (0 Seconds · 1 Beats) · `octaves` 2 · `roughness` 0.5 · `mode` 0 (0 Force · 1 Advect) · `planar` 0 (bool) · `offsetX` 0 · `offsetY` 0 · `offsetZ` 0.

Outputs: `particles`.

### `particleVortex` — spin around an axis

Particle affector: spin around an axis, pull inward, lift along the axis; optional radius + falloff

Inputs: `particles` (**particles input**) · `centerX` 0 · `centerY` 0 · `centerZ` 0 · `axisX` 0 · `axisY` 0 · `axisZ` 1 · `strength` 2 · `pull` 0.5 · `lift` 0 · `radius` 0 · `falloff` 1.

Outputs: `particles`.

### `particleAttractor` — pull to a point

Particle affector: attract (or repel, negative) toward a point with constant / linear / inverse-square falloff, plus orbit

Inputs: `particles` (**particles input**) · `centerX` 0 · `centerY` 0 · `centerZ` 0 · `strength` 2 · `radius` 0 · `falloff` 2 (0 Constant · 1 Linear · 2 Inverse square) · `softness` 0.3 · `orbit` 0 · `orbitAxisX` 0 · `orbitAxisY` 0 · `orbitAxisZ` 1.

Outputs: `particles`.

### `particlePulse` — shockwaves

Particle affector: expanding shockwaves that kick particles outward; fire on trigger or on the beat (fireOn)

Inputs: `particles` (**particles input**) · `fireOn` 3 (0 Trigger only · 1 Every 1/16 · 2 Every 1/8 · 3 Every beat · 4 Every bar · 5 Every 2 bars · 6 Every 4 bars) · `trigger` 0 (bool) · `centerX` 0 · `centerY` 0 · `centerZ` 0 · `strength` 3 · `speed` 3 · `thickness` 0.3 · `maxRadius` 4 · `decay` 1 · `planar` 0 (bool).

Outputs: `particles`.

### `particleColorOverLife` — colour, fade and size over life

Particle affector: colour gradient (start/mid/end, multiply or replace), fade in/out and size over life, speed brightness

Inputs: `particles` (**particles input**) · `colorMode` 0 (0 Multiply birth colour · 1 Replace) · `colorStart` [4, 1, 1, 1, 1] · `colorMid` [4, 1, 0.75, 0.4, 1] · `colorEnd` [4, 1, 0.2, 0.1, 1] · `midPoint` 0.5 · `fadeIn` 0.05 · `fadeOut` 0.4 · `sizeStart` 1 · `sizeEnd` 0.2 · `sizeCurve` 1 · `speedBrightness` 0 · `speedReference` 1.

Outputs: `particles`.

### `particleCollide` — bounce / contain

Particle affector: bounce off a plane / sphere, or stay inside a sphere or a box (bounce, friction, kill on hit)

Inputs: `particles` (**particles input**) · `shape` 0 (0 Plane · 1 Sphere (outside) · 2 Sphere (inside) · 3 Box (inside)) · `pointX` 0 · `pointY` -0.8 · `pointZ` 0 · `normalX` 0 · `normalY` 1 · `normalZ` 0 · `radius` 0.5 · `halfSizeX` 0.5 · `halfSizeY` 0.5 · `halfSizeZ` 0.5 · `bounce` 0.5 · `friction` 0.1 · `killOnHit` 0 (bool).

Outputs: `particles`.

### `particleKill` — remove particles

Particle affector: remove particles outside/inside a sphere or box, or slower than a speed

Inputs: `particles` (**particles input**) · `shape` 1 (0 Sphere · 1 Box · 2 Slower than) · `killWhere` 0 (0 Outside · 1 Inside) · `centerX` 0 · `centerY` 0 · `centerZ` 0 · `radius` 3 · `halfSizeX` 2 · `halfSizeY` 1.2 · `halfSizeZ` 2 · `minSpeed` 0.02.

Outputs: `particles`.

### `particleMerge` — join flows

Join up to 4 particle flows into one simulation; affectors before the merge only act on their branch

Inputs: `a` (**particles input**) · `b` (**particles input**) · `c` (**particles input**) · `d` (**particles input**).

Outputs: `particles`.

## Renderers

All three share:

Shared: `blend` 0 (0 Add · 1 Over) · `sizeScale` 1 · `alpha` 1 · `brightness` 1 · `fadeIn` 0.05 · `fadeOut` 0.3 · `projection` 0 (0 Orthographic · 1 Perspective) · `orthoHeight` 2 · `fov` 50 · `camDistance` 3 · `camYaw` 0 · `camPitch` 0.

`texture` output = drawn with the renderer's own camera (the `projection` … `camPitch` ports). `scene3d` output → a Scene 3D `particles_N` input (or Root `particles_N`): drawn by that scene's camera, and the renderer's camera ports are ignored. `fadeIn` / `fadeOut` are fractions of each particle's life.

### `particleSprites` — dots

Particle renderer: camera-facing sprites (soft / disc / square / ring / spark or a texture), velocity stretch, add or over blend. `texture` = own camera (ortho by default) for 2D; `scene3d` → a Scene 3D particles input

Inputs: `particles` (**particles input**) · `texture` (**texture input**) · `shape` 0 (0 Soft · 1 Disc · 2 Square · 3 Ring · 4 Spark) · `softness` 0.5 · `stretch` 0.

Outputs: `texture`, `scene3d`.

### `particleTrails` — ribbons

Particle renderer: ribbons along each particle's recent path (trailLength frames, width, taper, tail alpha); 2D texture or into Scene 3D

Inputs: `particles` (**particles input**) · `trailLength` 24 · `width` 0.6 · `taper` 0 · `tailAlpha` 0.

Outputs: `texture`, `scene3d`.

### `particleMeshes` — a mesh per particle

Particle renderer: a lit mesh per particle (cube / octahedron / tetrahedron / icosphere / quad or any geometry), random spin or aligned to velocity; 2D texture or into Scene 3D

Inputs: `particles` (**particles input**) · `geometry` (**geometry input**) · `mesh` 0 (0 Cube · 1 Octahedron · 2 Tetrahedron · 3 Icosphere · 4 Quad) · `orientation` 0 (0 Random spin · 1 Along velocity · 2 Flat) · `meshScale` 1 · `ambient` 0.35 · `emissive` 0 · `specular` 0.4.

Outputs: `texture`, `scene3d`.

## Older all-in-one nodes

`particles` (2D system with modes emit / explosion / fire / turbulence / rain, `texture` in and out) and `particleEmitter3d` (a single 3D emitter → `particles_N`) predate the chain. They are simpler but cannot be combined with the affectors above.
