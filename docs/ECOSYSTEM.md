# Ecosystem & Opt-In Extensions (External MCPs & UE Skills)

Unreal Cloud already includes **UE 5.9 MCP (1,800+ tools)**, **Unity Official MCP**, **Godot 4.7 Editor control**, **`web_assets`** (zero-login live search & import from Poly Haven, ambientCG, Openverse, and public HTTPS URLs), **Blender 5.2.4 (`asset_prep`)**, **`forma`**, and **Git LFS** inside every cloud room—so **none of the external tools below are enabled by default**.

This page lists verified third-party MCP servers and open-source Unreal Engine skill repositories that pair well with Unreal Cloud if you want extra AI 3D generation, asset search, or offline `.uasset` inspection. Always review each third-party project's license, terms, and privacy policy before enabling it.

---

## 1. Remote 3D Asset MCP Servers (HTTP — No Local Install)

These third-party remote MCP servers can be added alongside `unreal-cloud` in Claude Code or Codex. Once you generate or download a `.glb` / `.fbx` locally, upload it via the [Unreal Cloud Console](https://app.unrealcloud.ai/) (up to 5 GB) or push it via Git LFS, then preprocess with `asset_prep` and import into your engine.

| Service / MCP | Endpoint | Focus |
|---|---|---|
| **Itemsmith MCP** | `https://game-assets.realisticragdollengine.com/mcp` | Game-ready 3D asset generation / catalog |
| **Gobkit** | `https://gobkit.com/mcp` | 3D game asset tools via MCP |
| **Cozu** | `https://cozu.xyz/mcp` | 3D asset workflow via MCP |
| **3D Texel MCP** | `https://3dtexel.com/wp-json/3dtexel-api/v1/mcp` | 3D asset / texture generation via MCP |

Example (opt-in, Claude Code / Codex):

```bash
# Claude Code
claude mcp add --transport http itemsmith https://game-assets.realisticragdollengine.com/mcp

# Codex CLI
codex mcp add itemsmith --url https://game-assets.realisticragdollengine.com/mcp
```

---

## 2. Open-Source 3D Asset & Generation Repositories

| Repository | License | What It Does | How to Pair with Unreal Cloud |
|---|---|---|---|
| [Tripo-Developer/Tripo-Studio-MCP](https://github.com/Tripo-Developer/Tripo-Studio-MCP) | See repo | Official Skill & OAuth setup for Tripo Studio MCP (3D generation, textures, rigging) | Generate/rig GLB/FBX via Tripo → upload or Git LFS → refine with `asset_prep` → import via `editor_tools` |
| [meshy-dev/meshy-3d-agent](https://github.com/meshy-dev/meshy-3d-agent) | MIT | AI agent skills for Meshy AI 3D generation | Generate 3D models via Meshy → bring GLB/FBX into `SourceAssets/` → import in cloud room |
| [ThreeNativeHQ/threenative-asset-mcp](https://github.com/ThreeNativeHQ/threenative-asset-mcp) | MIT | Local stdio MCP (`npx -y threenative-asset-mcp`) to search/download game-ready 3D assets, textures, HDRIs, audio (experimental) | Run locally to fetch/convert assets to GLB → upload to Unreal Cloud |
| [sudoriaa/game-asset-finder-mcp](https://github.com/sudoriaa/game-asset-finder-mcp) | MIT | Search-first MCP for remote/local game assets with normalized license metadata | Find licensed assets locally → upload to Unreal Cloud |
| [HErkanuzun/AssetForge](https://github.com/HErkanuzun/AssetForge) | AGPL-3.0 | Multi-provider AI asset production pipeline (3D, textures, audio, VFX, UI) for UE5 | Run locally to generate asset packs → upload or sync via Git LFS |
| [thesalam4ik/quixel-mcp](https://github.com/thesalam4ik/quixel-mcp) | See repo | Unofficial MCP to search/download Quixel Megascans from Fab | Check Fab / Epic terms before use; upload owned assets into your cloud project |

---

## 3. Unreal Engine Skills & Offline Toolkits

| Repository | License | What It Does | Notes for Unreal Cloud Users |
|---|---|---|---|
| [EpicGames/unreal-engine-skills-for-claude-code-plugin](https://github.com/EpicGames/unreal-engine-skills-for-claude-code-plugin) | MIT | Epic Games' official Claude Code plugin for local Unreal Editor MCP (`unreal-mcp`) | Targets a **local** Unreal Editor instance. On Unreal Cloud, the cloud UE 5.9 MCP toolsets are already exposed via `editor_tools` through `https://mcp.unrealcloud.ai/mcp`, so you do not need to install this plugin for cloud rooms. Useful as a reference for UE toolset conventions or if you also run UE locally. |
| [maystudios/claude-skills](https://github.com/maystudios/claude-skills) | MIT | Community Claude Code skills for Unreal Engine 5 workflows | Copy individual skills into `.claude/skills/` if they fit your workflow. |
| [bradenleague/UE-Agent-Asset-Toolkit](https://github.com/bradenleague/UE-Agent-Asset-Toolkit) | MIT | Offline `.uasset` inspection toolkit (Blueprints, Materials, Widgets, DataTables without launching the Editor) | Useful on a downloaded project archive or local Git clone when you want to inspect binary `.uasset` files locally without booting a cloud GPU. |

---

*All third-party repositories and MCP endpoints listed above are independent projects not operated by NEIGHBOR Inc. Verify licenses, terms of service, and credentials before using them in commercial projects.*
