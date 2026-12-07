---
name: unreal-engine-mcp
description: Control Unreal Engine 5.9 inside an Unreal Cloud room via editor_tools, Blueprint toolsets, Editor Python, and C++ builds. Use when creating or editing levels, actors, Blueprints, materials, Python scripts, or C++ code in an Unreal Engine room.
---

# Unreal Engine 5.9 MCP Guide

Inside an Unreal Engine room, you have both **`editor_tools`** (1,800+ typed UE 5.9 Editor tools via `action: "list" | "describe" | "call"`) and fast convenience tools:
- `editor_status(session_id)` — check live UE Editor state without hanging if a modal dialog is open (use `wait_until` when waiting for editor startup or post-build readiness instead of tight polling).
- `editor_dialog(session_id, ...)` — list or dismiss blocking modal dialogs (e.g., "Restore Packages", "Save Content"). If `editor_status` reports an unresponsive editor after a stalled import or tool timeout, clear dialogs first and recover or report promptly instead of waiting 10+ minutes.
- `editor_python(session_id, code)` — flat shortcut for `PythonScriptingTools.execute_python` without nested JSON.
- `blueprint_set_defaults(session_id, ...)` — atomically set Blueprint CDO properties, compile, and save in one call.

## 1. Save Tokens: Skip `list` When You Know the Toolset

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

## 2. Blueprint Mutation Rule (Important for UE 5.9 Preview)

- **Use `BlueprintToolsets.BlueprintToolset`** to create and modify Blueprints (`Create`, `AddEvent`, `AddCallFunctionNode`, `ConnectPins`, `CompileBlueprint`).
- **Avoid `BlueprintToolsets.BlueprintDslToolset.Write`** on UE 5.9 preview—an upstream editor bug in `FBlueprintNodeTemplateCache` can crash the editor. Use `BlueprintDslToolset.Read` for inspection only.
- Always compile (`CompileBlueprint`) and save (`SaveAsset`) after editing.

## 3. Editor Python Rules (`PythonScriptingTools.execute_python`)

- Only the **last expression value** is returned; `print()` output is not returned. End scripts with a dict/string expression summarizing results.
- Place all `import` statements at the top level.
- Never call blocking `time.sleep()` or blocking `subprocess.run()` / network calls; use `await asyncio.sleep(...)` and `asyncio.create_subprocess_exec(...)`.
- For importing external meshes (`SourceAssets/*.glb` or `*.fbx`), use `unreal.AssetImportTask` + `unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])` targeting `/Game/Models`, then save with `unreal.EditorAssetLibrary.save_loaded_asset(...)`.
- **Stop PIE before saving/importing:** UE blocks asset saves during PIE (often without obvious Python errors). Always call `StopPIE` before importing or saving assets.
- **Disabling collision from Python:** Prefer `set_collision_profile_name("NoCollision")` rather than `set_collision_enabled(NO_COLLISION)` so the setting persists cleanly on save.
- **Batch scene-assembly scripts:** Draft multi-step Python setup scripts offline (or send them as cohesive batches) to minimize editor round-trips.

## 4. C++ Builds (`build_cpp` / `build_status`)

- **Write C++ offline first:** Stage `.h` / `.cpp` / `.Build.cs` changes via `file_write` before `room_start` (or batch all file edits before triggering a build) so you compile once rather than spending GPU time drafting code line-by-line.
- **`-Werror` is enabled:** `build_cpp` treats compiler warnings as errors (e.g., unreachable code, unused variables, missing includes). Double-check code before building to avoid wasted rebuild cycles.
- Call `build_cpp(session_id)` to compile C++ inside the running room (closes and reopens the editor cleanly; wait for readiness via `editor_status` afterward).
- Poll `build_status(session_id)` for compiler diagnostics.

## 5. Web Export (`unreal_web_export` + `web_publish`)

- When a playable milestone is ready to share or play without keeping a VM running, export to WebAssembly/WebGPU with `unreal_web_export(session_id, action: "start", config?: "Shipping" | "Development", save_first?: true, wait_until?: "done", wait_sec?: 50)`.
- Check progress with `unreal_web_export(session_id, action: "status", wait_until: "done", wait_sec: 50)` (or `action: "cancel"` to abort).
- The first Wasm build takes ~5–15 minutes (`RunUAT BuildCookRun -platform=Wasm`), so use `view_link` / `room_screenshot` for quick mid-iteration checks and reserve `unreal_web_export` for milestones.
- Once `state == "ok"`, call `web_publish(session_id, title?, publish_id?)` to get a public playable URL (`https://play.unrealcloud.ai/<id>/`) that continues working after `room_stop`.

## 6. Verification & Saving

- Use `EditorAppToolset.CaptureEditorImage` or `room_screenshot` to visually verify scene changes, and `LogsToolset.GetLogEntries` to check for runtime/PIE errors.
- Save modified assets and levels before calling `room_stop`.
