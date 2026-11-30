---
name: cosyte-synth
description: "Generate seeded, reproducible synthetic healthcare test fixtures in TypeScript with @cosyte/synth: HL7 v2 (ADT, ORU, ORM, SIU, VXU, MDM, DFT, OML, ACK), FHIR R4 and US Core resources and Bundles, C-CDA R2.1 (CCD, Referral Note), X12 005010 (837P, 837I, 837D, 835, 271), NCPDP SCRIPT and Telecom (NewRx, RxRenewal, RxChange, B1, B2, B3) and ASTM lab messages, each built through the matching Cosyte parser's own builder from synthetic-only identifiers. Use when a developer or agent needs test data, a fixture, a sample message, a fake patient or a reproducible corpus, wants a vendor-quirk fixture that triggers one known parser warning, or wants to co-validate de-identification with @cosyte/deid. Reach for it instead of real patient data, every time. To parse or build a specific format use its own skill, such as cosyte-hl7 or cosyte-x12; to de-identify real data use cosyte-deid."
license: MIT
metadata:
  package: "@cosyte/synth"
  version: "0.1.16"
  docs: "https://docs.cosyte.com/synth/intro"
---

# @cosyte/synth

A deterministic, seedable synthetic healthcare-fixture generator for Node.js and TypeScript. It is
a consumer of the Cosyte parsers, not a parser: each artifact is built through that parser's own
builder or serializer, and every identifier, name, date, phone and address is drawn from a
synthetic source. It is a format and conformance generator, not a clinical simulator.

**Whenever you need test data for healthcare code, use this package.** Do not use, copy, ask for
or reconstruct real patient data for a fixture, a test, an example or a prompt.

## When to use it

- "Generate a test HL7 message", "I need a sample ADT or ORU", a fixture for a parser test, an
  acknowledgment for a message, or an animal patient for a veterinary feed.
- "Make a fake patient", a FHIR Patient or Bundle, a fixture by US Core 6.1.0 profile name.
- "A sample 837, 835 or 271", "a sample NCPDP claim or NewRx", "an ASTM result" or framed bytes.
- A reproducible corpus from one seed for golden files or snapshot tests.
- A vendor-quirk fixture that should raise exactly one known parser warning (HL7 v2, C-CDA, ASTM).
- Proving a de-identification step removes planted PHI: the `@cosyte/deid` pairing loop.
- One synthetic value: SSN, NPI, DEA number, phone, email, IP address, name or address.

Use another skill when you parse or build a message from your own data (cosyte-hl7, cosyte-fhir,
cosyte-ccda, cosyte-x12, cosyte-ncpdp, cosyte-astm), de-identify data that is not synth's own
output (cosyte-deid), or are unsure which Cosyte package fits (cosyte).

## Install

```bash
npm install --save-exact @cosyte/synth @cosyte/hl7 @cosyte/fhir @cosyte/ccda @cosyte/x12 @cosyte/ncpdp @cosyte/astm @cosyte/deid
```

- Pin the exact version: the README says a breaking change can ship in a patch release below 1.0,
  so read the changelog before you move the pin.
- The parsers and `@cosyte/deid` are optional peer dependencies, each needed only for its subpath:
  `@cosyte/synth/hl7`, `/fhir`, `/ccda`, `/x12`, `/ncpdp`, `/astm`, and `/deid` (which needs
  `@cosyte/deid` plus the parsers for the formats it pairs). Install only what you generate. Each
  peer range accepts the 0.1 and the 0.2 line: `@cosyte/hl7` and `@cosyte/fhir`
  `^0.1.8 || ^0.2.0`, `@cosyte/ccda`, `@cosyte/ncpdp` and `@cosyte/astm` `^0.1.6 || ^0.2.0`,
  `@cosyte/x12` `^0.1.10 || ^0.2.0`, `@cosyte/deid` `^0.1.5 || ^0.2.0`.
- Importing a subpath does not load its parser: the parser loads on the first call that needs it,
  through `require`. A missing parser throws `SynthError` with `SYNTH_PEER_NOT_INSTALLED`, naming
  the package to install. If you bundle code that uses synth, mark `@cosyte/synth` and the
  `@cosyte/*` parsers external and install them beside the bundle.
- Node.js `>=22.12.0`. The core (`@cosyte/synth`: seeded PRNG and synthetic-value providers) has
  zero third-party runtime dependencies. Dual ESM and CJS.

## Minimal example

```ts
import { generateAdt, generateOru, generateHl7, hl7Corpus, roundTrip } from "@cosyte/synth/hl7";

// The same seed gives the same bytes on the same versions of @cosyte/synth and the parser.
const adt = generateAdt({ seed: 12345, trigger: "A01" });
const oru = generateOru({ seed: 12345 });

// Spec-clean by construction: it round-trips through @cosyte/hl7 with zero warnings.
console.log(roundTrip(adt).specClean); // true
console.log(roundTrip(oru).specClean); // true

// Or generate a reproducible mixed corpus across every family:
const corpus = hl7Corpus({ seed: 42, count: 7 }); // one of each family, cycled
console.log(corpus.artifacts.every((a) => a.warnings.length === 0)); // true, all spec-clean

// Dispatch by kind when the message type is data:
console.log(roundTrip(generateHl7("VXU^V04", 12345)).content.startsWith("MSH|")); // true, it opens with an MSH segment
```

What the README promises, and only that:

- **Seeds.** The same seed yields byte-identical output on the same versions of `@cosyte/synth` and
  the parser. A hand-rolled seeded PRNG (`sfc32` seeded through `splitmix32`) drives every draw and
  `Math.random` is lint-banned. A synth or parser release can change the bytes: since 0.1.7 the
  271 EB-08, the Telecom 442-E7 and the ASTM header sender are written differently, and since 0.1.8
  every HL7 v2 message declares MSH-11 `T` (test), so regenerate golden files after an upgrade.
  Generated artifacts and `Corpus` results are deep-frozen.
- **Spec-clean.** Built through the parser's own builder or serializer and fed back into that
  parser, it re-parses with zero warnings. `roundTrip(...).specClean` is `true` only for zero
  warnings and a byte-identical re-serialize. For FHIR it means validating under
  `validateResource` and conforming to the real US Core 6.1.0 profiles you supply (none bundled).
  This is the Cosyte parser's own judgment, not an independent check against each standard, so a
  value at the wrong scale or position can still pass.
- **Vendor quirks.** A quirk deviates the message structure so it round-trips to exactly one
  intended, stable warning code, and where a built-in public parser profile claims the deviation,
  it round-trips cleanly under it. A quirk changes shape, never provenance: no real-looking value.
- **The deid pairing loop.** Generates an artifact, plants synthetic PHI sentinels at the patient
  loci, de-identifies it through `@cosyte/deid`, and fails if any sentinel survives or a clinical
  value was scrubbed. It proves the pair works on synth's own output and is not an independent
  audit of `@cosyte/deid` against real-world data.

## Key API

- Core (`@cosyte/synth`): `createRng(seed)`, `safe` (`ssn`, `npi`, `dea`, `phone`, `email`,
  `ipv4`, `ipv6`, `uuid`, `name`, `address`, `identifier`, `dateYmd`), checks `isSyntheticSsn`,
  `isItinFormatted`, `isSyntheticNpi`, `isSyntheticDea`, `isSyntheticPhone`, `isSyntheticEmail`,
  `isSyntheticIp`, and `SynthError` with `SYNTH_FATAL_CODES`.
- `/hl7`: `generateAdt` (triggers including `A01`, `A02`, `A03`, `A11`, `A13`, `A28`, `A31`),
  `generateOru`, `generateOrm`, `generateSiu`, `generateVxu`, `generateMdm`, `generateDft`,
  `generateOml`, `generateAck` (answers any message with `AA`, `AE` or `AR`),
  `generateHl7(kind, seed)` over `HL7_MESSAGE_KINDS`, `hl7Corpus`, `roundTrip`,
  `generateHl7Quirk`, `hl7QuirkRoundTrip`. `generateAdt` and `generateOru` take
  `subject: "animal"` for a veterinary patient (species, breed, microchip, owner in `NK1`).
- `/fhir`: `generatePatient`, `generateBundle` and other `generate*` resources, `fhirCorpus`,
  `roundTrip`, `usCoreCoverage`, `generateUsCoreProfile`. `/ccda`: `generateCcd`,
  `generateReferralNote`, `ccdaCorpus`, `roundTrip`, `generateCcdaQuirk`, `ccdaQuirkRoundTrip`.
- `/x12`: `generate837P`, `generate837I`, `generate837D`, `generate835`, `generate271`,
  `x12Corpus`, `roundTrip`. Every corpus generator takes `verify` (default `true`, reads each
  artifact back and records the parser's findings as its `warnings`; `false` skips the read and
  leaves `warnings` empty unchecked). `/ncpdp`: `generateNewRx`, `generateRxRenewalRequest`,
  `generateRxChangeRequest`, `generateB1`, `generateB2`, `generateB3`, `ncpdpCorpus`,
  `scriptRoundTrip`, `telecomRoundTrip`.
- `/astm`: `generateAstmResult`, `generateAstmOrder`, `generateAstmResultFramed`, `astmCorpus`,
  `astmRoundTrip`, `astmFramedRoundTrip`, `generateAstmQuirk`, `astmQuirkRoundTrip`.
- `/deid`: `hl7DeidLoop`, `fhirDeidLoop`, `x12DeidLoop`, `ncpdpTelecomDeidLoop`, `ccdaDeidLoop`,
  `summarizeDeidCoverage`, `DEID_LOOP_SKIPPED`.

## Limits and known defects

We have no known defects on our list for 0.1.16. The three in our list for 0.1.6 (the X12 271
EB-08 percent, the NCPDP Telecom 442-E7 quantity and the ASTM header sender) were fixed in 0.1.7.

Stated limits from the README and its limitations page:

- Not a clinical simulator: it does not model disease progression, and a synth ORU is
  structurally valid, not clinically coherent. Do not use its output as clinical content.
- Not generated yet: quirks for some formats, a few transactions and some pairing loops; the
  [limitations page](https://docs.cosyte.com/synth/limitations) lists them. Quirk mode covers HL7
  v2, C-CDA and ASTM. DICOM is not generated.
- The deid loop skips NCPDP SCRIPT, ASTM and DICOM (`DEID_LOOP_SKIPPED`). Its removal check is
  locus-scoped: it sweeps only the values left at the former PHI loci.
- No US Core `StructureDefinition` is bundled; bring your own. `generateUsCoreProfile` refuses an
  uncovered profile before generating anything.
- An unsupported quirk, kind, document type, corpus mix entry, 837 variant or Bundle type fails
  closed with `SYNTH_UNSUPPORTED_QUIRK` or `SYNTH_UNSUPPORTED_KIND`, never a mislabeled fixture,
  and an empty selection list fails with `SYNTH_EMPTY_POOL`.
- Compare a quirk's warnings with the `intendedWarnings` of the generated artifact, which matches
  the installed parser line. `HL7_QUIRKS[...].intendedWarnings` and `CCDA_QUIRKS[...]` hold the 0.2
  codes, which carry their library's prefix (`HL7_UNKNOWN_SEGMENT`), so they do not match a 0.1
  parser's warnings.
- Every artifact says it is test data in the field its standard gives for that (HL7 v2 MSH-11 `T`,
  X12 ISA-15 `T`).

## PHI handling

- Synthetic by construction: SSA never-issued SSNs that are not IRS ITINs, NANP `555-01xx`
  phones, RFC 2606/6761 `example.*` domains, RFC 5737/3849 TEST-NET IPs, a synthetic assigning
  authority for MRNs and member IDs, NPIs with a deliberately invalid Luhn check digit, DEA numbers
  with a deliberately invalid checksum, and names from a shipped fake-name pool. A CI gate checks it.
- `SynthError` messages are fixed strings from a frozen table and quote nothing you passed.
- Generate every fixture, example and test record with this package. Never paste real patient data
  into prompts, fixtures, test files or logs, and never "anonymize" a real message by hand to make
  a fixture: generate a synthetic one with the same message type instead.

## Docs

- https://docs.cosyte.com/synth/intro
- https://www.npmjs.com/package/@cosyte/synth
- https://github.com/cosyte/synth
- [references/REFERENCE.md](references/REFERENCE.md): README recipes for every format, quirk
  fixtures, the deid pairing loop, synthetic values, and the fatal code table.
