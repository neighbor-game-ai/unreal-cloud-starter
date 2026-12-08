# Start Here — Build on Unreal Cloud

If you only read one file before starting, read this one.

**Unreal Cloud** runs Unreal Engine 5.9, Godot 4.7, Unity 6, Blender 5.2.4, `forma`, `hullyeah`, `bonedry`, and `jolteon` on cloud GPUs—and includes `web_assets` to search and import free CC0 3D models, PBR materials, HDRI skies, textures, and audio directly from the web (KayKit, OpenGameArt, Poly Haven, ambientCG, Openverse, and direct HTTPS URLs). You do not need to download a 50 GB engine or own a gaming PC; your AI coding agent talks to the cloud editor over MCP (`https://mcp.unrealcloud.ai/mcp`).

---

## Two Ways to Use This Starter

1. **Open this repository's root folder** in Claude Code, Codex CLI, Cursor, or Gemini CLI (project MCP configs, `AGENTS.md`, and skills load automatically).
2. **Or install globally so it works from ANY folder:**
   ```bash
   node scripts/install-global.mjs
   ```
   This installs the 4 lightweight skill triggers (which point to Unreal Cloud's live canonical MCP guides) into your user-level skill directories (`~/.claude/skills/`, `~/.agents/skills/`, `~/.gemini/skills/`) and saves `AGENTS.md` to `~/.unreal-cloud-starter/AGENTS.md` so you can use them in any project folder.

---

## Step 1: Connect (1 Minute, Free)

1. Make sure you have an [Unreal Cloud](https://app.unrealcloud.ai/) account.
2. Clone this repo (or click **Use this template** on GitHub) and open the folder in your AI agent:
   - **Claude Code:** `claude` → approve the `unreal-cloud` MCP server → sign in once in your browser.
   - **Codex CLI:** `codex mcp login unreal-cloud && codex`
   - **Cursor:** Open the folder → enable `unreal-cloud` in MCP settings → sign in once in your browser.
   - **Headless / SSH / no local browser?** Use the Device Code OAuth flow in the [Headless OAuth guide](https://mcp.unrealcloud.ai/guides/headless-auth) (or `curl -s https://mcp.unrealcloud.ai/guides/headless-auth`).

---

## Step 2: Send Your First Message (1-Line Entry — Free Until You Start a VM)

Copy and paste this single line into your AI agent (your AI reads the live [First-Run Guide](https://mcp.unrealcloud.ai/guides/first-run) from MCP after connecting):

```text
Connect to Unreal Cloud (https://mcp.unrealcloud.ai/mcp) and follow the first-run guide to build a game.
```

**日本語:**
```text
Unreal Cloud（https://mcp.unrealcloud.ai/mcp）に接続して、初回ガイドに沿ってゲームを作って。
```

*(Prefer just checking projects first? Ask your agent to run `projects_list` and `room_status` without starting a VM. Already know the exact technical task? Skip the first-run flow and tell your agent directly.)*

> **Don't write code yourself?** Add this line to your first message:
> *"Explain each change in plain words and tell me exactly what to click or test."*

---

## Step 3: Session Basics

Work however you like—there is no required template or build order. Here are the core cloud tools you can combine in any order:

- **Pick any engine:** Unreal Engine 5.9, Godot 4.7, or Unity 6 (BYOL). See the [Choosing an Engine guide](https://mcp.unrealcloud.ai/guides/engines) (or ask your agent to call `guide(topic: "engines")`) if undecided.
- **Always-current guides (single source of truth):** All detailed workflows, UE 5.9 pitfalls, parallel headless workers, asset pipeline, and Web publish guides are served live from Unreal Cloud MCP via `guide(topic)` / `unreal-cloud://guides/*` and publicly at [mcp.unrealcloud.ai/guides](https://mcp.unrealcloud.ai/guides)—nothing is duplicated in this starter so guides never go stale.
- **Prep for free while stopped:** Edit code/text files (`files_list`, `file_read`, `file_write`), visually search or stage assets (`web_assets` / `fab` with `preview: true` and offline `download_only: true`, `forma`, `hullyeah`, `bonedry`, `jolteon`, `asset_prep`), or sync Git (`github_sync`) without starting a GPU VM. *(Brand-new projects need one initial boot+stop before offline `file_write` works.)*
- **Start a room, iterate in-camera & playtest live (PC or smartphone):** Call `room_start` when you need the engine/GPU (UE 5.9 starts on a minimal Blank C++ project with writable `/Game/Maps/Main`), use `scene_shot` (with `save_bookmark` / `compare_previous: true` / `mode: "pie"`) for fast in-game camera lookdev without slow PIE restart loops, and call `playtest_start` (or `view_link`) whenever you want to playtest—your AI boots the VM, launches the Editor + Play mode, and hands you a clickable URL that stays valid and reusable across PC and smartphone for the entire running VM lifetime (with built-in virtual WASD Pad & virtual keyboard), with no need to touch the web console. See the [Cloud Playtesting guide](https://mcp.unrealcloud.ai/guides/playtest).
- **Publish to the Web when you want to share (optional):** Export (`unreal_web_export`, `godot_export`, or `unity_build`) and call `web_publish` to get a public URL (`https://play.unrealcloud.ai/<id>/`) that keeps working after the VM stops. *(Note: the first Unreal Engine Web export takes ~5–15 minutes.)*
- **Save and stop cleanly (plus idle auto-stop):** Verify modified assets/scenes/levels are saved and call `room_stop` whenever you finish or pause for feedback. Idle VMs also auto-save and stop after inactivity (default 20 min, configurable 5–60 min via `idle_timeout_minutes`).

Need optional scratchpads? See [docs/GAME.md](./docs/GAME.md) and [docs/TASKS.md](./docs/TASKS.md) (or delete them). Need prompt examples? See [docs/PROMPTS.md](./docs/PROMPTS.md). Want to see what changed recently? See [CHANGELOG.md](./CHANGELOG.md).
