---
name: asset-pipeline
description: Search and import free CC0 web assets (web_assets: Poly Haven, ambientCG, Openverse, or direct HTTPS URLs), generate procedural 3D props (forma), and convert or prepare meshes in headless Blender 5.2.4 (asset_prep), then import cleanly into Unreal Engine, Godot, or Unity. Use when sourcing 3D models, PBR materials, HDRIs, or audio, creating procedural props, converting GLB/FBX/OBJ, or fixing scale, pivot, and orientation.
---

# Cloud 3D Asset Pipeline (`web_assets` + `forma` + Blender `asset_prep`)

Every Unreal Cloud room (Unreal, Godot, and Unity) includes **`web_assets`** (live zero-login CC0 asset search & direct import), **`forma`**, **`hullyeah`**, **`bonedry`**, **`jolteon`**, **`gltf_validate`**, and **Blender 5.2.4** (`asset_prep`).

## 1. Choose the Right Tool

- **`web_assets`** — Best for pulling ready-made, zero-login free assets straight from the web (no bundled static catalog):
  - **Poly Haven** (CC0-1.0): 3D models, PBR materials, HDRI skies
  - **ambientCG** (CC0-1.0): PBR materials, decals, HDRIs
  - **Openverse** (CC0 / PDM): audio SFX/music and 2D images/textures
  - **Direct public HTTPS `url`**: `.glb`, `.gltf`, `.fbx`, `.obj`, `.hdr`, `.exr`, `.png`, `.jpg`, `.jpeg`, `.webp`, `.wav`, `.ogg`, `.mp3`, `.zip` (e.g., Kenney, Quaternius, OpenGameArt, GitHub—verify the source license)
- **`forma`** — Best for fast, watertight procedural / hard-surface / architectural / custom prop geometry in milliseconds with zero GPU overhead. Supports inline studio 4-view PNG previews (`preview: true`) and exports `.glb`, `.obj`, `.stl`, `.3mf`, `.step`, `.blend`.
- **`hullyeah`** — Headless mesh cleanup in milliseconds: QEM decimation, UV atlas packing, PBR/ORM baking, multi-LOD, convex collision hulls (`UCX_*`), watertight repair, and 4-view studio clay PNG preview (`preview: true`).
- **`bonedry`** — Headless rigging, auto-skinning, IK, and procedural animation (`walk_cycle`, etc.); exports animated `.glb` (`.ue.glb`, `.godot.glb`, `.unity.glb`) plus 8-frame contact-sheet PNG preview (`preview: true`). Call `bonedry(session_id, action: "spec")` for syntax.
- **`jolteon`** — Fast zero-GPU PBR renderer (`mode: "fast" | "realtime" | "pt"`) to visually inspect any `.glb`/`.obj`/`.stl`/`.usda`/`.blend` from any orbit angle (`az`/`el`) inline before importing.
- **`gltf_validate`** — Khronos glTF 2.0 validator to verify `.glb`/`.gltf` integrity before engine import.
- **`asset_prep` (Blender 5.2.4 headless `bpy`)** — Best for format conversion (GLB ↔ FBX ↔ OBJ), axis/scale/pivot normalization, or custom `bpy` mesh scripts.

## 2. `web_assets` Workflow (Search Free → Import Into Room)

1. **Discover for free (no VM / `session_id` needed):**
   - `web_assets(action: "sources")` — list live repositories.
   - `web_assets(action: "search", query: "cobblestone", category: "material")` — searches live APIs; supports English and common Japanese keywords (e.g. `石畳`, `森`, `夕焼け`, `剣`). Optional filters: `source` (`all | polyhaven | ambientcg | openverse`), `category` (`model | material | hdri | audio | image`), `limit` (1–30).
   - `web_assets(action: "describe", asset_id: "polyhaven:wooden_table_02")` — inspect download files and resolutions before importing.
2. **Import into a running room (`session_id` required):**
   - Single or batch (up to 5 IDs in one call):
     `web_assets(action: "import", session_id: "<uuid>", asset_ids: ["polyhaven:wooden_table_02", "polyhaven:cobblestone_floor_04", "polyhaven:belfast_sunset_puresky"], resolution: "1k")`
   - Direct HTTPS URL:
     `web_assets(action: "import", session_id: "<uuid>", url: "https://...", name: "hero_crate")`
   - Defaults: `resolution: "1k"` (fast—use `2k` or `4k` only for hero surfaces/skies), `target_path`: `/Game/WebAssets` (Unreal), `WebAssets` (Godot), `Assets/WebAssets` (Unity).
   - In Unreal Engine, `web_assets` downloads via `SourceAssets/WebAssets/`, auto-wires PBR textures into `M_*` materials, converts audio to WAV SoundWaves, and saves imported assets.

## 3. Where to Write Output Files for `forma` / `asset_prep` (Critical)

Always write generated or converted files under **`SourceAssets/`** inside the project directory (for example `SourceAssets/crate.glb` or `SourceAssets/prop.fbx`):
- Files inside the project directory persist across `room_stop`.
- Files written under `/tmp` or outside the project directory are **lost** when the room stops.
- Never write raw `.glb`/`.fbx` directly into Unreal's `Content/` folder—that triggers modal auto-import dialogs that block automation.

## 4. `forma` Workflow

1. If you need the compact Forma-Pipe syntax reference (~485 tokens), call:
   `forma(session_id, action: "spec")` (optional `topic`: `deform | curves | uv | remesh | scene`).
2. Generate, inspect, and export in one turn:
   `forma(session_id, action: "eval", script: "...", out: "SourceAssets/prop.glb", preview: true, unit: "m", view: "quad")`
   - `scene: true` and `strict: true` (watertight manifold check) are enabled by default.
   - `preview: true` returns a studio PNG inline so you can visually check proportions before importing.
3. Run `action: "lint"` if you need deterministic geometry and assembly contact checks.

## 5. Blender `asset_prep` Workflow

- Runs headless with `-b --factory-startup --python-exit-code 1` (no shell interpolation, safe with quotes and `$`).
- Pass `output_paths: ["SourceAssets/model.fbx"]` so the tool verifies file existence and byte size automatically.
- For Unreal Engine FBX/GLB prep: apply transforms (`bpy.ops.object.transform_apply`), set origin cleanly (bottom-center for props), and verify meters scale (UE uses centimeters, 1 m = 100 UU, handled automatically by GLB/FBX scale).

## 6. Importing `forma` / `asset_prep` Outputs Into Your Engine

- **Unreal Engine**: Import `SourceAssets/<file>` via `editor_tools` (`execute_python` with `unreal.AssetImportTask` targeting `/Game/Models`), then save the imported asset.
- **Godot**: Write `.glb` under the Godot project folder (e.g. `res://assets/`) so Godot imports it cleanly, then instantiate via `godot_editor`.
- **Unity**: Write `.glb`/`.fbx` under `Assets/Models/` or use `unity_mcp` (`Unity.ImportExternalModel` / `Unity.ManageAsset`) and save the scene.
