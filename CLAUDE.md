# cosyte/agent-skills

Our Agent Skills for the `@cosyte` packages: one skill per library plus the `cosyte` router, a
Claude plugin manifest, and Cursor rules generated from the skills. AGENTS.md, imported here, holds
the build, the gate, and the data rule. This card adds the hazard and the rules that bind here.

@AGENTS.md

## Gate

The gate is under `## The gate` in AGENTS.md, in the order CI runs it. After editing a skill, the
generated Cursor rules must be rebuilt first, or the check fails on them.

## Hazard: an agent acts on what a skill says

A skill is read by an agent writing code for healthcare data. A capability the package does not
have, a wrong signature, or a missing known defect becomes code that mishandles a patient record,
and `check.mjs` still passes: it checks names, versions, links, and wording, not whether a claim is
true. Trace every package fact to its npm README, type declarations and changelog at
`metadata.version`, or to the docs.cosyte.com page the README links for that topic.

## Rules

- Workflows call cosyte/.github at the one published `workflows-*` reference, never `@main`, and
  pin every action by full SHA with its version comment (#1).
- The scripts use Node's standard library only, so there is no package.json and Dependabot
  watches Actions alone. The shared gates run through npx at one exact version (2026-11-07).
