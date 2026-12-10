# Ecosystem & Opt-In Extensions (External MCPs & Community Skills)

Unreal Cloud already includes **UE 5.9 MCP (1,800+ tools)**, **Godot 4.7 Editor control + native `scene_shot` + `godot_export`**, **Unity Official MCP**, **Roblox Studio (BYO account + built-in Studio MCP)**, **`web_assets`** (zero-login live search & import from KayKit, Polygonal Mind, Open Source Avatars, OpenGameArt, Poly Haven, ambientCG, Openverse, and public HTTPS URLs), **`fab`** (Fab/Megascans when connected), **Blender 5.2.4 (`asset_prep`)**, **`sculta`** (formerly `forma`), **`hullyeah`**, **`bonedry`**, **`jolteon`**, **`gltf_validate`**, and **Git LFS** inside every cloud room—so **none of the external tools below are enabled by default**.

This page lists verified third-party MCP servers and open-source Unreal Engine skill repositories that pair well with Unreal Cloud if you want extra AI 3D generation, asset search, or offline `.uasset` inspection. Always review each third-party project's license, terms, and privacy policy before enabling it.

---

## On-Demand External Skills (Reference-Only — No Redistribution)

Instead of bundling third-party skills into this starter (which would bloat default context for advanced users and risk redistributing skills without an open-source license), this repository keeps a curated catalog in **[docs/skills-catalog.json](./skills-catalog.json)** paired with a zero-dependency installer **[scripts/install-skill.mjs](../scripts/install-skill.mjs)**.

How the flow works:
1. **Where the AI looks:** Your AI agent checks `docs/skills-catalog.json` (never randomly searching the open web for unvetted skills).
2. **Where it fetches from:** Directly from the upstream author's GitHub repository listed in the catalog (sparse shallow clone of only the declared skill folder).
3. **Where it installs:** Only into your **user-level** AI skill directory (`~/.claude/skills/<id>` [honors `CLAUDE_CONFIG_DIR`], `~/.agents/skills/<id>`, `~/.codex/skills/<id>` [honors `CODEX_HOME`], `~/.gemini/skills/<id>`, `~/.cursor/skills/<id>`—auto-detected by `--target auto`), **never** into this project repository, so `git status` stays clean and third-party files are never committed or redistributed. Your AI always asks your permission first (showing the repo URL, license, and target path).
4. **Where it runs:** Your AI reads the installed `SKILL.md` immediately in the same session (no CLI restart needed) and applies its advice to your Unreal Cloud room via MCP (`editor_tools`, `godot_editor`, `unity_mcp`, `roblox_studio`). If you run an AI CLI inside a cloud VM in the future, the same command installs into that VM's home directory.

Commands (usable by both you and your AI agent):

```bash
# List curated external skills and check which ones are already installed (offline)
node scripts/install-skill.mjs --list

# Install a curated skill into your user-level skill directory (e.g., sakurai)
node scripts/install-skill.mjs sakurai

# Optional: target a specific client (claude, agents, codex, gemini, cursor, all) or uninstall
node scripts/install-skill.mjs sakurai --target claude
node scripts/install-skill.mjs --remove sakurai
```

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

## 4. Roblox Studio Skills & Official Local Plugin

> **Built-In First-Party Studio `rbx-*` Skills (No External Install Needed):** Roblox Studio already exposes **18+ first-party skills** (`list_roblox_skills` / `get_roblox_skill`, or `list_skills` / `skill` — covering `rbx-debug`, `rbx-perf-profiling`, `rbx-scene-analysis`, `rbx-unit-test`, `rbx-docs-search`, `rbx-device-simulator-lua`, `rbx-open-cloud-usage`, `rbx-permissions`, `rbx-import-asset`, `rbx-ugc-validation`, `rbx-configs-experimentation`, `rbx-convert-to-streaming`) plus live Roblox documentation search (`http_get`). On Unreal Cloud, call them directly through `roblox_studio(session_id, action: "mcp_call", ...)` without installing anything extra.

> **Skip `Quick connect`, `Roblox/roblox-studio-agent-plugin`, and Script Sync by default on Unreal Cloud:**
> - **Studio Quick connect & `Roblox/roblox-studio-agent-plugin`:** Both target a **local** macOS/Windows Roblox Studio via local stdio (`mcp.bat` / `StudioMCP`). On Unreal Cloud, Studio runs inside the cloud GPU VM and your AI already drives it via `roblox_studio(action: "mcp_list" / "mcp_call")` over `https://mcp.unrealcloud.ai/mcp`—installing the local-only plugin tries to install a local Studio and can create duplicate/failing MCP entries.
> - **Script Sync (`Explorer → Script Sync → Sync with Directory…`):** Not needed for AI development on Unreal Cloud, because Studio MCP (`script_read`, `multi_edit`, `execute_luau`, `save_place`) edits scripts directly in the DataModel (including `StarterGui`, `StarterPack`, and scripts with Attributes/Tags that Script Sync ignores). Only opt into Script Sync inside the cloud VM if you specifically want file-level `.luau` Git diffs via `github_sync` (see `guide(topic: "roblox")`).

If you want deeper Luau / anti-exploit / DataStore / engine-trap knowledge in your AI client, **pick ONE** curated MIT-licensed Roblox skill pack below (do **not** install `roblox-brain` and `roblox-skills` together—they share 13 identical skill folder names such as `roblox-luau`, `roblox-networking`, `roblox-security`, and `roblox-studio-mcp`):

| Repository | License | Structure | Notes for Unreal Cloud Users |
|---|---|---|---|
| [MSayib/roblox-dev-skill](https://github.com/MSayib/roblox-dev-skill) | MIT | 1 single `SKILL.md` router + 20 `references/*.md` | **Cleanest single-skill option** (no 23-skill clutter); version-stamped against recent Studio/Luau API dumps, 41 Studio MCP tools, and 18 `rbx-*` skills. Install: `node scripts/install-skill.mjs roblox-dev-skill`. |
| [TabooHarmony/roblox-brain](https://github.com/TabooHarmony/roblox-brain) | MIT | 23 short trap-focused skills in 4 libraries (`core`, `gameplay`, `design`, `tools`) | Great for modular on-demand loading by topic. Install all or a subset: `node scripts/install-skill.mjs roblox-brain [--subset core \| --skill roblox-luau]` (or upstream `npx skills add TabooHarmony/roblox-brain`). |
| [EL4CTEO/roblox-skills](https://github.com/EL4CTEO/roblox-skills) | MIT | 23 modular skills + 25 `references/*.md` | Strong coverage of code review, teleport/matchmaking, cloud test runners, TextChat, Open Cloud webhooks, and CI tooling. Install: `node scripts/install-skill.mjs roblox-skills [--skill roblox-code-review]` (or upstream `npx skills add EL4CTEO/roblox-skills`). |
| [Roblox/roblox-studio-agent-plugin](https://github.com/Roblox/roblox-studio-agent-plugin) | MIT | Official Roblox local setup plugin for Claude / ChatGPT / Codex (`requires_local_executor: true`) | **Not needed on Unreal Cloud** (installs/connects a **local** macOS/Windows Roblox Studio). Useful only if you also run Roblox Studio locally on your own computer. |

> **Using external Roblox skills with Unreal Cloud:** Community Roblox skills assume a local `Roblox_Studio` stdio MCP server (`mcp__Roblox_Studio__*`). When connected to Unreal Cloud, map every Studio MCP tool call (`list_roblox_studios`, `get_studio_state`, `script_read`, `multi_edit`, `execute_luau`, `open_cloud_invoke`, etc.) to **`roblox_studio(session_id, action: "mcp_call", tool: "<tool>", arguments: {...})`** and skip local Quick connect / `mcp.bat` setup steps.

---

## 5. Game Design & Game-Feel Skills (Built-In First-Party vs. Opt-In External)

> **Built-In First-Party `game-feel` Skill (No External Install Needed):** Unreal Cloud already includes its own original MIT-licensed **`game-feel`** skill (`.agents/skills/game-feel/SKILL.md` / `.claude/skills/game-feel/SKILL.md`) and canonical **`guide(topic: "game-feel")`** (`https://mcp.unrealcloud.ai/guides/game-feel`) covering mold-free input responsiveness, easing/springs, hitstop/impact contrast, camera choreography, world-grounded VFX, reactive UI, synchronized CC0 audio, comfort/reduced-motion controls, and Before/After verification (`scene_shot`, `room_record`, `playtest_start`) across UE 5.9, Godot 4.7, Unity 6, and Roblox Studio. For general game-feel / polish / 手応え requests, use the built-in `game-feel` skill directly.

If you additionally want an unofficial Japanese game-design summary of Masahiro Sakurai's YouTube series:

| Repository | License | What It Does | Notes for Unreal Cloud Users |
|---|---|---|---|
| [kociden/sakurai-skill](https://github.com/kociden/sakurai-skill) | None specified (All Rights Reserved) | Unofficial fan-made **Japanese** Agent Skill (`SKILL.md` + 14 reference files) summarizing game design and game-feel principles (hitstop, controls, rewards, difficulty, UI, sound, planning) from 257 episodes of YouTube *"桜井政博のゲーム作るには"* | **Not bundled** in this starter because upstream specifies no open-source license (and Unreal Cloud already includes its own original built-in `game-feel` skill). Install directly from upstream into your user-level skills directory only if you specifically want this Japanese YouTube series summary. |

Opt-in install directly from upstream (keeps your project repo clean and avoids redistributing upstream files):

```bash
node scripts/install-skill.mjs sakurai
```

Or ask your AI agent specifically (e.g., 「桜井さんならどうする？」「桜井政博のゲーム作るには観点で企画レビューして」)—it will check `docs/skills-catalog.json`, ask your permission before installing `sakurai` into your user-level skills folder, read the installed `SKILL.md` right away, and apply the advice to your Unreal Cloud room via MCP. (For general game-feel / 手応え / ポリッシュ requests, your AI uses the built-in `game-feel` skill and `guide(topic: "game-feel")` without needing any external install.)

> **License & Disclaimer:** `kociden/sakurai-skill` is an unofficial fan-made project not affiliated with Masahiro Sakurai or Sora Ltd. Because the upstream repository does not specify an open-source license, do **not** commit or redistribute its files into your own repositories.

---

*All third-party repositories, skills, and MCP endpoints listed above are independent projects not operated by NEIGHBOR Inc. Verify licenses, terms of service, and credentials before using them in commercial projects.*
