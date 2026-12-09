---
name: godot-engine
description: Build, lookdev, playtest, and Web-export Godot 4.7 games on Unreal Cloud via offline .gd/.tscn/.tres editing (files_list/file_read/file_write), godot_editor, native scene_shot lookdev, web_assets (res://WebAssets/), sculta/Blender asset_prep, playtest_start (auto F5 Play), github_sync(init_godot), and godot_export + web_publish. Use when creating or editing Godot 4.7 projects, scenes, GDScript, shaders, Skeleton3D animations, or WebGL2 exports (Godot / ゴドー / GDScript / tscn / ノード / シーン).
---

# Godot 4.7 on Unreal Cloud

All Godot 4.7 workflows, `godot_editor` ops & `owner = root` recipes, native `scene_shot` lookdev, dedicated CPU VM (`llvmpipe`) & mobile WASD input tips, CC0/Blender/Skeleton3D asset rules, WebGL2 `gl_compatibility` / mobile VRAM pitfalls, and `godot_export` steps are maintained in one place on the Unreal Cloud MCP server so they never drift or go stale. Before acting, load the relevant canonical guide (free, instant, offline — no VM required):

- **Godot 4.7 complete guide (offline `.gd`/`.tscn`, `godot_editor`, `scene_shot`, `llvmpipe`, WASD input, assets, pitfalls, `godot_export`):** call `guide(topic: "godot")` or read `unreal-cloud://guides/godot` ([web / raw](https://mcp.unrealcloud.ai/guides/godot))
- **First-run new-game flow (visual alignment -> 1 focused scene -> real engine check, advanced-user bypass):** call `guide(topic: "first-run")` or read `unreal-cloud://guides/first-run` ([web / raw](https://mcp.unrealcloud.ai/guides/first-run))
- **Game feel, tactile polish & Before/After (`scene_shot(mode: "play")`, `create_tween`, `CPUParticles`):** call `guide(topic: "game-feel")` or read `unreal-cloud://guides/game-feel` ([web / raw](https://mcp.unrealcloud.ai/guides/game-feel))
- **Cloud playtesting on PC & smartphone (`playtest_start`, `view_link`, auto F5 Play / F8 Stop):** call `guide(topic: "playtest")` or read `unreal-cloud://guides/playtest` ([web / raw](https://mcp.unrealcloud.ai/guides/playtest))
- **WebGL2 export (`godot_export`) & public playable URLs (`web_publish`):** call `guide(topic: "web-publish")` or read `unreal-cloud://guides/web-publish` ([web / raw](https://mcp.unrealcloud.ai/guides/web-publish))
- **CC0 `web_assets`, `sculta`, `hullyeah`, `bonedry` & Blender 5.2.4 `asset_prep`:** call `guide(topic: "assets")` or `guide(topic: "blender")` ([web / raw](https://mcp.unrealcloud.ai/guides/assets))

You can also search across all topics with `guide(query: "<keyword>")` (English or Japanese).
