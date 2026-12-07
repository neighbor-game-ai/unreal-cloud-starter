---
name: unreal-engine-mcp
description: Control Unreal Engine 5.9 inside an Unreal Cloud room via editor_tools, Blueprint toolsets, Editor Python, and C++ builds. Use when creating or editing levels, actors, Blueprints, materials, Python scripts, or C++ code in an Unreal Engine room.
---

# Unreal Engine 5.9 MCP Guide

Inside an Unreal Engine room, you have both **`editor_tools`** (1,800+ typed UE 5.9 Editor tools via `action: "list" | "describe" | "call"`) and fast convenience tools:
- `editor_status(session_id)` — check live UE Editor state without hanging if a modal dialog is open (use `wait_until` when waiting for editor startup or post-build readiness instead of tight polling).
- `editor_dialog(session_id, ...)` — list or dismiss blocking modal dialogs (e.g., "Restore Packages", "Save Content"). Note: normal windows like Message Log, Content Browser, or the splash screen can occasionally be flagged as `dialog_blocking`—verify with `room_screenshot` before assuming a modal is blocking.
- `editor_python(session_id, code)` — flat shortcut for `PythonScriptingTools.execute_python` without nested JSON.
- `blueprint_set_defaults(session_id, ...)` — atomically set Blueprint CDO properties, compile, and save in one call.
- `editor_workers(session_id, action, ...)` — launch 1–6 parallel headless UE workers inside the same room, toggle GUI/offscreen mode, merge changes locally in milliseconds, or run one-shot `-run=pythonscript` jobs.

## 1. Known UE 5.9 Pitfalls (Check First!)

1. **Minimal Blank C++ starter & verified level saves:**
   - New Unreal Cloud UE 5.9 projects start from a minimal Blank C++ project (`Empty`, `Source/Empty`, writable default map `/Game/Maps/Main` already listed in `MapsToCook`). You can edit `/Game/Maps/Main` directly or save your own map under `/Game/Maps/` (updating Editor Startup Map, Game Default Map, and `MapsToCook` in Project Settings).
   - If you ever open or edit a read-only map (such as an engine-shipped template map or imported read-only asset), `save_current_level()` silently returns `False` (the "This file is read-only on disk" reason only appears in editor logs), while newly added One File Per Actor assets save separately—leaving edits half-saved.
   - **Rule:** Always assert `save_current_level()` returns `True` before `room_stop`, and duplicate into a writable `/Game/Maps/...` asset if a map is read-only.
2. **C++ classes after `room_stop` → `room_start`:**
   - After restarting a VM, verify your custom C++ GameMode/Pawn/Actors load as expected. If the level silently falls back to the default Pawn or an empty camera, run `build_cpp` once after `room_start` to rebuild and reload your C++ module.
3. **2nd `build_cpp` editor freeze in the same VM:**
   - A second C++ rebuild in the same VM can occasionally leave the restarted editor frozen (log frame counter stops advancing while CPU stays high, and `editor_status` stays `busy` with no progress).
   - **Fix (2–3 minute rule):** If there is no progress for 2–3 minutes after `build_cpp`, do not wait 15+ minutes—check `editor_status` + `room_screenshot`, and if frozen, restart the VM (`room_stop` → wait until `room_status` confirms stopped → `room_start`).
4. **Heavy environment imports & Mesh Cards / Distance Fields:**
   - Importing huge multi-part packs (hundreds of static meshes) directly into UE can trigger hours of Distance Field / Mesh Card generation and multi-minute black screens on startup ("Preparing Mesh Cards"), even when Lumen is disabled.
   - **Fix:** Inspect object/poly counts and merge/decimate large environment packs in Blender (`asset_prep`) or `hullyeah` *before* importing into UE, and disable unnecessary distance-field generation if Lumen is not used.
5. **Verify UE asset requirements before importing:**
   - Check what UE subsystem you are targeting before sourcing or generating meshes (for example, skeletal meshes with matching rigs/bones where skeletal animation or physics rigging is required, clean collision hulls for simulated physics, and expected scale/pivot orientation).

## 2. Save Tokens: Skip `list` When You Know the Toolset

Call `editor_tools(action: "describe", toolsets: [...])` directly on these high-value toolsets:

- `BlueprintToolsets.BlueprintToolset` — `Create`, `AddEvent`, `AddCallFunctionNode`, `ConnectPins`, `CompileBlueprint`, variables/nodes
- `BlueprintToolsets.BlueprintDslToolset` — `Read` only (inspect graphs as text)
- `EditorToolset.ActorToolset` — `AddComponent`, `GetActorTransform`, actor manipulation
- `EditorToolset.ObjectToolset` — `GetProperties`, `SetProperties`
- `EditorToolset.LevelToolset` — `FindActors`, `AddToSceneFromAsset`, `SaveActor`
- `EditorToolset.AssetToolset` — `FindAssets`, `SaveAsset`
- `EditorToolset.EditorAppToolset` — `StartPIE`, `StopPIE`, `IsPIERunning`, `CaptureEditorImage`
- `ConsoleToolset.LogsToolset` — `GetLogEntries`

Only call `action: "list"` when searching for an unfamiliar toolset.

## 3. Blueprint Mutation Rule (Important for UE 5.9 Preview)

- **Use `BlueprintToolsets.BlueprintToolset`** to create and modify Blueprints (`Create`, `AddEvent`, `AddCallFunctionNode`, `ConnectPins`, `CompileBlueprint`).
- **Avoid `BlueprintToolsets.BlueprintDslToolset.Write`** on UE 5.9 preview—an upstream editor bug in `FBlueprintNodeTemplateCache` can crash the editor. Use `BlueprintDslToolset.Read` for inspection only.
- Always compile (`CompileBlueprint`) and save (`SaveAsset`) after editing.

## 4. Editor Python Rules (`PythonScriptingTools.execute_python`)

- Only the **last expression value** is returned; `print()` output is not returned. End scripts with a dict/string expression summarizing results.
- Place all `import` statements at the top level.
- Never call blocking `time.sleep()` or blocking `subprocess.run()` / network calls; use `await asyncio.sleep(...)` and `asyncio.create_subprocess_exec(...)`.
- For importing external meshes (`SourceAssets/*.glb` or `*.fbx`), use `unreal.AssetImportTask` + `unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])` targeting `/Game/Models`, then save with `unreal.EditorAssetLibrary.save_loaded_asset(...)`.
- **Stop PIE before saving/importing:** UE blocks asset saves during PIE (often without obvious Python errors). Always call `StopPIE` before importing or saving assets.
- **Disabling collision from Python:** Prefer `set_collision_profile_name("NoCollision")` rather than `set_collision_enabled(NO_COLLISION)` so the setting persists cleanly on save.
- **Batch scene-assembly scripts:** Draft multi-step Python setup scripts offline (or send them as cohesive batches) to minimize editor round-trips.

## 5. C++ Builds (`build_cpp` / `build_status`)

- **Write C++ offline first:** Stage `.h` / `.cpp` / `.Build.cs` changes via `file_write` before `room_start` (or batch all file edits before triggering a build) so you compile once rather than spending GPU time drafting code line-by-line. *(Brand-new projects need one initial boot+stop before offline `file_write` works.)*
- **`-Werror` is enabled:** `build_cpp` treats compiler warnings as errors (e.g., unreachable code, unused variables, missing includes). Double-check code before building to avoid wasted rebuild cycles.
- Call `build_cpp(session_id)` to compile C++ inside the running room (closes and reopens the editor cleanly; wait for readiness via `editor_status` afterward).
- Poll `build_status(session_id)` for compiler diagnostics.

## 6. Web Export (`unreal_web_export` + `web_publish`)

- When a playable milestone is ready to share or play without keeping a VM running, export to WebAssembly/WebGPU with `unreal_web_export(session_id, action: "start", config?: "Shipping" | "Development", save_first?: true, wait_until?: "done", wait_sec?: 50)`.
- Check progress with `unreal_web_export(session_id, action: "status", wait_until: "done", wait_sec: 50)` (or `action: "cancel"` to abort).
- The first Wasm build takes ~5–15 minutes (`RunUAT BuildCookRun -platform=Wasm`), so use `view_link` / `room_screenshot` for quick mid-iteration checks and reserve `unreal_web_export` for milestones.
- Once `state == "ok"`, call `web_publish(session_id, title?, publish_id?)` to get a public playable URL (`https://play.unrealcloud.ai/<id>/`) that continues working after `room_stop`.

## 7. Parallel Headless Workers & GUI Mode (`editor_workers`)

When multiple subagents work on the same UE 5.9 project simultaneously, use `editor_workers` inside your single room rather than starting separate rooms:
- **Pure headless parallel mode (no GUI needed yet):** Call `room_start(mode: "headless", wait_until: "running")` or `editor_workers(session_id, action: "start", count: 4, stop_gui: true)` to gracefully stop the GUI editor (freeing RAM/VRAM/CPU) and launch up to **6** isolated headless workers (`-nullrhi -unattended`, capped to `t.MaxFPS 5` when idle).
- **GUI + headless mode:** Keep the GUI editor running and launch up to **4** headless workers alongside it (`stop_gui: false`).
- **Offscreen rendering & one-shot scripts:** Pass `mode: "offscreen"` (`-RenderOffScreen -unattended`) when windowless GPU rendering is needed, or use `action: "run_script"` to execute a one-shot `-run=pythonscript` job and exit immediately.
- **Parallel subagent routing:** Assign each subagent a `worker_id` (`"w1"`, `"w2"`, ...) and a non-overlapping asset path `scope` (or separate OFPA actors in a World Partition map). Subagents pass `worker_id` to `editor_tools`, `editor_python`, and `blueprint_set_defaults` concurrently.
- **Conflict-free local merge:** Call `editor_workers(session_id, action: "merge", stop_after?: true)` to automatically save dirty packages on each worker (`save_dirty_packages(True, True)`), check for conflicts (`conflict_policy: "abort"` by default), copy non-overlapping `.uasset`/OFPA files into the main project in milliseconds, and refresh the GUI `AssetRegistry`.
- **Switch GUI on/off & hygiene:** Use `action: "gui_start"` when you need `view_link`, `room_screenshot`, or PIE playtesting (respecting active human viewers before `gui_stop`). Always merge and stop workers before `build_cpp` or `room_stop` (temp worker clones are not persisted across `room_stop`).

## 8. Verification & Saving

- Use `EditorAppToolset.CaptureEditorImage` or `room_screenshot` to visually verify scene changes, and `LogsToolset.GetLogEntries` to check for runtime/PIE errors.
- Save modified assets and levels (confirming `save_current_level()` returned `True`) before calling `room_stop`.
