#!/usr/bin/env node
/**
 * Install Unreal Cloud Starter's bundled skills, AGENTS.md, and automatic
 * SessionStart sync into user-level directories so they work from ANY working
 * directory and stay automatically up to date whenever Unreal Cloud MCP updates.
 *
 * Zero npm dependencies; works on macOS, Linux, and Windows (Node 18+).
 */
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_MANIFEST_URL,
  MARKER_FILENAME,
  applyManifestFiles,
  fetchStarterManifest,
  getEnvPaths,
  installAutoUpdateHooks,
  isManagedSkillDir,
  readState,
  removeAutoUpdateHooks,
  resolveManifestUrl,
  resolveTargets,
  sha256Hex,
  syncGlobal,
  writeState,
} from "./sync-global.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const BUNDLED_SKILLS_DIR = join(ROOT, ".agents", "skills");
const SYNC_SCRIPT_SRC = join(__dirname, "sync-global.mjs");
const ONLINE_FETCH_TIMEOUT_MS = 5000;

function usage(paths) {
  console.log(`Usage:
  node scripts/install-global.mjs [--target auto|all|claude|agents|codex|gemini|cursor] [--dry-run] [--force] [--offline] [--no-auto-update]
  node scripts/install-global.mjs --sync [--target ...] [--force] [--dry-run]
  node scripts/install-global.mjs --status
  node scripts/install-global.mjs --remove [--target all|claude|agents|codex|gemini|cursor] [--dry-run] [--force]

What this does:
  1. Fetches the latest Unreal Cloud skills and AGENTS.md from ${DEFAULT_MANIFEST_URL}
     (automatically falling back to local repository files when offline or --offline is passed).
  2. Installs the lightweight Unreal Cloud skill triggers into user-level skill directories
     (${paths.targets.claude.skillsDir} [honors CLAUDE_CONFIG_DIR], ~/.agents/skills, ~/.codex/skills [honors CODEX_HOME],
     ~/.gemini/skills, ~/.cursor/skills), marking each installed folder with ${MARKER_FILENAME}.
  3. Never overwrites or removes an existing skill directory with the same name unless it was
     installed by unreal-cloud-starter (or --force is explicitly passed).
  4. Installs AGENTS.md, CHANGELOG.md, and the standalone auto-updater (sync.mjs) into ${paths.globalGuideDir}.
  5. Registers a fast, non-blocking SessionStart auto-update hook in detected client configs
     (Claude Code settings.json, Gemini CLI settings.json, Cursor hooks.json) so skills and AGENTS.md
     stay up to date automatically via ETag revalidation (pass --no-auto-update to skip hooks).
  6. Never modifies your existing CLAUDE.md or GEMINI.md automatically.`);
}

function listBundledSkills() {
  return readdirSync(BUNDLED_SKILLS_DIR)
    .filter((entry) => statSync(join(BUNDLED_SKILLS_DIR, entry)).isDirectory())
    .sort();
}

function readStarterVersion() {
  try {
    const agents = readFileSync(join(ROOT, "AGENTS.md"), "utf8");
    const m = agents.match(/(?:Starter|Live MCP) version:\s*`([^`]+)`/);
    return m ? m[1] : "unknown";
  } catch {
    return "unknown";
  }
}

function buildLocalManifest() {
  const version = readStarterVersion();
  const skills = listBundledSkills().map((name) => {
    const content = readFileSync(join(BUNDLED_SKILLS_DIR, name, "SKILL.md"), "utf8");
    return {
      name,
      content,
      sha256: sha256Hex(content),
    };
  });
  const agentsContent = readFileSync(join(ROOT, "AGENTS.md"), "utf8");
  return {
    schema_version: 1,
    version,
    guides_version: null,
    skills,
    retired_skills: ["godot-and-unity"],
    docs: {
      "AGENTS.md": {
        content: agentsContent,
        sha256: sha256Hex(agentsContent),
      },
    },
  };
}

async function installGlobal(targets, { dryRun, force, offline, noAutoUpdate }, paths) {
  const manifestUrl = resolveManifestUrl();
  let manifest = null;
  let etag = null;
  let sourceLabel = "local repository";
  let sourceUrl = "local";

  if (!offline) {
    try {
      const fetched = await fetchStarterManifest(manifestUrl, { timeoutMs: ONLINE_FETCH_TIMEOUT_MS });
      manifest = fetched.manifest;
      etag = fetched.etag;
      sourceLabel = manifestUrl;
      sourceUrl = manifestUrl;
    } catch (err) {
      console.warn(`Note: Could not reach ${manifestUrl} (${err.message}); installing from local repository files instead.`);
    }
  }

  if (!manifest) {
    manifest = buildLocalManifest();
  }

  console.log(
    `${dryRun ? "[dry-run] " : ""}Installing ${manifest.skills.length} Unreal Cloud skills (v${manifest.version}, source: ${sourceLabel}) to: ${targets.join(", ")}`
  );

  for (const t of targets) {
    const skillsDir = paths.targets[t].skillsDir;
    for (const skill of manifest.skills) {
      const dst = join(skillsDir, skill.name);
      if (!existsSync(dst) || isManagedSkillDir(dst) || force) {
        console.log(`  - ${dst}`);
      }
    }
  }

  const applied = applyManifestFiles(manifest, targets, paths, {
    dryRun,
    overwriteUnmanaged: force,
    quiet: false,
    sourceUrl,
  });

  console.log(`\n${dryRun ? "[dry-run] " : ""}Installing shared guide & auto-updater to: ${paths.globalGuideDir}`);
  console.log(`  - ${join(paths.globalGuideDir, "AGENTS.md")}`);
  console.log(`  - ${join(paths.globalGuideDir, "CHANGELOG.md")}`);
  console.log(`  - ${paths.syncScriptPath}`);

  if (!dryRun) {
    mkdirSync(paths.globalGuideDir, { recursive: true });
    cpSync(join(ROOT, "CHANGELOG.md"), join(paths.globalGuideDir, "CHANGELOG.md"));
    cpSync(SYNC_SCRIPT_SRC, paths.syncScriptPath);
    const nowIso = new Date().toISOString();
    const prevState = readState(paths.statePath);
    writeState(paths.statePath, {
      schemaVersion: 1,
      version: manifest.version,
      guidesVersion: manifest.guides_version || prevState.guidesVersion || null,
      etag: etag || prevState.etag || null,
      manifestUrl,
      targets,
      autoUpdate: !noAutoUpdate,
      lastCheckedAt: sourceUrl === "local" ? prevState.lastCheckedAt || null : nowIso,
      lastUpdatedAt: nowIso,
    });
  }

  let hookResults = [];
  if (!noAutoUpdate) {
    hookResults = installAutoUpdateHooks(targets, paths, { dryRun, quiet: false });
    if (hookResults.length > 0) {
      console.log(`\n${dryRun ? "[dry-run] " : ""}Configuring automatic SessionStart sync hooks:`);
      for (const h of hookResults) {
        console.log(`  - [${h.status}] ${h.path}`);
      }
    }
  } else {
    console.log(`\n${dryRun ? "[dry-run] " : ""}Skipping SessionStart auto-update hooks (--no-auto-update).`);
  }

  if (dryRun) {
    console.log(
      `\n[dry-run] Complete. No files were written or modified.${applied.skippedCount > 0 ? ` (${applied.skippedCount} unmanaged skill directory(s) would be skipped.)` : ""}`
    );
    return;
  }

  console.log(`
Done! Your Unreal Cloud skills now load from any working directory${!noAutoUpdate ? " and auto-update automatically on session start" : ""}.${applied.skippedCount > 0 ? `\nNote: Skipped ${applied.skippedCount} unmanaged skill directory(s) with the same name (pass --force to overwrite).` : ""}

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
  const skills = new Set(listBundledSkills());
  for (const t of targets) {
    const dir = paths.targets[t].skillsDir;
    if (!existsSync(dir)) continue;
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      try {
        if (lstatSync(full).isDirectory() && existsSync(join(full, MARKER_FILENAME))) {
          skills.add(entry);
        }
      } catch {
        // Ignore broken symlinks or entries disappearing mid-scan
      }
    }
  }

  let removed = 0;
  let skipped = 0;
  for (const t of targets) {
    for (const name of [...skills].sort()) {
      const dst = join(paths.targets[t].skillsDir, name);
      if (!existsSync(dst)) continue;
      if (!isManagedSkillDir(dst) && !force) {
        console.warn(
          `${dryRun ? "[dry-run] " : ""}[skip] ${dst} is not managed by unreal-cloud-starter; leaving untouched (pass --force to remove)`
        );
        skipped++;
        continue;
      }
      console.log(`${dryRun ? "[dry-run] " : ""}Removing ${dst}`);
      if (!dryRun) rmSync(dst, { recursive: true, force: true });
      removed++;
    }
  }

  const hookResults = removeAutoUpdateHooks(targets, paths, { dryRun, quiet: false });
  for (const h of hookResults) {
    console.log(`${dryRun ? "[dry-run] " : ""}Hook [${h.status}] ${h.path}`);
    if (h.status === "removed" || h.status === "would-remove") removed++;
  }

  if (existsSync(paths.globalGuideDir)) {
    console.log(`${dryRun ? "[dry-run] " : ""}Removing ${paths.globalGuideDir}`);
    if (!dryRun) rmSync(paths.globalGuideDir, { recursive: true, force: true });
    removed++;
  }
  if (dryRun) {
    console.log(
      `[dry-run] Complete. No files were removed.${removed > 0 ? ` (${removed} path(s) would be removed.)` : ""}${skipped > 0 ? ` (${skipped} unmanaged skill directory(s) would be skipped.)` : ""}`
    );
    return;
  }
  if (removed === 0 && skipped === 0) {
    console.log("Nothing to remove.");
  }
}

async function main() {
  const paths = getEnvPaths();
  const args = process.argv.slice(2);
  if (args.includes("-h") || args.includes("--help")) {
    usage(paths);
    process.exit(0);
  }

  let targetArg = null;
  let removeMode = false;
  let syncMode = false;
  let statusMode = false;
  let dryRun = false;
  let force = false;
  let offline = false;
  let noAutoUpdate = false;

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--remove") removeMode = true;
    else if (a === "--sync") syncMode = true;
    else if (a === "--status") statusMode = true;
    else if (a === "--dry-run") dryRun = true;
    else if (a === "--force") force = true;
    else if (a === "--offline") offline = true;
    else if (a === "--no-auto-update") noAutoUpdate = true;
    else if (a === "--target") {
      targetArg = args[++i];
      if (!targetArg) throw new Error("--target requires a value");
    } else {
      throw new Error(`Unknown option: ${a}`);
    }
  }

  if (statusMode) {
    const state = readState(paths.statePath);
    console.log(`Installed version: ${state.version || "(not installed)"}`);
    console.log(`Auto-update:       ${state.autoUpdate === false ? "disabled" : "enabled"}`);
    console.log(`Targets:           ${(state.targets || resolveTargets("auto", paths)).join(", ")}`);
    return;
  }

  if (syncMode) {
    const res = await syncGlobal({ targetArg, force, dryRun });
    if (res.status === "not-modified") {
      console.log(`Already up to date (${res.version || "latest"}).`);
    } else {
      console.log(
        `${dryRun ? "[dry-run] " : ""}Synced Unreal Cloud skills & AGENTS.md to ${res.version} (targets: ${res.targets.join(", ")}).`
      );
    }
    return;
  }

  if (removeMode) {
    removeGlobal(resolveTargets(targetArg || "all", paths), { dryRun, force }, paths);
  } else {
    const state = readState(paths.statePath);
    await installGlobal(
      resolveTargets(targetArg || "auto", paths, state.targets),
      { dryRun, force, offline, noAutoUpdate },
      paths
    );
  }
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
