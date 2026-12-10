---
name: unreal-engine-mcp
description: Control Unreal Engine 5.9 inside an Unreal Cloud room via editor_tools, scene_shot in-camera lookdev, ue_render (Movie Render Queue/Lumen/Path Tracer/MP4), Blueprint toolsets, Editor Python, C++ builds, and autonomous 1-VM parallel headless workers (editor_workers run_parallel/start + worker_id). Use when creating or editing levels, actors, Blueprints, materials, Python scripts, C++ code, lookdev shots, cinematic video renders, or multi-part parallel tasks in an Unreal Engine room.
---

# Unreal Engine 5.9 MCP

All Unreal Engine 5.9 pitfalls, scripting rules, and parallel worker recipes are maintained in one place on the Unreal Cloud MCP server so they never drift or go stale. Before acting, load the relevant canonical guide (free, instant, offline — no VM required):

- **Known UE 5.9 pitfalls (read-only maps, C++ reload, rebuild freeze, heavy packs):** call `guide(topic: "ue-pitfalls")` or read `unreal-cloud://guides/ue-pitfalls` ([web / raw](https://mcp.unrealcloud.ai/guides/ue-pitfalls))
- **Fast toolsets, `scene_shot` in-camera lookdev & bookmarks, Blueprints, Editor Python, C++ (`-Werror`):** call `guide(topic: "ue-scripting")` or read `unreal-cloud://guides/ue-scripting` ([web / raw](https://mcp.unrealcloud.ai/guides/ue-scripting))
- **Video & cinematic rendering (`ue_render`, Movie Render Queue, Lumen/HWRT, Path Tracer, 4K, EXR, Blender VSE MP4):** call `guide(topic: "ue-render")` or read `unreal-cloud://guides/ue-render` ([web / raw](https://mcp.unrealcloud.ai/guides/ue-render))
- **Autonomous 1-VM parallel headless workers (`editor_workers` `run_parallel` / `start` + `worker_id`), OFPA merge & GUI toggle:** call `guide(topic: "ue-parallel")` or read `unreal-cloud://guides/ue-parallel` ([web / raw](https://mcp.unrealcloud.ai/guides/ue-parallel))
- **MetaHuman Creator, Fab `.mhpkg` packages & procedural workflows (PCG / Houdini):** call `guide(topic: "metahuman")` or read `unreal-cloud://guides/metahuman` ([web / raw](https://mcp.unrealcloud.ai/guides/metahuman))
- **Character animation: Pre-staged opt-in Game Animation Sample (`gasp`, Motion Matching & traversal), Quaternius UAL 1/2 (CC0), Paragon 5,300+ (Fab), GitHub parkour licenses, Mixamo BYO, Blender 5.2.4 keyframe->FBX & Cascadeur:** call `guide(topic: "animation")` or read `unreal-cloud://guides/animation` ([web / raw](https://mcp.unrealcloud.ai/guides/animation))
- **WebAssembly/WebGPU export & `web_publish`:** call `guide(topic: "web-publish")` or read `unreal-cloud://guides/web-publish` ([web / raw](https://mcp.unrealcloud.ai/guides/web-publish))

You can also search across all topics with `guide(query: "<keyword>")` (English or Japanese).
