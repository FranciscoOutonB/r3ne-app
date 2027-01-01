# Living geometry: flowers, scales, feathers, anything that opens

Needs R3NE **0.10.1 or later** (`list_node_types` must list `bend3d`). Everything here deforms on the GPU, follows project time, and keeps one mesh.

## The chain

```
petal mesh → instancer3d → stagger3d → bend3d → wrap3d → edge3d → group3d → scene3d
```

Keep this order. The material goes into the **last** modifier (`edge3d.material`).

| Node | What it does | Settings that work for a flower |
|---|---|---|
| Mesh | One petal lying on XZ: base at x = 0, tip at x = 1, width along Z, UV u across, v = 1 at the base. 60 × 30 quads is plenty | |
| `instancer3d` | The ring | `mode` 1, `count` 18, `layers` 3, `layerScale` .74, `layerTurn` 20, `radius` .06, `facing` 1, **`uniqueCopies` 1** |
| `stagger3d` | When each copy moves | `copyDelay` 0, `layerDelay` 1.2, `layerReach` .72 (inner petals stay more closed) |
| `bend3d` | Closed pose and open pose | `closedAngle` 62, `closedBend` 80, `openAngle` 58, `openBend` −55, `curve` 1.5 |
| `wrap3d` | Rolls the petals around the axis so neighbours overlap without touching | `closedWrap` 1, `openWrap` 1, `gap` .012 |
| `edge3d` | Cup and ruffle | `across` 1 (UV u; 2 = UV v), `openCup` 18, `waves` .025, `waveCount` 3, `falloff` 2.6 |

`stagger3d.progress` is the whole animation: 0 = bud, 1 = open.

Stamens: a thin mesh along +X → `instancer3d` `mode` 3 (Phyllotaxis, `count` 34, `radius` .03, `innerRadius` .002, `facing` 1, `uniqueCopies` 1) → `stagger3d` → `bend3d` (`closedAngle` 88, `closedBend` 3, `openAngle` 84, `openBend` −30). Feed its progress through a `rangeRemap` (`inMin` .62) so they open after the inner petals.

## Keeping petals from crossing

- Neighbours in the same layer must move together: `copyDelay` 0 and `randomDelay` 0. Any random delay makes them pass through each other half way.
- Delaying whole layers (`layerDelay` 0–3) is safe. So is any `waves`.
- `openBend` below about −60 folds the outer layer into the next one.
- `edge3d` goes **after** `wrap3d`, with `keepApart` on (the default).

## One knob, several things

1. Create a `float` node with a name a performer understands and its own travel: `create_node {type: "float", name: "Open", params: {value: 1, minValue: 0, maxValue: 1}}`.
2. Wire `value` to every port it drives.
3. **Set each of those ports to 0.** A number port adds its own value to the cable: `progress` starts at 1, so with a cable it would never close. `connect_nodes` returns a `note` when this happens.
4. `publish_params {id, params: ["value"]}` puts it in R3NE Server and Resolume. Transforms and Scene 3D settings publish directly (`rotationY`, `exposureCompensation`).

Give every published node a different name: remotes find a knob by it.

## Look at the whole movement, not one frame

- `contact_sheet {id: <scene>, node: <Open>, param: "value", values: [0, .2, .4, .6, .8, 1]}` shows the range of a knob in one picture. Do it for every knob you publish, at both ends.
- `contact_sheet {id: <scene>, times: [0, 2, 4, 6]}` shows the timeline.
- `frame_subject {id: <camera>, target: <group>, fill: .75, elevation: 38, focus: true}` fits the camera to the real, deformed shape. Set the knob to its **widest** pose first. `x` and `y` are where the subject's centre lands, 0–1 from the top left.
