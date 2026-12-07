# Start Here — Make Any Game on Unreal Cloud

If you only read one file before building, read this one.

**Unreal Cloud** runs Unreal Engine 5.9, Godot 4.7, Unity 6, Blender 5.2.4, `forma`, `hullyeah`, `bonedry`, and `jolteon` on cloud GPUs—and includes `web_assets` to search and import free CC0 3D models, PBR materials, HDRI skies, and audio directly from the web (KayKit, OpenGameArt, Poly Haven, ambientCG, Openverse, and direct HTTPS URLs). You do not need to download a 50 GB engine or own a gaming PC; your AI coding agent talks to the cloud editor over MCP (`https://mcp.unrealcloud.ai/mcp`).

---

## Two Ways to Use This Starter

1. **Open this repository's root folder** in Claude Code, Codex CLI, Cursor, or Gemini CLI (project MCP configs, `AGENTS.md`, and skills load automatically).
2. **Or install globally so it works from ANY folder:**
   ```bash
   node scripts/install-global.mjs
   ```
   This copies the 4 Unreal Cloud skills into your user-level skill directories (`~/.claude/skills/`, `~/.agents/skills/`, `~/.gemini/skills/`) and saves `AGENTS.md` to `~/.unreal-cloud-starter/AGENTS.md` so you can use them in any project folder.

---

## Step 1: Connect (1 Minute, Free)

1. Make sure you have an [Unreal Cloud](https://app.unrealcloud.ai/) account.
2. Clone this repo (or click **Use this template** on GitHub) and open the folder in your AI agent:
   - **Claude Code:** `claude` → approve the `unreal-cloud` MCP server → sign in once in your browser.
   - **Codex CLI:** `codex mcp login unreal-cloud && codex`
   - **Cursor:** Open the folder → enable `unreal-cloud` in MCP settings → sign in once in your browser.
   - **Headless / SSH / no local browser?** Use the Device Code OAuth flow in [docs/AUTH_HEADLESS.md](./docs/AUTH_HEADLESS.md).

---

## Step 2: Send Your First Message (Free — No VM Started Yet)

Copy and paste this into your AI agent:

```text
Check my Unreal Cloud connection with projects_list and room_status (do not start a VM yet). Then ask what kind of game I want to make, help me pick an engine and write a 1-page brief in docs/GAME.md, and shortlist matching free CC0 assets with web_assets before we start a room.
```

**日本語:**
```text
まず VM は起動せずに projects_list と room_status で Unreal Cloud の接続確認をして。そのあと、どんなゲームを作りたいか聞いてからエンジンを選び、docs/GAME.md に1ページの企画メモを作って、合う無料素材を web_assets で探してから部屋を起動しよう。
```

> **Don't write code yourself?** Add this line to your first message:
> *"Explain each change in plain words and tell me exactly what to click or test."*

---

## Step 3: How a Session Works

1. **Pick an engine (if unsure):** See [docs/CHOOSING_AN_ENGINE.md](./docs/CHOOSING_AN_ENGINE.md) (UE 5.9 vs Godot 4.7 vs Unity 6).
2. **Plan, check requirements, and shortlist assets first (free):** Fill out [docs/GAME.md](./docs/GAME.md) and [docs/TASKS.md](./docs/TASKS.md), check engine-specific asset requirements for your game, search free CC0 assets (`web_assets`), and draft initial code/scripts before calling `room_start`. *(Note: brand-new projects need one initial boot+stop before offline `file_write` works.)*
3. **See a real-looking first slice in 5–10 minutes, then iterate every 10–15 minutes:** Right after `room_start`, build the core space and focal elements that fit your game (UE 5.9 starts on a minimal writable Blank C++ map at `/Game/Maps/Main`), check it with `room_screenshot` (or `godot_editor shot`), and open a browser `view_link` early. From there, iterate in short playable slices tailored to your game—checking in every 10–15 minutes.
4. **Publish a playable Web link at milestones (optional — works with VM stopped):** When a build is ready to share or play later, ask your agent to export to the Web (`unreal_web_export`, `godot_export`, or `unity_build`) and publish it with `web_publish` to a public URL (`https://play.unrealcloud.ai/<id>/`). Anyone with the link can play in their browser even after the VM is stopped. *(Tip: use `view_link` for quick mid-session checks; the first Unreal Engine Web export takes ~5–15 minutes, so it's best when wrapping up a milestone.)*
5. **Save and stop when done (or when pausing for feedback):** Ask your agent to save all assets/scenes (verifying saves succeeded) and call `room_stop` whenever you finish—or while taking a break to discuss next steps—so the VM stops immediately.

Need more prompt examples? See [docs/PROMPTS.md](./docs/PROMPTS.md). Want to see what changed recently? See [CHANGELOG.md](./CHANGELOG.md).
