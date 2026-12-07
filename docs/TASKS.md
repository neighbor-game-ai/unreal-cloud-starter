# Milestone Tasks (Optional Vertical-Slice Checklist)

> *Optional template. Work through **one 10–15 minute playable slice at a time** (never run silently for 30–60 minutes): build → run the checkpoint quality gate → verify visually (`room_screenshot` / `room_record` or `godot_editor shot`) → share `view_link` → save before moving to the next step. Delete this file if you do not need it.*

## First Playable Checklist (Look → Motion → Action Feel → Enemies & Mission)

- [ ] **Task 1 — Look & Atmosphere First ("Wow" Scene in ~5–10 Min)**
  - Goal: Before booting a VM (free), shortlist 3–5 matching assets with `web_assets(action: "search")`, check `fab(action: "status")` on UE 5.9 (HDRI sky, PBR ground/wall materials, a real hero character from `kaykit`/`opengameart` or planned for `bonedry`, and 2–3 landmark props/weapons), **and stage any initial C++, Python, GDScript, or C# files via `file_write`** so you don't burn GPU time writing first drafts. Prefer ready-made meshes over primitive `forma` stand-ins. Right after `room_start`, batch-import in small groups (2–3 IDs, `1k`) and stage a cohesive lit scene—not empty grey walls.
  - Verify: `room_screenshot` (or `godot_editor shot`) shows a real-looking lit world with your character and props in frame, and share a `view_link` early so you can explore it in your browser.
- [ ] **Task 2 — Movement & Full Motion States (~10–15 Min)**
  - Goal: Wire responsive controls, camera, and complete locomotion states on your real character (idle, walk/run, **jump/airborne/fall**, and aim/action stance—including upper-body pose blending when the player can act while moving). Use imported animations or procedural animations from `bonedry`.
  - Verify: `room_record` clip + short `view_link` playtest confirm smooth transitions across every state (no frozen mid-air pose, no lowered weapon while acting on the run).
- [ ] **Task 3 — Core Action Feel & Feedback (~10–15 Min)**
  - Goal: Build the primary player action (shoot, swing, throw, interact) with tactile feel: spawn/align projectiles or effects from the actual weapon muzzle or hand socket (not just screen center), use readable traveling tracers/arcs, muzzle/impact flash or particles, recoil/hitstop, and matching CC0 SFX from `web_assets` (`openverse`)—avoid flat debug-line beams.
  - Verify: `room_record` + short `view_link` playtest confirm the core action looks, sounds, and feels satisfying.
- [ ] **Task 4 — Enemies, Challenge & Mission Loop (~10–15 Min)**
  - Goal: Add enemies, targets, or obstacles, plus a clear win/lose objective, minimal HUD feedback, and a clean restart loop.
  - Verify: `room_screenshot` / `room_record` + human playtest via `view_link` confirm the full loop triggers cleanly start to finish.
- [ ] **Task 5 — Custom Hero Props & Polish (Optional)**
  - Goal: Use `forma` (`preview: true`) / `hullyeah` / `bonedry` / `jolteon` / `asset_prep` only for bespoke architectural or custom props not available in `web_assets`/`fab` (avoid raw box/cylinder weapons with neon strips), and tune game feel (optionally with an opt-in skill such as `sakurai`).
  - Verify: Screenshot / `jolteon` preview confirms scale, materials, and lighting fit the scene.
- [ ] **Task 6 — Publish Playable Web Link (Optional), Save & Stop**
  - Goal: When wrapping up a playable milestone you want to share or play later without keeping a VM running, export to the Web (`unreal_web_export` — ~5–15 min on first UE Wasm build — or `godot_export` / `unity_build`) and publish with `web_publish` to get a public URL (`https://play.unrealcloud.ai/<id>/`) that keeps working after `room_stop`. Save all modified assets/scenes/levels, optionally sync with `github_sync`, and call `room_stop` when done—or whenever pausing to wait for user feedback/decisions (after confirming via `room_status` that no one is actively playtesting).
  - Verify: If published, share the `https://play.unrealcloud.ai/<id>/` link; `room_status` confirms the VM is stopped.

## Every-Checkpoint Quality Gate (Check Every 10–15 Min)

Before showing a checkpoint to the user, verify:
- [ ] **No leftover greybox:** No untextured grey walls or placeholder boxes remain in the playable area.
- [ ] **No cheap stand-ins:** No default mannequin or boxy primitive `forma` stand-ins remain where real assets belong.
- [ ] **No missing motion or misaligned effects:** Idle, move, jump/airborne, and action/aim states all animate, and projectiles/effects originate cleanly from the weapon or hand.
