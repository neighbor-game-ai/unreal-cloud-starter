---
name: asset-pipeline
description: Search and visually vet free CC0 web assets (web_assets: KayKit, Polygonal Mind, Open Source Avatars, OpenGameArt, Poly Haven, ambientCG v3, Openverse, or direct HTTPS URLs) and Fab/Megascans (fab with preview: true and offline staging), track background import_jobs, generate procedural 3D props (sculta), rig/animate (bonedry), optimize/preview (hullyeah, jolteon, gltf_validate), and convert/merge meshes in headless Blender 5.2.4 (asset_prep). Use when sourcing 3D models, 2D textures/sprites, PBR materials, HDRIs, or audio, creating or rigging meshes, pre-processing large packs, or converting GLB/FBX/OBJ.
---

# Cloud Asset Pipeline

All asset sourcing, `SourceAssets/` rules, `web_assets`, `fab`, `import_jobs`, `sculta`, `hullyeah`, `bonedry`, `jolteon`, `gltf_validate`, and Blender `asset_prep` recipes are maintained in one place on the Unreal Cloud MCP server so they never drift or go stale. Before acting, load the canonical guide (free, instant, offline — no VM required):

- **Asset pipeline guide:** call `guide(topic: "assets")` or read `unreal-cloud://guides/assets` ([web / raw](https://mcp.unrealcloud.ai/guides/assets))
- **Blender 5.2.4 headless 3D modeling, visual preview/audit & Cycles PBR baking (`asset_prep`):** call `guide(topic: "blender")` or read `unreal-cloud://guides/blender` ([web / raw](https://mcp.unrealcloud.ai/guides/blender))
- **MetaHuman Creator, Fab `.mhpkg` & procedural workflows (PCG / Houdini):** call `guide(topic: "metahuman")` or read `unreal-cloud://guides/metahuman` ([web / raw](https://mcp.unrealcloud.ai/guides/metahuman))
- **Character animation: Pre-staged opt-in Game Animation Sample (`gasp`), Quaternius UAL 1/2 (CC0 via `web_assets`), Paragon 5,300+ (Fab selective ZIP), Mixamo BYO, Blender 5.2.4 & Cascadeur:** call `guide(topic: "animation")` or read `unreal-cloud://guides/animation` ([web / raw](https://mcp.unrealcloud.ai/guides/animation))
- **UE 5.9 heavy-pack / distance-field pitfalls (if targeting UE):** call `guide(topic: "ue-pitfalls")` or read `unreal-cloud://guides/ue-pitfalls` ([web / raw](https://mcp.unrealcloud.ai/guides/ue-pitfalls))
- **Godot 4.7 asset & `Skeleton3D` pipeline (`res://WebAssets/`, `.gdignore`, `rescan`):** call `guide(topic: "godot")` or read `unreal-cloud://guides/godot` ([web / raw](https://mcp.unrealcloud.ai/guides/godot))

You can also search across all topics with `guide(query: "<keyword>")` (English or Japanese).
