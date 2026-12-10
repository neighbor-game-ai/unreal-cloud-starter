# Starter Prompts

Copy and paste any of these into Claude Code, Codex, or Cursor after connecting to `https://mcp.unrealcloud.ai/mcp`.

---

## 0. One-Line Entry (New Game via First-Run MCP Guide)

**English:**
> Connect to Unreal Cloud (https://mcp.unrealcloud.ai/mcp) and follow the first-run guide to build a game (if not authenticated yet, do not ask for manual terminal setup—use https://mcp.unrealcloud.ai/guides/headless-auth to show an approval link in chat and connect).

**日本語:**
> Unreal Cloud（https://mcp.unrealcloud.ai/mcp）に接続して、初回ガイドに沿ってゲームを作って（未認証なら手動操作を求めず https://mcp.unrealcloud.ai/guides/headless-auth でチャット上に認証リンクを出して接続）。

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

## 3b. Lock an In-Game Lookdev Camera & Compare Swaps Fast (`scene_shot` — UE 5.9 & Godot 4.7)

**English:**
> Lock our actual in-game camera framing with `scene_shot(save_bookmark: "main_cam")` (works natively on both UE 5.9 and Godot 4.7), and whenever you swap an asset, material, foliage, or lighting setup, verify the change in-camera using `scene_shot(bookmark: "main_cam", compare_previous: true)` instead of repeating Play / screenshot / Stop cycles.

**日本語:**
> `scene_shot(save_bookmark: "main_cam")`（UE 5.9・Godot 4.7 両対応）で実際のゲーム内カメラの 1 カットを基準として保存して。以降、素材・マテリアル・植生・ライティングを差し替えるたびに、再生の往復ではなく `scene_shot(bookmark: "main_cam", compare_previous: true)` で Before/After を確認して合否を決めて。

---

## 3c. Polish Game Feel & Compare Before/After (`game-feel`)

**English:**
> Follow `guide(topic: "game-feel")` to improve the tactile feel of `<describe the core action or feel to sharpen>`. First capture a raw "Before" baseline clip using `scene_shot(mode: "pie" | "play", record_sec: 2.0, fps: 6, ...)` (UE `"pie"` / Godot `"play"`) or `room_record(..., duration_sec: 2.0, fps: 6, format: "filmstrip")`, add only the feedback layers that fit this game's tone behind a clean toggle/comfort config (responsiveness, easing/springs, hitstop/impact contrast, camera response, world-grounded VFX, reactive UI, or CC0 SFX), record an identical "After" clip to compare side-by-side, and then run `playtest_start` so I can feel the difference live.

**日本語:**
> `guide(topic: "game-feel")` に沿って、`<手応えや操作感を良くしたいコアアクション>` のゲームフィールを磨き込んで。まず `scene_shot(mode: "pie" | "play", record_sec: 2.0, fps: 6, ...)`（UE は `"pie"`、Godot は `"play"`）か `room_record(..., duration_sec: 2.0, fps: 6, format: "filmstrip")` で現状の Before を記録してから、このゲームの雰囲気に合う演出レイヤーだけをオン/オフ＆軽減設定つきで加え、同じ入力で After を録って並べて比較し、最後に `playtest_start` で実際に触って確かめられるようにして。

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

## 5. Offline Code & Scene Edit (Free — No VM Required)

**English:**
> Without starting a VM, list the files in my project (`files_list`), inspect the scripts/code (`Source/` in UE, `project.godot` / `.gd` / `.tscn` / `.tres` in Godot, or `.rbxlx` / `.luau` in Roblox), and explain the project structure.

**日本語:**
> VM を起動せずに `files_list` でプロジェクトのファイル一覧を見て、コードやシーン構成（UE なら `Source/`、Godot なら `project.godot`・`.gd`・`.tscn`・`.tres`、Roblox なら `.rbxlx`・`.luau`）を教えて。

---

## 6. Godot 4.7 Workflows (Offline Prep, Lookdev, Playtest & Fast Web Export)

### 6a. Offline `.gd` / `.tscn` Creation Before Booting (Free)

**English:**
> Read `guide(topic: "godot")`. Create a Godot 4.7 project called `MyGodotProject` and—without starting a VM yet—author the initial `project.godot` (keeping `gl_compatibility`, preserving `addons/uc_editor_bridge/plugin.cfg` in `[editor_plugins]`, and binding WASD alongside Arrow keys for mobile playtesting), main `.tscn` scene, and `.gd` scripts offline via `file_write`, and stage any needed CC0 assets via `web_assets(action: "search", preview: true)`. Wait for my go-ahead before calling `room_start`.

**日本語:**
> `guide(topic: "godot")` を読んで。`MyGodotProject` という Godot 4.7 プロジェクトを作り、まだ VM を起動せずに `file_write` で初期の `project.godot`（`gl_compatibility` 維持・`[editor_plugins]` の `addons/uc_editor_bridge/plugin.cfg` 保持・スマホ仮想パッド用に WASD もバインド）・メイン `.tscn` シーン・`.gd` スクリプトをオフライン作成し、必要な CC0 素材を `web_assets(action: "search", preview: true)` で候補出しして。`room_start` の前に確認させて。

### 6b. Godot 4.7 Lookdev (`scene_shot`), Asset Import & Live Playtest (`playtest_start`)

**English:**
> Follow `guide(topic: "godot")`: import `<chosen web_assets / sculta / Blender .glb assets>` (`res://WebAssets/` or `res://assets/` + `godot_editor(op: "rescan")`), assemble the scene (setting `owner = root` in any `run` script and calling `save_scene`), lock a gameplay camera via `scene_shot(save_bookmark: "main_cam")`, show me a `compare_previous: true` real-engine check, and then run `playtest_start` so I can test it live via `view_link` on PC or phone.

**日本語:**
> `guide(topic: "godot")` に沿って `<選んだ web_assets / sculta / Blender の .glb 素材>` を取り込み（`res://WebAssets/` または `res://assets/`＋`godot_editor(op: "rescan")`）、シーンを組んで（`run` 時は `owner = root` 設定と `save_scene` を徹底）、`scene_shot(save_bookmark: "main_cam")` でカメラを固定して `compare_previous: true` の実機確認を見せて。OK が出たら `playtest_start` で PC・スマホからすぐ遊べる `view_link` を渡して。

### 6c. Godot 4.7 Fast WebGL2 Export & Public Playable URL (`godot_export` + `web_publish`)

**English:**
> Verify my Godot 4.7 project saves cleanly (`godot_editor(op: "save_scene")`), run `godot_export` (with mobile VRAM compression enabled and `gl_compatibility`), inspect with `web_publish(action: "check")`, publish a public URL via `web_publish`, and stop the room (`room_stop`) once verified.

**日本語:**
> Godot 4.7 のシーンを `godot_editor(op: "save_scene")` で保存してから、`godot_export`（モバイル VRAM 圧縮・`gl_compatibility`）で Web 書き出しを実行して。`web_publish(action: "check")` で事前確認したうえで `web_publish` で公開 URL を発行し、確認できたら `room_stop` で VM を止めて。

---

## 7. Unity 6 Quick Start (BYOL)

**English:**
> Create a Unity project called `UnityProto` and start a Unity room. Guide me through Unity ID sign-in if needed, ask before accepting Unity Personal terms, and once `editor_open` is ready, list the available `unity_mcp` tools.

**日本語:**
> `UnityProto` という Unity プロジェクトを作って Unity の部屋を起動して。Unity ID サインインが必要なら案内して、規約同意が必要なら必ず私に確認してから進めて。`editor_open` になったら `unity_mcp` で使える道具一覧を確認して。

---

## 7b. Roblox Studio Quick Start (BYO Account & Studio MCP)

**English:**
> Read `guide(topic: "roblox")`, create a Roblox project called `RobloxProto`, and start a Roblox Studio room. Show me a Quick Sign-in QR code via `roblox_studio(action: "quick_signin")` (or share a `view_link`) so I can sign in with my own Roblox account—Studio MCP is auto-enabled—then list available tools via `roblox_studio(action: "mcp_list")`.

**日本語:**
> `guide(topic: "roblox")` を確認してから `RobloxProto` という Roblox プロジェクトを作って Roblox Studio の部屋を起動して。自分の Roblox アカウントでサインインできるよう `roblox_studio(action: "quick_signin")` の QR コード（または `view_link`）を案内して、自動有効化される Studio MCP が準備できたら `roblox_studio(action: "mcp_list")` で使えるツール一覧を確認して。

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
