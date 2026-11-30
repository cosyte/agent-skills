---
name: cosyte
description: "Routes healthcare data tasks in Node.js and TypeScript to the right MIT-licensed @cosyte package and its skill. Use when the user asks to parse, read, validate, build, convert, de-identify or generate test data for a healthcare data standard and has not named a package: HL7 v2 messages (MSH, PID, OBX, ADT, ORU), MLLP connections, X12 EDI (835, 837, 270, 271), FHIR R4 resources and bundles, C-CDA or CCD documents, DICOM files, NCPDP pharmacy claims or e-prescriptions, ASTM lab analyzer records, code systems and ConceptMaps, HL7 v2 to FHIR conversion, de-identification, synthetic fixtures, or a command line or MCP server for these. Also use when the user mentions Cosyte or any @cosyte package. Load the package skill it names before writing code."
license: MIT
metadata:
  package: "@cosyte/*"
  docs: "https://docs.cosyte.com/"
---

# Cosyte packages: which one to use

We publish TypeScript libraries for healthcare data standards on npm under the `@cosyte` scope,
all MIT-licensed, for Node.js 22 or later. Each has its own skill in this collection. Pick the
package by the data in front of you, then load that skill before writing code: each skill carries
the install line, a checked example, the key API names, the package's stated limits and known
defects, and its PHI guidance.

## Route by data or task

| The data or task | Package | Skill |
| --- | --- | --- |
| HL7 v2 message text (pipe-delimited, starts with MSH; ADT, ORU, ORM, SIU; segments like PID, OBX) | `@cosyte/hl7` | cosyte-hl7 |
| Sending or receiving HL7 v2 over TCP with MLLP framing, ACKs, TLS | `@cosyte/mllp` | cosyte-mllp |
| X12 EDI (`ISA*...~`): 835, 837P/I/D, 270, 271, 276, 277, 278, 820, 834, 999, 997, TA1 | `@cosyte/x12` | cosyte-x12 |
| FHIR R4 JSON or XML resources and bundles, FHIR validation | `@cosyte/fhir` | cosyte-fhir |
| C-CDA or CDA R2 XML documents (CCD, discharge summary, referral note) | `@cosyte/ccda` | cosyte-ccda |
| DICOM Part 10 files (`.dcm`), tags, metadata, pixel data fragments | `@cosyte/dicom` | cosyte-dicom |
| NCPDP Telecom pharmacy claims or SCRIPT e-prescriptions (NewRx) | `@cosyte/ncpdp` | cosyte-ncpdp |
| ASTM E1394 or E1381 lab analyzer records and framed byte streams | `@cosyte/astm` | cosyte-astm |
| Code systems, ConceptMap `$translate`, `$lookup`, `$validate-code`, UCUM units, RxNorm | `@cosyte/terminology` | cosyte-terminology |
| Converting HL7 v2 messages to FHIR R4 | `@cosyte/transform` | cosyte-transform |
| Removing identifiers from any of the formats above | `@cosyte/deid` | cosyte-deid |
| Generating synthetic test fixtures in any of the formats above | `@cosyte/synth` | cosyte-synth |
| Doing any of this from a terminal, in CI by exit code, or through an MCP server | `@cosyte/cli` | cosyte-cli |
| Converting a parsed date or timestamp to ISO 8601, Temporal or an instant | `@cosyte/dates` | cosyte-dates |

Common combinations:

- Receive HL7 v2 over the network and read it: cosyte-mllp, then cosyte-hl7.
- HL7 v2 to FHIR: cosyte-transform (it builds on the hl7 and fhir models), then cosyte-fhir to
  validate or serialize the result.
- Tests for any parser: cosyte-synth for the input, never real patient data.
- Sharing data outside its origin: cosyte-deid, then review what it reports.

## How the parsers behave

These points are stated across the parser READMEs, type declarations and documentation pages; the
package skill has the specifics.

- The parsers are lenient on parse: a tolerated deviation becomes a warning with a stable code
  rather than an exception. Read the warnings; do not ignore them. Since the 0.2.0 releases every
  code carries its library's prefix (`HL7_`, `X12_`, `FHIR_`, `CCDA_`, `DICOM_`, `NCPDP_`,
  `ASTM_`). Each parser's `strict` option and what it throws are in its skill.
- Dates are not JavaScript `Date` objects, and no timezone is ever assumed. The parsers hand back
  date parts; `@cosyte/dates` converts them (`toISO`, `toTemporal`, `toInstant`, which needs a
  stated offset or zone). In 0.2.0 `@cosyte/hl7`, `x12`, `ncpdp` and `astm` deprecate their own
  `toISO` and `toDate`; `ccda` and `dicom` still export `toObject`, `toISO` and `toDate`. When
  importing two parsers in one file, alias the names or namespace-import.
- Do not promise a byte-identical round trip (parse, then serialize) unless the package skill says
  the package gives one. The `ncpdp`, `astm`, `dicom` and `ccda` serializers write a parsed message
  back as it was read by default; `@cosyte/x12` does so only with `byteExact`.

## PHI rules that apply to every package

- Use synthetic data only in code, tests, fixtures, examples and prompts. `@cosyte/synth` exists
  for this. Never paste real patient data into a prompt, fixture, log or issue.
- Log diagnostic codes and positions, not messages that may quote input. Since 0.2.0 the parse
  errors of `@cosyte/hl7`, `@cosyte/x12` and `@cosyte/dicom` carry no input (their deprecated
  `snippet` is always empty), but `@cosyte/x12` builder refusals name the values you passed and a
  batch entry's `raw` is the whole message; each skill says what is safe to log.
- Do not describe these libraries, or what they output, as compliant with any regulation. The
  READMEs leave transport, storage, retention, access control and your own log lines to the
  application.

## Install

```bash
npm install --save-exact @cosyte/hl7
```

Swap in the package you need. `pnpm add` and `yarn add` work the same way. Pin the exact version:
below 1.0 every release is a patch, and a patch can carry a breaking change, so read the changelog
before you move it.

## Docs

- All packages: https://docs.cosyte.com/
- Source: https://github.com/cosyte
- npm scope: https://www.npmjs.com/org/cosyte
