---
id: testing-and-quality
title: Testing and quality
sidebar_label: Testing and quality
description: "What the repository check proves about the Cosyte skills on every pull request, what it cannot prove, and how we keep the facts true."
---

# Testing and quality

The skills are text, not code, so we test them differently from the libraries: there are no unit
tests, coverage or mutation runs here. What we check is that every skill is well formed, names
packages that exist at the versions it claims, links to files that exist, and follows our writing
rules.

## What the check covers

`node scripts/check.mjs` runs in CI on every pull request, on every push to `main`, and weekly. It
uses Node's standard library only. It checks that:

- every `SKILL.md` has front matter the Agent Skills specification accepts: a `name` that matches
  its folder and follows the length and character rules, a `description` of at most 1,024
  characters that says when to use the skill, no key outside the specification's six, and a body
  under 500 lines;
- the repository holds exactly the expected 15 skills and 15 Cursor rules, and each rule matches
  the one generated from its skill;
- every `@cosyte` package named in any file exists in the committed npm snapshot, and each skill's
  `metadata.version` is that package's latest version there;
- no file claims that software is compliant with HIPAA;
- every relative link in a Markdown file resolves, and the Claude plugin manifests parse.

A second CI step, `node scripts/check.mjs --live`, asks the npm registry about every package
named. It fails when one does not exist, and warns when a package has released past the snapshot,
which is our cue to review its skill (see [Change a skill after a package release](./change-a-skill.md)).
The check fails when it scanned too few files, so a run that read nothing cannot pass.

Before it, the same CI job runs the shared PHI scan from `@cosyte/script-utils`, through npx at one
exact version. It reports an SSN shape or an email address that `scripts/phi-allow-list.txt` does
not declare synthetic, naming the file and the rule, never the value. Its sweep of the repository
leaves Markdown out, so a second run names every tracked Markdown file, which is every skill and
every page. The same job then runs the shared dash gate, which fails on an em dash or an en dash
in any spelling in a tracked file or its name, the `CLAUDE.md` card check, and the docs-content
check, which holds these pages to the shape docs.cosyte.com renders: the sidebar, each page's front
matter, the required pages, and what each page's kind asks of it.

Beside it, CI runs `actionlint` on the workflows and CodeQL, and a pull request title must follow
Conventional Commits. A separate job scans a pull request's title, body and commit messages for an
em or en dash; it is not a required check, since a Dependabot body quotes upstream release notes.

## What it cannot catch

The check reads names, versions, links and wording. It cannot tell whether a claim in a skill is
true: a wrong signature, a capability the package does not have, or a missing known defect all
pass. We guard against that by review: every fact in a skill is traced to the package's published
README, type declarations and changelog at the version the skill names, or to the docs.cosyte.com
page the README links. [How agents use the skills](./how-agents-use-skills.md) says why.

It also does not run the examples. Each skill says where an example's expected output comes from:
the package README, where the package's own tests run it, or a run of that snippet against the
published package when we last brought the skill up to date. The examples on these pages are copied
from the skills and are not run here either.

It does not check that each skill has a page in this documentation.

## Data

Every example uses synthetic data: invented names, record numbers and identifiers, telephone
numbers in the 555 range. Real patient data never enters this repository.

## Current numbers

The numbers for this section are measured on `main` at each release and filled in when the release
is built. They are never typed by hand.
