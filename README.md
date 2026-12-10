# Unreal Cloud Starter

[日本語版 README はこちら (README.ja.md)](./README.ja.md)

An open-source starter template for building **Unreal Engine 5.9**, **Godot 4.7**, **Unity 6 (BYOL)**, and **Roblox Studio (BYO account)** games on **[Unreal Cloud](https://unrealcloud.ai/)** (`https://mcp.unrealcloud.ai/mcp`) with **Claude Code**, **OpenCode**, **Codex CLI**, **Cursor**, and **Gemini CLI**—zero local game-engine installation required.

> **Building with Godot 4.7?** Godot is a first-class citizen on fast dedicated 8-vCPU rooms (offline `.gd`/`.tscn`/`.tres`, full `godot_editor`, native `scene_shot`, auto-Play `playtest_start`, and instant WebGL2 `godot_export`)—jump straight to `guide(topic: "godot")` ([web / raw](https://mcp.unrealcloud.ai/guides/godot)) or [Godot starter prompts](./docs/PROMPTS.md#6-godot-47-workflows-offline-prep-lookdev-playtest--fast-web-export).

New to AI game dev or Unreal Cloud? Read **[START_HERE.md](./START_HERE.md)** first. Prefer a minimal setup? Delete the skills folder and planning templates at any time—the MCP configs and `AGENTS.md` work on their own.

## What's Included

| Path | Purpose |
|---|---|
| `START_HERE.md` | Beginner-friendly 3-step guide (open repo root or install globally, connect, send your first message) |
| `CHANGELOG.md` | Version history and recent starter updates |
| `scripts/install-global.mjs` | Install lightweight skill triggers, `AGENTS.md`, and automatic `SessionStart` updates globally so they work from any folder |
| `scripts/sync-global.mjs` | Standalone zero-dependency auto-updater (`~/.unreal-cloud-starter/sync.mjs`) that syncs managed skills & `AGENTS.md` from `https://mcp.unrealcloud.ai/starter/manifest.json` |
| `.mcp.json` | Claude Code project MCP config (`https://mcp.unrealcloud.ai/mcp`, Streamable HTTP + OAuth 2.1) |
| `.codex/config.toml` | Codex CLI project MCP config (`https://mcp.unrealcloud.ai/mcp`) |
| `.cursor/mcp.json` | Cursor project MCP config (`https://mcp.unrealcloud.ai/mcp`) |
| `opencode.json` | OpenCode project MCP config (`https://mcp.unrealcloud.ai/mcp`) |
| `AGENTS.md` | Shared baseline rules and routing table to canonical Unreal Cloud MCP guides |
| `CLAUDE.md` / `GEMINI.md` | Agent entry points importing `AGENTS.md` |
| `.claude/skills/` & `.agents/skills/` | 9 lightweight skill triggers that route straight to Unreal Cloud's live MCP `guide` topics (zero duplicated docs) |
| `docs/GAME.md` & `docs/TASKS.md` | Optional freeform project notes and task checklist |
| `docs/PROMPTS.md` | Copy-paste starter prompts for common tasks |
| `docs/ECOSYSTEM.md` & `docs/skills-catalog.json` | Curated opt-in catalog of external 3D MCPs and on-demand community skills (`scripts/install-skill.mjs`) |

> **Canonical Guides (Single Source of Truth):** All detailed tips, pitfalls, engine comparisons, parallel worker recipes, asset workflows, and headless OAuth docs live in **one place** on Unreal Cloud MCP—via the free `guide` tool, MCP resources (`unreal-cloud://guides/*`), and public HTTP at **[mcp.unrealcloud.ai/guides](https://mcp.unrealcloud.ai/guides)**—so they never drift or go stale in local clones.
>
> **Prefer a minimal setup?**
> You do not have to keep the skills (or even clone this repo). Delete `.claude/skills/` and `.agents/skills/` at any time—the MCP connection and `AGENTS.md` work on their own.

## Prerequisites

1. An **Unreal Cloud** account with access to [app.unrealcloud.ai](https://app.unrealcloud.ai/) (join the waitlist at [unrealcloud.ai](https://unrealcloud.ai/) if you do not have an invite yet).
2. One of:
   - [Claude Code](https://docs.anthropic.com/en/docs/claude-code)
   - [OpenCode](https://opencode.ai/)
   - [OpenAI Codex CLI](https://github.com/openai/codex)
   - [Cursor](https://cursor.com/) (or any MCP client supporting Streamable HTTP + OAuth 2.1)

## Quickstart

Clone this repository (or click **Use this template** on GitHub) and **open the repository root** in your preferred AI agent so project MCP configs and skills load automatically.

### Your First Message (1-Line Entry)

Paste this single line into your agent (detailed guidance lives on the MCP server in `guide(topic: "first-run")`):

```text
Connect to Unreal Cloud (https://mcp.unrealcloud.ai/mcp) and follow the first-run guide to build a game (if not authenticated yet, do not ask for manual terminal setup—use https://mcp.unrealcloud.ai/guides/headless-auth to show an approval link in chat and connect).
```

### Claude Code

```bash
git clone https://github.com/neighbor-game-ai/unreal-cloud-starter.git
cd unreal-cloud-starter
claude
```

1. Approve the project `.mcp.json` server (`unreal-cloud`) when prompted.
2. Complete the one-time browser OAuth approval (tokens refresh automatically for 30 days).
3. Ask Claude to check your projects (`projects_list` and `room_status`—no GPU billing).

Alternatively, register the MCP server globally in **user scope** without cloning (works across all folders):

```bash
claude mcp add -s user --transport http unreal-cloud https://mcp.unrealcloud.ai/mcp
```

*(Using a non-interactive Claude Code session such as T3 Code, IDE chat, or SSH where `/mcp` cannot run? Follow [mcp.unrealcloud.ai/guides/headless-auth](https://mcp.unrealcloud.ai/guides/headless-auth) so your agent issues a 1-click Device Code approval link in chat via `connect.mjs` and wires user-scope MCP automatically.)*

### Codex CLI

```bash
git clone https://github.com/neighbor-game-ai/unreal-cloud-starter.git
cd unreal-cloud-starter
codex mcp login unreal-cloud
codex
```

1. `codex mcp login unreal-cloud` opens your browser for the one-time OAuth 2.1 approval.
2. Start `codex` in this folder; Codex reads `.codex/config.toml`, `AGENTS.md`, and `.agents/skills/` automatically.

Alternatively, register the MCP server globally without cloning:

```bash
codex mcp add unreal-cloud --url https://mcp.unrealcloud.ai/mcp
codex mcp login unreal-cloud
```

### Cursor

Open this folder in Cursor. `.cursor/mcp.json` pre-configures `https://mcp.unrealcloud.ai/mcp`. Enable the `unreal-cloud` server in MCP settings and complete the one-time OAuth sign-in.

### OpenCode

```bash
git clone https://github.com/neighbor-game-ai/unreal-cloud-starter.git
cd unreal-cloud-starter
opencode mcp auth unreal-cloud
opencode
```

`opencode.json` pre-configures `https://mcp.unrealcloud.ai/mcp` (and OpenCode automatically reads `AGENTS.md` and `.agents/skills/`). To configure globally without cloning, add `mcp.servers["unreal-cloud"] = { "type": "remote", "url": "https://mcp.unrealcloud.ai/mcp" }` to `~/.config/opencode/opencode.json` and run `opencode mcp auth unreal-cloud`.

### Use From Any Folder & Auto-Update (Global Install)

Project files (`.claude/skills/`, `.agents/skills/`, `AGENTS.md`) only auto-load when you open this repository's root folder. To use Unreal Cloud skills and rules from **any** working directory—and keep them automatically updated whenever Unreal Cloud MCP changes:

```bash
git clone https://github.com/neighbor-game-ai/unreal-cloud-starter.git
cd unreal-cloud-starter
node scripts/install-global.mjs
```

Or install globally **without cloning this repository**:

```bash
mkdir -p ~/.unreal-cloud-starter && curl -fsSL https://mcp.unrealcloud.ai/starter/sync.mjs -o ~/.unreal-cloud-starter/sync.mjs && node ~/.unreal-cloud-starter/sync.mjs --install-hooks
```

This fetches the latest canonical skills and `AGENTS.md` from `https://mcp.unrealcloud.ai/starter/manifest.json` (with SHA-256 verification and automatic local fallback when offline), installs them into your detected user-level skill folders (`~/.claude/skills/`, `~/.agents/skills/`, `~/.codex/skills/`, `~/.gemini/skills/`, `~/.cursor/skills/`), saves `AGENTS.md` and `sync.mjs` to `~/.unreal-cloud-starter/`, and registers a fast, non-blocking `SessionStart` sync hook (Claude Code, Cursor, Gemini CLI; opt out with `--no-auto-update`). Run `node ~/.unreal-cloud-starter/sync.mjs` (or `--status`) anytime in Codex CLI or any other client to refresh immediately. Combine with `claude mcp add -s user --transport http unreal-cloud https://mcp.unrealcloud.ai/mcp` or `codex mcp add unreal-cloud --url https://mcp.unrealcloud.ai/mcp`.

### Headless / SSH / No-Browser Environments

If your agent runs on a remote machine or container where browser OAuth redirect (`127.0.0.1`) cannot complete, see the live **[Headless OAuth guide](https://mcp.unrealcloud.ai/guides/headless-auth)** (`curl -s https://mcp.unrealcloud.ai/guides/headless-auth`) for RFC 8628 Device Code authorization and `refresh_token` renewal.

## Included Skill Triggers (Optional & Single-Source)

Each skill is a tiny trigger stub that points your agent directly to the canonical live guides served by Unreal Cloud MCP (`guide(topic)` / `unreal-cloud://guides/*` / `https://mcp.unrealcloud.ai/guides/*`)—nothing is duplicated in this repo:

1. **`unreal-cloud-workflow`** → `first-run`, `workflow`, `computer-use` (VM desktop GUI observation, grid/zoom grounding, actions, diff & clipboard), `playtest` (UE StartPIE & Godot F5 Play), `web-publish`, `headless-auth`, `engines`, `feedback` (plus any newly added MCP guide topics)
2. **`unreal-engine-mcp`** → `ue-pitfalls`, `ue-scripting` (including `scene_shot` lookdev), `ue-render`, `ue-parallel`, `metahuman`, `animation`, `web-publish`
3. **`godot-engine`** → `godot` (offline `.gd`/`.tscn`/`.tres`, `godot_editor`, native `scene_shot` 2D/3D lookdev & `mode: "play"`, `llvmpipe` CPU VM & mobile WASD input tips, `res://WebAssets/`, `Skeleton3D`, WebGL2 `godot_export`), `first-run`, `game-feel`, `playtest`, `web-publish`, `assets`, `blender`
4. **`unity-byol`** → `godot-unity` (`unity_consent`, `unity_retry`, `unity_mcp`, `unity_build`), `web-publish`, `engines`
5. **`roblox-studio`** → `roblox` (BYO account, default-ON Console-managed encrypted login persistence with opt-out / 1-click forget & built-in Studio MCP `roblox_studio`, persistent `Documents/Roblox Projects/`, offline `.rbxlx`/`.luau`), `game-feel`, `playtest`, `assets`, `blender`, `engines` (4-seat shared NVIDIA A16 specs)
6. **`uefn`** → `uefn` (Unreal Editor for Fortnite BYO Epic Games account sign-in via `uefn_studio(action: "signin")` QR/link or Console, default-ON encrypted login persistence with opt-out / 1-click forget, built-in UEFN Unreal MCP `uefn_studio(mcp_list / mcp_call)`, persistent `Documents/Fortnite Projects/`, offline `.verse` / `.uefnproject` edits, Connect to Platform playtesting), `assets`, `blender`, `engines`
7. **`asset-pipeline`** → `assets` (`web_assets`, `fab`, `import_jobs`, `sculta`, `hullyeah`, `bonedry`, `jolteon`, `gltf_validate`, `asset_prep`), `blender`, `metahuman`, `animation`, `ue-pitfalls`, `godot`
8. **`blender-modeling`** → `blender` (headless Blender 5.2.4 modeling via `asset_prep` with inline Cycles `preview: true` / `preview_paths`, quantitative `audit: true`, `parts.json`, Cycles PBR baking & single-mesh export), `animation`, `assets`
9. **`game-feel`** → `game-feel` (mold-free tactile feedback & Before/After polish: input responsiveness, easing/springs, hitstop/impact, camera response, world VFX, reactive UI, audio & comfort controls across UE 5.9, Godot 4.7, Unity 6, Roblox Studio & UEFN), `ue-scripting`, `godot`, `playtest`, `assets`

## Extending with External 3D Asset MCPs & Community Skills

Unreal Cloud already includes UE 5.9 MCP, Unity official MCP, Godot Editor control, Roblox Studio (BYO account + built-in Studio MCP), `web_assets` (live zero-login search & import from KayKit, OpenGameArt, Poly Haven, ambientCG, Openverse, and public HTTPS URLs), `fab` (when connected), Blender 5.2.4, `sculta` (formerly `forma`), `hullyeah`, `bonedry`, `jolteon`, `gltf_validate`, and Git LFS inside every cloud room—so external MCPs are **not** enabled by default.

Unreal Cloud already ships its own original first-party **`game-feel`** skill (`guide(topic: "game-feel")`) out of the box. If you also want to combine Unreal Cloud with external AI 3D generators (Tripo, Meshy, Itemsmith, Gobkit, Cozu, 3D Texel, etc.), community Unreal Engine skills (`unreal-best-practices`, `unreal-gas`, `unreal-pcg-python`), or the optional unofficial Japanese game-design summary **[kociden/sakurai-skill](https://github.com/kociden/sakurai-skill)**, see **[docs/ECOSYSTEM.md](./docs/ECOSYSTEM.md)** and **[docs/skills-catalog.json](./docs/skills-catalog.json)**. Your AI can install any cataloged skill on demand into your user-level skills folder (`node scripts/install-skill.mjs <id>`) after asking your permission—nothing is bundled or installed silently.

## Starter Prompts

Not sure what to ask first? See **[docs/PROMPTS.md](./docs/PROMPTS.md)** for ready-to-paste prompts.

## Verification (For Contributors)

```bash
node scripts/verify.mjs
```

Validates `.mcp.json`, `.cursor/mcp.json`, `.codex/config.toml`, `opencode.json`, skill frontmatter, and ensures `.claude/skills/` and `.agents/skills/` remain in sync.

## License & Legal

- **License**: [MIT](./LICENSE) — Copyright © 2026 NEIGHBOR Inc.
- **Operator**: NEIGHBOR Inc. (株式会社 NEIGHBOR)
- **Service**: [https://unrealcloud.ai/](https://unrealcloud.ai/) · [Console](https://app.unrealcloud.ai/)

---

Unreal® and Unreal Engine® are trademarks or registered trademarks of Epic Games, Inc. in the United States of America and elsewhere. GODOT is a registered trademark of the Godot Foundation. Unity is a trademark or registered trademark of Unity Technologies or its affiliates. Roblox and Roblox Studio are registered trademarks of Roblox Corporation. Blender is a registered trademark of the Blender Foundation.

This service and repository are not affiliated with or endorsed by Epic Games, Inc., the Godot Foundation, Unity Technologies, Roblox Corporation, or the Blender Foundation.
