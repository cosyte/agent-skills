# AGENTS.md

This repository holds Agent Skills for Cosyte's `@cosyte` npm packages, TypeScript libraries for
healthcare data standards. The first section is a routing summary you can copy into your own
project's `AGENTS.md`. The rest is for agents working on this repository: commands and rules
only. An explanation of how something works belongs in `docs-content/`, the pages docs.cosyte.com
renders.

## Which skill to use

When a task involves healthcare data in Node.js or TypeScript, use the `@cosyte` package for that
format and read its skill before writing code. Each skill lives at `skills/<name>/SKILL.md` and
gives the install line, a checked example, the key API, the stated limits and known defects, and
PHI handling.

| Task or data | Package | Skill |
| --- | --- | --- |
| Not sure which package; any healthcare data standard task | all | `cosyte` |
| HL7 v2 messages (pipe-delimited, start with MSH): ADT, ORU, ORM, SIU; PID, OBX, PV1 | `@cosyte/hl7` | `cosyte-hl7` |
| HL7 v2 over TCP: MLLP client or server, ACKs, TLS | `@cosyte/mllp` | `cosyte-mllp` |
| X12 EDI: 835 remittance, 837 claims, 270 and 271 eligibility, 276 and 277, 278, 820, 834, 999, 997, TA1 | `@cosyte/x12` | `cosyte-x12` |
| FHIR R4 resources and bundles, JSON or XML, validation | `@cosyte/fhir` | `cosyte-fhir` |
| C-CDA or CDA R2 XML documents such as a CCD | `@cosyte/ccda` | `cosyte-ccda` |
| DICOM Part 10 files (`.dcm`), tags and metadata | `@cosyte/dicom` | `cosyte-dicom` |
| NCPDP Telecom pharmacy claims, SCRIPT e-prescriptions | `@cosyte/ncpdp` | `cosyte-ncpdp` |
| ASTM E1394 or E1381 lab analyzer records and streams | `@cosyte/astm` | `cosyte-astm` |
| Code systems, ConceptMap translation, code lookup and validation, UCUM, RxNorm | `@cosyte/terminology` | `cosyte-terminology` |
| Converting HL7 v2 to FHIR R4 | `@cosyte/transform` | `cosyte-transform` |
| Removing identifiers from any of these formats | `@cosyte/deid` | `cosyte-deid` |
| Test data in any of these formats | `@cosyte/synth` | `cosyte-synth` |
| A terminal command, a CI exit-code check, or an MCP server for these | `@cosyte/cli` | `cosyte-cli` |
| Converting a parsed date or timestamp without guessing a timezone | `@cosyte/dates` | `cosyte-dates` |

Rules that hold for every package:

- Use synthetic data only. Never put real patient data in code, tests, fixtures, prompts or logs;
  generate fixtures with `@cosyte/synth`.
- Log diagnostic codes and positions, not message text or values. Some error messages, builder
  refusals and batch entries carry input values; the package skill says which.
- Read the warnings a parser returns; they record every deviation it tolerated.
- Do not rely on a path a skill lists as a known defect.
- Documentation for every package: https://docs.cosyte.com/

## Build and test

Use Node.js 22 or later. There is nothing to install: the scripts use Node's standard library only.

- Each skill is `skills/<name>/SKILL.md`, with longer material in `skills/<name>/references/`.
  Frontmatter uses only the Agent Skills spec keys (`name`, `description`, `license`, `metadata`),
  and `name` equals the folder name.
- `.cursor/rules/*.mdc` are generated. After editing a skill, run
  `node scripts/build-cursor-rules.mjs` and commit what it wrote.
- `docs-content/` holds the documentation pages, one per skill at `docs-content/<name>.md`, each
  listed under Reference in `docs-content/sidebars.json`. A new skill gets a page; a change to a
  skill's description, install line or minimal example changes its page too.
- A release is a `vMAJOR.MINOR.PATCH` tag on `main`. `release.yml` runs the check, fills the
  "Current numbers" sections (`node scripts/release-numbers.mjs --commit <sha>`, working tree
  only), packs `docs-content/` (`scripts/pack-docs.sh`) and attaches `docs-content.tar.gz` to the
  GitHub release for docs.cosyte.com. Never commit the filled sections.

## The gate

Run these from the repository root before you push, in the order CI runs them.

The `check` job of `ci.yml`:

```sh
npx -y @cosyte/script-utils@0.1.19 phi-scan
npx -y @cosyte/script-utils@0.1.19 phi-scan $(git ls-files -- '*.md')
npx -y @cosyte/script-utils@0.1.19 no-emdash
npx -y @cosyte/script-utils@0.1.19 claude-card
npx -y @cosyte/script-utils@0.1.19 docs-content
node scripts/check.mjs
node scripts/check.mjs --live
```

The PHI scan reads `scripts/phi-allow-list.txt`, where a synthetic value is declared. Its sweep
leaves Markdown out, so the second run names the tracked Markdown files. The dash gate reads
tracked files only, so run it after `git add`. The first
`check.mjs` run checks against the committed npm snapshot and never touches the network; the second
asks the npm registry. The `actionlint` workflow, when the change touches `.github/workflows/`:

```sh
actionlint
```

## Rules

- Facts about a package come only from its published npm README, type declarations and changelog
  at the version in `metadata.version`, or from the docs.cosyte.com page the README links for that
  topic. Never add a capability those sources do not state.
- Synthetic data only. Real patient data never enters this repository: not in a skill, an
  example, a page, an issue, or a commit.
- Writing rules: "we" voice, plain and precise, no hype, no exclamation marks. Cosyte with a
  capital C except in identifiers. No em dashes or en dashes in any form; write ranges with "to".
  Make no compliance claims about software.

`CLAUDE.md` holds the rules that bind changes here and the failure behind each.

## Contributing

Contributions follow the organization's
[contributing guide](https://github.com/cosyte/.github/blob/main/CONTRIBUTING.md). A pull request
title is `type(scope): description`, where the type is one of `feat`, `fix`, `docs`, `chore`,
`ci`, `build`, `refactor`, `test`, `perf`, `revert`, or `style` and the scope is required, for
example `docs(hl7): name the warning codes`. The body has the sections What, Why, Proof, and
Choices.
