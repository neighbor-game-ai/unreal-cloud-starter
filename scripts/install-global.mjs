#!/usr/bin/env node
/**
 * Install Unreal Cloud Starter's bundled skills and AGENTS.md into user-level
 * directories so they work from ANY working directory (not only inside this repo).
 *
 * Zero npm dependencies; works on macOS, Linux, and Windows.
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const BUNDLED_SKILLS_DIR = join(ROOT, ".agents", "skills");
const HOME = process.env.UNREAL_CLOUD_SKILL_HOME
  ? resolve(process.env.UNREAL_CLOUD_SKILL_HOME)
  : homedir();
const CLAUDE_DIR = process.env.CLAUDE_CONFIG_DIR
  ? resolve(process.env.CLAUDE_CONFIG_DIR)
  : join(HOME, ".claude");
const GLOBAL_GUIDE_DIR = join(HOME, ".unreal-cloud-starter");
const MARKER_FILENAME = ".unreal-cloud-managed";

const TARGET_ROOTS = {
  claude: { detectDir: CLAUDE_DIR, skillsDir: join(CLAUDE_DIR, "skills") },
  agents: { detectDir: join(HOME, ".agents"), skillsDir: join(HOME, ".agents", "skills") },
  gemini: { detectDir: join(HOME, ".gemini"), skillsDir: join(HOME, ".gemini", "skills") },
};

function usage() {
  console.log(`Usage:
  node scripts/install-global.mjs [--target auto|all|claude|agents|gemini] [--dry-run] [--force]
  node scripts/install-global.mjs --remove [--target all|claude|agents|gemini] [--dry-run] [--force]

What this does:
  1. Copies the lightweight Unreal Cloud skill triggers from .agents/skills/ into user-level
     skill directories (${CLAUDE_DIR}/skills [honors CLAUDE_CONFIG_DIR], ~/.agents/skills, ~/.gemini/skills),
     marking each installed skill folder with ${MARKER_FILENAME}.
  2. Never overwrites or removes an existing skill directory with the same name unless it was
     installed by unreal-cloud-starter (or --force is explicitly passed).
  3. Copies AGENTS.md and CHANGELOG.md into ${GLOBAL_GUIDE_DIR}.
     (Canonical live guides—including headless OAuth—live on https://mcp.unrealcloud.ai/guides.)
  4. Never modifies your existing ${join(CLAUDE_DIR, "CLAUDE.md")} or ~/.gemini/GEMINI.md automatically.`);
}

function listBundledSkills() {
  return readdirSync(BUNDLED_SKILLS_DIR)
    .filter((entry) => statSync(join(BUNDLED_SKILLS_DIR, entry)).isDirectory())
    .sort();
}

function isManagedSkillDir(dir) {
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

function readStarterVersion() {
  try {
    const agents = readFileSync(join(ROOT, "AGENTS.md"), "utf8");
    const m = agents.match(/Starter version:\s*`([^`]+)`/);
    return m ? m[1] : "unknown";
  } catch {
    return "unknown";
  }
}

function resolveTargets(targetArg) {
  if (targetArg === "all") return Object.keys(TARGET_ROOTS);
  if (targetArg === "auto") {
    const detected = Object.entries(TARGET_ROOTS)
      .filter(([, cfg]) => existsSync(cfg.detectDir))
      .map(([name]) => name);
    return detected.length > 0 ? detected : ["claude", "agents"];
  }
  const parts = targetArg.split(",").map((s) => s.trim()).filter(Boolean);
  for (const p of parts) {
    if (!TARGET_ROOTS[p]) {
      throw new Error(`Unknown --target "${p}". Expected auto, all, claude, agents, or gemini.`);
    }
  }
  return parts;
}

function installGlobal(targets, dryRun, force) {
  const skills = listBundledSkills();
  const starterVersion = readStarterVersion();
  const markerPayload = JSON.stringify(
    { managedBy: "unreal-cloud-starter", version: starterVersion },
    null,
    2
  ) + "\n";

  console.log(`${dryRun ? "[dry-run] " : ""}Installing ${skills.length} Unreal Cloud skills to: ${targets.join(", ")}`);

  let skipped = 0;
  for (const t of targets) {
    const skillsDir = TARGET_ROOTS[t].skillsDir;
    if (!dryRun) mkdirSync(skillsDir, { recursive: true });
    for (const name of skills) {
      const src = join(BUNDLED_SKILLS_DIR, name);
      const dst = join(skillsDir, name);
      if (existsSync(dst) && !isManagedSkillDir(dst) && !force) {
        console.warn(
          `  ! [skip] ${dst} already exists and is not managed by unreal-cloud-starter (pass --force to overwrite)`
        );
        skipped++;
        continue;
      }
      console.log(`  - ${dst}`);
      if (!dryRun) {
        rmSync(dst, { recursive: true, force: true });
        cpSync(src, dst, { recursive: true });
        writeFileSync(join(dst, MARKER_FILENAME), markerPayload, "utf8");
      }
    }
  }

  const guideFiles = [
    { src: join(ROOT, "AGENTS.md"), dst: join(GLOBAL_GUIDE_DIR, "AGENTS.md") },
    { src: join(ROOT, "CHANGELOG.md"), dst: join(GLOBAL_GUIDE_DIR, "CHANGELOG.md") },
  ];

  console.log(`\n${dryRun ? "[dry-run] " : ""}Installing shared guide to: ${GLOBAL_GUIDE_DIR}`);
  if (!dryRun) {
    mkdirSync(GLOBAL_GUIDE_DIR, { recursive: true });
  }
  for (const { src, dst } of guideFiles) {
    console.log(`  - ${dst}`);
    if (!dryRun) cpSync(src, dst);
  }

  if (dryRun) {
    console.log(
      `\n[dry-run] Complete. No files were written or modified.${skipped > 0 ? ` (${skipped} unmanaged skill directory(s) would be skipped.)` : ""}`
    );
    return;
  }

  console.log(`
Done! Your Unreal Cloud skills now load from any working directory.${skipped > 0 ? `\nNote: Skipped ${skipped} unmanaged skill directory(s) with the same name (pass --force to overwrite).` : ""}

Optional next steps:
  1. Register the Unreal Cloud MCP server globally (if not already added):
     - Claude Code: claude mcp add --transport http unreal-cloud https://mcp.unrealcloud.ai/mcp
     - Codex CLI:   codex mcp add unreal-cloud --url https://mcp.unrealcloud.ai/mcp && codex mcp login unreal-cloud
  2. To also load the shared rules globally in every session, add this line to ${join(CLAUDE_DIR, "CLAUDE.md")} or ~/.gemini/GEMINI.md:
     @${join(GLOBAL_GUIDE_DIR, "AGENTS.md")}`);
}

function removeGlobal(targets, dryRun, force) {
  const skills = listBundledSkills();
  let removed = 0;
  let skipped = 0;
  for (const t of targets) {
    for (const name of skills) {
      const dst = join(TARGET_ROOTS[t].skillsDir, name);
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
  if (existsSync(GLOBAL_GUIDE_DIR)) {
    console.log(`${dryRun ? "[dry-run] " : ""}Removing ${GLOBAL_GUIDE_DIR}`);
    if (!dryRun) rmSync(GLOBAL_GUIDE_DIR, { recursive: true, force: true });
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

function main() {
  const args = process.argv.slice(2);
  if (args.includes("-h") || args.includes("--help")) {
    usage();
    process.exit(0);
  }

  let targetArg = null;
  let removeMode = false;
  let dryRun = false;
  let force = false;

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--remove") {
      removeMode = true;
    } else if (a === "--dry-run") {
      dryRun = true;
    } else if (a === "--force") {
      force = true;
    } else if (a === "--target") {
      targetArg = args[++i];
      if (!targetArg) throw new Error("--target requires a value");
    } else {
      throw new Error(`Unknown option: ${a}`);
    }
  }

  if (removeMode) {
    removeGlobal(resolveTargets(targetArg || "all"), dryRun, force);
  } else {
    installGlobal(resolveTargets(targetArg || "auto"), dryRun, force);
  }
}

try {
  main();
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
