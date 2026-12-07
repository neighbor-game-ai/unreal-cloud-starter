---
name: asset-pipeline
description: Generate, convert, and prepare 3D assets inside an Unreal Cloud room using forma (headless CAD/mesh engine) and asset_prep (headless Blender 5.2.4), then import them cleanly into Unreal Engine, Godot, or Unity. Use when creating procedural 3D props, converting GLB/FBX/OBJ, or fixing scale, pivot, and orientation.
---

# Cloud 3D Asset Pipeline (`forma` + Blender `asset_prep`)

Every Unreal Cloud room (Unreal, Godot, and Unity) includes **forma** (`/usr/local/bin/forma`) and **Blender 5.2.4** (`/usr/local/bin/blender`).

## 1. Choose the Right Tool

- **`forma`** — Best for fast, watertight procedural / hard-surface / architectural / prop geometry in milliseconds with zero GPU overhead. Supports inline studio 4-view PNG previews (`preview: true`) and exports `.glb`, `.obj`, `.stl`, `.3mf`, `.step`, `.blend`.
- **`asset_prep` (Blender 5.2.4 headless `bpy`)** — Best for format conversion (GLB ↔ FBX ↔ OBJ), axis/scale/pivot normalization, UV/material cleanup, decimation, or custom `bpy` mesh scripts.

## 2. Where to Write Output Files (Critical)

Always write generated or converted files under **`SourceAssets/`** inside the project directory (for example `SourceAssets/crate.glb` or `SourceAssets/prop.fbx`):
- Files inside the project directory persist across `room_stop`.
- Files written under `/tmp` or outside the project directory are **lost** when the room stops.
- Never write raw `.glb`/`.fbx` directly into Unreal's `Content/` folder—that triggers modal auto-import dialogs that block automation.

## 3. `forma` Workflow

1. If you need the compact Forma-Pipe syntax reference (~485 tokens), call:
   `forma(session_id, action: "spec")` (optional `topic`: `deform | curves | uv | remesh | scene`).
2. Generate, inspect, and export in one turn:
   `forma(session_id, action: "eval", script: "...", out: "SourceAssets/prop.glb", preview: true, unit: "m", view: "quad")`
   - `scene: true` and `strict: true` (watertight manifold check) are enabled by default.
   - `preview: true` returns a studio PNG inline so you can visually check proportions before importing.
3. Run `action: "lint"` if you need deterministic geometry and assembly contact checks.

## 4. Blender `asset_prep` Workflow

- Runs headless with `-b --factory-startup --python-exit-code 1` (no shell interpolation, safe with quotes and `$`).
- Pass `output_paths: ["SourceAssets/model.fbx"]` so the tool verifies file existence and byte size automatically.
- For Unreal Engine FBX/GLB prep: apply transforms (`bpy.ops.object.transform_apply`), set origin cleanly (bottom-center for props), and verify meters scale (UE uses centimeters, 1 m = 100 UU, handled automatically by GLB/FBX scale).

## 5. Importing Into Your Engine

- **Unreal Engine**: Import `SourceAssets/<file>` via `editor_tools` (`execute_python` with `unreal.AssetImportTask` targeting `/Game/Models`), then save the imported asset.
- **Godot**: Write `.glb` under the Godot project folder (e.g. `res://assets/`) so Godot imports it cleanly, then instantiate via `godot_editor`.
- **Unity**: Write `.glb`/`.fbx` under `Assets/Models/` or use `unity_mcp` (`Unity.ImportExternalModel` / `Unity.ManageAsset`) and save the scene.
