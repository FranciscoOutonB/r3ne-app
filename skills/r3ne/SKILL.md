---
name: r3ne
description: Build VJ compositions, shaders, and 3D scenes in R3NE (R3NE Node Engine) via its MCP. Use when the user wants to add/edit/connect nodes, write Metal shaders or 3D PBR materials, run a live MSL preview, or build a full visual chain. Triggers on requests like "make a scene with X", "add a blur to Y", "write a shader that does Z", "build a chrome ball lit by neon", "clear the canvas", or any request that mentions R3NE / R3Ne / "the node engine".
disable-model-invocation: false
---

# R3NE — Node Engine MCP Skill

R3NE is a real-time Swift/Metal node-based VJ engine. This skill teaches you to drive it through the `r3ne` MCP server (tool prefix `mcp__r3ne__*`, or `mcp__plugin_r3ne_r3ne__*` when installed as a plugin), which talks to the embedded HTTP API at `localhost:19780` (`R3NE_API_PORT` overrides the port).

> **Building a 3D scene, importing a model, lighting, or a camera shot? Load the `r3ne-3d` skill as well.** It covers the scene workflow (snapshot after every step), `import_mesh` for .glb/.fbx/.obj made in Blender or procedurally, `look_at`, save/open, and the look recipes, gotchas and performance budgets.

## 1. Pre-flight checks (do these first, every session)

1. **Is the app running?** Call `mcp__r3ne__health`. If it errors with "R3NE app is not running", stop and tell the user to launch the R3Ne.app — don't keep retrying.
2. **What's already on the canvas?** Call `mcp__r3ne__get_graph` to see existing nodes. Don't blindly clear — confirm with the user first if there's anything non-trivial.
3. **What can I create?** Call `mcp__r3ne__list_node_types` if you're unsure of a type name. The list is built dynamically from `NodeFactory.swift` and stays in sync with the app.

## 2. Core mental model

- The graph has **exactly one Root node** (the output). Anything not eventually wired to Root won't appear on screen.
- **2D layer** — texture-producing nodes (`shader`, `blur`, `picture`, `videoPlayer`, generators, post-fx). Connect their `texture` output to the Root or to another texture input.
- **3D layer** — geometry nodes (`cube3d`, `sphere3d`, `plane3d`, `torus3d`, `cylinder3d`, `cone3d`, `meshLoader3d`, `text3d`) flow through typed ports (`geometry`, `light`, `camera`, `material`, `particles`) into either a `scene3d` composer node OR directly into Root (which has built-in 3D compositing).
- **Materials**: every geometry has `materialData` (albedo/metallic/roughness/emission). To override with live MSL, create a `pbrMaterial` and connect its `material` output to the geometry's `material` input.
- **Modifiers**: `noiseDisplace3d`, `twist3d`, `wave3d` wrap a geometry's vertex buffer via compute pass. `instancer3d` clones a geometry N times.
- **Post-FX effects work in place (loopback), not in a chain.** Blur, Glow, Kaleidoscope, Tint, Invert, Gradient Recolour and the other Post-FX nodes have **no output port**: they're applied to the node wired into their `texture` input. Wire `source.texture → effect.texture` for each effect, and keep `source.texture → Root.texture_N` (or downstream). Several effects on one source stack **top to bottom by their canvas position** (then left to right), so place them in the order you want. `get_graph` marks them `"postFX": true`. Wiring one as a source fails with an error that explains this. Generators, shaders, Picture/Video and Canvas *do* have a `texture` output.
- **Connections are typed.** `float ↔ float`, `color ↔ float4` are interchangeable. `texture ↔ texture`, `geometry ↔ geometry`, etc. The MCP rejects incompatible pairs and cycles.

## 3. Building a composition — prefer `create_composition`

For anything more than 1–2 nodes, use `mcp__r3ne__create_composition` instead of looping `create_node` + `connect_nodes`. It's atomic, batches shader compilation waits, and reports compilation errors per shader at the end.

**Layout is automatic.** `create_composition` arranges the canvas left to right by data flow, with **Root alone in the right-most column** and Post-FX stacked under the node they apply to (their top-to-bottom order is the effect stack, and it's kept). You can omit `x`/`y`; pass `arrange: false` only to keep hand-picked positions. After editing a graph node by node, call `mcp__r3ne__arrange_graph` to tidy it the same way.

Index convention in the `connections` array: `targetIndex: -1` means "the Root node". You don't list Root in `nodes`.

### Frames and notes: leave a graph a person can read

The person opens the canvas after you. A graph of 30 unlabelled nodes is unusable to them, however good it renders. So:

- **Over ~10 nodes, every node goes in a frame.** A frame is a titled, coloured box around a part of the scene, with a note. Split by what the part *does*, 3–8 nodes each: "Signals" (LFOs, tempo, audio bands), "Background", "Geometry", "Lighting", "Camera", "Post", "Output". In `create_composition` give each node `"frame": "<title>"` and describe the frames once in `"frames": [{"title", "note", "color"}]`.
- **The note says what the part does and what to tweak**, in the user's language, one to three sentences: *"Everything that moves comes from here. Change the slow LFO's frequency to speed the whole piece up."* Not a list of the nodes inside.
- **`comment` on a node** is for the few whose role isn't obvious from the name, or that hold the value worth playing with (*"radius follows the slow LFO"*). It shows under the node. Don't comment every node.
- **A Post-FX goes in the same frame as the node it applies to.** It is drawn under that node; in another frame, the two boxes overlap (`arrange_graph` warns).
- Names still matter: `name` every node for what it is in this scene ("Key light – dusk", not "Directional Light 3").

Later edits: `frame_nodes {title, nodes, note, color}` frames existing nodes (a node is in one frame; framing it moves it), `update_frame {frame, title?, note?, color?, add?, remove?}`, `remove_frame` (the nodes stay), and `create_node` takes `frame` / `comment` too. `set_params {"comment": "…"}` writes a node's note. Colours: gray, blue, teal, green, yellow, orange, pink, purple. Frames never change the render. Run `arrange_graph` after reframing: it lays each frame out as a block.

**Reading a big graph:** `get_graph` lists `frames` (title, note, nodes). Read that first, then `get_graph {frame: "<title>"}` returns only that part with the wires that cross its border, instead of the whole graph.

```json
{
  "clearFirst": true,
  "nodes": [
    {"type": "fractalNoise", "x": 100, "y": 100},
    {"type": "shader", "name": "Tint pink", "x": 400, "y": 100,
     "source": "// @input color tint 1.0 0.4 0.8 1.0\nfloat4 tex = inputTex.sample(texSampler, in.uv);\nreturn float4(tex.rgb * tint.rgb, tex.a);"}
  ],
  "connections": [
    {"sourceIndex": 0, "sourcePort": "texture", "targetIndex": 1, "targetPort": "inputTex"},
    {"sourceIndex": 1, "sourcePort": "texture", "targetIndex": -1, "targetPort": "texture_0"}
  ]
}
```

## 4. MSL shaders — `@input` annotations are your best friend

R3NE auto-wraps the body so you don't write the function signature in DYNAMIC INPUT MODE. Just declare inputs at the top with `// @input` and write the body that returns `float4`.

```msl
// @input float speed 3.0 0.0 20.0
// @input float scale 8.0 1.0 30.0
// @input color tint 0.2 0.6 1.0 1.0
// @input bool invert false
// @input option mode 0 Waves Rings Grid
// @input texture inputTex

float2 uv = in.uv;
float wave = sin(uv.x * scale + u.time * speed);
float3 color = tint.rgb * wave;
if (invert) color = 1.0 - color;
return float4(color, 1.0);
```

`option` is a choice shown as buttons in the inspector: `// @input option name defaultIndex Label1 Label2 …` (`_` in a label shows as a space). In the body it is an `int` (0, 1, 2…), already rounded and clamped, so `if (mode == 1)` or `switch (mode)` just work. Use it instead of a float slider whenever a parameter has a few hard steps (shape, mode, palette). Over the API set it with the index: `set_params {mode: 2}`.

Available in shader body:
- `in.uv` (`float2`) — normalized 0–1 UV
- `in.position` (`float4`) — clip-space position
- `u.time` (`float`) — seconds elapsed
- `u.resolution` (`float2`) — render-target size in px
- `texSampler` — predeclared linear-clamp sampler

For `pbrMaterial`, the body must set `out.albedo`, `out.metallic`, `out.roughness`, `out.emission`. See `references/3d-pipeline.md` for the PBR template.

After creating or editing a shader, **always check compilation** — `create_shader` and `edit_shader` already do this and return `compilationResult`. If `compilationState != "success"`, read the error and fix.

## 5. 3D pipeline (Scene3D / Root)

Two equivalent ways to render 3D:

**A) Scene3DNode composer**: a dedicated node that emits a texture. Connect geometry/light/camera to it; pipe its `texture` output downstream like any 2D texture. Best for compositing 3D into a 2D layer chain.

**B) Direct to Root**: Root has variadic `geo_N`, `light_N`, `particles_N`, `camera` ports. Connect 3D nodes directly. Root composites them with the 2D `texture_N` layers. No intermediate `scene3d` node needed for the simple case.

A scene needs **at minimum**: 1 geometry + 1 light + (optional) 1 camera. Without a camera, R3NE uses an arcball fallback (mouse-orbitable in viewport). Without a light, everything is black except for emissive surfaces.

For real-world parameter values, see `references/3d-pipeline.md`.

## 6. Common pitfalls

- **See the result.** `snapshot` returns any node's render as an image (Scene 3D, Root, 2D nodes, Material preview). Use it instead of guessing. `get_node` shows one node's ports, with values parsed.
- **Export a video.** `render {path, start?, end?, fps?, width?, height?, codec?}` exports the Root output offline and returns at once; poll `render_status` (state, progress, `etaSeconds`) until `done` or `failed`, and stop one you started with `render_cancel`. The app shows a banner with progress while it runs. During an export the live view is paused: `health` says `rendering: true`, fps reads 0 and snapshots are stale. Leave an export alone when its `source` is `app`: the user started it. Needs R3NE 0.10.0.
- **Frames overlap or a node sits inside the wrong frame**: a frame's box is the bounds of its nodes, so it follows them. Call `arrange_graph`.
- **Nothing renders**: probably nothing is wired to Root. Call `get_graph` and check the connection list.
- **Black 3D scene**: no light connected, or `intensity` is 0, or camera looking the wrong way.
- **Shader compiled but pink screen**: a runtime issue (NaN, divide by zero). Re-check the MSL.
- **`set_params` did nothing**: the name probably doesn't match. `get_node` lists the input ports and, under `options`, the menus (with their choices) and switches: `{"operation": "max"}`, `{"waveform": "White Noise"}`. Values the app couldn't use come back in `warnings`.
- **A value is higher than expected**: a connected number or color port adds its own typed value to what comes in. Set it to 0 when only the cable should count.
- **`health` returns `pluginUpdate`**: R3NE was updated and these skills are older than the app. Tell the user once, with the command it gives, and carry on.
- **Disconnected MCP**: if every tool errors with "fetch failed", the app isn't running. Don't retry — tell the user.
- **Connecting two `texture` nodes to the same input**: the older connection is auto-removed. That's intentional, not an error.
- **Cycle**: rejected with `cycleDetected`. Restructure.
- **"Source port 'texture' not found" / "… is a Post-FX effect and has no output"**: you tried `blur → glow → Root`. Effects don't chain that way: wire the generator into each effect and the generator to Root (see §2).

## 6b. Music-driven visuals — `analyze_song` + Song Structure

To make visuals follow a song's structure (not just its spectrum):

1. `mcp__r3ne__analyze_song` with the audio file's absolute path (macOS 27 only; ~20 s, then cached). It returns tempo, meter, first downbeat, key, **sections** (start/end/bars), instrument spans and **cues** (section starts, drops, vocals/drums in/out). Pass `applyToTimeline: true` to set the timeline's length, BPM grid and ruler markers.
2. Build the patch: a `soundLoader` (set `filePath`) wired into a `songStructure` node's `sound` input, then `analyze_song` again with `nodeId` of that node (instant, cached) to store the analysis in it.
3. Drive parameters from its float outputs: `beat` / `bar` (pulses that decay by `pulseDecay`), `beatPhase` / `barPhase` (0→1), `section` (1-based), `sectionProgress`, `sectionChange`, `drop`, `loudness` (0–1), `vocals` / `drums` / `bass` / `other` (activity 0–1), `bpm`.
4. Plan looks per section from the analysis (e.g. calm palette in the intro, kaleidoscope on the chorus sections, a flash on every `drop`), using keyframes at the section start times or `section` through a math node.

The analysis is saved in the project, so it plays on older macOS and in R3NE Server too.

## 6c. Animating over time — few keys, not one per frame

Parameters are animated with keyframes on the editor's timeline (`r3ne_set_keyframes` on the `r3ne-timeline` server, or `PUT /api/nodes/{id}/keyframes` on the editor's HTTP API). Each key carries an `interpolation` that shapes the move to the next key, so a move is **two keys**, not a sampled curve.

- **Write the keys a person would set by hand.** A camera push is a start key and an end key with `easeInOut`; a hit is three keys (rest, peak, rest) with `exponentialOut` or `backOut`. Reach for more keys only where the motion changes direction.
- **Never sample a curve at one key per frame.** A 20 s move at 60 fps written that way is 1,200 keys per parameter: slow to edit, impossible to adjust, and no smoother than two eased keys. The editor answers such a write with a `warning`, and `r3ne_stats` lists the channels under `timeline.denseChannels`.
- **Continuous or periodic motion is a node, not keys.** Wire a `sineWave` (LFO: waveforms and noise), `tempo` / `beatDivide` (beat-locked phases and pulses), `time` through `math` / `rangeRemap`, or a `songStructure` output into the parameter's port. Keyframe the node's *amount* or *rate* when the motion has to change over the piece.
- **A curve you can only get by sampling** (a path computed in code, imported tracking data): pass `simplify: 0.01` with the keys. The editor keeps only the keys the curve needs within 1 % of its value span and reports how many it `removed`. Raise it (0.02–0.05) for a looser fit.
- **Cleaning up a timeline that is already baked**: `r3ne_simplify_keyframes` on each channel `r3ne_stats` reports as dense.

## 7. When to load the references

- Composing a 3D scene, importing meshes, lighting/camera/post → use the **`r3ne-3d`** skill.
- Particles of any kind (dust, sparks, trails, a vortex, a logo that forms or explodes, beat bursts) → use the **`r3ne-particles`** skill.
- Writing a `pbrMaterial`, or wiring basics of the 3D node types → load `references/3d-pipeline.md`.
- Writing a non-trivial 2D shader (tracing/feedback/multi-tap) → load `references/shader-patterns.md`.
- Don't load references for one-shot tasks like "set the bloom intensity to 0.7".

## 8. Style

When the task is exploratory ("make something cool with X"), make a creative choice and ship a working scene — don't ask for a 5-bullet design doc first. The user can always tweak after seeing it run. Shorter, working compositions beat long planning loops.
