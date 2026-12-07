# Starter Prompts

Copy and paste any of these into Claude Code, Codex, or Cursor after connecting to `https://mcp.unrealcloud.ai/mcp`.

---

## 1. First Connection Check (Free — No VM Start)

**English:**
> Check my Unreal Cloud connection using `projects_list` and `room_status`. Do not start a VM yet. Tell me what projects I have and ask what I want to build.

**日本語:**
> `projects_list` と `room_status` で Unreal Cloud の接続確認をして。まだ VM は起動しないで、今あるプロジェクト一覧と状態を報告して。

---

## 2. Create a Playable Unreal Engine 5.9 Prototype

**English:**
> Create a new Unreal Engine project called `ArenaProto`, start the room, and build a small playable arena level with a floor, walls, lighting, and a player start. Capture a screenshot for me to review, generate a `view_link` so I can test it in my browser, and stop the room once I say I'm done.

**日本語:**
> `ArenaProto` という Unreal Engine プロジェクトを作って VM を起動し、床・壁・ライティング・PlayerStart がある小さな試作レベルを作って。スクリーンショットで進捗を見せつつ、ブラウザから触れる `view_link` を出して。終わったら声をかけるのでその時に保存して VM を止めて。

---

## 3. Search & Import Free CC0 Web Assets (`web_assets`)

**English:**
> Before starting a VM, use `web_assets` (`action: "search"`) for free to find a cobblestone PBR material, a sunset HDRI sky, a wooden prop model, and a sword sound effect. Show me the top picks; once I approve, start the room and batch-import them into `/Game/WebAssets`.

**日本語:**
> まず VM を起動せずに無料で `web_assets`（`action: "search"`）を使い、石畳の PBR マテリアル・夕焼けの HDRI 空・木製プロップの 3D モデル・剣の効果音を探して候補を見せて。OK を出したら部屋を起動して `/Game/WebAssets` にまとめて取り込んで。

---

## 4. Generate a 3D Prop with `forma` + Blender and Import to UE

**English:**
> In my running room, use `forma` to generate a stylized sci-fi crate with `preview: true` so we can inspect the 4-view render first. Once it looks good, export it to `SourceAssets/scifi_crate.glb`, import it into `/Game/Models`, place it in the current level, and save the asset and level.

**日本語:**
> 起動中の部屋で、`forma` を使って SF 風の木箱を作り、`preview: true` で 4 面プレビューを見せて。問題なければ `SourceAssets/scifi_crate.glb` に書き出して `/Game/Models` にインポートし、レベルに配置して保存して。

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
> このゲームの手応え（ヒットストップ・演出・操作感）を良くしたい。`docs/skills-catalog.json` に合う任意 Skill（例: `sakurai`）があれば、導入元のリポジトリとライセンスを確認させてからユーザー領域に入れて読み込み、今のレベルへの具体的な改善案を出して。
