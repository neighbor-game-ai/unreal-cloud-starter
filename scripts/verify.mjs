#!/usr/bin/env node
import { readdirSync, readFileSync, statSync } from "node:fs";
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
    "docs/CHOOSING_AN_ENGINE.md",
    "docs/GAME.md",
    "docs/TASKS.md",
    "docs/PROMPTS.md",
    "docs/ECOSYSTEM.md",
    ".github/workflows/verify.yml",
  ]) {
    try {
      const s = statSync(join(ROOT, doc));
      check(s.isFile() && s.size > 0, `${doc}: must be a non-empty file`);
    } catch {
      errors.push(`${doc}: missing required file`);
    }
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

// 5. Scan all tracked text files for accidental secrets
const SECRET_PATTERNS = [
  { name: "possible secret token", re: /\b(sk_live_|sk_test_|ghp_|gho_|github_pat_|AIza[0-9A-Za-z_-]{20,})\b/ },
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
  for (const { name, re } of SECRET_PATTERNS) {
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
