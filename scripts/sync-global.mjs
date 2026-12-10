#!/usr/bin/env node
/**
 * Sync Unreal Cloud Starter's globally installed skills and AGENTS.md directly
 * from the canonical live Unreal Cloud MCP manifest so local environments stay
 * automatically up to date whenever MCP tools or guides change.
 *
 * Security model:
 * - Only downloads and writes Markdown (SKILL.md, AGENTS.md) and metadata JSON
 *   (.unreal-cloud-managed, state.json); never executes remote code.
 * - Verifies SHA-256 of every file against the manifest before writing.
 * - Strictly validates skill directory names (no path traversal).
 * - Preserves unmanaged third-party skill directories unless --force is passed.
 *
 * Zero npm dependencies; works on macOS, Linux, and Windows (Node 18+).
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const DEFAULT_MANIFEST_URL = "https://mcp.unrealcloud.ai/starter/manifest.json";
export const MARKER_FILENAME = ".unreal-cloud-managed";
export const SKILL_NAME_RE = /^[a-z0-9][a-z0-9-]*$/;
const DEFAULT_INTERVAL_SEC = 600;
const AUTO_TIMEOUT_MS = 3000;
const MANUAL_TIMEOUT_MS = 10000;
const AUTO_WATCHDOG_MS = 4000;

export function getEnvPaths(env = process.env) {
  const home = env.UNREAL_CLOUD_SKILL_HOME ? resolve(env.UNREAL_CLOUD_SKILL_HOME) : homedir();
  const claudeDir = env.CLAUDE_CONFIG_DIR ? resolve(env.CLAUDE_CONFIG_DIR) : join(home, ".claude");
  const codexDir = env.CODEX_HOME ? resolve(env.CODEX_HOME) : join(home, ".codex");
  const agentsDir = join(home, ".agents");
  const geminiDir = join(home, ".gemini");
  const cursorDir = join(home, ".cursor");
  const globalGuideDir = join(home, ".unreal-cloud-starter");
  return {
    home,
    globalGuideDir,
    statePath: join(globalGuideDir, "state.json"),
    syncScriptPath: join(globalGuideDir, "sync.mjs"),
    targets: {
      claude: {
        detectDir: claudeDir,
        skillsDir: join(claudeDir, "skills"),
        hookKind: "settings-session-start",
        hookPath: join(claudeDir, "settings.json"),
      },
      agents: {
        detectDir: agentsDir,
        skillsDir: join(agentsDir, "skills"),
        hookKind: null,
        hookPath: null,
      },
      codex: {
        detectDir: codexDir,
        skillsDir: join(codexDir, "skills"),
        hookKind: null,
        hookPath: null,
      },
      gemini: {
        detectDir: geminiDir,
        skillsDir: join(geminiDir, "skills"),
        hookKind: "settings-session-start",
        hookPath: join(geminiDir, "settings.json"),
      },
      cursor: {
        detectDir: cursorDir,
        skillsDir: join(cursorDir, "skills"),
        hookKind: "cursor-session-start",
        hookPath: join(cursorDir, "hooks.json"),
      },
    },
  };
}

export function resolveManifestUrl(overrideUrl, env = process.env) {
  const candidate = (overrideUrl || env.UNREAL_CLOUD_STARTER_MANIFEST_URL || DEFAULT_MANIFEST_URL).trim();
  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error(`Invalid manifest URL: ${candidate}`);
  }
  const isHttps = parsed.protocol === "https:";
  const isLoopbackHttp =
    parsed.protocol === "http:" &&
    (parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost" || parsed.hostname === "[::1]");
  if (!isHttps && !isLoopbackHttp) {
    throw new Error(`Refusing non-HTTPS manifest URL: ${candidate}`);
  }
  return parsed.toString();
}

export function sha256Hex(text) {
  return createHash("sha256").update(String(text), "utf8").digest("hex");
}

export function isManagedSkillDir(dir) {
  if (!existsSync(dir)) return false;
  if (existsSync(join(dir, MARKER_FILENAME))) return true;
  // Backwards-compatible detection for skills installed by unreal-cloud-starter <= 2026-12-08.2
  const skillMd = join(dir, "SKILL.md");
  if (existsSync(skillMd)) {
    try {
      const content = readFileSync(skillMd, "utf8");
      if (
        content.includes("https://mcp.unrealcloud.ai/guides/") ||
        content.includes("unreal-cloud://guides/")
      ) {
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}

export function readState(statePath) {
  if (!existsSync(statePath)) return {};
  try {
    const parsed = JSON.parse(readFileSync(statePath, "utf8"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function writeState(statePath, state) {
  mkdirSync(dirname(statePath), { recursive: true });
  writeFileSync(statePath, JSON.stringify(state, null, 2) + "\n", "utf8");
}

export function resolveTargets(targetArg, paths = getEnvPaths(), savedTargets = null) {
  const allKeys = Object.keys(paths.targets);
  if (targetArg === "all") return allKeys;
  if (!targetArg || targetArg === "auto") {
    const detected = allKeys.filter((name) => existsSync(paths.targets[name].detectDir));
    const saved = Array.isArray(savedTargets)
      ? savedTargets.filter((name) => typeof name === "string" && paths.targets[name])
      : [];
    const merged = [...new Set([...saved, ...detected])];
    return merged.length > 0 ? merged : ["claude", "agents"];
  }
  const parts = String(targetArg)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0) {
    throw new Error(`Invalid --target "${targetArg}". Expected auto, all, ${allKeys.join(", ")}.`);
  }
  for (const p of parts) {
    if (!paths.targets[p]) {
      throw new Error(`Unknown --target "${p}". Expected auto, all, ${allKeys.join(", ")}.`);
    }
  }
  return [...new Set(parts)];
}

export function isUnrealCloudHookCommand(cmd) {
  if (typeof cmd !== "string") return false;
  const norm = cmd.replaceAll("\\", "/");
  return norm.includes("/.unreal-cloud-starter/sync.mjs");
}

export function buildSyncHookCommand(syncScriptPath) {
  const safePath = String(syncScriptPath).replaceAll('"', '\\"');
  return `node "${safePath}" --auto --quiet`;
}

function readJsonObjectOrDefault(filePath, defaultObj) {
  if (!existsSync(filePath)) return { ok: true, data: structuredClone(defaultObj), existed: false };
  try {
    const raw = readFileSync(filePath, "utf8").trim();
    if (!raw) return { ok: true, data: structuredClone(defaultObj), existed: true };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, reason: "root is not a JSON object" };
    }
    return { ok: true, data: parsed, existed: true };
  } catch (err) {
    return { ok: false, reason: err.message };
  }
}

export function installAutoUpdateHooks(targets, paths = getEnvPaths(), { dryRun = false, quiet = false } = {}) {
  const command = buildSyncHookCommand(paths.syncScriptPath);
  const results = [];

  for (const t of targets) {
    const cfg = paths.targets[t];
    if (!cfg?.hookKind || !cfg.hookPath) continue;

    if (cfg.hookKind === "settings-session-start") {
      const parsed = readJsonObjectOrDefault(cfg.hookPath, {});
      if (!parsed.ok) {
        if (!quiet) {
          console.warn(`  ! [skip hook] ${cfg.hookPath} is not plain JSON (${parsed.reason}); leaving untouched`);
        }
        results.push({ target: t, path: cfg.hookPath, status: "skipped-invalid-json" });
        continue;
      }
      const data = parsed.data;
      if (!data.hooks || typeof data.hooks !== "object" || Array.isArray(data.hooks)) {
        data.hooks = {};
      }
      const existing = Array.isArray(data.hooks.SessionStart) ? data.hooks.SessionStart : [];
      const cleaned = [];
      for (const group of existing) {
        if (!group || typeof group !== "object") {
          cleaned.push(group);
          continue;
        }
        if (Array.isArray(group.hooks)) {
          const keptHooks = group.hooks.filter((h) => !isUnrealCloudHookCommand(h?.command));
          if (keptHooks.length > 0) {
            cleaned.push({ ...group, hooks: keptHooks });
          }
        } else {
          cleaned.push(group);
        }
      }
      cleaned.push({
        matcher: "startup",
        hooks: [{ type: "command", command }],
      });
      data.hooks.SessionStart = cleaned;
      if (!dryRun) {
        mkdirSync(dirname(cfg.hookPath), { recursive: true });
        writeFileSync(cfg.hookPath, JSON.stringify(data, null, 2) + "\n", "utf8");
      }
      results.push({ target: t, path: cfg.hookPath, status: dryRun ? "would-install" : "installed" });
    } else if (cfg.hookKind === "cursor-session-start") {
      const parsed = readJsonObjectOrDefault(cfg.hookPath, { version: 1, hooks: {} });
      if (!parsed.ok) {
        if (!quiet) {
          console.warn(`  ! [skip hook] ${cfg.hookPath} is not plain JSON (${parsed.reason}); leaving untouched`);
        }
        results.push({ target: t, path: cfg.hookPath, status: "skipped-invalid-json" });
        continue;
      }
      const data = parsed.data;
      if (data.version === undefined) data.version = 1;
      if (!data.hooks || typeof data.hooks !== "object" || Array.isArray(data.hooks)) {
        data.hooks = {};
      }
      const existing = Array.isArray(data.hooks.sessionStart) ? data.hooks.sessionStart : [];
      const cleaned = existing.filter((h) => !isUnrealCloudHookCommand(h?.command));
      cleaned.push({ command });
      data.hooks.sessionStart = cleaned;
      if (!dryRun) {
        mkdirSync(dirname(cfg.hookPath), { recursive: true });
        writeFileSync(cfg.hookPath, JSON.stringify(data, null, 2) + "\n", "utf8");
      }
      results.push({ target: t, path: cfg.hookPath, status: dryRun ? "would-install" : "installed" });
    }
  }
  return results;
}

export function removeAutoUpdateHooks(targets, paths = getEnvPaths(), { dryRun = false, quiet = false } = {}) {
  const results = [];
  for (const t of targets) {
    const cfg = paths.targets[t];
    if (!cfg?.hookKind || !cfg.hookPath || !existsSync(cfg.hookPath)) continue;

    const parsed = readJsonObjectOrDefault(cfg.hookPath, {});
    if (!parsed.ok) {
      if (!quiet) {
        console.warn(`  ! [skip hook] ${cfg.hookPath} is not plain JSON (${parsed.reason}); leaving untouched`);
      }
      results.push({ target: t, path: cfg.hookPath, status: "skipped-invalid-json" });
      continue;
    }
    const data = parsed.data;
    let changed = false;

    if (cfg.hookKind === "settings-session-start" && Array.isArray(data.hooks?.SessionStart)) {
      const next = [];
      for (const group of data.hooks.SessionStart) {
        if (group && typeof group === "object" && Array.isArray(group.hooks)) {
          const kept = group.hooks.filter((h) => !isUnrealCloudHookCommand(h?.command));
          if (kept.length !== group.hooks.length) changed = true;
          if (kept.length > 0) next.push({ ...group, hooks: kept });
        } else {
          next.push(group);
        }
      }
      if (changed) {
        if (next.length > 0) data.hooks.SessionStart = next;
        else delete data.hooks.SessionStart;
        if (Object.keys(data.hooks).length === 0) delete data.hooks;
      }
    } else if (cfg.hookKind === "cursor-session-start" && Array.isArray(data.hooks?.sessionStart)) {
      const next = data.hooks.sessionStart.filter((h) => !isUnrealCloudHookCommand(h?.command));
      if (next.length !== data.hooks.sessionStart.length) {
        changed = true;
        if (next.length > 0) data.hooks.sessionStart = next;
        else delete data.hooks.sessionStart;
      }
    }

    if (changed) {
      if (!dryRun) {
        writeFileSync(cfg.hookPath, JSON.stringify(data, null, 2) + "\n", "utf8");
      }
      results.push({ target: t, path: cfg.hookPath, status: dryRun ? "would-remove" : "removed" });
    }
  }
  return results;
}

export function validateManifest(manifest) {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    throw new Error("Invalid starter manifest: expected JSON object");
  }
  if (manifest.schema_version !== 1) {
    throw new Error(`Unsupported starter manifest schema_version: ${manifest.schema_version}`);
  }
  if (typeof manifest.version !== "string" || !manifest.version.trim()) {
    throw new Error("Invalid starter manifest: missing version");
  }
  if (!Array.isArray(manifest.skills) || manifest.skills.length === 0) {
    throw new Error("Invalid starter manifest: missing skills array");
  }
  const seen = new Set();
  for (const s of manifest.skills) {
    if (!s || typeof s !== "object") throw new Error("Invalid skill entry in manifest");
    if (typeof s.name !== "string" || !SKILL_NAME_RE.test(s.name)) {
      throw new Error(`Invalid skill name in manifest: ${String(s.name)}`);
    }
    if (seen.has(s.name)) throw new Error(`Duplicate skill name in manifest: ${s.name}`);
    seen.add(s.name);
    if (typeof s.content !== "string" || s.content.length === 0) {
      throw new Error(`Missing SKILL.md content for ${s.name}`);
    }
    if (typeof s.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(s.sha256)) {
      throw new Error(`Missing or invalid sha256 for skill ${s.name}`);
    }
    const actual = sha256Hex(s.content);
    if (actual !== s.sha256) {
      throw new Error(`SHA-256 mismatch for skill ${s.name} (expected ${s.sha256}, got ${actual})`);
    }
  }
  const agents = manifest.docs?.["AGENTS.md"];
  if (!agents || typeof agents.content !== "string" || agents.content.length === 0) {
    throw new Error("Invalid starter manifest: missing docs['AGENTS.md']");
  }
  if (typeof agents.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(agents.sha256)) {
    throw new Error("Invalid starter manifest: missing sha256 for AGENTS.md");
  }
  const actualAgents = sha256Hex(agents.content);
  if (actualAgents !== agents.sha256) {
    throw new Error(`SHA-256 mismatch for AGENTS.md (expected ${agents.sha256}, got ${actualAgents})`);
  }
  if (manifest.retired_skills !== undefined) {
    if (!Array.isArray(manifest.retired_skills)) {
      throw new Error("Invalid starter manifest: retired_skills must be an array");
    }
    for (const r of manifest.retired_skills) {
      if (typeof r !== "string" || !SKILL_NAME_RE.test(r)) {
        throw new Error(`Invalid retired skill name in manifest: ${String(r)}`);
      }
    }
  }
  return manifest;
}

export async function fetchStarterManifest(manifestUrl, { etag = null, timeoutMs = MANUAL_TIMEOUT_MS, fetchImpl = globalThis.fetch } = {}) {
  const headers = {
    accept: "application/json",
    "user-agent": "unreal-cloud-sync/1.0",
  };
  if (etag) headers["if-none-match"] = etag;
  const res = await fetchImpl(manifestUrl, {
    method: "GET",
    headers,
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (res.status === 304) {
    return { notModified: true, etag: res.headers.get("etag") || etag };
  }
  if (!res.ok) {
    throw new Error(`Failed to fetch manifest (${res.status} ${res.statusText})`);
  }
  const manifest = validateManifest(await res.json());
  return {
    notModified: false,
    etag: res.headers.get("etag") || null,
    manifest,
  };
}

export function applyManifestFiles(manifest, targets, paths = getEnvPaths(), { dryRun = false, overwriteUnmanaged = false, quiet = false, sourceUrl = DEFAULT_MANIFEST_URL } = {}) {
  const markerPayload =
    JSON.stringify(
      {
        managedBy: "unreal-cloud-starter",
        version: manifest.version,
        source: sourceUrl,
      },
      null,
      2
    ) + "\n";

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
        if (!quiet) {
          console.warn(
            `  ! [skip] ${dstDir} already exists and is not managed by unreal-cloud-starter (pass --overwrite-unmanaged to overwrite)`
          );
        }
        skippedCount++;
        continue;
      }
      const prevContent = existsSync(dstMd) ? readFileSync(dstMd, "utf8") : null;
      const prevMarker = existsSync(join(dstDir, MARKER_FILENAME))
        ? readFileSync(join(dstDir, MARKER_FILENAME), "utf8")
        : null;
      if (prevContent !== skill.content || prevMarker !== markerPayload) {
        updatedCount++;
      }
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
  const prevAgents = existsSync(agentsDst) ? readFileSync(agentsDst, "utf8") : null;
  if (prevAgents !== agentsContent) updatedCount++;
  if (!dryRun) {
    mkdirSync(paths.globalGuideDir, { recursive: true });
    writeFileSync(agentsDst, agentsContent, "utf8");
  }

  return { updatedCount, skippedCount, removedRetiredCount };
}

export async function syncGlobal(options = {}) {
  const {
    targetArg = null,
    auto = false,
    quiet = false,
    force = false,
    overwriteUnmanaged = false,
    dryRun = false,
    installHooks = false,
    removeHooks = false,
    manifestUrl: manifestUrlOverride = null,
    env = process.env,
    fetchImpl = globalThis.fetch,
    nowMs = Date.now(),
  } = options;

  const paths = getEnvPaths(env);
  const state = readState(paths.statePath);
  const manifestUrl = resolveManifestUrl(manifestUrlOverride, env);
  const targets = resolveTargets(targetArg || "auto", paths, state.targets);

  if (removeHooks) {
    const hookResults = removeAutoUpdateHooks(resolveTargets(targetArg || "all", paths, state.targets), paths, { dryRun, quiet });
    if (!dryRun && existsSync(paths.statePath)) {
      writeState(paths.statePath, { ...state, autoUpdate: false });
    }
    return { status: "hooks-removed", hookResults };
  }

  if (auto && state.autoUpdate === false) {
    return { status: "disabled", version: state.version || null };
  }

  const intervalSec = Number(env.UNREAL_CLOUD_SYNC_INTERVAL_SEC);
  const cooldownMs =
    Number.isFinite(intervalSec) && intervalSec >= 0 ? intervalSec * 1000 : DEFAULT_INTERVAL_SEC * 1000;
  if (auto && !force && state.lastCheckedAt) {
    const elapsed = nowMs - Date.parse(state.lastCheckedAt);
    if (Number.isFinite(elapsed) && elapsed >= 0 && elapsed < cooldownMs) {
      return { status: "throttled", version: state.version || null };
    }
  }

  const nowIso = new Date(nowMs).toISOString();
  let fetched;
  try {
    fetched = await fetchStarterManifest(manifestUrl, {
      etag: force ? null : state.etag || null,
      timeoutMs: auto ? AUTO_TIMEOUT_MS : MANUAL_TIMEOUT_MS,
      fetchImpl,
    });
  } catch (err) {
    if (auto || quiet) {
      return { status: "offline-skipped", error: err.message, version: state.version || null };
    }
    throw err;
  }

  const nextAutoUpdate = installHooks ? true : state.autoUpdate ?? true;

  const ensureSyncScriptInstalled = () => {
    if (dryRun || !installHooks) return;
    try {
      const selfPath = resolve(fileURLToPath(import.meta.url));
      if (existsSync(selfPath) && selfPath !== resolve(paths.syncScriptPath)) {
        mkdirSync(paths.globalGuideDir, { recursive: true });
        writeFileSync(paths.syncScriptPath, readFileSync(selfPath, "utf8"), "utf8");
      }
    } catch {
      // Ignore when executed from stdin.
    }
  };

  if (fetched.notModified) {
    ensureSyncScriptInstalled();
    if (!dryRun) {
      writeState(paths.statePath, {
        ...state,
        schemaVersion: 1,
        manifestUrl,
        targets,
        etag: fetched.etag || state.etag || null,
        autoUpdate: nextAutoUpdate,
        lastCheckedAt: nowIso,
      });
    }
    let hookResults = [];
    if (installHooks) {
      hookResults = installAutoUpdateHooks(targets, paths, { dryRun, quiet });
    }
    return { status: "not-modified", version: state.version || null, targets, hookResults };
  }

  const { manifest, etag } = fetched;
  const applied = applyManifestFiles(manifest, targets, paths, {
    dryRun,
    overwriteUnmanaged,
    quiet,
    sourceUrl: manifestUrl,
  });

  ensureSyncScriptInstalled();
  let hookResults = [];
  if (installHooks) {
    hookResults = installAutoUpdateHooks(targets, paths, { dryRun, quiet });
  }

  if (!dryRun) {
    writeState(paths.statePath, {
      schemaVersion: 1,
      version: manifest.version,
      guidesVersion: manifest.guides_version || null,
      etag: etag || null,
      manifestUrl,
      targets,
      autoUpdate: nextAutoUpdate,
      lastCheckedAt: nowIso,
      lastUpdatedAt: applied.updatedCount > 0 || !state.lastUpdatedAt ? nowIso : state.lastUpdatedAt,
    });
  }

  return {
    status: applied.updatedCount > 0 ? "updated" : "up-to-date",
    previousVersion: state.version || null,
    version: manifest.version,
    guidesVersion: manifest.guides_version || null,
    targets,
    ...applied,
    hookResults,
  };
}

function usage() {
  console.log(`Usage:
  node sync.mjs [--target auto|all|claude|agents|codex|gemini|cursor] [--force] [--dry-run] [--quiet]
  node sync.mjs --auto --quiet        (non-blocking SessionStart hook mode with 10m cooldown)
  node sync.mjs --status              (compare local installed version vs live Unreal Cloud MCP)
  node sync.mjs --install-hooks       (sync + register SessionStart auto-update hooks)
  node sync.mjs --remove-hooks        (remove SessionStart auto-update hooks and disable auto-sync)`);
}

async function showStatus(manifestUrl, paths) {
  const state = readState(paths.statePath);
  console.log(`Local guide dir:   ${paths.globalGuideDir}`);
  console.log(`Installed version: ${state.version || "(not installed)"}`);
  console.log(`Auto-update:       ${state.autoUpdate === false ? "disabled" : "enabled"}`);
  console.log(`Targets:           ${(state.targets || resolveTargets("auto", paths)).join(", ")}`);
  if (state.lastCheckedAt) console.log(`Last checked:      ${state.lastCheckedAt}`);
  if (state.lastUpdatedAt) console.log(`Last updated:      ${state.lastUpdatedAt}`);

  try {
    const fetched = await fetchStarterManifest(manifestUrl, { timeoutMs: MANUAL_TIMEOUT_MS });
    const liveVersion = fetched.manifest.version;
    console.log(`Live MCP version:  ${liveVersion}`);
    console.log(
      state.version === liveVersion
        ? "Status:            up to date"
        : "Status:            update available (run: node ~/.unreal-cloud-starter/sync.mjs)"
    );
  } catch (err) {
    console.log(`Live MCP version:  unavailable (${err.message})`);
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("-h") || args.includes("--help")) {
    usage();
    process.exit(0);
  }

  let targetArg = null;
  let auto = false;
  let quiet = false;
  let force = false;
  let overwriteUnmanaged = false;
  let dryRun = false;
  let statusMode = false;
  let installHooks = false;
  let removeHooks = false;

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--auto") auto = true;
    else if (a === "--quiet") quiet = true;
    else if (a === "--force") force = true;
    else if (a === "--overwrite-unmanaged") overwriteUnmanaged = true;
    else if (a === "--dry-run") dryRun = true;
    else if (a === "--status") statusMode = true;
    else if (a === "--install-hooks") installHooks = true;
    else if (a === "--remove-hooks") removeHooks = true;
    else if (a === "--target") {
      targetArg = args[++i];
      if (!targetArg) throw new Error("--target requires a value");
    } else {
      throw new Error(`Unknown option: ${a}`);
    }
  }

  if (auto) {
    setTimeout(() => process.exit(0), AUTO_WATCHDOG_MS).unref();
  }

  const paths = getEnvPaths();
  if (statusMode) {
    await showStatus(resolveManifestUrl(), paths);
    return;
  }

  const res = await syncGlobal({
    targetArg,
    auto,
    quiet,
    force,
    overwriteUnmanaged,
    dryRun,
    installHooks,
    removeHooks,
  });

  if (quiet) return;

  if (res.status === "hooks-removed") {
    console.log("Removed Unreal Cloud auto-update hooks and disabled automatic sync.");
    return;
  }
  if (res.status === "disabled") {
    console.log("Auto-update is disabled (run without --auto or pass --install-hooks to re-enable).");
    return;
  }
  if (res.status === "throttled") {
    console.log(`Checked recently; still at ${res.version || "latest"} (pass --force to check now).`);
    return;
  }
  if (res.status === "not-modified") {
    console.log(`Already up to date (${res.version || "latest"}).`);
    return;
  }
  if (res.status === "updated" || res.status === "up-to-date") {
    const prefix = dryRun ? "[dry-run] " : "";
    console.log(
      `${prefix}Synced Unreal Cloud skills & AGENTS.md to ${res.version} (targets: ${res.targets.join(", ")}${res.skippedCount ? `, skipped ${res.skippedCount} unmanaged` : ""}).`
    );
    for (const h of res.hookResults || []) {
      console.log(`  hook [${h.status}]: ${h.path}`);
    }
  }
}

const isDirectRun =
  !process.argv[1] || resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  main().catch((err) => {
    if (process.argv.includes("--auto") || process.argv.includes("--quiet")) {
      process.exit(0);
    }
    console.error(`Error: ${err.message}`);
    process.exit(1);
  });
}
