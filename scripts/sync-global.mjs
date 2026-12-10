#!/usr/bin/env node
/**
 * Sync Unreal Cloud Starter's globally installed skills and AGENTS.md directly
 * from the canonical live Unreal Cloud MCP manifest (SHA-256 verified, zero deps,
 * standalone so ~/.unreal-cloud-starter/sync.mjs runs on macOS/Linux/Windows).
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const DEFAULT_MANIFEST_URL = "https://mcp.unrealcloud.ai/starter/manifest.json";
export const MARKER_FILENAME = ".unreal-cloud-managed";
export const SKILL_NAME_RE = /^[a-z0-9][a-z0-9-]*$/;
const SHA256_RE = /^[0-9a-f]{64}$/;
const DEFAULT_INTERVAL_SEC = 600;
const AUTO_TIMEOUT_MS = 3000;
const MANUAL_TIMEOUT_MS = 10000;
const AUTO_WATCHDOG_MS = 4000;

export const isPlainObject = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
export const readText = (p) => (existsSync(p) ? readFileSync(p, "utf8") : null);
export const sha256Hex = (text) => createHash("sha256").update(String(text), "utf8").digest("hex");
export const isDirectRun = (metaUrl) => !process.argv[1] || resolve(process.argv[1]) === resolve(fileURLToPath(metaUrl));

export function readJson(filePath, fallback = null) {
  const raw = readText(filePath);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return isPlainObject(parsed) ? parsed : fallback;
  } catch { return fallback; }
}

export function writeJson(filePath, data) {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, JSON.stringify(data, null, 2) + "\n", "utf8");
}

export function parseCliArgs(args, { flags = [], valueFlags = [], maxPositionals = 0 } = {}) {
  if (args.includes("-h") || args.includes("--help")) return { help: true, opts: {}, positionals: [] };
  const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  const opts = Object.fromEntries([...flags.map((f) => [camel(f), false]), ...valueFlags.map((f) => [camel(f), null])]);
  const flagSet = new Set(flags);
  const valSet = new Set(valueFlags);
  const positionals = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith("--") && flagSet.has(a.slice(2))) opts[camel(a.slice(2))] = true;
    else if (a.startsWith("--") && valSet.has(a.slice(2))) {
      const val = args[++i];
      if (!val) throw new Error(`${a} requires a value`);
      opts[camel(a.slice(2))] = val;
    } else if (a.startsWith("-")) throw new Error(`Unknown option: ${a}`);
    else if (positionals.length < maxPositionals) positionals.push(a);
    else throw new Error(`${maxPositionals ? "Unexpected argument" : "Unknown option"}: ${a}`);
  }
  return { help: false, opts, positionals };
}

export function getEnvPaths(env = process.env) {
  const home = env.UNREAL_CLOUD_SKILL_HOME ? resolve(env.UNREAL_CLOUD_SKILL_HOME) : homedir();
  const claudeDir = env.CLAUDE_CONFIG_DIR ? resolve(env.CLAUDE_CONFIG_DIR) : join(home, ".claude");
  const codexDir = env.CODEX_HOME ? resolve(env.CODEX_HOME) : join(home, ".codex");
  const globalGuideDir = join(home, ".unreal-cloud-starter");
  const mk = (detectDir, hookKind = null, hookFile = null) => ({
    detectDir, skillsDir: join(detectDir, "skills"), hookKind, hookPath: hookFile ? join(detectDir, hookFile) : null,
  });
  return {
    home, globalGuideDir,
    statePath: join(globalGuideDir, "state.json"),
    syncScriptPath: join(globalGuideDir, "sync.mjs"),
    targets: {
      claude: mk(claudeDir, "settings-session-start", "settings.json"),
      agents: mk(join(home, ".agents")),
      codex: mk(codexDir),
      gemini: mk(join(home, ".gemini"), "settings-session-start", "settings.json"),
      cursor: mk(join(home, ".cursor"), "cursor-session-start", "hooks.json"),
    },
  };
}

export function resolveManifestUrl(overrideUrl, env = process.env) {
  const candidate = (overrideUrl || env.UNREAL_CLOUD_STARTER_MANIFEST_URL || DEFAULT_MANIFEST_URL).trim();
  let parsed;
  try { parsed = new URL(candidate); } catch { throw new Error(`Invalid manifest URL: ${candidate}`); }
  const loopback = parsed.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(parsed.hostname);
  if (parsed.protocol !== "https:" && !loopback) throw new Error(`Refusing non-HTTPS manifest URL: ${candidate}`);
  return parsed.toString();
}

export function isManagedSkillDir(dir) {
  if (!existsSync(dir)) return false;
  if (existsSync(join(dir, MARKER_FILENAME))) return true;
  // Backwards-compatible detection for skills installed by unreal-cloud-starter <= 2026-12-08.2
  try {
    const content = readText(join(dir, "SKILL.md"));
    return Boolean(content && (content.includes("https://mcp.unrealcloud.ai/guides/") || content.includes("unreal-cloud://guides/")));
  } catch { return false; }
}

export const readState = (statePath) => readJson(statePath, {});
export const writeState = (statePath, state) => writeJson(statePath, state);

export function resolveTargets(targetArg, paths = getEnvPaths(), savedTargets = null) {
  const allKeys = Object.keys(paths.targets);
  if (targetArg === "all") return allKeys;
  if (!targetArg || targetArg === "auto") {
    const detected = allKeys.filter((n) => existsSync(paths.targets[n].detectDir));
    const saved = Array.isArray(savedTargets) ? savedTargets.filter((n) => typeof n === "string" && paths.targets[n]) : [];
    const merged = [...new Set([...saved, ...detected])];
    return merged.length > 0 ? merged : ["claude", "agents"];
  }
  const parts = String(targetArg).split(",").map((s) => s.trim()).filter(Boolean);
  if (!parts.length) throw new Error(`Invalid --target "${targetArg}". Expected auto, all, ${allKeys.join(", ")}.`);
  for (const p of parts) {
    if (!paths.targets[p]) throw new Error(`Unknown --target "${p}". Expected auto, all, ${allKeys.join(", ")}.`);
  }
  return [...new Set(parts)];
}

export const isUnrealCloudHookCommand = (cmd) =>
  typeof cmd === "string" && cmd.replaceAll("\\", "/").includes("/.unreal-cloud-starter/sync.mjs");

export const buildSyncHookCommand = (syncScriptPath) =>
  `node "${String(syncScriptPath).replaceAll('"', '\\"')}" --auto --quiet`;

function readJsonObjectOrDefault(filePath, defaultObj) {
  if (!existsSync(filePath)) return { ok: true, data: structuredClone(defaultObj) };
  try {
    const raw = readFileSync(filePath, "utf8").trim();
    if (!raw) return { ok: true, data: structuredClone(defaultObj) };
    const parsed = JSON.parse(raw);
    return isPlainObject(parsed) ? { ok: true, data: parsed } : { ok: false, reason: "root is not a JSON object" };
  } catch (err) { return { ok: false, reason: err.message }; }
}

function stripHookEntries(list, isCursor) {
  if (isCursor) {
    const next = list.filter((h) => !isUnrealCloudHookCommand(h?.command));
    return { next, changed: next.length !== list.length };
  }
  let changed = false;
  const next = [];
  for (const g of list) {
    if (isPlainObject(g) && Array.isArray(g.hooks)) {
      const kept = g.hooks.filter((h) => !isUnrealCloudHookCommand(h?.command));
      if (kept.length !== g.hooks.length) changed = true;
      if (kept.length > 0) next.push({ ...g, hooks: kept });
    } else next.push(g);
  }
  return { next, changed };
}

function mutateAutoUpdateHooks(targets, paths, mode, { dryRun = false, quiet = false } = {}) {
  const command = mode === "install" ? buildSyncHookCommand(paths.syncScriptPath) : null;
  const results = [];
  for (const t of targets) {
    const cfg = paths.targets[t];
    if (!cfg?.hookKind || !cfg.hookPath || (mode === "remove" && !existsSync(cfg.hookPath))) continue;
    const isCursor = cfg.hookKind === "cursor-session-start";
    const key = isCursor ? "sessionStart" : "SessionStart";
    const parsed = readJsonObjectOrDefault(cfg.hookPath, isCursor ? { version: 1, hooks: {} } : {});
    if (!parsed.ok) {
      if (!quiet) console.warn(`  ! [skip hook] ${cfg.hookPath} is not plain JSON (${parsed.reason}); leaving untouched`);
      results.push({ target: t, path: cfg.hookPath, status: "skipped-invalid-json" });
      continue;
    }
    const data = parsed.data;
    if (mode === "install") {
      if (isCursor && data.version === undefined) data.version = 1;
      if (!isPlainObject(data.hooks)) data.hooks = {};
      const { next } = stripHookEntries(Array.isArray(data.hooks[key]) ? data.hooks[key] : [], isCursor);
      data.hooks[key] = [...next, isCursor ? { command } : { matcher: "startup", hooks: [{ type: "command", command }] }];
      if (!dryRun) writeJson(cfg.hookPath, data);
      results.push({ target: t, path: cfg.hookPath, status: dryRun ? "would-install" : "installed" });
    } else if (Array.isArray(data.hooks?.[key])) {
      const { next, changed } = stripHookEntries(data.hooks[key], isCursor);
      if (!changed) continue;
      if (next.length > 0) data.hooks[key] = next;
      else delete data.hooks[key];
      if (!isCursor && Object.keys(data.hooks).length === 0) delete data.hooks;
      if (!dryRun) writeJson(cfg.hookPath, data);
      results.push({ target: t, path: cfg.hookPath, status: dryRun ? "would-remove" : "removed" });
    }
  }
  return results;
}

export const installAutoUpdateHooks = (targets, paths = getEnvPaths(), opts = {}) => mutateAutoUpdateHooks(targets, paths, "install", opts);
export const removeAutoUpdateHooks = (targets, paths = getEnvPaths(), opts = {}) => mutateAutoUpdateHooks(targets, paths, "remove", opts);

function assertEntrySha256(label, entry) {
  if (!entry || typeof entry.content !== "string" || !entry.content) throw new Error(`Invalid starter manifest: missing content for ${label}`);
  if (typeof entry.sha256 !== "string" || !SHA256_RE.test(entry.sha256)) throw new Error(`Missing or invalid sha256 for ${label}`);
  const actual = sha256Hex(entry.content);
  if (actual !== entry.sha256) throw new Error(`SHA-256 mismatch for ${label} (expected ${entry.sha256}, got ${actual})`);
}

export function validateManifest(manifest) {
  if (!isPlainObject(manifest)) throw new Error("Invalid starter manifest: expected JSON object");
  if (manifest.schema_version !== 1) throw new Error(`Unsupported starter manifest schema_version: ${manifest.schema_version}`);
  if (typeof manifest.version !== "string" || !manifest.version.trim()) throw new Error("Invalid starter manifest: missing version");
  if (!Array.isArray(manifest.skills) || !manifest.skills.length) throw new Error("Invalid starter manifest: missing skills array");
  const seen = new Set();
  for (const s of manifest.skills) {
    if (!isPlainObject(s)) throw new Error("Invalid skill entry in manifest");
    if (typeof s.name !== "string" || !SKILL_NAME_RE.test(s.name)) throw new Error(`Invalid skill name in manifest: ${String(s.name)}`);
    if (seen.has(s.name)) throw new Error(`Duplicate skill name in manifest: ${s.name}`);
    seen.add(s.name);
    assertEntrySha256(`skill ${s.name}`, s);
  }
  assertEntrySha256("AGENTS.md", manifest.docs?.["AGENTS.md"]);
  if (manifest.retired_skills !== undefined) {
    if (!Array.isArray(manifest.retired_skills)) throw new Error("Invalid starter manifest: retired_skills must be an array");
    for (const r of manifest.retired_skills) {
      if (typeof r !== "string" || !SKILL_NAME_RE.test(r)) throw new Error(`Invalid retired skill name in manifest: ${String(r)}`);
    }
  }
  return manifest;
}

export async function fetchStarterManifest(manifestUrl, { etag = null, timeoutMs = MANUAL_TIMEOUT_MS, fetchImpl = globalThis.fetch } = {}) {
  const headers = { accept: "application/json", "user-agent": "unreal-cloud-sync/1.0", ...(etag ? { "if-none-match": etag } : {}) };
  const res = await fetchImpl(manifestUrl, { method: "GET", headers, signal: AbortSignal.timeout(timeoutMs) });
  if (res.status === 304) return { notModified: true, etag: res.headers.get("etag") || etag };
  if (!res.ok) throw new Error(`Failed to fetch manifest (${res.status} ${res.statusText})`);
  return { notModified: false, etag: res.headers.get("etag") || null, manifest: validateManifest(await res.json()) };
}

export function applyManifestFiles(manifest, targets, paths = getEnvPaths(), { dryRun = false, overwriteUnmanaged = false, quiet = false, sourceUrl = DEFAULT_MANIFEST_URL } = {}) {
  const markerPayload = JSON.stringify({ managedBy: "unreal-cloud-starter", version: manifest.version, source: sourceUrl }, null, 2) + "\n";
  let updatedCount = 0;
  let skippedCount = 0;
  let removedRetiredCount = 0;

  for (const t of targets) {
    const skillsDir = paths.targets[t].skillsDir;
    if (!dryRun) mkdirSync(skillsDir, { recursive: true });
    for (const skill of manifest.skills) {
      const dstDir = join(skillsDir, skill.name);
      const dstMd = join(dstDir, "SKILL.md");
      if (existsSync(dstDir) && !isManagedSkillDir(dstDir) && !overwriteUnmanaged) {
        if (!quiet) console.warn(`  ! [skip] ${dstDir} already exists and is not managed by unreal-cloud-starter (pass --overwrite-unmanaged to overwrite)`);
        skippedCount++;
        continue;
      }
      if (readText(dstMd) !== skill.content || readText(join(dstDir, MARKER_FILENAME)) !== markerPayload) updatedCount++;
      if (!dryRun) {
        mkdirSync(dstDir, { recursive: true });
        writeFileSync(dstMd, skill.content, "utf8");
        writeFileSync(join(dstDir, MARKER_FILENAME), markerPayload, "utf8");
      }
    }
    for (const retired of manifest.retired_skills || []) {
      const dstDir = join(skillsDir, retired);
      if (existsSync(dstDir) && isManagedSkillDir(dstDir)) {
        if (!dryRun) rmSync(dstDir, { recursive: true, force: true });
        removedRetiredCount++;
      }
    }
  }

  const agentsDst = join(paths.globalGuideDir, "AGENTS.md");
  const agentsContent = manifest.docs["AGENTS.md"].content;
  if (readText(agentsDst) !== agentsContent) updatedCount++;
  if (!dryRun) {
    mkdirSync(paths.globalGuideDir, { recursive: true });
    writeFileSync(agentsDst, agentsContent, "utf8");
  }
  return { updatedCount, skippedCount, removedRetiredCount };
}

export async function syncGlobal(options = {}) {
  const {
    targetArg = null, auto = false, quiet = false, force = false, overwriteUnmanaged = false,
    dryRun = false, installHooks = false, removeHooks = false, manifestUrl: manifestUrlOverride = null,
    env = process.env, fetchImpl = globalThis.fetch, nowMs = Date.now(),
  } = options;

  const paths = getEnvPaths(env);
  const state = readState(paths.statePath);
  const manifestUrl = resolveManifestUrl(manifestUrlOverride, env);
  const targets = resolveTargets(targetArg || "auto", paths, state.targets);

  if (removeHooks) {
    const hookResults = removeAutoUpdateHooks(resolveTargets(targetArg || "all", paths, state.targets), paths, { dryRun, quiet });
    if (!dryRun && existsSync(paths.statePath)) writeState(paths.statePath, { ...state, autoUpdate: false });
    return { status: "hooks-removed", hookResults };
  }
  if (auto && state.autoUpdate === false) return { status: "disabled", version: state.version || null };

  const intervalSec = Number(env.UNREAL_CLOUD_SYNC_INTERVAL_SEC);
  const cooldownMs = (Number.isFinite(intervalSec) && intervalSec >= 0 ? intervalSec : DEFAULT_INTERVAL_SEC) * 1000;
  if (auto && !force && state.lastCheckedAt) {
    const elapsed = nowMs - Date.parse(state.lastCheckedAt);
    if (Number.isFinite(elapsed) && elapsed >= 0 && elapsed < cooldownMs) return { status: "throttled", version: state.version || null };
  }

  const nowIso = new Date(nowMs).toISOString();
  let fetched;
  try {
    fetched = await fetchStarterManifest(manifestUrl, { etag: force ? null : state.etag || null, timeoutMs: auto ? AUTO_TIMEOUT_MS : MANUAL_TIMEOUT_MS, fetchImpl });
  } catch (err) {
    if (auto || quiet) return { status: "offline-skipped", error: err.message, version: state.version || null };
    throw err;
  }

  const nextAutoUpdate = installHooks ? true : state.autoUpdate ?? true;
  const applied = fetched.notModified ? null : applyManifestFiles(fetched.manifest, targets, paths, { dryRun, overwriteUnmanaged, quiet, sourceUrl: manifestUrl });

  if (!dryRun && installHooks) {
    try {
      const selfPath = resolve(fileURLToPath(import.meta.url));
      if (existsSync(selfPath) && selfPath !== resolve(paths.syncScriptPath)) {
        mkdirSync(paths.globalGuideDir, { recursive: true });
        writeFileSync(paths.syncScriptPath, readFileSync(selfPath, "utf8"), "utf8");
      }
    } catch { /* ignore when executed from stdin */ }
  }
  const hookResults = installHooks ? installAutoUpdateHooks(targets, paths, { dryRun, quiet }) : [];

  if (!dryRun) {
    const base = { schemaVersion: 1, manifestUrl, targets, autoUpdate: nextAutoUpdate, lastCheckedAt: nowIso };
    writeState(paths.statePath, fetched.notModified
      ? { ...state, ...base, etag: fetched.etag || state.etag || null }
      : { ...base, version: fetched.manifest.version, guidesVersion: fetched.manifest.guides_version || null, etag: fetched.etag || null, lastUpdatedAt: applied.updatedCount > 0 || !state.lastUpdatedAt ? nowIso : state.lastUpdatedAt });
  }
  if (fetched.notModified) return { status: "not-modified", version: state.version || null, targets, hookResults };
  return { status: applied.updatedCount > 0 ? "updated" : "up-to-date", previousVersion: state.version || null, version: fetched.manifest.version, guidesVersion: fetched.manifest.guides_version || null, targets, ...applied, hookResults };
}

export const formatStatusLines = (state, paths) => [
  `Local guide dir:   ${paths.globalGuideDir}`,
  `Installed version: ${state.version || "(not installed)"}`,
  `Auto-update:       ${state.autoUpdate === false ? "disabled" : "enabled"}`,
  `Targets:           ${(state.targets || resolveTargets("auto", paths)).join(", ")}`,
  ...(state.lastCheckedAt ? [`Last checked:      ${state.lastCheckedAt}`] : []),
  ...(state.lastUpdatedAt ? [`Last updated:      ${state.lastUpdatedAt}`] : []),
];

async function main() {
  const { help, opts } = parseCliArgs(process.argv.slice(2), {
    flags: ["auto", "quiet", "force", "overwrite-unmanaged", "dry-run", "status", "install-hooks", "remove-hooks"],
    valueFlags: ["target"],
  });
  if (help) {
    return console.log(`Usage:
  node sync.mjs [--target auto|all|claude|agents|codex|gemini|cursor] [--force] [--dry-run] [--quiet]
  node sync.mjs --auto --quiet        (non-blocking SessionStart hook mode with 10m cooldown)
  node sync.mjs --status              (compare local installed version vs live Unreal Cloud MCP)
  node sync.mjs --install-hooks       (sync + register SessionStart auto-update hooks)
  node sync.mjs --remove-hooks        (remove SessionStart auto-update hooks and disable auto-sync)`);
  }
  if (opts.auto) setTimeout(() => process.exit(0), AUTO_WATCHDOG_MS).unref();

  const paths = getEnvPaths();
  if (opts.status) {
    const state = readState(paths.statePath);
    for (const line of formatStatusLines(state, paths)) console.log(line);
    try {
      const live = (await fetchStarterManifest(resolveManifestUrl(), { timeoutMs: MANUAL_TIMEOUT_MS })).manifest.version;
      console.log(`Live MCP version:  ${live}\nStatus:            ${state.version === live ? "up to date" : "update available (run: node ~/.unreal-cloud-starter/sync.mjs)"}`);
    } catch (err) { console.log(`Live MCP version:  unavailable (${err.message})`); }
    return;
  }

  const res = await syncGlobal({ ...opts, targetArg: opts.target });
  if (opts.quiet) return;
  const messages = {
    "hooks-removed": "Removed Unreal Cloud auto-update hooks and disabled automatic sync.",
    disabled: "Auto-update is disabled (run without --auto or pass --install-hooks to re-enable).",
    throttled: `Checked recently; still at ${res.version || "latest"} (pass --force to check now).`,
    "not-modified": `Already up to date (${res.version || "latest"}).`,
  };
  if (messages[res.status]) return console.log(messages[res.status]);
  if (res.status === "updated" || res.status === "up-to-date") {
    console.log(`${opts.dryRun ? "[dry-run] " : ""}Synced Unreal Cloud skills & AGENTS.md to ${res.version} (targets: ${res.targets.join(", ")}${res.skippedCount ? `, skipped ${res.skippedCount} unmanaged` : ""}).`);
    for (const h of res.hookResults || []) console.log(`  hook [${h.status}]: ${h.path}`);
  }
}

if (isDirectRun(import.meta.url)) {
  main().catch((err) => {
    if (process.argv.includes("--auto") || process.argv.includes("--quiet")) process.exit(0);
    console.error(`Error: ${err.message}`);
    process.exit(1);
  });
}
