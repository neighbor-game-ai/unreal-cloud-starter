#!/usr/bin/env node
import { execFile, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { checkConflicts, copyFilteredDir, SKILL_MARKER } from "./install-skill.mjs";
import { getEnvPaths, isManagedSkillDir, resolveTargets } from "./sync-global.mjs";

const execFileAsync = promisify(execFile);

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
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

// 2. Validate Codex config.toml and OpenCode opencode.json
{
  const raw = readFileSync(join(ROOT, ".codex/config.toml"), "utf8");
  check(raw.includes("[mcp_servers.unreal-cloud]"), `.codex/config.toml: missing [mcp_servers.unreal-cloud]`);
  check(raw.includes('url = "https://mcp.unrealcloud.ai/mcp"'), `.codex/config.toml: missing MCP URL`);
}
{
  try {
    const oc = JSON.parse(readFileSync(join(ROOT, "opencode.json"), "utf8"));
    const srv = oc?.mcp?.servers?.["unreal-cloud"];
    check(oc?.$schema === "https://opencode.ai/config.json", `opencode.json: expected official $schema`);
    check(srv?.type === "remote", `opencode.json: expected mcp.servers["unreal-cloud"].type === "remote"`);
    check(srv?.url === "https://mcp.unrealcloud.ai/mcp", `opencode.json: missing unreal-cloud MCP URL`);
  } catch (err) {
    errors.push(`opencode.json: invalid JSON (${err.message})`);
  }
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
    "scripts/sync-global.mjs",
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

const bundledSkillNames = readdirSync(join(ROOT, ".agents/skills"))
  .filter((entry) => statSync(join(ROOT, ".agents/skills", entry)).isDirectory())
  .sort();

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
      if (s.includePaths !== undefined) {
        check(
          Array.isArray(s.includePaths) && s.includePaths.length > 0 && s.includePaths.every((p) => typeof p === "string" && p.length > 0 && !p.includes("..") && !p.startsWith("/")),
          `docs/skills-catalog.json: invalid includePaths for "${s.id}"`
        );
        if (!s.skillPack) {
          check(
            s.includePaths.includes("SKILL.md"),
            `docs/skills-catalog.json: non-pack includePaths for "${s.id}" must include "SKILL.md"`
          );
        }
      }
      if (s.skillPack !== undefined) {
        check(typeof s.skillPack === "boolean", `docs/skills-catalog.json: invalid skillPack boolean for "${s.id}"`);
      }
      if (s.conflictsWith !== undefined) {
        check(
          Array.isArray(s.conflictsWith) && s.conflictsWith.every((c) => typeof c === "string" && /^[a-z0-9][a-z0-9-]*$/.test(c)),
          `docs/skills-catalog.json: invalid conflictsWith for "${s.id}"`
        );
      }
      check(typeof s.license === "string" && s.license.length > 0, `docs/skills-catalog.json: missing license for "${s.id}"`);
      check(typeof s.redistributable === "boolean", `docs/skills-catalog.json: missing redistributable boolean for "${s.id}"`);
      check(typeof s.summary === "string" && s.summary.length > 0, `docs/skills-catalog.json: missing summary for "${s.id}"`);
      check(Array.isArray(s.triggers) && s.triggers.length > 0, `docs/skills-catalog.json: missing triggers for "${s.id}"`);
      check(!bundledSkillDirs.has(s.id), `External skill "${s.id}" must not be bundled inside .agents/skills/ or .claude/skills/`);
    }
    const byId = new Map((catalog.skills || []).map((s) => [s.id, s]));
    for (const s of catalog.skills || []) {
      for (const c of s.conflictsWith || []) {
        check(c !== s.id, `docs/skills-catalog.json: "${s.id}" conflictsWith itself`);
        const other = byId.get(c);
        check(Boolean(other), `docs/skills-catalog.json: "${s.id}" conflictsWith unknown id "${c}"`);
        check(
          Array.isArray(other?.conflictsWith) && other.conflictsWith.includes(s.id),
          `docs/skills-catalog.json: conflictsWith asymmetry between "${s.id}" and "${c}"`
        );
      }
    }
    for (const id of ["roblox-dev-skill", "roblox-brain", "roblox-skills"]) {
      check(seenIds.has(id), `docs/skills-catalog.json: missing curated Roblox skill "${id}"`);
    }
    const listAllOut = execFileSync(process.execPath, [join(ROOT, "scripts/install-skill.mjs"), "--list"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    check(listAllOut.includes("roblox-dev-skill"), "install-skill.mjs --list missing roblox-dev-skill");
    check(listAllOut.includes("roblox-brain [multi-skill pack]"), "install-skill.mjs --list missing roblox-brain pack");
    check(listAllOut.includes("roblox-skills [multi-skill pack]"), "install-skill.mjs --list missing roblox-skills pack");
  } catch (err) {
    errors.push(`docs/skills-catalog.json / install-skill.mjs check failed: ${err.message}`);
  }
}

// 3c. Smoke-test scripts/install-global.mjs and scripts/sync-global.mjs against an isolated temp home
{
  const tmpHome = mkdtempSync(join(tmpdir(), "uc-global-verify-"));
  try {
    const env = { ...process.env, UNREAL_CLOUD_SKILL_HOME: tmpHome };
    delete env.CLAUDE_CONFIG_DIR;
    delete env.CODEX_HOME;

    // Pre-populate existing user settings/hooks to verify non-destructive merge & removal
    mkdirSync(join(tmpHome, ".claude"), { recursive: true });
    writeFileSync(
      join(tmpHome, ".claude", "settings.json"),
      JSON.stringify(
        {
          theme: "dark",
          hooks: {
            SessionStart: [
              { matcher: "startup", hooks: [{ type: "command", command: "echo existing-claude-hook" }] },
            ],
          },
        },
        null,
        2
      ) + "\n",
      "utf8"
    );
    mkdirSync(join(tmpHome, ".cursor"), { recursive: true });
    writeFileSync(
      join(tmpHome, ".cursor", "hooks.json"),
      JSON.stringify(
        {
          version: 1,
          hooks: {
            sessionStart: [{ command: "echo existing-cursor-hook" }],
          },
        },
        null,
        2
      ) + "\n",
      "utf8"
    );

    // --dry-run must NOT write files and must NOT claim installation completed
    const dryOut = execFileSync(
      process.execPath,
      [join(ROOT, "scripts/install-global.mjs"), "--target", "all", "--offline", "--dry-run"],
      {
        env,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      }
    );
    check(!existsSync(join(tmpHome, ".claude", "skills")), "install-global.mjs --dry-run created files");
    check(!existsSync(join(tmpHome, ".unreal-cloud-starter")), "install-global.mjs --dry-run created .unreal-cloud-starter");
    check(!dryOut.includes("Done! Your Unreal Cloud skills now load"), "install-global.mjs --dry-run printed misleading Done! message");
    check(dryOut.includes("No files were written or modified"), "install-global.mjs --dry-run did not confirm no files modified");
    check(
      !readFileSync(join(tmpHome, ".claude", "settings.json"), "utf8").includes("sync.mjs"),
      "install-global.mjs --dry-run modified Claude settings.json"
    );

    // Pre-existing third-party skill with the same generic name ("asset-pipeline") must NOT be overwritten or removed without --force
    const thirdPartyDir = join(tmpHome, ".claude", "skills", "asset-pipeline");
    mkdirSync(thirdPartyDir, { recursive: true });
    writeFileSync(join(thirdPartyDir, "SKILL.md"), "# My Custom Third-Party Asset Pipeline Skill\n", "utf8");

    // Pre-existing legacy unreal-cloud-starter skill (without marker, pointing to mcp.unrealcloud.ai/guides/) SHOULD upgrade cleanly
    const legacyDir = join(tmpHome, ".claude", "skills", "unreal-cloud-workflow");
    mkdirSync(legacyDir, { recursive: true });
    writeFileSync(join(legacyDir, "SKILL.md"), "# Legacy\nSee https://mcp.unrealcloud.ai/guides/workflow\n", "utf8");

    // Pre-existing managed retired skill ("godot-and-unity" with sync marker) MUST be removed cleanly by offline install-global.mjs,
    // while an unmanaged user directory with the same name MUST be left untouched!
    const managedRetiredDir = join(tmpHome, ".claude", "skills", "godot-and-unity");
    mkdirSync(managedRetiredDir, { recursive: true });
    writeFileSync(join(managedRetiredDir, "SKILL.md"), "# Retired Managed Godot & Unity Skill\n", "utf8");
    writeFileSync(join(managedRetiredDir, ".unreal-cloud-managed"), '{"managedBy":"unreal-cloud-starter"}\n', "utf8");

    const unmanagedRetiredDir = join(tmpHome, ".agents", "skills", "godot-and-unity");
    mkdirSync(unmanagedRetiredDir, { recursive: true });
    writeFileSync(join(unmanagedRetiredDir, "SKILL.md"), "# My Own Custom Godot & Unity Notes\n", "utf8");

    execFileSync(process.execPath, [join(ROOT, "scripts/install-global.mjs"), "--target", "all", "--offline"], {
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    check(
      !existsSync(managedRetiredDir),
      "install-global.mjs --offline did not remove pre-seeded managed retired skill godot-and-unity"
    );
    check(
      existsSync(join(unmanagedRetiredDir, "SKILL.md")) &&
        readFileSync(join(unmanagedRetiredDir, "SKILL.md"), "utf8").includes("My Own Custom Godot & Unity Notes"),
      "install-global.mjs --offline touched an unmanaged user directory named godot-and-unity"
    );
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
    check(bundledSkillNames.length === 9, `Expected 9 bundled skills, got ${bundledSkillNames.length}`);
    for (const t of [".claude", ".agents", ".codex", ".gemini", ".cursor"]) {
      for (const reqSkill of bundledSkillNames) {
        // .claude/skills/asset-pipeline was seeded as an unmanaged third-party skill above
        if (t === ".claude" && reqSkill === "asset-pipeline") continue;
        check(
          existsSync(join(tmpHome, t, "skills", reqSkill, "SKILL.md")),
          `install-global.mjs did not install ${reqSkill} skill into ${t}/skills`
        );
        check(
          existsSync(join(tmpHome, t, "skills", reqSkill, ".unreal-cloud-managed")),
          `install-global.mjs did not write .unreal-cloud-managed marker for ${reqSkill} in ${t}/skills`
        );
      }
    }

    // Verify scripts/install-skill.mjs honors CLAUDE_CONFIG_DIR, CODEX_HOME, and supports cursor/codex targets
    {
      const customClaudeSkill = join(tmpHome, ".claude-ext", "skills", "sakurai");
      const customCodexSkill = join(tmpHome, ".codex-ext", "skills", "sakurai");
      const cursorSkill = join(tmpHome, ".cursor", "skills", "sakurai");
      for (const d of [customClaudeSkill, customCodexSkill, cursorSkill]) {
        mkdirSync(d, { recursive: true });
        writeFileSync(join(d, "SKILL.md"), "# Seeded external skill\n", "utf8");
        writeFileSync(join(d, SKILL_MARKER), JSON.stringify({ skillId: "sakurai", repo: "kociden/sakurai-skill" }) + "\n", "utf8");
      }
      const extEnv = {
        ...env,
        CLAUDE_CONFIG_DIR: join(tmpHome, ".claude-ext"),
        CODEX_HOME: join(tmpHome, ".codex-ext"),
      };
      const listOut = execFileSync(process.execPath, [join(ROOT, "scripts/install-skill.mjs"), "--list"], {
        env: extEnv,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      });
      check(
        listOut.includes("installed (claude, codex, cursor)"),
        `install-skill.mjs --list did not detect claude (CLAUDE_CONFIG_DIR), codex (CODEX_HOME), and cursor: ${listOut}`
      );
      execFileSync(process.execPath, [join(ROOT, "scripts/install-skill.mjs"), "--remove", "sakurai", "--target", "codex,cursor"], {
        env: extEnv,
        stdio: ["ignore", "pipe", "pipe"],
      });
      check(!existsSync(customCodexSkill), "install-skill.mjs --remove did not remove codex skill under CODEX_HOME");
      check(!existsSync(cursorSkill), "install-skill.mjs --remove did not remove cursor skill");
      check(existsSync(customClaudeSkill), "install-skill.mjs --remove touched untargeted claude skill");

      // Verify multi-skill pack tracking, conflict detection, and safe pack removal
      const seededPackSkillA = join(tmpHome, ".claude-ext", "skills", "roblox-luau");
      const seededPackSkillB = join(tmpHome, ".claude-ext", "skills", "roblox-networking");
      const unmanagedOtherSkill = join(tmpHome, ".claude-ext", "skills", "my-custom-roblox");
      for (const [dir, isPack] of [
        [seededPackSkillA, true],
        [seededPackSkillB, true],
        [unmanagedOtherSkill, false],
      ]) {
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, "SKILL.md"), "# Seeded skill\n", "utf8");
        if (isPack) {
          writeFileSync(
            join(dir, ".unreal-cloud-pack.json"),
            JSON.stringify({ packId: "roblox-brain", repo: "TabooHarmony/roblox-brain" }) + "\n",
            "utf8"
          );
        }
      }
      const packListOut = execFileSync(process.execPath, [join(ROOT, "scripts/install-skill.mjs"), "--list"], {
        env: extEnv,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      });
      check(
        packListOut.includes("roblox-brain [multi-skill pack] [installed (claude: 2 skills)]"),
        `install-skill.mjs --list did not detect installed multi-skill pack: ${packListOut}`
      );
      let conflictBlocked = false;
      try {
        execFileSync(process.execPath, [join(ROOT, "scripts/install-skill.mjs"), "roblox-skills", "--target", "claude"], {
          env: extEnv,
          stdio: ["ignore", "pipe", "pipe"],
        });
      } catch (err) {
        conflictBlocked = String(err.stderr || err.message).includes("Conflict:");
      }
      check(conflictBlocked, "install-skill.mjs failed to block conflicting pack roblox-skills when roblox-brain is installed");
      execFileSync(process.execPath, [join(ROOT, "scripts/install-skill.mjs"), "--remove", "roblox-brain", "--target", "claude"], {
        env: extEnv,
        stdio: ["ignore", "pipe", "pipe"],
      });
      check(!existsSync(seededPackSkillA) && !existsSync(seededPackSkillB), "install-skill.mjs --remove did not clean up roblox-brain pack skills");
      check(existsSync(unmanagedOtherSkill), "install-skill.mjs --remove deleted an unrelated unmanaged skill");

      // Regression checks: single-source resolveTargets dedup/empty rejection & legacy managed skill protection
      const extPaths = getEnvPaths(extEnv);
      check(
        JSON.stringify(resolveTargets("claude,claude", extPaths)) === JSON.stringify(["claude"]),
        "resolveTargets did not deduplicate repeated targets (claude,claude)"
      );
      for (const badTarget of [",", " , "]) {
        let rejected = false;
        try {
          resolveTargets(badTarget, extPaths);
        } catch {
          rejected = true;
        }
        check(rejected, `resolveTargets accepted empty target "${badTarget}"`);
      }
      let cliEmptyTargetFailed = false;
      try {
        execFileSync(process.execPath, [join(ROOT, "scripts/install-skill.mjs"), "--remove", "sakurai", "--target", ","], {
          env: extEnv,
          stdio: ["ignore", "pipe", "pipe"],
        });
      } catch {
        cliEmptyTargetFailed = true;
      }
      check(cliEmptyTargetFailed, "install-skill.mjs accepted empty --target \",\"");

      const legacyProtected = join(tmpHome, ".claude-ext", "skills", "unreal-gas");
      mkdirSync(legacyProtected, { recursive: true });
      writeFileSync(join(legacyProtected, "SKILL.md"), "# Legacy\nSee https://mcp.unrealcloud.ai/guides/workflow\n", "utf8");
      check(isManagedSkillDir(legacyProtected), "isManagedSkillDir failed to detect legacy managed skill");
      execFileSync(process.execPath, [join(ROOT, "scripts/install-skill.mjs"), "--remove", "unreal-gas", "--target", "claude"], {
        env: extEnv,
        stdio: ["ignore", "pipe", "pipe"],
      });
      check(
        existsSync(join(legacyProtected, "SKILL.md")),
        "install-skill.mjs --remove deleted a legacy managed skill (no marker file)"
      );

      // Offline local-git-fixture integration test for install-skill.mjs (includePaths, --subset, --skill, symlink rejection, unmanaged protection, conflicts)
      const reposRoot = join(tmpHome, "git-fixtures");
      const gitEnv = {
        ...process.env,
        GIT_AUTHOR_NAME: "verify",
        GIT_AUTHOR_EMAIL: "none",
        GIT_COMMITTER_NAME: "verify",
        GIT_COMMITTER_EMAIL: "none",
      };
      const initFixtureRepo = (relRepo, files, symlinks = []) => {
        const repoDir = join(reposRoot, `${relRepo}.git`);
        mkdirSync(repoDir, { recursive: true });
        for (const [relFile, content] of Object.entries(files)) {
          const full = join(repoDir, relFile);
          mkdirSync(dirname(full), { recursive: true });
          writeFileSync(full, content, "utf8");
        }
        for (const [relLink, linkTarget] of symlinks) {
          const full = join(repoDir, relLink);
          mkdirSync(dirname(full), { recursive: true });
          symlinkSync(linkTarget, full);
        }
        execFileSync("git", ["init", "-q"], { cwd: repoDir, env: gitEnv, stdio: "pipe" });
        execFileSync("git", ["add", "."], { cwd: repoDir, env: gitEnv, stdio: "pipe" });
        execFileSync("git", ["commit", "-q", "-m", "fixture"], { cwd: repoDir, env: gitEnv, stdio: "pipe" });
      };

      initFixtureRepo("MSayib/roblox-dev-skill", {
        "SKILL.md": "---\nname: roblox-dev-skill\ndescription: fixture\n---\n# Roblox Dev\n",
        "references/api.md": "# API Ref\n",
        "LICENSE": "MIT\n",
        "UNINCLUDED.md": "should not be copied\n",
      });
      initFixtureRepo("TabooHarmony/roblox-brain", {
        "skills/core/roblox-luau/SKILL.md": "# Luau\n",
        "skills/gameplay/roblox-combat/SKILL.md": "# Combat\n",
        "skills/design/roblox-ui/SKILL.md": "# UI\n",
      });
      initFixtureRepo("EL4CTEO/roblox-skills", {
        "skills/roblox-luau/SKILL.md": "# Alt Luau\n",
      });
      initFixtureRepo(
        "kociden/sakurai-skill",
        { "skills/sakurai/SKILL.md": "# Sakurai\n" },
        [["skills/sakurai/escape.txt", "../../../outside-secret.txt"]]
      );

      const offlineGitEnv = {
        ...extEnv,
        GIT_CONFIG_COUNT: "1",
        GIT_CONFIG_KEY_0: `url.${pathToFileURL(reposRoot).href}/.insteadOf`,
        GIT_CONFIG_VALUE_0: "https://github.com/",
      };

      // 1) Non-pack --subset / --skill must be rejected
      for (const badFlag of [["--subset", "core"], ["--skill", "foo"]]) {
        let rejected = false;
        try {
          execFileSync(process.execPath, [join(ROOT, "scripts/install-skill.mjs"), "roblox-dev-skill", "--target", "codex", ...badFlag], {
            env: offlineGitEnv,
            stdio: ["ignore", "pipe", "pipe"],
          });
        } catch (err) {
          rejected = String(err.stderr || err.message).includes("only supported for multi-skill packs");
        }
        check(rejected, `install-skill.mjs accepted ${badFlag[0]} on non-pack skill`);
      }

      // 2) Single skill with includePaths installs only allowlisted paths + SKILL_MARKER
      execFileSync(process.execPath, [join(ROOT, "scripts/install-skill.mjs"), "roblox-dev-skill", "--target", "codex"], {
        env: offlineGitEnv,
        stdio: ["ignore", "pipe", "pipe"],
      });
      const installedSingle = join(tmpHome, ".codex-ext", "skills", "roblox-dev-skill");
      check(existsSync(join(installedSingle, "SKILL.md")), "offline install missing SKILL.md for roblox-dev-skill");
      check(existsSync(join(installedSingle, "references", "api.md")), "offline install missing includePaths references/api.md");
      check(existsSync(join(installedSingle, "LICENSE")), "offline install missing includePaths LICENSE");
      check(existsSync(join(installedSingle, SKILL_MARKER)), "offline install missing .unreal-cloud-skill.json marker");
      check(!existsSync(join(installedSingle, "UNINCLUDED.md")), "offline install copied file outside includePaths");

      // 3) Unmanaged directory without SKILL.md is protected on install & --remove without --force
      const unmanagedDir = join(tmpHome, ".codex-ext", "skills", "unreal-best-practices");
      mkdirSync(unmanagedDir, { recursive: true });
      writeFileSync(join(unmanagedDir, "notes.txt"), "keep me\n", "utf8");
      let unmanagedInstallBlocked = false;
      try {
        execFileSync(process.execPath, [join(ROOT, "scripts/install-skill.mjs"), "unreal-best-practices", "--target", "codex"], {
          env: offlineGitEnv,
          stdio: ["ignore", "pipe", "pipe"],
        });
      } catch (err) {
        unmanagedInstallBlocked = String(err.stderr || err.message).includes("--force");
      }
      check(unmanagedInstallBlocked && existsSync(join(unmanagedDir, "notes.txt")), "installSingleSkill did not protect unmanaged directory without --force");
      let unmanagedRemoveBlocked = false;
      try {
        execFileSync(process.execPath, [join(ROOT, "scripts/install-skill.mjs"), "--remove", "unreal-best-practices", "--target", "codex"], {
          env: offlineGitEnv,
          stdio: ["ignore", "pipe", "pipe"],
        });
      } catch {
        unmanagedRemoveBlocked = true;
      }
      check(unmanagedRemoveBlocked && existsSync(join(unmanagedDir, "notes.txt")), "removeSkill deleted unmanaged directory without --force");
      execFileSync(process.execPath, [join(ROOT, "scripts/install-skill.mjs"), "--remove", "unreal-best-practices", "--target", "codex", "--force"], {
        env: offlineGitEnv,
        stdio: ["ignore", "pipe", "pipe"],
      });
      check(!existsSync(unmanagedDir), "removeSkill --force did not remove unmanaged directory when requested");

      // 4) Escaping symlink in upstream repo is rejected cleanly without mutating target
      let symlinkRejected = false;
      try {
        execFileSync(process.execPath, [join(ROOT, "scripts/install-skill.mjs"), "sakurai", "--target", "codex"], {
          env: offlineGitEnv,
          stdio: ["ignore", "pipe", "pipe"],
        });
      } catch (err) {
        symlinkRejected = String(err.stderr || err.message).includes("symlink");
      }
      check(symlinkRejected && !existsSync(join(tmpHome, ".codex-ext", "skills", "sakurai")), "install-skill.mjs failed to reject escaping symlink");

      // Direct unit check: copyFilteredDir rejects includePaths missing SKILL.md
      const noMdSrc = join(tmpHome, "no-md-src");
      mkdirSync(noMdSrc, { recursive: true });
      writeFileSync(join(noMdSrc, "SKILL.md"), "# md\n", "utf8");
      writeFileSync(join(noMdSrc, "README.md"), "# readme\n", "utf8");
      let missingSkillMdRejected = false;
      try {
        copyFilteredDir(noMdSrc, join(tmpHome, "no-md-dst"), ["README.md"]);
      } catch (err) {
        missingSkillMdRejected = err.message.includes("missing SKILL.md");
      }
      check(missingSkillMdRejected, "copyFilteredDir did not verify SKILL.md exists after includePaths copy");

      // 5) Multi-skill pack offline install with --subset and --skill + conflict ID accuracy + non-pack conflict check
      execFileSync(process.execPath, [join(ROOT, "scripts/install-skill.mjs"), "roblox-brain", "--target", "codex", "--subset", "core"], {
        env: offlineGitEnv,
        stdio: ["ignore", "pipe", "pipe"],
      });
      check(existsSync(join(tmpHome, ".codex-ext", "skills", "roblox-luau", "SKILL.md")), "pack --subset core did not install roblox-luau");
      check(!existsSync(join(tmpHome, ".codex-ext", "skills", "roblox-combat")), "pack --subset core installed out-of-subset skill");
      execFileSync(process.execPath, [join(ROOT, "scripts/install-skill.mjs"), "roblox-brain", "--target", "codex", "--skill", "roblox-combat"], {
        env: offlineGitEnv,
        stdio: ["ignore", "pipe", "pipe"],
      });
      check(existsSync(join(tmpHome, ".codex-ext", "skills", "roblox-combat", "SKILL.md")), "pack --skill did not install roblox-combat");
      let packConflictMsg = "";
      try {
        checkConflicts(
          { id: "roblox-skills", skillPack: true, conflictsWith: ["nonexistent-first", "roblox-brain"] },
          [{ id: "nonexistent-first", skillPack: true }, { id: "roblox-brain", skillPack: true }],
          ["codex"],
          false,
          extPaths
        );
      } catch (err) {
        packConflictMsg = err.message;
      }
      check(
        packConflictMsg.includes("--remove roblox-brain") && !packConflictMsg.includes("--remove nonexistent-first"),
        `checkConflicts did not report actual conflicting pack ID: ${packConflictMsg}`
      );
      let singleConflictMsg = "";
      try {
        checkConflicts(
          { id: "test-pack", skillPack: true, conflictsWith: ["roblox-dev-skill"] },
          [{ id: "roblox-dev-skill", skillPack: false }],
          ["codex"],
          false,
          extPaths
        );
      } catch (err) {
        singleConflictMsg = err.message;
      }
      check(
        singleConflictMsg.includes("--remove roblox-dev-skill"),
        `checkConflicts did not detect non-pack conflict: ${singleConflictMsg}`
      );
      execFileSync(process.execPath, [join(ROOT, "scripts/install-skill.mjs"), "--remove", "roblox-brain", "--target", "codex"], {
        env: offlineGitEnv,
        stdio: ["ignore", "pipe", "pipe"],
      });
      check(
        !existsSync(join(tmpHome, ".codex-ext", "skills", "roblox-luau")) &&
          !existsSync(join(tmpHome, ".codex-ext", "skills", "roblox-combat")),
        "offline pack --remove did not clean up roblox-brain skills"
      );
    }

    // Verify SessionStart hooks were registered non-destructively in Claude, Gemini, and Cursor configs
    const claudeSettings = JSON.parse(readFileSync(join(tmpHome, ".claude", "settings.json"), "utf8"));
    check(claudeSettings.theme === "dark", "install-global.mjs clobbered existing Claude settings keys");
    check(
      claudeSettings.hooks.SessionStart.some((g) => g.hooks.some((h) => h.command === "echo existing-claude-hook")),
      "install-global.mjs removed pre-existing Claude SessionStart hook"
    );
    check(
      claudeSettings.hooks.SessionStart.some((g) => g.hooks.some((h) => h.command.includes("sync.mjs"))),
      "install-global.mjs did not register Claude SessionStart auto-sync hook"
    );
    const cursorHooks = JSON.parse(readFileSync(join(tmpHome, ".cursor", "hooks.json"), "utf8"));
    check(cursorHooks.version === 1, "install-global.mjs did not preserve Cursor hooks.json version=1");
    check(
      cursorHooks.hooks.sessionStart.some((h) => h.command === "echo existing-cursor-hook"),
      "install-global.mjs removed pre-existing Cursor sessionStart hook"
    );
    check(
      cursorHooks.hooks.sessionStart.some((h) => h.command.includes("sync.mjs")),
      "install-global.mjs did not register Cursor sessionStart auto-sync hook"
    );
    const geminiSettings = JSON.parse(readFileSync(join(tmpHome, ".gemini", "settings.json"), "utf8"));
    check(
      geminiSettings.hooks.SessionStart.some((g) => g.hooks.some((h) => h.command.includes("sync.mjs"))),
      "install-global.mjs did not register Gemini SessionStart auto-sync hook"
    );
    check(existsSync(join(tmpHome, ".unreal-cloud-starter", "sync.mjs")), "install-global.mjs did not install sync.mjs");
    check(existsSync(join(tmpHome, ".unreal-cloud-starter", "state.json")), "install-global.mjs did not write state.json");

    // Verify CLAUDE_CONFIG_DIR override is respected
    const customClaude = join(tmpHome, ".claude-custom");
    const envCustom = { ...env, CLAUDE_CONFIG_DIR: customClaude };
    const outCustom = execFileSync(
      process.execPath,
      [join(ROOT, "scripts/install-global.mjs"), "--target", "claude", "--offline"],
      {
        env: envCustom,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      }
    );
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

    // Live auto-sync test against a local loopback manifest server (ETag 304, cooldown, SHA-256 tamper rejection, retired skill cleanup, offline fail-open)
    const sha256 = (s) => createHash("sha256").update(s, "utf8").digest("hex");
    let serverVersion = "2026-12-08.99+aabbccdd";
    let serverEtag = '"uc-test-v1"';
    let tamperHash = false;
    let requestCount = 0;

    // Seed a retired managed skill to prove sync cleans it up safely
    const retiredDir = join(tmpHome, ".claude", "skills", "old-retired-skill");
    mkdirSync(retiredDir, { recursive: true });
    writeFileSync(join(retiredDir, "SKILL.md"), "# Retired\n", "utf8");
    writeFileSync(join(retiredDir, ".unreal-cloud-managed"), '{"managedBy":"unreal-cloud-starter"}\n', "utf8");

    const server = createServer((req, res) => {
      requestCount++;
      if (req.headers["if-none-match"] === serverEtag && !tamperHash) {
        res.writeHead(304, { etag: serverEtag });
        res.end();
        return;
      }
      const wfSkill =
        "---\nname: unreal-cloud-workflow\ndescription: Updated workflow trigger\n---\n\n# Updated " +
        serverVersion +
        "\nCall `guide(topic: \"workflow\")` (`https://mcp.unrealcloud.ai/guides/workflow`).\n";
      const apSkill =
        "---\nname: asset-pipeline\ndescription: Updated asset trigger\n---\n\n# Updated Assets\nCall `guide(topic: \"assets\")` (`https://mcp.unrealcloud.ai/guides/assets`).\n";
      const agentsMd = `# AGENTS.md\n> Live MCP version: \`${serverVersion}\`\n`;
      const manifest = {
        schema_version: 1,
        version: serverVersion,
        guides_version: "2026-12-08.99",
        skills: [
          { name: "unreal-cloud-workflow", content: wfSkill, sha256: tamperHash ? "0".repeat(64) : sha256(wfSkill) },
          { name: "asset-pipeline", content: apSkill, sha256: sha256(apSkill) },
        ],
        retired_skills: ["old-retired-skill"],
        docs: {
          "AGENTS.md": { content: agentsMd, sha256: sha256(agentsMd) },
        },
      };
      res.writeHead(200, { "content-type": "application/json", etag: serverEtag });
      res.end(JSON.stringify(manifest));
    });
    await new Promise((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
    const port = server.address().port;
    const manifestUrl = `http://127.0.0.1:${port}/starter/manifest.json`;
    const syncEnv = {
      ...env,
      UNREAL_CLOUD_STARTER_MANIFEST_URL: manifestUrl,
      UNREAL_CLOUD_SYNC_INTERVAL_SEC: "600",
    };

    try {
      // 1st sync pulls v1, updates managed skills & AGENTS.md, preserves third-party asset-pipeline, removes retired managed skill
      await execFileAsync(process.execPath, [join(tmpHome, ".unreal-cloud-starter", "sync.mjs"), "--force"], {
        env: syncEnv,
      });
      check(
        readFileSync(join(tmpHome, ".claude", "skills", "unreal-cloud-workflow", "SKILL.md"), "utf8").includes(serverVersion),
        "sync.mjs did not update managed skill from live manifest"
      );
      check(
        readFileSync(join(tmpHome, ".unreal-cloud-starter", "AGENTS.md"), "utf8").includes(serverVersion),
        "sync.mjs did not update AGENTS.md from live manifest"
      );
      check(
        readFileSync(join(thirdPartyDir, "SKILL.md"), "utf8").includes("My Custom Third-Party Asset Pipeline Skill"),
        "sync.mjs overwrote unmanaged third-party skill"
      );
      check(!existsSync(retiredDir), "sync.mjs did not remove retired managed skill");

      // --auto --quiet inside cooldown window must throttle without hitting network
      const countBeforeThrottle = requestCount;
      const { stdout: quietOut } = await execFileAsync(
        process.execPath,
        [join(tmpHome, ".unreal-cloud-starter", "sync.mjs"), "--auto", "--quiet"],
        { env: syncEnv, encoding: "utf8" }
      );
      check(quietOut === "", "sync.mjs --auto --quiet emitted unexpected stdout");
      check(requestCount === countBeforeThrottle, "sync.mjs --auto ignored cooldown throttle");

      // With interval=0, --auto sends If-None-Match and receives 304 Not Modified cleanly
      const zeroIntervalEnv = { ...syncEnv, UNREAL_CLOUD_SYNC_INTERVAL_SEC: "0" };
      await execFileAsync(
        process.execPath,
        [join(tmpHome, ".unreal-cloud-starter", "sync.mjs"), "--auto", "--quiet"],
        { env: zeroIntervalEnv }
      );
      check(requestCount === countBeforeThrottle + 1, "sync.mjs did not send conditional GET after cooldown");

      // Server updates to v2 -> --auto picks it up immediately
      serverVersion = "2026-12-08.100+11223344";
      serverEtag = '"uc-test-v2"';
      await execFileAsync(
        process.execPath,
        [join(tmpHome, ".unreal-cloud-starter", "sync.mjs"), "--auto", "--quiet"],
        { env: zeroIntervalEnv }
      );
      check(
        readFileSync(join(tmpHome, ".claude", "skills", "unreal-cloud-workflow", "SKILL.md"), "utf8").includes(serverVersion),
        "sync.mjs --auto did not apply v2 manifest update"
      );

      // Tampered SHA-256 must fail loudly in manual mode without corrupting installed skill
      tamperHash = true;
      let tamperRejected = false;
      try {
        await execFileAsync(process.execPath, [join(tmpHome, ".unreal-cloud-starter", "sync.mjs"), "--force"], {
          env: syncEnv,
        });
      } catch {
        tamperRejected = true;
      }
      check(tamperRejected, "sync.mjs accepted a manifest with mismatched SHA-256");
      tamperHash = false;
    } finally {
      server.close();
    }

    // Offline --auto --quiet must fail open (exit 0, silent)
    const offlineAutoOut = execFileSync(
      process.execPath,
      [join(tmpHome, ".unreal-cloud-starter", "sync.mjs"), "--auto", "--quiet"],
      {
        env: { ...env, UNREAL_CLOUD_STARTER_MANIFEST_URL: "http://127.0.0.1:1/unreachable", UNREAL_CLOUD_SYNC_INTERVAL_SEC: "0" },
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      }
    );
    check(offlineAutoOut === "", "sync.mjs --auto --quiet did not stay silent when offline");

    // --remove must clean up managed skills, our SessionStart hooks, & guide dir while preserving unmanaged skill & user hooks
    const removeDryOut = execFileSync(
      process.execPath,
      [join(ROOT, "scripts/install-global.mjs"), "--remove", "--target", "all", "--dry-run"],
      {
        env,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      }
    );
    check(removeDryOut.includes("No files were removed"), "install-global.mjs --remove --dry-run did not confirm no files removed");
    check(existsSync(join(tmpHome, ".unreal-cloud-starter")), "install-global.mjs --remove --dry-run deleted files");

    // Seed a broken symlink inside skills dir to prove install-global.mjs --remove handles dangling links gracefully
    const brokenSymlink = join(tmpHome, ".claude", "skills", "broken-symlink-skill");
    symlinkSync(join(tmpHome, "nonexistent-symlink-target"), brokenSymlink);

    execFileSync(process.execPath, [join(ROOT, "scripts/install-global.mjs"), "--remove", "--target", "all"], {
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    rmSync(brokenSymlink, { force: true });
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
    const claudeAfterRemove = JSON.parse(readFileSync(join(tmpHome, ".claude", "settings.json"), "utf8"));
    check(claudeAfterRemove.theme === "dark", "install-global.mjs --remove lost existing Claude settings keys");
    check(
      claudeAfterRemove.hooks.SessionStart.some((g) => g.hooks.some((h) => h.command === "echo existing-claude-hook")),
      "install-global.mjs --remove deleted pre-existing user Claude hook"
    );
    check(
      !JSON.stringify(claudeAfterRemove).includes("sync.mjs"),
      "install-global.mjs --remove left Unreal Cloud hook in Claude settings.json"
    );
    const cursorAfterRemove = JSON.parse(readFileSync(join(tmpHome, ".cursor", "hooks.json"), "utf8"));
    check(
      cursorAfterRemove.hooks.sessionStart.some((h) => h.command === "echo existing-cursor-hook"),
      "install-global.mjs --remove deleted pre-existing user Cursor hook"
    );
    check(
      !JSON.stringify(cursorAfterRemove).includes("sync.mjs"),
      "install-global.mjs --remove left Unreal Cloud hook in Cursor hooks.json"
    );

    // --force explicitly overwrites unmanaged skill directories when requested (--no-auto-update skips hooks)
    execFileSync(
      process.execPath,
      [join(ROOT, "scripts/install-global.mjs"), "--target", "claude", "--offline", "--force", "--no-auto-update"],
      {
        env,
        stdio: ["ignore", "pipe", "pipe"],
      }
    );
    check(
      existsSync(join(thirdPartyDir, ".unreal-cloud-managed")),
      "install-global.mjs --force did not overwrite unmanaged skill when requested"
    );
    check(
      !readFileSync(join(tmpHome, ".claude", "settings.json"), "utf8").includes("sync.mjs"),
      "install-global.mjs --no-auto-update registered a SessionStart hook anyway"
    );
  } catch (err) {
    errors.push(`install-global.mjs / sync-global.mjs check failed: ${err.message}`);
  } finally {
    rmSync(tmpHome, { recursive: true, force: true });
  }
}

// 4. Verify trademark & non-affiliation notices, MCP config table, and bundled skill listing in README.md and README.ja.md
const PROJECT_MCP_CONFIGS = [".mcp.json", ".codex/config.toml", ".cursor/mcp.json", "opencode.json"];
for (const readme of ["README.md", "README.ja.md"]) {
  const txt = readFileSync(join(ROOT, readme), "utf8");
  for (const req of ["Epic Games, Inc.", "Godot Foundation", "Unity Technologies", "Roblox Corporation", "Blender Foundation", "NEIGHBOR", "OpenCode"]) {
    check(txt.includes(req), `${readme}: missing required notice/client term "${req}"`);
  }
  check(
    txt.includes("not affiliated with or endorsed by") || txt.includes("公式・提携サービスではありません"),
    `${readme}: missing non-affiliation statement`
  );
  for (const cfg of PROJECT_MCP_CONFIGS) {
    check(txt.includes(`| \`${cfg}\` |`), `${readme}: What's Included table missing project MCP config "${cfg}"`);
  }
  for (const skillName of bundledSkillNames) {
    check(txt.includes(`\`${skillName}\``), `${readme}: missing bundled skill "${skillName}"`);
  }
}

// 4b. Static guards on docs/PROMPTS.md and scripts/*.mjs
check(
  !readFileSync(join(ROOT, "docs/PROMPTS.md"), "utf8").includes("Enable Studio as MCP server"),
  'docs/PROMPTS.md: obsolete manual "Enable Studio as MCP server" instruction must not reappear'
);
const BANNED_URL_PATHNAME_RE = new RegExp("new\\s+URL\\([^)]*import\\.meta\\.url[^)]*\\)\\.pathname");
for (const entry of readdirSync(join(ROOT, "scripts"))) {
  if (!entry.endsWith(".mjs")) continue;
  const content = readFileSync(join(ROOT, "scripts", entry), "utf8");
  check(!BANNED_URL_PATHNAME_RE.test(content), `scripts/${entry}: use fileURLToPath(import.meta.url) instead of URL.pathname`);
}

// 5. Scan all tracked text files for accidental secrets, removed template refs, and hardcoded pricing
const FORBIDDEN_PATTERNS = [
  { name: "possible secret token", re: /\b(sk_live_|sk_test_|ghp_|gho_|github_pat_|AIza[0-9A-Za-z_-]{20,})\b/ },
  { name: "removed UE third-person template reference", re: /\b(Lvl_ThirdPerson|TP_ThirdPerson)\b|\/Game\/ThirdPerson/i },
  { name: "hardcoded price", re: /\$\d+(?:\.\d+)?\s*(?:\/hr|\/hour|\/min|per\s+hour|per\s+minute)\b/i },
  { name: "forbidden internal brand", re: /\bkumo(?:deck)?\b/i },
  { name: "stale local doc reference", re: /\b(AUTH_HEADLESS|CHOOSING_AN_ENGINE)\.md\b/ },
  { name: "claude mcp add missing -s user", re: /claude mcp add\s+--transport\s+http\s+unreal-cloud\b/ },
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
