---
name: asset-pipeline
description: Search and import free CC0 web assets (web_assets: KayKit, OpenGameArt, Poly Haven, ambientCG, Openverse, or direct HTTPS URLs), Fab/Megascans (fab), generate procedural 3D props (forma), rig/animate (bonedry), optimize/preview (hullyeah, jolteon, gltf_validate), and convert/merge meshes in headless Blender 5.2.4 (asset_prep), then import cleanly into Unreal Engine, Godot, or Unity. Use when sourcing 3D models, 2D textures/sprites, PBR materials, HDRIs, or audio, creating or rigging meshes, pre-processing large packs, or converting GLB/FBX/OBJ.
---

# Cloud Asset Pipeline

All asset sourcing, `SourceAssets/` rules, `web_assets`, `fab`, `forma`, `hullyeah`, `bonedry`, `jolteon`, `gltf_validate`, and Blender `asset_prep` recipes are maintained in one place on the Unreal Cloud MCP server so they never drift or go stale. Before acting, load the canonical guide (free, instant, offline — no VM required):

- **Asset pipeline guide:** call `guide(topic: "assets")` or read `unreal-cloud://guides/assets` ([web / raw](https://mcp.unrealcloud.ai/guides/assets))
- **UE 5.9 heavy-pack / distance-field pitfalls (if targeting UE):** call `guide(topic: "ue-pitfalls")` or read `unreal-cloud://guides/ue-pitfalls` ([web / raw](https://mcp.unrealcloud.ai/guides/ue-pitfalls))

You can also search across all topics with `guide(query: "<keyword>")` (English or Japanese).
