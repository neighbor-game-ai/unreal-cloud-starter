---
name: roblox-studio
description: Work with Roblox Studio BYO-account rooms in Unreal Cloud via roblox_studio (status/quick_signin/launch/mcp_list/mcp_call, incl. AI-displayed Quick Sign-in QR code, auto-enabled Studio MCP, built-in rbx-* skills, http_get & open_cloud_invoke), 1-VM parallel headless Roblox Studio workers (editor_workers + worker_id), default-ON Console-managed encrypted login persistence (opt-out / 1-click forget), Script Sync vs Studio MCP guidance, persistent Documents/Roblox Projects/ saves, offline .rbxlx/.luau edits, and Blender/Sculta/web_assets 3D Importer pipelines. Use when creating or editing Roblox experiences or Luau scripts (Roblox / ロブロックス / Luau / rbxlx / roblox_studio / Open Cloud / Script Sync / QR / 並列).
---

# Roblox Studio (BYO Account) on Unreal Cloud

All Roblox Studio workflows (AI-driven Quick Sign-in QR code display via `roblox_studio(action: "quick_signin")`, zero-popup Firefox OAuth, automatic default-ON Studio MCP `roblox_studio` incl. built-in `rbx-*` skills, `http_get` & `open_cloud_invoke`, 1-VM parallel headless Roblox Studio workers via `editor_workers` + `worker_id`, why Studio Quick connect / `roblox-studio-agent-plugin` / Script Sync are not needed by default, curated opt-in Roblox skills, BYO account first-party OAuth, default-ON encrypted login persistence, 4-seat shared NVIDIA A16 isolation, persistent `Documents/Roblox Projects/`, offline `.rbxlx`/`.luau` edits, and Linux Wine/DXVK compatibility disclosure) are maintained in one place on the Unreal Cloud MCP server so they never drift or go stale. Before acting, load the canonical guide (free, instant, offline — no VM required):

- **Roblox Studio guide (Quick Sign-in QR, zero-popup OAuth, auto-enabled Studio MCP + built-in `rbx-*` skills + `open_cloud_invoke`, 1-VM parallel headless workers, Script Sync vs MCP & curated opt-in Roblox skills, BYO account & default-ON encrypted login persistence, Luau/.rbxlx):** call `guide(topic: "roblox")` or read `unreal-cloud://guides/roblox` ([web / raw](https://mcp.unrealcloud.ai/guides/roblox))
- **Game feel, tactile polish & Before/After (`TweenService`, `room_record`, `playtest_start`):** call `guide(topic: "game-feel")` or read `unreal-cloud://guides/game-feel` ([web / raw](https://mcp.unrealcloud.ai/guides/game-feel))
- **Live cloud playtesting & browser sign-in stream (`playtest_start`, `view_link`):** call `guide(topic: "playtest")` or read `unreal-cloud://guides/playtest` ([web / raw](https://mcp.unrealcloud.ai/guides/playtest))
- **3D Importer assets: CC0 `web_assets`, `sculta`, `hullyeah`, `bonedry` & Blender 5.2.4 `asset_prep`:** call `guide(topic: "assets")` or `guide(topic: "blender")` ([web / raw](https://mcp.unrealcloud.ai/guides/assets))
- **Cloud VM hardware specs (4-seat shared NVIDIA A16, 14 GiB per-seat RAM cap) & engine comparison:** call `guide(topic: "engines")` or read `unreal-cloud://guides/engines` ([web / raw](https://mcp.unrealcloud.ai/guides/engines))

You can also search across all topics with `guide(query: "<keyword>")` (English or Japanese).
