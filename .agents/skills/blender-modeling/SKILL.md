---
name: blender-modeling
description: Create, visually preview, quantitatively audit, Cycles-bake, and export custom 3D props, architecture, vehicles, or cleaned/rigged meshes in headless Blender 5.2.4 via asset_prep (free offline without a GPU VM, or CUDA-accelerated in a running room). Use when modeling custom 3D assets in Blender/Python (bmesh, parts.json, modular scripts), inspecting inline 4-view quad renders (preview: true / preview_paths), checking cm bounds, floating part gaps in mm, and unpacked images (audit: true), baking procedural shaders to PBR textures for UE/Godot/Unity/Roblox Studio/UEFN, or cleaning/rigging external 3D generator meshes (ブレンダー / モデリング / ベイク / 3Dモデル作成).
---

# Blender 5.2.4 Headless 3D Modeling (`asset_prep`)

All verified Blender 5.2.4 modeling rules, `parts.json` numbers-first modular workflow, `asset_prep(preview: true, audit: true)` visual/measurement & critic loop, Blender 5.2.4 API gotchas, Cycles PBR baking recipes, and UE/Godot/Unity/Roblox Studio export steps are maintained in one place on the Unreal Cloud MCP server so they never drift or go stale. Before acting, load the canonical guide (free, instant, offline — no VM required):

- **Blender 5.2.4 modeling, preview/audit & PBR baking guide:** call `guide(topic: "blender")` or read `unreal-cloud://guides/blender` ([web / raw](https://mcp.unrealcloud.ai/guides/blender))
- **Blender 5.2.4 Slotted Actions animation -> FBX & rigging guide:** call `guide(topic: "animation")` or read `unreal-cloud://guides/animation` ([web / raw](https://mcp.unrealcloud.ai/guides/animation))
- **Cloud asset sourcing, `sculta`, `hullyeah`, `bonedry`, `jolteon`, `gltf_validate` & `import_jobs`:** call `guide(topic: "assets")` or read `unreal-cloud://guides/assets` ([web / raw](https://mcp.unrealcloud.ai/guides/assets))

You can also search across all topics with `guide(query: "<keyword>")` (English or Japanese).
