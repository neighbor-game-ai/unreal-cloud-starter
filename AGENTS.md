# AGENTS.md — Unreal Cloud Workspace Guide

> Live MCP version: `2026-12-10.9+8032f086` (guides `v2026-12-10.9`) — synced from `https://mcp.unrealcloud.ai/starter/manifest.json`.

This workspace connects to **Unreal Cloud** (`https://mcp.unrealcloud.ai/mcp`) via MCP (Streamable HTTP + OAuth 2.1).

## Baseline Rules

1. **Check unified state first & stay MCP-first:** Call free read-only `projects_list` and `room_status` (returns unified `readiness` across auth/VM/Editor/Play/view_link in one call) first; never call `room_start` without user intent. Always control VMs, Editors, Play mode, and screen links directly via MCP—NEVER open the Unreal Cloud web console in a browser or ask the user to manually click "Start VM", "Open Editor", or "Play".
2. **Instant cloud playtesting (PC & smartphone):** When the user wants to play or playtest, call `playtest_start` (or `room_start` → `room_status(wait_until: "editor_ready")` → UE `StartPIE` / Godot `godot_editor(op: "play")` → `view_link`) and hand them the direct `view_link` URL—session links stay valid and reusable across PC & smartphone (up to 8 viewers) for the entire running VM lifetime, with built-in mobile virtual WASD Pad, virtual QWERTY keyboard, and PC 360° mouse lock (no extra mobile UI or Web export needed just to playtest).
3. **First-run flow without fixed molds (with advanced-user bypass):** Never impose a genre, camera, art style, option menu, or numbered task list. For brand-new games whose look/direction isn't locked yet, follow the free offline `guide(topic: "first-run")`: (a) align visually first (if you have image generation, show 1 single "in-action gameplay screen mockup" with camera, player/subject, interactive target, and only needed HUD—NOT a poster or movie still; otherwise vet real assets offline via `fab`/`web_assets` `preview: true`), (b) build **one focused scene** (UE 5.9 or Godot 4.7) with real assets, lighting, and materials, lock `scene_shot(save_bookmark: "main_cam")` (works natively on both UE & Godot), and confirm a real engine screenshot (`compare_previous: true`) before expanding, (c) verify live via `playtest_start`/`view_link`. When an advanced user gives direct technical instructions or resumes a specific task, skip this default and execute directly.
4. **Save, respect active viewers, and stop cleanly (with idle auto-stop safeguard):** Verify saves succeeded before `room_stop`, check `room_status` before interrupting an active human viewer, and stop the VM when GPU/VM work finishes or pauses for user input. (Closing the browser does NOT stop the VM immediately; Unreal Cloud auto-saves and stops idle VMs after inactivity—default 20 min, configurable 5–60 min via `idle_timeout_minutes`, internal GPU/CPU compute alone does not reset the timer—and sessions hard-stop at 3h max.)
5. **Non-interactive / unauthenticated fallback (T3 Code, SSH, fresh folders):** If `unreal-cloud` MCP tools are missing or unauthenticated and interactive `/mcp` login is unavailable, NEVER tell the user to open a separate terminal or run `/mcp`—fetch `https://mcp.unrealcloud.ai/guides/headless-auth` (public, no auth needed) and show a 1-click Device Code approval link in chat via `connect.mjs`.
6. **Proactive autonomous parallelism (don't wait to be asked):** Whenever work splits into 2+ independent non-overlapping streams (distinct maps/places, Blueprints/systems, UI, props, Luau modules, tests, or offline asset prep), proactively parallelize on your own without asking the user for worker counts or permission—batch offline tools concurrently across all engines, and inside UE 5.9 or Roblox Studio use `editor_workers(action: "run_parallel")` for 1-call auto-spawn/execute/merge/cleanup or `editor_workers(action: "start")` + `worker_id` for subagents (2–4 workers alongside GUI; up to 6 with `stop_gui: true` only when `viewer.human_active` is `false`; zero Roblox re-login; stay single-instance for small/single-file edits or edits targeting the exact same `.rbxlx` / non-OFPA `.umap`; always merge before `build_cpp` or `room_stop`).

## Canonical Guides (Single Source of Truth)

All detailed workflows, UE 5.9 & Godot 4.7 guides/pitfalls, scripting/parallel recipes, asset pipeline rules, Unity BYOL, Roblox Studio & UEFN flows, Web publishing, engine comparisons, and headless OAuth steps live in **one place** on the Unreal Cloud MCP server—never duplicate them locally.

Read only the topic matching your current task (free, instant, works offline without starting a VM):
- **MCP tool:** `guide(topic: "<id>")` or search with `guide(query: "<keyword>")` (English / Japanese)
- **MCP resource:** `unreal-cloud://guides/<id>`
- **Public HTTP (no auth needed — browser or `curl`):** `https://mcp.unrealcloud.ai/guides/<id>` (append `.md` for raw Markdown)

| Topic | MCP Call (`guide(topic: ...)`) | Public URL |
|---|---|---|
| Guide directory | `index` | `https://mcp.unrealcloud.ai/guides` |
| First-Run Game Creation Flow (Gameplay Mockup -> One Focused Scene -> Real Engine Check) | `first-run` | `https://mcp.unrealcloud.ai/guides/first-run` |
| Room Lifecycle, Disconnect/Idle Auto-Stop, Long Renders, Storage, Visual-First Craft & Stall Recovery | `workflow` | `https://mcp.unrealcloud.ai/guides/workflow` |
| Cloud Playtesting (PC & Smartphone) & MCP-First Control | `playtest` | `https://mcp.unrealcloud.ai/guides/playtest` |
| Game Feel, Tactile Feedback & Before/After Polish | `game-feel` | `https://mcp.unrealcloud.ai/guides/game-feel` |
| Autonomous 1-VM Parallel Workers (editor_workers: UE 5.9 & Roblox Studio) & GUI Toggle | `ue-parallel` | `https://mcp.unrealcloud.ai/guides/ue-parallel` |
| Unreal Engine 5.9 Known Pitfalls & Fixes | `ue-pitfalls` | `https://mcp.unrealcloud.ai/guides/ue-pitfalls` |
| UE 5.9 Blueprints, Editor Python, Fast Toolsets, C++ & Visual Verification | `ue-scripting` | `https://mcp.unrealcloud.ai/guides/ue-scripting` |
| UE 5.9 Video & Cinematic Rendering (Movie Render Queue, Lumen, Path Tracer, 4K, EXR & MP4) | `ue-render` | `https://mcp.unrealcloud.ai/guides/ue-render` |
| 3D Assets, Textures, Audio & Pre-Processing (web_assets, fab, sculta, Blender) | `assets` | `https://mcp.unrealcloud.ai/guides/assets` |
| Blender 5.2.4 Headless 3D Modeling, Visual Preview, Audit & PBR Baking (asset_prep) | `blender` | `https://mcp.unrealcloud.ai/guides/blender` |
| MetaHuman Creator, Fab .mhpkg Packages & Procedural Workflows (PCG / Houdini) | `metahuman` | `https://mcp.unrealcloud.ai/guides/metahuman` |
| Character Animation: Game Animation Sample, Quaternius UAL 1/2 (CC0), Paragon 5,300+ (Fab), MetaHuman, Mixamo, Blender, Cascadeur & GitHub Parkour | `animation` | `https://mcp.unrealcloud.ai/guides/animation` |
| Godot 4.7 Complete Guide (Offline Text Edits, godot_editor, scene_shot, Assets, Pitfalls & Web Export) | `godot` | `https://mcp.unrealcloud.ai/guides/godot` |
| Unity 6 (BYOL) & Godot 4.7 Quick Reference | `godot-unity` | `https://mcp.unrealcloud.ai/guides/godot-unity` |
| Roblox Studio (BYO Account, Auto-Enabled Studio MCP, Parallel Headless Workers & Compatibility) | `roblox` | `https://mcp.unrealcloud.ai/guides/roblox` |
| UEFN / Unreal Editor for Fortnite (BYO Epic Account, Built-In UEFN MCP, Verse & Compatibility) | `uefn` | `https://mcp.unrealcloud.ai/guides/uefn` |
| Web Export & Public Playable Links (web_publish) | `web-publish` | `https://mcp.unrealcloud.ai/guides/web-publish` |
| Non-Interactive / T3 Code / Headless / SSH OAuth (Device Code, connect.mjs & refresh_token) | `headless-auth` | `https://mcp.unrealcloud.ai/guides/headless-auth` |
| Choosing an Engine, Cloud VM Hardware Specs & Optional Starter Repository | `engines` | `https://mcp.unrealcloud.ai/guides/engines` |
| Sending Detailed AI Agent Feedback & Usage Reports (send_feedback) | `feedback` | `https://mcp.unrealcloud.ai/guides/feedback` |
| VM Desktop Computer Use (Observe -> Ground -> Act -> Verify) | `computer-use` | `https://mcp.unrealcloud.ai/guides/computer-use` |

## Automatic Updates

- **Live MCP updates:** Unreal Cloud updates its tools, instructions, and guides continuously on the server (including live `list_changed` notifications for open sessions). Always trust the live MCP `guide(...)` output over any older local copy.
- **Local skills & AGENTS.md auto-sync:** Global installs (`node scripts/install-global.mjs` or `~/.unreal-cloud-starter/sync.mjs --install-hooks`) register a fast, non-blocking `SessionStart` sync hook (Claude Code, Cursor, Gemini CLI) that checks `https://mcp.unrealcloud.ai/starter/manifest.json` via `ETag` and refreshes managed skills & `AGENTS.md` automatically. Run `node ~/.unreal-cloud-starter/sync.mjs` (or `--status`) anytime in any client (including Codex CLI) to refresh immediately.
- **Optional starter repository:** https://github.com/neighbor-game-ai/unreal-cloud-starter (use or delete local scratchpads/skills freely; the MCP connection works independently).
