---
name: unreal-cloud-workflow
description: Manage Unreal Cloud rooms, projects, offline text edits, stall recovery, browser view links, public Web publishing (web_publish), headless auth, and optional GitHub LFS sync safely without wasting GPU billing. Use when connecting to Unreal Cloud, checking projects or room status, starting or stopping a cloud VM, recovering from stalls, editing files while stopped, publishing a playable Web build, or syncing a project with GitHub.
---

# Unreal Cloud Workflow

Follow this sequence to keep GPU costs low, recover fast from stalls, and prevent lost work.

## 1. Always Check State Before Starting a VM

Call non-billing tools first:
- `projects_list` — inspect project slots (`id`, `engine`, `hasSave`, `savedAt`, `bytes`).
- `room_status` (without `session_id`) — check whether a room is already running.

Do **not** call `room_start` until the user confirms they want GPU work.
If you are connecting from a headless/SSH environment without a local browser redirect, see `docs/AUTH_HEADLESS.md` for RFC 8628 Device Code authorization and `refresh_token` renewal.

## 2. Write & Prep Before Booting (Free Offline Staging)

Writing plans, C++, Python, GDScript, C#, or config files—and preparing 3D assets—does **not** need a running GPU. Before calling `room_start` (or during a heavy code-writing phase), stay stopped and run offline tools by omitting `session_id`:
- `files_list(prefix?, project_id?, engine?)`
- `file_read(path, project_id?, engine?)` → returns text and `sha256`
- `file_write(path, text, base_sha256?, project_id?, engine?)` → queues edits to apply automatically on next `room_start`
- `web_assets` (`sources` / `search` / `describe` / `import`), `fab` (`status` / `search` / `details` / `library`), `forma`, `hullyeah`, `bonedry`, `jolteon`, `gltf_validate`, `asset_prep` → search, download, and prep assets into `SourceAssets/` before booting

**Brand-new project caveat (`gpu_no_save`):** A newly created project has no cloud save snapshot until it has been booted and stopped once (or is currently running). If `file_write` / `files_list` returns `gpu_no_save` on a brand-new project (`hasSave: false`), either draft files locally first or start the room once to initialize the save.

## 3. Starting, Working, and Restarting a Room

- Call `room_start(engine?, project_id?, idle_timeout_minutes?)` (`unreal`, `godot`, or `unity`; `idle_timeout_minutes` 5–60, default 20; check [app.unrealcloud.ai](https://app.unrealcloud.ai/) for current rates).
- Startup takes ~3–5 minutes; poll `room_status(session_id)` until `running`.
- **Wait for `room_stop` to finish before restarting:** Calling `room_start` immediately after `room_stop` can attach to the still-stopping VM. Always poll `room_status` until the room is fully stopped before calling `room_start` again.
- **Don't thrash on short gaps:** Because booting takes ~3–5 minutes, do **not** stop the room during brief (<5 min) pauses between active tool calls. Batch edits and builds cleanly while it is up, and stop at natural pauses or when waiting on the user.
- If a room is already active, `room_start` reuses it (`reused: true`) and returns its `session_id`.
- To let the user inspect or playtest in their browser (desktop or phone), call `view_link(session_id)` (`ttl_minutes` 1–1440, default 10; `action: "status"` checks viewers without issuing a new link; pass `takeover: true` to replace an existing viewer). Aim for a playable checkpoint every **10–15 minutes** rather than running silently for 30–60 minutes.
- **Do not interrupt an active human playtester:** Before restarting PIE, running `build_cpp`, stopping a room, or passing `takeover: true` on `view_link`, check `room_status` for an active viewer / recent input and wait or ask first.
- Use `room_screenshot(session_id)` for visual verification, `room_record(session_id, ...)` to capture short 0.5–5s clips, and `room_input(session_id, actions)` only when UI input is needed.

## 4. Fail Fast on Stalls (2–3 Minute Playbook)

Never wait silently for 10–20 minutes on a hung import, build, or `busy` / `slow task` state. If there is **no visible progress for 2–3 minutes**:
1. **Check status + screenshot together:** Call `editor_status(session_id)` AND `room_screenshot(session_id)`. Note that `editor_dialog` can occasionally report normal windows (Message Log, Content Browser, splash screen) as `dialog_blocking`—visually confirm via screenshot before assuming a real modal dialog is blocking.
2. **Check whether progress is actually moving:** Inspect `build_status` / `room_status` or recent editor logs (`ConsoleToolset.LogsToolset.GetLogEntries` if responsive). If the log frame counter has stopped advancing for >2–3 minutes while `editor_status` stays `busy` or `editor_mcp_responsive: false`, treat the editor as hung.
3. **Recover cleanly:**
   - Real modal dialog open → `editor_dialog(action: "dismiss")` (or click the button via `room_input` if `dismiss` times out).
   - Hung import or frozen editor → trigger `build_cpp` (which cleanly restarts the editor) if appropriate, or save what you can and restart the VM (`room_stop` → wait until `room_status` confirms stopped → `room_start`).
   - Do not blindly retry the same heavy asset import—pre-inspect/decimate/merge it in Blender (`asset_prep`) or `hullyeah` first, or skip it.

## 5. Saving and Stopping

1. Save all modified levels, scenes, and assets inside the engine **before** stopping—unsaved in-memory edits are lost on `room_stop`. **Verify that saves succeeded** (in UE, confirm `save_current_level()` returned `True`—read-only maps return `False` silently).
2. Call `room_stop(session_id)` as soon as GPU work is done to halt billing and trigger cloud snapshot save.
3. **Stop while waiting on the user:** When you pause to ask design questions, wait for feedback, or wait for the next instruction—and `room_status` confirms no human is actively playtesting via `view_link`—save and call `room_stop` instead of leaving the VM idling.

## 6. Publishing a Playable Web Link (`web_publish`)

Use **`view_link`** for quick mid-iteration checks, and use **Web export + `web_publish`** when you reach a playable milestone, want to hand the game to someone else, or want to play later without keeping a VM running. Proactively suggest it at playable milestones.

1. **Export inside the running room:**
   - **Unreal Engine 5.9:** `unreal_web_export(session_id, action: "start", wait_until: "done", wait_sec: 50)` (poll `action: "status"` with `wait_until: "done"` until `state == "ok"`). The first Wasm/WebGPU build takes ~5–15 minutes, so save it for milestones rather than rapid mid-edit checks.
   - **Godot 4.7:** `godot_export(session_id, project?)`
   - **Unity 6:** `unity_build(session_id)` and poll `build_status(session_id, wait_until: "done")`
2. **Publish to a public URL:** Call `web_publish(session_id, title?, publish_id?)` (auto-detects Unreal `~/Web/out/Wasm`, Godot `~/Web`, or Unity `~/WebGL`). Pass an existing `publish_id` to update the same URL in place.
3. **Share & stop the VM:** Share the returned `https://play.unrealcloud.ai/<id>/` link, save your project, and call `room_stop(session_id)`—anyone with the URL can keep playing in their browser even after the room is stopped.
4. **Manage published links (works even when stopped):** Use `web_publish(action: "list")` to inspect published URLs or `web_publish(action: "delete", publish_id)` to unpublish.

## 7. Optional GitHub Sync (`github_sync`)

GitHub is optional (Unreal Cloud auto-saves every project to cloud storage up to 5 GB). When a project is linked to GitHub in `https://app.unrealcloud.ai/`:
- Check bindings and sync offline with `github_sync(action: "config" | "status" | "init_ue" | "clone" | "pull" | "commit" | "push" | "log", project_id?)` (omit `session_id`).
- Inside a running room, large Git LFS transfers (>45s, up to multi-GB) automatically continue in the background (`in_progress: true`, `job_id`). Poll `github_sync(action: "job_status", session_id, job_id)` until `in_progress: false`.
