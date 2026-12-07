# Start Here — Make a Game on Unreal Cloud

If you only read one file before building, read this one.

**Unreal Cloud** runs Unreal Engine 5.9, Godot 4.7, Unity 6, Blender 5.2.4, `forma`, `hullyeah`, `bonedry`, and `jolteon` on cloud GPUs—and includes `web_assets` to search and import free CC0 characters, 3D models, PBR materials, HDRI skies, and audio directly from the web (KayKit, OpenGameArt, Poly Haven, ambientCG, Openverse, and direct HTTPS URLs). You do not need to download a 50 GB engine or own a gaming PC; your AI coding agent talks to the cloud editor over MCP (`https://mcp.unrealcloud.ai/mcp`).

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
Check my Unreal Cloud connection with projects_list and room_status (do not start a VM yet). Then help me pick an engine, write a 1-page brief in docs/GAME.md, and shortlist free CC0 sky, ground, character, and prop assets with web_assets so our very first scene looks awesome right away—not grey walls—before we build gameplay on top.
```

**日本語:**
```text
まず VM は起動せずに projects_list と room_status で Unreal Cloud の接続確認をして。そのあと、エンジンを選んで docs/GAME.md に1ページの企画メモを作り、無料の web_assets で空・地面・キャラ・小物の候補を選んでから部屋を起動し、グレーの壁ではなく最初から見栄えの良いシーンを作って見せて。そこからゲーム性を足していこう。
```

> **Don't write code yourself?** Add this line to your first message:
> *"Explain each change in plain words and tell me exactly what to click or test."*

---

## Step 3: How a Session Works

1. **Pick an engine (if unsure):** See [docs/CHOOSING_AN_ENGINE.md](./docs/CHOOSING_AN_ENGINE.md) (UE 5.9 vs Godot 4.7 vs Unity 6).
2. **Plan, shortlist free assets, and draft initial code first (free):** Fill out [docs/GAME.md](./docs/GAME.md) and [docs/TASKS.md](./docs/TASKS.md), search free CC0 assets (`web_assets`), and queue initial C++ / Python / GDScript / C# files via `file_write` before calling `room_start`.
3. **See a real-looking world in the first 5–10 minutes, then check in every 10–15 minutes:** Right after `room_start`, your agent batch-imports the shortlisted sky, PBR surfaces, character, and landmark props, stages a lit scene, shows you a `room_screenshot`, and gives you a browser `view_link` right away. From there, it builds in short playable slices—**Look → Motion states (run/jump/aim) → Core action feel & SFX → Enemies & mission**—checking for leftover grey walls, cheap stand-ins, or missing animations at every checkpoint.
4. **Publish a playable Web link at milestones (optional — works with VM stopped):** When a build is ready to share or play later, ask your agent to export to the Web (`unreal_web_export`, `godot_export`, or `unity_build`) and publish it with `web_publish` to a public URL (`https://play.unrealcloud.ai/<id>/`). Anyone with the link can play in their browser even after the VM is stopped. *(Tip: use `view_link` for quick mid-session checks; the first Unreal Engine Web export takes ~5–15 minutes, so it's best when wrapping up a milestone.)*
5. **Save and stop when done (or when pausing for feedback):** Ask your agent to save all assets/scenes and call `room_stop` whenever you finish—or while taking a break to discuss next steps—so the VM stops immediately.

Need more prompt examples? See [docs/PROMPTS.md](./docs/PROMPTS.md).
