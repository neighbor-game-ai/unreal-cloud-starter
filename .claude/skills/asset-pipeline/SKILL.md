---
name: asset-pipeline
description: Search and import free CC0 web assets (web_assets: KayKit, OpenGameArt, Poly Haven, ambientCG, Openverse, or direct HTTPS URLs), Fab/Megascans (fab), generate procedural 3D props (forma), rig/animate (bonedry), optimize/preview (hullyeah, jolteon, gltf_validate), and convert/merge meshes in headless Blender 5.2.4 (asset_prep), then import cleanly into Unreal Engine, Godot, or Unity. Use when sourcing 3D models, vehicles, environments, characters, PBR materials, HDRIs, or audio, creating or rigging meshes, pre-processing large packs, or converting GLB/FBX/OBJ.
---

# Cloud 3D Asset Pipeline (`web_assets` + `fab` + `forma` + `bonedry` + Blender `asset_prep`)

Every Unreal Cloud room (Unreal, Godot, and Unity) includes **`web_assets`** (live zero-login CC0 asset search & direct import), **`fab`** (Fab/Megascans when connected), **`forma`**, **`hullyeah`**, **`bonedry`**, **`jolteon`**, **`gltf_validate`**, and **Blender 5.2.4** (`asset_prep`). All of these also work **offline without a GPU VM** when you omit `session_id` (outputs save to `SourceAssets/` in project cloud storage).

## 1. Choose the Right Tool

- **`web_assets`** — Best for pulling ready-made, zero-login free assets straight from the web (no bundled static catalog):
  - **KayKit** (`kaykit`, CC0-1.0): stylized modular city/space/furniture/dungeon/medieval prop packs, characters, and animations
  - **OpenGameArt** (`opengameart`, CC0): 3D models, vehicles, props, characters, sprites, and SFX
  - **Poly Haven** (`polyhaven`, CC0-1.0): realistic 3D models, PBR materials, HDRI skies
  - **ambientCG** (`ambientcg`, CC0-1.0): PBR materials, decals, HDRIs
  - **Openverse** (`openverse`, CC0 / PDM): audio SFX/music and 2D images/textures
  - **Direct public HTTPS `url`**: `.glb`, `.gltf`, `.fbx`, `.obj`, `.hdr`, `.exr`, `.png`, `.jpg`, `.jpeg`, `.webp`, `.wav`, `.ogg`, `.mp3`, `.zip` (verify the source license)
- **`fab`** (Unreal Engine 5.9) — Check `fab(action: "status")` alongside `web_assets` before starting a room: search (`status` / `search` / `details` / `library` offline for free) and `install` Fab / Quixel Megascans models, PBR materials, and decals into `/Game/Fab/<Title>/` when connected. **Caution on large packs:** see Section 4 below before installing massive multi-hundred-mesh environments.
- **`forma`** — Best for fast, watertight procedural / hard-surface / architectural / custom geometry in milliseconds with zero GPU overhead. Supports inline studio 4-view PNG previews (`preview: true`) and exports `.glb`, `.obj`, `.stl`, `.3mf`, `.step`, `.blend`. Prefer ready-made meshes (`web_assets` / `fab`) when realistic or recognizable real-world assets are needed, and always inspect `preview: true` (or `jolteon`) before importing.
- **`hullyeah`** — Headless mesh cleanup in milliseconds: QEM decimation, UV atlas packing, PBR/ORM baking, multi-LOD, convex collision hulls (`UCX_*`), watertight repair, and 4-view studio clay PNG preview (`preview: true`).
- **`bonedry`** — Headless rigging, auto-skinning, IK, and procedural animation; exports animated `.glb` (`.ue.glb`, `.godot.glb`, `.unity.glb`) plus 8-frame contact-sheet PNG preview (`preview: true`). Call `bonedry(action: "spec")` for syntax.
- **`jolteon`** — Fast zero-GPU PBR renderer (`mode: "fast" | "realtime" | "pt"`) to visually inspect any `.glb`/`.obj`/`.stl`/`.usda`/`.blend` from any orbit angle (`az`/`el`) inline before importing.
- **`gltf_validate`** — Khronos glTF 2.0 validator to verify `.glb`/`.gltf` integrity before engine import.
- **`asset_prep` (Blender 5.2.4 headless `bpy`)** — Best for inspecting object/polygon counts, joining/merging multi-part environment meshes, format conversion (GLB ↔ FBX ↔ OBJ), axis/scale/pivot normalization, or custom `bpy` mesh scripts.

## 2. Sourcing & Staging Assets for Your Game (Genre-Agnostic)

Never force a fixed asset list onto a creator's game—shortlist only what *this specific game* needs (skip if the user brought their own assets or requested a greybox):
1. **Verify engine/genre requirements first (free, offline):**
   - Check technical requirements before downloading (e.g., **UE Chaos Vehicle** requires a skeletal mesh with wheel bones; physics-heavy props need clean convex colliders via `hullyeah`; animated characters need compatible rigs via `kaykit`/`bonedry`; 2D games need sprites/tiles).
2. **Shortlist & download offline before `room_start` (free):**
   - Run targeted `web_assets(action: "search")` / `fab(action: "search")` calls for whatever the game calls for: backdrop/lighting (HDRI or palette), surfaces/environment, focal subject(s) (vehicle, board, building, machine, unit, character, etc.), and supporting props/audio.
3. **Import in small batches & verify visually:**
   - Import in small batches (2–3 IDs at a time, `resolution: "1k"`) with PIE stopped. If an import stalls for 2–3 minutes, check `editor_status` + `room_screenshot` immediately instead of waiting 10+ minutes.
   - Stage the core space and focal subject(s), capture `room_screenshot` (or `godot_editor shot`), and share a `view_link` early so the creator can steer direction.

## 3. `web_assets` Workflow (Search Free → Import)

1. **Discover for free (no VM / `session_id` needed):**
   - `web_assets(action: "sources")` — list live repositories.
   - `web_assets(action: "search", query: "asphalt", category: "material")` — searches live APIs; supports English and common Japanese keywords. Optional filters: `source` (`all | kaykit | opengameart | polyhaven | ambientcg | openverse`), `category` (`model | material | hdri | audio | image`), `limit` (1–30).
   - `web_assets(action: "describe", asset_id: "polyhaven:wooden_table_02")` — inspect download files and resolutions before importing.
2. **Download offline (omit `session_id`) or import into a running room (`session_id`):**
   - Single or batch (keep batches small: 2–3 IDs is safer than 5 for heavy PBR packs):
     `web_assets(action: "import", session_id: "<uuid>", asset_ids: ["polyhaven:wooden_table_02", "polyhaven:belfast_sunset_puresky"], resolution: "1k")`
   - Direct HTTPS URL:
     `web_assets(action: "import", session_id: "<uuid>", url: "https://...", name: "custom_asset")`
   - Defaults: `resolution: "1k"` (fast—use `2k` or `4k` only for focal surfaces/skies), `target_path`: `/Game/WebAssets` (Unreal), `WebAssets` (Godot), `Assets/WebAssets` (Unity).
   - Ensure PIE is stopped in Unreal before importing. If a call times out, inspect `editor_status` + `room_screenshot` immediately rather than retrying blindly on a hung editor.

## 4. Pre-Processing Large Multi-Part Environments (Avoid UE Import Hangs)

Large city/building/environment packs often contain hundreds of separate sub-meshes (e.g., 500–700+ parts). Importing them raw into Unreal Engine can trigger hours of Distance Field / Mesh Card generation or broken LODs:
1. **Inspect first in Blender (`asset_prep`):** Count mesh objects and total triangles before importing into UE.
2. **Merge & clean up before UE import:** Join static sub-parts into logical chunks (e.g., per city block or building) in `asset_prep` (`bpy.ops.object.join`), apply transforms, and decimate/generate collision hulls with `hullyeah` if needed.
3. **Preview before importing:** Run `jolteon` or `gltf_validate` on the merged `SourceAssets/*.glb` so you know it is clean before spending UE editor time.

## 5. Where to Write Output Files for `forma` / `asset_prep` (Critical)

Always write generated or converted files under **`SourceAssets/`** inside the project directory (for example `SourceAssets/crate.glb` or `SourceAssets/city_block.fbx`):
- Files inside the project directory persist across `room_stop`.
- Files written under `/tmp` or outside the project directory are **lost** when the room stops.
- Never write raw `.glb`/`.fbx` directly into Unreal's `Content/` folder—that triggers modal auto-import dialogs that block automation.

## 6. `forma` Workflow

1. If you need the compact Forma-Pipe syntax reference (~485 tokens), call:
   `forma(action: "spec")` (optional `topic`: `deform | curves | uv | remesh | scene`).
2. Generate, inspect, and export in one turn:
   `forma(action: "eval", script: "...", out: "SourceAssets/prop.glb", preview: true, unit: "m", view: "quad")`
   - `scene: true` and `strict: true` (watertight manifold check) are enabled by default.
   - `preview: true` returns a studio PNG inline so you can visually check proportions before importing.
3. Run `action: "lint"` if you need deterministic geometry and assembly contact checks.

## 7. Blender `asset_prep` Workflow

- Runs headless with `-b --factory-startup --python-exit-code 1` (no shell interpolation, safe with quotes and `$`).
- Pass `output_paths: ["SourceAssets/model.fbx"]` so the tool verifies file existence and byte size automatically.
- For Unreal Engine FBX/GLB prep: apply transforms (`bpy.ops.object.transform_apply`), set origin cleanly, and verify meters scale (UE uses centimeters, 1 m = 100 UU, handled automatically by GLB/FBX scale).

## 8. Importing `forma` / `asset_prep` Outputs Into Your Engine

- **Unreal Engine**: Import `SourceAssets/<file>` via `editor_tools` (`execute_python` with `unreal.AssetImportTask` targeting `/Game/Models`), then save the imported asset.
- **Godot**: Write `.glb` under the Godot project folder (e.g. `res://assets/`) so Godot imports it cleanly, then instantiate via `godot_editor`.
- **Unity**: Write `.glb`/`.fbx` under `Assets/Models/` or use `unity_mcp` (`Unity.ImportExternalModel` / `Unity.ManageAsset`) and save the scene.
