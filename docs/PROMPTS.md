# Starter Prompts

Copy and paste any of these into Claude Code, Codex, or Cursor after connecting to `https://mcp.unrealcloud.ai/mcp`.

---

## 1. First Connection Check (Free — No VM Start)

**English:**
> Check my Unreal Cloud connection using `projects_list` and `room_status`. Do not start a VM yet. Tell me what projects I have and ask what I want to build.

**日本語:**
> `projects_list` と `room_status` で Unreal Cloud の接続確認をして。まだ VM は起動しないで、今あるプロジェクト一覧と状態を報告して。

---

## 2. Start a New Game From Your Own Idea (Plan First, Then Visual Slice)

**English:**
> Before starting a VM, help me plan my game in `docs/GAME.md` (I want to make `<your game idea—e.g., a city driving game / physics puzzle / cozy builder / 2D arcade / 3D world>`). Check what engine and asset requirements fit this game, shortlist matching free CC0 assets with `web_assets` (`action: "search"`), and show me the plan. Once I approve, create the project, start the room, build a recognizable first playable scene right away, and send me a `room_screenshot` and browser `view_link`.

**日本語:**
> まず VM は起動せずに、`docs/GAME.md` で作りたいゲーム（例：街のドライブゲーム・物理パズル・街づくり・2D アーケード・3D 探索など）の企画を一緒に整理して。このゲームに合うエンジンと必要な素材要件を確認し、無料の `web_assets`（`action: "search"`）で合いそうな素材の候補を出して。OK を出したらプロジェクトを作って部屋を起動し、最初の見栄えと手触りが分かるシーンを組んで `room_screenshot` とブラウザの `view_link` を出して。

---

## 3. Search & Import Free CC0 Web Assets (`web_assets`)

**English:**
> Before starting a VM, use `web_assets` (`action: "search"`) for free to find assets matching my scene—for example, a sunset HDRI sky, asphalt or cobblestone PBR materials (`polyhaven` / `ambientcg`), environment props, and matching sound effects (`openverse`). Show me the top picks; once I approve, start the room and import them in small batches into `/Game/WebAssets`.

**日本語:**
> まず VM を起動せずに無料で `web_assets`（`action: "search"`）を使い、今回のシーンに合う素材（例：夕焼けの HDRI 空、舗装や石畳の PBR マテリアル、背景小物、効果音など）を探して候補を見せて。OK を出したら部屋を起動して `/Game/WebAssets` に少しずつ取り込んで。

---

## 4. Generate a 3D Prop with `forma` + Blender and Import to UE

**English:**
> In my running room, use `forma` to generate a stylized sci-fi crate with `preview: true` so we can inspect the 4-view render first. Once it looks good, export it to `SourceAssets/scifi_crate.glb`, import it into `/Game/Models`, place it in my map (e.g., `/Game/Maps/Main`), and save the asset and level.

**日本語:**
> 起動中の部屋で、`forma` を使って SF 風の木箱を作り、`preview: true` で 4 面プレビューを見せて。問題なければ `SourceAssets/scifi_crate.glb` に書き出して `/Game/Models` にインポートし、レベル（例: `/Game/Maps/Main`）に配置して保存して。

---

## 5. Offline Code Edit (Free — No VM Required)

**English:**
> Without starting a VM, list the files in my project (`files_list`), inspect the `Source/` folder, and explain the project structure.

**日本語:**
> VM を起動せずに `files_list` でプロジェクトのファイル一覧を見て、`Source/` の構成を教えて。

---

## 6. Godot 4.7 Quick Start

**English:**
> Create a Godot project called `Arcade2D`, start a Godot room, inspect the scene tree with `godot_editor`, and create a simple playable scene. Show me a viewport screenshot (`op: "shot"`).

**日本語:**
> `Arcade2D` という Godot プロジェクトを作って Godot の部屋を起動し、`godot_editor` でシンプルな遊べるシーンを作って。ビューポートのスクショ（`op: "shot"`）も見せて。

---

## 7. Unity 6 Quick Start (BYOL)

**English:**
> Create a Unity project called `UnityProto` and start a Unity room. Guide me through Unity ID sign-in if needed, ask before accepting Unity Personal terms, and once `editor_open` is ready, list the available `unity_mcp` tools.

**日本語:**
> `UnityProto` という Unity プロジェクトを作って Unity の部屋を起動して。Unity ID サインインが必要なら案内して、規約同意が必要なら必ず私に確認してから進めて。`editor_open` になったら `unity_mcp` で使える道具一覧を確認して。

---

## 8. Polish Game Feel with an Opt-In External Skill (e.g., `sakurai`)

**English:**
> Check `docs/skills-catalog.json` for a game-feel or UE5 best-practices skill that fits my current prototype. Ask my permission first (showing the upstream repo and license), install it into my user-level skills folder with `scripts/install-skill.mjs`, read it, and propose concrete improvements for my running Unreal Cloud level.

**日本語:**
> このゲームの手応え（演出・操作感・テンポ）を良くしたい。`docs/skills-catalog.json` に合う任意 Skill（例: `sakurai`）があれば、導入元のリポジトリとライセンスを確認させてからユーザー領域に入れて読み込み、今のレベルへの具体的な改善案を出して。

---

## 9. Export & Publish a Playable Web Link (`web_publish`)

**English:**
> Export my current project for the Web (`unreal_web_export` / `godot_export` / `unity_build`), publish it with `web_publish` so anyone can play at `https://play.unrealcloud.ai/<id>/`, and then save all assets and stop the room (`room_stop`) so people can keep playing without keeping a VM running.

**日本語:**
> 今のプロジェクトを Web 書き出し（`unreal_web_export` / `godot_export` / `unity_build`）して、`web_publish` で誰でも遊べる公開 URL（`https://play.unrealcloud.ai/<id>/`）を作って。公開できたらアセットを保存して `room_stop` で VM を止めて（VM を止めた後もブラウザで遊べるようにしたい）。
