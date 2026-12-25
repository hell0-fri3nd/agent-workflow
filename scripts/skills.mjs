#!/usr/bin/env node
// Validate every skill in .agents/skills against the Agent Skills spec
// (https://agentskills.io/specification). Some tools, Copilot in VS Code for
// example, silently skip a skill that breaks these rules.
//
//   node scripts/skills.mjs validate

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SKILLS_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "../.agents/skills");

// 1-64 chars, lowercase/digits/hyphens, no leading, trailing or double hyphen.
const NAME_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// Progressive-disclosure budgets. Metadata loads every session for every
// skill; the body loads only when the skill triggers; bundled files
// (references/, scripts/, assets/) cost nothing until the body points to them.
const METADATA_MAX_TOKENS = 100;
const BODY_MAX_TOKENS = 5000;
const BODY_MAX_LINES = 500;

// Rough estimate: ~4 characters per token for English prose.
const tokens = (text) => Math.ceil(text.length / 4);

// monorepo-context keeps full copies of these, numbered from 01; a rule changed in
// one place only would leave the skills disagreeing.
const SAME = [
  ["api-context/templates/context/03-coding-rules.md", "monorepo-context/templates/api/context/02-coding-rules.md"],
  ["web-context/templates/context/04-design-system.md", "monorepo-context/templates/web/context/03-design-system.md"],
];

function frontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const fields = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z-]+):\s*(.*)$/);
    if (kv) fields[kv[1]] = kv[2].trim();
  }
  return fields;
}

function validate() {
  let errors = 0;
  const fail = (skill, msg) => {
    console.error(`  ✗ ${skill}: ${msg}`);
    errors++;
  };
  const skills = readdirSync(SKILLS_DIR, { withFileTypes: true }).filter((d) => d.isDirectory());
  for (const { name: skill } of skills) {
    const before = errors;
    const file = join(SKILLS_DIR, skill, "SKILL.md");
    if (!existsSync(file)) { fail(skill, "missing SKILL.md"); continue; }
    const text = readFileSync(file, "utf8");
    const fm = frontmatter(text);
    if (!fm) { fail(skill, "missing --- frontmatter ---"); continue; }
    if (!fm.name) fail(skill, "missing name");
    else {
      if (fm.name !== skill) fail(skill, `name "${fm.name}" must match folder "${skill}"`);
      if (fm.name.length > 64 || !NAME_RE.test(fm.name)) fail(skill, "name must be 1-64 chars of a-z, 0-9 and single hyphens");
    }
    if (!fm.description) fail(skill, "missing description");
    else if (fm.description.length > 1024) fail(skill, `description is ${fm.description.length} chars (max 1024)`);

    const meta = tokens(`${fm.name ?? ""} ${fm.description ?? ""}`);
    if (meta > METADATA_MAX_TOKENS) fail(skill, `name + description is ~${meta} tokens (max ~${METADATA_MAX_TOKENS})`);
    const body = text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
    const bodyTokens = tokens(body);
    const bodyLines = body.split(/\r?\n/).length;
    if (bodyTokens > BODY_MAX_TOKENS) fail(skill, `SKILL.md body is ~${bodyTokens} tokens (max ~${BODY_MAX_TOKENS}); move detail into references/`);
    if (bodyLines > BODY_MAX_LINES) fail(skill, `SKILL.md body is ${bodyLines} lines (max ${BODY_MAX_LINES}); move detail into references/`);

    // A dry run against an empty folder: the scaffold starts and finds its templates.
    const scaffold = join(SKILLS_DIR, skill, "scripts/scaffold.mjs");
    if (existsSync(scaffold)) {
      const root = mkdtempSync(join(tmpdir(), "skills-"));
      const run = spawnSync(process.execPath, [scaffold, "check", "--root", root], { encoding: "utf8" });
      rmSync(root, { recursive: true });
      if (run.status !== 0) fail(skill, `scaffold check failed: ${(run.stderr || run.stdout).trim()}`);
    }

    if (errors === before) console.log(`  ✓ ${skill}  (metadata ~${meta} tok, body ~${bodyTokens} tok / ${bodyLines} lines)`);
  }
  // File numbers differ between the skills: 03-coding-rules, "(03 §10)", "# 04 — ".
  const normalized = (path) =>
    readFileSync(join(SKILLS_DIR, path), "utf8")
      .replace(/\r\n/g, "\n")
      .replace(/\b0\d(?=-[a-z]| §| — )/g, "NN");
  for (const [source, copy] of SAME) {
    if (normalized(source) !== normalized(copy)) fail(copy, `differs from ${source}; make the same change in both`);
  }
  return errors;
}

if (process.argv[2] === "validate") {
  process.exit(validate() ? 1 : 0);
} else {
  console.error("usage: node scripts/skills.mjs validate");
  process.exit(2);
}
