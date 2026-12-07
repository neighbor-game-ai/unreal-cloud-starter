# Milestone Tasks (Optional Vertical-Slice Checklist)

> *Optional template. Work through **one task at a time**: build → verify visually (`room_screenshot` or `godot_editor shot`) → playtest via `view_link` → save before moving to the next step. Delete this file if you do not need it.*

## First Playable Checklist

- [ ] **Task 1 — Project & Empty Scene**
  - Goal: Create/open the cloud project, verify engine startup, set up basic lighting and camera/player start.
  - Verify: Screenshot shows lit scene with no startup errors.
- [ ] **Task 2 — Player Movement & Controls**
  - Goal: Implement core player movement/input from `docs/GAME.md`.
  - Verify: Playtest via `view_link` confirms responsive controls.
- [ ] **Task 3 — Core Mechanic & Goal**
  - Goal: Add the single core interaction (e.g., collect, shoot, jump puzzle, timer) and a clear win/lose condition.
  - Verify: Screenshot + short human playtest via `view_link` confirms win/lose triggers cleanly.
- [ ] **Task 4 — Props, Materials & Polish**
  - Goal: Pull 1–3 matching CC0 models, PBR materials, HDRIs, or SFX with `web_assets`, or generate bespoke props with `forma` (`preview: true`) / `asset_prep` from `SourceAssets/`, and place them in the level.
  - Verify: Screenshot confirms scale, orientation, and lighting look right.
- [ ] **Task 5 — Save & Stop**
  - Goal: Save all modified assets/scenes/levels, optionally sync with `github_sync`, and call `room_stop`.
  - Verify: `room_status` confirms the VM is stopped.
