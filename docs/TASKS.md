# Milestone Tasks (Optional Vertical-Slice Checklist)

> *Optional template. Work through **one task at a time**: build → verify visually (`room_screenshot` / `room_record` or `godot_editor shot`) → playtest via `view_link` → save before moving to the next step. Delete this file if you do not need it.*

## First Playable Checklist (Visual-First)

- [ ] **Task 1 — Look & Feel First ("Wow" Scene in ~5–10 Min)**
  - Goal: Before booting a VM (free), shortlist 3–5 matching CC0 assets with `web_assets(action: "search")` (HDRI sky, PBR ground/wall materials, a real hero character from `kaykit`/`opengameart` or planned for `bonedry`, and 2–3 landmark props; plus `fab(action: "status")` on UE 5.9). Right after `room_start`, batch-import them and stage a cohesive lit scene—not empty grey walls.
  - Verify: `room_screenshot` (or `godot_editor shot`) shows a real-looking lit world with your character and props in frame, and share a `view_link` early so you can explore it in your browser.
- [ ] **Task 2 — Player Movement, Camera & Motion**
  - Goal: Wire up responsive controls and camera from `docs/GAME.md` on your real character (using imported animations or procedural animations from `bonedry`).
  - Verify: `room_record` clip confirms smooth character motion + short playtest via `view_link` confirms responsive controls.
- [ ] **Task 3 — Core Mechanic, Goal & SFX**
  - Goal: Add the single core interaction (e.g., collect, combat, jump puzzle, timer), a clear win/lose condition, and matching CC0 audio from `web_assets` (`openverse`).
  - Verify: Screenshot / `room_record` + short human playtest via `view_link` confirms win/lose triggers cleanly.
- [ ] **Task 4 — Custom Hero Props & Polish**
  - Goal: Generate bespoke hero props with `forma` (`preview: true`), optimize/rig as needed (`hullyeah` / `bonedry` / `jolteon` / `asset_prep`), and tune game feel (optionally with an opt-in skill such as `sakurai`).
  - Verify: Screenshot confirms scale, orientation, and lighting look right.
- [ ] **Task 5 — Save & Stop**
  - Goal: Save all modified assets/scenes/levels, optionally sync with `github_sync`, and call `room_stop`.
  - Verify: `room_status` confirms the VM is stopped.
