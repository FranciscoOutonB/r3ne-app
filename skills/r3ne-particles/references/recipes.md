# Particle recipes

Four chains built and looked at in R3NE 0.10.0, with the values that produced a good frame at 1920×1080. The tables are what was tested; the "directions to try" under them are not. Treat the numbers as a starting point: change one, snapshot, compare. Ports not listed stay at their defaults (`references/nodes.md`).

In each recipe `→` is a `particles` wire unless a port is named.

## 1. Galaxy vortex, dots + trails (2D)

A disc of slow particles spun by a vortex, roughened by turbulence, calmed by drag, drawn twice.

```
particleEmitter → particleVortex → particleTurbulence → particleForce → particleColorOverLife ─┬→ particleSprites.texture → Root.texture_0
                                                                                              └→ particleTrails.texture  → Root.texture_1
```

| Node | Values |
|---|---|
| `particleEmitter` | `shape` 3 (Disc), `scaleX` 0.9, `scaleY` 0.9, `rate` 6000, `maxParticles` 40000, `life` 4, `velocity` 2 (Random), `speed` 0.05, `size` 0.012 |
| `particleVortex` | `strength` 1.2, `pull` 0.25 (axis stays 0, 0, 1: it spins in the picture plane) |
| `particleTurbulence` | `strength` 0.3, `frequency` 1.2, `planar` 1 |
| `particleForce` | `gravityY` 0, `drag` 0.6 |
| `particleColorOverLife` | `colorStart` [1, 1, 1, 1], `colorMid` [0.5, 0.8, 1, 1], `colorEnd` [0.2, 0.3, 1, 1] |
| `particleSprites` | `sizeScale` 1.2 |
| `particleTrails` | `trailLength` 18, `width` 0.4, `taper` 0.9, `alpha` 0.35 |

Both renderers read from the Color Over Life node, so they draw the same particles. Directions to try (not tuned, snapshot as you go): more `pull` closes it into a drain; a negative vortex `strength` reverses the spin; `lift` with a perspective camera (`projection` 1, `camPitch` 60) turns it into a tornado; keyframing `strength` from 0.2 to 2 makes it wind up.

## 2. A 3D shape that dissolves and reforms (Scene 3D)

The shape "stands" because particles are born on its surface with almost no speed and die soon; it dissolves when turbulence is turned up, and comes back when it is turned down, because new particles keep being born on the surface.

```
torus3d.geometry → meshEmitter.geometry
meshEmitter → particleTurbulence → particleForce → particleColorOverLife → particleSprites.scene3d → scene3d.particles_1
camera3d.camera → scene3d.camera        scene3d.texture → Root.texture_0
```

| Node | Values |
|---|---|
| `meshEmitter` | `rate` 40000, `maxParticles` 120000, `life` 2.5, `lifeVariation` 0.2, `velocity` 1 (Outward), `speed` 0.01, `size` 0.012, `color` [0.62, 0.8, 1, 1] |
| `particleTurbulence` | `strength` 0 (animated), `frequency` 1.5, `evolution` 0.4 |
| `particleForce` | `gravityY` 0, `drag` 1.5 |
| `particleColorOverLife` | `fadeIn` 0.08, `fadeOut` 0.25, and your own three colours |
| `particleSprites` | `brightness` 1.2 |
| `camera3d` | `orbit` 1, `orbitRadius` 2.2, `orbitElevation` 35, `orbitSpeed` 0, `fov` 40 |

Keyframes on the turbulence `strength`: 0 s → 0, 2 s → 0 (`easeIn`), 3.5 s → 1.6 (`easeOut`), 6 s → 0. Play the timeline: formed until 2 s, torn apart at 3.5 s, whole again by about 7 s (one `life` after the force is gone).

Replace `torus3d` with a `meshLoader3d` (a logo exported as .glb), a `text3d`, or any geometry. The geometry is not wired into the scene, so only the particles are seen. Directions to try (taken from the bundled example or untuned; snapshot as you go):
- **Explode instead of dissolve**: a `particleAttractor` with negative `strength` (−3) keyed in for half a second, or a `particlePulse` fired by a `trigger`.
- **Implode then release**: attractor `strength` keyed 0 → +4 → −6 → 0, `falloff` 0 (Constant).
- **Form from nothing**: key the emitter `rate` from 0 up, instead of having it on from the start.
- **Arrive along paths**: extra `meshEmitter` nodes on curve-like meshes with `emitFrom` 1 (Vertices), high `speed` and tiny `spread`, merged with `particleMerge` before the forces, so streams fly in and settle into the shape.
- **A camera move sells it**: key `orbitRadius` from far to near with `easeOut` while the shape forms.

## 3. A word or a logo made of particles (2D)

`imageEmitter` turns any texture into a birth map. A Text node, an `image2d` with a logo (white or coloured on transparent or black), or a shader that draws a shape all work.

```
text.texture → imageEmitter.texture
imageEmitter → particleTurbulence → particleSprites.texture → Root.texture_0
```

| Node | Values |
|---|---|
| `text` | `text` "R3NE" (set font and size to taste; bigger text = more pixels emitting) |
| `imageEmitter` | `rate` 60000, `maxParticles` 150000, `life` 1.6, `threshold` 0.2, `velocity` 2 (Random), `speed` 0.03, `size` 0.006 |
| `particleTurbulence` | `strength` 0.15, `frequency` 2, `planar` 1 |

The picture covers a plane `scaleX` × `scaleY` units wide; raise both to make the word larger in frame. Keep turbulence `strength` under about 0.1 while the word must be legible, and key it up to 1+ to blow it away. `useImageColor` 1 keeps the picture's colours per particle; `depthJitter` gives the word thickness for a perspective camera. Because the source is a live texture, an animated shader or a video makes the particles follow it.

## 4. Beat bursts with a shockwave (2D)

Nothing is emitted between beats; every beat releases a burst, and every bar a ring pushes whatever is alive outward.

```
particleEmitter → particleForce → particlePulse → particleColorOverLife → particleSprites.texture → Root.texture_0
```

| Node | Values |
|---|---|
| `particleEmitter` | `shape` 0 (Point), `rate` 0, `burst` 6000, `burstOn` 3 (Every beat), `velocity` 2 (Random), `speed` 1.8, `speedVariation` 0.5, `life` 1.2, `size` 0.02, `maxParticles` 30000 |
| `particleForce` | `gravityY` 0, `drag` 1.6 |
| `particlePulse` | `fireOn` 4 (Every bar), `strength` 2, `planar` 1 |
| `particleColorOverLife` | `colorStart` [1, 1, 1, 1], `colorMid` [1, 0.5, 0.2, 1], `colorEnd` [0.6, 0.1, 0.4, 1] |
| `particleSprites` | `shape` 4 (Spark), `stretch` 0.6, `brightness` 1.6 |

The tempo comes from the Tempo source (Ableton Link, MIDI Clock, DJ Link, or the internal clock when nothing external is connected) and keeps running with the transport stopped. For hits that follow the music rather than the grid, leave `burstOn` at 0 and wire a `beatSync` onset or a `songStructure` `beat` / `drop` output into `trigger`.

## How the bundled "Particles" example is built

The launcher's Examples tab has a 30-second piece made only with these nodes (105 nodes, organised in frames). Open it to read real values. Its structure, section by section:

- **Origin**: a spiral drawn by a shader feeds an `imageEmitter` (recipe 3). Turbulence → vortex → drag give a slow drift. Drawn as dots and as trails from the same node, with a perspective camera keyed on both renderers identically.
- **Lenses**: the same particles drawn eight more times with different `sizeScale` / `alpha`, summed in a shader as out-of-focus light. One simulation, many looks.
- **Star transit**: a wide box emitter far back (`positionZ` −1.5, `directionZ` 1) pushed at the lens by a force along Z; dots plus very short trails (`trailLength` 4).
- **Cube**: twelve line emitters, one per edge, joined with merges, then torn by turbulence and squeezed and released by an attractor whose `strength` is keyed.
- **Logo**: a `meshEmitter` on the logo's surface plus four `meshEmitter` nodes on path meshes (`emitFrom` Vertices, fast, almost no spread) that deliver particles to it (recipe 2, "arrive along paths"); a `particleKill` box whose centre is keyed wipes the logo on; Color Over Life; sprites into a Scene 3D with an animated orbit camera.
- **One clock**: a single `float` keyed 0 → 30 drives every shader, and the forces are keyed against the song's sections.
- **Finish**: film grain and colour correction after the composite.

The pattern to take from it: few simulations, each drawn several ways; forces keyed at the musical moments; a camera that moves while the shape changes.
