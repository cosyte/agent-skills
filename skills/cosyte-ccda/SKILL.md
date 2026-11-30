---
name: cosyte-ccda
description: "Parse, build, edit and serialize C-CDA (HL7 CDA R2) clinical documents in TypeScript with @cosyte/ccda. Use when a developer wants to read a CCD, Discharge Summary, Referral Note or another C-CDA R2.1 XML document (a ClinicalDocument root in a .xml or .cda file), extract problems, medications, allergies, results, vital signs, immunizations, procedures, encounters, smoking status, plan of treatment or family history, get the patient and MRN, check required SHALL sections, build a spec-clean CCD, Referral Note, Discharge Summary, Progress Note, History and Physical or Consultation Note, or replace a section and re-emit the document. Also covers coded parse warnings such as CCDA_REQUIRED_SECTION_MISSING and CCDA_SUBJECT_CONTEXT_OVERRIDE, strict mode, and a bring-your-own terminology adapter. For FHIR R4 JSON or XML use cosyte-fhir; for code system lookups, ConceptMap or UCUM use cosyte-terminology; for HL7 v2 messages use cosyte-hl7."
license: MIT
metadata:
  package: "@cosyte/ccda"
  version: "0.2.0"
  docs: "https://docs.cosyte.com/ccda/intro"
---

# @cosyte/ccda

C-CDA parser, serializer, builder, and editor for Node.js and TypeScript, lenient on parse, with
every tolerated quirk reported as a coded warning. It reads a vendor-quirky document into typed
clinical models; where a document contradicts itself, the value is withheld and flagged.
`serializeCcda` writes a parsed document back as it was read, and `buildCcda` writes conformant
documents.

## When to use it

- "Parse this CCD", "read this C-CDA", "what problems, meds and allergies are in this document".
- Pull results, vitals (UCUM-checked), immunizations, procedures (performed vs planned), encounters,
  smoking status, plan of treatment, functional and mental status, family or past medical history.
- Identify the document type (13 types, the 12 US Realm types plus the Patient Generated
  Document), the patient and the MRN.
- Find missing required (SHALL) sections, and how complete that check is.
- Build a CCD, Referral Note, inpatient Discharge Summary, Progress Note, History and Physical or
  Consultation Note, or replace a section of a parsed one.
- Read a C-CDA timestamp without guessing a timezone.

Use another skill when:

- FHIR R4 JSON or XML, Bundles or Bulk Data NDJSON: `cosyte-fhir`.
- Code-system membership, ConceptMap, ValueSet expansion, UCUM, RxNorm: `cosyte-terminology`.
- HL7 v2 messages: `cosyte-hl7` (MLLP transport: `cosyte-mllp`; v2 to FHIR: `cosyte-transform`).
- Redaction or de-identification (out of scope here): `cosyte-deid`. Bulk fixtures: `cosyte-synth`.

## Install

```bash
npm install --save-exact @cosyte/ccda
```

`pnpm add --save-exact @cosyte/ccda` installs the same package. The README pins an exact version
because every release is a patch, so a breaking change can ship in a patch. Node `>=22.0.0`. Dual
ESM and CJS with per-condition type declarations. One runtime dependency, `@xmldom/xmldom`
(exact-pinned), loaded the first time something needs it rather than at import; if you bundle
`@cosyte/ccda` and inline its dependencies, keep `@xmldom/xmldom` installed beside the bundle or
mark it external.

## Minimal example

Adapted from the README's tested example. The name is joined from its parts on purpose (see Limits).

```ts
import { buildCcda, parseCcda, toISO } from "@cosyte/ccda";

// A synthetic CCD, built so the example stands on its own. In an integration this is the
// document a sending system handed you.
const xml = buildCcda({
  patient: { mrn: "MRN001", given: ["Jane"], family: "Doe", gender: "F", birthTime: "19800101" },
  problems: [{ problem: { code: "59621000", displayName: "Essential hypertension" } }],
  medications: [
    {
      drug: { code: "314076", displayName: "Lisinopril 10 MG Oral Tablet" }, // RxNorm
      dose: { value: 1, unit: "{tablet}" },
      route: { code: "C38288", displayName: "Oral" }, // NCI Thesaurus
    },
  ],
  allergies: [
    {
      allergen: { code: "7980", displayName: "Penicillin G" }, // RxNorm
      reaction: { code: "247472004", displayName: "Hives" }, // SNOMED CT
    },
  ],
}).toString();

// Log the stable code and the structural position, never a value from the document.
const doc = parseCcda(xml, { onWarning: (w) => console.warn(w.code, w.position.path) });

const patient = doc.getPatient();
const name = patient?.name;
const displayName = [...(name?.given ?? []), name?.family]
  .filter((part): part is string => part !== undefined)
  .join(" ");
const problem = doc.getProblems()[0];
const allergen = doc.getAllergies()[0]?.allergies[0]?.allergen;

// Read the identifying fields into variables. Do not log them: the values in the comments are
// synthetic.
const mrn = doc.getMrn(); // "MRN001" (synthetic)
const birthDate = toISO(patient?.birthTime); // "1980-01-01" (synthetic)
// displayName is "Jane Doe" (synthetic)

// Log only what is safe: a document type, booleans, codes from a code system, codes and counts.
console.log(doc.documentType);
console.log("patient fields present", mrn !== undefined, displayName !== "", birthDate !== undefined);
console.log("problem", problem?.problems[0]?.value?.code, problem?.status);
console.log("medication", doc.getMedications()[0]?.drug?.code);
console.log("allergy", allergen?.code);
console.log("warnings", doc.warnings.map((w) => w.code));
console.log("round trip unchanged", parseCcda(doc.toString()).toString() === xml);
```

Expected output, from running this snippet against the published package:

```text
ccd
patient fields present true true true
problem 59621000 active
medication 314076
allergy 7980
warnings []
round trip unchanged true
```

Hostile or unparseable input (DTD, entity expansion, size or depth limits, malformed XML, a root
that is not `ClinicalDocument`) always throws `CcdaParseError`; catch it and log `err.code` and
`err.position`, as in the reference's error-handling recipe.

## Key API

- `parseCcda(raw, options?)`: XML to `CcdaDocument` (options `strict`, `onWarning`, `limits`,
  `profile`, `terminology`, `valueSets`). `serializeCcda(doc)` writes it back as it was read.
- `CcdaDocument`: `documentType`, `header`, `warnings`, `getPatient()`, `getMrn()`, `findSection()`,
  and one `get*()` per entry family (`getProblems()`, `getMedications()`, `getAllergies()`,
  `getResults()`, `getVitals()`, `getImmunizations()`, `getProcedures()`, `getPlannedItems()` ...).
- `buildCcda(init, options?)`: emit a CCD, `"referralNote"`, `"dischargeSummary"`,
  `"progressNote"`, `"historyAndPhysical"` or `"consultationNote"`; a refusal throws
  `CcdaBuildError` with a code from `CCDA_BUILD_ERROR_CODES`. `editCcda(source, options?)`: add,
  replace or upsert whole sections (throws `CcdaEditError`, codes in `CCDA_EDIT_ERROR_CODES`).
- `CcdaParseError` (`code`, `position`), `CCDA_FATAL_CODES`, `CCDA_WARNING_CODES`,
  `isSafetyCriticalCode`. Every code starts `CCDA_` since 0.2.0.
- `toObject`, `toISO`, `toDate`; `requiredSectionStatus`, `CCDA_CONFORMANCE_RELEASE`;
  `TerminologyAdapter`, `ValueSetSource` (the result shapes of `@cosyte/terminology` since 0.2.0),
  `defineCcdaProfile`, `ccdaProfiles`.
- Deprecated in 0.2.0 and removed in the next minor release: `WARNING_CODES`, `FATAL_CODES`,
  `WarningCode`, `FatalCode`, and the code-system constants without `_OID` (`SNOMED_CT`, now
  `SNOMED_CT_OID`, and the other eleven).

## Limits and known defects

- **Do not display or match on `HumanName.text`** (`getPatient()?.name?.text`, an author's
  `person?.text`). In 0.2.0 it is the `<name>` element's trimmed text content, so compact XML,
  including every document `buildCcda` emits, gives run-together names (`JaneDoe`) and
  pretty-printed XML gives newlines and indentation between parts. Join `prefix`, `given`, `family`
  and `suffix` yourself with single spaces. The `HumanName` type declaration says the same.
- Do not read `TS.date` for a birth date or other offset-less value: it assumes UTC and can be a day
  out. Use `toObject`, `toISO`, or `toDate` (`undefined` unless an offset is known).
- A quiet parse is not a conformance result. Required-section checks under-warn (read
  `requiredSectionStatus`); validation is against C-CDA R2.1 only. Use an external validator when
  IG conformance matters.
- `buildCcda` emits six of the thirteen document types (others throw `CcdaBuildError` with
  `CCDA_BUILD_UNSUPPORTED_DOCUMENT_TYPE`). `editCcda` is whole-section only: no entry-level append,
  no section removal, `RPLC` revisions only.
- A parse limit only tightens since 0.2.0: a value in `limits` above its default, or `NaN`,
  resolves to the default (`DEFAULT_LIMITS`), so input over the default cap throws.
- Entries under a `<subject>` declaration are withheld from every `get*` path and flagged
  `CCDA_SUBJECT_CONTEXT_OVERRIDE`; check for it before concluding a list is empty.
- The terminology adapter sees five slots only (`problem`, `medication`, `allergen`, `route`,
  `vaccine`). Code-system checks are OID recognition; no licensed content is bundled.
- A character XML 1.0 forbids is refused: `buildCcda` throws, and `parseCcda` throws
  `CCDA_NOT_WELL_FORMED_XML`. Line endings are read as XML 1.0 does, so NEL, U+2028 and U+2029 are
  kept as written.
- Contradictions withhold values: `PQ.value` is `undefined` beside a `nullFlavor` (read `raw`),
  `getMrn()` is `undefined` when the first patient id is null-marked, conflicting medication product
  arms leave `drug` undefined. Handle `undefined` everywhere.
- More scope limits (UCUM subset, LOINC list, Plan of Treatment coverage, editable kinds) are in
  [references/REFERENCE.md](references/REFERENCE.md).

## PHI handling

Treat every C-CDA document, and everything parsed from it, as PHI.

- The library does no logging. Messages come whole from a frozen registry and interpolate nothing
  from the document; a `position` holds only element path, section LOINC code, template OID, line
  and column. `CcdaParseError` keeps no input snippet, and a `CcdaBuildError` message names the
  field and the rule, never the value.
- A `CcdaDocument` holds the model and a snapshot of the source XML while you hold it. Nothing is
  written to disk or sent anywhere; a `TerminologyAdapter` you supply is your own egress.
- Your application owns transport, access control, audit, retention, and whether anything you log
  (a document id, an element path, even a count) is safe where you write it.
- Log `warning.code` and `warning.position`, never `doc.toString()`, narrative, names, MRNs or values.
- Use synthetic documents in tests and examples (`buildCcda` makes them). Never paste a real patient
  document into a prompt, fixture, log or issue.

## Docs

- https://docs.cosyte.com/ccda/intro
- https://www.npmjs.com/package/@cosyte/ccda
- https://github.com/cosyte/ccda
- [references/REFERENCE.md](references/REFERENCE.md): API map by task, the full read surface, dates,
  medication product rules, subject override, release recognition, required sections, build and
  edit details, terminology and value-set recipes, profiles, and the warning and fatal code lists.
