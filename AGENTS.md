# AGENTS.md — Unreal Cloud Workspace Guide

This workspace connects to **Unreal Cloud** (`https://mcp.unrealcloud.ai/mcp`) via MCP (Streamable HTTP + OAuth 2.1).
Unreal Cloud runs Unreal Engine 5.9, Godot 4.7, and Unity 6 on cloud GPUs—each room includes Blender 5.2.4, `forma`, `hullyeah`, `bonedry`, `jolteon`, `gltf_validate`, `web_assets` (free live CC0 web asset search & import), `fab` (Fab/Megascans when connected), and Git LFS out of the box.

## Core Rules (Always Follow)

1. **Never auto-start a VM without user intent.**
   - On first connect or when inspecting state, call non-billing tools first: `projects_list` and `room_status`.
   - Only call `room_start` when the user asks for work that requires a running engine/GPU.
   - If a room is already active, `room_start` attaches to it (`reused: true`) instead of launching a duplicate.
2. **Always save before stopping, and stop when done or waiting on the user.**
   - Only saved assets/scenes/levels persist across `room_stop`.
   - Call `room_stop` when GPU work finishes **and** whenever you are waiting on the user's reply, feedback, or design decision (unless a human is actively playtesting via `view_link`—check `room_status` first).
   - Do **not** stop/restart during short (<5 min) gaps while actively iterating—startup takes ~3–5 min, so batch work cleanly instead of thrashing.
3. **Build & prep before booting (use free offline tools without a GPU VM).**
   - Omit `session_id` (optionally pass `project_id` and `engine`) to run **`files_list`, `file_read`, `file_write`, `forma`, `hullyeah`, `bonedry`, `jolteon`, `gltf_validate`, `asset_prep` (Blender 5.2.4), `web_assets` (`sources`/`search`/`describe`/`import`), `github_sync` (`config`/`status`/`init_ue`/`clone`/`pull`/`commit`/`push`/`log`), and `fab` (`status`/`search`/`details`/`library`)** while the VM is stopped—outputs save directly to project cloud storage and appear automatically on the next `room_start`.
   - Draft plans, write initial C++ / Python / GDScript / C# / config files, generate/condition/rig/preview 3D meshes, download CC0 assets into `SourceAssets/`, and sync Git **before calling `room_start`** (and pass `idle_timeout_minutes` 5–60 on `room_start` to avoid idle waste).
4. **Fail fast on stalls and do not interrupt an active human playtester.**
   - If an import or tool call times out, immediately inspect `editor_status` / `editor_dialog` to clear dialogs or recover instead of waiting silently on a hung editor.
   - Before restarting PIE, running `build_cpp`, stopping a room, or taking over `view_link`, check `room_status` for an active viewer and wait or ask first.
5. **Never ask the user to paste tokens or edit MCP files manually** if OAuth 2.1 browser authorization handles it.

## MCP Tool Map

| Area | Tools | Notes |
|---|---|---|
| Projects | `projects_list`, `project_create` | Isolated cloud saves (up to 5 GB each, max 20 projects). |
| Room lifecycle | `room_start`, `room_status`, `room_stop`, `view_link`, `room_screenshot`, `room_record`, `room_input` | Startup takes ~3–5 min. `room_start` supports `idle_timeout_minutes` (5–60, default 20). `view_link` creates a browser stream (`ttl_minutes` 1–1440, default 10; `action: "status"` checks viewers). `room_record` captures 0.5–5s clips. |
| Web export & publish | `unreal_web_export`, `godot_export`, `unity_build`, `web_publish` | Export to Web and publish a public playable URL (`https://play.unrealcloud.ai/<id>/`) that works even after `room_stop` (no ongoing VM needed for playtesting). First UE Wasm export takes ~5–15 min, so use at milestones (not mid-iteration checks). |
| Files (offline/online) | `files_list`, `file_read`, `file_write` | UTF-8 text files; pass `base_sha256` for safe updates. |
| Unreal Engine 5.9 | `editor_tools`, `editor_status`, `editor_dialog`, `editor_python`, `blueprint_set_defaults`, `build_cpp`, `build_status` | 1,800+ typed Editor tools (`list` → `describe` → `call`), non-blocking status/dialog handling, flat Python shortcut, atomic BP defaults. |
| Web Assets & Fab | `web_assets`, `fab` | Free offline search & download (`kaykit`, `opengameart`, `polyhaven`, `ambientcg`, `openverse`; EN/JA queries) + direct HTTPS URL import (omit `session_id` to download into `SourceAssets/` without a VM). `fab` searches/installs Fab & Megascans into `/Game/Fab/` when `fab(action: "status")` is ready. |
| 3D Asset Prep (offline/online) | `forma`, `hullyeah`, `bonedry`, `jolteon`, `gltf_validate`, `asset_prep` | All work without a GPU VM when `session_id` is omitted (save directly to project cloud storage): `forma` (CAD/mesh), `hullyeah` (decimate/UV/LOD/collision), `bonedry` (rig/anim), `jolteon` (PBR PNG preview), `gltf_validate` (glTF 2.0 check), `asset_prep` (Blender 5.2.4 `bpy`). |
| Godot 4.7 | `godot_editor`, `godot_export` | Scene tree, GDScript `run`, viewport `shot`, Web export. |
| Unity 6 (BYOL) | `unity_mcp`, `unity_consent`, `unity_retry`, `unity_build`, `build_status` | User signs in with their own Unity ID first (`unity.state == "editor_open"`). |
| GitHub (offline/online) | `github_sync` | Optional per-project Git + Git LFS sync. Works without a GPU VM when `session_id` is omitted (or inside a running room for multi-GB background transfers). |

## Critical Engine Quirks

- **Unreal Engine 5.9 (`editor_tools`)**:
  - Skip `list` when you already know the toolset; call `describe` directly on `BlueprintToolsets.BlueprintToolset`, `EditorToolset.ActorToolset`, `EditorToolset.ObjectToolset`, `EditorToolset.LevelToolset`, `EditorToolset.AssetToolset`, `EditorToolset.EditorAppToolset`, or `ConsoleToolset.LogsToolset`.
  - **Do not use `BlueprintToolsets.BlueprintDslToolset.Write`** on UE 5.9 preview (known upstream crash in `FBlueprintNodeTemplateCache`); use `BlueprintToolsets.BlueprintToolset` (`Create`, `AddEvent`, `AddCallFunctionNode`, `ConnectPins`, `CompileBlueprint`) to mutate Blueprints, and `BlueprintDslToolset.Read` only to inspect.
  - **`PythonScriptingTools.execute_python`**: only the last expression value is returned (`print()` is not returned); top-level imports only; use `await asyncio.sleep` / `asyncio.create_subprocess_exec` instead of blocking `time.sleep` or `subprocess.run`.
  - **PIE & C++ build hygiene**: stop PIE (`StopPIE`) before importing or saving assets (UE blocks asset saves during PIE); `build_cpp` compiles with `-Werror` (warnings fail the build), so batch C++ edits offline and check for warnings before building.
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

When the user asks to "make me a game" or starts a new prototype without supplying their own assets, **build a visual-first "wow" scene before spending time on deep mechanics** so the user sees a real world—not grey walls and a default mannequin—within the first 5–10 minutes after boot, and check in with a playable slice every **10–15 minutes** (never run silently for 30–60 minutes):
1. **Plan, shortlist assets, and draft code before booting a GPU (free):** Ask 3–4 short questions (genre, feel, art style, engine—offer a default so "you pick" works). Write a 1-page brief in `docs/GAME.md` and break milestones into `docs/TASKS.md`. While the VM is still stopped, use `web_assets(action: "search")` (and always check `fab(action: "status")` on UE 5.9) to shortlist 3–5 cohesive assets: an HDRI sky, 1–2 PBR ground/surface materials, a real hero character with animations (`kaykit` / `opengameart`, or plan to rig/animate with `bonedry`), and 2–3 landmark props/weapons. Prefer ready-made 3D assets over boxy primitive `forma` stand-ins for characters, weapons, and recognizable props. Queue any initial C++, Python, GDScript, or C# files via `file_write` before starting the room so you don't burn GPU time writing first drafts.
2. **Stage a "wow" first impression right after `room_start` (~5–10 min):** Only call `room_start` once the user approves the plan. Immediately batch-import the shortlisted assets (`web_assets(action: "import")` / `fab`), dress the initial scene (sky/atmosphere, PBR ground, landmark props, hero character in frame), verify visually with `room_screenshot` (or `godot_editor shot`), and give the user a `view_link` early so they can explore a real-looking world before you iterate on mechanics.
3. **Layer gameplay in 10–15 min vertical slices (Look → Motion → Action Feel → Enemies/Mission):**
   - **Motion states first:** Responsive controls plus complete animation states (idle, walk/run, **jump/airborne**, and aim/action stance—including upper-body pose blending when acting while moving).
   - **Core action feel next:** Align projectiles/effects to the actual weapon muzzle or hand socket (not just screen center), and add readable tracers/arcs, muzzle or hit flash, recoil, and SFX (`openverse`) instead of thin debug beams.
   - **Enemies & mission loop after feel works:** Add targets/enemies, clear win/lose objective, and restart flow.
   - **Checkpoint quality gate (every 10–15 min):** Before sharing each `view_link`, verify no untextured grey walls, default mannequins/boxy stand-ins, or missing animation states remain, and report what passed, what is still rough, and what needs human playtesting.
4. **Human playtest, Web publish & clean stop:** Use `view_link` for quick mid-session playtesting. At a playable milestone—or when the user wants to share the game or play later without keeping a VM running—proactively offer to export to the Web (`unreal_web_export` / `godot_export` / `unity_build`) and publish a public URL (`https://play.unrealcloud.ai/<id>/`) via `web_publish` (note: first UE Wasm export takes ~5–15 min, so save it for milestones rather than quick checks). Save all modified assets/scenes/levels, and call `room_stop` when the session ends—or whenever you pause to wait for user feedback/decisions (once no viewer is actively playing).

**Direct technical request or bringing your own assets?** Skip the kickoff ceremony and visual-first asset search completely—execute the user's instruction directly.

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
