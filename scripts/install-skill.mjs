#!/usr/bin/env node
/**
 * Opt-in installer for curated external Agent Skills listed in docs/skills-catalog.json.
 * Allowlist-only, installs exclusively into user-level skill directories (never into this repo),
 * supports single skills (with includePaths) and multi-skill packs (--subset / --skill / conflicts).
 * Zero npm dependencies; works on macOS, Linux, and Windows.
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, normalize, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import {
  MARKER_FILENAME, SKILL_NAME_RE, getEnvPaths, isDirectRun, isManagedSkillDir,
  parseCliArgs, readJson, resolveTargets, writeJson,
} from "./sync-global.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CATALOG_PATH = join(ROOT, "docs", "skills-catalog.json");
export const PACK_MARKER = ".unreal-cloud-pack.json";
export const SKILL_MARKER = ".unreal-cloud-skill.json";

const usage = () => console.log(`Usage:
  node scripts/install-skill.mjs --list
  node scripts/install-skill.mjs <skill-id> [--target auto|claude|agents|codex|gemini|cursor|all] [--subset <dir>] [--skill <name1,name2>] [--force]
  node scripts/install-skill.mjs --remove <skill-id> [--target all|claude|agents|codex|gemini|cursor] [--force]`);

function loadCatalog() {
  const data = JSON.parse(readFileSync(CATALOG_PATH, "utf8"));
  if (!Array.isArray(data.skills)) throw new Error("Invalid docs/skills-catalog.json: missing skills array");
  return data.skills;
}

const pathExists = (p) => { try { lstatSync(p); return true; } catch { return false; } };
const readPackMarker = (dir) => { const p = readJson(join(dir, PACK_MARKER)); return typeof p?.packId === "string" ? p : null; };

function readExtMarker(dir) {
  const pack = readPackMarker(dir);
  if (pack) return { kind: "pack", id: pack.packId };
  const skill = readJson(join(dir, SKILL_MARKER));
  return typeof skill?.skillId === "string" ? { kind: "skill", id: skill.skillId } : null;
}

function assertCanWriteDir(dstDir, entry, force) {
  if (isManagedSkillDir(dstDir)) throw new Error(`Refusing to overwrite Unreal Cloud managed skill "${basename(dstDir)}" at ${dstDir}`);
  if (!pathExists(dstDir) || force) return;
  const marker = readExtMarker(dstDir);
  if (!marker || marker.kind !== (entry.skillPack ? "pack" : "skill") || marker.id !== entry.id) {
    const owner = marker ? `${marker.kind} "${marker.id}"` : "an unmanaged skill/directory";
    throw new Error(`Skill directory "${basename(dstDir)}" already exists in ${dirname(dstDir)} (owned by ${owner}). Remove it first or re-run with --force.`);
  }
}

function findPackInstalledDirs(packId, targetName, paths = getEnvPaths()) {
  const skillsDir = paths.targets[targetName].skillsDir;
  if (!existsSync(skillsDir)) return [];
  const found = [];
  for (const name of readdirSync(skillsDir).sort()) {
    const dir = join(skillsDir, name);
    try { if (!lstatSync(dir).isDirectory()) continue; } catch { continue; }
    const skillMd = join(dir, "SKILL.md");
    if (readPackMarker(dir)?.packId === packId && existsSync(skillMd)) found.push({ target: targetName, name, dir, skillMd });
  }
  return found;
}

function listSkills(skills, paths = getEnvPaths()) {
  console.log("Curated opt-in external skills (docs/skills-catalog.json):\n");
  for (const s of skills) {
    const locs = [];
    for (const [name, cfg] of Object.entries(paths.targets)) {
      if (s.skillPack) {
        const sub = findPackInstalledDirs(s.id, name, paths);
        if (sub.length) locs.push({ target: name, label: `${name}: ${sub.length} skills`, skillMd: sub[0].skillMd });
      } else {
        const skillMd = join(cfg.skillsDir, s.id, "SKILL.md");
        if (existsSync(skillMd)) locs.push({ target: name, label: name, skillMd });
      }
    }
    const status = locs.length ? `installed (${locs.map((l) => l.label).join(", ")})` : "not installed";
    console.log(`- ${s.id}${s.skillPack ? " [multi-skill pack]" : ""} [${status}]`);
    console.log(`    Name:     ${s.name}\n    Upstream: https://github.com/${s.repo} (${s.skillPath})\n    License:  ${s.license}\n    Use for:  ${s.triggers.join(" | ")}`);
    if (s.upstreamCommand) console.log(`    Alt CLI:  ${s.upstreamCommand}`);
    if (s.conflictsWith?.length) console.log(`    Conflict: Pick ONE — overlaps skill names with: ${s.conflictsWith.join(", ")}`);
    if (locs.length) console.log(`    SKILL.md: ${locs[0].skillMd}`);
  }
}

function isSafeRelPath(p) {
  if (typeof p !== "string" || !p || p === ".." || p.includes("\0") || p.startsWith("/") || p.startsWith("\\")) return false;
  const norm = normalize(p);
  return norm !== ".." && !norm.startsWith(`..${sep}`) && !norm.startsWith(sep) && !norm.includes(`${sep}..${sep}`);
}

export function validateEntry(entry) {
  if (!SKILL_NAME_RE.test(entry.id)) throw new Error(`Invalid skill id in catalog: ${entry.id}`);
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(entry.repo)) throw new Error(`Invalid GitHub repo in catalog: ${entry.repo}`);
  if (!isSafeRelPath(entry.skillPath)) throw new Error(`Unsafe skillPath in catalog: ${entry.skillPath}`);
  if (entry.includePaths !== undefined) {
    if (!Array.isArray(entry.includePaths) || !entry.includePaths.length) throw new Error(`Invalid includePaths in catalog for ${entry.id}`);
    for (const rel of entry.includePaths) {
      if (!isSafeRelPath(rel) || rel === "." || rel === ".git" || rel === MARKER_FILENAME) throw new Error(`Unsafe includePaths item "${rel}" in catalog for ${entry.id}`);
    }
  }
}

function cloneCatalogRepo(entry, tempDir) {
  const repoUrl = `https://github.com/${entry.repo}.git`;
  const cloneDir = join(tempDir, "repo");
  const sparse = entry.skillPath === "." ? (Array.isArray(entry.includePaths) ? entry.includePaths : null) : [entry.skillPath];
  const git = (args) => execFileSync("git", args, { stdio: ["ignore", "pipe", "pipe"] });
  try {
    if (sparse?.length) {
      git(["clone", "--depth", "1", "--filter=blob:none", "--sparse", repoUrl, cloneDir]);
      git(["-C", cloneDir, "sparse-checkout", "set", "--no-cone", ...sparse]);
    } else git(["clone", "--depth", "1", repoUrl, cloneDir]);
  } catch {
    rmSync(cloneDir, { recursive: true, force: true });
    git(["clone", "--depth", "1", repoUrl, cloneDir]);
  }
  const srcDir = resolve(cloneDir, entry.skillPath);
  if (srcDir !== cloneDir && !srcDir.startsWith(cloneDir + sep)) throw new Error(`Resolved skillPath escapes clone directory: ${entry.skillPath}`);
  return srcDir;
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
      if (isAbsolute(target) || !inside(absRoot, resolve(dirname(p), target))) throw new Error(`Refusing escaping symlink "${rel}" -> "${target}"`);
      let realTarget;
      try { realTarget = realpathSync(p); } catch { throw new Error(`Refusing dangling symlink "${rel}" -> "${target}"`); }
      if (!inside(realRoot, realTarget)) throw new Error(`Refusing escaping symlink "${rel}" -> "${target}"`);
      return;
    }
    if (st.isDirectory()) for (const child of readdirSync(p)) walk(join(p, child));
  };
  walk(resolve(entryPath));
}

export function copyFilteredDir(srcDir, dstDir, includePaths) {
  const filter = (p) => basename(p) !== ".git" && basename(p) !== MARKER_FILENAME;
  if (Array.isArray(includePaths) && includePaths.length) {
    const pairs = [];
    for (const rel of includePaths) {
      const from = resolve(srcDir, rel);
      if (!from.startsWith(srcDir + sep)) throw new Error(`Resolved includePath escapes source directory: ${rel}`);
      if (!pathExists(from)) continue;
      assertNoEscapingSymlinks(srcDir, from);
      pairs.push([from, join(dstDir, rel)]);
    }
    mkdirSync(dstDir, { recursive: true });
    for (const [from, to] of pairs) {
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
    throw new Error("Copied skill is missing SKILL.md (check includePaths or upstream contents)");
  }
}

export function discoverPackSkills(rootDir, subsetFilter) {
  const found = [];
  const seen = new Set();
  const walk = (dir) => {
    const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    if (dir !== rootDir && entries.some((e) => e.isFile() && e.name === "SKILL.md")) {
      const name = basename(dir);
      const rel = relative(rootDir, dir).replaceAll("\\", "/");
      if (!SKILL_NAME_RE.test(name)) throw new Error(`Invalid subskill directory name in pack: "${rel}"`);
      if (seen.has(name)) throw new Error(`Duplicate subskill name "${name}" inside pack`);
      seen.add(name);
      found.push({ name, rel, dir });
      return;
    }
    for (const e of entries) if (e.isDirectory() && !e.name.startsWith(".")) walk(join(dir, e.name));
  };
  walk(rootDir);
  if (!subsetFilter) return found;
  const clean = subsetFilter.replace(/^\/+|\/+$/g, "");
  return found.filter((s) => s.rel === clean || s.rel.startsWith(`${clean}/`));
}

export function checkConflicts(entry, skills, targets, force, paths = getEnvPaths()) {
  if (!entry.conflictsWith?.length) return;
  const active = [];
  for (const otherId of entry.conflictsWith) {
    const other = skills.find((s) => s.id === otherId);
    for (const t of targets) {
      if (other?.skillPack) {
        const dirs = findPackInstalledDirs(otherId, t, paths);
        if (dirs.length) active.push({ id: otherId, desc: `${otherId} in ${t} (${dirs.length} skills)` });
      } else if (existsSync(join(paths.targets[t].skillsDir, otherId, "SKILL.md"))) {
        active.push({ id: otherId, desc: `${otherId} in ${t}` });
      }
    }
  }
  if (active.length && !force) {
    const hints = [...new Set(active.map((c) => c.id))].map((id) => `  node scripts/install-skill.mjs --remove ${id}`).join("\n");
    throw new Error(`Conflict: "${entry.id}" overlaps with already-installed skill/pack(s): ${active.map((c) => c.desc).join(", ")}.\nRemove the conflicting skill/pack first:\n${hints}\nOr re-run with --force to overwrite colliding skills.`);
  }
}

function installEntry(entry, skills, targets, force, { subset, skillFilter }, paths = getEnvPaths()) {
  checkConflicts(entry, skills, targets, force, paths);
  const expectedKind = entry.skillPack ? "pack" : "skill";
  const isAlreadyInstalled = (dstDir) => {
    const m = readExtMarker(dstDir);
    return existsSync(join(dstDir, "SKILL.md")) && m?.kind === expectedKind && m.id === entry.id;
  };

  if (!entry.skillPack) {
    for (const t of targets) assertCanWriteDir(join(paths.targets[t].skillsDir, entry.id), entry, force);
    if (!force && targets.every((t) => isAlreadyInstalled(join(paths.targets[t].skillsDir, entry.id)))) {
      console.log(`Already installed: ${entry.id}`);
      for (const t of targets) console.log(`  SKILL.md: ${join(paths.targets[t].skillsDir, entry.id, "SKILL.md")}`);
      return console.log("Pass --force to re-fetch from upstream.");
    }
  }

  const tempDir = mkdtempSync(join(tmpdir(), "uc-skill-"));
  try {
    console.log(`Fetching ${entry.skillPack ? "skill pack " : ""}${entry.id} from https://github.com/${entry.repo} (${entry.skillPath})...`);
    const srcDir = cloneCatalogRepo(entry, tempDir);
    let items;
    if (entry.skillPack) {
      if (!existsSync(srcDir)) throw new Error(`Upstream ${entry.repo} does not contain ${entry.skillPath}`);
      items = discoverPackSkills(srcDir, subset);
      if (skillFilter?.length) {
        const wanted = new Set(skillFilter);
        const available = new Set(items.map((s) => s.name));
        const missing = [...wanted].filter((n) => !available.has(n));
        if (missing.length) throw new Error(`Unknown subskill(s) in "${entry.id}": ${missing.join(", ")}. Available: ${[...available].join(", ")}`);
        items = items.filter((s) => wanted.has(s.name));
      }
      if (!items.length) throw new Error(`No skills matched in ${entry.id}${subset ? ` (subset "${subset}")` : ""}.`);
      for (const t of targets) for (const sk of items) assertCanWriteDir(join(paths.targets[t].skillsDir, sk.name), entry, force);
    } else {
      if (!existsSync(join(srcDir, "SKILL.md"))) throw new Error(`Upstream ${entry.repo}:${entry.skillPath} does not contain SKILL.md`);
      items = [{ name: entry.id, rel: entry.skillPath, dir: srcDir, includePaths: entry.includePaths }];
    }

    const staged = items.map((item) => {
      const stagedDir = join(tempDir, "staged", item.name);
      copyFilteredDir(item.dir, stagedDir, item.includePaths || null);
      return { ...item, stagedDir };
    });

    const installedAt = new Date().toISOString();
    const installedPaths = [];
    const summary = [];
    for (const t of targets) {
      const skillsDir = paths.targets[t].skillsDir;
      mkdirSync(skillsDir, { recursive: true });
      let written = 0;
      let skipped = 0;
      let firstSkillMd = null;
      for (const item of staged) {
        const dstDir = join(skillsDir, item.name);
        const dstMd = join(dstDir, "SKILL.md");
        if (!force && isAlreadyInstalled(dstDir)) { skipped++; firstSkillMd ||= dstMd; continue; }
        rmSync(dstDir, { recursive: true, force: true });
        cpSync(item.stagedDir, dstDir, { recursive: true, dereference: false });
        writeJson(
          join(dstDir, entry.skillPack ? PACK_MARKER : SKILL_MARKER),
          entry.skillPack
            ? { packId: entry.id, repo: entry.repo, skill: item.name, relPath: item.rel, installedAt }
            : { skillId: entry.id, repo: entry.repo, installedAt }
        );
        written++;
        installedPaths.push(dstMd);
        firstSkillMd ||= dstMd;
      }
      summary.push({ target: t, skillsDir, written, skipped, firstSkillMd });
    }

    if (entry.skillPack) {
      console.log(`\nInstalled skill pack "${entry.id}" (${items.length} skill${items.length === 1 ? "" : "s"}):`);
      for (const r of summary) console.log(`  - ${r.target}: ${r.skillsDir} (${r.written} written${r.skipped ? ` (${r.skipped} already up-to-date; pass --force to refresh)` : ""})`);
    } else {
      console.log(`\nInstalled "${entry.id}" into user-level skill directories:`);
      for (const p of installedPaths) console.log(`  - ${p}`);
    }
    const sample = summary[0]?.firstSkillMd || installedPaths[0];
    console.log(`\nUpstream: https://github.com/${entry.repo}\nLicense:  ${entry.license}`);
    if (entry.upstreamCommand) console.log(`Alt CLI:  ${entry.upstreamCommand}`);
    if (entry.notes) console.log(`Note:     ${entry.notes}`);
    if (!entry.redistributable) console.log("Notice:   Do NOT commit or redistribute these files in your own repositories.");
    if (sample) console.log(`\nReady to use now: read ${sample} in this session (no CLI restart required).`);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

function removeSkill(entry, targets, force, paths = getEnvPaths()) {
  let removed = 0;
  let skippedManaged = 0;
  let skippedUnmanaged = 0;
  for (const t of targets) {
    const dirs = entry.skillPack
      ? findPackInstalledDirs(entry.id, t, paths).map((i) => i.dir)
      : [join(paths.targets[t].skillsDir, entry.id)].filter(pathExists);
    for (const dstDir of dirs) {
      if (isManagedSkillDir(dstDir)) { console.log(`Skipped managed skill ${dstDir}`); skippedManaged++; continue; }
      const marker = readExtMarker(dstDir);
      if (!entry.skillPack && !(marker?.kind === "skill" && marker.id === entry.id) && !force) {
        console.warn(`Skipped unmanaged directory ${dstDir} (not installed by install-skill.mjs; pass --force to remove)`);
        skippedUnmanaged++;
        continue;
      }
      rmSync(dstDir, { recursive: true, force: true });
      console.log(`Removed ${dstDir}`);
      removed++;
    }
  }
  if (!removed && skippedUnmanaged) throw new Error(`Refusing to remove unmanaged skill directory for "${entry.id}" without --force.`);
  if (!removed && !skippedManaged) console.log(`Skill "${entry.id}" was not installed in target(s): ${targets.join(", ")}`);
}

function main() {
  const args = process.argv.slice(2);
  if (!args.length) return usage();
  const { help, opts, positionals } = parseCliArgs(args, { flags: ["list", "force", "remove"], valueFlags: ["target", "subset", "skill"], maxPositionals: 1 });
  if (help) return usage();

  const paths = getEnvPaths();
  const skills = loadCatalog();
  if (opts.list) return listSkills(skills, paths);

  const skillId = positionals[0];
  if (!skillId) { usage(); process.exit(1); }
  const entry = skills.find((s) => s.id === skillId);
  if (!entry) { console.error(`Unknown skill "${skillId}". Run "node scripts/install-skill.mjs --list" to see curated skills.`); process.exit(1); }
  validateEntry(entry);

  const skillFilter = opts.skill ? opts.skill.split(",").map((s) => s.trim()).filter(Boolean) : null;
  if (opts.skill && !skillFilter.length) throw new Error("--skill requires at least one skill name");
  if (opts.remove) {
    if (opts.subset || skillFilter) throw new Error("--subset and --skill cannot be used with --remove");
    return removeSkill(entry, resolveTargets(opts.target || "all", paths), opts.force, paths);
  }
  if (!entry.skillPack && (opts.subset || skillFilter)) throw new Error(`--subset and --skill are only supported for multi-skill packs (not "${entry.id}").`);
  installEntry(entry, skills, resolveTargets(opts.target || "auto", paths), opts.force, { subset: opts.subset, skillFilter }, paths);
}

if (isDirectRun(import.meta.url)) {
  try { main(); } catch (err) { console.error(`Error: ${err.message}`); process.exit(1); }
}
