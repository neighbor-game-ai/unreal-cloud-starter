# Unreal Cloud Starter（日本語）

[English README](./README.md)

**[Unreal Cloud](https://unrealcloud.ai/)**（`https://mcp.unrealcloud.ai/mcp`）を **Claude Code**・**Codex CLI**・**Cursor**・**Gemini CLI** からすぐ使い始めるためのオープンソース雛形リポジトリです。ローカルにゲームエンジンをインストールする必要はありません。

初めての方は **[START_HERE.md](./START_HERE.md)** から読むのがおすすめです。上級者の方は不要な Skills や企画テンプレートを削除して最小構成（MCP 設定＋`AGENTS.md` のみ）として使うこともできます。

## 入っているもの

| パス | 役割 |
|---|---|
| `START_HERE.md` | 初心者向けの3ステップ導入ガイド（ルートを開く／グローバル導入→接続→最初のひと言） |
| `CHANGELOG.md` | 更新履歴・バージョン一覧 |
| `docs/AUTH_HEADLESS.md` | ブラウザ認可が使えない環境（SSH / コンテナ等）向けのデバイスコード認証・`refresh_token` 更新手順 |
| `scripts/install-global.mjs` | 同梱 Skills と `AGENTS.md` をユーザー領域へ導入し、どのフォルダからでも効かせるスクリプト |
| `.mcp.json` | Claude Code 用 MCP 設定（`https://mcp.unrealcloud.ai/mcp`・Streamable HTTP + OAuth 2.1） |
| `.codex/config.toml` | Codex CLI 用 MCP 設定（`https://mcp.unrealcloud.ai/mcp`） |
| `.cursor/mcp.json` | Cursor 用 MCP 設定（`https://mcp.unrealcloud.ai/mcp`） |
| `AGENTS.md` | 各エージェント共通の基本ルール（課金防止・タスク別参照表・制作ループ・UE 5.9 の注意点） |
| `CLAUDE.md` / `GEMINI.md` | 各エージェント用の入口（`AGENTS.md` を読み込み） |
| `.claude/skills/`・`.agents/skills/` | 4 つの小さな Skills（VM 運用・UE 5.9 MCP・`web_assets`＋`forma`＋Blender アセット処理・Godot / Unity） |
| `docs/CHOOSING_AN_ENGINE.md` | Unreal Cloud 上での UE 5.9・Godot 4.7・Unity 6（BYOL）選び方ガイド |
| `docs/GAME.md`・`docs/TASKS.md` | 任意の 1 ページ企画メモ＆小さな実装チェックリスト（VM 起動前の整理用） |
| `docs/PROMPTS.md` | そのまま貼って使えるサンプルプロンプト集 |
| `docs/ECOSYSTEM.md`・`docs/skills-catalog.json` | 外部 3D アセット系 MCP とオンデマンド導入できるコミュニティ Skills カタログ（`scripts/install-skill.mjs`） |

> **Skills を入れたくない場合（上級者向け）**
> `.claude/skills/` と `.agents/skills/` は丸ごと削除しても問題ありません。`.mcp.json` / `.codex/config.toml` と `AGENTS.md` だけで動作します。

## 事前準備

1. **[app.unrealcloud.ai](https://app.unrealcloud.ai/)** にログインできる Unreal Cloud アカウント（招待コードをお持ちでない方は [unrealcloud.ai](https://unrealcloud.ai/) の待ちリストからご登録ください）。
2. 以下のいずれかの AI ツール：
   - [Claude Code](https://docs.anthropic.com/en/docs/claude-code)
   - [OpenAI Codex CLI](https://github.com/openai/codex)
   - [Cursor](https://cursor.com/)（または Streamable HTTP + OAuth 2.1 対応の MCP クライアント）

## クイックスタート

このリポジトリをクローン（または GitHub の **Use this template**）して、**必ずリポジトリのルートフォルダ**をお使いの AI エージェントで開きます（MCP 設定や Skills が自動で読み込まれます）。

### 最初のひと言（無料・まだ VM は起動しません）

接続できたら、まずこれを貼り付けてみてください：

```text
まず VM は起動せずに projects_list と room_status で Unreal Cloud の接続確認をして。そのあと、どんなゲームを作りたいか聞いてからエンジンを選び、docs/GAME.md に1ページの企画メモを作って、合う無料素材を web_assets で探してから部屋を起動しよう。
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

リポジトリをクローンせず CLI だけで追加する場合：

```bash
claude mcp add --transport http unreal-cloud https://mcp.unrealcloud.ai/mcp
```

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

### どのフォルダからでも使う（グローバル導入）

`.claude/skills/`・`.agents/skills/`・`AGENTS.md` は、通常このリポジトリのルートフォルダを開いたときだけ読み込まれます。**どの作業フォルダからでも** Unreal Cloud の Skills とルールを効かせるには、次を実行してください：

```bash
git clone https://github.com/neighbor-game-ai/unreal-cloud-starter.git
cd unreal-cloud-starter
node scripts/install-global.mjs
```

同梱の 4 つの Skills をユーザー領域（`~/.claude/skills/`・`~/.agents/skills/`・`~/.gemini/skills/`）へ配置し、`AGENTS.md` を `~/.unreal-cloud-starter/AGENTS.md` に保存します。`claude mcp add --transport http unreal-cloud https://mcp.unrealcloud.ai/mcp` や `codex mcp add unreal-cloud --url https://mcp.unrealcloud.ai/mcp` と組み合わせると、どのフォルダからでもすぐ使えます。

### ブラウザ認可が使えない環境（SSH / リモート / コンテナ）

ローカルのブラウザへリダイレクト（`127.0.0.1`）できない環境では、**[docs/AUTH_HEADLESS.md](./docs/AUTH_HEADLESS.md)** のデバイスコード方式（RFC 8628）と `refresh_token` による自動更新手順を使ってください。

## 同梱 Skills（任意・用途別）

必要なときだけ働くよう、用途ごとに 4 つへ小さく分けています。

1. **`unreal-cloud-workflow`** — 課金前の状態確認、VM の起動・停止、ブラウザ操作リンク（`view_link`）、スクショ・短尺録画（`room_screenshot` / `room_record`）、停止中のテキスト編集、Web 書き出し＆公開 URL 発行（`web_publish` → `https://play.unrealcloud.ai/<id>/`、VM 停止後もプレイ可能）、`github_sync`（Git + Git LFS）。
2. **`unreal-engine-mcp`** — UE 5.9 の 1,800 以上の `editor_tools` 活用、`editor_status` / `editor_dialog` / `editor_python` / `blueprint_set_defaults`、Blueprint 編集の注意点、C++ ビルド（`build_cpp`）、Web 書き出し（`unreal_web_export`）。
3. **`asset-pipeline`** — `web_assets` による無料 CC0 素材（KayKit / OpenGameArt / Poly Haven / ambientCG / Openverse・公開 HTTPS URL）の検索＆部屋への直接取り込み＋`fab`（連携時）、`forma` による高速 3D 生成、`bonedry` による自動リグ・モーション、`hullyeah` / `jolteon` / `gltf_validate`、ヘッドレス Blender 5.2.4（`asset_prep`）。
4. **`godot-and-unity`** — Godot 4.7（`godot_editor` / `godot_export`）と Unity 6（自分の Unity ID でログインする BYOL 方式：`unity_consent` / `unity_mcp` / `unity_build`）。

## 外部の 3D アセット MCP・コミュニティ Skills との併用

Unreal Cloud には UE 5.9 公式 MCP・Unity 公式 MCP・Godot 操作・`web_assets`（KayKit・OpenGameArt・Poly Haven・ambientCG・Openverse・公開 HTTPS URL からの無料素材検索＆取り込み）・`fab`（連携時）・Blender 5.2.4・`forma`・`hullyeah`・`bonedry`・`jolteon`・`gltf_validate`・Git LFS が最初から入っているため、外部 MCP や外部 Skills は**既定では有効にしていません**。

Tripo・Meshy・Itemsmith・Gobkit・Cozu・3D Texel などの外部 3D アセット系 MCP、コミュニティ製 UE Skills（`unreal-best-practices` / `unreal-gas` / `unreal-pcg-python`）、またはゲーム企画・手応えレビュー用の日本語 Skill **[kociden/sakurai-skill](https://github.com/kociden/sakurai-skill)** を併用したい場合は、**[docs/ECOSYSTEM.md](./docs/ECOSYSTEM.md)** と **[docs/skills-catalog.json](./docs/skills-catalog.json)** を参照してください。中身は同梱せず、必要なときに AI が許可を確認したうえでユーザー領域（`~/.claude/skills/` 等）へ `node scripts/install-skill.mjs <id>` で取り込んで使えます。

## 最初のプロンプト例

何から頼めばよいか迷ったら **[docs/PROMPTS.md](./docs/PROMPTS.md)** からコピペして試せます。

## 運営・ライセンス・商標表記

- **運営**: 株式会社 NEIGHBOR（NEIGHBOR Inc.）
- **ライセンス**: [MIT](./LICENSE)
- **サービス**: [https://unrealcloud.ai/](https://unrealcloud.ai/) · [管理画面](https://app.unrealcloud.ai/)

---

Unreal® and Unreal Engine® are trademarks or registered trademarks of Epic Games, Inc. in the United States of America and elsewhere. GODOT is a registered trademark of the Godot Foundation. Unity is a trademark or registered trademark of Unity Technologies or its affiliates. Blender is a registered trademark of the Blender Foundation.

本サービスおよび本リポジトリは Epic Games, Inc.、Godot Foundation、Unity Technologies、Blender Foundation の公式・提携サービスではありません。
