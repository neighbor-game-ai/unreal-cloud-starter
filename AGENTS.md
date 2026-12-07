# AGENTS.md — Unreal Cloud Workspace Guide

> Starter version: `2026-12-07.3` — see [CHANGELOG.md](./CHANGELOG.md) for what changed.

This workspace connects to **Unreal Cloud** (`https://mcp.unrealcloud.ai/mcp`) via MCP (Streamable HTTP + OAuth 2.1).
Unreal Cloud runs Unreal Engine 5.9, Godot 4.7, and Unity 6 on cloud GPUs—each room includes Blender 5.2.4, `forma`, `hullyeah`, `bonedry`, `jolteon`, `gltf_validate`, `web_assets` (free live CC0 web asset search & import), `fab` (Fab/Megascans when connected), and Git LFS out of the box.

## Core Rules (Always Follow)

1. **Never auto-start a VM without user intent.**
   - On first connect or when inspecting state, call non-billing tools first: `projects_list` and `room_status`.
   - Only call `room_start` when the user asks for work that requires a running engine/GPU.
   - If a room is already active, `room_start` attaches to it (`reused: true`) instead of launching a duplicate.
   - **After `room_stop`, wait until `room_status` confirms the VM is fully stopped** before calling `room_start` again—calling `room_start` immediately can attach to the still-stopping VM.
2. **Always save before stopping, verify the save succeeded, and stop when done or waiting on the user.**
   - Only saved assets/scenes/levels persist across `room_stop`. Verify level saves actually returned `True` (read-only maps silently return `False`—see Critical Engine Quirks).
   - Call `room_stop` when GPU work finishes **and** whenever you are waiting on the user's reply, feedback, or design decision (unless a human is actively playtesting via `view_link`—check `room_status` first).
   - Do **not** stop/restart during short (<5 min) gaps while actively iterating—startup takes ~3–5 min, so batch work cleanly instead of thrashing.
3. **Build & prep before booting (use free offline tools without a GPU VM).**
   - Omit `session_id` (optionally pass `project_id` and `engine`) to run **`files_list`, `file_read`, `file_write`, `forma`, `hullyeah`, `bonedry`, `jolteon`, `gltf_validate`, `asset_prep` (Blender 5.2.4), `web_assets` (`sources`/`search`/`describe`/`import`), `github_sync` (`config`/`status`/`init_ue`/`clone`/`pull`/`commit`/`push`/`log`), and `fab` (`status`/`search`/`details`/`library`)** while the VM is stopped—outputs save directly to project cloud storage and appear on the next `room_start`.
   - **Brand-new project caveat (`gpu_no_save`):** A newly created project has no cloud save snapshot until it has been booted and stopped once (or is currently running). If `file_write` / `files_list` returns `gpu_no_save`, draft files locally first or start the room once to initialize the project save.
   - Pass `idle_timeout_minutes` (5–60, default 20) on `room_start` to avoid idle waste.
4. **Fail fast on stalls (2–3 minute rule) and do not interrupt an active human playtester.**
   - Never wait silently for 10+ minutes on a hung import, build, or `busy` / `slow task` state. If there is **no progress for 2–3 minutes**: check `editor_status`, take a `room_screenshot` (since `editor_dialog` can misflag normal windows like Message Log or Content Browser as blocking), inspect recent logs, and recover via `editor_dialog dismiss` / `build_cpp` / room restart (`room_stop` → wait until stopped → `room_start`).
   - Before restarting PIE, running `build_cpp`, stopping a room, or taking over `view_link`, check `room_status` for an active viewer and wait or ask first.
5. **Auth hygiene (browser OAuth or headless device code).**
   - Never ask the user to paste tokens or edit MCP files manually if OAuth 2.1 browser authorization handles it.
   - In headless/remote environments without a local browser redirect, use RFC 8628 Device Authorization and refresh with `refresh_token` (`POST /token`, `grant_type=refresh_token`) instead of re-prompting—see [docs/AUTH_HEADLESS.md](./docs/AUTH_HEADLESS.md).

## MCP Tool Map

| Area | Tools | Notes |
|---|---|---|
| Projects | `projects_list`, `project_create` | Isolated cloud saves (up to 5 GB each, max 20 projects). |
| Room lifecycle | `room_start`, `room_status`, `room_stop`, `view_link`, `room_screenshot`, `room_record`, `room_input` | Startup ~3–5 min. `idle_timeout_minutes` (5–60). `view_link` (`ttl_minutes` 1–1440; `action: "status"` checks viewers). `room_record` captures 0.5–5s clips. |
| Web export & publish | `unreal_web_export`, `godot_export`, `unity_build`, `web_publish` | Publish a public playable URL (`https://play.unrealcloud.ai/<id>/`) that works after `room_stop`. First UE Wasm export takes ~5–15 min (use at milestones). |
| Files (offline/online) | `files_list`, `file_read`, `file_write` | UTF-8 text files; pass `base_sha256` for safe updates. New projects need an initial save before offline writes. |
| Unreal Engine 5.9 | `editor_tools`, `editor_status`, `editor_dialog`, `editor_python`, `blueprint_set_defaults`, `build_cpp`, `build_status` | 1,800+ typed Editor tools (`list` → `describe` → `call`), non-blocking status/dialog handling, flat Python shortcut, atomic BP defaults. |
| Web Assets & Fab | `web_assets`, `fab` | Free offline search & download (`kaykit`, `opengameart`, `polyhaven`, `ambientcg`, `openverse`; EN/JA) + direct HTTPS URL import. `fab` searches/installs Fab & Megascans when connected. |
| 3D Asset Prep (offline/online) | `forma`, `hullyeah`, `bonedry`, `jolteon`, `gltf_validate`, `asset_prep` | Work without a GPU VM when `session_id` is omitted: `forma` (CAD/mesh), `hullyeah` (decimate/UV/LOD/collision), `bonedry` (rig/anim), `jolteon` (PBR PNG preview), `gltf_validate`, `asset_prep` (Blender 5.2.4 `bpy`). |
| Godot 4.7 | `godot_editor`, `godot_export` | Scene tree, GDScript `run`, viewport `shot`, Web export. |
| Unity 6 (BYOL) | `unity_mcp`, `unity_consent`, `unity_retry`, `unity_build`, `build_status` | User signs in with their own Unity ID first (`unity.state == "editor_open"`). |
| GitHub (offline/online) | `github_sync` | Optional per-project Git + Git LFS sync (works offline or in-room for multi-GB transfers). |

## Critical Engine Quirks

- **Unreal Engine 5.9 (`editor_tools` & known pitfalls)**:
  - **Minimal Blank C++ starter & verified saves:** New UE 5.9 projects start from a minimal, genre-agnostic Blank C++ project (`Empty`, `Source/Empty`, writable default map `/Game/Maps/Main`). Edit `/Game/Maps/Main` directly or create your own map (updating Startup/Default Map and `MapsToCook`), and always verify `save_current_level()` returns `True` (read-only maps silently return `False`).
  - **C++ after VM restart:** After `room_stop` → `room_start`, verify custom C++ classes load (if they silently fall back to default Pawn/Camera, run `build_cpp` once).
  - **2nd `build_cpp` hang in the same VM:** If the editor freezes after a rebuild (frame counter stops advancing / `editor_status` stays `busy` for >3 min), restart the VM (`room_stop` → wait until stopped → `room_start`).
  - **Large environment packs:** Inspect/count/merge multi-part assets in Blender (`asset_prep`) or `hullyeah` before importing into UE to avoid multi-hour distance-field / Mesh Card builds.
  - Skip `list` when you know the toolset; call `describe` directly on `BlueprintToolsets.BlueprintToolset`, `EditorToolset.ActorToolset`, `EditorToolset.ObjectToolset`, `EditorToolset.LevelToolset`, `EditorToolset.AssetToolset`, `EditorToolset.EditorAppToolset`, or `ConsoleToolset.LogsToolset`.
  - **Do not use `BlueprintToolsets.BlueprintDslToolset.Write`** on UE 5.9 preview (upstream crash in `FBlueprintNodeTemplateCache`); use `BlueprintToolsets.BlueprintToolset` to mutate Blueprints, and `BlueprintDslToolset.Read` only to inspect.
  - **`PythonScriptingTools.execute_python`**: only the last expression value is returned (`print()` is not returned); top-level imports only; use `await asyncio.sleep` / `asyncio.create_subprocess_exec` instead of blocking `time.sleep` or `subprocess.run`.
  - **PIE & C++ build hygiene**: stop PIE (`StopPIE`) before importing or saving assets; `build_cpp` compiles with `-Werror` (warnings fail the build).
- **3D Assets (`forma` / `asset_prep`)**:
  - Write generated or converted meshes under `SourceAssets/` inside the project directory (never directly under `Content/`, which triggers modal auto-import dialogs), then import and save.
  - Verify engine-specific asset requirements *before* importing (e.g., UE Chaos Vehicle requires a skeletal mesh with wheel bones; physics props need clean colliders).
- **Unity 6 (`unity_consent`)**:
  - If `room_status` reports `unity.state == "needs_consent"`, ask the user explicitly before calling `unity_consent(accept: true)`.

## Load Only What the Task Needs

Keep this file compact (under 150 lines). Do not bulk-read docs or skills at startup—read only the row that matches the current task:

| Task | Read before acting |
|---|---|
| Starting a brand-new game from an idea | `docs/GAME.md`, `docs/TASKS.md`, and `docs/CHOOSING_AN_ENGINE.md` (if engine is undecided) |
| VM start/stop, stall recovery, offline edits, `view_link`, `github_sync` | `.agents/skills/unreal-cloud-workflow/SKILL.md` (or `.claude/skills/...`) |
| Headless / no-browser OAuth (Device Code & `refresh_token`) | `docs/AUTH_HEADLESS.md` |
| Unreal Engine 5.9 `editor_tools`, Blueprints, Python, C++ | `.agents/skills/unreal-engine-mcp/SKILL.md` |
| Free web assets (`web_assets`), `fab`, `forma`, or Blender prep (`asset_prep`) | `.agents/skills/asset-pipeline/SKILL.md` |
| Godot 4.7 or Unity 6 (BYOL) workflows | `.agents/skills/godot-and-unity/SKILL.md` |
| Game-feel / design review (e.g., `sakurai`), UE5 GAS/PCG, or external 3D MCPs/skills | `docs/skills-catalog.json` and `docs/ECOSYSTEM.md` |

## Working From Scratch (Genre-Agnostic)

Never force a creator's game into a fixed template or assume a specific genre (creators build driving games, puzzles, sims, strategy games, visual/architectural spaces, physics sandboxes, 2D arcades, character action, and anything else):
1. **Align & prep before booting a GPU (free):** Clarify what the creator wants to build (concept, camera/controls, art direction, engine—offer sensible defaults if they say "you pick"). Optionally capture a 1-page brief in `docs/GAME.md` and short milestones in `docs/TASKS.md`. Check engine/asset requirements for *this specific game* up front, shortlist only assets that fit the concept (`web_assets` / `fab`), and draft initial code/scripts before `room_start`.
2. **Stage a recognizable first slice early (~5–10 min after `room_start`):** Only call `room_start` once the user approves. Unless the user asked for a greybox, import/build the core setting and focal subject(s) that match the game's actual style, verify visually with `room_screenshot` (or `godot_editor shot`), and share a `view_link` early so the creator can see and steer the direction right away.
3. **Iterate in 10–15 min playable slices:** Build in short vertical slices tailored to the game's actual core loop—never run silently for 30–60 minutes. At each checkpoint, verify there are no unintended placeholders or broken saves, share a `view_link` or visual check, and report what works, what is still rough, and what needs human playtesting.
4. **Playtest, Web publish & clean stop:** Use `view_link` for mid-session checks. At playable milestones, proactively offer Web export + `web_publish` (`https://play.unrealcloud.ai/<id>/`, playable after `room_stop`). Save all modified assets/scenes/levels (verify saves succeeded), and call `room_stop` when done or waiting on user feedback (once no viewer is active).

**Direct technical request or bringing your own assets?** Skip the kickoff ceremony completely—execute the user's instruction directly.

## Optional Skills & Global Install

Bundled skills live in `.agents/skills/` and `.claude/skills/` (`unreal-cloud-workflow`, `unreal-engine-mcp`, `asset-pipeline`, `godot-and-unity`). To use them from **any** folder (not just this repo), run `node scripts/install-global.mjs`. Delete any skill or doc you do not want; the MCP connection and `AGENTS.md` work independently.

### On-Demand External Skills (Curated & Consent-First)

Third-party skills (e.g., `sakurai`, `unreal-best-practices`, `unreal-gas`, `unreal-pcg-python`, `meshy-3d-generation`, `tripo-studio-mcp`) are **referenced, not bundled**, in `docs/skills-catalog.json`.
- **Never auto-install silently**, and never pull arbitrary skills outside `docs/skills-catalog.json`.
- When a cataloged skill matches the user's request, check `node scripts/install-skill.mjs --list` (offline), propose it with repo/license/install path, wait for explicit approval, then run `node scripts/install-skill.mjs <id>` and read the printed `SKILL.md`.
