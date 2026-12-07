# Changelog

All notable changes to **unreal-cloud-starter** are documented in this file.
The current starter version is also shown at the top of `AGENTS.md`.

## [2026-12-07.2] — Genre-Agnostic Workflow, Pitfalls, Headless Auth & Global Install

### Changed
- **Removed character-action bias across all docs and skills:** Rewrote `AGENTS.md`, `docs/GAME.md`, `docs/TASKS.md`, `docs/PROMPTS.md`, `START_HERE.md`, `README.md`, `README.ja.md`, and `asset-pipeline/SKILL.md` to be completely genre-agnostic. The starter no longer assumes a hero character, weapon, or enemies—creators can build driving/racing games, puzzles, sims, strategy games, physics sandboxes, 2D arcades, architectural spaces, character games, or anything else.
- **Concrete stall recovery (2–3 minute rule):** Added explicit timing thresholds and a step-by-step recovery ladder (`editor_status` → `room_screenshot` → logs → `editor_dialog` / `build_cpp` / room restart) in `AGENTS.md`, `unreal-cloud-workflow/SKILL.md`, and `unreal-engine-mcp/SKILL.md`, noting that `editor_dialog` can misflag normal windows (Message Log, Content Browser) as blocking.
- **Documented real-world pitfalls:**
  - Template maps (e.g., `Lvl_ThirdPerson.umap`) can be read-only on disk—always duplicate/save into your own writable map and verify `save_current_level()` returns `True`.
  - After `room_stop` → `room_start`, verify custom C++ classes load (run `build_cpp` once if they silently fall back to default Pawn/Camera).
  - Recovery steps if a 2nd `build_cpp` in the same VM hangs the editor.
  - Inspect/count/merge large multi-part environment packs in Blender (`asset_prep`) or `hullyeah` before importing into UE to avoid multi-hour distance-field / Mesh Card builds.
  - Brand-new projects return `gpu_no_save` on offline `file_write` until booted and stopped once (or while running).
  - Wait until `room_status` confirms a room is fully stopped before calling `room_start` again.
  - Verify genre/engine asset requirements up front (e.g., UE Chaos Vehicle requires a skeletal mesh with wheel bones).

### Added
- **`CHANGELOG.md`** and version header in `AGENTS.md` so users and agents can see what changed since they last pulled.
- **`docs/AUTH_HEADLESS.md`:** Step-by-step RFC 8628 Device Authorization flow and `refresh_token` rotation guide for SSH, containers, and other no-browser environments.
- **`scripts/install-global.mjs`:** Zero-dependency installer that copies the bundled skills to `~/.claude/skills/`, `~/.agents/skills/`, and `~/.gemini/skills/` and saves `AGENTS.md` to `~/.unreal-cloud-starter/AGENTS.md` so the starter works from any folder.

## [2026-12-07.1] — Offline 3D/Asset/Git Tools, Web Publish & Workflow Refinements

### Added
- Documented VM-free offline execution (omit `session_id`) for `forma`, `hullyeah`, `bonedry`, `jolteon`, `gltf_validate`, `asset_prep`, `web_assets`, `github_sync`, and `fab` read actions.
- Documented `idle_timeout_minutes` (5–60) on `room_start`.
- Documented Web export (`unreal_web_export`, `godot_export`, `unity_build`) and public playable URL publishing via `web_publish` (`https://play.unrealcloud.ai/<id>/`).
- Added curated opt-in external skills catalog (`docs/skills-catalog.json`) and user-level installer (`scripts/install-skill.mjs`).
- Added `web_assets`, `fab`, `hullyeah`, `bonedry`, `jolteon`, and `gltf_validate` documentation across `AGENTS.md` and `asset-pipeline/SKILL.md`.

## [2026-12-06] — Initial Public Starter

### Added
- Initial open-source starter template for Claude Code (`.mcp.json`), Codex CLI (`.codex/config.toml`), Cursor (`.cursor/mcp.json`), and Gemini CLI (`GEMINI.md`).
- Bundled modular skills (`unreal-cloud-workflow`, `unreal-engine-mcp`, `asset-pipeline`, `godot-and-unity`), onboarding docs (`START_HERE.md`, `docs/CHOOSING_AN_ENGINE.md`, `docs/GAME.md`, `docs/TASKS.md`, `docs/PROMPTS.md`), and CI verification (`scripts/verify.mjs`).
