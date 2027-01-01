# R3NE — Claude Code, Codex and ChatGPT Desktop

Drive [R3NE](https://r3ne.app) (a node-based real-time VFX engine for macOS) from a local session. The plugin bundles:

- **`r3ne` MCP server** — tools for creating shaders, building 3D scenes, importing meshes, wiring nodes, seeing renders (`snapshot`), and saving projects. Talks to the running R3NE.app via `http://127.0.0.1:19780` (`R3NE_API_PORT` / `R3NE_API_BASE` env override).
- **`r3ne-timeline` MCP server** — edit timeline regions and keyframes (`R3NE_API` overrides the local URL).
- **Updates with the app** — from R3NE 0.10.2 both servers travel inside R3NE.app. The plugin starts the newest copy it finds: the app's (in `/Applications` or `~/Applications`) or its own. Update R3NE, open a new session, and the tools are up to date. Skills still come with the plugin; `health` says when they are behind.
- **`r3ne` Skill** — teaches the assistant the engine's mental model, MSL `@input` annotations, the 3D pipeline (Scene3D / Root composer), and common pitfalls. Auto-loads when you mention R3NE / VJ / shader / 3D scene.
- **`r3ne-3d` Skill** — the 3D scene workflow: plan → skeleton → block-in → lighting → materials → camera → post, verifying each step with `snapshot`; importing meshes made in Blender (headless template script or the Blender MCP) or procedurally (stdlib glTF writer); look recipes, gotchas, and performance budgets for M3/M4/M5.
- **`r3ne-particles` Skill** — GPU particle systems: emitter → forces → renderers, in 2D or inside a Scene 3D; a logo or model that forms and dissolves, trails, beat-locked bursts; four tested recipes and the full port reference.

## Prerequisites

- macOS with R3NE.app installed and running
- Node.js 18+ on `PATH` (the bundled MCP server uses it; install via `brew install node` if needed)

## Install (Codex CLI and Codex in ChatGPT Desktop)

You need the `codex` command. ChatGPT Desktop ships one inside the app but does not put it on your `PATH`, so if `codex --version` says "command not found", define this shortcut to the bundled copy first (it lasts for that terminal window):

```sh
codex() { "/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex" "$@"; }
```

Then add the marketplace and install the plugin:

```sh
codex plugin marketplace add FranciscoOutonB/r3ne-app
```

```sh
codex plugin add r3ne@r3ne-app
```

Check it with `codex plugin list` (it should say `r3ne@r3ne-app  installed, enabled`) and `codex mcp list` (both `r3ne` and `r3ne-timeline` enabled). Quit and reopen ChatGPT Desktop, open a **local** Codex thread, and ask “Use R3NE health to report the app version.” with R3NE running.

If the plugin is listed but its tools never appear, the desktop app can't find `node`: apps opened from the Dock don't read your shell's `PATH`. Install Node somewhere standard (`/usr/local/bin` or `/opt/homebrew/bin`), or open ChatGPT from a terminal with `open -a ChatGPT`. Don't also register the same servers by hand.

To work from a checkout instead of GitHub, run `codex plugin marketplace add "$PWD"` from a clean clone of this repository (the plugin is installed from the repository root). Use one source, not both.

This plugin runs locally on macOS. ChatGPT web and mobile cannot launch these servers.
[Public desktop distribution](https://developers.openai.com/plugins/deploy/desktop-only)
requires OpenAI approval. Maintainers can build a submission ZIP from a committed checkout:

```sh
git archive --format=zip -o ../r3ne-openai.zip HEAD plugin.json mcp.json skills mcp-server mcp-timeline LICENSE
```

## Install (Claude Code)

```
/plugin marketplace add FranciscoOutonB/r3ne-app
/plugin install r3ne@r3ne-app
```

Or directly from a Git URL:

```
/plugin marketplace add https://github.com/FranciscoOutonB/r3ne-app.git
```

After install, restart Claude Code. Verify with:

```
> are you connected to r3ne?
```

Claude should call `mcp__r3ne__health` and respond with the running app's version.

## What you can ask

- "Clear the canvas and build a chrome torus lit by a neon spot light, slowly rotating"
- "Add a noise displace + twist modifier on the sphere, stack them in that order"
- "Write a 2D shader that does a rainbow stripes warp on the inputTex, with a `speed` slider"
- "Add a fog setting to the scene with density 0.3 and a teal color"
- "What's currently on the graph? Tell me which nodes aren't wired to Root."
- "Haz una escena 3D al atardecer con un cristal low-poly que modeles en Blender, y guárdala"
- "Import ~/R3NE Assets/meshes/chair.glb, light it like a product shot with an 85 mm lens"

## Tools exposed

| Tool | What it does |
|---|---|
| `health` | Check the app is up; reports the versions of the app, the tools and the plugin |
| `get_graph` | Dump the full graph — nodes, connections, params, shader source |
| `list_node_types` | All registerable types from `NodeFactory`, grouped by category |
| `list_presets` | Built-in shader templates with their MSL source |
| `clear_graph` | Remove every non-Root node |
| `create_node` | Add a node by type + optional source/params |
| `delete_node` | Remove a node + its connections |
| `connect_nodes` | Wire an output port to a typed input port |
| `disconnect` | Remove a connection by id |
| `set_params` | Update params on an existing node (incl. transforms / scene settings) |
| `create_shader` | Create a shader node, wait for compilation, return errors if any |
| `edit_shader` | Edit MSL source on an existing shader; returns compilation result |
| `get_shader_errors` | Read the compilation state for a shader node |
| `create_composition` | Atomic batch: create N nodes + M connections in one call (nodes can name a `frame` and carry a `comment`) |
| `frame_nodes` / `update_frame` / `remove_frame` | Canvas frames: a titled, coloured box with a note around a group of nodes |
| `arrange_graph` | Tidy the canvas by data flow; each frame is laid out as one block |
| `get_node` | One node in full: ports with parsed values, transform, Scene 3D / Material / Mesh Loader params |
| `snapshot` | Return a node's render as an image (optionally an Export-identical offline frame; can save the full-res PNG) |
| `import_mesh` | Import a .glb/.gltf/.fbx/.obj/.usdz… as a Mesh Loader, wire it into a scene, report parts and bounds |
| `look_at` | Aim a camera or light from an eye point at a target (optionally set focus distance) |
| `frame_subject` | Move a camera until a subject fills the part of the frame you ask for, where you ask for it |
| `contact_sheet` | Up to 16 labelled frames in one image: moments of the timeline, or one param at several values |
| `publish_params` | Publish params as knobs for R3NE Server, the Resolume plugin and remotes |
| `profile` | GPU and CPU cost of every node, most expensive first |
| `render` / `render_status` / `render_cancel` | Export the Root output to a video file and follow it |
| `save_project` | Save the graph to a new .r3d (refuses to overwrite unless asked) |
| `open_project` | Open a .r3d (replaces the current graph) |

## Layout

```
r3ne-app/
├── .claude-plugin/
│   ├── marketplace.json     # marketplace manifest (entry point for /plugin marketplace add)
│   └── plugin.json          # plugin manifest
├── .mcp.json                # registers the bundled MCP server
├── skills/r3ne/
│   ├── SKILL.md             # Claude skill — auto-loads when R3NE/shader/3D is mentioned
│   └── references/
│       ├── 3d-pipeline.md
│       └── shader-patterns.md
├── skills/r3ne-particles/
│   ├── SKILL.md             # particle chains: emitters, forces, renderers
│   └── references/          # nodes (every port and menu), recipes
├── skills/r3ne-3d/
│   ├── SKILL.md             # 3D scene workflow + mesh import
│   ├── references/          # mesh-import, look-recipes, gotchas, performance
│   └── scripts/             # blender_export_glb.py (Blender headless), gltf_writer.py (stdlib GLB)
├── mcp-server/
│   ├── launch.mjs           # picks the newest server: R3NE.app's or the plugin's
│   └── dist/
│       ├── index.mjs        # entry point of `r3ne`
│       ├── r3ne.mjs         # esbuild bundle (~1 MB, all deps inlined)
│       └── r3ne-timeline.mjs
└── mcp-timeline/
    └── index.mjs            # entry point of `r3ne-timeline`
```

## Updating

Tools update with R3NE.app. For new skills, update the plugin:

```
/plugin marketplace update r3ne-app
/plugin update r3ne@r3ne-app
```

In Codex: `codex plugin marketplace upgrade r3ne-app`, then `codex plugin add r3ne@r3ne-app`.

## Changelog

- **0.10.2** — The servers now travel inside R3NE.app and update with it; the plugin takes the app's version number. Menus and switches by name in `get_node` / `set_params`. Skills: blend modes on planes, options by name. Blend modes and options need R3NE 0.10.2.
- **0.3.8** — For R3NE 0.10.1: `frame_subject`, `contact_sheet`, `publish_params` and `profile`. `r3ne-3d` skill: new `references/living-geometry.md` (flowers and anything made of copies that open, bend or ripple). The four tools need R3NE 0.10.1 or later; the rest works as before.
- **0.3.7** — New `r3ne-particles` skill (emitter → forces → renderers, 2D and Scene 3D, form / dissolve, trails, beat bursts; port reference and four tested recipes). MCP and skills: frames and notes on the canvas (`frame_nodes`, `update_frame`, `remove_frame`), frame-aware `arrange_graph`, `simplify` on keyframe writes and `r3ne_simplify_keyframes`. Video export from agents: `render`, `render_status`, `render_cancel`.
- **0.3.3** — `r3ne-3d` skill: Mapping Cameras 3D rig (`rigPosition*`/`rigRotation*`, one transform over every view) and screen map (views projected onto a custom screen mesh in its UV layout → `screenMap`, LED tunnel worked example + OBJ pixel-map sketch). Needs R3NE main c318e45 or later.
- **0.3.2** — `r3ne-3d` skill: projection mapping with Mapping Cameras 3D (multi-view routing, projector lens options, edge blending) — new `references/mapping.md`. Needs R3NE main e55e013 or later.
- **0.3.1** — `r3ne-3d` skill: Scene 3D quality presets (Auto per GPU) and the live budget table, Camera Switch 3D (Cut / Blend / Mix), Group 3D, Instancer Scatter (Area / Surface) + grid `countX`/`countZ` / `pivot`, gizmo keys, measured Instancer CPU cost (~10 µs per copy). Needs an R3NE build from main 75f5b35 or later.
- **0.3.0** — New `r3ne-3d` skill (3D scene workflow, mesh import from Blender / procedural glTF, look recipes, gotchas, performance budgets). New MCP tools: `get_node`, `snapshot`, `import_mesh`, `look_at`, `save_project`, `open_project`; `R3NE_API_PORT` / `R3NE_API_BASE` env override. `r3ne` skill: sampler name fix (`texSampler`), no `@input int`. Needs an R3NE build from the render-3d branch for save/open, offline snapshots and Mesh Loader load reports.
- **0.2.0** — Initial plugin: `r3ne` skill + bundled MCP server.

## License

MIT — see [LICENSE](LICENSE). The MCP server source is maintained privately; only the bundled output (`mcp-server/dist`) is distributed here.
