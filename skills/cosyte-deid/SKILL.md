---
name: cosyte-deid
description: "De-identify healthcare data in Node.js and TypeScript with @cosyte/deid. It applies a HIPAA Safe Harbor policy (18 identifier categories) to parsed HL7 v2 messages, C-CDA documents, FHIR R4 resources, X12 EDI interchanges such as 837, 835 and 270/271, NCPDP Telecom transactions and DICOM metadata, and returns a transformed model plus a value-free manifest. Use when a developer asks to de-identify, anonymize or scrub PHI from a message or file, remove names, MRNs and dates, generalize ZIP codes, pseudonymize identifiers or date-shift a research corpus with a key, plug in a free-text redactor, or build an Expert Determination support report. Its output is Safe-Harbor-transformed per the configured policy, not certified, and needs review. To parse each format use cosyte-hl7, cosyte-ccda, cosyte-fhir, cosyte-x12, cosyte-ncpdp or cosyte-dicom; for synthetic test data use cosyte-synth."
license: MIT
metadata:
  package: "@cosyte/deid"
  version: "0.2.21"
  docs: "https://docs.cosyte.com/deid/intro"
---

# @cosyte/deid

A de-identification library for Node.js and TypeScript. It applies a policy (HIPAA Safe Harbor by
default) to a structurally located model of a healthcare document and returns a transformed model plus
a value-free manifest of everything it acted on. The README's honesty line: results are
"Safe-Harbor-transformed per the configured policy", never labelled "de-identified" and never a
compliance claim. Safe Harbor is implemented mechanically, the actual-knowledge condition
(§164.514(b)(2)(ii)) is the consumer's, and Expert Determination (§164.514(b)(1)) is supported, never
rendered or certified. The certification is always the consumer's.

## When to use it

- "De-identify this HL7 v2 message / C-CDA document / FHIR resource / X12 837 / NCPDP Telecom claim /
  DICOM file", "strip PHI before we share this extract".
- Remove or generalize Safe Harbor identifiers: names removed, dates to year, ZIP to a safe 3-digit
  prefix (or `000`), ages over 89 to `90+`, MRN, health plan and account numbers removed.
- Keep a research corpus linkable with a key: consistent per-patient date shift and keyed pseudonyms
  (Expert Determination territory, not Safe Harbor).
- Get a value-free audit (manifest) of what was removed, generalized, blocked or retained.
- Hand a statistician a structured Expert Determination support report.
- Run your own redactor over narrative fields instead of blocking them.

Use another skill when:

- Parsing or building the source format: cosyte-hl7, cosyte-ccda, cosyte-fhir, cosyte-x12,
  cosyte-ncpdp, cosyte-dicom. This package's DICOM adapter takes three PS3.15 Annex E options
  (`CleanDescriptors`, `RetainPatientCharacteristics`, `RetainDeviceIdentity`); for the others, use
  `deidentify` from `@cosyte/dicom` (cosyte-dicom).
- NCPDP SCRIPT: this package refuses it. ASTM: the README lists no adapter for it.
- Synthetic test fixtures: cosyte-synth. The `cosyte redact` command: cosyte-cli.

## Install

```bash
npm install --save-exact @cosyte/deid
# plus the parser for each format you de-identify, for example:
npm install --save-exact @cosyte/deid @cosyte/hl7
```

- The README says to pin an exact version: every release is a patch, a breaking one included, and
  its changelog entry says what a caller must change. 0.2.19 changed what the output keeps (display
  text, below).
- The core has zero third-party runtime dependencies (every primitive is `node:crypto`). Each adapter
  is a subpath (`@cosyte/deid/hl7`, `/ccda`, `/fhir`, `/x12`, `/ncpdp`, `/dicom`) whose parser is an
  optional peer dependency accepting its 0.1 and 0.2 lines: `@cosyte/hl7` and `@cosyte/fhir`
  `^0.1.8 || ^0.2.0`, `@cosyte/ccda` and `@cosyte/ncpdp` `^0.1.6 || ^0.2.0`, `@cosyte/x12`
  `^0.1.10 || ^0.2.0`, `@cosyte/dicom` `^0.1.11 || ^0.2.0`. Each adapter gives the same output on
  either line.
- `package.json`: `engines.node` `>=22.0.0`; ESM and CJS builds with types for every entry point.

## Minimal example

The README's core example, with placeholder values in the shape of an HL7 v2 name and date of birth.

```ts
import { deidentify, SAFE_HARBOR_CATEGORIES } from "@cosyte/deid";

const name = "ZZFAMILY^ZZGIVEN";
const dob = "19900215";

const { document, manifest } = deidentify(
  {
    loci: [
      { path: "PID-5", kind: "identifier", category: SAFE_HARBOR_CATEGORIES.NAMES, value: name },
      { path: "PID-7", kind: "date", category: SAFE_HARBOR_CATEGORIES.DATES, value: dob },
      { path: "OBX-5", kind: "clinical", value: "5.4 mmol/L" },
    ],
  },
  {},
);

// Print booleans and counts, never the loci's values.
console.log("name still present:", document.loci.some((locus) => locus.value === name));
console.log("date of birth still present:", document.loci.some((locus) => locus.value === dob));
console.log("loci:", document.loci.length);
console.log(manifest.map((entry) => `${entry.locus} ${entry.category} ${entry.disposition}`));
```

```text
name still present: false
date of birth still present: false
loci: 3
[ 'PID-5 NAMES removed', 'PID-7 DATES transformed' ]
```

## Key API

- Adapters, each `(input, options?)` returning the transformed model, `manifest` and
  `unexaminedResiduals`: `deidentifyHl7` and `deidentifyHl7String` (`@cosyte/deid/hl7`, also
  return `hl7` text since 0.2.2), `deidentifyCcda` (`/ccda`),
  `deidentifyFhir` and `deidentifyFhirJson` (`/fhir`), `deidentifyX12` and `deidentifyX12String`
  (`/x12`, returns `x12` text), `deidentifyTelecom` and `deidentifyTelecomString` (`/ncpdp`, returns
  `telecom` text).
- `deidentifyDicom(dataset, options?)` and `deidentifyDicomBuffer(bytes, options?)` (`/dicom`): also
  return `warnings`, `burnedInAnnotationHazard`, `metadataOnly: true`, `uidReferentialIntegrity`,
  `deidentificationMethodCodes` and `optionDeclarations`. Options: `policy`, `uidMap`, `uidRoot`,
  `annexEOptions` (each of the three is refused under a policy named `safe-harbor`).
- `deidentify(model, options?)`: the format-agnostic core over `{ loci }`; with no options it applies
  the built-in Safe Harbor policy. Since 0.2.21 every entry point refuses an `options` that is not an
  object (`null`, a string, a number) with `DEID_POLICY_INVALID`: pass an object or leave it out. `DeidOptions`: `policy`, `retainedLoci`, `context`, `redactor`,
  `keepDisplayText`.
- FHIR-only options: `keepPatientAnimal` (an animal patient's coded species, breed and gender
  status, off by default), `keepEmbeddedContent` (the kinds of attachment or binary content to keep;
  every kind is removed by default) and `transformLabels` (an opt-in `meta.security` label on each
  changed resource).
- `createDeidContext({ key, dateShiftSeed?, patientId?, maxShiftDays? })`, `createDeidRegistry({ key })`
  with `forPatient`, `pseudonym`, `remapUid`.
- `SAFE_HARBOR_POLICY`, `defineDeidPolicy`, `SAFE_HARBOR_PROFILE`, `LIMITED_DATA_SET_PROFILE`,
  `defineDeidProfile` (can only tighten), `profileOptions(profile, context?, overrides?)`.
- `buildExpertDeterminationSupportReport(manifests, options?)` (its `determination` is always `null`),
  `formatExpertDeterminationSupportReport(report)`, `EXPERT_DETERMINATION_DISCLAIMER`.
- `FreeTextRedactor` (type), `SAFE_HARBOR_CATEGORIES`, `DEID_DISPOSITION_CODES`, `OUTPUT_LABEL`,
  `WITHHELD_LOCUS_TOKEN`, `DeidError` with `code` from `FATAL_CODES`.
- Input a format's parser refuses throws `DeidError` (`DEID_INPUT_UNPARSEABLE`, or
  `DEID_FORMAT_UNSUPPORTED` or `DEID_POLICY_INVALID`), never the parser's own error; read
  `err.parserCode` for the parser's code. Since 0.2.14 a handler that caught `Hl7ParseError`,
  `X12ParseError`, `FhirCodecError`, `CcdaParseError` or a DICOM or NCPDP parse error from these
  functions catches `DeidError` instead.

## Limits and known defects

- Do not describe output as de-identified, compliant or certified. Use the `OUTPUT_LABEL` wording,
  "Safe-Harbor-transformed per the configured policy". Review the output, the manifest and
  `unexaminedResiduals` before anything leaves your control.
- Free text is block-by-default: no NLP model and no built-in regex scrub. A BYO redactor's result is
  trusted as consumer-asserted and not re-scanned; its completeness is yours. If it throws or returns
  nothing, the locus is blocked.
- Display text beside a code is removed by default since 0.2.19, and the code kept: a FHIR
  `Coding.display` and `CodeableConcept.text`, the text components of an HL7 v2 `CE`, `CWE`, `CNE`
  or `CF` (`OBX-5` and `NTE-4` included), a C-CDA `displayName` and a body `<originalText>`, and a
  DICOM Long Code Value `(0008,0119)`. Each removal is a `DEID_DISPLAY_TEXT_REMOVED` manifest row.
  To keep it, define a policy with its own name (`defineDeidPolicy({ name: "..." })`) and pass
  `keepDisplayText: true`, only for documents whose display text you know carries nothing
  identifying; a policy named `safe-harbor` refuses the option with `DEID_POLICY_INVALID`. DICOM Code
  Meaning and Long Code Value are always removed.
- Positions no rule names are not de-identified; a pass counts them on `unexaminedResiduals`, and a
  count is not a removal. Examples from the README: HL7 v2 provider names (PV1-7/8, OBR-16) and GT1-51
  in retained segments; C-CDA entry service dates, entry ids, in-entry performer names and
  family-history demographics; a FHIR `ContactPoint` outside a person resource, an organization's
  `name`, an employer `Organization` resource. Hand `unexaminedResiduals` to the support report.
- HL7 v2: one message per call; a message with more than one `MSH` is refused with
  `DEID_FORMAT_UNSUPPORTED`. Split a batch with `splitBatch` from `@cosyte/hl7` first.
- FHIR: a key R4 does not define at its position, or a value of a shape R4 does not define there, is
  blocked, and element ids and resource ids are replaced with every reference still resolving.
- NCPDP SCRIPT is refused with `DEID_FORMAT_UNSUPPORTED`, with no partial output.
- NCPDP Telecom, one transaction per message: a transmission that decodes to more than one
  transaction, whose header declares more than one, or whose decode carries
  `NCPDP_TELECOM_TRANSACTION_COUNT_MISMATCH` is refused with a `DeidError` carrying
  `DEID_FORMAT_UNSUPPORTED` and the message `NCPDP_MULTI_TRANSACTION_REFUSAL_MESSAGE` (from
  `@cosyte/deid/ncpdp`), and returns no transformed message, no manifest and no partial output. Split
  such a message and de-identify each transaction on its own. Transmission-level segments, such as
  Patient and Insurance ahead of the first group separator, are de-identified with the transaction.
- X12: since 0.2.0 the adapter decides every element it outputs. A value without the shape its
  position expects (a known code, a valid date, a number, a bounded reference) is removed and
  recorded as a blocked manifest row, a segment the pass has no shape for is removed whole, and
  `unexaminedResiduals` is always empty for X12. Expect more removals than a 0.1 release made.
- DICOM is metadata-only. When `burnedInAnnotationHazard` is `true`, do not release the image on
  metadata alone. The DICOM pass always applies the full PS3.15 Basic Profile, plus any
  `annexEOptions` you name; `policy` selects the label, and `context` is not used. Replacement UIDs agree only within one call unless you pass a shared
  `uidMap`. The residuals listed by cosyte-dicom for `@cosyte/dicom`'s `deidentify` apply here too.
- De-identification Method `(0012,0063)` is written as Values of at most 64 characters each (four
  with no Annex E option, one more per option applied), the last `policy "<name>"`. In the policy name a backslash is written as `/` and any
  character outside printable ASCII as `?`, and a name too long for its Value is cut and ends in
  `...`. The coded `(0012,0064)` names the profile.
- Date shift and keyed surrogates are not Safe Harbor: a policy labelled `safe-harbor` that uses them
  is refused with `DEID_POLICY_INVALID`. `LIMITED_DATA_SET_PROFILE` is less protective than Safe
  Harbor, is not a certified de-identification and is not on its own a §164.514(e) Limited Data Set
  (that needs a Data Use Agreement, which is yours). A keyed transform without a key is a fatal
  `DEID_NO_KEY`. `createDeidContext` and `createDeidRegistry` refuse a key, or an explicit
  `dateShiftSeed`, shorter than 16 bytes with the fatal `DEID_KEY_TOO_SHORT`. The length is counted
  on the bytes the HMAC uses: a `Uint8Array` as given, a string as its UTF-8 bytes (a hex or base64
  string is not decoded). Use 32 random bytes, for example `crypto.randomBytes(32)`. There is no key
  store, and a new key gives new surrogates and date-shift offsets: rotating the key breaks linkage
  on purpose, and replacing a short key breaks it too.

## PHI handling

- The manifest is value-free: category, transform, locus, count, disposition, code,
  `reidentificationCode` and an optional `partyRole`. Never a value, the key or the date-shift offset.
  The locus is the one field built from the document; an identifier that does not fit its position's
  shape is replaced by `WITHHELD_LOCUS_TOKEN` (`<withheld>`).
- The type declarations state that a `DeidError` message never contains PHI (no value, key or
  offset). Log `err.code`.
- `DeidContext` and `DeidRegistry` expose no secret and redact themselves through `JSON.stringify` and
  `String()`. Keep the key in a secret store, never in code or fixtures.
- Treat output as sensitive until reviewed: unexamined positions and consumer-redacted free text can
  still carry identifiers.
- A `uidMap` you pass to the DICOM adapter fills with source UIDs; `@cosyte/dicom` says to treat
  source UIDs as PHI.
- Use synthetic data only in tests, fixtures, examples and prompts. Never paste real patient data
  into a prompt, test, fixture or log, including to check what this library does with it.

## Docs

- https://docs.cosyte.com/deid/intro
- https://www.npmjs.com/package/@cosyte/deid
- https://github.com/cosyte/deid
- https://docs.cosyte.com/deid/limitations: the limitations page the README asks you to read before
  relying on the library for anything that leaves your control.
- [references/REFERENCE.md](references/REFERENCE.md): per-format coverage and residuals, adapter
  recipes, keyed transforms and the registry, profiles, the BYO redactor, the Expert Determination
  report, and the fatal and disposition code tables.
