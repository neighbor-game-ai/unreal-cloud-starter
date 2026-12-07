# AGENTS.md — Unreal Cloud Workspace Guide

This workspace connects to **Unreal Cloud** (`https://mcp.unrealcloud.ai/mcp`) via MCP (Streamable HTTP + OAuth 2.1).
Unreal Cloud runs Unreal Engine 5.9, Godot 4.7, and Unity 6 on cloud GPUs—each room includes Blender 5.2.4, `forma`, `hullyeah`, `bonedry`, `jolteon`, `gltf_validate`, `web_assets` (free live CC0 web asset search & import), and Git LFS out of the box.

## Core Rules (Always Follow)

1. **Never auto-start a VM without user intent.**
   - On first connect or when inspecting state, call non-billing tools first: `projects_list` and `room_status`.
   - Only call `room_start` when the user asks for work that requires a running engine/GPU.
   - If a room is already active, `room_start` attaches to it (`reused: true`) instead of launching a duplicate.
2. **Always save before stopping, and stop when done.**
   - Only saved assets/scenes/levels persist across `room_stop`.
   - Call `room_stop` when the session finishes so billing stops immediately.
3. **Prefer offline tools when no GPU is needed.**
   - `files_list`, `file_read`, `file_write`, and `web_assets` (`sources` / `search` / `describe`) work even while the VM is stopped (free). Text writes queue and apply on the next `room_start`.
4. **Never ask the user to paste tokens or edit MCP files manually** if OAuth 2.1 browser authorization handles it.

## MCP Tool Map

| Area | Tools | Notes |
|---|---|---|
| Projects | `projects_list`, `project_create` | Isolated cloud saves (up to 5 GB each, max 20 projects). |
| Room lifecycle | `room_start`, `room_status`, `room_stop`, `view_link`, `room_screenshot`, `room_input` | Startup takes ~3–5 min. `view_link` creates a 10-min single-viewer browser URL. |
| Files (offline/online) | `files_list`, `file_read`, `file_write` | UTF-8 text files; pass `base_sha256` for safe updates. |
| Unreal Engine 5.9 | `editor_tools`, `build_cpp`, `build_status` | 1,800+ typed Editor tools (`list` → `describe` → `call`). |
| Web Assets | `web_assets` | Free offline `sources` / `search` / `describe` (Poly Haven, ambientCG, Openverse; EN/JA queries); `import` pulls CC0 models, PBR materials, HDRIs, audio, or direct HTTPS URLs into a running room. |
| 3D Asset Prep | `forma`, `hullyeah`, `bonedry`, `jolteon`, `gltf_validate`, `asset_prep` | `forma`: procedural CAD/mesh. `hullyeah`: decimate/UV/LOD/collision. `bonedry`: headless rig & animation. `jolteon`: PBR PNG preview. `gltf_validate`: Khronos glTF 2.0 check. `asset_prep`: headless Blender 5.2.4 (`bpy`). |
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

## Load Only What the Task Needs

Keep this file compact (under 150 lines). Do not bulk-read docs or skills at startup—read only the row that matches the current task:

| Task | Read before acting |
|---|---|
| Starting a brand-new game from an idea | `docs/GAME.md`, `docs/TASKS.md`, and `docs/CHOOSING_AN_ENGINE.md` (if engine is undecided) |
| VM start/stop, offline edits, `view_link`, `github_sync` | `.agents/skills/unreal-cloud-workflow/SKILL.md` (or `.claude/skills/...`) |
| Unreal Engine 5.9 `editor_tools`, Blueprints, Python, C++ | `.agents/skills/unreal-engine-mcp/SKILL.md` |
| Free web assets (`web_assets`), procedural props (`forma`), or Blender prep (`asset_prep`) | `.agents/skills/asset-pipeline/SKILL.md` |
| Godot 4.7 or Unity 6 (BYOL) workflows | `.agents/skills/godot-and-unity/SKILL.md` |
| Game-feel / design review (e.g., `sakurai`), UE5 GAS/PCG, or external 3D MCPs/skills | `docs/skills-catalog.json` and `docs/ECOSYSTEM.md` |

## Game-Building Loop (When Starting From Scratch)

When the user asks to "make me a game" or starts a new prototype without a concrete spec:
1. **Plan before booting a GPU (free):** Ask 3–4 short questions (genre, feel, art style, engine—offer a default so "you pick" works). Write a 1-page brief in `docs/GAME.md` and break the first playable milestone into small steps in `docs/TASKS.md`. Optionally shortlist free CC0 models, PBR materials, HDRIs, and SFX via `web_assets(action: "search")` while the VM is still stopped.
2. **One vertical slice at a time:** Only call `room_start` once the user approves the plan. Complete one task, visually verify with `room_screenshot` (or `godot_editor` `shot`), and report what passed, what is still broken, and what has not been played by a human yet. When the user wants a polished look without supplying their own assets, pull matching CC0 assets with `web_assets(action: "import")` or generate bespoke props with `forma` rather than leaving greybox primitives.
3. **Human playtest & clean stop:** Generate a `view_link` so the user can test in their browser, save all modified assets/scenes/levels, and call `room_stop` when the session ends.

If the user gives a direct, specific technical instruction (e.g., edit a Blueprint, import a mesh, run a build), skip the kickoff ceremony and execute directly.

## Optional Skills

This starter includes focused, opt-in skills under `.agents/skills/` and `.claude/skills/`:
- `unreal-cloud-workflow` — VM lifecycle, cost safety, offline edits, browser view, GitHub sync
- `unreal-engine-mcp` — UE 5.9 `editor_tools`, Blueprints, Editor Python, C++ builds
- `asset-pipeline` — `web_assets` (free CC0 web search & import) + `forma` + Blender 5.2.4 (`asset_prep`) to engine import
- `godot-and-unity` — Godot 4.7 and Unity 6 (BYOL) workflows

Delete any skill folder or `docs/GAME.md` / `docs/TASKS.md` you do not want; the MCP connection and `AGENTS.md` work independently.

### On-Demand External Skills (Curated & Consent-First)

Third-party skills (such as `sakurai`, `unreal-best-practices`, `unreal-gas`, `unreal-pcg-python`, `meshy-3d-generation`, `tripo-studio-mcp`) are **referenced, not bundled**, in `docs/skills-catalog.json`.
- **Never auto-install silently**, and never pull arbitrary skills outside `docs/skills-catalog.json`.
- When the user's request matches a cataloged skill (e.g., Japanese game-feel/hitstop/design review → `sakurai`), check `node scripts/install-skill.mjs --list` (offline). If not installed yet, propose it briefly with the upstream GitHub repo, license, and user-level install path (`~/.claude/skills/` / `~/.agents/skills/` / `~/.gemini/skills/`) and wait for explicit approval.
- After approval, run `node scripts/install-skill.mjs <id>` (installs only into user-level directories, never into this repo), immediately read the printed `SKILL.md` path in the same session, and apply its guidance via Unreal Cloud MCP.
- If the user declines or prefers no external skills, proceed without installing anything.
