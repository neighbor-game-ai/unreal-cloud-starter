# Start Here — Make a Game on Unreal Cloud

If you only read one file before building, read this one.

**Unreal Cloud** runs Unreal Engine 5.9, Godot 4.7, Unity 6, Blender 5.2.4, and `forma` on cloud GPUs—and includes `web_assets` to search and import free CC0 3D models, PBR materials, HDRI skies, and audio directly from the web. You do not need to download a 50 GB engine or own a gaming PC; your AI coding agent talks to the cloud editor over MCP (`https://mcp.unrealcloud.ai/mcp`).

---

## The One Important Rule

**Always open this repository's root folder** in Claude Code, Codex CLI, or Cursor.

Why:
- Project MCP configs live at the root (`.mcp.json`, `.codex/config.toml`, `.cursor/mcp.json`).
- Shared rules (`AGENTS.md`) and optional skills (`.claude/skills/`, `.agents/skills/`) load automatically from the root.

---

## Step 1: Connect (1 Minute, Free)

1. Make sure you have an [Unreal Cloud](https://app.unrealcloud.ai/) account.
2. Clone this repo (or click **Use this template** on GitHub) and open the folder in your AI agent:
   - **Claude Code:** `claude` → approve the `unreal-cloud` MCP server → sign in once in your browser.
   - **Codex CLI:** `codex mcp login unreal-cloud && codex`
   - **Cursor:** Open the folder → enable `unreal-cloud` in MCP settings → sign in once in your browser.

---

## Step 2: Send Your First Message (Free — No VM Started Yet)

Copy and paste this into your AI agent:

```text
Check my Unreal Cloud connection with projects_list and room_status (do not start a VM yet). Then help me pick an engine and write a 1-page game brief in docs/GAME.md before we boot a cloud room.
```

**日本語:**
```text
まず VM は起動せずに projects_list と room_status で Unreal Cloud の接続確認をして。そのあと、エンジンを選んで docs/GAME.md に1ページの企画メモを作ってからクラウド部屋を起動しよう。
```

> **Don't write code yourself?** Add this line to your first message:
> *"Explain each change in plain words and tell me exactly what to click or test."*

---

## Step 3: How a Session Works

1. **Pick an engine (if unsure):** See [docs/CHOOSING_AN_ENGINE.md](./docs/CHOOSING_AN_ENGINE.md) (UE 5.9 vs Godot 4.7 vs Unity 6).
2. **Write a short plan first (free):** Fill out [docs/GAME.md](./docs/GAME.md) and break your first playable milestone into small steps in [docs/TASKS.md](./docs/TASKS.md). Planning before `room_start` saves GPU billing and prevents messy projects.
3. **Build one small step at a time:** Your agent boots the cloud room (`room_start`), builds one step (pulling free CC0 models, PBR materials, HDRIs, or SFX with `web_assets` or creating custom props with `forma` when needed), checks it visually with a screenshot, and gives you a browser link (`view_link`) so you can playtest it directly.
4. **Save and stop when done:** Ask your agent to save all assets/scenes and call `room_stop` when you finish so billing stops immediately.

Need more prompt examples? See [docs/PROMPTS.md](./docs/PROMPTS.md).
