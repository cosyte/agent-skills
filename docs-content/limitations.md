---
id: limitations
title: Limitations
sidebar_label: Limitations
description: "What the Cosyte skills do not do: they are checked for form, not truth, their examples are not run here, and they can lag a package release."
---

# Limitations

What the skills, taken together, do not do. Each package skill lists the limits and known defects
of its own package under "Limits and known defects".

## Accuracy

- **Checked for form, not for truth.** `scripts/check.mjs` checks names, versions, links and
  wording. A wrong signature, a capability the package does not have, or a missing known defect
  passes it. We trace every fact to the package's published README, type declarations and changelog
  at the version in `metadata.version`, or to the docs.cosyte.com page the README links, and that
  tracing is done by review. See [Testing and quality](./testing-and-quality.md).
- **Examples are not run here.** Each skill says where an example's expected output comes from: the
  package README, the package's own tests, or a run against the published package when we last
  brought the skill up to date. The examples on these pages are copied from the skills.

## Versions

- **A skill can lag a release.** Each skill is written against the version in its
  `metadata.version`. CI warns, on every pull request and weekly, when npm is ahead of our snapshot,
  and the skill is then brought up to date by hand. Until it is, it describes the older version. See
  [A skill seems out of date](./troubleshooting.md#a-skill-seems-out-of-date).

## Installation

- **Install paths are read, not run.** Every install method comes from the tool's own
  documentation. We have checked the file layout against it, but we have not yet run an install in
  each tool. See [Installation](./installation.md).
- **A skill installs no package.** The agent still runs the install line the skill gives it.

## Responsibility

- **No compliance claim.** The skills tell an agent to use synthetic data and to log codes rather
  than values. They do not secure what the agent builds: transport, storage, retention, access
  control and your own logs remain your responsibility.
- **An agent may still get it wrong.** A skill shapes what an agent writes; it does not check it.
  Review the code an agent writes from a skill as you would any other.
