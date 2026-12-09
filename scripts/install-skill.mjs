#!/usr/bin/env node
/**
 * Opt-in installer for curated external Agent Skills listed in docs/skills-catalog.json.
 *
 * Design rules:
 * - Only installs skills declared in docs/skills-catalog.json (allowlist, no arbitrary URLs).
 * - Always installs into user-level skill directories (~/.claude/skills [honors CLAUDE_CONFIG_DIR],
 *   ~/.agents/skills, ~/.codex/skills [honors CODEX_HOME], ~/.gemini/skills, ~/.cursor/skills)
 *   — NEVER into this repository, so third-party files are never accidentally committed or
 *   redistributed.
 * - Zero npm dependencies; works on macOS, Linux, and Windows.
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const CATALOG_PATH = join(ROOT, "docs", "skills-catalog.json");
const HOME = process.env.UNREAL_CLOUD_SKILL_HOME
  ? resolve(process.env.UNREAL_CLOUD_SKILL_HOME)
  : homedir();

const CLAUDE_DIR = process.env.CLAUDE_CONFIG_DIR
  ? resolve(process.env.CLAUDE_CONFIG_DIR)
  : join(HOME, ".claude");
const CODEX_DIR = process.env.CODEX_HOME
  ? resolve(process.env.CODEX_HOME)
  : join(HOME, ".codex");

const TARGET_ROOTS = {
  claude: { detectDir: CLAUDE_DIR, skillsDir: join(CLAUDE_DIR, "skills") },
  agents: { detectDir: join(HOME, ".agents"), skillsDir: join(HOME, ".agents", "skills") },
  codex: { detectDir: CODEX_DIR, skillsDir: join(CODEX_DIR, "skills") },
  gemini: { detectDir: join(HOME, ".gemini"), skillsDir: join(HOME, ".gemini", "skills") },
  cursor: { detectDir: join(HOME, ".cursor"), skillsDir: join(HOME, ".cursor", "skills") },
};

function usage() {
  console.log(`Usage:
  node scripts/install-skill.mjs --list
  node scripts/install-skill.mjs <skill-id> [--target auto|claude|agents|codex|gemini|cursor|all] [--force]
  node scripts/install-skill.mjs --remove <skill-id> [--target all|claude|agents|codex|gemini|cursor]

Notes:
  - Only curated skills listed in docs/skills-catalog.json can be installed.
  - Files are always installed into user-level directories (Claude honors CLAUDE_CONFIG_DIR, Codex honors CODEX_HOME), never into this repo.`);
}

function loadCatalog() {
  const raw = readFileSync(CATALOG_PATH, "utf8");
  const data = JSON.parse(raw);
  if (!Array.isArray(data.skills)) {
    throw new Error("Invalid docs/skills-catalog.json: missing skills array");
  }
  return data.skills;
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
      throw new Error(`Unknown --target "${p}". Expected auto, all, claude, agents, codex, gemini, or cursor.`);
    }
  }
  return parts;
}

function installedLocations(id) {
  const found = [];
  for (const [name, cfg] of Object.entries(TARGET_ROOTS)) {
    const skillMd = join(cfg.skillsDir, id, "SKILL.md");
    if (existsSync(skillMd)) {
      found.push({ target: name, dir: join(cfg.skillsDir, id), skillMd });
    }
  }
  return found;
}

function listSkills(skills) {
  console.log("Curated opt-in external skills (docs/skills-catalog.json):\n");
  for (const s of skills) {
    const locs = installedLocations(s.id);
    const status = locs.length > 0
      ? `installed (${locs.map((l) => l.target).join(", ")})`
      : "not installed";
    console.log(`- ${s.id} [${status}]`);
    console.log(`    Name:     ${s.name}`);
    console.log(`    Upstream: https://github.com/${s.repo} (${s.skillPath})`);
    console.log(`    License:  ${s.license}`);
    console.log(`    Use for:  ${s.triggers.join(" | ")}`);
    if (locs.length > 0) {
      console.log(`    SKILL.md: ${locs[0].skillMd}`);
    }
  }
}

function validateEntry(entry) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(entry.id)) {
    throw new Error(`Invalid skill id in catalog: ${entry.id}`);
  }
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(entry.repo)) {
    throw new Error(`Invalid GitHub repo in catalog: ${entry.repo}`);
  }
  const normPath = normalize(entry.skillPath);
  if (normPath.startsWith("..") || normPath.startsWith(sep) || normPath.includes(`..${sep}`)) {
    throw new Error(`Unsafe skillPath in catalog: ${entry.skillPath}`);
  }
}

function fetchSkillFromGitHub(entry, tempDir) {
  const repoUrl = `https://github.com/${entry.repo}.git`;
  const cloneDir = join(tempDir, "repo");
  try {
    execFileSync(
      "git",
      ["clone", "--depth", "1", "--filter=blob:none", "--sparse", repoUrl, cloneDir],
      { stdio: ["ignore", "pipe", "pipe"] }
    );
    execFileSync(
      "git",
      ["-C", cloneDir, "sparse-checkout", "set", "--no-cone", entry.skillPath],
      { stdio: ["ignore", "pipe", "pipe"] }
    );
  } catch {
    rmSync(cloneDir, { recursive: true, force: true });
    execFileSync(
      "git",
      ["clone", "--depth", "1", repoUrl, cloneDir],
      { stdio: ["ignore", "pipe", "pipe"] }
    );
  }

  const srcDir = resolve(cloneDir, entry.skillPath);
  if (!srcDir.startsWith(cloneDir + sep)) {
    throw new Error(`Resolved skillPath escapes clone directory: ${entry.skillPath}`);
  }
  const skillMd = join(srcDir, "SKILL.md");
  if (!existsSync(skillMd)) {
    throw new Error(`Upstream ${entry.repo}:${entry.skillPath} does not contain SKILL.md`);
  }
  return srcDir;
}

function installSkill(entry, targets, force) {
  validateEntry(entry);

  const missingTargets = targets.filter((t) => {
    const dst = join(TARGET_ROOTS[t].skillsDir, entry.id, "SKILL.md");
    return force || !existsSync(dst);
  });

  if (missingTargets.length === 0) {
    const existing = targets.map((t) => join(TARGET_ROOTS[t].skillsDir, entry.id, "SKILL.md"));
    console.log(`Already installed: ${entry.id}`);
    for (const p of existing) console.log(`  SKILL.md: ${p}`);
    console.log("Pass --force to re-fetch from upstream.");
    return;
  }

  const tempDir = mkdtempSync(join(tmpdir(), "uc-skill-"));
  try {
    console.log(`Fetching ${entry.id} from https://github.com/${entry.repo} (${entry.skillPath})...`);
    const srcDir = fetchSkillFromGitHub(entry, tempDir);

    const installedPaths = [];
    for (const t of missingTargets) {
      const skillsDir = TARGET_ROOTS[t].skillsDir;
      const dstDir = join(skillsDir, entry.id);
      mkdirSync(skillsDir, { recursive: true });
      rmSync(dstDir, { recursive: true, force: true });
      cpSync(srcDir, dstDir, { recursive: true });
      installedPaths.push(join(dstDir, "SKILL.md"));
    }

    console.log(`\nInstalled "${entry.id}" into user-level skill directories:`);
    for (const p of installedPaths) {
      console.log(`  - ${p}`);
    }
    console.log(`\nUpstream: https://github.com/${entry.repo}`);
    console.log(`License:  ${entry.license}`);
    if (!entry.redistributable) {
      console.log("Notice:   Do NOT commit or redistribute these files in your own repositories.");
    }
    console.log(`\nReady to use now: read ${installedPaths[0]} in this session (no CLI restart required).`);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

function removeSkill(id, targets) {
  let removed = 0;
  for (const t of targets) {
    const dstDir = join(TARGET_ROOTS[t].skillsDir, id);
    if (existsSync(dstDir)) {
      rmSync(dstDir, { recursive: true, force: true });
      console.log(`Removed ${dstDir}`);
      removed++;
    }
  }
  if (removed === 0) {
    console.log(`Skill "${id}" was not installed in target(s): ${targets.join(", ")}`);
  }
}

function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes("-h") || args.includes("--help")) {
    usage();
    process.exit(0);
  }

  const skills = loadCatalog();
  if (args.includes("--list")) {
    listSkills(skills);
    process.exit(0);
  }

  let targetArg = null;
  let force = false;
  let removeMode = false;
  let skillId = null;

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--force") {
      force = true;
    } else if (a === "--remove") {
      removeMode = true;
    } else if (a === "--target") {
      targetArg = args[++i];
      if (!targetArg) throw new Error("--target requires a value");
    } else if (a.startsWith("-")) {
      throw new Error(`Unknown option: ${a}`);
    } else if (!skillId) {
      skillId = a;
    } else {
      throw new Error(`Unexpected argument: ${a}`);
    }
  }

  if (!skillId) {
    usage();
    process.exit(1);
  }

  const entry = skills.find((s) => s.id === skillId);
  if (!entry) {
    console.error(`Unknown skill "${skillId}". Run "node scripts/install-skill.mjs --list" to see curated skills.`);
    process.exit(1);
  }

  if (removeMode) {
    const targets = resolveTargets(targetArg || "all");
    removeSkill(entry.id, targets);
  } else {
    const targets = resolveTargets(targetArg || "auto");
    installSkill(entry, targets, force);
  }
}

try {
  main();
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
