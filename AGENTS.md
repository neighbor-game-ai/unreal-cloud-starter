# AGENTS.md — Unreal Cloud Workspace Guide

> Starter version: `2026-12-09.20` — see [CHANGELOG.md](./CHANGELOG.md) for what changed.

This workspace connects to **Unreal Cloud** (`https://mcp.unrealcloud.ai/mcp`) via MCP (Streamable HTTP + OAuth 2.1).

## Baseline Rules

1. **Check unified state first & stay MCP-first:** Call free read-only `projects_list` and `room_status` (returns unified `readiness` across auth/VM/Editor/Play/view_link in one call) first; never call `room_start` without user intent. Always control VMs, Editors, Play mode, and screen links directly via MCP—NEVER open the Unreal Cloud web console in a browser or ask the user to manually click "Start VM", "Open Editor", or "Play".
2. **Instant cloud playtesting (PC & smartphone):** When the user wants to play or playtest, call `playtest_start` (or `room_start` → `room_status(wait_until: "editor_ready")` → UE `StartPIE` / Godot `godot_editor(op: "play")` → `view_link`) and hand them the direct `view_link` URL—session links stay valid and reusable across PC & smartphone (up to 8 viewers) for the entire running VM lifetime, with built-in mobile virtual WASD Pad, virtual QWERTY keyboard, and PC 360° mouse lock (no extra mobile UI or Web export needed just to playtest).
3. **First-run flow without fixed molds (with advanced-user bypass):** Never impose a genre, camera, art style, option menu, or numbered task list. For brand-new games whose look/direction isn't locked yet, follow the free offline `guide(topic: "first-run")`: (a) align visually first (if you have image generation, show 1 single "in-action gameplay screen mockup" with camera, player/subject, interactive target, and only needed HUD—NOT a poster or movie still; otherwise vet real assets offline via `fab`/`web_assets` `preview: true`), (b) build **one focused scene** (UE 5.9 or Godot 4.7) with real assets, lighting, and materials, lock `scene_shot(save_bookmark: "main_cam")` (works natively on both UE & Godot), and confirm a real engine screenshot (`compare_previous: true`) before expanding, (c) verify live via `playtest_start`/`view_link`. When an advanced user gives direct technical instructions or resumes a specific task, skip this default and execute directly.
4. **Save, respect active viewers, and stop cleanly (with idle auto-stop safeguard):** Verify saves succeeded before `room_stop`, check `room_status` before interrupting an active human viewer, and stop the VM when GPU/VM work finishes or pauses for user input. (Closing the browser does NOT stop the VM immediately; Unreal Cloud auto-saves and stops idle VMs after inactivity—default 20 min, configurable 5–60 min via `idle_timeout_minutes`, internal GPU/CPU compute alone does not reset the timer—and sessions hard-stop at 3h max.)
5. **Non-interactive / unauthenticated fallback (T3 Code, SSH, fresh folders):** If `unreal-cloud` MCP tools are missing or unauthenticated and interactive `/mcp` login is unavailable, NEVER tell the user to open a separate terminal or run `/mcp`—fetch `https://mcp.unrealcloud.ai/guides/headless-auth` (public, no auth needed) and show a 1-click Device Code approval link in chat via `connect.mjs`.

## Canonical Guides (Single Source of Truth)

All detailed workflows, UE 5.9 & Godot 4.7 guides/pitfalls, scripting/parallel recipes, asset pipeline rules, Unity BYOL & Roblox Studio flows, Web publishing, engine comparisons, and headless OAuth steps live in **one place** on the Unreal Cloud MCP server—do not duplicate them into this repository.

Read only the topic matching your current task (free, instant, works offline without starting a VM):
- **MCP tool:** `guide(topic: "<id>")` or search with `guide(query: "<keyword>")` (English / Japanese)
- **MCP resource:** `unreal-cloud://guides/<id>`
- **Public HTTP (no auth needed — browser or `curl`):** `https://mcp.unrealcloud.ai/guides/<id>` (append `.md` for raw Markdown)

| Situation | Topic (`guide(topic: ...)`) | Public URL |
|---|---|---|
| Guide directory | `index` | `https://mcp.unrealcloud.ai/guides` |
| First-run new-game flow (gameplay mockup alignment → ready-to-use environments/characters/animations map → 1 focused scene in UE 5.9 / Godot 4.7 → real engine check, advanced-user bypass, idle auto-stop) | `first-run` | `https://mcp.unrealcloud.ai/guides/first-run` |
| VM lifecycle, disconnect/idle auto-stop, 3h cap, long renders, live working disk vs 5 GB saves, visual-first craft (no molds), offline prep (`files_list`/`file_write`), 2–3 min stall recovery, GitHub LFS (`init_ue`/`init_godot`) | `workflow` | `https://mcp.unrealcloud.ai/guides/workflow` |
| Cloud playtesting on PC & smartphone (`playtest_start`, `view_link`, UE StartPIE & Godot F5 Play, built-in mobile Pad/Keyboard, no browser console) | `playtest` | `https://mcp.unrealcloud.ai/guides/playtest` |
| Game feel, tactile feedback & Before/After polish (responsiveness, easing/springs, hitstop/impact, camera, world VFX, reactive UI, audio, comfort toggles; UE/Godot/Unity/Roblox + `scene_shot`/`room_record`/`playtest_start`) | `game-feel` | `https://mcp.unrealcloud.ai/guides/game-feel` |
| 1-VM parallel headless UE 5.9 workers (`editor_workers`), OFPA merge, GUI toggle | `ue-parallel` | `https://mcp.unrealcloud.ai/guides/ue-parallel` |
| UE 5.9 pitfalls (read-only maps, C++ reload after restart, rebuild freeze, heavy packs) | `ue-pitfalls` | `https://mcp.unrealcloud.ai/guides/ue-pitfalls` |
| UE 5.9 fast toolsets, `scene_shot` in-camera lookdev & bookmarks, Blueprints, `editor_python`, C++ (`-Werror`) | `ue-scripting` | `https://mcp.unrealcloud.ai/guides/ue-scripting` |
| UE 5.9 video & cinematic rendering (`ue_render`, Movie Render Queue, Lumen/HWRT, Path Tracer, 4K, EXR, `-RenderOffScreen` CLI, Blender 5.2.4 VSE H.264 MP4) | `ue-render` | `https://mcp.unrealcloud.ai/guides/ue-render` |
| `web_assets` (KayKit / Polygonal Mind / Open Source Avatars / OpenGameArt / Poly Haven / ambientCG v3 / Openverse) & `fab` (`preview: true` + offline staging + `.mhpkg` + `unreal-engine` manifests + selective ZIP Range extraction), `sculta` (formerly `forma`), `hullyeah`, `bonedry`, `jolteon`, Blender `asset_prep` | `assets` | `https://mcp.unrealcloud.ai/guides/assets` |
| Blender 5.2.4 headless 3D modeling (`asset_prep` with chunked inline Cycles `preview: true` 4-view quad sheet, `preview_paths`, quantitative `audit: true` incl. `unpacked_images`), modular `parts.json` + critic loop, 5.2.4 API traps, Cycles PBR baking & single-mesh engine export | `blender` | `https://mcp.unrealcloud.ai/guides/blender` |
| MetaHuman Creator (`metahuman` opt-in), Fab `.mhpkg` packages, built-in presets & procedural workflows (PCG / Houdini) | `metahuman` | `https://mcp.unrealcloud.ai/guides/metahuman` |
| Character animation: Pre-staged opt-in Game Animation Sample (`gasp` — 500+ anims, Motion Matching, traversal/parkour, deduplicated saves), Quaternius UAL 1/2 (CC0 via `web_assets`), Paragon 5,300+ (Fab selective ZIP), safe batched/headless retargeting & stall recovery (`editor_status` `active_python`/`recent_assets`), GitHub parkour licenses, MetaHuman retargeting, Mixamo BYO, Blender 5.2.4 keyframe→FBX & Cascadeur BYO | `animation` | `https://mcp.unrealcloud.ai/guides/animation` |
| Godot 4.7 complete guide (offline `.gd`/`.tscn`/`.tres`, preserve `[editor_plugins]` `uc_editor_bridge`, `godot_editor` + `owner = root`, native `scene_shot` 2D/3D lookdev & `mode: "play"`, dedicated 8-vCPU `llvmpipe` & mobile WASD input tips, `res://WebAssets/`, `Skeleton3D`, WebGL2 `gl_compatibility` & `godot_export`) | `godot` | `https://mcp.unrealcloud.ai/guides/godot` |
| Unity 6 BYOL (`unity_consent`, `unity_retry`, `unity_mcp`, `unity_build`) & legacy Godot quick pointer → `godot` | `godot-unity` | `https://mcp.unrealcloud.ai/guides/godot-unity` |
| Roblox Studio (BYO Roblox account via Studio first-party OAuth / Quick Sign-in, why AI agents never store/type Roblox passwords & no legacy `auth.roblox.com` cookie auth, optional Console opt-in encrypted login persistence with auto-save + same-region affinity — default cleared on stop, 30-day TTL, 1-click forget, strictly outside project saves/Git/MCP; built-in Studio MCP `roblox_studio` incl. `open_cloud_invoke`, persistent `Documents/Roblox Projects/`, offline `.rbxlx`/`.luau` edits, Linux Wine/DXVK compatibility disclosure) | `roblox` | `https://mcp.unrealcloud.ai/guides/roblox` |
| Web export (`unreal_web_export` with `texture_formats: "bc" \| "astc" \| "both"`, `orientation`, `cook_dirs`, MCP startup/runtime logs / `godot_export` with `gl_compatibility`, `enable_mobile_vram`, `save_first`, COOP/COEP / `unity_build`) & `web_publish` (`action: "check"` + automatic UE & Godot mobile/cook checks on `play.unrealcloud.ai`) | `web-publish` | `https://mcp.unrealcloud.ai/guides/web-publish` |
| Non-interactive / T3 Code / Headless / SSH OAuth (`connect.mjs` Device Code, auto-refreshing user-scope MCP bridge & `refresh_token`) | `headless-auth` | `https://mcp.unrealcloud.ai/guides/headless-auth` |
| Choosing an engine & cloud VM hardware specs (UE 5.9 / Godot 4.7 / Unity 6 / Roblox Studio: GPU/VRAM, vCPU, RAM, multi-seat A16 specs incl. up to 4 isolated Roblox seats / 14 GiB per-seat RAM cap, concurrency & 3h session limits) | `engines` | `https://mcp.unrealcloud.ai/guides/engines` |
| Sending detailed AI agent usage feedback & bug reports (`send_feedback`, consent-first; `user_goal`, `usage_workflow`, `friction_points`, `outcome` + auto-captured code-free/PII-free session usage snapshot) | `feedback` | `https://mcp.unrealcloud.ai/guides/feedback` |

## Automatic Updates & Optional Workspace Files

- **Live MCP updates (always current):** Unreal Cloud updates its MCP tools, server instructions, and canonical guides continuously on the server (with live `list_changed` notifications for open sessions and live `ETag` revalidation). Always trust live `guide(...)` output over any older local file.
- **Auto-updating local skills & AGENTS.md:** `node scripts/install-global.mjs` (or standalone `curl -fsSL https://mcp.unrealcloud.ai/starter/sync.mjs -o ~/.unreal-cloud-starter/sync.mjs && node ~/.unreal-cloud-starter/sync.mjs --install-hooks`) installs the thin skill triggers and registers a fast, non-blocking `SessionStart` sync hook (Claude Code, Cursor, Gemini CLI) that automatically checks `https://mcp.unrealcloud.ai/starter/manifest.json` via `ETag` and refreshes managed skills & `AGENTS.md`. Run `node ~/.unreal-cloud-starter/sync.mjs` (or `--status`) anytime in any client (including Codex CLI) to refresh immediately.
- **Optional local scratchpads:** `docs/GAME.md`, `docs/TASKS.md`, `docs/PROMPTS.md` (use or delete freely). Delete any skill or doc you do not want; the MCP connection and `AGENTS.md` work independently.

### On-Demand External Skills (Curated & Consent-First)

Third-party skills (e.g., `sakurai`, `unreal-best-practices`, `unreal-gas`, `unreal-pcg-python`, `meshy-3d-generation`, `tripo-studio-mcp`) are **referenced, not bundled**, in `docs/skills-catalog.json` (see `docs/ECOSYSTEM.md`).
- **Never auto-install silently**, and never pull arbitrary skills outside `docs/skills-catalog.json`.
- When a cataloged skill matches the user's request, check `node scripts/install-skill.mjs --list` (offline), propose it with repo/license/install path, wait for explicit approval, then run `node scripts/install-skill.mjs <id>` and read the printed `SKILL.md`.
