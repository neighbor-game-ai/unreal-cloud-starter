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
  readlinkSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, normalize, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import {
  MARKER_FILENAME,
  SKILL_NAME_RE,
  getEnvPaths,
  isManagedSkillDir,
  resolveTargets,
} from "./sync-global.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const CATALOG_PATH = join(ROOT, "docs", "skills-catalog.json");
export const PACK_MARKER = ".unreal-cloud-pack.json";
export const SKILL_MARKER = ".unreal-cloud-skill.json";

function usage() {
  console.log(`Usage:
  node scripts/install-skill.mjs --list
  node scripts/install-skill.mjs <skill-id> [--target auto|claude|agents|codex|gemini|cursor|all] [--subset <dir>] [--skill <name1,name2>] [--force]
  node scripts/install-skill.mjs --remove <skill-id> [--target all|claude|agents|codex|gemini|cursor] [--force]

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

function pathExists(p) {
  try {
    lstatSync(p);
    return true;
  } catch {
    return false;
  }
}

function readJsonSilent(filePath) {
  if (!existsSync(filePath)) return null;
  try {
    const parsed = JSON.parse(readFileSync(filePath, "utf8"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function readPackMarker(dir) {
  const parsed = readJsonSilent(join(dir, PACK_MARKER));
  return parsed && typeof parsed.packId === "string" ? parsed : null;
}

function readExtMarker(dir) {
  const pack = readPackMarker(dir);
  if (pack) return { kind: "pack", id: pack.packId, data: pack };
  const skill = readJsonSilent(join(dir, SKILL_MARKER));
  if (skill && typeof skill.skillId === "string") return { kind: "skill", id: skill.skillId, data: skill };
  return null;
}

function assertCanWriteDir(dstDir, entry, force) {
  if (isManagedSkillDir(dstDir)) {
    throw new Error(`Refusing to overwrite Unreal Cloud managed skill "${basename(dstDir)}" at ${dstDir}`);
  }
  if (!pathExists(dstDir) || force) return;
  const marker = readExtMarker(dstDir);
  const expectedKind = entry.skillPack ? "pack" : "skill";
  if (!marker || marker.kind !== expectedKind || marker.id !== entry.id) {
    const owner = marker ? `${marker.kind} "${marker.id}"` : "an unmanaged skill/directory";
    throw new Error(
      `Skill directory "${basename(dstDir)}" already exists in ${dirname(dstDir)} (owned by ${owner}). ` +
      `Remove the conflicting skill/pack first or re-run with --force.`
    );
  }
}

function findPackInstalledDirs(packId, targetName, paths = getEnvPaths()) {
  const skillsDir = paths.targets[targetName].skillsDir;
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

function installedLocations(entry, paths = getEnvPaths()) {
  const found = [];
  for (const [name, cfg] of Object.entries(paths.targets)) {
    if (entry.skillPack) {
      const subskills = findPackInstalledDirs(entry.id, name, paths);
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

function listSkills(skills, paths = getEnvPaths()) {
  console.log("Curated opt-in external skills (docs/skills-catalog.json):\n");
  for (const s of skills) {
    const locs = installedLocations(s, paths);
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

export function validateEntry(entry) {
  if (!SKILL_NAME_RE.test(entry.id)) {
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
      if (!isSafeRelPath(rel) || rel === "." || rel === ".git" || rel === MARKER_FILENAME) {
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

function assertNoEscapingSymlinks(srcRoot, entryPath) {
  const absRoot = resolve(srcRoot);
  const realRoot = realpathSync(absRoot);
  const inside = (base, p) => p === base || p.startsWith(base + sep);
  const walk = (p) => {
    const name = basename(p);
    if (p !== absRoot && (name === ".git" || name === MARKER_FILENAME)) return;
    const st = lstatSync(p);
    if (st.isSymbolicLink()) {
      const target = readlinkSync(p);
      const rel = relative(absRoot, p);
      if (isAbsolute(target) || !inside(absRoot, resolve(dirname(p), target))) {
        throw new Error(`Refusing escaping symlink "${rel}" -> "${target}"`);
      }
      let realTarget;
      try {
        realTarget = realpathSync(p);
      } catch {
        throw new Error(`Refusing dangling symlink "${rel}" -> "${target}"`);
      }
      if (!inside(realRoot, realTarget)) {
        throw new Error(`Refusing escaping symlink "${rel}" -> "${target}"`);
      }
      return;
    }
    if (st.isDirectory()) {
      for (const child of readdirSync(p)) walk(join(p, child));
    }
  };
  walk(resolve(entryPath));
}

export function copyFilteredDir(srcDir, dstDir, includePaths) {
  const filter = (p) => basename(p) !== ".git" && basename(p) !== MARKER_FILENAME;
  if (Array.isArray(includePaths) && includePaths.length > 0) {
    const validSources = [];
    for (const rel of includePaths) {
      const from = resolve(srcDir, rel);
      if (!from.startsWith(srcDir + sep)) {
        throw new Error(`Resolved includePath escapes source directory: ${rel}`);
      }
      if (!pathExists(from)) continue;
      assertNoEscapingSymlinks(srcDir, from);
      validSources.push({ rel, from });
    }
    mkdirSync(dstDir, { recursive: true });
    for (const { rel, from } of validSources) {
      const to = join(dstDir, rel);
      mkdirSync(dirname(to), { recursive: true });
      cpSync(from, to, { recursive: true, dereference: false, filter });
    }
  } else {
    assertNoEscapingSymlinks(srcDir, srcDir);
    mkdirSync(dstDir, { recursive: true });
    cpSync(srcDir, dstDir, { recursive: true, dereference: false, filter });
  }
  const skillMd = join(dstDir, "SKILL.md");
  if (!existsSync(skillMd) || !statSync(skillMd).isFile()) {
    rmSync(dstDir, { recursive: true, force: true });
    throw new Error(`Copied skill is missing SKILL.md (check includePaths or upstream contents)`);
  }
}

export function discoverPackSkills(rootDir, subsetFilter) {
  const found = [];
  const seenNames = new Set();

  function walk(dir) {
    const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    const hasSkillMd = entries.some((e) => e.isFile() && e.name === "SKILL.md");
    if (hasSkillMd && dir !== rootDir) {
      const name = basename(dir);
      const rel = relative(rootDir, dir).replaceAll("\\", "/");
      if (!SKILL_NAME_RE.test(name)) {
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

export function checkConflicts(entry, skills, targets, force, paths = getEnvPaths()) {
  if (!Array.isArray(entry.conflictsWith) || entry.conflictsWith.length === 0) return;
  const activeConflicts = [];
  for (const otherId of entry.conflictsWith) {
    const otherEntry = skills.find((s) => s.id === otherId);
    for (const t of targets) {
      if (otherEntry?.skillPack) {
        const dirs = findPackInstalledDirs(otherId, t, paths);
        if (dirs.length > 0) activeConflicts.push({ id: otherId, desc: `${otherId} in ${t} (${dirs.length} skills)` });
      } else if (existsSync(join(paths.targets[t].skillsDir, otherId, "SKILL.md"))) {
        activeConflicts.push({ id: otherId, desc: `${otherId} in ${t}` });
      }
    }
  }
  if (activeConflicts.length > 0 && !force) {
    const conflictingIds = [...new Set(activeConflicts.map((c) => c.id))];
    const removeHints = conflictingIds.map((id) => `  node scripts/install-skill.mjs --remove ${id}`).join("\n");
    throw new Error(
      `Conflict: "${entry.id}" overlaps with already-installed skill/pack(s): ${activeConflicts.map((c) => c.desc).join(", ")}.\n` +
      `Remove the conflicting skill/pack first:\n${removeHints}\n` +
      `Or re-run with --force to overwrite colliding skills.`
    );
  }
}

function installSingleSkill(entry, skills, targets, force, paths = getEnvPaths()) {
  checkConflicts(entry, skills, targets, force, paths);
  for (const t of targets) {
    assertCanWriteDir(join(paths.targets[t].skillsDir, entry.id), entry, force);
  }

  const missingTargets = targets.filter((t) => {
    const dstDir = join(paths.targets[t].skillsDir, entry.id);
    const marker = readExtMarker(dstDir);
    const alreadyInstalled =
      existsSync(join(dstDir, "SKILL.md")) && marker?.kind === "skill" && marker.id === entry.id;
    return force || !alreadyInstalled;
  });

  if (missingTargets.length === 0) {
    const existing = targets.map((t) => join(paths.targets[t].skillsDir, entry.id, "SKILL.md"));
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
    const stagedDir = join(tempDir, "staged");
    copyFilteredDir(srcDir, stagedDir, entry.includePaths);

    const installedPaths = [];
    for (const t of missingTargets) {
      const skillsDir = paths.targets[t].skillsDir;
      const dstDir = join(skillsDir, entry.id);
      mkdirSync(skillsDir, { recursive: true });
      rmSync(dstDir, { recursive: true, force: true });
      cpSync(stagedDir, dstDir, { recursive: true, dereference: false });
      writeFileSync(
        join(dstDir, SKILL_MARKER),
        JSON.stringify({ skillId: entry.id, repo: entry.repo, installedAt: new Date().toISOString() }, null, 2) + "\n",
        "utf8"
      );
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

function installSkillPack(entry, skills, targets, force, { subset, skillFilter }, paths = getEnvPaths()) {
  checkConflicts(entry, skills, targets, force, paths);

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
      const skillsDir = paths.targets[t].skillsDir;
      for (const sk of subskills) {
        assertCanWriteDir(join(skillsDir, sk.name), entry, force);
      }
    }

    // Stage and validate all subskills before mutating any target directory
    const stagedSubskills = subskills.map((sk) => {
      const stagedDir = join(tempDir, "staged", sk.name);
      copyFilteredDir(sk.dir, stagedDir, null);
      return { ...sk, stagedDir };
    });

    const installedByTarget = [];
    for (const t of targets) {
      const skillsDir = paths.targets[t].skillsDir;
      mkdirSync(skillsDir, { recursive: true });
      let written = 0;
      let skipped = 0;
      let firstSkillMd = null;
      for (const sk of stagedSubskills) {
        const dstDir = join(skillsDir, sk.name);
        const alreadySamePack =
          existsSync(join(dstDir, "SKILL.md")) && readPackMarker(dstDir)?.packId === entry.id;
        if (alreadySamePack && !force) {
          skipped++;
          if (!firstSkillMd) firstSkillMd = join(dstDir, "SKILL.md");
          continue;
        }
        rmSync(dstDir, { recursive: true, force: true });
        cpSync(sk.stagedDir, dstDir, { recursive: true, dereference: false });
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

function removeSkill(entry, targets, force, paths = getEnvPaths()) {
  let removed = 0;
  let skippedManaged = 0;
  let skippedUnmanaged = 0;
  for (const t of targets) {
    if (entry.skillPack) {
      const installed = findPackInstalledDirs(entry.id, t, paths);
      for (const item of installed) {
        if (isManagedSkillDir(item.dir)) {
          console.log(`Skipped managed skill ${item.dir}`);
          skippedManaged++;
          continue;
        }
        rmSync(item.dir, { recursive: true, force: true });
        console.log(`Removed ${item.dir}`);
        removed++;
      }
    } else {
      const dstDir = join(paths.targets[t].skillsDir, entry.id);
      if (!pathExists(dstDir)) continue;
      if (isManagedSkillDir(dstDir)) {
        console.log(`Skipped managed skill ${dstDir}`);
        skippedManaged++;
        continue;
      }
      const marker = readExtMarker(dstDir);
      if (!(marker?.kind === "skill" && marker.id === entry.id) && !force) {
        console.warn(`Skipped unmanaged directory ${dstDir} (not installed by install-skill.mjs; pass --force to remove)`);
        skippedUnmanaged++;
        continue;
      }
      rmSync(dstDir, { recursive: true, force: true });
      console.log(`Removed ${dstDir}`);
      removed++;
    }
  }
  if (removed === 0 && skippedUnmanaged > 0) {
    throw new Error(`Refusing to remove unmanaged skill directory for "${entry.id}" without --force.`);
  }
  if (removed === 0 && skippedManaged === 0) {
    console.log(`Skill "${entry.id}" was not installed in target(s): ${targets.join(", ")}`);
  }
}

function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes("-h") || args.includes("--help")) {
    usage();
    process.exit(0);
  }

  const paths = getEnvPaths();
  const skills = loadCatalog();
  if (args.includes("--list")) {
    listSkills(skills, paths);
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
      if (skillFilter.length === 0) throw new Error("--skill requires at least one skill name");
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
    if (subset || skillFilter) {
      throw new Error("--subset and --skill cannot be used with --remove");
    }
    const targets = resolveTargets(targetArg || "all", paths);
    removeSkill(entry, targets, force, paths);
  } else {
    if (!entry.skillPack && (subset || skillFilter)) {
      throw new Error(`--subset and --skill are only supported for multi-skill packs (not "${entry.id}").`);
    }
    const targets = resolveTargets(targetArg || "auto", paths);
    if (entry.skillPack) {
      installSkillPack(entry, skills, targets, force, { subset, skillFilter }, paths);
    } else {
      installSingleSkill(entry, skills, targets, force, paths);
    }
  }
}

const isDirectRun =
  !process.argv[1] || resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  try {
    main();
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}
