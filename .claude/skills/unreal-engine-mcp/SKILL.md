---
name: unreal-engine-mcp
description: Control Unreal Engine 5.9 inside an Unreal Cloud room via editor_tools, Blueprint toolsets, Editor Python, and C++ builds. Use when creating or editing levels, actors, Blueprints, materials, Python scripts, or C++ code in an Unreal Engine room.
---

# Unreal Engine 5.9 MCP Guide

Inside an Unreal Engine room, you have both **`editor_tools`** (1,800+ typed UE 5.9 Editor tools via `action: "list" | "describe" | "call"`) and fast convenience tools:
- `editor_status(session_id)` — check live UE Editor state without hanging if a modal dialog is open.
- `editor_dialog(session_id, ...)` — list or dismiss blocking modal dialogs (e.g., "Restore Packages", "Save Content").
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

## 4. C++ Builds (`build_cpp` / `build_status`)

- Edit `.h` / `.cpp` / `.Build.cs` files via `file_write` (even before starting the room if convenient).
- Call `build_cpp(session_id)` to compile C++ inside the running room (closes and reopens the editor; note that a build failure stops the room).
- Poll `build_status(session_id)` for compiler diagnostics.

## 5. Verification & Saving

- Use `EditorAppToolset.CaptureEditorImage` or `room_screenshot` to visually verify scene changes, and `LogsToolset.GetLogEntries` to check for runtime/PIE errors.
- Save modified assets and levels before calling `room_stop`.
