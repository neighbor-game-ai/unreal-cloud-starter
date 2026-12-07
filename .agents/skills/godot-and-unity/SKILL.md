---
name: godot-and-unity
description: Work with Godot 4.7 (godot_editor, godot_export) and Unity 6 BYOL (unity_consent, unity_retry, unity_mcp, unity_build) rooms in Unreal Cloud. Use when the user selects Godot or Unity instead of Unreal Engine.
---

# Godot 4.7 & Unity 6 Workflows on Unreal Cloud

Unreal Cloud supports selecting `godot` or `unity` in `project_create` and `room_start` (check [app.unrealcloud.ai](https://app.unrealcloud.ai/) for current hourly rates). Both include Blender 5.2.4, `forma`, and Git LFS.

## Godot 4.7

### Tools
- `godot_editor(session_id, op, ...)` — Operations:
  - `info`, `tree` — inspect current scene and node hierarchy
  - `open_scene`, `save_scene` — open or save `.tscn` scenes
  - `add_node`, `remove_node`, `set`, `get` — edit nodes and properties
  - `run` — execute GDScript inside the editor
  - `log` — read editor output logs (pass `since` offset)
  - `shot` — capture `editor`, `2d`, or `3d` viewport JPEG
- `godot_export(session_id, project?)` — headless Web export (`--export-release Web`). Follow with `web_publish(session_id)` to publish `~/Web` to a public playable URL (`https://play.unrealcloud.ai/<id>/`) that works even after `room_stop`.

### Best Practices
- Edit `.gd` scripts and `.tscn`/`.cfg` files offline with `file_read`/`file_write` when no GPU preview is needed.
- Always call `godot_editor(op: "save_scene")` before `room_stop`.

## Unity 6 (Bring Your Own License / Unity ID)

Unity rooms require the user to sign in with their own Unity ID (BYOL).

### Startup & Sign-In Sequence
1. Start the room: `room_start(engine: "unity", project_id?)`.
2. Poll `room_status(session_id)` and watch `unity.state`:
   - If sign-in is pending, guide the user to sign in via the Unity sign-in link shown in `https://app.unrealcloud.ai/` (or reported by `room_status`).
   - If `unity.state == "needs_consent"`, **explicitly ask the user** whether they accept Unity Personal terms. Only call `unity_consent(session_id, accept: true)` after the user says yes.
   - If sign-in times out or fails, call `unity_retry(session_id)`.
3. Wait until `unity.state == "editor_open"` before calling `unity_mcp`.

### Using Official Unity MCP (`unity_mcp`)
- Call `unity_mcp(session_id, action: "list")` to inspect available `com.unity.ai.assistant` tools (`Unity.ManageScene`, `Unity.ManageGameObject`, `Unity.ManageAsset`, `Unity.ManageEditor`, `Unity.ReadConsole`, `Unity.CreateScript`, `Unity.ManageScript`, `Unity.ApplyTextEdits`, `Unity.ManageShader`, `Unity.ImportExternalModel`, `Unity.RunCommand`, `Unity.ManageMenuItem`, etc.).
- Call `unity_mcp(session_id, action: "call", tool: "...", arguments: {...})` to execute actions.
- For WebGL builds, call `unity_build(session_id)` and poll `build_status(session_id, wait_until: "done")`. Once built, call `web_publish(session_id)` to publish `~/WebGL` to a public playable URL (`https://play.unrealcloud.ai/<id>/`) that works even after `room_stop`.
- Always save scenes and assets before calling `room_stop` (which also returns the Unity license cleanly).
