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
 * - Supports single skills (including root-level skills with allowlisted includePaths) and
 *   multi-skill packs (skillPack: true, with optional --subset / --skill filtering and
 *   conflict detection so overlapping packs never silently clobber each other or managed skills).
 * - Zero npm dependencies; works on macOS, Linux, and Windows.
 */
import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, join, normalize, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const CATALOG_PATH = join(ROOT, "docs", "skills-catalog.json");
const PACK_MARKER = ".unreal-cloud-pack.json";
const MANAGED_MARKER = ".unreal-cloud-managed";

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
  node scripts/install-skill.mjs <skill-id> [--target auto|claude|agents|codex|gemini|cursor|all] [--subset <dir>] [--skill <name1,name2>] [--force]
  node scripts/install-skill.mjs --remove <skill-id> [--target all|claude|agents|codex|gemini|cursor]

Notes:
  - Only curated skills listed in docs/skills-catalog.json can be installed.
  - Files are always installed into user-level directories (Claude honors CLAUDE_CONFIG_DIR, Codex honors CODEX_HOME), never into this repo.
  - For multi-skill packs (e.g. roblox-brain, roblox-skills), use --subset <folder> or --skill <name1,name2> to install only a subset.`);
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

function readPackMarker(dir) {
  const markerPath = join(dir, PACK_MARKER);
  if (!existsSync(markerPath)) return null;
  try {
    const parsed = JSON.parse(readFileSync(markerPath, "utf8"));
    return parsed && typeof parsed.packId === "string" ? parsed : null;
  } catch {
    return null;
  }
}

function findPackInstalledDirs(packId, targetName) {
  const skillsDir = TARGET_ROOTS[targetName].skillsDir;
  if (!existsSync(skillsDir)) return [];
  const found = [];
  for (const name of readdirSync(skillsDir).sort()) {
    const dir = join(skillsDir, name);
    try {
      if (!lstatSync(dir).isDirectory()) continue;
    } catch {
      continue;
    }
    const marker = readPackMarker(dir);
    if (marker && marker.packId === packId && existsSync(join(dir, "SKILL.md"))) {
      found.push({ target: targetName, name, dir, skillMd: join(dir, "SKILL.md") });
    }
  }
  return found;
}

function installedLocations(entry) {
  const found = [];
  for (const [name, cfg] of Object.entries(TARGET_ROOTS)) {
    if (entry.skillPack) {
      const subskills = findPackInstalledDirs(entry.id, name);
      if (subskills.length > 0) {
        found.push({
          target: name,
          count: subskills.length,
          dir: cfg.skillsDir,
          skillMd: subskills[0].skillMd,
          skills: subskills.map((s) => s.name),
        });
      }
    } else {
      const skillMd = join(cfg.skillsDir, entry.id, "SKILL.md");
      if (existsSync(skillMd)) {
        found.push({ target: name, count: 1, dir: join(cfg.skillsDir, entry.id), skillMd });
      }
    }
  }
  return found;
}

function listSkills(skills) {
  console.log("Curated opt-in external skills (docs/skills-catalog.json):\n");
  for (const s of skills) {
    const locs = installedLocations(s);
    const status = locs.length > 0
      ? s.skillPack
        ? `installed (${locs.map((l) => `${l.target}: ${l.count} skills`).join(", ")})`
        : `installed (${locs.map((l) => l.target).join(", ")})`
      : "not installed";
    const kind = s.skillPack ? " [multi-skill pack]" : "";
    console.log(`- ${s.id}${kind} [${status}]`);
    console.log(`    Name:     ${s.name}`);
    console.log(`    Upstream: https://github.com/${s.repo} (${s.skillPath})`);
    console.log(`    License:  ${s.license}`);
    console.log(`    Use for:  ${s.triggers.join(" | ")}`);
    if (s.upstreamCommand) {
      console.log(`    Alt CLI:  ${s.upstreamCommand}`);
    }
    if (Array.isArray(s.conflictsWith) && s.conflictsWith.length > 0) {
      console.log(`    Conflict: Pick ONE — overlaps skill names with: ${s.conflictsWith.join(", ")}`);
    }
    if (locs.length > 0) {
      console.log(`    SKILL.md: ${locs[0].skillMd}`);
    }
  }
}

function isSafeRelPath(p) {
  if (typeof p !== "string" || !p || p === "..") return false;
  if (p.includes("\0") || p.startsWith("/") || p.startsWith("\\")) return false;
  const norm = normalize(p);
  return norm !== ".." && !norm.startsWith(`..${sep}`) && !norm.startsWith(sep) && !norm.includes(`${sep}..${sep}`);
}

function validateEntry(entry) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(entry.id)) {
    throw new Error(`Invalid skill id in catalog: ${entry.id}`);
  }
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(entry.repo)) {
    throw new Error(`Invalid GitHub repo in catalog: ${entry.repo}`);
  }
  if (!isSafeRelPath(entry.skillPath)) {
    throw new Error(`Unsafe skillPath in catalog: ${entry.skillPath}`);
  }
  if (entry.includePaths !== undefined) {
    if (!Array.isArray(entry.includePaths) || entry.includePaths.length === 0) {
      throw new Error(`Invalid includePaths in catalog for ${entry.id}`);
    }
    for (const rel of entry.includePaths) {
      if (!isSafeRelPath(rel) || rel === "." || rel === ".git") {
        throw new Error(`Unsafe includePaths item "${rel}" in catalog for ${entry.id}`);
      }
    }
  }
}

function cloneCatalogRepo(entry, tempDir) {
  const repoUrl = `https://github.com/${entry.repo}.git`;
  const cloneDir = join(tempDir, "repo");
  const sparsePaths = entry.skillPath === "."
    ? (Array.isArray(entry.includePaths) ? entry.includePaths : null)
    : [entry.skillPath];

  try {
    if (sparsePaths && sparsePaths.length > 0) {
      execFileSync(
        "git",
        ["clone", "--depth", "1", "--filter=blob:none", "--sparse", repoUrl, cloneDir],
        { stdio: ["ignore", "pipe", "pipe"] }
      );
      execFileSync(
        "git",
        ["-C", cloneDir, "sparse-checkout", "set", "--no-cone", ...sparsePaths],
        { stdio: ["ignore", "pipe", "pipe"] }
      );
    } else {
      execFileSync(
        "git",
        ["clone", "--depth", "1", repoUrl, cloneDir],
        { stdio: ["ignore", "pipe", "pipe"] }
      );
    }
  } catch {
    rmSync(cloneDir, { recursive: true, force: true });
    execFileSync(
      "git",
      ["clone", "--depth", "1", repoUrl, cloneDir],
      { stdio: ["ignore", "pipe", "pipe"] }
    );
  }

  const srcDir = resolve(cloneDir, entry.skillPath);
  if (srcDir !== cloneDir && !srcDir.startsWith(cloneDir + sep)) {
    throw new Error(`Resolved skillPath escapes clone directory: ${entry.skillPath}`);
  }
  return { cloneDir, srcDir };
}

function copyFilteredDir(srcDir, dstDir, includePaths) {
  mkdirSync(dstDir, { recursive: true });
  if (Array.isArray(includePaths) && includePaths.length > 0) {
    for (const rel of includePaths) {
      const from = resolve(srcDir, rel);
      if (!from.startsWith(srcDir + sep)) {
        throw new Error(`Resolved includePath escapes source directory: ${rel}`);
      }
      if (!existsSync(from)) continue;
      const to = join(dstDir, rel);
      mkdirSync(dirname(to), { recursive: true });
      cpSync(from, to, { recursive: true, dereference: false });
    }
  } else {
    cpSync(srcDir, dstDir, {
      recursive: true,
      dereference: false,
      filter: (p) => basename(p) !== ".git",
    });
  }
}

function discoverPackSkills(rootDir, subsetFilter) {
  const found = [];
  const seenNames = new Set();

  function walk(dir) {
    const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    const hasSkillMd = entries.some((e) => e.isFile() && e.name === "SKILL.md");
    if (hasSkillMd && dir !== rootDir) {
      const name = basename(dir);
      const rel = relative(rootDir, dir).replaceAll("\\", "/");
      if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) {
        throw new Error(`Invalid subskill directory name in pack: "${rel}"`);
      }
      if (seenNames.has(name)) {
        throw new Error(`Duplicate subskill name "${name}" inside pack`);
      }
      seenNames.add(name);
      found.push({ name, rel, dir });
      return;
    }
    for (const e of entries) {
      if (!e.isDirectory() || e.name.startsWith(".")) continue;
      walk(join(dir, e.name));
    }
  }

  walk(rootDir);

  if (subsetFilter) {
    const cleanSubset = subsetFilter.replace(/^\/+|\/+$/g, "");
    return found.filter((s) => s.rel === cleanSubset || s.rel.startsWith(`${cleanSubset}/`));
  }
  return found;
}

function checkPackConflicts(entry, targets, force) {
  if (!Array.isArray(entry.conflictsWith) || entry.conflictsWith.length === 0) return;
  const activeConflicts = [];
  for (const otherId of entry.conflictsWith) {
    for (const t of targets) {
      const dirs = findPackInstalledDirs(otherId, t);
      if (dirs.length > 0) {
        activeConflicts.push(`${otherId} in ${t} (${dirs.length} skills)`);
      }
    }
  }
  if (activeConflicts.length > 0 && !force) {
    throw new Error(
      `Conflict: "${entry.id}" overlaps skill names with already-installed pack(s): ${activeConflicts.join(", ")}.\n` +
      `Pick ONE pack to avoid overwriting skills. Remove the other pack first:\n` +
      `  node scripts/install-skill.mjs --remove ${entry.conflictsWith[0]}\n` +
      `Or re-run with --force to overwrite colliding skills.`
    );
  }
}

function installSingleSkill(entry, targets, force) {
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
    const { srcDir } = cloneCatalogRepo(entry, tempDir);
    if (!existsSync(join(srcDir, "SKILL.md"))) {
      throw new Error(`Upstream ${entry.repo}:${entry.skillPath} does not contain SKILL.md`);
    }

    const installedPaths = [];
    for (const t of missingTargets) {
      const skillsDir = TARGET_ROOTS[t].skillsDir;
      const dstDir = join(skillsDir, entry.id);
      if (existsSync(join(dstDir, MANAGED_MARKER))) {
        throw new Error(`Refusing to overwrite Unreal Cloud managed skill at ${dstDir}`);
      }
      mkdirSync(skillsDir, { recursive: true });
      rmSync(dstDir, { recursive: true, force: true });
      copyFilteredDir(srcDir, dstDir, entry.includePaths);
      installedPaths.push(join(dstDir, "SKILL.md"));
    }

    console.log(`\nInstalled "${entry.id}" into user-level skill directories:`);
    for (const p of installedPaths) {
      console.log(`  - ${p}`);
    }
    printPostInstallFooter(entry, installedPaths[0]);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

function installSkillPack(entry, targets, force, { subset, skillFilter }) {
  checkPackConflicts(entry, targets, force);

  const tempDir = mkdtempSync(join(tmpdir(), "uc-skill-"));
  try {
    console.log(`Fetching skill pack ${entry.id} from https://github.com/${entry.repo} (${entry.skillPath})...`);
    const { srcDir } = cloneCatalogRepo(entry, tempDir);
    if (!existsSync(srcDir)) {
      throw new Error(`Upstream ${entry.repo} does not contain ${entry.skillPath}`);
    }

    let subskills = discoverPackSkills(srcDir, subset);
    if (skillFilter && skillFilter.length > 0) {
      const wanted = new Set(skillFilter);
      const available = new Set(subskills.map((s) => s.name));
      const missing = [...wanted].filter((n) => !available.has(n));
      if (missing.length > 0) {
        throw new Error(
          `Unknown subskill(s) in "${entry.id}": ${missing.join(", ")}. Available: ${[...available].join(", ")}`
        );
      }
      subskills = subskills.filter((s) => wanted.has(s.name));
    }
    if (subskills.length === 0) {
      throw new Error(`No skills matched in ${entry.id}${subset ? ` (subset "${subset}")` : ""}.`);
    }

    // Pre-flight check: never overwrite managed Unreal Cloud skills or unmanaged directories without --force
    for (const t of targets) {
      const skillsDir = TARGET_ROOTS[t].skillsDir;
      for (const sk of subskills) {
        const dstDir = join(skillsDir, sk.name);
        if (existsSync(join(dstDir, MANAGED_MARKER))) {
          throw new Error(`Refusing to overwrite Unreal Cloud managed skill "${sk.name}" at ${dstDir}`);
        }
        if (existsSync(dstDir) && !force) {
          const marker = readPackMarker(dstDir);
          if (!marker || marker.packId !== entry.id) {
            const owner = marker ? `pack "${marker.packId}"` : "an unmanaged skill";
            throw new Error(
              `Skill directory "${sk.name}" already exists in ${skillsDir} (owned by ${owner}). ` +
              `Remove the conflicting skill/pack first or re-run with --force.`
            );
          }
        }
      }
    }

    const installedByTarget = [];
    for (const t of targets) {
      const skillsDir = TARGET_ROOTS[t].skillsDir;
      mkdirSync(skillsDir, { recursive: true });
      let written = 0;
      let skipped = 0;
      let firstSkillMd = null;
      for (const sk of subskills) {
        const dstDir = join(skillsDir, sk.name);
        const alreadySamePack =
          existsSync(join(dstDir, "SKILL.md")) && readPackMarker(dstDir)?.packId === entry.id;
        if (alreadySamePack && !force) {
          skipped++;
          if (!firstSkillMd) firstSkillMd = join(dstDir, "SKILL.md");
          continue;
        }
        rmSync(dstDir, { recursive: true, force: true });
        copyFilteredDir(sk.dir, dstDir, null);
        writeFileSync(
          join(dstDir, PACK_MARKER),
          JSON.stringify(
            {
              packId: entry.id,
              repo: entry.repo,
              skill: sk.name,
              relPath: sk.rel,
              installedAt: new Date().toISOString(),
            },
            null,
            2
          ) + "\n",
          "utf8"
        );
        written++;
        if (!firstSkillMd) firstSkillMd = join(dstDir, "SKILL.md");
      }
      installedByTarget.push({ target: t, skillsDir, written, skipped, firstSkillMd });
    }

    console.log(`\nInstalled skill pack "${entry.id}" (${subskills.length} skill${subskills.length === 1 ? "" : "s"}):`);
    for (const r of installedByTarget) {
      const skipNote = r.skipped > 0 ? ` (${r.skipped} already up-to-date; pass --force to refresh)` : "";
      console.log(`  - ${r.target}: ${r.skillsDir} (${r.written} written${skipNote})`);
    }
    printPostInstallFooter(entry, installedByTarget[0]?.firstSkillMd);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

function printPostInstallFooter(entry, sampleSkillMd) {
  console.log(`\nUpstream: https://github.com/${entry.repo}`);
  console.log(`License:  ${entry.license}`);
  if (entry.upstreamCommand) {
    console.log(`Alt CLI:  ${entry.upstreamCommand}`);
  }
  if (entry.notes) {
    console.log(`Note:     ${entry.notes}`);
  }
  if (!entry.redistributable) {
    console.log("Notice:   Do NOT commit or redistribute these files in your own repositories.");
  }
  if (sampleSkillMd) {
    console.log(`\nReady to use now: read ${sampleSkillMd} in this session (no CLI restart required).`);
  }
}

function removeSkill(entry, targets) {
  let removed = 0;
  for (const t of targets) {
    if (entry.skillPack) {
      const installed = findPackInstalledDirs(entry.id, t);
      for (const item of installed) {
        rmSync(item.dir, { recursive: true, force: true });
        console.log(`Removed ${item.dir}`);
        removed++;
      }
    } else {
      const dstDir = join(TARGET_ROOTS[t].skillsDir, entry.id);
      if (existsSync(dstDir)) {
        if (existsSync(join(dstDir, MANAGED_MARKER))) {
          console.log(`Skipped managed skill ${dstDir}`);
          continue;
        }
        rmSync(dstDir, { recursive: true, force: true });
        console.log(`Removed ${dstDir}`);
        removed++;
      }
    }
  }
  if (removed === 0) {
    console.log(`Skill "${entry.id}" was not installed in target(s): ${targets.join(", ")}`);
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
  let subset = null;
  let skillFilter = null;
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
    } else if (a === "--subset") {
      subset = args[++i];
      if (!subset) throw new Error("--subset requires a value");
    } else if (a === "--skill") {
      const raw = args[++i];
      if (!raw) throw new Error("--skill requires a value");
      skillFilter = raw.split(",").map((s) => s.trim()).filter(Boolean);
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

  validateEntry(entry);

  if (removeMode) {
    const targets = resolveTargets(targetArg || "all");
    removeSkill(entry, targets);
  } else {
    const targets = resolveTargets(targetArg || "auto");
    if (entry.skillPack) {
      installSkillPack(entry, targets, force, { subset, skillFilter });
    } else {
      installSingleSkill(entry, targets, force);
    }
  }
}

try {
  main();
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
