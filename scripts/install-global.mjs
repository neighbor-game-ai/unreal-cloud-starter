#!/usr/bin/env node
/**
 * Install Unreal Cloud Starter's bundled skills, AGENTS.md, and SessionStart
 * auto-sync into user-level directories so they work from any working directory.
 * Zero npm dependencies; works on macOS, Linux, and Windows (Node 18+).
 */
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_MANIFEST_URL, MARKER_FILENAME, applyManifestFiles, fetchStarterManifest, formatStatusLines,
  getEnvPaths, installAutoUpdateHooks, isManagedSkillDir, parseCliArgs, readState,
  removeAutoUpdateHooks, resolveManifestUrl, resolveTargets, sha256Hex, syncGlobal, writeState,
} from "./sync-global.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const BUNDLED_SKILLS_DIR = join(ROOT, ".agents", "skills");
const SYNC_SCRIPT_SRC = join(__dirname, "sync-global.mjs");
const ONLINE_FETCH_TIMEOUT_MS = 5000;

const listBundledSkills = () =>
  readdirSync(BUNDLED_SKILLS_DIR).filter((e) => statSync(join(BUNDLED_SKILLS_DIR, e)).isDirectory()).sort();

function buildLocalManifest() {
  const agentsContent = readFileSync(join(ROOT, "AGENTS.md"), "utf8");
  const version = agentsContent.match(/(?:Starter|Live MCP) version:\s*`([^`]+)`/)?.[1] || "unknown";
  const skills = listBundledSkills().map((name) => {
    const content = readFileSync(join(BUNDLED_SKILLS_DIR, name, "SKILL.md"), "utf8");
    return { name, content, sha256: sha256Hex(content) };
  });
  return {
    schema_version: 1, version, guides_version: null, skills, retired_skills: ["godot-and-unity"],
    docs: { "AGENTS.md": { content: agentsContent, sha256: sha256Hex(agentsContent) } },
  };
}

async function installGlobal(targets, { dryRun, force, offline, noAutoUpdate }, paths) {
  const prefix = dryRun ? "[dry-run] " : "";
  const manifestUrl = resolveManifestUrl();
  let manifest = null;
  let etag = null;
  let sourceUrl = "local";

  if (!offline) {
    try {
      ({ manifest, etag } = await fetchStarterManifest(manifestUrl, { timeoutMs: ONLINE_FETCH_TIMEOUT_MS }));
      sourceUrl = manifestUrl;
    } catch (err) {
      console.warn(`Note: Could not reach ${manifestUrl} (${err.message}); installing from local repository files instead.`);
    }
  }
  if (!manifest) manifest = buildLocalManifest();

  console.log(`${prefix}Installing ${manifest.skills.length} Unreal Cloud skills (v${manifest.version}, source: ${sourceUrl === "local" ? "local repository" : sourceUrl}) to: ${targets.join(", ")}`);
  for (const t of targets) {
    for (const skill of manifest.skills) {
      const dst = join(paths.targets[t].skillsDir, skill.name);
      if (!existsSync(dst) || isManagedSkillDir(dst) || force) console.log(`  - ${dst}`);
    }
  }
  const applied = applyManifestFiles(manifest, targets, paths, { dryRun, overwriteUnmanaged: force, quiet: false, sourceUrl });

  console.log(`\n${prefix}Installing shared guide & auto-updater to: ${paths.globalGuideDir}`);
  for (const f of [join(paths.globalGuideDir, "AGENTS.md"), join(paths.globalGuideDir, "CHANGELOG.md"), paths.syncScriptPath]) console.log(`  - ${f}`);
  if (!dryRun) {
    mkdirSync(paths.globalGuideDir, { recursive: true });
    cpSync(join(ROOT, "CHANGELOG.md"), join(paths.globalGuideDir, "CHANGELOG.md"));
    cpSync(SYNC_SCRIPT_SRC, paths.syncScriptPath);
    const nowIso = new Date().toISOString();
    const prev = readState(paths.statePath);
    writeState(paths.statePath, {
      schemaVersion: 1, version: manifest.version, guidesVersion: manifest.guides_version || prev.guidesVersion || null,
      etag: etag || prev.etag || null, manifestUrl, targets, autoUpdate: !noAutoUpdate,
      lastCheckedAt: sourceUrl === "local" ? prev.lastCheckedAt || null : nowIso, lastUpdatedAt: nowIso,
    });
  }

  if (noAutoUpdate) console.log(`\n${prefix}Skipping SessionStart auto-update hooks (--no-auto-update).`);
  else {
    const hookResults = installAutoUpdateHooks(targets, paths, { dryRun, quiet: false });
    if (hookResults.length) {
      console.log(`\n${prefix}Configuring automatic SessionStart sync hooks:`);
      for (const h of hookResults) console.log(`  - [${h.status}] ${h.path}`);
    }
  }

  if (dryRun) {
    return console.log(`\n[dry-run] Complete. No files were written or modified.${applied.skippedCount ? ` (${applied.skippedCount} unmanaged skill directory(s) would be skipped.)` : ""}`);
  }
  console.log(`
Done! Your Unreal Cloud skills now load from any working directory${noAutoUpdate ? "" : " and auto-update automatically on session start"}.${applied.skippedCount ? `\nNote: Skipped ${applied.skippedCount} unmanaged skill directory(s) with the same name (pass --force to overwrite).` : ""}

Manual refresh / status anytime (works in Codex CLI, Cursor, Claude Code, Gemini CLI, etc.):
  node ${paths.syncScriptPath}
  node ${paths.syncScriptPath} --status

Optional next steps:
  1. Register the Unreal Cloud MCP server globally (if not already added):
     - Claude Code: claude mcp add -s user --transport http unreal-cloud https://mcp.unrealcloud.ai/mcp
     - Codex CLI:   codex mcp add unreal-cloud --url https://mcp.unrealcloud.ai/mcp && codex mcp login unreal-cloud
  2. To also load the shared rules globally in every session, add this line to ${join(paths.targets.claude.detectDir, "CLAUDE.md")} or ~/.gemini/GEMINI.md:
     @${join(paths.globalGuideDir, "AGENTS.md")}`);
}

function removeGlobal(targets, { dryRun, force }, paths) {
  const prefix = dryRun ? "[dry-run] " : "";
  const skills = new Set(listBundledSkills());
  for (const t of targets) {
    const dir = paths.targets[t].skillsDir;
    if (!existsSync(dir)) continue;
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      try { if (lstatSync(full).isDirectory() && existsSync(join(full, MARKER_FILENAME))) skills.add(entry); } catch { /* ignore broken symlinks */ }
    }
  }

  let removed = 0;
  let skipped = 0;
  for (const t of targets) {
    for (const name of [...skills].sort()) {
      const dst = join(paths.targets[t].skillsDir, name);
      if (!existsSync(dst)) continue;
      if (!isManagedSkillDir(dst) && !force) {
        console.warn(`${prefix}[skip] ${dst} is not managed by unreal-cloud-starter; leaving untouched (pass --force to remove)`);
        skipped++;
        continue;
      }
      console.log(`${prefix}Removing ${dst}`);
      if (!dryRun) rmSync(dst, { recursive: true, force: true });
      removed++;
    }
  }
  for (const h of removeAutoUpdateHooks(targets, paths, { dryRun, quiet: false })) {
    console.log(`${prefix}Hook [${h.status}] ${h.path}`);
    if (h.status === "removed" || h.status === "would-remove") removed++;
  }
  if (existsSync(paths.globalGuideDir)) {
    console.log(`${prefix}Removing ${paths.globalGuideDir}`);
    if (!dryRun) rmSync(paths.globalGuideDir, { recursive: true, force: true });
    removed++;
  }
  if (dryRun) console.log(`[dry-run] Complete. No files were removed.${removed ? ` (${removed} path(s) would be removed.)` : ""}${skipped ? ` (${skipped} unmanaged skill directory(s) would be skipped.)` : ""}`);
  else if (!removed && !skipped) console.log("Nothing to remove.");
}

async function main() {
  const paths = getEnvPaths();
  const { help, opts } = parseCliArgs(process.argv.slice(2), {
    flags: ["remove", "sync", "status", "dry-run", "force", "offline", "no-auto-update"],
    valueFlags: ["target"],
  });
  if (help) {
    return console.log(`Usage:
  node scripts/install-global.mjs [--target auto|all|claude|agents|codex|gemini|cursor] [--dry-run] [--force] [--offline] [--no-auto-update]
  node scripts/install-global.mjs --sync [--target ...] [--force] [--dry-run]
  node scripts/install-global.mjs --status
  node scripts/install-global.mjs --remove [--target all|claude|agents|codex|gemini|cursor] [--dry-run] [--force]

Installs Unreal Cloud skills (from ${DEFAULT_MANIFEST_URL} with offline fallback), ${MARKER_FILENAME} markers, AGENTS.md/sync.mjs into ${paths.globalGuideDir}, and SessionStart sync hooks without touching unmanaged dirs, CLAUDE.md, or GEMINI.md.`);
  }
  if (opts.status) return formatStatusLines(readState(paths.statePath), paths).forEach((l) => console.log(l));
  if (opts.sync) {
    const res = await syncGlobal({ targetArg: opts.target, force: opts.force, dryRun: opts.dryRun });
    return console.log(res.status === "not-modified" ? `Already up to date (${res.version || "latest"}).` : `${opts.dryRun ? "[dry-run] " : ""}Synced Unreal Cloud skills & AGENTS.md to ${res.version} (targets: ${res.targets.join(", ")}).`);
  }
  if (opts.remove) removeGlobal(resolveTargets(opts.target || "all", paths), opts, paths);
  else await installGlobal(resolveTargets(opts.target || "auto", paths, readState(paths.statePath).targets), opts, paths);
}

main().catch((err) => { console.error(`Error: ${err.message}`); process.exit(1); });
