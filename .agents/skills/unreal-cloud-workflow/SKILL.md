---
name: unreal-cloud-workflow
description: Manage Unreal Cloud rooms, projects, offline text edits, browser view links, and optional GitHub LFS sync safely without wasting GPU billing. Use when connecting to Unreal Cloud, checking projects or room status, starting or stopping a cloud VM, editing files while stopped, or syncing a project with GitHub.
---

# Unreal Cloud Workflow

Follow this sequence to keep GPU costs low and prevent lost work.

## 1. Always Check State Before Starting a VM

Call non-billing tools first:
- `projects_list` — inspect project slots (`id`, `engine`, `hasSave`, `savedAt`, `bytes`).
- `room_status` (without `session_id`) — check whether a room is already running.

Do **not** call `room_start` until the user confirms they want GPU work.

## 2. Offline Text Editing (Free)

When only inspecting or editing source/config text files (`.cpp`, `.h`, `.cs`, `.gd`, `.ini`, `.uproject`, `project.godot`, etc.), stay stopped and use:
- `files_list(prefix?, project_id?, engine?)`
- `file_read(path, project_id?, engine?)` → returns text and `sha256`
- `file_write(path, text, base_sha256?, project_id?, engine?)` → queues edits to apply on next `room_start`

## 3. Starting and Working in a Room

- Call `room_start(engine?, project_id?)` (`unreal`, `godot`, or `unity`; check [app.unrealcloud.ai](https://app.unrealcloud.ai/) for current hourly rates).
- Startup takes ~3–5 minutes; poll `room_status(session_id)` until `running`.
- If a room is already active, `room_start` reuses it (`reused: true`) and returns its `session_id`.
- To let the user inspect or playtest in their browser (desktop or phone), call `view_link(session_id)` (10-minute single-viewer link; pass `takeover: true` to replace an existing viewer). Aim for a playable checkpoint every **10–15 minutes** rather than running silently for 30–60 minutes.
- **Do not interrupt an active human playtester:** Before restarting PIE, running `build_cpp`, or passing `takeover: true` on `view_link`, check `room_status` for an active viewer / recent input and wait or ask first.
- Use `room_screenshot(session_id)` for visual verification, `room_record(session_id, ...)` to capture short 0.5–5s clips of animations/VFX/motion, and `room_input(session_id, actions)` only when UI input is needed.

## 4. Saving and Stopping

1. Save all modified levels, scenes, and assets inside the engine **before** stopping—unsaved in-memory edits are lost on `room_stop`.
2. Call `room_stop(session_id)` as soon as GPU work is done to halt billing and trigger cloud snapshot save.

## 5. Optional GitHub Sync (`github_sync`)

GitHub is optional (Unreal Cloud auto-saves every project to cloud storage up to 5 GB). When a project is linked to GitHub in `https://app.unrealcloud.ai/`:
- Check bindings offline with `github_sync(action: "config", project_id?)`.
- Inside a running room, use `status`, `init_ue`, `clone`, `pull`, `commit`, `push`, or `log`.
- Large Git LFS transfers (>45s, up to multi-GB) automatically continue in the background (`in_progress: true`, `job_id`). Poll `github_sync(action: "job_status", session_id, job_id)` until `in_progress: false`.
