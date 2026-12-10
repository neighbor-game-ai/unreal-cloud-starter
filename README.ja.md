# Unreal Cloud Starter（日本語）

[English README](./README.md)

**[Unreal Cloud](https://unrealcloud.ai/)**（`https://mcp.unrealcloud.ai/mcp`）を使って **Unreal Engine 5.9**・**Godot 4.7**・**Unity 6（BYOL）**・**Roblox Studio（自分のアカウント）** のゲームを **Claude Code**・**OpenCode**・**Codex CLI**・**Cursor**・**Gemini CLI** からすぐ作り始めるためのオープンソース雛形リポジトリです。ローカルにゲームエンジンをインストールする必要はありません。

> **Godot 4.7 で作りたい方へ：** Godot は専用の高速 8-vCPU ルームでファーストクラス対応しています（オフライン `.gd`/`.tscn`/`.tres` 編集・全機能 `godot_editor`・ネイティブ `scene_shot`・`playtest_start` 自動再生・高速 WebGL2 `godot_export`）。まず `guide(topic: "godot")`（[Web / raw](https://mcp.unrealcloud.ai/guides/godot)）または [Godot 用プロンプト例](./docs/PROMPTS.md#6-godot-47-workflows-offline-prep-lookdev-playtest--fast-web-export) をご覧ください。

初めての方は **[START_HERE.md](./START_HERE.md)** から読むのがおすすめです。上級者の方は不要な Skills や企画テンプレートを削除して最小構成（MCP 設定＋`AGENTS.md` のみ）として使うこともできます。

## 入っているもの

| パス | 役割 |
|---|---|
| `START_HERE.md` | 初心者向けの3ステップ導入ガイド（ルートを開く／グローバル導入→接続→最初のひと言） |
| `CHANGELOG.md` | 更新履歴・バージョン一覧 |
| `scripts/install-global.mjs` | 軽量 Skill トリガー・`AGENTS.md`・自動更新フックをユーザー領域へ導入し、どのフォルダからでも常に最新で効かせるスクリプト |
| `scripts/sync-global.mjs` | 依存ゼロの自動同期スクリプト（`~/.unreal-cloud-starter/sync.mjs`）。`https://mcp.unrealcloud.ai/starter/manifest.json` から最新の Skills と `AGENTS.md` を自動反映 |
| `.mcp.json` | Claude Code 用 MCP 設定（`https://mcp.unrealcloud.ai/mcp`・Streamable HTTP + OAuth 2.1） |
| `.codex/config.toml` | Codex CLI 用 MCP 設定（`https://mcp.unrealcloud.ai/mcp`） |
| `.cursor/mcp.json` | Cursor 用 MCP 設定（`https://mcp.unrealcloud.ai/mcp`） |
| `opencode.json` | OpenCode 用 MCP 設定（`https://mcp.unrealcloud.ai/mcp`） |
| `AGENTS.md` | 各エージェント共通の基本ルールと、Unreal Cloud MCP 正本ガイドへの参照表 |
| `CLAUDE.md` / `GEMINI.md` | 各エージェント用の入口（`AGENTS.md` を読み込み） |
| `.claude/skills/`・`.agents/skills/` | Unreal Cloud MCP の最新 `guide` トピックへ誘導する 9 つの軽量 Skill トリガー（文書の二重持ちなし） |
| `docs/GAME.md`・`docs/TASKS.md` | 任意の自由メモ＆タスクチェックリスト |
| `docs/PROMPTS.md` | そのまま貼って使えるサンプルプロンプト集 |
| `docs/ECOSYSTEM.md`・`docs/skills-catalog.json` | 外部 3D アセット系 MCP とオンデマンド導入できるコミュニティ Skills カタログ（`scripts/install-skill.mjs`） |

> **コツ・ガイドの正本（1 か所に集約）:** 詳細な運用手順・UE 5.9 の落とし穴・並列ワーカー・アセット処理・エンジン比較・ヘッドレス認証などのガイドは、すべて Unreal Cloud MCP 側（無料の `guide` ツール・`unreal-cloud://guides/*`・公開 URL **[mcp.unrealcloud.ai/guides](https://mcp.unrealcloud.ai/guides)**）に 1 か所で管理されています。このリポジトリ側に同じ内容を二重持ちしないため、古いクローンでも常に最新ガイドを参照できます。
>
> **Skills を入れたくない場合（上級者向け）**
> `.claude/skills/` と `.agents/skills/` は丸ごと削除しても問題ありません（スターター自体をクローンせずに使うこともできます）。`.mcp.json` / `.codex/config.toml` と `AGENTS.md` だけで動作します。

## 事前準備

1. **[app.unrealcloud.ai](https://app.unrealcloud.ai/)** にログインできる Unreal Cloud アカウント（招待コードをお持ちでない方は [unrealcloud.ai](https://unrealcloud.ai/) の待ちリストからご登録ください）。
2. 以下のいずれかの AI ツール：
   - [Claude Code](https://docs.anthropic.com/en/docs/claude-code)
   - [OpenCode](https://opencode.ai/)
   - [OpenAI Codex CLI](https://github.com/openai/codex)
   - [Cursor](https://cursor.com/)（または Streamable HTTP + OAuth 2.1 対応の MCP クライアント）

## クイックスタート

このリポジトリをクローン（または GitHub の **Use this template**）して、**必ずリポジトリのルートフォルダ**をお使いの AI エージェントで開きます（MCP 設定や Skills が自動で読み込まれます）。

### 最初のひと言（入口の 1 行）

お使いの AI エージェントにこの 1 行を貼り付けるだけで始められます（進め方は接続後に MCP の `guide(topic: "first-run")` から自動で案内されます）：

```text
Unreal Cloud（https://mcp.unrealcloud.ai/mcp）に接続して、初回ガイドに沿ってゲームを作って（未認証なら手動操作を求めず https://mcp.unrealcloud.ai/guides/headless-auth でチャット上に認証リンクを出して接続）。
```

### Claude Code

```bash
git clone https://github.com/neighbor-game-ai/unreal-cloud-starter.git
cd unreal-cloud-starter
claude
```

1. 初回起動時に `.mcp.json` の `unreal-cloud` サーバー利用を許可します。
2. ブラウザが開いたら一度だけ OAuth 承認を行います（以降 30 日間は自動更新されます）。
3. 「プロジェクト一覧と VM の状態を確認して」と伝えると、課金されない `projects_list` / `room_status` で接続確認ができます。

リポジトリをクローンせず CLI だけで **user スコープ**（どのフォルダでも有効）に追加する場合：

```bash
claude mcp add -s user --transport http unreal-cloud https://mcp.unrealcloud.ai/mcp
```

*（T3 Code などの非対話セッションや SSH 環境で `/mcp` 認証が開けない場合は、[mcp.unrealcloud.ai/guides/headless-auth](https://mcp.unrealcloud.ai/guides/headless-auth) の `connect.mjs` 手順を使うと、チャット上の 1 クリック承認リンクだけで接続でき、次回以降も user スコープで自動接続されます。）*

### Codex CLI

```bash
git clone https://github.com/neighbor-game-ai/unreal-cloud-starter.git
cd unreal-cloud-starter
codex mcp login unreal-cloud
codex
```

1. `codex mcp login unreal-cloud` で初回のみブラウザから OAuth 承認を行います。
2. このフォルダで `codex` を起動すると、`.codex/config.toml`・`AGENTS.md`・`.agents/skills/` が自動で読み込まれます。

リポジトリをクローンせず CLI だけで追加する場合：

```bash
codex mcp add unreal-cloud --url https://mcp.unrealcloud.ai/mcp
codex mcp login unreal-cloud
```

### Cursor

このフォルダを Cursor で開くと `.cursor/mcp.json` が読み込まれます。MCP 設定から `unreal-cloud` を有効にし、初回 OAuth 承認を行ってください。

### OpenCode

```bash
git clone https://github.com/neighbor-game-ai/unreal-cloud-starter.git
cd unreal-cloud-starter
opencode mcp auth unreal-cloud
opencode
```

`opencode.json` に `https://mcp.unrealcloud.ai/mcp` が事前設定されており、`AGENTS.md` と `.agents/skills/` も自動で読み込まれます。クローンせずに使う場合は `~/.config/opencode/opencode.json` の `mcp.servers["unreal-cloud"]` に `{ "type": "remote", "url": "https://mcp.unrealcloud.ai/mcp" }` を追加し、`opencode mcp auth unreal-cloud` を実行してください。

### どのフォルダからでも使う＆自動アップデート（グローバル導入）

`.claude/skills/`・`.agents/skills/`・`AGENTS.md` は、通常このリポジトリのルートフォルダを開いたときだけ読み込まれます。**どの作業フォルダからでも** Unreal Cloud の Skills とルールを効かせ、さらに MCP 更新時に手元も自動最新化するには、次を実行してください：

```bash
git clone https://github.com/neighbor-game-ai/unreal-cloud-starter.git
cd unreal-cloud-starter
node scripts/install-global.mjs
```

リポジトリをクローンせず 1 コマンドでグローバル導入する場合：

```bash
mkdir -p ~/.unreal-cloud-starter && curl -fsSL https://mcp.unrealcloud.ai/starter/sync.mjs -o ~/.unreal-cloud-starter/sync.mjs && node ~/.unreal-cloud-starter/sync.mjs --install-hooks
```

`https://mcp.unrealcloud.ai/starter/manifest.json` から最新の Skills と `AGENTS.md` を SHA-256 検証付きで取得し（オフライン時はローカルへ自動フォールバック）、検出されたユーザー領域（`~/.claude/skills/`・`~/.agents/skills/`・`~/.codex/skills/`・`~/.gemini/skills/`・`~/.cursor/skills/`）と `~/.unreal-cloud-starter/` に配置します。あわせて Claude Code・Cursor・Gemini CLI の `SessionStart` 自動同期フック（非ブロッキング・ETag 差分確認・`--no-auto-update` で無効化可）も登録されるため、MCP のアップデート後も手元が古いまま残りません。Codex CLI など他クライアントでも `node ~/.unreal-cloud-starter/sync.mjs`（または `--status`）でいつでも即時更新できます。`claude mcp add -s user --transport http unreal-cloud https://mcp.unrealcloud.ai/mcp` や `codex mcp add unreal-cloud --url https://mcp.unrealcloud.ai/mcp` と組み合わせると、どのフォルダからでもすぐ使えます。

### ブラウザ認可が使えない環境（SSH / リモート / コンテナ）

ローカルのブラウザへリダイレクト（`127.0.0.1`）できない環境では、公開ガイド **[Headless OAuth](https://mcp.unrealcloud.ai/guides/headless-auth)**（`curl -s https://mcp.unrealcloud.ai/guides/headless-auth`）のデバイスコード方式（RFC 8628）と `refresh_token` による自動更新手順を使ってください。

## 同梱 Skill トリガー（任意・正本参照型）

各 Skill は Unreal Cloud MCP の最新ガイド（`guide(topic)`・`unreal-cloud://guides/*`・`https://mcp.unrealcloud.ai/guides/*`）へ誘導する軽量トリガーのみで、中身をリポジトリに二重持ちしません。

1. **`unreal-cloud-workflow`** → `first-run` / `workflow` / `computer-use`（VM 内の画面操作・グリッド/ズーム・ウィンドウ操作・差分検知・クリップボード） / `playtest`（UE StartPIE・Godot F5 Play 両対応） / `web-publish` / `headless-auth` / `engines` / `feedback`（今後追加される MCP ガイドも自動反映）
2. **`unreal-engine-mcp`** → `ue-pitfalls` / `ue-scripting`（`scene_shot` ルックデブ含む） / `ue-render` / `ue-parallel` / `metahuman` / `animation` / `web-publish`
3. **`godot-engine`** → `godot`（オフライン `.gd`/`.tscn`/`.tres`・`godot_editor`・ネイティブ `scene_shot` 2D/3D＆`mode: "play"`・8-vCPU `llvmpipe`＆スマホ WASD 入力のコツ・`res://WebAssets/`・`Skeleton3D`・WebGL2 `godot_export`） / `first-run` / `game-feel` / `playtest` / `web-publish` / `assets` / `blender`
4. **`unity-byol`** → `godot-unity`（`unity_consent`・`unity_retry`・`unity_mcp`・`unity_build`） / `web-publish` / `engines`
5. **`roblox-studio`** → `roblox`（自分の Roblox アカウント・既定 ON の暗号化ログイン保持（管理画面で OFF／1 クリック削除可）・Studio 組み込み MCP `roblox_studio`・`Documents/Roblox Projects/` 永続保存・オフライン `.rbxlx`/`.luau`） / `game-feel` / `playtest` / `assets` / `blender` / `engines`（Roblox Studio 4シート共有 A16 スペック）
6. **`uefn`** → `uefn`（Unreal Editor for Fortnite・自分の Epic Games アカウントで `uefn_studio(action: "signin")` QR/リンクまたはコンソールからサインイン・既定 ON の暗号化ログイン保持（OFF／1 クリック削除可）・UEFN 内蔵 Unreal MCP `uefn_studio(mcp_list / mcp_call)`・`Documents/Fortnite Projects/` 永続保存・オフライン `.verse`/`.uefnproject` 編集・Connect to Platform 実機テスト） / `assets` / `blender` / `engines`
7. **`asset-pipeline`** → `assets`（`web_assets`・`fab`・`import_jobs`・`sculta`・`hullyeah`・`bonedry`・`jolteon`・`gltf_validate`・`asset_prep`） / `blender` / `metahuman` / `animation` / `ue-pitfalls` / `godot`
8. **`blender-modeling`** → `blender`（ヘッドレス Blender 5.2.4 `asset_prep` での数値先行 `parts.json`・モジュール分割スクリプト・インライン Cycles 四面図 `preview: true`・数値監査 `audit: true`・PBR ベイク＆エンジン出力） / `animation` / `assets`
9. **`game-feel`** → `game-feel`（型にはめないゲームフィール＆ポリッシュ：操作応答・イージング/バネ・ヒットストップ/打撃感・カメラ演出・接地 VFX・反応する UI・音響・酔い/点滅配慮トグル・`scene_shot`/`room_record`/`playtest_start` による Before/After 確認） / `ue-scripting` / `godot` / `playtest` / `assets`

## 外部の 3D アセット MCP・コミュニティ Skills との併用

Unreal Cloud には UE 5.9 公式 MCP・Unity 公式 MCP・Godot 操作・Roblox Studio（自分の Roblox アカウント＋Studio 組み込み MCP）・`web_assets`（KayKit・OpenGameArt・Poly Haven・ambientCG・Openverse・公開 HTTPS URL からの無料素材検索＆取り込み）・`fab`（連携時）・Blender 5.2.4・`sculta`（旧 `forma`）・`hullyeah`・`bonedry`・`jolteon`・`gltf_validate`・Git LFS が最初から入っているため、外部 MCP や外部 Skills は**既定では有効にしていません**。

ゲームの手応え・演出ポリッシュには、Unreal Cloud 独自の公式 Skill **`game-feel`**（`guide(topic: "game-feel")`）が最初から入っています。あわせて Tripo・Meshy・Itemsmith・Gobkit・Cozu・3D Texel などの外部 3D アセット系 MCP、コミュニティ製 UE Skills（`unreal-best-practices` / `unreal-gas` / `unreal-pcg-python`）、または任意の非公式日本語企画レビュー Skill **[kociden/sakurai-skill](https://github.com/kociden/sakurai-skill)** を併用したい場合は、**[docs/ECOSYSTEM.md](./docs/ECOSYSTEM.md)** と **[docs/skills-catalog.json](./docs/skills-catalog.json)** を参照してください。外部 Skills は同梱せず、必要なときに AI が許可を確認したうえでユーザー領域（`~/.claude/skills/` 等）へ `node scripts/install-skill.mjs <id>` で取り込んで使えます。

## 最初のプロンプト例

何から頼めばよいか迷ったら **[docs/PROMPTS.md](./docs/PROMPTS.md)** からコピペして試せます。

## 運営・ライセンス・商標表記

- **運営**: 株式会社 NEIGHBOR（NEIGHBOR Inc.）
- **ライセンス**: [MIT](./LICENSE)
- **サービス**: [https://unrealcloud.ai/](https://unrealcloud.ai/) · [管理画面](https://app.unrealcloud.ai/)

---

Unreal® and Unreal Engine® are trademarks or registered trademarks of Epic Games, Inc. in the United States of America and elsewhere. GODOT is a registered trademark of the Godot Foundation. Unity is a trademark or registered trademark of Unity Technologies or its affiliates. Roblox and Roblox Studio are registered trademarks of Roblox Corporation. Blender is a registered trademark of the Blender Foundation.

本サービスおよび本リポジトリは Epic Games, Inc.、Godot Foundation、Unity Technologies、Roblox Corporation、Blender Foundation の公式・提携サービスではありません。
