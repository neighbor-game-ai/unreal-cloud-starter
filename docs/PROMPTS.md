# Starter Prompts

Copy and paste any of these into Claude Code, Codex, or Cursor after connecting to `https://mcp.unrealcloud.ai/mcp`.

---

## 0. One-Line Entry (New Game via First-Run MCP Guide)

**English:**
> Connect to Unreal Cloud (https://mcp.unrealcloud.ai/mcp) and follow the first-run guide to build a game.

**日本語:**
> Unreal Cloud（https://mcp.unrealcloud.ai/mcp）に接続して、初回ガイドに沿ってゲームを作って。

---

## 1. First Connection Check (Free — No VM Start)

**English:**
> Check my Unreal Cloud connection using `projects_list` and `room_status`. Do not start a VM yet. Tell me what projects I have and wait for what I want to work on.

**日本語:**
> `projects_list` と `room_status` で Unreal Cloud の接続確認をして。まだ VM は起動しないで、今あるプロジェクト一覧と状態を報告して。

---

## 2. Start a New Project From Your Idea (Free Before `room_start`)

**English:**
> Before starting a VM, let's talk through what I want to build: `<describe your idea in your own words>`. Suggest an engine and any setup or asset considerations if relevant, and wait for my go-ahead before creating a project or calling `room_start`.

**日本語:**
> まだ VM は起動せずに、作りたいもの（`<作りたいものを自由に書く>`）を一緒に整理して。必要ならエンジンの候補や進め方を提案して、こちらの OK が出てからプロジェクト作成と `room_start` を進めて。

---

## 3. Visually Search & Stage Free Assets Offline (`fab` / `web_assets`)

**English:**
> Before starting a VM, search for `<describe the models, textures, HDRIs, or audio you need>` using `fab` (`action: "search"`, `preview: true`) and/or `web_assets` (`action: "search"`, `preview: true`) for free so we can inspect the visual thumbnails, poly counts, and licenses first. Once I pick what fits, stage them offline into `SourceAssets/`.

**日本語:**
> まず VM を起動せずに無料で `fab`（`action: "search"`, `preview: true`）や `web_assets`（`action: "search"`, `preview: true`）を使い、`<欲しいモデル・テクスチャ・HDRI・音などの内容>`を探してサムネイル画像・ライセンス・サイズを見ながら候補を絞って。選んだものだけオフラインで `SourceAssets/` に取り込んで。

---

## 3b. Lock an In-Game Lookdev Camera & Compare Swaps Fast (`scene_shot`)

**English:**
> Lock our actual in-game camera framing with `scene_shot(save_bookmark: "main_cam")`, and whenever you swap an asset, material, foliage, or lighting setup, verify the change in-camera using `scene_shot(bookmark: "main_cam", compare_previous: true)` instead of repeating StartPIE / screenshot / StopPIE cycles.

**日本語:**
> `scene_shot(save_bookmark: "main_cam")` で実際のゲーム内カメラの 1 カットを基準として保存して。以降、素材・マテリアル・植生・ライティングを差し替えるたびに、PIE 再生の往復ではなく `scene_shot(bookmark: "main_cam", compare_previous: true)` で Before/After を確認して合否を決めて。

---

## 3c. Polish Game Feel & Compare Before/After (`game-feel`)

**English:**
> Follow `guide(topic: "game-feel")` to improve the tactile feel of `<describe the core action or feel to sharpen>`. First capture a raw "Before" baseline clip using `scene_shot(mode: "pie", record_sec: 2.0, fps: 6, ...)` or `room_record(..., duration_sec: 2.0, fps: 6, format: "filmstrip")`, add only the feedback layers that fit this game's tone behind a clean toggle/comfort config (responsiveness, easing/springs, hitstop/impact contrast, camera response, world-grounded VFX, reactive UI, or CC0 SFX), record an identical "After" clip to compare side-by-side, and then run `playtest_start` so I can feel the difference live.

**日本語:**
> `guide(topic: "game-feel")` に沿って、`<手応えや操作感を良くしたいコアアクション>` のゲームフィールを磨き込んで。まず `scene_shot(mode: "pie", record_sec: 2.0, fps: 6, ...)` か `room_record(..., duration_sec: 2.0, fps: 6, format: "filmstrip")` で現状の Before を記録してから、このゲームの雰囲気に合う演出レイヤーだけをオン/オフ＆軽減設定つきで加え、同じ入力で After を録って並べて比較し、最後に `playtest_start` で実際に触って確かめられるようにして。

---

## 4. Generate a 3D Mesh with `sculta` and Import to UE

**English:**
> Using `sculta` (works offline without starting a VM, or inside my running room), generate `<describe the object>` with `preview: true` so we can inspect the 4-view render first. Once it looks good, export it to `SourceAssets/<name>.glb`, import it into `/Game/Models`, place it in my map (e.g., `/Game/Maps/Main`), and save the asset and level.

**日本語:**
> `sculta` を使って（VM なしのオフラインでも起動中の部屋でも可）、`<作りたい形状>` を作り、`preview: true` で 4 面プレビューを見せて。問題なければ `SourceAssets/<name>.glb` に書き出して `/Game/Models` にインポートし、レベル（例: `/Game/Maps/Main`）に配置して保存して。

---

## 4b. Model & Bake a Custom 3D Asset in Headless Blender 5.2.4 (`asset_prep` — Free Offline or GPU)

**English:**
> Follow `guide(topic: "blender")` to model `<describe the prop, structure, or vehicle and its target dimensions>` in headless Blender 5.2.4 via `asset_prep` (offline without starting a VM first). Start by writing `SourceAssets/<Asset>/parts.json` (cm dimensions, parent attachments, materials) for my review before building modular `bmesh` scripts, inspect each step with `preview: true` + `audit: true` (max 3 measured critique/fix rounds), bake any procedural materials to packed PBR textures, validate with `gltf_validate`, and export a clean single-mesh `.glb` ready for my engine.

**日本語:**
> `guide(topic: "blender")` に沿って、まず VM を起動せずオフラインでヘッドレス Blender 5.2.4（`asset_prep`）を使い `<作りたいプロップ・建物・乗り物と実寸の目安>` を作って。最初に `SourceAssets/<Asset>/parts.json`（cm 寸法・親パーツ・材質）を出して確認させてからモジュール分割した `bmesh` スクリプトで組み、`preview: true`＋`audit: true` で四面図と数値監査を見ながら最大 3 ラウンドまで調整し、プロシージャル材質は PBR ベイク＋単一メッシュ `.glb` 書き出しと `gltf_validate` 検証まで進めて。

---

## 5. Offline Code Edit (Free — No VM Required)

**English:**
> Without starting a VM, list the files in my project (`files_list`), inspect the `Source/` folder, and explain the project structure.

**日本語:**
> VM を起動せずに `files_list` でプロジェクトのファイル一覧を見て、`Source/` の構成を教えて。

---

## 6. Godot 4.7 Quick Start

**English:**
> Create a Godot project called `MyGodotProject`, start a Godot room, inspect the scene tree with `godot_editor`, and show me a viewport screenshot (`op: "shot"`).

**日本語:**
> `MyGodotProject` という Godot プロジェクトを作って Godot の部屋を起動し、`godot_editor` でシーン構成を確認してビューポートのスクショ（`op: "shot"`）を見せて。

---

## 7. Unity 6 Quick Start (BYOL)

**English:**
> Create a Unity project called `UnityProto` and start a Unity room. Guide me through Unity ID sign-in if needed, ask before accepting Unity Personal terms, and once `editor_open` is ready, list the available `unity_mcp` tools.

**日本語:**
> `UnityProto` という Unity プロジェクトを作って Unity の部屋を起動して。Unity ID サインインが必要なら案内して、規約同意が必要なら必ず私に確認してから進めて。`editor_open` になったら `unity_mcp` で使える道具一覧を確認して。

---

## 7b. Roblox Studio Quick Start (BYO Account & Studio MCP)

**English:**
> Read `guide(topic: "roblox")`, create a Roblox project called `RobloxProto`, and start a Roblox Studio room. Share a `view_link` so I can sign in with my own Roblox account and turn on "Enable Studio as MCP server", then list available tools via `roblox_studio(action: "mcp_list")`.

**日本語:**
> `guide(topic: "roblox")` を確認してから `RobloxProto` という Roblox プロジェクトを作って Roblox Studio の部屋を起動して。自分の Roblox アカウントでサインインして「Enable Studio as MCP server」を有効にできるよう `view_link` を渡して、準備できたら `roblox_studio(action: "mcp_list")` で使えるツール一覧を確認して。

---

## 8. Install an Opt-In External Skill (e.g., `sakurai`)

**English:**
> Check `docs/skills-catalog.json` for an external skill that fits what I'm working on. Ask my permission first (showing the upstream repo and license), install it into my user-level skills folder with `scripts/install-skill.mjs`, read it, and apply its guidance to my current project.

**日本語:**
> 今の制作に合う任意 Skill（例: `sakurai` 等）が `docs/skills-catalog.json` にあれば、導入元のリポジトリとライセンスを確認させてからユーザー領域に入れて読み込み、今のプロジェクトへの改善案を出して。

---

## 9. Playtest Live on Unreal Cloud Right Now (PC or Smartphone — `playtest_start`)

**English:**
> I want to playtest `<project name or current project>` right now. Do not open the web console in a browser or ask me to click buttons—start the VM, Editor, and Play mode yourself using `playtest_start` and give me the clickable `view_link` URL (works on PC and smartphone).

**日本語:**
> `<プロジェクト名、または今のプロジェクト>` を今すぐプレイテストしたい。ブラウザで管理画面を開いたり私に手動操作を求めたりせず、あなた自身で `playtest_start` を使って VM・Editor・ゲーム再生まで起動し、PC でもスマホでもそのまま遊べる `view_link` の URL を渡して。

---

## 10. Export & Publish a Playable Web Link (`web_publish`)

**English:**
> Export my current project for the Web (`unreal_web_export` / `godot_export` / `unity_build`), publish it with `web_publish` so anyone can play at `https://play.unrealcloud.ai/<id>/`, and then save all assets and stop the room (`room_stop`) so people can keep playing without keeping a VM running.

**日本語:**
> 今のプロジェクトを Web 書き出し（`unreal_web_export` / `godot_export` / `unity_build`）して、`web_publish` で誰でも遊べる公開 URL（`https://play.unrealcloud.ai/<id>/`）を作って。公開できたらアセットを保存して `room_stop` で VM を止めて（VM を止めた後もブラウザで遊べるようにしたい）。
