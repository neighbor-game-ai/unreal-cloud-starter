# Unreal Cloud Starter

[日本語版 README はこちら (README.ja.md)](./README.ja.md)

An open-source starter template for using **[Unreal Cloud](https://unrealcloud.ai/)** (`https://mcp.unrealcloud.ai/mcp`) with **Claude Code**, **Codex CLI**, **Cursor**, and **Gemini CLI**—zero local game-engine installation required.

New to AI game dev or Unreal Cloud? Read **[START_HERE.md](./START_HERE.md)** first. Prefer a minimal setup? Delete the skills folder and planning templates at any time—the MCP configs and `AGENTS.md` work on their own.

## What's Included

| Path | Purpose |
|---|---|
| `START_HERE.md` | Beginner-friendly 3-step guide (open repo root or install globally, connect, send your first message) |
| `CHANGELOG.md` | Version history and recent starter updates |
| `docs/AUTH_HEADLESS.md` | Device-code OAuth & `refresh_token` guide for SSH / headless / no-browser environments |
| `scripts/install-global.mjs` | Install bundled skills and `AGENTS.md` globally so they work from any folder |
| `.mcp.json` | Claude Code project MCP config (`https://mcp.unrealcloud.ai/mcp`, Streamable HTTP + OAuth 2.1) |
| `.codex/config.toml` | Codex CLI project MCP config (`https://mcp.unrealcloud.ai/mcp`) |
| `.cursor/mcp.json` | Cursor project MCP config (`https://mcp.unrealcloud.ai/mcp`) |
| `AGENTS.md` | Shared operational rules for coding agents (VM cost safety, task routing, game-building loop, UE 5.9 quirks) |
| `CLAUDE.md` / `GEMINI.md` | Agent entry points importing `AGENTS.md` |
| `.claude/skills/` & `.agents/skills/` | 4 small, focused skills (VM workflow, UE 5.9 MCP, `web_assets` + `forma` + Blender asset pipeline, Godot & Unity) |
| `docs/CHOOSING_AN_ENGINE.md` | Decision tree comparing UE 5.9, Godot 4.7, and Unity 6 (BYOL) on Unreal Cloud |
| `docs/GAME.md` & `docs/TASKS.md` | Optional 1-page game brief and vertical-slice checklist (plan before booting a GPU) |
| `docs/PROMPTS.md` | Copy-paste starter prompts for common tasks |
| `docs/ECOSYSTEM.md` & `docs/skills-catalog.json` | Curated opt-in catalog of external 3D MCPs and on-demand community skills (`scripts/install-skill.mjs`) |

> **Prefer a minimal setup?**
> You do not have to keep the skills. Delete `.claude/skills/` and `.agents/skills/` at any time—the MCP connection and `AGENTS.md` work on their own.

## Prerequisites

1. An **Unreal Cloud** account with access to [app.unrealcloud.ai](https://app.unrealcloud.ai/) (join the waitlist at [unrealcloud.ai](https://unrealcloud.ai/) if you do not have an invite yet).
2. One of:
   - [Claude Code](https://docs.anthropic.com/en/docs/claude-code)
   - [OpenAI Codex CLI](https://github.com/openai/codex)
   - [Cursor](https://cursor.com/) (or any MCP client supporting Streamable HTTP + OAuth 2.1)

## Quickstart

Clone this repository (or click **Use this template** on GitHub) and **open the repository root** in your preferred AI agent so project MCP configs and skills load automatically.

### Your First Message (Free — No VM Start)

Once connected, paste this into your agent:

```text
Check my Unreal Cloud connection with projects_list and room_status (do not start a VM yet). Then ask what kind of game I want to make, help me pick an engine and write a 1-page brief in docs/GAME.md, and shortlist matching free CC0 assets with web_assets before we start a room.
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

Alternatively, register the MCP server globally without cloning:

```bash
claude mcp add --transport http unreal-cloud https://mcp.unrealcloud.ai/mcp
```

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

### Use From Any Folder (Global Install)

Project files (`.claude/skills/`, `.agents/skills/`, `AGENTS.md`) only auto-load when you open this repository's root folder. To use Unreal Cloud skills and rules from **any** working directory:

```bash
git clone https://github.com/neighbor-game-ai/unreal-cloud-starter.git
cd unreal-cloud-starter
node scripts/install-global.mjs
```

This installs the 4 bundled skills into your user-level skill folders (`~/.claude/skills/`, `~/.agents/skills/`, `~/.gemini/skills/`) and saves `AGENTS.md` to `~/.unreal-cloud-starter/AGENTS.md` (with instructions to import it globally if desired). Combine with `claude mcp add --transport http unreal-cloud https://mcp.unrealcloud.ai/mcp` or `codex mcp add unreal-cloud --url https://mcp.unrealcloud.ai/mcp`.

### Headless / SSH / No-Browser Environments

If your agent runs on a remote machine or container where browser OAuth redirect (`127.0.0.1`) cannot complete, see **[docs/AUTH_HEADLESS.md](./docs/AUTH_HEADLESS.md)** for RFC 8628 Device Code authorization and `refresh_token` renewal.

## Included Skills (Optional & Modular)

Each skill is kept short and scoped to one area so it only activates when relevant:

1. **`unreal-cloud-workflow`** — Non-billing status checks, starting/stopping cloud rooms, `view_link` browser streaming, `room_screenshot` / `room_record` verification, offline file editing (`files_list` / `file_read` / `file_write`), publishing playable Web builds (`web_publish` → `https://play.unrealcloud.ai/<id>/`, playable even after `room_stop`), and optional `github_sync` (Git + Git LFS).
2. **`unreal-engine-mcp`** — Working efficiently with UE 5.9's 1,800+ `editor_tools`, `editor_status` / `editor_dialog` / `editor_python` / `blueprint_set_defaults`, Blueprint mutation vs. read-only DSL, C++ `build_cpp`, and WebAssembly/WebGPU export (`unreal_web_export`).
3. **`asset-pipeline`** — Searching and importing free CC0 3D models, environments, vehicles, characters, PBR materials, HDRIs, audio, and direct HTTPS URLs with `web_assets` (KayKit, OpenGameArt, Poly Haven, ambientCG, Openverse) + `fab` (when connected), procedural props (`forma`), rigging/animation (`bonedry`), mesh optimization/preview (`hullyeah`, `jolteon`, `gltf_validate`), and headless Blender 5.2.4 (`asset_prep`).
4. **`godot-and-unity`** — Controlling Godot 4.7 (`godot_editor`, `godot_export`) and Unity 6 with your own Unity ID (`unity_consent`, `unity_mcp`, `unity_build`).

## Extending with External 3D Asset MCPs & Community Skills

Unreal Cloud already includes UE 5.9 MCP, Unity official MCP, Godot Editor control, `web_assets` (live zero-login search & import from KayKit, OpenGameArt, Poly Haven, ambientCG, Openverse, and public HTTPS URLs), `fab` (when connected), Blender 5.2.4, `forma`, `hullyeah`, `bonedry`, `jolteon`, `gltf_validate`, and Git LFS inside every cloud room—so external MCPs are **not** enabled by default.

If you want to combine Unreal Cloud with external AI 3D generators (Tripo, Meshy, Itemsmith, Gobkit, Cozu, 3D Texel, etc.), community Unreal Engine skills (`unreal-best-practices`, `unreal-gas`, `unreal-pcg-python`), or Japanese game-feel / design review via **[kociden/sakurai-skill](https://github.com/kociden/sakurai-skill)**, see **[docs/ECOSYSTEM.md](./docs/ECOSYSTEM.md)** and **[docs/skills-catalog.json](./docs/skills-catalog.json)**. Your AI can install any cataloged skill on demand into your user-level skills folder (`node scripts/install-skill.mjs <id>`) after asking your permission—nothing is bundled or installed silently.

## Starter Prompts

Not sure what to ask first? See **[docs/PROMPTS.md](./docs/PROMPTS.md)** for ready-to-paste prompts.

## Verification (For Contributors)

```bash
node scripts/verify.mjs
```

Validates `.mcp.json`, `.cursor/mcp.json`, `.codex/config.toml`, skill frontmatter, and ensures `.claude/skills/` and `.agents/skills/` remain in sync.

## License & Legal

- **License**: [MIT](./LICENSE) — Copyright © 2026 NEIGHBOR Inc.
- **Operator**: NEIGHBOR Inc. (株式会社 NEIGHBOR)
- **Service**: [https://unrealcloud.ai/](https://unrealcloud.ai/) · [Console](https://app.unrealcloud.ai/)

---

Unreal® and Unreal Engine® are trademarks or registered trademarks of Epic Games, Inc. in the United States of America and elsewhere. GODOT is a registered trademark of the Godot Foundation. Unity is a trademark or registered trademark of Unity Technologies or its affiliates. Blender is a registered trademark of the Blender Foundation.

This service and repository are not affiliated with or endorsed by Epic Games, Inc., the Godot Foundation, Unity Technologies, or the Blender Foundation.
