#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";

const ROOT = resolve(new URL("..", import.meta.url).pathname);
const errors = [];

function check(cond, msg) {
  if (!cond) errors.push(msg);
}

// 1. Validate JSON MCP configs
for (const rel of [".mcp.json", ".cursor/mcp.json"]) {
  try {
    const raw = readFileSync(join(ROOT, rel), "utf8");
    const parsed = JSON.parse(raw);
    const srv = parsed?.mcpServers?.["unreal-cloud"];
    check(srv && srv.url === "https://mcp.unrealcloud.ai/mcp", `${rel}: missing unreal-cloud MCP URL`);
    if (rel === ".mcp.json") {
      check(srv?.type === "http", `.mcp.json: expected type "http"`);
    }
  } catch (err) {
    errors.push(`${rel}: invalid JSON (${err.message})`);
  }
}

// 2. Validate Codex config.toml
{
  const raw = readFileSync(join(ROOT, ".codex/config.toml"), "utf8");
  check(raw.includes("[mcp_servers.unreal-cloud]"), `.codex/config.toml: missing [mcp_servers.unreal-cloud]`);
  check(raw.includes('url = "https://mcp.unrealcloud.ai/mcp"'), `.codex/config.toml: missing MCP URL`);
}

// 2b. Validate AGENTS.md compactness, pointer files, and core starter docs
{
  const agentsLines = readFileSync(join(ROOT, "AGENTS.md"), "utf8").split("\n").length;
  check(agentsLines <= 150, `AGENTS.md is ${agentsLines} lines (keep <= 150 lines)`);
  for (const ptr of ["CLAUDE.md", "GEMINI.md"]) {
    const raw = readFileSync(join(ROOT, ptr), "utf8");
    check(raw.includes("@AGENTS.md"), `${ptr}: expected @AGENTS.md import`);
  }
  for (const doc of [
    "START_HERE.md",
    "CHANGELOG.md",
    "docs/GAME.md",
    "docs/TASKS.md",
    "docs/PROMPTS.md",
    "docs/ECOSYSTEM.md",
    "docs/skills-catalog.json",
    "scripts/install-skill.mjs",
    "scripts/install-global.mjs",
    ".github/workflows/verify.yml",
  ]) {
    try {
      const s = statSync(join(ROOT, doc));
      check(s.isFile() && s.size > 0, `${doc}: must be a non-empty file`);
    } catch {
      errors.push(`${doc}: missing required file`);
    }
  }
  // Single-source-of-truth guard: guides live exclusively on Unreal Cloud MCP (never duplicated here)
  for (const removed of ["docs/AUTH_HEADLESS.md", "docs/CHOOSING_AN_ENGINE.md"]) {
    check(!existsSync(join(ROOT, removed)), `${removed}: must not be duplicated in starter (canonical source is https://mcp.unrealcloud.ai/guides/)`);
  }
}

// 3. Verify .agents/skills and .claude/skills are identical and have valid frontmatter
function listFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...listFiles(full));
    else out.push(full);
  }
  return out.sort();
}

const agentSkillFiles = listFiles(join(ROOT, ".agents/skills")).map((p) => relative(join(ROOT, ".agents/skills"), p));
const claudeSkillFiles = listFiles(join(ROOT, ".claude/skills")).map((p) => relative(join(ROOT, ".claude/skills"), p));
check(
  JSON.stringify(agentSkillFiles) === JSON.stringify(claudeSkillFiles),
  `Skill file list mismatch: .agents/skills vs .claude/skills`
);

for (const rel of agentSkillFiles) {
  const a = readFileSync(join(ROOT, ".agents/skills", rel), "utf8");
  const c = readFileSync(join(ROOT, ".claude/skills", rel), "utf8");
  check(a === c, `Skill content drift between .agents/skills/${rel} and .claude/skills/${rel}`);
  if (rel.endsWith("SKILL.md")) {
    check(/^---\nname:\s+\S+\ndescription:\s+.+\n---\n/s.test(a), `Invalid SKILL.md frontmatter in ${rel}`);
    const lineCount = a.split("\n").length;
    check(lineCount <= 35, `${rel} is ${lineCount} lines — starter skills must stay thin pointers (<= 35 lines) to canonical MCP guides`);
    check(a.includes('guide(topic:'), `${rel}: must point to canonical MCP guide(topic: "...")`);
    check(a.includes("https://mcp.unrealcloud.ai/guides/"), `${rel}: must link to canonical https://mcp.unrealcloud.ai/guides/<topic>`);
  }
}

// 3b. Validate docs/skills-catalog.json and ensure external skills are never bundled in-repo
{
  try {
    const catalog = JSON.parse(readFileSync(join(ROOT, "docs/skills-catalog.json"), "utf8"));
    check(catalog?.schemaVersion === 1, "docs/skills-catalog.json: expected schemaVersion 1");
    check(Array.isArray(catalog?.skills) && catalog.skills.length > 0, "docs/skills-catalog.json: skills must be a non-empty array");
    const seenIds = new Set();
    const bundledSkillDirs = new Set(readdirSync(join(ROOT, ".agents/skills")));
    for (const s of catalog.skills || []) {
      check(/^[a-z0-9][a-z0-9-]*$/.test(s.id || ""), `docs/skills-catalog.json: invalid id "${s.id}"`);
      check(!seenIds.has(s.id), `docs/skills-catalog.json: duplicate id "${s.id}"`);
      seenIds.add(s.id);
      check(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(s.repo || ""), `docs/skills-catalog.json: invalid repo "${s.repo}"`);
      check(typeof s.skillPath === "string" && s.skillPath.length > 0 && !s.skillPath.includes(".."), `docs/skills-catalog.json: invalid skillPath for "${s.id}"`);
      check(typeof s.license === "string" && s.license.length > 0, `docs/skills-catalog.json: missing license for "${s.id}"`);
      check(typeof s.redistributable === "boolean", `docs/skills-catalog.json: missing redistributable boolean for "${s.id}"`);
      check(typeof s.summary === "string" && s.summary.length > 0, `docs/skills-catalog.json: missing summary for "${s.id}"`);
      check(Array.isArray(s.triggers) && s.triggers.length > 0, `docs/skills-catalog.json: missing triggers for "${s.id}"`);
      check(!bundledSkillDirs.has(s.id), `External skill "${s.id}" must not be bundled inside .agents/skills/ or .claude/skills/`);
    }
    execFileSync(process.execPath, [join(ROOT, "scripts/install-skill.mjs"), "--list"], {
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (err) {
    errors.push(`docs/skills-catalog.json / install-skill.mjs check failed: ${err.message}`);
  }
}

// 3c. Smoke-test scripts/install-global.mjs against an isolated temp home
{
  const tmpHome = mkdtempSync(join(tmpdir(), "uc-global-verify-"));
  try {
    const env = { ...process.env, UNREAL_CLOUD_SKILL_HOME: tmpHome };
    delete env.CLAUDE_CONFIG_DIR;

    // --dry-run must NOT write files and must NOT claim installation completed
    const dryOut = execFileSync(process.execPath, [join(ROOT, "scripts/install-global.mjs"), "--target", "all", "--dry-run"], {
      env,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    check(!existsSync(join(tmpHome, ".claude", "skills")), "install-global.mjs --dry-run created files");
    check(!existsSync(join(tmpHome, ".unreal-cloud-starter")), "install-global.mjs --dry-run created .unreal-cloud-starter");
    check(!dryOut.includes("Done! Your Unreal Cloud skills now load"), "install-global.mjs --dry-run printed misleading Done! message");
    check(dryOut.includes("No files were written or modified"), "install-global.mjs --dry-run did not confirm no files modified");

    // Pre-existing third-party skill with the same generic name ("asset-pipeline") must NOT be overwritten or removed without --force
    const thirdPartyDir = join(tmpHome, ".claude", "skills", "asset-pipeline");
    mkdirSync(thirdPartyDir, { recursive: true });
    writeFileSync(join(thirdPartyDir, "SKILL.md"), "# My Custom Third-Party Asset Pipeline Skill\n", "utf8");

    // Pre-existing legacy unreal-cloud-starter skill (without marker, pointing to mcp.unrealcloud.ai/guides/) SHOULD upgrade cleanly
    const legacyDir = join(tmpHome, ".claude", "skills", "unreal-cloud-workflow");
    mkdirSync(legacyDir, { recursive: true });
    writeFileSync(join(legacyDir, "SKILL.md"), "# Legacy\nSee https://mcp.unrealcloud.ai/guides/workflow\n", "utf8");

    execFileSync(process.execPath, [join(ROOT, "scripts/install-global.mjs"), "--target", "all"], {
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    check(
      readFileSync(join(thirdPartyDir, "SKILL.md"), "utf8").includes("My Custom Third-Party Asset Pipeline Skill"),
      "install-global.mjs overwrote an unmanaged third-party skill without --force"
    );
    check(
      !existsSync(join(thirdPartyDir, ".unreal-cloud-managed")),
      "install-global.mjs marked an unmanaged third-party skill"
    );
    check(
      existsSync(join(legacyDir, ".unreal-cloud-managed")),
      "install-global.mjs did not upgrade and mark a legacy unreal-cloud-starter skill"
    );
    for (const t of [".claude", ".agents", ".gemini"]) {
      check(
        existsSync(join(tmpHome, t, "skills", "unreal-cloud-workflow", "SKILL.md")),
        `install-global.mjs did not install skills into ${t}/skills`
      );
      check(
        existsSync(join(tmpHome, t, "skills", "unreal-cloud-workflow", ".unreal-cloud-managed")),
        `install-global.mjs did not write .unreal-cloud-managed marker in ${t}/skills`
      );
    }
    // Verify CLAUDE_CONFIG_DIR override is respected
    const customClaude = join(tmpHome, ".claude-custom");
    const envCustom = { ...env, CLAUDE_CONFIG_DIR: customClaude };
    const outCustom = execFileSync(process.execPath, [join(ROOT, "scripts/install-global.mjs"), "--target", "claude"], {
      env: envCustom,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    check(
      existsSync(join(customClaude, "skills", "unreal-cloud-workflow", "SKILL.md")),
      "install-global.mjs did not honor CLAUDE_CONFIG_DIR"
    );
    check(
      outCustom.includes(join(customClaude, "CLAUDE.md")),
      "install-global.mjs output did not reference CLAUDE_CONFIG_DIR/CLAUDE.md"
    );
    check(
      existsSync(join(tmpHome, ".unreal-cloud-starter", "AGENTS.md")),
      "install-global.mjs did not install .unreal-cloud-starter/AGENTS.md"
    );

    // --remove must clean up managed skills & guide dir, while preserving the unmanaged third-party skill
    const removeDryOut = execFileSync(process.execPath, [join(ROOT, "scripts/install-global.mjs"), "--remove", "--target", "all", "--dry-run"], {
      env,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    check(removeDryOut.includes("No files were removed"), "install-global.mjs --remove --dry-run did not confirm no files removed");
    check(existsSync(join(tmpHome, ".unreal-cloud-starter")), "install-global.mjs --remove --dry-run deleted files");

    execFileSync(process.execPath, [join(ROOT, "scripts/install-global.mjs"), "--remove", "--target", "all"], {
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    check(
      !existsSync(join(tmpHome, ".unreal-cloud-starter")),
      "install-global.mjs --remove did not clean up .unreal-cloud-starter"
    );
    check(
      !existsSync(join(tmpHome, ".claude", "skills", "unreal-cloud-workflow")),
      "install-global.mjs --remove did not clean up managed skill"
    );
    check(
      existsSync(join(thirdPartyDir, "SKILL.md")),
      "install-global.mjs --remove deleted an unmanaged third-party skill without --force"
    );

    // --force explicitly overwrites and removes unmanaged skill directories when requested
    execFileSync(process.execPath, [join(ROOT, "scripts/install-global.mjs"), "--target", "claude", "--force"], {
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    check(
      existsSync(join(thirdPartyDir, ".unreal-cloud-managed")),
      "install-global.mjs --force did not overwrite unmanaged skill when requested"
    );
  } catch (err) {
    errors.push(`install-global.mjs check failed: ${err.message}`);
  } finally {
    rmSync(tmpHome, { recursive: true, force: true });
  }
}

// 4. Verify trademark & non-affiliation notices in README.md and README.ja.md
for (const readme of ["README.md", "README.ja.md"]) {
  const txt = readFileSync(join(ROOT, readme), "utf8");
  for (const req of ["Epic Games, Inc.", "Godot Foundation", "Unity Technologies", "Blender Foundation", "NEIGHBOR"]) {
    check(txt.includes(req), `${readme}: missing required notice term "${req}"`);
  }
  check(
    txt.includes("not affiliated with or endorsed by") || txt.includes("公式・提携サービスではありません"),
    `${readme}: missing non-affiliation statement`
  );
}

// 5. Scan all tracked text files for accidental secrets, removed template refs, and hardcoded pricing
const FORBIDDEN_PATTERNS = [
  { name: "possible secret token", re: /\b(sk_live_|sk_test_|ghp_|gho_|github_pat_|AIza[0-9A-Za-z_-]{20,})\b/ },
  { name: "removed UE third-person template reference", re: /\b(Lvl_ThirdPerson|TP_ThirdPerson)\b|\/Game\/ThirdPerson/i },
  { name: "hardcoded price", re: /\$\d+(?:\.\d+)?\s*(?:\/hr|\/hour|\/min|per\s+hour|per\s+minute)\b/i },
  { name: "forbidden internal brand", re: /\bkumo(?:deck)?\b/i },
  { name: "stale local doc reference", re: /\b(AUTH_HEADLESS|CHOOSING_AN_ENGINE)\.md\b/ },
];

function walkAll(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    if (entry === ".git" || entry === "node_modules") continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walkAll(full));
    else out.push(full);
  }
  return out;
}

for (const file of walkAll(ROOT)) {
  const rel = relative(ROOT, file);
  if (rel === "scripts/verify.mjs") continue;
  const content = readFileSync(file, "utf8");
  for (const { name, re } of FORBIDDEN_PATTERNS) {
    if (name === "stale local doc reference" && rel === "CHANGELOG.md") continue;
    if (re.test(content)) {
      errors.push(`${rel}: matched ${name}`);
    }
  }
}

if (errors.length > 0) {
  console.error("Verification failed:\n" + errors.map((e) => `  - ${e}`).join("\n"));
  process.exit(1);
}

console.log(`OK: verified MCP configs, ${agentSkillFiles.length} synced skills, legal notices, and clean scan.`);
