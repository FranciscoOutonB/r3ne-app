---
name: r3ne-particles
description: Build GPU particle systems in R3NE through its MCP - emitters, forces and renderers chained as nodes, in 2D or inside a Scene 3D. Use when the user wants particles, sparks, dust, smoke-like swirls, star fields, trails or ribbons, a vortex or galaxy, a logo / word / picture / 3D model made of particles that forms, dissolves or explodes, or bursts and shockwaves locked to the beat. Triggers on "particles", "partículas", "sistema de partículas", "haz un vórtex", "que el logo se forme con partículas", "que explote", "estelas", "trails", "polvo", "chispas", "campo de estrellas", "ráfagas al beat". For the graph basics see the `r3ne` skill; for cameras, lights and Scene 3D settings see `r3ne-3d`.
disable-model-invocation: false
---

# R3NE particles

This skill builds on `r3ne` (Root, typed ports, shaders, keyframes) and, for anything in 3D, on `r3ne-3d`. Load them too. Tool names below are bare; their prefix depends on the install (`mcp__plugin_r3ne_r3ne__*` or `mcp__r3ne-dev__*`).

## 1. The chain

Particles are a chain of nodes joined by a `particles` wire:

```
emitter → affector → affector → … → renderer → Root.texture_N        (2D)
                                             → Scene 3D.particles_N  (3D)
```

- **Emitters** decide where particles are born: `particleEmitter` (point / sphere / box / disc / line), `meshEmitter` (the surface or vertices of any geometry), `imageEmitter` (the lit pixels of a texture: a picture, a Text node, a shader, live video).
- **Affectors** move and colour them, **in chain order**: `particleForce` (gravity, drag, wind), `particleTurbulence`, `particleVortex`, `particleAttractor`, `particlePulse` (shockwaves), `particleColorOverLife`, `particleCollide`, `particleKill`. `particleMerge` joins up to four flows; an affector placed before a merge only acts on its own branch.
- **Renderers** draw them: `particleSprites` (dots), `particleTrails` (ribbons along the recent path), `particleMeshes` (a lit mesh per particle). Each has two outputs: `texture` (its own camera, for 2D) and `scene3d` (into a Scene 3D `particles_N` input, drawn with that scene's camera, depth and post).

What you must know before wiring:

- **The wire carries a recipe, not particles.** The simulation belongs to the node a renderer reads from. Two renderers wired to the *same* node draw the *same* particles (dots + trails of one system). Wire them to different nodes of the chain and you get two separate simulations.
- **The simulation runs on wall-clock time.** It keeps moving with the transport stopped, and a seek does not rewind it. After changing something, wait a second or two before `snapshot`. In an export it follows timeline time and restarts cleanly, so a render is repeatable.
- **Menus take indices**, colours take `[r, g, b, a]`. The full port list with every menu is in `references/nodes.md`; `get_node` shows the live values.
- The older all-in-one nodes `particles` (2D) and `particleEmitter3d` still exist. Use the chain unless the user asks for those.

## 2. Workflow

1. **Preflight** as in `r3ne`: `health`, `get_graph`, ask before clearing someone's work.
2. **Emitter + renderer first.** Wire `emitter → particleSprites → Root.texture_N` and `snapshot` the renderer. Get the birth shape, count and size right before adding any force.
3. **Add affectors one at a time**, snapshot after each. Order that usually works: motion (turbulence / vortex / attractor) → `particleForce` with some `drag` → `particleColorOverLife` → renderers.
4. **Add the second renderer** (trails next to dots) from the same last node.
5. **Animate** with a few keyframes or a control node (§5), then play the timeline and snapshot at the key moments.
6. **Frame it**: `frame_nodes` one frame per system with a note saying what it does. Big particle graphs are unreadable without them.
7. `save_project` to a new path.

## 3. Values that matter

- **Scale.** With the default 2D camera (`projection` 0, `orthoHeight` 2) the frame is 2 units tall: y from −1 to 1, x about ±1.78 at 16:9. Emitter `scaleX/Y/Z` is the size of the birth shape in those units. Sizes around `0.006–0.02` read as fine points.
- **How many are alive** ≈ `rate × life`, capped by `maxParticles` (per emitter; up to 4,000,000). If the shape looks thin or flickers, the cap is cutting emission: raise `maxParticles` or lower `rate` / `life`.
- **Drag is what makes motion look intentional.** Without `particleForce.drag` (0.5–2) forces add up forever and everything flies off. New `particleForce` nodes come with `gravityY −0.5`; set it to 0 unless you want things to fall.
- **`velocity`** on an emitter: 0 Directional (`directionX/Y/Z` + `spread`), 1 Outward (from the shape's centre, or along the mesh normals), 2 Random. `speed` near 0 keeps particles on the shape they were born on.
- **`particleColorOverLife` starts as white → amber → red**, multiplied over the birth colour. Set `colorStart/Mid/End` (or `colorMode` 1 Replace) or everything picks up an orange cast.
- **Turbulence**: `frequency` is the size of the swirls (low = large, slow masses; 3+ = fine noise), `evolution` how fast the field changes, `planar` 1 keeps a 2D system flat.
- **Trails**: `trailLength` is in frames (4–24 is the useful range; longer costs memory and time), `taper` 0.9 thins the tail, lower `alpha` than the dots. Trails over dots of the same simulation is the look that reads as "expensive".
- **Blend** is Add by default on every renderer: overlapping particles get brighter, so dense areas burn out. Lower `alpha` / `brightness` before lowering the count.

## 4. 2D or 3D

- **2D, own camera** (`texture` output): quickest. The renderer has its own camera: `projection` 1 Perspective with `fov`, `camDistance`, `camYaw`, `camPitch`. Two renderers of one simulation must carry the *same* camera values or dots and trails will not line up.
- **Scene 3D** (`scene3d` output → `particles_N`): use it when particles share space with models, need a real camera move, depth of field or the scene's post. Then the renderer's own camera ports are ignored; aim the Camera 3D instead. A new Camera 3D sits very close: set `orbit` 1 with `orbitRadius` (and `orbitSpeed` 0 for a still shot) or use `look_at`. A geometry feeding a `meshEmitter` does not need to be wired into the scene; wire it only if the solid should be visible too.

## 5. Animation and music

- **Keyframe the forces, not the particles.** A shape "forms" or "dissolves" because a force strength goes from 0 to something and back (see the recipes). Two to four eased keys per parameter; never one per frame (`r3ne` §6c).
- **Beat-locked bursts**: emitter `rate` 0, `burst` N, `burstOn` 1–6 (every 1/16, 1/8, beat, bar, 2 bars, 4 bars). `particlePulse.fireOn` uses the same list and sends a shockwave through whatever is alive. Both follow the Tempo source (Ableton Link, MIDI Clock, DJ Link, or the internal clock) and keep firing with the transport stopped. A `trigger` input fires them from any bool/pulse instead.
- **`lifeUnit` 1** (Beats) and turbulence `evolveIn` 1 make lifetimes and motion follow the tempo.
- **Audio**: wire an `audioBands` band or a `songStructure` output into `rate`, a force `strength`, or a renderer's `brightness` / `sizeScale`.

## 6. Performance

- Check `fps` in `health` after each big change. As a reference, on the Mac these recipes were tested on, 120 k sprites inside a Scene 3D at 1080p held 60 fps. Counts near a million are for renders, not live.
- Cost grows with **alive count × drawn size**. Big soft sprites that overlap cost far more than many small ones. Trails multiply the work by their length.
- Many small emitters merged are fine (a cube out of twelve line emitters); many separate renderers are not: each one that reads a different node is another simulation.
- `particleKill` (outside a box, or "slower than") removes particles nobody sees.

## 7. When it looks wrong

- **Nothing shows**: renderer not wired to Root / the scene; `rate` 0 with no burst; `size` × `sizeScale` too small; in 3D the camera is inside or facing away; an `imageEmitter` with no texture or a `threshold` above the picture's brightness.
- **A fuzzy blob instead of the shape**: `speed` too high or `life` too long for the forces in play. Lower both, add drag.
- **Everything turned orange**: the Color Over Life defaults (§3).
- **Dots and trails don't match**: they read from different nodes, or their camera ports differ.
- **Bursts don't fire**: `burstOn` is 0 (Trigger only) and nothing drives `trigger`.
- **The whole system restarts**: `maxParticles` changed (the pool is rebuilt). Animating `trailLength` does not restart it.
- **Snapshot shows the wrong moment**: the simulation is live; play the timeline to the moment and snapshot there, or use an export for exact frames.

## 8. References

- `references/nodes.md` — every particle node with its ports, defaults and menu indices. Load it before setting parameters you have not used yet.
- `references/recipes.md` — four tested chains with their values: galaxy vortex with trails, a 3D shape that dissolves and reforms, a word or logo made of particles, beat bursts with a shockwave; plus how the bundled "Particles" example is put together.
