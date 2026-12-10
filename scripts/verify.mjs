#!/usr/bin/env node
import { execFile, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { checkConflicts, copyFilteredDir, PACK_MARKER, SKILL_MARKER } from "./install-skill.mjs";
import { getEnvPaths, isManagedSkillDir, MARKER_FILENAME, resolveTargets, sha256Hex, SKILL_NAME_RE, writeJson } from "./sync-global.mjs";

const execFileAsync = promisify(execFile);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const check = (cond, msg) => { if (!cond) errors.push(msg); };
const readText = (p) => readFileSync(p, "utf8");
const readJsonFile = (p) => JSON.parse(readText(p));
const runNode = (scriptPath, args, env = process.env) =>
  execFileSync(process.execPath, [scriptPath, ...args], { env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

function captureFailure(fn) {
  try { fn(); return null; } catch (err) { return String(err.stderr || err.message || err); }
}

function seedSkill(dir, md = "# Seeded skill\n", marker = null) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "SKILL.md"), md, "utf8");
  if (marker) writeJson(join(dir, marker.file), marker.data);
}

function walkFiles(dir, skip = new Set()) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    if (skip.has(entry)) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walkFiles(full, skip));
    else out.push(full);
  }
  return out.sort();
}

// 1. Validate JSON MCP configs (.mcp.json, .cursor/mcp.json)
for (const rel of [".mcp.json", ".cursor/mcp.json"]) {
  try {
    const srv = readJsonFile(join(ROOT, rel))?.mcpServers?.["unreal-cloud"];
    check(srv?.url === "https://mcp.unrealcloud.ai/mcp", `${rel}: missing unreal-cloud MCP URL`);
    if (rel === ".mcp.json") check(srv?.type === "http", '.mcp.json: expected type "http"');
  } catch (err) {
    errors.push(`${rel}: invalid JSON (${err.message})`);
  }
}

// 2. Validate Codex config.toml and OpenCode opencode.json
{
  const raw = readText(join(ROOT, ".codex/config.toml"));
  check(raw.includes("[mcp_servers.unreal-cloud]"), ".codex/config.toml: missing [mcp_servers.unreal-cloud]");
  check(raw.includes('url = "https://mcp.unrealcloud.ai/mcp"'), ".codex/config.toml: missing MCP URL");
  try {
    const oc = readJsonFile(join(ROOT, "opencode.json"));
    const srv = oc?.mcp?.servers?.["unreal-cloud"];
    check(oc?.$schema === "https://opencode.ai/config.json", "opencode.json: expected official $schema");
    check(srv?.type === "remote", 'opencode.json: expected mcp.servers["unreal-cloud"].type === "remote"');
    check(srv?.url === "https://mcp.unrealcloud.ai/mcp", "opencode.json: missing unreal-cloud MCP URL");
  } catch (err) {
    errors.push(`opencode.json: invalid JSON (${err.message})`);
  }
}

// 2b. Validate AGENTS.md compactness, pointer files, core docs, and single-source-of-truth guard
{
  const agentsLines = readText(join(ROOT, "AGENTS.md")).split("\n").length;
  check(agentsLines <= 150, `AGENTS.md is ${agentsLines} lines (keep <= 150 lines)`);
  for (const ptr of ["CLAUDE.md", "GEMINI.md"]) {
    check(readText(join(ROOT, ptr)).includes("@AGENTS.md"), `${ptr}: expected @AGENTS.md import`);
  }
  const requiredDocs = [
    "START_HERE.md", "CHANGELOG.md", "docs/GAME.md", "docs/TASKS.md", "docs/PROMPTS.md",
    "docs/ECOSYSTEM.md", "docs/skills-catalog.json", "scripts/install-skill.mjs",
    "scripts/install-global.mjs", "scripts/sync-global.mjs", ".github/workflows/verify.yml",
  ];
  for (const doc of requiredDocs) {
    try {
      const s = statSync(join(ROOT, doc));
      check(s.isFile() && s.size > 0, `${doc}: must be a non-empty file`);
    } catch {
      errors.push(`${doc}: missing required file`);
    }
  }
  for (const removed of ["docs/AUTH_HEADLESS.md", "docs/CHOOSING_AN_ENGINE.md"]) {
    check(!existsSync(join(ROOT, removed)), `${removed}: must not be duplicated in starter (canonical source is https://mcp.unrealcloud.ai/guides/)`);
  }
}

// 3. Verify .agents/skills and .claude/skills parity & thin pointer frontmatter
const agentSkillFiles = walkFiles(join(ROOT, ".agents/skills")).map((p) => relative(join(ROOT, ".agents/skills"), p));
const claudeSkillFiles = walkFiles(join(ROOT, ".claude/skills")).map((p) => relative(join(ROOT, ".claude/skills"), p));
check(JSON.stringify(agentSkillFiles) === JSON.stringify(claudeSkillFiles), "Skill file list mismatch: .agents/skills vs .claude/skills");

for (const rel of agentSkillFiles) {
  const a = readText(join(ROOT, ".agents/skills", rel));
  check(a === readText(join(ROOT, ".claude/skills", rel)), `Skill content drift between .agents/skills/${rel} and .claude/skills/${rel}`);
  if (rel.endsWith("SKILL.md")) {
    check(/^---\nname:\s+\S+\ndescription:\s+.+\n---\n/s.test(a), `Invalid SKILL.md frontmatter in ${rel}`);
    const lineCount = a.split("\n").length;
    check(lineCount <= 35, `${rel} is ${lineCount} lines — starter skills must stay thin pointers (<= 35 lines) to canonical MCP guides`);
    check(a.includes("guide(topic:"), `${rel}: must point to canonical MCP guide(topic: "...")`);
    check(a.includes("https://mcp.unrealcloud.ai/guides/"), `${rel}: must link to canonical https://mcp.unrealcloud.ai/guides/<topic>`);
  }
}
const bundledSkillNames = readdirSync(join(ROOT, ".agents/skills"))
  .filter((e) => statSync(join(ROOT, ".agents/skills", e)).isDirectory()).sort();

// 3b. Validate docs/skills-catalog.json and ensure external skills are never bundled in-repo
try {
  const catalog = readJsonFile(join(ROOT, "docs/skills-catalog.json"));
  check(catalog?.schemaVersion === 1, "docs/skills-catalog.json: expected schemaVersion 1");
  check(Array.isArray(catalog?.skills) && catalog.skills.length > 0, "docs/skills-catalog.json: skills must be a non-empty array");
  const seenIds = new Set();
  const bundledSet = new Set(bundledSkillNames);
  const byId = new Map((catalog.skills || []).map((s) => [s.id, s]));
  for (const s of catalog.skills || []) {
    check(SKILL_NAME_RE.test(s.id || ""), `docs/skills-catalog.json: invalid id "${s.id}"`);
    check(!seenIds.has(s.id), `docs/skills-catalog.json: duplicate id "${s.id}"`);
    seenIds.add(s.id);
    check(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(s.repo || ""), `docs/skills-catalog.json: invalid repo "${s.repo}"`);
    check(typeof s.skillPath === "string" && s.skillPath.length > 0 && !s.skillPath.includes(".."), `docs/skills-catalog.json: invalid skillPath for "${s.id}"`);
    if (s.includePaths !== undefined) {
      check(
        Array.isArray(s.includePaths) && s.includePaths.length > 0 && s.includePaths.every((p) => typeof p === "string" && p.length > 0 && !p.includes("..") && !p.startsWith("/")),
        `docs/skills-catalog.json: invalid includePaths for "${s.id}"`
      );
      if (!s.skillPack) check(s.includePaths.includes("SKILL.md"), `docs/skills-catalog.json: non-pack includePaths for "${s.id}" must include "SKILL.md"`);
    }
    if (s.skillPack !== undefined) check(typeof s.skillPack === "boolean", `docs/skills-catalog.json: invalid skillPack boolean for "${s.id}"`);
    if (s.conflictsWith !== undefined) {
      check(Array.isArray(s.conflictsWith) && s.conflictsWith.every((c) => typeof c === "string" && SKILL_NAME_RE.test(c)), `docs/skills-catalog.json: invalid conflictsWith for "${s.id}"`);
      for (const c of s.conflictsWith || []) {
        check(c !== s.id, `docs/skills-catalog.json: "${s.id}" conflictsWith itself`);
        const other = byId.get(c);
        check(Boolean(other), `docs/skills-catalog.json: "${s.id}" conflictsWith unknown id "${c}"`);
        check(Array.isArray(other?.conflictsWith) && other.conflictsWith.includes(s.id), `docs/skills-catalog.json: conflictsWith asymmetry between "${s.id}" and "${c}"`);
      }
    }
    check(typeof s.license === "string" && s.license.length > 0, `docs/skills-catalog.json: missing license for "${s.id}"`);
    check(typeof s.redistributable === "boolean", `docs/skills-catalog.json: missing redistributable boolean for "${s.id}"`);
    check(typeof s.summary === "string" && s.summary.length > 0, `docs/skills-catalog.json: missing summary for "${s.id}"`);
    check(Array.isArray(s.triggers) && s.triggers.length > 0, `docs/skills-catalog.json: missing triggers for "${s.id}"`);
    check(!bundledSet.has(s.id), `External skill "${s.id}" must not be bundled inside .agents/skills/ or .claude/skills/`);
  }
  for (const id of ["roblox-dev-skill", "roblox-brain", "roblox-skills"]) {
    check(seenIds.has(id), `docs/skills-catalog.json: missing curated Roblox skill "${id}"`);
  }
  const listAllOut = runNode(join(ROOT, "scripts/install-skill.mjs"), ["--list"]);
  for (const expected of ["roblox-dev-skill", "roblox-brain [multi-skill pack]", "roblox-skills [multi-skill pack]"]) {
    check(listAllOut.includes(expected), `install-skill.mjs --list missing ${expected}`);
  }
} catch (err) {
  errors.push(`docs/skills-catalog.json / install-skill.mjs check failed: ${err.message}`);
}

// 3c. Smoke & integration tests against an isolated temp home
const tmpHome = mkdtempSync(join(tmpdir(), "uc-global-verify-"));
const installGlobalScript = join(ROOT, "scripts/install-global.mjs");
const installSkillScript = join(ROOT, "scripts/install-skill.mjs");
try {
  const env = { ...process.env, UNREAL_CLOUD_SKILL_HOME: tmpHome };
  delete env.CLAUDE_CONFIG_DIR;
  delete env.CODEX_HOME;

  // Pre-populate existing user settings/hooks for non-destructive merge & removal verification
  writeJson(join(tmpHome, ".claude/settings.json"), {
    theme: "dark",
    hooks: { SessionStart: [{ matcher: "startup", hooks: [{ type: "command", command: "echo existing-claude-hook" }] }] },
  });
  writeJson(join(tmpHome, ".cursor/hooks.json"), {
    version: 1,
    hooks: { sessionStart: [{ command: "echo existing-cursor-hook" }] },
  });

  // --dry-run must NOT write files or claim completion
  const dryOut = runNode(installGlobalScript, ["--target", "all", "--offline", "--dry-run"], env);
  check(!existsSync(join(tmpHome, ".claude/skills")), "install-global.mjs --dry-run created files");
  check(!existsSync(join(tmpHome, ".unreal-cloud-starter")), "install-global.mjs --dry-run created .unreal-cloud-starter");
  check(!dryOut.includes("Done! Your Unreal Cloud skills now load"), "install-global.mjs --dry-run printed misleading Done! message");
  check(dryOut.includes("No files were written or modified"), "install-global.mjs --dry-run did not confirm no files modified");
  check(!readText(join(tmpHome, ".claude/settings.json")).includes("sync.mjs"), "install-global.mjs --dry-run modified Claude settings.json");

  // Seed unmanaged third-party, legacy managed, managed retired, and unmanaged retired dirs
  const thirdPartyDir = join(tmpHome, ".claude/skills/asset-pipeline");
  const legacyDir = join(tmpHome, ".claude/skills/unreal-cloud-workflow");
  const managedRetiredDir = join(tmpHome, ".claude/skills/godot-and-unity");
  const unmanagedRetiredDir = join(tmpHome, ".agents/skills/godot-and-unity");
  seedSkill(thirdPartyDir, "# My Custom Third-Party Asset Pipeline Skill\n");
  seedSkill(legacyDir, "# Legacy\nSee https://mcp.unrealcloud.ai/guides/workflow\n");
  seedSkill(managedRetiredDir, "# Retired Managed\n", { file: MARKER_FILENAME, data: { managedBy: "unreal-cloud-starter" } });
  seedSkill(unmanagedRetiredDir, "# My Own Custom Godot & Unity Notes\n");

  runNode(installGlobalScript, ["--target", "all", "--offline"], env);
  check(!existsSync(managedRetiredDir), "install-global.mjs --offline did not remove pre-seeded managed retired skill godot-and-unity");
  check(readText(join(unmanagedRetiredDir, "SKILL.md")).includes("My Own Custom Godot & Unity Notes"), "install-global.mjs --offline touched unmanaged godot-and-unity");
  check(readText(join(thirdPartyDir, "SKILL.md")).includes("My Custom Third-Party Asset Pipeline Skill"), "install-global.mjs overwrote unmanaged third-party skill");
  check(!existsSync(join(thirdPartyDir, MARKER_FILENAME)), "install-global.mjs marked an unmanaged third-party skill");
  check(existsSync(join(legacyDir, MARKER_FILENAME)), "install-global.mjs did not upgrade and mark legacy skill");
  check(bundledSkillNames.length === 9, `Expected 9 bundled skills, got ${bundledSkillNames.length}`);
  for (const t of [".claude", ".agents", ".codex", ".gemini", ".cursor"]) {
    for (const reqSkill of bundledSkillNames) {
      if (t === ".claude" && reqSkill === "asset-pipeline") continue;
      check(existsSync(join(tmpHome, t, "skills", reqSkill, "SKILL.md")), `install-global.mjs missing ${reqSkill} in ${t}/skills`);
      check(existsSync(join(tmpHome, t, "skills", reqSkill, MARKER_FILENAME)), `install-global.mjs missing marker for ${reqSkill} in ${t}/skills`);
    }
  }

  // Verify install-skill.mjs env overrides, pack tracking, single-source resolveTargets, legacy protection & offline local-git integration
  {
    const extEnv = { ...env, CLAUDE_CONFIG_DIR: join(tmpHome, ".claude-ext"), CODEX_HOME: join(tmpHome, ".codex-ext") };
    const extPaths = getEnvPaths(extEnv);
    const [claudeSakurai, codexSakurai, cursorSakurai] = [
      join(tmpHome, ".claude-ext/skills/sakurai"),
      join(tmpHome, ".codex-ext/skills/sakurai"),
      join(tmpHome, ".cursor/skills/sakurai"),
    ];
    for (const d of [claudeSakurai, codexSakurai, cursorSakurai]) {
      seedSkill(d, "# Seeded external skill\n", { file: SKILL_MARKER, data: { skillId: "sakurai", repo: "kociden/sakurai-skill" } });
    }
    const listOut = runNode(installSkillScript, ["--list"], extEnv);
    check(listOut.includes("installed (claude, codex, cursor)"), `install-skill.mjs --list missed claude/codex/cursor: ${listOut}`);
    runNode(installSkillScript, ["--remove", "sakurai", "--target", "codex,cursor"], extEnv);
    check(!existsSync(codexSakurai) && !existsSync(cursorSakurai) && existsSync(claudeSakurai), "install-skill.mjs --remove targeting failed");

    // Multi-skill pack tracking, conflict detection, and safe pack removal
    const packA = join(tmpHome, ".claude-ext/skills/roblox-luau");
    const packB = join(tmpHome, ".claude-ext/skills/roblox-networking");
    const otherSkill = join(tmpHome, ".claude-ext/skills/my-custom-roblox");
    for (const d of [packA, packB]) seedSkill(d, "# Pack skill\n", { file: PACK_MARKER, data: { packId: "roblox-brain", repo: "TabooHarmony/roblox-brain" } });
    seedSkill(otherSkill);
    const packListOut = runNode(installSkillScript, ["--list"], extEnv);
    check(packListOut.includes("roblox-brain [multi-skill pack] [installed (claude: 2 skills)]"), `install-skill.mjs --list missed pack: ${packListOut}`);
    check(captureFailure(() => runNode(installSkillScript, ["roblox-skills", "--target", "claude"], extEnv))?.includes("Conflict:"), "failed to block conflicting pack roblox-skills");
    runNode(installSkillScript, ["--remove", "roblox-brain", "--target", "claude"], extEnv);
    check(!existsSync(packA) && !existsSync(packB) && existsSync(otherSkill), "pack --remove failed or touched unrelated skill");

    // Single-source resolveTargets dedup/empty rejection & legacy managed skill protection
    check(JSON.stringify(resolveTargets("claude,claude", extPaths)) === JSON.stringify(["claude"]), "resolveTargets did not dedup claude,claude");
    for (const bad of [",", " , "]) check(Boolean(captureFailure(() => resolveTargets(bad, extPaths))), `resolveTargets accepted "${bad}"`);
    check(Boolean(captureFailure(() => runNode(installSkillScript, ["--remove", "sakurai", "--target", ","], extEnv))), 'install-skill.mjs accepted --target ","');

    const legacyProtected = join(tmpHome, ".claude-ext/skills/unreal-gas");
    seedSkill(legacyProtected, "# Legacy\nSee https://mcp.unrealcloud.ai/guides/workflow\n");
    check(isManagedSkillDir(legacyProtected), "isManagedSkillDir missed legacy skill");
    runNode(installSkillScript, ["--remove", "unreal-gas", "--target", "claude"], extEnv);
    check(existsSync(join(legacyProtected, "SKILL.md")), "install-skill.mjs --remove deleted legacy managed skill");

    // Offline local-git-fixture integration test (zero network)
    const reposRoot = join(tmpHome, "git-fixtures");
    const gitEnv = { ...process.env, GIT_AUTHOR_NAME: "verify", GIT_AUTHOR_EMAIL: "none", GIT_COMMITTER_NAME: "verify", GIT_COMMITTER_EMAIL: "none" };
    const initRepo = (relRepo, files, symlinks = []) => {
      const repoDir = join(reposRoot, `${relRepo}.git`);
      mkdirSync(repoDir, { recursive: true });
      for (const [f, content] of Object.entries(files)) {
        mkdirSync(dirname(join(repoDir, f)), { recursive: true });
        writeFileSync(join(repoDir, f), content, "utf8");
      }
      for (const [link, target] of symlinks) {
        mkdirSync(dirname(join(repoDir, link)), { recursive: true });
        symlinkSync(target, join(repoDir, link));
      }
      for (const args of [["init", "-q"], ["add", "."], ["commit", "-q", "-m", "fixture"]]) {
        execFileSync("git", args, { cwd: repoDir, env: gitEnv, stdio: "pipe" });
      }
    };
    initRepo("MSayib/roblox-dev-skill", { "SKILL.md": "# Roblox Dev\n", "references/api.md": "# API\n", LICENSE: "MIT\n", "UNINCLUDED.md": "no\n" });
    initRepo("TabooHarmony/roblox-brain", { "skills/core/roblox-luau/SKILL.md": "# Luau\n", "skills/gameplay/roblox-combat/SKILL.md": "# Combat\n", "skills/design/roblox-ui/SKILL.md": "# UI\n" });
    initRepo("EL4CTEO/roblox-skills", { "skills/roblox-luau/SKILL.md": "# Alt\n" });
    initRepo("kociden/sakurai-skill", { "skills/sakurai/SKILL.md": "# Sakurai\n" }, [["skills/sakurai/escape.txt", "../../../outside.txt"]]);

    const offlineGitEnv = {
      ...extEnv,
      GIT_CONFIG_COUNT: "1",
      GIT_CONFIG_KEY_0: `url.${pathToFileURL(reposRoot).href}/.insteadOf`,
      GIT_CONFIG_VALUE_0: "https://github.com/",
    };

    for (const badFlag of [["--subset", "core"], ["--skill", "foo"]]) {
      check(captureFailure(() => runNode(installSkillScript, ["roblox-dev-skill", "--target", "codex", ...badFlag], offlineGitEnv))?.includes("only supported for multi-skill packs"), `accepted ${badFlag[0]} on non-pack`);
    }
    runNode(installSkillScript, ["roblox-dev-skill", "--target", "codex"], offlineGitEnv);
    const singleDst = join(tmpHome, ".codex-ext/skills/roblox-dev-skill");
    check(existsSync(join(singleDst, "SKILL.md")) && existsSync(join(singleDst, "references/api.md")) && existsSync(join(singleDst, "LICENSE")) && existsSync(join(singleDst, SKILL_MARKER)), "offline includePaths install incomplete");
    check(!existsSync(join(singleDst, "UNINCLUDED.md")), "offline install copied file outside includePaths");

    const unmanagedDir = join(tmpHome, ".codex-ext/skills/unreal-best-practices");
    mkdirSync(unmanagedDir, { recursive: true });
    writeFileSync(join(unmanagedDir, "notes.txt"), "keep\n", "utf8");
    check(captureFailure(() => runNode(installSkillScript, ["unreal-best-practices", "--target", "codex"], offlineGitEnv))?.includes("--force") && existsSync(join(unmanagedDir, "notes.txt")), "installSingleSkill did not protect unmanaged dir");
    check(Boolean(captureFailure(() => runNode(installSkillScript, ["--remove", "unreal-best-practices", "--target", "codex"], offlineGitEnv))) && existsSync(join(unmanagedDir, "notes.txt")), "removeSkill deleted unmanaged dir without --force");
    runNode(installSkillScript, ["--remove", "unreal-best-practices", "--target", "codex", "--force"], offlineGitEnv);
    check(!existsSync(unmanagedDir), "removeSkill --force did not remove unmanaged dir");

    check(captureFailure(() => runNode(installSkillScript, ["sakurai", "--target", "codex"], offlineGitEnv))?.includes("symlink") && !existsSync(codexSakurai), "failed to reject escaping symlink");

    const noMdSrc = join(tmpHome, "no-md-src");
    seedSkill(noMdSrc);
    writeFileSync(join(noMdSrc, "README.md"), "# r\n", "utf8");
    check(captureFailure(() => copyFilteredDir(noMdSrc, join(tmpHome, "no-md-dst"), ["README.md"]))?.includes("missing SKILL.md"), "copyFilteredDir missed post-copy SKILL.md check");

    runNode(installSkillScript, ["roblox-brain", "--target", "codex", "--subset", "core"], offlineGitEnv);
    check(existsSync(join(tmpHome, ".codex-ext/skills/roblox-luau/SKILL.md")) && !existsSync(join(tmpHome, ".codex-ext/skills/roblox-combat")), "pack --subset core filtering failed");
    runNode(installSkillScript, ["roblox-brain", "--target", "codex", "--skill", "roblox-combat"], offlineGitEnv);
    check(existsSync(join(tmpHome, ".codex-ext/skills/roblox-combat/SKILL.md")), "pack --skill failed");

    const packErr = captureFailure(() => checkConflicts(
      { id: "roblox-skills", skillPack: true, conflictsWith: ["nonexistent-first", "roblox-brain"] },
      [{ id: "nonexistent-first", skillPack: true }, { id: "roblox-brain", skillPack: true }],
      ["codex"], false, extPaths
    ));
    check(packErr?.includes("--remove roblox-brain") && !packErr?.includes("--remove nonexistent-first"), `checkConflicts wrong pack ID: ${packErr}`);
    const singleErr = captureFailure(() => checkConflicts(
      { id: "test-pack", skillPack: true, conflictsWith: ["roblox-dev-skill"] },
      [{ id: "roblox-dev-skill", skillPack: false }],
      ["codex"], false, extPaths
    ));
    check(singleErr?.includes("--remove roblox-dev-skill"), `checkConflicts missed non-pack conflict: ${singleErr}`);
    runNode(installSkillScript, ["--remove", "roblox-brain", "--target", "codex"], offlineGitEnv);
    check(!existsSync(join(tmpHome, ".codex-ext/skills/roblox-luau")) && !existsSync(join(tmpHome, ".codex-ext/skills/roblox-combat")), "offline pack --remove failed");
  }

  // Verify SessionStart hooks registered non-destructively in Claude, Cursor, Gemini
  const claudeSettings = readJsonFile(join(tmpHome, ".claude/settings.json"));
  check(claudeSettings.theme === "dark", "install-global.mjs clobbered Claude settings keys");
  check(claudeSettings.hooks.SessionStart.some((g) => g.hooks.some((h) => h.command === "echo existing-claude-hook")), "removed pre-existing Claude hook");
  check(claudeSettings.hooks.SessionStart.some((g) => g.hooks.some((h) => h.command.includes("sync.mjs"))), "missing Claude sync hook");
  const cursorHooks = readJsonFile(join(tmpHome, ".cursor/hooks.json"));
  check(cursorHooks.version === 1 && cursorHooks.hooks.sessionStart.some((h) => h.command === "echo existing-cursor-hook") && cursorHooks.hooks.sessionStart.some((h) => h.command.includes("sync.mjs")), "Cursor hooks.json merge failed");
  check(readJsonFile(join(tmpHome, ".gemini/settings.json")).hooks.SessionStart.some((g) => g.hooks.some((h) => h.command.includes("sync.mjs"))), "missing Gemini sync hook");
  check(existsSync(join(tmpHome, ".unreal-cloud-starter/sync.mjs")) && existsSync(join(tmpHome, ".unreal-cloud-starter/state.json")), "missing sync.mjs or state.json");

  // Verify CLAUDE_CONFIG_DIR override
  const customClaude = join(tmpHome, ".claude-custom");
  const outCustom = runNode(installGlobalScript, ["--target", "claude", "--offline"], { ...env, CLAUDE_CONFIG_DIR: customClaude });
  check(existsSync(join(customClaude, "skills/unreal-cloud-workflow/SKILL.md")), "did not honor CLAUDE_CONFIG_DIR");
  check(outCustom.includes(join(customClaude, "CLAUDE.md")), "output did not reference CLAUDE_CONFIG_DIR/CLAUDE.md");
  check(existsSync(join(tmpHome, ".unreal-cloud-starter/AGENTS.md")), "did not install .unreal-cloud-starter/AGENTS.md");

  // Live auto-sync test against local loopback manifest server
  let serverVersion = "2026-12-08.99+aabbccdd";
  let serverEtag = '"uc-test-v1"';
  let tamperHash = false;
  let requestCount = 0;
  const retiredDir = join(tmpHome, ".claude/skills/old-retired-skill");
  seedSkill(retiredDir, "# Retired\n", { file: MARKER_FILENAME, data: { managedBy: "unreal-cloud-starter" } });

  const server = createServer((req, res) => {
    requestCount++;
    if (req.headers["if-none-match"] === serverEtag && !tamperHash) { res.writeHead(304, { etag: serverEtag }); return res.end(); }
    const wf = `---\nname: unreal-cloud-workflow\ndescription: Updated\n---\n\n# Updated ${serverVersion}\nCall \`guide(topic: "workflow")\` (\`https://mcp.unrealcloud.ai/guides/workflow\`).\n`;
    const ap = "---\nname: asset-pipeline\ndescription: Updated\n---\n\n# Updated Assets\nCall `guide(topic: \"assets\")` (`https://mcp.unrealcloud.ai/guides/assets`).\n";
    const ag = `# AGENTS.md\n> Live MCP version: \`${serverVersion}\`\n`;
    res.writeHead(200, { "content-type": "application/json", etag: serverEtag });
    res.end(JSON.stringify({
      schema_version: 1, version: serverVersion, guides_version: "2026-12-08.99",
      skills: [{ name: "unreal-cloud-workflow", content: wf, sha256: tamperHash ? "0".repeat(64) : sha256Hex(wf) }, { name: "asset-pipeline", content: ap, sha256: sha256Hex(ap) }],
      retired_skills: ["old-retired-skill"],
      docs: { "AGENTS.md": { content: ag, sha256: sha256Hex(ag) } },
    }));
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const syncScript = join(tmpHome, ".unreal-cloud-starter/sync.mjs");
  const syncEnv = { ...env, UNREAL_CLOUD_STARTER_MANIFEST_URL: `http://127.0.0.1:${server.address().port}/starter/manifest.json`, UNREAL_CLOUD_SYNC_INTERVAL_SEC: "600" };
  try {
    await execFileAsync(process.execPath, [syncScript, "--force"], { env: syncEnv });
    check(readText(join(tmpHome, ".claude/skills/unreal-cloud-workflow/SKILL.md")).includes(serverVersion), "sync.mjs did not update managed skill");
    check(readText(join(tmpHome, ".unreal-cloud-starter/AGENTS.md")).includes(serverVersion), "sync.mjs did not update AGENTS.md");
    check(readText(join(thirdPartyDir, "SKILL.md")).includes("My Custom Third-Party Asset Pipeline Skill"), "sync.mjs overwrote third-party skill");
    check(!existsSync(retiredDir), "sync.mjs did not remove retired managed skill");

    const beforeThrottle = requestCount;
    const { stdout: quietOut } = await execFileAsync(process.execPath, [syncScript, "--auto", "--quiet"], { env: syncEnv, encoding: "utf8" });
    check(quietOut === "" && requestCount === beforeThrottle, "sync.mjs --auto ignored cooldown throttle or emitted stdout");

    const zeroEnv = { ...syncEnv, UNREAL_CLOUD_SYNC_INTERVAL_SEC: "0" };
    await execFileAsync(process.execPath, [syncScript, "--auto", "--quiet"], { env: zeroEnv });
    check(requestCount === beforeThrottle + 1, "sync.mjs did not send conditional GET after cooldown");

    serverVersion = "2026-12-08.100+11223344";
    serverEtag = '"uc-test-v2"';
    await execFileAsync(process.execPath, [syncScript, "--auto", "--quiet"], { env: zeroEnv });
    check(readText(join(tmpHome, ".claude/skills/unreal-cloud-workflow/SKILL.md")).includes(serverVersion), "sync.mjs --auto missed v2 update");

    tamperHash = true;
    let tamperRejected = false;
    try { await execFileAsync(process.execPath, [syncScript, "--force"], { env: syncEnv }); } catch { tamperRejected = true; }
    check(tamperRejected, "sync.mjs accepted mismatched SHA-256");
    tamperHash = false;
  } finally {
    server.close();
  }

  // Offline --auto --quiet fails open silently
  check(runNode(syncScript, ["--auto", "--quiet"], { ...env, UNREAL_CLOUD_STARTER_MANIFEST_URL: "http://127.0.0.1:1/unreachable", UNREAL_CLOUD_SYNC_INTERVAL_SEC: "0" }) === "", "offline --auto --quiet not silent");

  // --remove --dry-run, broken symlink resilience, and --remove verification
  const removeDryOut = runNode(installGlobalScript, ["--remove", "--target", "all", "--dry-run"], env);
  check(removeDryOut.includes("No files were removed") && existsSync(join(tmpHome, ".unreal-cloud-starter")), "install-global.mjs --remove --dry-run failed");

  const brokenSymlink = join(tmpHome, ".claude/skills/broken-symlink-skill");
  symlinkSync(join(tmpHome, "nonexistent-symlink-target"), brokenSymlink);
  runNode(installGlobalScript, ["--remove", "--target", "all"], env);
  rmSync(brokenSymlink, { force: true });

  check(!existsSync(join(tmpHome, ".unreal-cloud-starter")) && !existsSync(join(tmpHome, ".claude/skills/unreal-cloud-workflow")), "--remove did not clean up");
  check(existsSync(join(thirdPartyDir, "SKILL.md")), "--remove deleted unmanaged third-party skill");
  const claudeAfter = readJsonFile(join(tmpHome, ".claude/settings.json"));
  check(claudeAfter.theme === "dark" && claudeAfter.hooks.SessionStart.some((g) => g.hooks.some((h) => h.command === "echo existing-claude-hook")) && !JSON.stringify(claudeAfter).includes("sync.mjs"), "--remove broke Claude settings.json");
  const cursorAfter = readJsonFile(join(tmpHome, ".cursor/hooks.json"));
  check(cursorAfter.hooks.sessionStart.some((h) => h.command === "echo existing-cursor-hook") && !JSON.stringify(cursorAfter).includes("sync.mjs"), "--remove broke Cursor hooks.json");

  // --force overwrites unmanaged skill & --no-auto-update skips hooks
  runNode(installGlobalScript, ["--target", "claude", "--offline", "--force", "--no-auto-update"], env);
  check(existsSync(join(thirdPartyDir, MARKER_FILENAME)), "--force did not overwrite unmanaged skill");
  check(!readText(join(tmpHome, ".claude/settings.json")).includes("sync.mjs"), "--no-auto-update registered a hook anyway");
} catch (err) {
  errors.push(`install-global.mjs / sync-global.mjs check failed: ${err.message}`);
} finally {
  rmSync(tmpHome, { recursive: true, force: true });
}

// 4. Verify trademark & non-affiliation notices, MCP config table, and bundled skill listing in READMEs
const PROJECT_MCP_CONFIGS = [".mcp.json", ".codex/config.toml", ".cursor/mcp.json", "opencode.json"];
for (const readme of ["README.md", "README.ja.md"]) {
  const txt = readText(join(ROOT, readme));
  for (const req of ["Epic Games, Inc.", "Godot Foundation", "Unity Technologies", "Roblox Corporation", "Blender Foundation", "NEIGHBOR", "OpenCode"]) {
    check(txt.includes(req), `${readme}: missing required notice/client term "${req}"`);
  }
  check(txt.includes("not affiliated with or endorsed by") || txt.includes("公式・提携サービスではありません"), `${readme}: missing non-affiliation statement`);
  for (const cfg of PROJECT_MCP_CONFIGS) check(txt.includes(`| \`${cfg}\` |`), `${readme}: What's Included table missing "${cfg}"`);
  for (const skillName of bundledSkillNames) check(txt.includes(`\`${skillName}\``), `${readme}: missing bundled skill "${skillName}"`);
}

// 4b. Static guards on docs/PROMPTS.md and scripts/*.mjs
check(!readText(join(ROOT, "docs/PROMPTS.md")).includes("Enable Studio as MCP server"), 'docs/PROMPTS.md: obsolete manual "Enable Studio as MCP server" instruction must not reappear');
const BANNED_URL_PATHNAME_RE = new RegExp("new\\s+URL\\([^)]*import\\.meta\\.url[^)]*\\)\\.pathname");
for (const entry of readdirSync(join(ROOT, "scripts")).filter((e) => e.endsWith(".mjs"))) {
  check(!BANNED_URL_PATHNAME_RE.test(readText(join(ROOT, "scripts", entry))), `scripts/${entry}: use fileURLToPath(import.meta.url) instead of URL.pathname`);
}

// 5. Scan all tracked text files for secrets, removed template refs, pricing, and drifted CLI commands
const FORBIDDEN_PATTERNS = [
  { name: "possible secret token", re: /\b(sk_live_|sk_test_|ghp_|gho_|github_pat_|AIza[0-9A-Za-z_-]{20,})\b/ },
  { name: "removed UE third-person template reference", re: /\b(Lvl_ThirdPerson|TP_ThirdPerson)\b|\/Game\/ThirdPerson/i },
  { name: "hardcoded price", re: /\$\d+(?:\.\d+)?\s*(?:\/hr|\/hour|\/min|per\s+hour|per\s+minute)\b/i },
  { name: "forbidden internal brand", re: /\bkumo(?:deck)?\b/i },
  { name: "stale local doc reference", re: /\b(AUTH_HEADLESS|CHOOSING_AN_ENGINE)\.md\b/ },
  { name: "claude mcp add missing -s user", re: /claude mcp add\s+--transport\s+http\s+unreal-cloud\b/ },
];

for (const file of walkFiles(ROOT, new Set([".git", "node_modules"]))) {
  const rel = relative(ROOT, file);
  if (rel === "scripts/verify.mjs") continue;
  const content = readText(file);
  for (const { name, re } of FORBIDDEN_PATTERNS) {
    if (name === "stale local doc reference" && rel === "CHANGELOG.md") continue;
    if (re.test(content)) errors.push(`${rel}: matched ${name}`);
  }
}

if (errors.length > 0) {
  console.error("Verification failed:\n" + errors.map((e) => `  - ${e}`).join("\n"));
  process.exit(1);
}
console.log(`OK: verified MCP configs, ${agentSkillFiles.length} synced skills, legal notices, and clean scan.`);
