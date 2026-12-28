#!/usr/bin/env node
// Copy the web-context templates into the root of a Next.js app, byte for byte.
// Never overwrites a file unless that exact target is passed to --overwrite.
//
//   node scaffold.mjs check [--root <dir>]
//   node scaffold.mjs write [--root <dir>] [--overwrite <target>]...
//   node scaffold.mjs budget [--root <dir>]     estimated tokens per context file
//
// Targets are paths relative to the root, with forward slashes: context/03-coding-rules.md

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const TEMPLATES = resolve(dirname(fileURLToPath(import.meta.url)), "../templates");

// Standard budget per context file, fixed text included. Tokens are estimated.
// The design system's fixed rules alone are close to the standard, so it has its own.
const BUDGET = 3000;
const BUDGETS = { "context/04-design-system.md": 4000, "context/05-schema.md": 5000 };
const CHARS_PER_TOKEN = 4;

// AGENTS.md and CLAUDE.md are stored as .tmpl so the agent tools do not load
// them as instructions while someone edits this skill.
const targetOf = (template) => template.replace(/\.tmpl$/, "");

function templates(dir = TEMPLATES) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? templates(path) : [relative(TEMPLATES, path).split(sep).join("/")];
  });
}

function parse(argv) {
  const [command, ...rest] = argv;
  const options = { command, root: process.cwd(), overwrite: new Set() };
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === "--root") options.root = resolve(rest[++i]);
    else if (rest[i] === "--overwrite") options.overwrite.add(rest[++i]);
    else throw new Error(`unknown option: ${rest[i]}`);
  }
  return options;
}

function plan(root) {
  return templates().map((template) => {
    const target = targetOf(template);
    return { target, template: join(TEMPLATES, template), exists: existsSync(join(root, target)) };
  });
}

const isDir = (path) => existsSync(path) && statSync(path).isDirectory();

function main() {
  const { command, root, overwrite } = parse(process.argv.slice(2));
  if (!["check", "write", "budget"].includes(command)) {
    console.error("usage: node scaffold.mjs check|write|budget [--root <dir>] [--overwrite <target>]...");
    process.exit(2);
  }

  if (!isDir(root)) {
    console.log(JSON.stringify({ root, error: "root is not a directory" }, null, 2));
    process.exit(1);
  }
  if (isDir(join(root, "api")) && isDir(join(root, "web"))) {
    console.log(JSON.stringify({ root, error: "monorepo root (api/ and web/): run inside web/, or pass --root web" }, null, 2));
    process.exit(1);
  }

  const files = plan(root);
  if (command === "check") {
    console.log(JSON.stringify({ root, files }, null, 2));
    return;
  }

  if (command === "budget") {
    const sizes = files
      .filter(({ target, exists }) => exists && target.startsWith("context/"))
      .map(({ target }) => {
        const text = readFileSync(join(root, target), "utf8").replace(/\r\n/g, "\n");
        const tokens = Math.ceil(text.length / CHARS_PER_TOKEN);
        const budget = BUDGETS[target] ?? BUDGET;
        return { target, tokens, budget, over: tokens > budget };
      });
    console.log(JSON.stringify({ root, files: sizes }, null, 2));
    return;
  }

  const unknown = [...overwrite].filter((target) => !files.some((file) => file.target === target));
  if (unknown.length) {
    console.log(JSON.stringify({ root, error: `--overwrite names no template target: ${unknown.join(", ")}` }, null, 2));
    process.exit(1);
  }

  const written = [];
  const overwritten = [];
  const skipped = [];
  for (const { target, template, exists } of files) {
    if (exists && !overwrite.has(target)) {
      skipped.push(target);
      continue;
    }
    mkdirSync(dirname(join(root, target)), { recursive: true });
    copyFileSync(template, join(root, target));
    (exists ? overwritten : written).push(target);
  }
  console.log(JSON.stringify({ root, written, overwritten, skipped }, null, 2));
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exit(2);
}
