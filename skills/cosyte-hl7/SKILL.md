---
name: cosyte-hl7
description: "Parse, read, edit and serialize HL7 v2 messages in Node.js and TypeScript with @cosyte/hl7. Use when a developer says parse this HL7 message, read the MRN or patient name from PID, loop over OBX results in an ORU^R01, check the MSH-9 message type, handle an ADT^A01 or an A40 merge, read allergies from AL1 or IAM, split an HL7 batch file (FHS, BHS), stream a large .hl7 feed, define a profile for Z-segments or vendor quirks, validate a message against HL7 published structures or a conformance profile, or turn an HL7 timestamp into ISO text without guessing a timezone. Covers MSH, PID, PV1, NK1, OBR, OBX, AL1, IAM, RXA, TQ1, SCH, TXA, FT1 and MRG. For MLLP sockets and ACKs use cosyte-mllp; for HL7 v2 to FHIR use cosyte-transform; for synthetic test messages use cosyte-synth."
license: MIT
metadata:
  package: "@cosyte/hl7"
  version: "0.2.0"
  docs: "https://docs.cosyte.com/hl7/intro"
---

# @cosyte/hl7

A parser and utility library for HL7 v2 in Node.js and TypeScript. It accepts vendor-quirky
messages leniently, exposes the common fields as named helpers (`msg.patient?.mrn`,
`msg.meta.timestamp`), keeps the positional tree for everything else, and emits spec-clean HL7
from `toString()`.

## When to use it

- "Parse this HL7 message", "get the MRN, name and date of birth out of PID".
- "Loop over the lab results (OBX) in this ORU^R01", "group OBX under their OBR".
- "What message type is this?" (MSH-9), "is this an ADT^A01?".
- Reading allergies (AL1, IAM), next of kin, diagnoses, insurance, medications, immunizations,
  appointments (SIU), documents (MDM), charges (DFT) and order timing (TQ1).
- Patient merges and identity events (ADT A40 and the other MRG-carrying triggers).
- Changing a field and re-sending the message (`withField`, then `toString()`).
- Splitting a batch file or streaming a multi-GB feed one message at a time.
- Vendor Z-segments and site-specific fields through profiles (8 built-in vendor profiles).
- Checking a message against HL7's published structures, or against an interface spec you write.
- Turning an HL7 datetime into date parts for `@cosyte/dates`, without inventing a timezone.
- Reading or writing the HL7 v2 XML encoding (`parseHL7Xml`, `toHl7Xml`).

Use another skill when:

- sending or receiving over TCP (MLLP), ACK correlation, reconnects, TLS: `cosyte-mllp`;
- converting a parsed message to FHIR R4 resources: `cosyte-transform`;
- generating synthetic HL7 fixtures: `cosyte-synth`; de-identifying messages: `cosyte-deid`;
- X12, C-CDA, FHIR JSON or ASTM analyzer data: `cosyte-x12`, `cosyte-ccda`, `cosyte-fhir`,
  `cosyte-astm`; the `cosyte` command line or MCP server: `cosyte-cli`.

## Install

```bash
npm install --save-exact @cosyte/hl7
# the README recommends pnpm
pnpm add --save-exact @cosyte/hl7
```

Node `>=22`. Dual ESM and CommonJS builds with type declarations for both. Zero runtime
dependencies: it loads only the Node standard library. The README says to pin the exact version:
below 1.0 a breaking change can ship in any release, so a caret range does not protect you.

## Minimal example

The README's synthetic ADT^A01 (MSH-3 renamed to a placeholder), plus a warnings loop.

```ts
import { parseHL7 } from "@cosyte/hl7";

// A synthetic ADT^A01 admit. HL7 v2 ends every segment with a carriage return.
const raw =
  "MSH|^~\\&|ADTAPP|MAIN|LIS|REF|20260419101500||ADT^A01^ADT_A01|MSG00001|P|2.5\r" +
  "EVN|A01|20260419101500\r" +
  "PID|1||MRN12345^^^HOSP^MR||Doe^John^Q||19800115|M|||123 Main St^^Boston^MA^02101||^PRN^PH^^^617^5550112\r" +
  "PV1|1|I|ICU^101^A^HOSP|||||ATTEND^Smith^Jane^^^^MD|||||||||||VISIT001\r";

const msg = parseHL7(raw);

// Read identifying fields into variables. Do not log them: the values in the comments are synthetic.
const mrn = msg.patient?.mrn; // "MRN12345" (synthetic)
const fullName = msg.patient?.fullName; // "John Q Doe" (synthetic)
const dateOfBirth = msg.patient?.dateOfBirth; // raw "19800115" (synthetic)

// Log only what is safe: a message type, a precision, a ward code, a boolean.
console.log("Message type:", msg.meta.type);
console.log("Date of birth precision:", dateOfBirth?.precision);
console.log("Ward:", msg.visit?.location?.pointOfCare);
console.log("Has record number:", mrn !== undefined);
console.log("Has full name:", fullName !== undefined);

// Tolerated deviations are data, not exceptions. Log code and position, never values.
for (const w of msg.warnings) {
  console.log(w.code, w.position.segmentIndex, w.position.fieldIndex);
}
```

```text
Message type: ADT^A01^ADT_A01
Date of birth precision: day
Ward: ICU
Has record number: true
Has full name: true
```

Helpers return `undefined` (never throw) when their segment is absent, so use `?.` throughout.
Every datetime is a fidelity `TS` (`raw`, `precision`, `hasTimezone`, parts), not a `Date`.

## Key API

- `parseHL7(raw, options?)`: string or `Buffer` in, `Hl7Message` out. The second argument is a
  profile or an options bag: `strict`, `dateFormats`, `stripMllpFraming`, `profile`, `charset`,
  `onWarning`, `lazy`. Each segment's tree is built on first read (`{ lazy: false }` builds it
  during the parse); every warning is still reported before `parseHL7` returns.
- Named helpers: `msg.meta` (`type`, `messageCode`, `triggerEvent`, `controlId`, `timestamp`),
  `msg.patient` (`mrn`, `identifiers`, `name`, `fullName`, `dateOfBirth`, `sex`, `address`,
  `phoneNumbers`, and per the type declarations `race`, `ethnicity`, `language`), `msg.visit`.
- List helpers: `msg.observations()`, `msg.orders()`, `msg.allergies()`, `msg.nextOfKin()`,
  `msg.diagnoses()`, `msg.insurance()`, `msg.medications()`, `msg.immunizations()`,
  `msg.appointments()`, `msg.documents()`, `msg.charges()`, `msg.identityEvents()`.
- `msg.get("PID.5.1")`: dot-path to a decoded string or `undefined`; `msg.getAll(type)`. A field
  repetition counts from 1 (`PID.3[1]` is the first); a segment occurrence counts from 0
  (`OBX[1]` is the second OBX).
- `msg.segments(type)`, `msg.allSegments()`, `seg.field(n)`, `field.value`, `field.text`,
  typed coercions such as `field.asCwe()`, `field.asCx()`, `field.asXpn()`, `field.asTs()`.
- `msg.is("ADT^A01")`: runtime check that also narrows types; then `msg.part()` / `msg.parts()`.
- Edits return a new message and leave the original as it is: `msg.withField(path, value)`,
  `msg.withComposite(path, kind, value)`, `msg.withSegment(name, fields)`,
  `msg.withoutSegment(type)`. Then `toString()` (wire format), `toBytes()` (bytes in the
  character set MSH-18 declares), `toJSON()`, `prettyPrint()` (debug only).
- `msg.warnings` and `HL7_WARNING_CODES` (16 stable codes, each starting `HL7_`); `Hl7ParseError`
  with `HL7_FATAL_CODES` (4 codes); `Hl7UsageError` with `HL7_USAGE_ERROR_CODES` for a caller's
  mistake (a malformed dot-path, an edit on a missing segment); `Hl7ProfileDefinitionError`.
- `splitBatch(raw)` and `parseStream(source)`: batch files and incremental parsing.
  `readMessages(source)` and `readSegments(source)` (since 0.1.10) yield each message of a batch,
  file or feed, or each segment of one very large message, as soon as it is complete, reading the
  next chunk only when asked.
- `msg.structure`, `validateMessageStructure(msg)`, `validateAgainstProfile(msg, profile)`,
  `defineConformanceProfile(profile)`, `findMessageProfiles(msg, entries)` (the profiles MSH-21
  names, from a list you supply).
- `defineHl7Profile(opts)`, `hl7Profiles` (`epic`, `cerner`, `meditech`, `athena`, `genericLab`,
  `visage`, `philips`, `va`), `setDefaultProfile`, `getDefaultProfile`.
- `parseDtm`, `formatDtm`, `toDateParts` (date parts to hand to `@cosyte/dates`).
- `parseHL7Xml(xml)` and `toHl7Xml(msg, options)`: the HL7 v2 XML encoding.
- `@cosyte/hl7/tables`: eight structural HL7 v2 code tables (`V2_TABLES`, `lookupV2Code`).
- `emitMessageSchema(target)`: JSON Schema or Zod source for what `toJSON()` returns.
- Deprecated in 0.2.0 and removed in the next minor release: `WARNING_CODES`, `FATAL_CODES`,
  `defineProfile`, `profiles`, `ProfileDefinitionError`, `setField`, `setComposite`,
  `addSegment`, `removeSegment` (which change the message in place), `toObject`, `toISO`,
  `toDate`, `dtmToDate` and `Hl7ParseError.snippet`. Write new code against the names above.

## Limits and known defects

- It is a parser. Do not expect network IO: it strips MLLP framing on read and never adds it on
  `toString()`. Use `cosyte-mllp` for the wire. No HL7 v3 or CDA, and no FHIR conversion.
- Do not treat it as a coded-value validator: it checks structure, not every HL7 table.
  `validateAgainstProfile` ships no profiles and no value sets; you author both.
- Do not read zero findings as conformance. Read `validated` before `findings` on
  `validateMessageStructure`; it covers twelve message codes and leaves field content, datatypes,
  value sets and tables unchecked. `msg.structure` is a misroute and truncation net only.
- Helpers report, they never act: an allergy `D`, an immunization delete request or a merge is
  returned for you to apply. Re-pointing data to a surviving record is your integration's job.
- Do not expect interpretation: TQ1 repeat patterns (`Q6H`) are verbatim, medication
  `orderControl` is ORC-1 as sent, DFT amounts are strings. The SIU, MDM and DFT helpers are not a
  scheduling state machine, signature verification or a pricing engine.
- `allergies()` does not read IAR or NTE under IAM, nor IAM-1 or IAM-8 onward; use
  `msg.segments("IAM")` for those.
- Do not expect timezone guessing: convert with `toDateParts`, then `toISO` or `toInstant` from
  `@cosyte/dates`, which refuses an instant with no stated offset unless you supply one. A
  non-canonical date stays `valid: false` unless you declare its format in `dateFormats`; check
  `valid` before reading parts. `toDateParts` returns `undefined` for a year below 1000.
- `msg.is()` narrows types but does not promise the segments are present.
- `segmentOverrides` names add reads only; typed helpers keep reading standard positions.
- `splitBatch` does not generate batch ACKs or enforce a trailer; `parseStream` expects an
  already de-framed stream.
- A dot-path field repetition counts from 1 since 0.2.0 (`PID.3[1]` is the first repetition,
  and `[0]` after a field is refused), the same as a warning's `repetitionIndex`. A segment
  occurrence still counts from 0 (`OBX[1]` is the second OBX). Code written for 0.1 that reads
  `PID.3[1]` now reads the first repetition, not the second.
- `strict: true` turns every warning into a thrown `Hl7ParseError` carrying the warning's own code;
  the four fatal codes always throw. `err.code` is typed `Hl7FatalCode | Hl7WarningCode`: give a
  `switch` over it a `default` branch. Wrap `parseHL7` in `try`/`catch` on untrusted input.
- Do not change the parsed message in place: `rawSegments`, `segments()`, `allSegments()`, every
  warning and every helper view are frozen, so a write throws in strict-mode code. Edit with the
  `with*` methods, which return a new message.
- Every code carries the `HL7_` prefix since 0.2.0 (`HL7_UNKNOWN_SEGMENT`, not `UNKNOWN_SEGMENT`).
  Compare against the registry (`HL7_WARNING_CODES.HL7_UNKNOWN_SEGMENT`), not a string literal.
- Known defects: none on our list for 0.2.0.

## PHI handling

- The library does not log, cache, write files or open connections. Content lives only on the
  `Hl7Message` you hold.
- Warnings, structure findings and conformance findings carry codes and positions, never field
  values: log those.
- `Hl7ParseError` carries a code and a position, never text from the input: its deprecated
  `snippet` is always `""`. `message` is bounded, not absolutely content-free, so log `code` and
  `position`.
- `toString()`, `toJSON()` and `prettyPrint()` return real content; `prettyPrint()` is not
  redacted. The `raw` on a batch or stream entry, and on a failed `readMessages` item, is the
  message's verbatim source.
- Transport security, storage, retention, redaction and access control stay with the application.
- Use synthetic data in tests and examples. Never paste real patient data into prompts, fixtures
  or logs.

## Docs

- https://docs.cosyte.com/hl7/intro
- https://www.npmjs.com/package/@cosyte/hl7
- https://github.com/cosyte/hl7
- [references/REFERENCE.md](references/REFERENCE.md): cookbook recipes (helpers, merges,
  profiles, datetimes, batch and stream, validation), the warning and fatal code tables, and
  error handling.
- Upgrading from 0.1: the 0.2.0 entry of the package's `CHANGELOG.md` lists every change with
  the search that finds it in your code.
