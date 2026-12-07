# Milestone Tasks (Optional Vertical-Slice Checklist)

> *Optional template. Work through **one 10–15 minute playable slice at a time** (never run silently for 30–60 minutes): build → verify visually (`room_screenshot` / `room_record` or `godot_editor shot`) → share `view_link` → verify saves succeeded before moving on. Adapt the tasks below to fit whatever kind of game you are making, or delete this file if you prefer to work freeform.*

## Flexible First-Playable Checklist

- [ ] **Task 1 — Core Space & First Visual (~5–10 Min)**
  - Goal: Before booting a VM (free), verify engine/asset requirements for your game, shortlist matching assets (`web_assets` / `fab`) if needed, and draft initial code/scripts (note: brand-new projects need an initial cloud save before offline `file_write`). Right after `room_start`, open the starter writable map/scene (UE 5.9 starts on writable `/Game/Maps/Main`) or create your own, stage the core space, lighting/backdrop, and focal subject(s) so the scene already reflects your game's direction rather than an empty greybox.
  - Verify: `room_screenshot` (or `godot_editor shot`) confirms the scene matches the intended style, and share an early `view_link` to align on direction.
- [ ] **Task 2 — Core Controls, Camera & Responsiveness (~10–15 Min)**
  - Goal: Implement the primary camera and player input/movement/interaction that define your game (e.g., vehicle handling, puzzle piece selection, RTS camera, physics interaction, 2D controls, or character movement) so the core feel works cleanly.
  - Verify: `room_record` clip + short `view_link` playtest confirm controls, camera, and physics/states respond as expected.
- [ ] **Task 3 — Primary Mechanic & Tactile Feedback (~10–15 Min)**
  - Goal: Build the central mechanic with clear visual and audio feedback (VFX/UI cues, physics/motion response, and matching CC0 SFX from `web_assets` if helpful) so every action feels readable and responsive.
  - Verify: `room_record` + short `view_link` playtest confirm the mechanic reads clearly and feels good.
- [ ] **Task 4 — Rules, Objective & Loop (~10–15 Min)**
  - Goal: Add whatever gives the prototype structure—goals, timers, scoring, hazards, AI/opponents, progression, or sandbox tools—plus minimal HUD and a clean restart/reset flow.
  - Verify: `room_screenshot` / `room_record` + human playtest via `view_link` confirm the full loop works start to finish.
- [ ] **Task 5 — Custom Assets & Polish (Optional)**
  - Goal: Use `forma` (`preview: true`) / `hullyeah` / `bonedry` / `jolteon` / `asset_prep` for bespoke geometry, mesh cleanup, rigging, or combining large multi-part packs, and tune pacing/feel (optionally with an opt-in skill such as `sakurai`).
  - Verify: Screenshot / `jolteon` preview confirms scale, materials, collision, and lighting fit the scene.
- [ ] **Task 6 — Publish Playable Web Link (Optional), Save & Stop**
  - Goal: At a playable milestone you want to share or play later without keeping a VM running, export to the Web (`unreal_web_export` — ~5–15 min on first UE Wasm build — or `godot_export` / `unity_build`) and publish with `web_publish` (`https://play.unrealcloud.ai/<id>/`). Save all modified assets/scenes/levels (confirming `save_current_level()` returned `True`), optionally sync with `github_sync`, and call `room_stop` when done or waiting on feedback (after confirming via `room_status` that no one is actively playtesting).
  - Verify: If published, share the `https://play.unrealcloud.ai/<id>/` link; `room_status` confirms the VM is stopped.

## Every-Checkpoint Quality Gate (Check Every 10–15 Min)

Before showing a checkpoint to the user, verify:
- [ ] **Intentional visuals:** No unintended untextured greybox or leftover placeholder clutter remains in the playable area (unless greyboxing was requested).
- [ ] **Verified saves:** All modified maps/scenes/assets are saved to writable files (confirming `save_current_level()` returns `True` in UE) and confirmed saved.
- [ ] **Core interaction works:** The main controls, camera, and feedback loop for *this* game work cleanly without silent fallbacks or unhandled errors.
