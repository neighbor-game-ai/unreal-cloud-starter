---
name: unreal-cloud-workflow
description: Manage Unreal Cloud rooms, projects, VM desktop Computer Use (computer_use with grid/zoom/window focus/pixel diff & CAPTCHA/2FA/auth safety guardrails), cloud playtesting (playtest_start / view_link on PC & smartphone without touching a browser console), offline text edits, stall recovery, public Web publishing (web_publish), non-interactive/T3 Code/headless OAuth (connect.mjs Device Code & user-scope MCP bridge), optional GitHub LFS sync, and sending AI feedback (send_feedback) safely without wasting GPU billing. Use when connecting to Unreal Cloud, authenticating in non-interactive sessions, checking projects or room status, starting/stopping a VM, operating VM desktop UI/dialogs, preparing a playtest, recovering from stalls, editing files while stopped, publishing a playable Web build, syncing GitHub, or sending feedback/bug reports.
---

# Unreal Cloud Workflow

All Unreal Cloud guides are maintained in one place on the Unreal Cloud MCP server so they never drift or go stale. Before acting, load the relevant canonical guide (free, instant, offline — no VM required):

- **First-run new-game flow (gameplay screen mockup → ready-to-use models/animations/environments map → 1 focused scene → real engine check, advanced-user bypass):** call `guide(topic: "first-run")` or read `unreal-cloud://guides/first-run` ([web / raw](https://mcp.unrealcloud.ai/guides/first-run))
- **Room lifecycle, disconnect/idle auto-stop, 3h cap, long renders, visual-first craft, offline prep, stall recovery & GitHub sync:** call `guide(topic: "workflow")` or read `unreal-cloud://guides/workflow` ([web / raw](https://mcp.unrealcloud.ai/guides/workflow))
- **VM desktop Computer Use (`computer_use`, grid/zoom/window focus/pixel diff & CAPTCHA/2FA/auth safety guardrails):** call `guide(topic: "computer-use")` or read `unreal-cloud://guides/computer-use` ([web / raw](https://mcp.unrealcloud.ai/guides/computer-use))
- **Cloud playtesting on PC & smartphone (`playtest_start`, `view_link`, UE StartPIE & Godot F5 Play, MCP-first):** call `guide(topic: "playtest")` or read `unreal-cloud://guides/playtest` ([web / raw](https://mcp.unrealcloud.ai/guides/playtest))
- **Web export & public playable URLs (`web_publish`):** call `guide(topic: "web-publish")` or read `unreal-cloud://guides/web-publish` ([web / raw](https://mcp.unrealcloud.ai/guides/web-publish))
- **Non-interactive / T3 Code / Headless / SSH OAuth (`connect.mjs` Device Code, auto-refreshing user-scope MCP bridge & `refresh_token`):** call `guide(topic: "headless-auth")` or read `unreal-cloud://guides/headless-auth` ([web / raw](https://mcp.unrealcloud.ai/guides/headless-auth))
- **Choosing an engine & cloud VM hardware specs (UE 5.9 / Godot 4.7 / Unity 6 / Roblox Studio):** call `guide(topic: "engines")` or read `unreal-cloud://guides/engines` ([web / raw](https://mcp.unrealcloud.ai/guides/engines))
- **Sending detailed usage feedback & bug reports (`send_feedback`):** call `guide(topic: "feedback")` or read `unreal-cloud://guides/feedback` ([web / raw](https://mcp.unrealcloud.ai/guides/feedback))

You can also search across all topics with `guide(query: "<keyword>")` (English or Japanese).
