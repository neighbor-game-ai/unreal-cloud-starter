# Start Here — Build on Unreal Cloud

If you only read one file before starting, read this one.

**Unreal Cloud** runs Unreal Engine 5.9, Godot 4.7, Unity 6 (BYOL), Roblox Studio (BYO account), Blender 5.2.4, `sculta` (formerly `forma`), `hullyeah`, `bonedry`, and `jolteon` on cloud GPU/CPU VMs (NVIDIA A16 GPU rooms for UE 5.9, Unity 6 & Roblox Studio; fast dedicated 8-vCPU rooms for Godot 4.7)—and includes `web_assets` to search and import free CC0 3D models, PBR materials, HDRI skies, textures, and audio directly from the web (KayKit, Polygonal Mind, Open Source Avatars, OpenGameArt, Poly Haven, ambientCG, Openverse, and direct HTTPS URLs). You do not need to download a 50 GB engine or own a gaming PC; your AI coding agent talks to the cloud editor over MCP (`https://mcp.unrealcloud.ai/mcp`).

> **Starting with Godot 4.7?** Jump straight to `guide(topic: "godot")` ([web / raw](https://mcp.unrealcloud.ai/guides/godot)) or [Godot prompts](./docs/PROMPTS.md#6-godot-47-workflows-offline-prep-lookdev-playtest--fast-web-export) for offline `.gd`/`.tscn`/`.tres`, `godot_editor`, native `scene_shot`, auto-Play `playtest_start`, and instant WebGL2 `godot_export`.

---

## Two Ways to Use This Starter

1. **Open this repository's root folder** in Claude Code, OpenCode, Codex CLI, Cursor, or Gemini CLI (project MCP configs, `AGENTS.md`, and skills load automatically).
2. **Or install globally with automatic updates so it works from ANY folder:**
   ```bash
   node scripts/install-global.mjs
   ```
   *(Or without cloning this repo: `mkdir -p ~/.unreal-cloud-starter && curl -fsSL https://mcp.unrealcloud.ai/starter/sync.mjs -o ~/.unreal-cloud-starter/sync.mjs && node ~/.unreal-cloud-starter/sync.mjs --install-hooks`)*
   This installs the lightweight skill triggers into your user-level skill directories (`~/.claude/skills/`, `~/.agents/skills/`, `~/.codex/skills/`, `~/.gemini/skills/`, `~/.cursor/skills/`), saves `AGENTS.md` and `sync.mjs` to `~/.unreal-cloud-starter/`, and registers a fast `SessionStart` sync hook (Claude Code, Cursor, Gemini CLI) so your local skills stay automatically up to date whenever Unreal Cloud MCP updates (run `node ~/.unreal-cloud-starter/sync.mjs` anytime in Codex or any other client).

---

## Step 1: Connect (1 Minute, Free)

1. Make sure you have an [Unreal Cloud](https://app.unrealcloud.ai/) account.
2. Clone this repo (or click **Use this template** on GitHub) and open the folder in your AI agent:
   - **Claude Code:** `claude` → approve the `unreal-cloud` MCP server → sign in once in your browser.
   - **OpenCode:** `opencode mcp auth unreal-cloud && opencode` (`opencode.json` pre-configures MCP and loads `AGENTS.md` + `.agents/skills/`)
   - **Codex CLI:** `codex mcp login unreal-cloud && codex`
   - **Cursor:** Open the folder → enable `unreal-cloud` in MCP settings → sign in once in your browser.
   - **Non-interactive / T3 Code / SSH / no local browser?** Use the zero-dependency `connect.mjs` Device Code OAuth helper and auto-refreshing user-scope MCP bridge in the [Non-Interactive / Headless OAuth guide](https://mcp.unrealcloud.ai/guides/headless-auth) (or `curl -s https://mcp.unrealcloud.ai/guides/headless-auth.md`).

---

## Step 2: Send Your First Message (1-Line Entry — Free Until You Start a VM)

Copy and paste this single line into your AI agent (your AI reads the live [First-Run Guide](https://mcp.unrealcloud.ai/guides/first-run) from MCP after connecting):

```text
Connect to Unreal Cloud (https://mcp.unrealcloud.ai/mcp) and follow the first-run guide to build a game (if not authenticated yet, do not ask for manual terminal setup—use https://mcp.unrealcloud.ai/guides/headless-auth to show an approval link in chat and connect).
```

**日本語:**
```text
Unreal Cloud（https://mcp.unrealcloud.ai/mcp）に接続して、初回ガイドに沿ってゲームを作って（未認証なら手動操作を求めず https://mcp.unrealcloud.ai/guides/headless-auth でチャット上に認証リンクを出して接続）。
```

*(Prefer just checking projects first? Ask your agent to run `projects_list` and `room_status` without starting a VM. Already know the exact technical task? Skip the first-run flow and tell your agent directly.)*

> **Don't write code yourself?** Add this line to your first message:
> *"Explain each change in plain words and tell me exactly what to click or test."*

---

## Step 3: Session Basics

Work however you like—there is no required template or build order. Here are the core cloud tools you can combine in any order:

- **Pick any engine:** Unreal Engine 5.9, Godot 4.7 (see `guide(topic: "godot")`), Unity 6 (BYOL), or Roblox Studio (BYO account; see `guide(topic: "roblox")`). See the [Choosing an Engine guide](https://mcp.unrealcloud.ai/guides/engines) (`guide(topic: "engines")`) for VM specs and side-by-side comparison.
- **Always-current guides (single source of truth):** All detailed workflows, UE 5.9 & Godot 4.7 guides/pitfalls, parallel headless workers, asset pipeline, and Web publish guides are served live from Unreal Cloud MCP via `guide(topic)` / `unreal-cloud://guides/*` and publicly at [mcp.unrealcloud.ai/guides](https://mcp.unrealcloud.ai/guides)—nothing is duplicated in this starter so guides never go stale.
- **Prep for free while stopped:** Edit code/text files (`files_list`, `file_read`, `file_write`—works on brand-new projects too by staging files for the first boot; on Godot 4.7, `.gd`, `.tscn`, `.tres`, and `project.godot` are all plain text!), visually search or stage assets (`web_assets` / `fab` with `preview: true` and offline `download_only: true`, `sculta`, `hullyeah`, `bonedry`, `jolteon`, `gltf_validate`), model/preview/audit/bake custom 3D assets in headless Blender 5.2.4 (`asset_prep` with inline Cycles `preview: true` & `audit: true` — see `guide(topic: "blender")`), or sync Git (`github_sync`, incl. `init_ue` / `init_godot`) without starting a VM.
- **Start a room, iterate in-camera, polish feel & playtest live (PC or smartphone):** Call `room_start` when you need the engine VM (UE 5.9 starts on a minimal Blank C++ project with writable `/Game/Maps/Main`; Godot 4.7 starts on a dedicated 8-vCPU room with `main_2d.tscn`/`main_3d.tscn`), use `scene_shot` (works natively on **both UE 5.9 and Godot 4.7** with `save_bookmark` / `compare_previous: true` / `mode: "pie"` or `"play"`) for fast in-game camera lookdev without slow Play restart loops, use `guide(topic: "game-feel")` (and the bundled `game-feel` skill) for mold-free tactile polish with Before/After `scene_shot`/`room_record` checks, and call `playtest_start` (or `view_link`) whenever you want to playtest—your AI boots the VM, launches the Editor + Play mode (UE `StartPIE` / Godot `F5` Play), and hands you a clickable URL that stays valid and reusable across PC and smartphone for the entire running VM lifetime (with built-in virtual WASD Pad & virtual keyboard), with no need to touch the web console. See the [Cloud Playtesting guide](https://mcp.unrealcloud.ai/guides/playtest) and [Game Feel guide](https://mcp.unrealcloud.ai/guides/game-feel).
- **Publish to the Web when you want to share (optional):** Export (`unreal_web_export`, fast WebGL2 `godot_export` with `gl_compatibility` & mobile VRAM compression, or `unity_build`), run `web_publish(action: "check")`, and call `web_publish` to get a public URL (`https://play.unrealcloud.ai/<id>/`) that keeps working after the VM stops. *(Note: the first Unreal Engine Web export takes ~5–15 minutes; Godot WebGL2 export finishes in seconds.)*
- **Save and stop cleanly (plus idle auto-stop):** Verify modified assets/scenes/levels are saved (`save_current_level() == True` in UE; `godot_editor(op: "save_scene")` in Godot) and call `room_stop` whenever you finish or pause for feedback. Idle VMs also auto-save and stop after inactivity (default 20 min, configurable 5–60 min via `idle_timeout_minutes`; 3h hard session cap).

Need optional scratchpads? See [docs/GAME.md](./docs/GAME.md) and [docs/TASKS.md](./docs/TASKS.md) (or delete them). Need prompt examples? See [docs/PROMPTS.md](./docs/PROMPTS.md). Want to see what changed recently? See [CHANGELOG.md](./CHANGELOG.md).
