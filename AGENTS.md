# AGENTS.md — Unreal Cloud Workspace Guide

This workspace connects to **Unreal Cloud** (`https://mcp.unrealcloud.ai/mcp`) via MCP (Streamable HTTP + OAuth 2.1).
Unreal Cloud runs Unreal Engine 5.9, Godot 4.7, and Unity 6 on cloud GPUs—each room includes Blender 5.2.4, `forma`, and Git LFS out of the box.

## Core Rules (Always Follow)

1. **Never auto-start a VM without user intent.**
   - On first connect or when inspecting state, call non-billing tools first: `projects_list` and `room_status`.
   - Only call `room_start` when the user asks for work that requires a running engine/GPU.
   - If a room is already active, `room_start` attaches to it (`reused: true`) instead of launching a duplicate.
2. **Always save before stopping, and stop when done.**
   - Only saved assets/scenes/levels persist across `room_stop`.
   - Call `room_stop` when the session finishes so billing stops immediately.
3. **Prefer offline text edits when no GPU is needed.**
   - `files_list`, `file_read`, and `file_write` work even while the VM is stopped (free). Text writes queue and apply on the next `room_start`.
4. **Never ask the user to paste tokens or edit MCP files manually** if OAuth 2.1 browser authorization handles it.

## MCP Tool Map

| Area | Tools | Notes |
|---|---|---|
| Projects | `projects_list`, `project_create` | Isolated cloud saves (up to 5 GB each, max 20 projects). |
| Room lifecycle | `room_start`, `room_status`, `room_stop`, `view_link`, `room_screenshot`, `room_input` | Startup takes ~3–5 min. `view_link` creates a 10-min single-viewer browser URL. |
| Files (offline/online) | `files_list`, `file_read`, `file_write` | UTF-8 text files; pass `base_sha256` for safe updates. |
| Unreal Engine 5.9 | `editor_tools`, `build_cpp`, `build_status` | 1,800+ typed Editor tools (`list` → `describe` → `call`). |
| 3D Asset Prep | `forma`, `asset_prep` | `forma`: fast headless CAD/mesh + 4-view PNG preview. `asset_prep`: headless Blender 5.2.4 (`bpy`). |
| Godot 4.7 | `godot_editor`, `godot_export` | Scene tree, GDScript `run`, viewport `shot`, Web export. |
| Unity 6 (BYOL) | `unity_mcp`, `unity_consent`, `unity_retry`, `unity_build`, `build_status` | User signs in with their own Unity ID first (`unity.state == "editor_open"`). |
| GitHub (optional) | `github_sync` | Optional per-project Git + Git LFS sync (background jobs for multi-GB transfers). |

## Critical Engine Quirks

- **Unreal Engine 5.9 (`editor_tools`)**:
  - Skip `list` when you already know the toolset; call `describe` directly on `BlueprintToolsets.BlueprintToolset`, `EditorToolset.ActorToolset`, `EditorToolset.ObjectToolset`, `EditorToolset.LevelToolset`, `EditorToolset.AssetToolset`, `EditorToolset.EditorAppToolset`, or `ConsoleToolset.LogsToolset`.
  - **Do not use `BlueprintToolsets.BlueprintDslToolset.Write`** on UE 5.9 preview (known upstream crash in `FBlueprintNodeTemplateCache`); use `BlueprintToolsets.BlueprintToolset` (`Create`, `AddEvent`, `AddCallFunctionNode`, `ConnectPins`, `CompileBlueprint`) to mutate Blueprints, and `BlueprintDslToolset.Read` only to inspect.
  - **`PythonScriptingTools.execute_python`**: only the last expression value is returned (`print()` is not returned); top-level imports only; use `await asyncio.sleep` / `asyncio.create_subprocess_exec` instead of blocking `time.sleep` or `subprocess.run`.
- **3D Assets (`forma` / `asset_prep`)**:
  - Write generated or converted meshes under `SourceAssets/` inside the project directory (never directly under `Content/`, which triggers modal auto-import dialogs), then import into the engine and save the imported asset.
- **Unity 6 (`unity_consent`)**:
  - If `room_status` reports `unity.state == "needs_consent"`, ask the user explicitly before calling `unity_consent(accept: true)`.

## Optional Skills

This starter includes focused, opt-in skills under `.agents/skills/` and `.claude/skills/`:
- `unreal-cloud-workflow` — VM lifecycle, cost safety, offline edits, browser view, GitHub sync
- `unreal-engine-mcp` — UE 5.9 `editor_tools`, Blueprints, Editor Python, C++ builds
- `asset-pipeline` — `forma` + Blender 5.2.4 (`asset_prep`) to engine import
- `godot-and-unity` — Godot 4.7 and Unity 6 (BYOL) workflows

Delete any skill folder you do not want; the MCP connection works independently of these skills.
