---
name: unreal-cloud-workflow
description: Manage Unreal Cloud rooms, projects, offline text edits, browser view links, public Web publishing (web_publish), and optional GitHub LFS sync safely without wasting GPU billing. Use when connecting to Unreal Cloud, checking projects or room status, starting or stopping a cloud VM, editing files while stopped, publishing a playable Web build, or syncing a project with GitHub.
---

# Unreal Cloud Workflow

Follow this sequence to keep GPU costs low and prevent lost work.

## 1. Always Check State Before Starting a VM

Call non-billing tools first:
- `projects_list` — inspect project slots (`id`, `engine`, `hasSave`, `savedAt`, `bytes`).
- `room_status` (without `session_id`) — check whether a room is already running.

Do **not** call `room_start` until the user confirms they want GPU work.

## 2. Write Before Booting (Free Offline Staging)

Writing plans, C++, Python, GDScript, C#, or config files does **not** need a running GPU. Before calling `room_start`—or when entering a heavy code-writing / refactor phase—stay stopped and stage files offline for free:
- `files_list(prefix?, project_id?, engine?)`
- `file_read(path, project_id?, engine?)` → returns text and `sha256`
- `file_write(path, text, base_sha256?, project_id?, engine?)` → queues edits to apply automatically on next `room_start`
- `web_assets` (`sources` / `search` / `describe`) and `fab` (`status` / `search` / `details` / `library`) → shortlist assets before booting

Batch as much planning and code drafting as possible before `room_start` so the running VM spends its time on builds, imports, and visual verification rather than idle thinking.

## 3. Starting and Working in a Room

- Call `room_start(engine?, project_id?)` (`unreal`, `godot`, or `unity`; check [app.unrealcloud.ai](https://app.unrealcloud.ai/) for current hourly rates).
- Startup takes ~3–5 minutes; poll `room_status(session_id)` until `running`.
- **Don't thrash on short gaps:** Because booting takes ~3–5 minutes, do **not** stop the room during brief (<5 min) pauses between active tool calls. Instead, batch edits and builds cleanly while it is up, and stop only at natural pauses or when waiting on the user.
- **Fail fast on stalls:** If an import or tool call times out, immediately check `editor_status` / `editor_dialog` to dismiss blocking dialogs or recover (e.g., restart a hung editor or skip a problematic asset) rather than burning 10–15 minutes retrying or waiting silently.
- If a room is already active, `room_start` reuses it (`reused: true`) and returns its `session_id`.
- To let the user inspect or playtest in their browser (desktop or phone), call `view_link(session_id)` (configurable `ttl_minutes` 1–1440, default 10; `action: "status"` checks current viewers without issuing a new link; pass `takeover: true` to replace an existing viewer). Aim for a playable checkpoint every **10–15 minutes** rather than running silently for 30–60 minutes.
- **Do not interrupt an active human playtester:** Before restarting PIE, running `build_cpp`, stopping a room, or passing `takeover: true` on `view_link`, check `room_status` for an active viewer / recent input and wait or ask first.
- Use `room_screenshot(session_id)` for visual verification, `room_record(session_id, ...)` to capture short 0.5–5s clips of animations/VFX/motion, and `room_input(session_id, actions)` only when UI input is needed.

## 4. Saving and Stopping

1. Save all modified levels, scenes, and assets inside the engine **before** stopping—unsaved in-memory edits are lost on `room_stop`.
2. Call `room_stop(session_id)` as soon as GPU work is done to halt billing and trigger cloud snapshot save.
3. **Stop while waiting on the user:** When you pause to ask design questions, wait for feedback, or wait for the next instruction—and `room_status` confirms no human is actively playtesting via `view_link`—save and call `room_stop` instead of leaving the VM idling.

## 5. Publishing a Playable Web Link (`web_publish`)

Use **`view_link`** for quick mid-iteration checks, and use **Web export + `web_publish`** when you reach a playable milestone, want to hand the game to someone else, or want to play later without keeping a VM running. Many users do not know this exists—proactively suggest it at playable milestones.

1. **Export inside the running room:**
   - **Unreal Engine 5.9:** `unreal_web_export(session_id, action: "start", wait_until: "done", wait_sec: 50)` (poll `action: "status"` with `wait_until: "done"` until `state == "ok"`). The first Wasm/WebGPU build takes ~5–15 minutes, so save it for milestones rather than rapid mid-edit checks.
   - **Godot 4.7:** `godot_export(session_id, project?)`
   - **Unity 6:** `unity_build(session_id)` and poll `build_status(session_id, wait_until: "done")`
2. **Publish to a public URL:** Call `web_publish(session_id, title?, publish_id?)` (auto-detects Unreal `~/Web/out/Wasm`, Godot `~/Web`, or Unity `~/WebGL`). Pass an existing `publish_id` to update the same URL in place.
3. **Share & stop the VM:** Share the returned `https://play.unrealcloud.ai/<id>/` link, save your project, and call `room_stop(session_id)`—anyone with the URL can keep playing in their browser even after the room is stopped.
4. **Manage published links (works even when stopped):** Use `web_publish(action: "list")` to inspect published URLs or `web_publish(action: "delete", publish_id)` to unpublish.

## 6. Optional GitHub Sync (`github_sync`)

GitHub is optional (Unreal Cloud auto-saves every project to cloud storage up to 5 GB). When a project is linked to GitHub in `https://app.unrealcloud.ai/`:
- Check bindings offline with `github_sync(action: "config", project_id?)`.
- Inside a running room, use `status`, `init_ue`, `clone`, `pull`, `commit`, `push`, or `log`.
- Large Git LFS transfers (>45s, up to multi-GB) automatically continue in the background (`in_progress: true`, `job_id`). Poll `github_sync(action: "job_status", session_id, job_id)` until `in_progress: false`.
