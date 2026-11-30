#!/usr/bin/env node
// Fills the "## Current numbers" section of the two quality pages, for the release being built.
// No dependencies; Node 22 or later.
//
//   node scripts/release-numbers.mjs --commit SHA
//
// The release workflow runs this, then scripts/pack-docs.sh, so the numbers reach
// docs-content.tar.gz and are never committed: in the repository each section holds only the
// placeholder. It changes only the working tree.
//
// testing-and-quality.md gets what `node scripts/check.mjs` reports on the commit: the skills,
// Cursor rules, text files and packages it read. It runs the check itself and stops if the check
// fails, so a page never reports a run that did not pass. performance.md gets the size of every
// skill: the characters of its description and the lines and bytes of its SKILL.md.

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, skillNames } from "./build-cursor-rules.mjs";

/** The heading of the section each quality page's numbers go in. */
export const HEADING = "## Current numbers";

/**
 * Replace the body of a page's "Current numbers" section, up to the next heading of level one or
 * two.
 *
 * @param {string} text The page.
 * @param {string} body The new section body.
 * @returns {string} The page with the section replaced.
 */
export function replaceSection(text, body) {
  const marker = `\n${HEADING}\n`;
  const at = text.indexOf(marker);
  if (at === -1) throw new Error(`the page has no '${HEADING}' section`);
  const start = at + marker.length;
  const next = /^#{1,2} /m.exec(text.slice(start));
  const rest = next === null ? "" : text.slice(start + next.index);
  return `${text.slice(0, start)}\n${body.replace(/\n+$/, "")}\n${rest === "" ? "" : `\n${rest}`}`;
}

/**
 * The counts `scripts/check.mjs` prints, from its output.
 *
 * @param {string} log The check's standard output.
 * @returns {{ skills: number, rules: number, files: number, packages: number }} The counts.
 */
export function readCheck(log) {
  const pick = (re, what) => {
    const match = re.exec(log);
    if (match === null) throw new Error(`the check's output has no ${what} line`);
    return Number(match[1]);
  };
  if (!/^all checks passed$/m.test(log)) throw new Error("the check did not pass");
  return {
    skills: pick(/^skills found: (\d+) of \d+ expected/m, "skills"),
    rules: pick(/^cursor rules checked: (\d+)$/m, "Cursor rules"),
    files: pick(/^text files scanned for claims: (\d+)$/m, "text files"),
    packages: pick(/^@cosyte packages named: (\d+) /m, "packages"),
  };
}

/**
 * The size of one skill: its description's characters and its SKILL.md's lines and bytes.
 *
 * @param {string} text The SKILL.md.
 * @returns {{ description: number, lines: number, bytes: number }} The size.
 */
export function skillSize(text) {
  const match = /^description: "(.*)"$/m.exec(text);
  if (match === null) throw new Error("the skill has no quoted description");
  return {
    description: match[1].replace(/\\(["\\])/g, "$1").length,
    lines: text.split("\n").length - (text.endsWith("\n") ? 1 : 0),
    bytes: Buffer.byteLength(text, "utf8"),
  };
}

/** A count as the style guide writes numbers: with a comma between thousands. */
const n = (value) => value.toLocaleString("en-US");

function testingBody(counts, commit, node) {
  return [
    `Measured on commit \`${commit}\` with Node.js ${node},`,
    "by `node scripts/check.mjs`, which passed:",
    "",
    "| What the check read | Count |",
    "| --- | --- |",
    `| Skills, each with frontmatter the Agent Skills specification accepts | ${counts.skills} |`,
    `| Cursor rules, each equal to the one built from its skill | ${counts.rules} |`,
    `| Text files scanned for a compliance claim | ${counts.files} |`,
    `| \`@cosyte\` packages named and found in the npm snapshot | ${counts.packages} |`,
  ].join("\n");
}

function performanceBody(sizes, commit) {
  const rows = sizes.map(
    (s) => `| \`${s.name}\` | ${n(s.description)} | ${n(s.lines)} | ${n(s.bytes)} |`,
  );
  const total = (key) => n(sizes.reduce((sum, s) => sum + s[key], 0));
  return [
    `Measured on commit \`${commit}\`.`,
    "The description is what an agent reads before any skill loads; the SKILL.md is what it reads",
    "when the skill applies.",
    "",
    "| Skill | Description (characters) | SKILL.md (lines) | SKILL.md (bytes) |",
    "| --- | --- | --- | --- |",
    ...rows,
    `| All ${sizes.length} | ${total("description")} | ${total("lines")} | ${total("bytes")} |`,
  ].join("\n");
}

function main(argv) {
  const at = argv.indexOf("--commit");
  const commit = at === -1 ? undefined : argv[at + 1];
  if (commit === undefined || !/^[0-9a-f]{7,40}$/.test(commit)) {
    throw new Error("usage: node scripts/release-numbers.mjs --commit SHA");
  }
  const log = execFileSync(process.execPath, [join(ROOT, "scripts", "check.mjs")], {
    cwd: ROOT,
    encoding: "utf8",
  });
  const counts = readCheck(log);
  const sizes = skillNames().map((name) => ({
    name,
    ...skillSize(readFileSync(join(ROOT, "skills", name, "SKILL.md"), "utf8")),
  }));
  const pages = [
    ["testing-and-quality.md", testingBody(counts, commit, process.versions.node)],
    ["performance.md", performanceBody(sizes, commit)],
  ];
  for (const [page, body] of pages) {
    const path = join(ROOT, "docs-content", page);
    writeFileSync(path, replaceSection(readFileSync(path, "utf8"), body));
    console.log(`filled the current numbers of docs-content/${page}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    console.error(`release-numbers: ${err.message}`);
    process.exit(1);
  }
}
