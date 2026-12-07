# Choosing an Engine on Unreal Cloud

Unlike local setups—where Unreal Engine requires a 50+ GB install and a dedicated GPU—Unreal Cloud runs all three engines on cloud GPUs with `web_assets` (free live CC0 web asset search & import), `forma`, Blender 5.2.4, and Git LFS pre-installed. Pick the engine that best fits your game and workflow.

## Quick Decision Tree

```text
Do you want high-end 3D rendering (Lumen, Nanite) or Unreal Blueprint/C++ workflows?
  └─ yes → Unreal Engine 5.9  (1,800+ typed MCP editor_tools, built-in C++ builds)

Do you want 2D or lightweight 3D, plain-text scenes, fast iteration, or a quick browser (Web) export?
  └─ yes → Godot 4.7  (lightweight cloud runtime, text-based .tscn/.gd files, Web export)

Do you already work in Unity / C# and have your own Unity ID?
  └─ yes → Unity 6 (BYOL)  (official Unity MCP, C# workflow; sign in with your own Unity ID)
```

## Side-by-Side Comparison

| | Unreal Engine 5.9 | Godot 4.7 | Unity 6 (BYOL) |
|---|---|---|---|
| **Strengths** | High-end 3D rendering (Lumen/Nanite), Blueprints & C++, Fab/Megascans | 2D & lightweight 3D, plain-text scenes (`.tscn`/`.gd`), fast Web export | C# scripting, existing Unity projects & packages |
| **Cloud MCP tools** | `editor_tools` (1,800+ tools), `build_cpp`, `unreal_web_export` | `godot_editor` (tree, GDScript `run`, `shot`), `godot_export` | `unity_mcp`, `unity_build` |
| **Web publish (`web_publish`)** | WebAssembly/WebGPU (`unreal_web_export`, ~5–15 min first build) → `play.unrealcloud.ai/<id>/` | Fast Web export (`godot_export`) → `play.unrealcloud.ai/<id>/` | WebGL (`unity_build`) → `play.unrealcloud.ai/<id>/` |
| **Offline text edits (free)** | C++ (`Source/`), config (`.ini`), docs | Almost everything (`.gd`, `.tscn`, `.tres`, `project.godot`) | C# scripts (`Assets/Scripts/`), config, docs |
| **Asset tools included** | `web_assets` + `fab` + `forma` + `bonedry` + `hullyeah` + `jolteon` + Blender 5.2.4 | `web_assets` + `forma` + `bonedry` + `hullyeah` + `jolteon` + Blender 5.2.4 | `web_assets` + `forma` + `bonedry` + `hullyeah` + `jolteon` + Blender 5.2.4 |
| **Account requirement** | Unreal Cloud account only | Unreal Cloud account only | Unreal Cloud + your own Unity ID (BYOL) |

## Tip for First-Time Projects

- If you are unsure and want **3D**, start with **Unreal Engine 5.9**—the cloud room already has UE 5.9 and `editor_tools` wired up.
- If you want **2D** or a **shareable Web build**, start with **Godot 4.7**—scenes and scripts are plain text, so you can even edit them offline for free between GPU sessions.
