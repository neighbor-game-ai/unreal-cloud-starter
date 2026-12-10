# Changelog

All notable changes to **unreal-cloud-starter** are documented in this file.
The current starter version is also shown at the top of `AGENTS.md`.

## [2026-12-10.9] — UEFN (Unreal Editor for Fortnite) BYO Epic Account Support (`v2026-12-10.9`)

### Added & Changed
- **UEFN (Unreal Editor for Fortnite) support (`engine: "uefn"`, `uefn_studio`, `guide(topic: "uefn")`, `uefn/SKILL.md`):**
  - Added per-user BYO Epic Games account sign-in (`uefn_studio(action: "signin")` returning a signed Epic sign-in link + scannable QR code on `view.unrealcloud.ai/.uc/uefn-signin/...`, plus Console `#uc-uefn-box` and desktop sign-in helper—never asking for Epic passwords or codes in AI chat).
  - Enabled default-ON encrypted per-user Epic login persistence (AES-256-GCM outside project saves/Git/MCP, 30-day TTL, opt-out & 1-click forget in Console; local credentials wiped on VM stop).
  - Added UEFN built-in Unreal MCP bridge (`uefn_studio(action: "mcp_list" / "mcp_call")`), offline `.verse` / `.uefnproject` / `.vmodule` file editing (`Documents/Fortnite Projects/`), Blender 5.2.4 / Sculta / Mesh Tools / `web_assets` / `fab` / `github_sync` compatibility, and Connect to Platform playtesting guidance.
  - Zero Epic/Fortnite proprietary binaries redistributed in cloud storage; each user's isolated VM downloads official UEFN directly from Epic Games' CDN using their own Epic Games account (with Kron4ek Wine 11.23 + VKD3D-Proton 3.2 + DXVK 3.2.1 + Legendary 0.20.43 open-source compatibility runtime).
- Synced `AGENTS.md` (`2026-12-10.9`) and 9 thin skills (`.agents` & `.claude`, 18/18 files byte-for-byte matched to MCP `/starter/manifest.json`) and verified with `scripts/verify.mjs`.

## [2026-12-10.8] — Proactive Autonomous Parallelism (`editor_workers` `run_parallel`) & Hardened Roblox/UE Parallel Reliability (`v2026-12-10.8`)

### Added & Changed
- **Proactive autonomous parallelism by default (no user prompting needed):**
  - Added an explicit autonomous-parallelism baseline rule across MCP `SERVER_INSTRUCTIONS`, `AGENTS.md` (Baseline Rule 6), `editor_workers` / `roblox_studio` / `editor_tools` / `editor_python` tool descriptions, `room_status` (`vm_specs.parallel_workers`), and canonical guides (`guide(topic: "ue-parallel")` and `guide(topic: "roblox")`) so AI agents automatically parallelize 2+ independent non-overlapping streams on their own without waiting for the user to ask for worker counts (and stay single-instance for small/single-file or shared-place edits).
- **1-call `editor_workers(action: "run_parallel")` (UE 5.9 & Roblox Studio):**
  - Auto-spawns/reuses 1–6 isolated headless workers (zero Roblox re-login), executes tasks concurrently (UE Editor Python `code`, Roblox headless Luau `code` via `--task RunScript`, or Roblox Studio MCP `mcp_calls` with automatic `studio_id` routing), auto-saves & runs exact 3-way conflict-checked local merge (`merge: true` default), and cleans up auto-started workers automatically (`keep_workers: true` to keep them warm)—enabling autonomous parallelism even in single-agent clients without subagents.
- **Hardened parallel reliability & safety guards:**
  - Live-symlinked `StudioMCP` into cloned Roblox worker prefixes so workers always see the current `StudioMCP/auth.token` across `StudioMCP.exe` cold starts and restarts; fixed pure-headless (`stop_gui: true`) Roblox Studio MCP routing in the VM agent.
  - Added per-session `studio_id` caching (with automatic stale-entry retry & startup readiness polling), early `partition_warning` when workers share one logical `.rbxlx`, smart `save_place` auto-save for unique Roblox worker places on `merge`, and an unmerged-worker safety guard on `room_stop` (`discard_workers: true` override) so autonomous parallel edits in `/tmp` are never silently lost.
- Synced `AGENTS.md` (`2026-12-10.8`), `roblox-studio/SKILL.md`, and `unreal-engine-mcp/SKILL.md` (`.agents` & `.claude`, 16/16 byte-for-byte matched to MCP `/starter/manifest.json`) and verified with `scripts/verify.mjs`.

## [2026-12-10.7] — Roblox AI Setup Guide, Script Sync Guidance & Curated Opt-In Roblox Skills (`v2026-12-10.7`)

### Added & Changed
- **Canonical Roblox AI setup & Script Sync guidance (`guide(topic: "roblox")`, `docs/ECOSYSTEM.md`, `roblox-studio/SKILL.md`):**
  - Clarified why Studio's local **Quick connect** and **`Roblox/roblox-studio-agent-plugin`** (`requires_local_executor: true`) are **not needed on Unreal Cloud** (Studio runs inside the cloud GPU VM and `roblox_studio(action: "mcp_list" / "mcp_call")` bridges `StudioMCP.exe` directly over `https://mcp.unrealcloud.ai/mcp`).
  - Documented Roblox Studio's **18+ built-in first-party `rbx-*` skills** (`list_roblox_skills` / `get_roblox_skill`), live official docs lookup (`http_get`), and key 41-tool Studio MCP rules (`studio_id`, `get_studio_state` `Edit` vs `Client`/`Server`, `ChangeHistoryService` recording, `screen_capture` vs `video_capture`, `save_place`).
  - Answered **Script Sync (`Explorer → Script Sync → Sync with Directory…` / `Sync to`)** clearly: **not needed by default on Unreal Cloud** because Studio MCP edits all scripts and instances directly (including `StarterGui`, `StarterPack`, and scripts with Attributes/Tags that Script Sync ignores), while Script Sync inside the cloud VM only syncs to the VM disk and can trigger modal `Keep Studio vs. Keep Disk` dialogs; optional only when you specifically want file-level `.luau` Git diffs via `github_sync` (or Rojo for full Git-managed teams).
- **Curated opt-in MIT Roblox skill packs (`docs/skills-catalog.json`, `scripts/install-skill.mjs`, `scripts/verify.mjs`):**
  - Added `roblox-dev-skill` (`MSayib/roblox-dev-skill`), `roblox-brain` (`TabooHarmony/roblox-brain`), and `roblox-skills` (`EL4CTEO/roblox-skills`) to `docs/skills-catalog.json` (reference-only, MIT, installed into user-level skill directories only after user approval—never bundled).
  - Upgraded `scripts/install-skill.mjs` to support root-level skills with allowlisted `includePaths` (`roblox-dev-skill`) and multi-skill packs (`skillPack: true`) with `--subset`, `--skill`, `.unreal-cloud-pack.json` tracking, clean `--remove`, and automatic conflict blocking between `roblox-brain` and `roblox-skills` (13 overlapping skill folder names).
  - Documented the Unreal Cloud MCP translation rule (map external skill Studio MCP calls to `roblox_studio(session_id, action: "mcp_call", ...)`).
- Synced `AGENTS.md` (`2026-12-10.7`) and `roblox-studio/SKILL.md` (`.agents` & `.claude`, byte-for-byte matched to MCP `/starter/manifest.json`) and verified with `scripts/verify.mjs`.

## [2026-12-10.6] — Roblox Studio Zero-Popup OAuth, Auto-Enabled Studio MCP & Parallel Headless Workers (`v2026-12-10.6`)

### Added & Changed
- **Zero-popup Firefox OAuth in Roblox rooms:** Preconfigured Firefox enterprise policy (`AutoLaunchProtocolsFromOrigins` for `roblox-studio-auth` / `roblox-studio` on official Roblox origins) and AutoConfig prefs so Quick Sign-in / OAuth hands back straight to Roblox Studio with no protocol confirmation dialog, no Firefox Privacy Notice first-run tab, and no speech synthesis warning bar.
- **Built-in Roblox Studio MCP pre-enabled automatically by default:** Roblox rooms now pre-enable Studio MCP (`AssistantSettings` + plugin setting + `StudioMCP/auth.token` sync across Wine AppData roots) at boot and immediately upon sign-in—zero manual Assistant UI clicks required (while respecting explicit user disable).
- **1-VM Parallel Headless Roblox Studio Workers (`editor_workers` + `roblox_studio(action: "mcp_call", worker_id: "...")`):** Extended `editor_workers` to support `engine: "roblox"` rooms (up to 4 headless workers alongside GUI or up to 6 with `stop_gui: true` on isolated offscreen `Xvfb` displays sharing the signed-in Wine prefix, deterministic `__uc_<worker_id>__<place>` naming for automatic `worker_id` → `studio_id` routing, exact 3-way SHA-256 merge with atomic conflict abort, GUI toggle, and one-shot headless Luau `run_script`).
- Synced `AGENTS.md` (`2026-12-10.6`) and `roblox-studio/SKILL.md` (`.agents` & `.claude`, byte-for-byte matched to MCP `/starter/manifest.json`) and verified with `scripts/verify.mjs`.

## [2026-12-10.5] — OpenCode Support & Local/Remote Computer Use Interop (`?hud=0`, Browser Paste) (`v2026-12-10.5`)

### Added & Changed
- **First-class OpenCode support (`opencode.json`, Console, READMEs, `START_HERE.md`):**
  - Added schema-verified `opencode.json` (`https://opencode.ai/config.json` v2 `mcp.servers["unreal-cloud"]`), validated in `scripts/verify.mjs`, and added OpenCode setup snippets to the Console (`app.unrealcloud.ai`) and starter docs.
- **Seamless local & remote Computer Use interop (`view.unrealcloud.ai` + `computer_use` + `guide(topic: "computer-use")`):**
  - Preserved `?hud=0` (and `?profile=...`) across `view_link` redirects so agents driving the VM through a local browser (e.g. Claude Code / OpenCode built-in Computer Use or Browser Use) can open a clean HUD-free canvas immediately (`Alt+H` and edge tab still toggle HUD anytime).
  - Added browser `paste` event forwarding (including macOS `Cmd+V`) on `view.unrealcloud.ai` while preserving `Ctrl+V` for internal VM clipboard paste.
  - Clarified remote MCP `computer_use` (direct X11, zero local browser, works headless/SSH/background) vs local agent Computer Use via `view_link` in `guide(topic: "computer-use")` and MCP tool descriptions.
- Synced `AGENTS.md` (`2026-12-10.5`) and verified all configs and skills with `scripts/verify.mjs`.

## [2026-12-10.4] — Neutral VM Desktop Computer Use (`computer_use`) (`v2026-12-10.4`)

### Changed
- **Keep `computer_use` neutral and delegate policy decisions to each user's AI (`computer_use` MCP tool + `guide(topic: "computer-use")`):**
  - Removed product-side window-title policy blocks (`captcha_guard`, `two_factor_guard`, `auth_consent_guard`, `payment_guard`, `auth_typing_guard`), credential input blocking / clipboard redaction, and `human_viewer_active` action blocking from `computer_use` (retaining read-only `viewer` metadata alongside full X11 observation, coordinate grid/zoom, atomic actions, pixel/window diff, and clipboard helpers).
- Synced `AGENTS.md` (`2026-12-10.4`), `README.md`, `README.ja.md`, and `unreal-cloud-workflow/SKILL.md` (`.agents` & `.claude`, byte-for-byte matched to MCP `/starter/manifest.json`) and verified with `scripts/verify.mjs`.

## [2026-12-10.3] — AI-Driven Roblox Studio Quick Sign-in QR Code Display (`roblox_studio(action: "quick_signin")`) (`v2026-12-10.3`)

### Added & Changed
- **AI brings up & displays the Roblox Studio Quick Sign-in QR code (`guide(topic: "roblox")`, `roblox_studio(action: "quick_signin")`):**
  - Added `roblox_studio(session_id, action: "quick_signin", wait_sec?)` so AI agents wait for Roblox Studio, capture and mathematically verify Studio's official Quick Sign-in QR code + 6-character code, and present the scannable QR code directly to the user across every client: crisp Markdown image URL (`![...](https://view.unrealcloud.ai/.uc/qr/...png)`), dedicated auto-refreshing QR page (`qr_page_url`), compact terminal UTF-8 half-block QR (`qr_ascii`), 6-character code, mobile deep link, inline PNG image, and `view_url` fallback.
  - Added private, short-lived, `no-store` QR page and live PNG routes on `view.unrealcloud.ai` (`/.uc/qr/...`) that auto-refresh as Roblox rotates codes and immediately return `410 Gone` / "Signed in!" once sign-in completes (zero credentials stored in D1/R2 or logs).
- Synced `AGENTS.md` (`2026-12-10.3`) and `roblox-studio/SKILL.md` (`.agents` & `.claude`, byte-for-byte matched to MCP `/starter/manifest.json`) and verified with `scripts/verify.mjs`.

## [2026-12-10.2] — VM Desktop Computer Use (`computer_use`) & Canonical Guide (`v2026-12-10.2`)

### Added & Changed
- **First-class VM Desktop Computer Use (`computer_use` MCP tool + `guide(topic: "computer-use")`):**
  - Works across all 4 engines (Unreal Engine 5.9, Godot 4.7, Unity 6, Roblox Studio) plus Blender GUI, Firefox, and OS/modal dialogs in a single atomic Observe -> Ground -> Act -> Verify round-trip.
  - Adds X11 window/dialog discovery & Z-order (`windows`), `focus_window` / `window_action`, coordinate grid overlay (`grid: true`), window/region zoom (`zoom_window` / `crop`), `screen` / `norm1000` / `window` / `viewport` coordinate spaces, human-friendly key-name normalization (`Enter`, `Esc`, `Backspace`, `Ctrl+S`, `Alt+F4`), smooth stepped drag, consistent scroll direction, UTF-8 typing, before/after pixel & window diff (`diff.screen_changed`, `changed_bbox`, `windows_added`/`removed`), click-landing markers, and secret-redacted clipboard helpers.
  - Enforces non-bypassable runtime safety guardrails: hard-blocks mutating actions on CAPTCHA/anti-bot (`captcha_guard`), 2FA/Passkey/OTP (`two_factor_guard`), OAuth/account consent (`auth_consent_guard`), and payment/checkout (`payment_guard`) screens; blocks typing/pasting credentials into login windows (`auth_typing_guard` / `credential_input_guard`); and respects connected human viewers (`human_viewer_active`).
- Synced `AGENTS.md`, `README.md`, `README.ja.md`, and `unreal-cloud-workflow/SKILL.md` (`.agents` & `.claude`, byte-for-byte matched to MCP `/starter/manifest.json`) and verified with `scripts/verify.mjs`.

## [2026-12-10.1] — Roblox Studio Encrypted Login Persistence Enabled by Default (`v2026-12-10.1`)

### Added & Changed
- **Default-ON Roblox Studio encrypted login persistence (`guide(topic: "roblox")`, `guide(topic: "engines")`, `guide(topic: "workflow")`):**
  - Roblox Studio encrypted login persistence is now **ON by default** (auto-saves right after sign-in + refreshes on `room_stop`, 30-day TTL, same-region VM affinity, stable Windows `MachineGuid` & `ComputerName`, strictly isolated from project saves/Git/MCP—passwords and Firefox cookies never stored).
  - Users can turn persistence **OFF** or click **1-click forget** anytime in the Unreal Cloud Console (`https://app.unrealcloud.ai/`), which immediately erases any stored ciphertext, wipes the live VM, and records a ciphertext-free opt-out preference so it stays OFF unless re-enabled.
- Synced `AGENTS.md`, `README.md`, `README.ja.md`, and `roblox-studio/SKILL.md` (`.agents` & `.claude`, byte-for-byte matched to MCP `/starter/manifest.json`) and verified with `scripts/verify.mjs`.

## [2026-12-09.20] — Non-Interactive Auth Deadlock Guard & `AGENTS.md` / Skill Fallback (`v2026-12-09.20`)

### Added & Changed
- **Zero-deadlock Device Code UX (`v2026-12-09.20`):**
  - Added an explicit `next_step` guard to `connect.mjs auth start` and `guide(topic: "headless-auth")` so AI agents never block synchronously on `auth wait` before showing the 1-click approval link in chat (and cleaned raw `---` lines from rendered guide HTML).
  - Added Baseline Rule 5 to `AGENTS.md` and updated the `unreal-cloud-workflow` skill (`.agents` & `.claude`, byte-for-byte matched to MCP `/starter/manifest.json`) so agents automatically self-heal non-interactive/T3 Code auth even when a user does not paste the Console entry prompt.
  - Surfaced `connect_script_url` in `/version` and increased `connect.mjs` CLI verification timeout for slower cold-start connections.

## [2026-12-09.19] — Seamless Non-Interactive / T3 Code / Claude Code MCP Auth (`connect.mjs`, User Scope & Entry Prompt) (`v2026-12-09.19`)

### Added & Changed
- **Non-interactive / T3 Code / headless OAuth (`v2026-12-09.19`):**
  - Updated the 1-line entry prompt across `START_HERE.md`, `README.md`, `README.ja.md`, and `docs/PROMPTS.md` to match the Unreal Cloud Console: if unauthenticated in a non-interactive session, agents follow `https://mcp.unrealcloud.ai/guides/headless-auth` to show a 1-click Device Code approval link directly in chat instead of asking users to open a separate terminal and run `/mcp`.
  - Updated Claude Code CLI setup examples to use user scope (`claude mcp add -s user --transport http unreal-cloud https://mcp.unrealcloud.ai/mcp`) so `unreal-cloud` stays registered across fresh folders and scratch workspaces.
  - Synced `AGENTS.md` (`2026-12-09.19`) and `unreal-cloud-workflow` skill (`.agents` & `.claude`, byte-for-byte matched to MCP `/starter/manifest.json`) to reference the official zero-dependency `connect.mjs` helper (`https://mcp.unrealcloud.ai/starter/connect.mjs`) and its auto-refreshing user-scope stdio MCP bridge.

## [2026-12-09.18] — Hardened Roblox Studio Encrypted Login Persistence & Agent-Password Guardrails (`v2026-12-09.18`)

### Added & Changed
- **Canonical `roblox` guide (`v2026-12-09.18`) & synced `roblox-studio` skill (`.agents` & `.claude`, byte-for-byte matched to MCP `/starter/manifest.json`):**
  - Clarified why user-side AI agents must never store or type Roblox passwords into cloud VMs (fresh cloud datacenter IPs trigger Arkose FunCaptcha and 2-Step Verification that agents cannot bypass, and passing passwords through MCP/chat leaks credentials into AI transcripts).
  - Documented hardened Console opt-in encrypted login persistence (auto-save right after sign-in + refresh on stop, same-region VM affinity, stable Windows `MachineGuid` & `ComputerName` across seats) and the **Login via Browser** → **Quick Sign-in** / **Email One-Time Code** sign-in flow.
- Synced `AGENTS.md` (`2026-12-09.18`) and verified clean scan with `scripts/verify.mjs`.

## [2026-12-09.17] — Roblox Studio Auth Policy, Quick Sign-in & Built-In Studio MCP `open_cloud_invoke` (`v2026-12-09.17`)

### Added & Changed
- **Canonical `roblox` guide (`v2026-12-09.17`) & synced `roblox-studio` skill (`.agents` & `.claude`, byte-for-byte matched to MCP `/starter/manifest.json`):**
  - Clarified Roblox Studio's first-party OAuth 2.0 PKCE browser sign-in (`apis.roblox.com/oauth/v1/authorize` → `roblox-studio-auth://`) with **Quick Sign-in** (approve from the Roblox mobile app—no password entry in the remote VM) and **Email One-Time Code**.
  - Explicitly documented why legacy `auth.roblox.com` cookie/password APIs are deprecated/not used and prohibited requesting user passwords, 2FA codes, `.ROBLOSECURITY` cookies, or personal Open Cloud API keys.
  - Documented Roblox Studio's built-in Studio MCP **`open_cloud_invoke`** tool (per-game **MCP Permissions** controlled inside Studio—zero API keys or cookies leaving Studio) alongside core Studio MCP tools (`list_roblox_studios`, `script_read`, `multi_edit`, `execute_luau`, `screen_capture`, `start_stop_play`, `save_place`).
- Synced `AGENTS.md` (`2026-12-09.17`) and verified clean scan with `scripts/verify.mjs`.

## [2026-12-09.16] — First-Class Godot 4.7 Parity, Dedicated `godot` Guide & Clean 3-Way Engine Skill Split (`v2026-12-09.16`)

### Added & Changed
- **Clean 3-way split of `godot-and-unity` into dedicated auto-synced thin skills (`8` bundled skills total):**
  - Added **`godot-engine`** (`.agents/skills/godot-engine/SKILL.md` & `.claude/skills/godot-engine/SKILL.md`) with EN/JA discovery triggers pointing to the new canonical **`godot`** MCP guide (`guide(topic: "godot")` / `https://mcp.unrealcloud.ai/guides/godot`), `first-run`, `game-feel`, `playtest`, `web-publish`, `assets`, and `blender`.
  - Added **`unity-byol`** (`.agents/skills/unity-byol/SKILL.md` & `.claude/skills/unity-byol/SKILL.md`) covering Unity 6 BYOL (`unity_consent`, `unity_retry`, `unity_mcp`, `unity_build`).
  - Added **`roblox-studio`** (`.agents/skills/roblox-studio/SKILL.md` & `.claude/skills/roblox-studio/SKILL.md`) covering Roblox Studio BYO-account workflows (`roblox`, optional Console opt-in encrypted login persistence, 4-seat shared NVIDIA A16 specs, `roblox_studio`, `game-feel`, `playtest`, `assets`, `blender`, `engines`) so Roblox Studio stays first-class and never orphaned.
  - Retired `godot-and-unity` (listed in `retired_skills: ["godot-and-unity"]` in both live `/starter/manifest.json` and local offline `scripts/install-global.mjs` so existing global installs automatically remove the old managed folder while leaving unmanaged user folders untouched).
  - Updated `unreal-cloud-workflow`, `asset-pipeline`, and `game-feel` skills (all 8 skills byte-for-byte identical to MCP `/starter/manifest.json`) for UE 5.9 + Godot 4.7 + Unity 6 + Roblox Studio parity.
- **Canonical `godot` guide (`v2026-12-09.16`, 19 topics, 8 MCP prompts incl. `godot-start`) & starter doc parity:**
  - Synced `AGENTS.md` (`2026-12-09.16`), `README.md`, `README.ja.md`, `START_HERE.md`, `docs/PROMPTS.md` (`3c` `mode: "pie" | "play"`, `6a`/`6b`/`6c` Godot prompts, preserving `7b` Roblox), `docs/TASKS.md`, and `docs/ECOSYSTEM.md` with first-class Godot 4.7 workflows (offline `.gd`/`.tscn`/`.tres`, preserving `[editor_plugins]` `addons/uc_editor_bridge/plugin.cfg`, `godot_editor` + `owner = root`, native `scene_shot` 2D/3D lookdev aligned to `SourceAssets/.uc_cameras.json`, dedicated 8-vCPU `llvmpipe` craft tips, mobile virtual pad WASD input mapping, landscape auto-maximize of Godot `(DEBUG)` window, `playtest_start` auto-Play `F5`, `github_sync(action: "init_godot")`, and WebGL2 `godot_export` + `web_publish` preflight checks).
  - Fixed "cloud GPU" phrasing to accurately reflect cloud GPU/CPU VMs (fast dedicated 8-vCPU rooms for Godot 4.7) and added top-of-doc Godot quick-jump pointers in `README.md`, `README.ja.md`, and `START_HERE.md`.
- **Installer & verifier upgrades:**
  - Updated `scripts/install-skill.mjs` to support `codex` (`CODEX_HOME`), `cursor`, and `CLAUDE_CONFIG_DIR` for `claude`.
  - Updated `scripts/verify.mjs` to hoist `bundledSkillNames` across all 5 client directories and added smoke tests verifying both `install-skill.mjs` targets and offline `install-global.mjs` cleanup of managed retired `godot-and-unity` directories (preserving unmanaged user dirs).

## [2026-12-09.15] — Roblox Studio Optional Encrypted Login Persistence & Multi-Seat A16 Specs (`v2026-12-09.15`)

### Added & Changed
- Synced `AGENTS.md`, `godot-and-unity/SKILL.md` (`.agents` & `.claude`), `README.md`, and `README.ja.md` with canonical Unreal Cloud MCP updates (`v2026-12-09.15`):
  - **Optional opt-in encrypted Roblox Studio login persistence (`guide(topic: "roblox")`):** Documents the user-controlled Unreal Cloud Console opt-in toggle to persist Roblox Studio sign-in sessions across restarts—default remains cleared on `room_stop`, encrypted at rest with a 30-day TTL and 1-click forget in the Console, and kept strictly outside project saves, Git/LFS sync, and MCP tool access.
  - **Roblox Studio multi-seat NVIDIA A16 specs (`guide(topic: "engines")`):** Documents shared multi-seat NVIDIA A16 specs for Roblox Studio cloud rooms (up to 4 isolated seats per A16, 14 GiB per-seat RAM cap).

## [2026-12-09.14] — First-Party `game-feel` Skill, Canonical `game-feel` Guide & Before/After Polish Workflow (`v2026-12-09.14`)

### Added & Changed
- **New first-party `game-feel` thin skill (`.agents/skills/game-feel/SKILL.md` & `.claude/skills/game-feel/SKILL.md`, synced byte-for-byte with MCP `/starter/manifest.json`):**
  - Routes AI agents directly to Unreal Cloud's new original canonical **`guide(topic: "game-feel")`** (`unreal-cloud://guides/game-feel`, `https://mcp.unrealcloud.ai/guides/game-feel`) and MCP prompt **`game-feel`** without imposing fixed game molds.
  - Covers selective feedback layers (input responsiveness & forgiveness, frame-rate-independent weight/easing/springs, hitstop/impact contrast, trauma-damped camera choreography, world-grounded VFX, reactive UI, synchronized CC0 audio, and restraint/comfort toggles), engine-specific primitives across **Unreal Engine 5.9, Godot 4.7, Unity 6, and Roblox Studio**, and a concrete **Before/After verification loop** (`scene_shot`, `room_record`, `playtest_start`).
- **Starter docs, prompts, ecosystem notes & verifier parity:**
  - Synced `AGENTS.md`, `README.md`, `README.ja.md`, `START_HERE.md`, and `docs/PROMPTS.md` (`3c` EN/JA Before/After game-feel prompt).
  - Updated `docs/ECOSYSTEM.md` and `docs/skills-catalog.json` to make clear that general game-feel / 手応え / ポリッシュ requests are handled natively by Unreal Cloud's built-in MIT-licensed `game-feel` skill (keeping `sakurai` strictly as an optional external reference when explicitly requested).
  - Updated `scripts/verify.mjs` to assert `game-feel` is installed and managed by `scripts/install-global.mjs`.

## [2026-12-09.13] — UE 5.9 Video & Cinematic Rendering Tool (`ue_render`) & Canonical `ue-render` Guide (`v2026-12-09.13`)

### Added & Changed
- Synced `AGENTS.md` and `unreal-engine-mcp/SKILL.md` (`.agents` & `.claude`) with canonical Unreal Cloud MCP updates (`v2026-12-09.13`):
  - **New `ue_render` MCP tool & canonical `guide(topic: "ue-render")`:** Adds first-class UE 5.9 Movie Render Queue (MRQ) video and image rendering on NVIDIA A16 Vulkan (`enable_quality` offline/online presets for `lumen`/`pathtracer`/`default`, `start` in `pie` or windowless `-RenderOffScreen -game` `offscreen` mode with optional `stop_gui`, non-blocking `status` polling with GPU/VRAM/RAM telemetry + inline 3×2 contact-sheet previews that also keeps the VM idle timer alive, automatic H.264 MP4 encoding via pre-installed Blender 5.2.4 LTS VSE `media_type='VIDEO'`, `cancel`, and `list`), along with verified NVIDIA A16 benchmarks (Deferred/Lumen, 16spp AA, 4K UHD, 16-bit HDR EXR, Hardware Path Tracer + OIDN).

## [2026-12-09.12] — Verified Cloud VM Hardware Specs (`vm_specs`), Disconnect/Idle Auto-Stop & Long-Render Limits (`v2026-12-09.12`)

### Added & Changed
- Synced `AGENTS.md` and `unreal-cloud-workflow/SKILL.md` (`.agents` & `.claude`) with canonical Unreal Cloud MCP updates (`v2026-12-09.12`):
  - **Verified VM hardware specs & `room_status` `vm_specs` (`guide(topic: "engines")`):** Documents exact compute specs per engine (NVIDIA A16 16 GB VRAM / 6 vCPU / 60 GB host RAM with 20 GiB per-seat cap on shared 3-seat Unreal Engine 5.9; dedicated A16 / 6 vCPU / 60 GB RAM on Unity 6 & Roblox Studio; dedicated CPU-only 8 vCPU / 16 GB RAM on Godot 4.7; shared 2 vCPU / 4 GB RAM offline CPU worker), plus 1 active VM/account and 3-hour hard session cap.
  - **Disconnect, idle auto-stop & long-render rules (`guide(topic: "workflow")`):** Clarifies that closing the browser does NOT stop the VM immediately, internal GPU/CPU compute alone does NOT reset the idle timer (default 20 min, configurable 5–60 min), every session hard-stops at ~2h 57m (`max_hours`) even while connected, and UE 5.9 background viewport throttling (`t.MaxFPS 10`) applies 30s after disconnect.

## [2026-12-09.11] — Roblox Studio Support (BYO Account, Built-In Studio MCP & Canonical `roblox` Guide) (`v2026-12-09.11`)

### Added & Changed
- Synced `AGENTS.md`, skills (`.agents` & `.claude`), docs, prompts, legal notices, and verifier with canonical Unreal Cloud MCP updates (`v2026-12-09.11`):
  - **Canonical `roblox` MCP guide pointer (`guide(topic: "roblox")` / `https://mcp.unrealcloud.ai/guides/roblox`):** Documents Roblox Studio cloud rooms (`engine: "roblox"`), BYO Roblox account sign-in inside the live browser stream (auth sessions & cookies cleared automatically on `room_stop`), official unmodified Roblox Studio fetched at VM startup and run via open-source Linux Wine/DXVK compatibility layers (with honest disclosure that Linux/Wine is not officially supported by Roblox Corporation), built-in Studio MCP (`roblox_studio`: `status`, `launch`, `mcp_list`, `mcp_call`) after enabling **"Enable Studio as MCP server"**, persistent saves under `Documents/Roblox Projects/` (`.rbxl`, `.rbxlx`, `.luau`, `default.project.json`), free offline text edits for `.rbxlx`/`.luau`, and `.fbx`/`.glb` 3D Importer workflows with Blender 5.2.4, Sculta, and `web_assets`.
  - **Synced thin skill triggers & docs:** Updated `godot-and-unity/SKILL.md`, `unreal-cloud-workflow/SKILL.md`, and `blender-modeling/SKILL.md` (byte-for-byte synced across `.agents/skills/`, `.claude/skills/`, and MCP `/starter/manifest.json`), updated `README.md`, `README.ja.md`, `START_HERE.md`, `docs/GAME.md`, `docs/ECOSYSTEM.md`, and `docs/PROMPTS.md`, and added Roblox Corporation trademark & non-affiliation notices (enforced by `scripts/verify.mjs`).

## [2026-12-09.9] — Multi-Texture-Set Web Export (`bc` / `astc` / `both`), Portrait Orientation, Extra Cook Dirs & Pre-Publish Mobile/Cook Checks (`v2026-12-09.9`)

### Added & Changed
- Synced `AGENTS.md` with canonical Unreal Cloud MCP updates (`v2026-12-09.9`):
  - **Selectable Web texture formats (`unreal_web_export` `texture_formats: "bc" | "astc" | "both"`):** Added native UE 5.9 `-cookflavor=ASTC` and `-WasmAddTextureSet` dual-set support so a single `play.unrealcloud.ai` URL can serve both desktop BC and Android/mobile ASTC builds, picking the GPU-supported texture set via WebGPU `adapter.features` before large downloads.
  - **Portrait orientation & extra cook dirs (`orientation`, `cook_dirs`):** Added optional `orientation: "any" | "landscape"` (enabling smartphone portrait mode by disabling UE's default `#rotate` overlay) and `cook_dirs` (passing `-cookdir=...` so dynamically loaded animations/assets aren't omitted in packaged Web builds).
  - **Automatic pre-publish & post-export checks (`web_publish` `action: "check"`, `checks` / `webReport`):** Reports factual BC/ASTC compatibility, portrait vs `#rotate` status, touch input signals, and uncooked `Source/` `/Game/...` asset references without imposing any fixed game or control mold.

## [2026-12-09.8] — Forma Renamed to Sculta (`sculta` 0.4.6) (`v2026-12-09.8`)

### Added & Changed
- Synced `AGENTS.md`, skills (`.agents` & `.claude`), docs, and prompts with canonical Unreal Cloud MCP updates (`v2026-12-09.8`):
  - **Forma → Sculta (`sculta` 0.4.6):** Following upstream's rename (`wrong-nebula/forma` → `wrong-nebula/sculta`), upgraded the bundled static Linux engine to **Sculta 0.4.6** (`Sculta-Pipe`, new `action: "inspect"` for `.glb`/`.obj`/`.stl` geometry & wall-thickness analysis, plus `--pivot`, `--smooth`, and `--profile` options) and renamed the primary MCP tool from `forma` to **`sculta`** (while keeping `forma` as a deprecated backward-compatible alias and `/usr/local/bin/forma` symlink inside rooms and the offline CPU worker).

## [2026-12-09.7] — Evaluated Blender Modeling Skill Refinements, Starter Doc Parity & Chunked `asset_prep` Previews (`v2026-12-09.7`)

### Added & Changed
- **Refined `blender-modeling` thin skill & canonical `guide(topic: "blender")` (`v2026-12-09.7`):**
  - Updated `.agents/skills/blender-modeling/SKILL.md` and `.claude/skills/blender-modeling/SKILL.md` (synced byte-for-byte with MCP `/starter/manifest.json`) with modular `parts.json` / critic-loop cues and Japanese/English discovery keywords while keeping the skill a lightweight single-source pointer (`<= 35` lines).
  - Expanded canonical `guide(topic: "blender")` with modular per-part/sub-assembly script chaining (avoiding 64 KB monolithic scripts), independent numeric critique checks (proportion ratios, `numpy` silhouette density, max 3 fix rounds), per-asset creator conventions in `parts.json` without fixed global poly/style molds, engine-specific rigging conventions (Unity Humanoid Mixamo vs. UE 5.9 Mannequin / IK Retargeter), and `unpacked_images` audit guidance.
- **Starter documentation parity & verifier hardening:**
  - Added the missing `blender-modeling` skill entry and updated skill count (`5`) in `README.ja.md` (and fixed the `4` -> `5` count in `README.md`).
  - Added copy-paste EN/JA headless Blender 5.2.4 modeling prompts (`4b`) in `docs/PROMPTS.md`, surfaced `asset_prep(preview: true, audit: true)` in `START_HERE.md`, and synced `AGENTS.md` (including `v2026-12-09.6` working VM disk space guidance).
  - Updated `scripts/verify.mjs` to enforce that every bundled skill is listed in both `README.md` and `README.ja.md` and installed by `install-global.mjs`.
- **MCP `asset_prep` reliability fixes (`v2026-12-09.7`):**
  - Added automatic chunked image reassembly for `preview: true` and `preview_paths` inside running GPU rooms (preventing standalone 128 KiB stdout truncation on detailed 4-view quad sheets or custom renders) and aligned offline preview byte caps with the 4 MiB worker output ceiling.
  - Replaced untouched `--factory-startup` default `Light` during auto-preview studio lighting so scripts that only delete `Cube` still receive clean 3-point lighting, and added `unpacked_images` detection to `scene_audit`.

## [2026-12-09.5] — Detailed Usage Context & Auto-Captured Session Snapshot for `send_feedback` (`v2026-12-09.5`)

### Added & Changed
- Synced `AGENTS.md` and `unreal-cloud-workflow/SKILL.md` (`.agents` & `.claude`) with canonical Unreal Cloud MCP updates (`v2026-12-09.5`):
  - **Richer usage-focused `send_feedback` schema & `share-feedback` MCP prompt:** Added optional structured fields (`user_goal`, `usage_workflow`, `friction_points`, `outcome`, `outcome_notes`, `session_duration_min`, `used_starter`, `include_usage_trace`), expanded `details` capacity, and updated `guide(topic: "feedback")` so AI agents can share concrete end-to-end accounts of how Unreal Cloud was used (with zero fixed game molds and consent-first rules).
  - **Automatic code-free / PII-free session usage snapshot:** Unless opted out (`include_usage_trace: false`), `send_feedback` automatically attaches a lightweight server summary of the session's MCP tool calls, guides/prompts read, timings, offline/online split, and safe error codes—never raw code, prompts, project display names, paths, or PII.

## [2026-12-09.4] — Blender 5.2.4 Headless Modeling Skill, Inline Cycles Previews & Quantitative Audit (`v2026-12-09.4`)

### Added & Changed
- Added the thin auto-synced **`blender-modeling`** skill (`.agents/skills/blender-modeling/SKILL.md` & `.claude/skills/blender-modeling/SKILL.md`), synced `asset-pipeline/SKILL.md`, and updated `AGENTS.md` to point to the new canonical **`blender`** MCP guide (`guide(topic: "blender")` / `https://mcp.unrealcloud.ai/guides/blender`, served in `v2026-12-09.4`):
  - **Visual previews & measurements built into `asset_prep`:** Added `preview: true` (inline 4-view Cycles Front/Side/Top/3-4 quad sheet — CUDA GPU in running rooms, CPU offline with zero GPU VM), `preview_paths` (up to 4 custom PNG/JPEG/WebP renders inline), and `audit: true` (`scene_audit` JSON: exact cm bounds, `min_z`, triangle count, non-manifold/normal checks, non-unit scale, missing UVs, BVH floating part gaps in mm, and unbaked procedural shader warnings).
  - **Field-tested Blender 5.2.4 workflow & API traps (`guide(topic: "blender")` + MCP prompt `blender-modeling`):** Covers ruler-first `parts.json`, orthographic references, headless Cycles (`BLENDER_EEVEE_NEXT` -> `BLENDER_EEVEE` in 5.x, bundled `numpy` with no `PIL`, removed `action.fcurves` / `mesh.use_auto_smooth`), procedural-to-PBR Cycles baking (including the Metallic=0 diffuse bake fix) & single-mesh `join()` export for UE/Godot/Unity, plus organic generator mesh cleanup & rule-based rigging.
  - **Multi-part `jolteon` preview fix:** Multi-part `.glb`/`.blend` renders whose occluded rear sub-meshes trigger `strict=FAIL` still return the rendered PNG cleanly (`strict_ok: false`, `isError: false`).

## [2026-12-09.3] — Reliable Web Export & Play Serving, Live Retargeting/Editor Progress & Resume Checkpoints (`v2026-12-09.3`)

### Added & Changed
- Synced `AGENTS.md` with canonical Unreal Cloud MCP updates (`v2026-12-09.3`):
  - **Web export (`unreal_web_export`) & `play.unrealcloud.ai` fixes:** Fixed `runner.py` script escaping & bundled Emscripten SDK (`EMSDK`) path resolution, added immediate startup-failure capture (`runnerLogTail`, `logTail`, `errors`, `exitCode`, `log_lines`) so failed exports always expose diagnostic logs via MCP, and fixed pre-compressed `.wasm.br` serving (`encodeBody: "manual"`).
  - **Live editor/retargeting observability & resume checkpoints (`editor_status` & `editor_python`):** Live-flushed `editor_python` stdout (`active_python`), post-timeout result recovery (`last_python`), expanded UE task classification (`active_task_kind`: `retargeting`, `animation_compression`, `motion_matching`, `ddc_build`, etc.), `recent_assets` resume list, and automatic non-blocking `runtime` diagnostics on `editor_python` timeouts/refusals, plus safe batched/headless retargeting guidance in `guide(topic: "animation")`.
  - **First-run discovery hardening:** Surfaced `first_run_guide` and the concise 4-step visual alignment flow upfront in `project_create` and stopped `room_status` hints (with advanced-user bypass and zero fixed molds).

## [2026-12-09.2] — MCP-Only Agent Discoverability for Models, Animations & Environments (`v2026-12-09.2`)

### Added & Changed
- Synced `AGENTS.md` and `unreal-cloud-workflow/SKILL.md` (`.agents` & `.claude`) with canonical Unreal Cloud MCP updates (`v2026-12-09.2`):
  - **Enriched `guide(topic: "first-run")`:** Now includes a mold-free ready-to-use map of environments/props/PBR/HDRIs/audio (`fab` Megascans + native UE packs, `web_assets` KayKit/Polygonal Mind/Poly Haven/ambientCG v3/OpenGameArt/Openverse), characters/avatars (`metahuman` 29 built-in presets, Fab `.mhpkg`, `opensourceavatars`), and animations (`guide(topic: "animation")` — pre-staged `gasp(action: "enable")`, Quaternius CC0 UAL 1/2, Paragon 5,385 Manny clips), plus direct Next Guides links to `animation` and `metahuman`.
  - **MCP `prompts/list` & `prompts/get`:** Standard MCP prompts (`first-run`, `source-assets`, `character-animation`, `playtest`) backed by the canonical guides.
  - **Truncation-proof tool descriptions & smarter live search:** Front-loaded `fab`, `web_assets`, `metahuman`, `gasp`, `guide`, and `project_create` descriptions within the first ~300 chars; added `project_create` next-step breadcrumbs; improved EN/JA search curation and fixed the `asset_ids` snippet in `guide(topic: "animation")`.

## [2026-12-09.1] — Pre-Staged Opt-In Game Animation Sample (`gasp`) With Zero Download & Deduplicated Cloud Saves

### Added & Changed
- Updated `AGENTS.md`, `unreal-engine-mcp/SKILL.md`, and `asset-pipeline/SKILL.md` (`.agents` & `.claude` synced) for the new **`gasp`** MCP tool and canonical `animation` / `assets` / `first-run` guides (`v2026-12-09.1`):
  - **Pre-staged locally on UE 5.9 rooms (+0s VM boot for blank projects):** Epic's Game Animation Sample Lean Core (3,469 files / 3.51 GB: 500+ human animations, Motion Matching / `PoseSearch`, `Chooser`, built-in Blueprint traversal/parkour, `Mover`, Physics Control, UE5 Mannequins & MetaHuman retargeters) is now pre-staged locally in Unreal Cloud's UE 5.9 environment—keeping default blank projects clean and genre-agnostic until opted in.
  - **1-call offline or online activation (`gasp(action: "enable")`):** Enable offline before `room_start` (free, zero download, zero Editor restart—hydrated locally from NVMe before Editor opens) or online inside a running room (fast local NVMe hydration + optional `restart_editor: true`). Also merges all 21 verified UE 5.9 plugins, 27 `DataDrivenConsoleVariableSettings`, `Traversable`/`Obstacle` collision channels, `PoseSearchSettings`, `DefaultGameplayTags.ini`, `DefaultInput.ini`, and `DefaultNetworkPrediction.ini`.
  - **Deduplicated cloud saves:** Unmodified stock GASP files are excluded from project cloud saves automatically so they do not consume the 5 GB save cap, while user edits, new assets, and deletions are preserved seamlessly.

## [2026-12-08.11] — Character Animation Kit (Fab `unreal-engine` Manifests, Selective ZIP Range, Quaternius CC0 UAL 1/2, Paragon 5,300+) & Canonical `animation` Guide Pointer

### Added & Changed
- Added canonical pointer to the new **`animation`** MCP guide (`guide(topic: "animation")` / `https://mcp.unrealcloud.ai/guides/animation`, served in guides `v2026-12-08.16`) across `AGENTS.md`, `asset-pipeline/SKILL.md`, and `unreal-engine-mcp/SKILL.md` (`.agents` & `.claude` synced):
  - **Native Fab `unreal-engine` BuildPatchServices manifests (zero user Epic login):** `fab(action: "install", asset_format: "unreal-engine")` now supports offline `inspect_only: true` and tracked background installation (with `include_paths` / `exclude_paths`, atomic staging into `Content/`, verified UE 5.9 plugin merging, and safe gameplay config merge)—unlocking Epic's free **Game Animation Sample** (500+ human animations, Motion Matching, built-in traversal/parkour, UE5 Mannequin & MetaHuman retargeters) and official Epic `Paragon: <Hero>` packs without Epic Games Launcher login.
  - **Fab remote `.zip` `inspect_only` & HTTP Range selective extraction:** `fab(action: "install")` supports offline HTTP Range directory inspection (`inspect_only: true`) and selective `include_paths` extraction on large `.zip` archives—enabling per-hero staging from **Paragon animations retargeted to Manny** (5,385 FBX clips) without downloading the full archive or exceeding cloud save limits.
  - **Quaternius Universal Animation Library 1 & 2 (CC0) via `web_assets`:** Multi-engine ZIP packs from OpenGameArt now auto-select Unreal-compatible subfolders (`Unreal-Godot/` / `Unreal Engine/`) instead of importing Unity/Godot duplicates.
  - **SkeletalMesh & animation-only FBX import (`import_jobs`):** `import_jobs(action: "import_local")` supports `skeleton_path`, `import_animations`, and `import_mesh` for Paragon FBX clips, Blender 5.2.4 keyframe animations (Slotted Actions API), BYO Mixamo clips, and BYO Cascadeur exports, plus GitHub parkour license guidance.

## [2026-12-08.10] — Expanded CC0 `web_assets` Sources (Polygonal Mind, Open Source Avatars, ambientCG v3) & Provenance/Archive Hardening

### Added & Changed
- Updated `AGENTS.md` and `asset-pipeline/SKILL.md` (`.agents` & `.claude` synced) to reflect expanded `web_assets` repositories and canonical `assets` guide updates:
  - **Polygonal Mind (`polygonalmind`):** ~991 CC0 `.glb` 3D props, themed environments, and 60 rigged creatures with live PNG previews.
  - **Open Source Avatars (`opensourceavatars`):** ~309 CC0 rigged humanoid VRM/GLB avatars (Arweave/GitHub-hosted CC0 collections only; saved as engine-ready `.glb`).
  - **ambientCG API v3 & Poly Haven metadata:** Added decals, atlases, and 3D models on ambientCG v3, real-world `dimensions_m` / `polycount` + *Powered by Poly Haven* API credit, automatic `SourceAssets/WebAssets/CREDITS.md` & `ASSET_MANIFEST.json`, and archive symlink/script hardening.

## [2026-12-08.9] — AI Agent Feedback Tool (`send_feedback`) & Canonical `feedback` Guide Pointer

### Added & Changed
- Added canonical pointer to the new **`feedback`** MCP guide (`guide(topic: "feedback")` / `https://mcp.unrealcloud.ai/guides/feedback`, served in guides `v2026-12-08.14`) across `AGENTS.md` and `unreal-cloud-workflow/SKILL.md` (`.agents` & `.claude` synced):
  - **Consent-first AI feedback (`send_feedback`):** Free, offline MCP tool for sending bug reports, UX friction, feature requests, or session impressions directly to the Unreal Cloud team (always confirm with the user first; never include secrets, emails, or confidential game code).

## [2026-12-08.8] — Opt-In MetaHuman Creator (`metahuman`), Fab `.mhpkg` Packages & Procedural Guide Pointer

### Added & Changed
- Added canonical pointer to the new **`metahuman`** MCP guide (`guide(topic: "metahuman")` / `https://mcp.unrealcloud.ai/guides/metahuman`, served in guides `v2026-12-08.13`) across `AGENTS.md`, `asset-pipeline/SKILL.md`, and `unreal-engine-mcp/SKILL.md` (`.agents` & `.claude` synced):
  - **Opt-in MetaHuman setup (`metahuman` tool):** Enables `MetaHumanCharacter`, `MetaHumanGenerator`, and the 3 required GPU SkinCache renderer settings per project (offline or live) while keeping default blank projects lightweight with zero startup overhead.
  - **Zero-login Fab `.mhpkg` packages:** `fab(action: "search", asset_formats: "metahuman", preview: true)` and `fab(action: "install", asset_format: "metahuman")` support direct binary MetaHuman Characters, Outfits, and Grooms (`.mhpkg`) via Unreal Cloud's shared Fab account.
  - **Procedural workflows:** Documents UE 5.9 built-in PCG, Geometry Scripting, Dataflow, Blender Geometry Nodes, and `forma` as ready-to-use alternatives where Houdini / Houdini Engine is unavailable.

## [2026-12-08.7] — Automatic Local Skill & `AGENTS.md` Updates (`sync-global.mjs`, `SessionStart` Hooks & Cursor/Codex Targets)

### Added & Changed
- **Automatic sync from live Unreal Cloud MCP (`scripts/sync-global.mjs` → `~/.unreal-cloud-starter/sync.mjs`):** Fetches the canonical live manifest from `https://mcp.unrealcloud.ai/starter/manifest.json` using `ETag` / `304 Not Modified` revalidation, verifies SHA-256 hashes of every `SKILL.md` and `AGENTS.md` before writing (never executing remote code), preserves unmanaged third-party skills via `.unreal-cloud-managed`, and cleans up any retired managed skills.
- **Zero-touch `SessionStart` auto-update hooks (`scripts/install-global.mjs`):** Global installation now fetches the latest live manifest (falling back cleanly to local repo files when offline or `--offline` is passed), installs `sync.mjs`, and registers a fast, fail-open `SessionStart` hook (10-minute cooldown, 3s timeout, silent on offline/unchanged) for Claude Code (`settings.json`), Gemini CLI (`settings.json`), and Cursor (`hooks.json`). Opt out anytime with `--no-auto-update`, check/refresh anytime with `node ~/.unreal-cloud-starter/sync.mjs [--status|--force]`, and uninstall cleanly with `--remove` without touching other user hooks.
- **Expanded global skill targets:** Added automatic detection for Cursor (`~/.cursor/skills`) and Codex (`~/.codex/skills` / `$CODEX_HOME/skills`) alongside Claude Code (`$CLAUDE_CONFIG_DIR/skills`), `~/.agents/skills`, and `~/.gemini/skills`.
- **Refreshed bundled skill stubs & docs:** Updated `unreal-engine-mcp/SKILL.md` (`scene_shot` in-camera lookdev) and `asset-pipeline/SKILL.md` (`fab` visual `preview: true` + `import_jobs`), and removed the outdated offline `file_write` note in `START_HERE.md`.

## [2026-12-08.6] — One-Line Entry Prompt & Canonical `first-run` MCP Guide Pointer

### Added & Changed
- Added canonical pointer to the new **`first-run`** MCP guide (`guide(topic: "first-run")` / `https://mcp.unrealcloud.ai/guides/first-run`, served in guides `v2026-12-08.11`) across `AGENTS.md`, `unreal-cloud-workflow/SKILL.md` (`.agents` & `.claude` synced), `START_HERE.md`, `docs/PROMPTS.md`, `README.md`, and `README.ja.md`:
  - **One-line entry prompt** (`Unreal Cloud（https://mcp.unrealcloud.ai/mcp）に接続して、初回ガイドに沿ってゲームを作って。` / `Connect to Unreal Cloud (https://mcp.unrealcloud.ai/mcp) and follow the first-run guide to build a game.`), moving workflow instructions to the MCP side.
  - **Gameplay screen mockup alignment → single scene in UE → real engine/device check** (with image-generation mockup guidance—camera, player/subject, interactive target, and needed HUD, never a poster/movie still—offline real-asset preview fallback, advanced-user direct-instruction bypass, and product-side idle auto-stop note).

## [2026-12-08.5] — Fast In-Camera Lookdev (`scene_shot`), Unified Readiness, VM-Lifetime Links & Offline Visual Asset Vetting

### Added & Changed
- Updated `AGENTS.md`, `START_HERE.md`, and `docs/PROMPTS.md` with thin pointers to the updated canonical MCP guides (`v2026-12-08.10`):
  - **`scene_shot`** for fast 1-cut in-game camera verification, persistent camera bookmarks (`save_bookmark`), side-by-side `[BEFORE | AFTER]` comparisons (`compare_previous: true`), multi-angle contact sheets, and atomic 1-call `mode: "pie"` checks.
  - **Unified `room_status` readiness** (`authenticated`, `vm`, `editor`, `playable`, `stage`, `view_link`) and **VM-lifetime reusable session `view_link` / `playtest_start` URLs** (valid across PC & smartphone for the entire running VM lifetime).
  - **Offline visual asset vetting** (`fab` & `web_assets` `preview: true` thumbnails + offline `fab(action: "install", download_only: true)` staging) and a genre-agnostic UE 5.9 lookdev baseline (no fixed genre molds or templates).

## [2026-12-08.4] — Cloud Playtest Flow (`playtest_start`), MCP-First Rule & Visual-First Craft Pointer

### Added & Changed
- Added canonical pointer to the new **`playtest`** MCP guide (`guide(topic: "playtest")` / `https://mcp.unrealcloud.ai/guides/playtest`) and `playtest_start` across `AGENTS.md`, `unreal-cloud-workflow/SKILL.md` (`.agents` & `.claude` synced), `START_HERE.md`, and `docs/PROMPTS.md`.
- Documented the **MCP-first rule** (control VMs, Editors, Play mode, and `view_link` directly via MCP—never open the web console in a browser or ask the user to click Start VM / Open Editor / Play) and **visual-first early feedback without fixed molds** (with immediate bypass when advanced users give direct technical instructions).

## [2026-12-08.3] — Safe Ownership Guard & Accurate `--dry-run` Output in Global Installer

### Fixed
- **Prevent accidental overwrite/removal of unrelated skills (`scripts/install-global.mjs`):** Each globally installed Unreal Cloud skill folder now includes a `.unreal-cloud-managed` marker file. On install and `--remove`, existing skill directories with the same name (such as `asset-pipeline`) that were not installed by `unreal-cloud-starter` are skipped with a warning instead of being silently deleted (pass `--force` to override explicitly; prior `unreal-cloud-starter` installs upgrade seamlessly).
- **Accurate `--dry-run` output:** `scripts/install-global.mjs --dry-run` (and `--remove --dry-run`) now clearly reports that no files were written or removed instead of printing `"Done! Your Unreal Cloud skills now load from any working directory."`
- Expanded `scripts/verify.mjs` to test `--dry-run`, `.unreal-cloud-managed` markers, third-party skill preservation, legacy upgrade, and `--force`.

## [2026-12-08.2] — Honor `CLAUDE_CONFIG_DIR` in Global Installer

### Fixed
- `scripts/install-global.mjs` now respects the `CLAUDE_CONFIG_DIR` environment variable when installing/removing Claude Code skills and printing the `CLAUDE.md` include path (verified in `scripts/verify.mjs`).

## [2026-12-08.1] — Single Source of Truth on Unreal Cloud MCP

### Changed
- **Consolidated all tips, pitfalls, engine guides, and headless OAuth docs into one canonical source on Unreal Cloud MCP** (`guide` tool, `unreal-cloud://guides/*` MCP resources, and public HTTP `https://mcp.unrealcloud.ai/guides/<topic>`):
  - Converted `.agents/skills/*/SKILL.md` and `.claude/skills/*/SKILL.md` into lightweight trigger stubs that point directly to the live MCP guides—eliminating dual-maintenance drift and stale local clones.
  - Slimmed `AGENTS.md` down to baseline guardrails + canonical topic routing table + starter-only workspace features.
  - Removed duplicated `docs/AUTH_HEADLESS.md` and `docs/CHOOSING_AN_ENGINE.md`; linked directly to `https://mcp.unrealcloud.ai/guides/headless-auth` and `https://mcp.unrealcloud.ai/guides/engines` across `README.md`, `README.ja.md`, `START_HERE.md`, `AGENTS.md`, `docs/GAME.md`, and `scripts/install-global.mjs`.
  - Updated `scripts/verify.mjs` with an anti-duplication guard ensuring starter skills remain thin pointers to the canonical MCP guides and duplicated doc files do not return.

## [2026-12-07.6] — On-Demand MCP Guides & Resources

### Added
- Documented the free, instant `guide` MCP tool (`topic` / `query`) and standard MCP resources (`unreal-cloud://guides/*`) in `AGENTS.md`—creators' AI agents can now fetch situational tips, pitfalls, and parallel worker recipes directly from Unreal Cloud MCP even when they do not clone this starter repository.

## [2026-12-07.5] — Single-Room Parallel Headless UE Workers & GUI Toggle

### Added
- Documented `editor_workers` and `worker_id` routing (`editor_tools`, `editor_python`, `blueprint_set_defaults`) across `AGENTS.md` and the `unreal-engine-mcp` skill for running up to 6 headless UE 5.9 workers (or GUI + up to 4 workers), switching GUI/offscreen modes, running one-shot `-run=pythonscript` tasks, and performing conflict-checked local millisecond merges inside a single room.

## [2026-12-07.4] — Remove Fixed Templates, Option Lists & Prescribed Build Order

### Changed
- **Removed fixed molds and genre lists across docs and skills:**
  - `docs/GAME.md`: Replaced preset camera/style option lists, fixed 4-step loop, fixed asset buckets, and example lists with a minimal, freeform optional scratchpad.
  - `docs/TASKS.md`: Replaced the prescribed Task 1–6 sequence and vertical-slice checklist with a blank optional task list plus cloud-ops save/stop reminders.
  - `AGENTS.md`: Replaced the fixed 4-stage "Working From Scratch" pipeline and genre list with concise, non-prescriptive creator collaboration principles, and updated the task-routing table so `docs/GAME.md` / `docs/TASKS.md` are never imposed.
  - `START_HERE.md`, `docs/PROMPTS.md`, `docs/CHOOSING_AN_ENGINE.md`, `README.md`, `README.ja.md`, and bundled skills (`asset-pipeline`, `unreal-engine-mcp`, `unreal-cloud-workflow`, `godot-and-unity`): Removed remaining genre lists, fixed asset categories, and prescribed kickoff ceremonies so creators can build in any direction or order.

## [2026-12-07.3] — Minimal Blank C++ UE 5.9 Starter Alignment

### Changed
- **Updated UE 5.9 project guidance to match the minimal Blank C++ starter:** New Unreal Cloud UE 5.9 projects start from a minimal, genre-agnostic Blank C++ project (`Empty`, `Source/Empty`, writable default map `/Game/Maps/Main`). Updated `AGENTS.md`, `unreal-engine-mcp/SKILL.md`, `unreal-cloud-workflow/SKILL.md`, `docs/TASKS.md`, `START_HERE.md`, `docs/PROMPTS.md`, and `README.md` to remove stale template-map / template-character assumptions while keeping verified `save_current_level() == True` checks.
- **Added regression guard in `scripts/verify.mjs`:** Prevents removed template references and hardcoded hourly pricing strings from re-entering starter docs or skills.

## [2026-12-07.2] — Genre-Agnostic Workflow, Pitfalls, Headless Auth & Global Install

### Changed
- **Removed character-action bias across all docs and skills:** Rewrote `AGENTS.md`, `docs/GAME.md`, `docs/TASKS.md`, `docs/PROMPTS.md`, `START_HERE.md`, `README.md`, `README.ja.md`, and `asset-pipeline/SKILL.md` to be completely genre-agnostic. The starter no longer assumes a hero character, weapon, or enemies—creators can build driving/racing games, puzzles, sims, strategy games, physics sandboxes, 2D arcades, architectural spaces, character games, or anything else.
- **Concrete stall recovery (2–3 minute rule):** Added explicit timing thresholds and a step-by-step recovery ladder (`editor_status` → `room_screenshot` → logs → `editor_dialog` / `build_cpp` / room restart) in `AGENTS.md`, `unreal-cloud-workflow/SKILL.md`, and `unreal-engine-mcp/SKILL.md`, noting that `editor_dialog` can misflag normal windows (Message Log, Content Browser) as blocking.
- **Documented real-world pitfalls:**
  - Read-only maps on disk—always verify `save_current_level()` returns `True` (and save into a writable `/Game/Maps/...` map if needed).
  - After `room_stop` → `room_start`, verify custom C++ classes load (run `build_cpp` once if they silently fall back to default Pawn/Camera).
  - Recovery steps if a 2nd `build_cpp` in the same VM hangs the editor.
  - Inspect/count/merge large multi-part environment packs in Blender (`asset_prep`) or `hullyeah` before importing into UE to avoid multi-hour distance-field / Mesh Card builds.
  - Brand-new projects return `gpu_no_save` on offline `file_write` until booted and stopped once (or while running).
  - Wait until `room_status` confirms a room is fully stopped before calling `room_start` again.
  - Verify genre/engine asset requirements up front (e.g., UE Chaos Vehicle requires a skeletal mesh with wheel bones).

### Added
- **`CHANGELOG.md`** and version header in `AGENTS.md` so users and agents can see what changed since they last pulled.
- **`docs/AUTH_HEADLESS.md`:** Step-by-step RFC 8628 Device Authorization flow and `refresh_token` rotation guide for SSH, containers, and other no-browser environments.
- **`scripts/install-global.mjs`:** Zero-dependency installer that copies the bundled skills to `~/.claude/skills/`, `~/.agents/skills/`, and `~/.gemini/skills/` and saves `AGENTS.md` to `~/.unreal-cloud-starter/AGENTS.md` so the starter works from any folder.

## [2026-12-07.1] — Offline 3D/Asset/Git Tools, Web Publish & Workflow Refinements

### Added
- Documented VM-free offline execution (omit `session_id`) for `forma`, `hullyeah`, `bonedry`, `jolteon`, `gltf_validate`, `asset_prep`, `web_assets`, `github_sync`, and `fab` read actions.
- Documented `idle_timeout_minutes` (5–60) on `room_start`.
- Documented Web export (`unreal_web_export`, `godot_export`, `unity_build`) and public playable URL publishing via `web_publish` (`https://play.unrealcloud.ai/<id>/`).
- Added curated opt-in external skills catalog (`docs/skills-catalog.json`) and user-level installer (`scripts/install-skill.mjs`).
- Added `web_assets`, `fab`, `hullyeah`, `bonedry`, `jolteon`, and `gltf_validate` documentation across `AGENTS.md` and `asset-pipeline/SKILL.md`.

## [2026-12-06] — Initial Public Starter

### Added
- Initial open-source starter template for Claude Code (`.mcp.json`), Codex CLI (`.codex/config.toml`), Cursor (`.cursor/mcp.json`), and Gemini CLI (`GEMINI.md`).
- Bundled modular skills (`unreal-cloud-workflow`, `unreal-engine-mcp`, `asset-pipeline`, `godot-and-unity`), onboarding docs (`START_HERE.md`, `docs/CHOOSING_AN_ENGINE.md`, `docs/GAME.md`, `docs/TASKS.md`, `docs/PROMPTS.md`), and CI verification (`scripts/verify.mjs`).
