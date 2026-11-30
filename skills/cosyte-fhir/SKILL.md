---
name: cosyte-fhir
description: "Read, validate and write FHIR R4 resources in TypeScript with @cosyte/fhir. Use when a developer wants to parse FHIR JSON or XML (Patient, Observation, Condition, AllergyIntolerance, MedicationRequest, Bundle), keep decimal precision such as 0.010 or 120.0 exactly, validate a resource against R4 rules or StructureDefinition profiles they supply (for example US Core), render an OperationOutcome, check status, negation, entered-in-error and modifierExtension before summarizing a resource, read Observation value[x] with its UCUM code, resolve references in a Bundle, or stream a Bulk Data .ndjson export. For C-CDA XML documents use cosyte-ccda; for code system lookups, ValueSet expansion, ConceptMap translation or UCUM unit checks use cosyte-terminology; for HL7 v2 to FHIR conversion use cosyte-transform."
license: MIT
metadata:
  package: "@cosyte/fhir"
  version: "0.2.1"
  docs: "https://docs.cosyte.com/fhir/intro"
---

# @cosyte/fhir

FHIR R4 for Node.js and TypeScript: a resource model that keeps every value exactly as written, JSON
and XML codecs, layered validation, and a safety readout for status and negation. A `decimal` keeps
its exact text and never passes through a JavaScript number.

## When to use it

- "Parse this FHIR resource", "read this Patient JSON", "load this FHIR XML", keeping `0.010`,
  `120.0` or a large `integer64` exactly as written.
- Validate a resource (structure, R4 constraints, your profiles) and return an `OperationOutcome`.
- Before summarizing or displaying a resource, check status, `refuted`, `entered-in-error`,
  `not-done`, `doNotPerform` and any `modifierExtension`.
- Read `Observation.value[x]` by its actual type and compare units on the UCUM `code`.
- Tell a transaction Bundle from a batch, resolve references, stream a Bulk Data NDJSON export.

Use another skill when:

- The input is a C-CDA or CDA R2 XML document: `cosyte-ccda`.
- You need code-system content, ValueSet `$expand`, ConceptMap `$translate`, UCUM equivalence or
  RxNorm: `cosyte-terminology`.
- You are converting HL7 v2 messages to FHIR: `cosyte-transform` (v2 parsing itself: `cosyte-hl7`).
- You need de-identification: `cosyte-deid`. Synthetic fixtures: `cosyte-synth`.

## Install

```bash
pnpm add @cosyte/fhir
```

`npm install @cosyte/fhir` and `yarn add @cosyte/fhir` also work. 0.2.0 changed code strings and
the shape a reader returns, so read the changelog before you move the version. Node `>=22.0.0`. Dual ESM and CommonJS builds with type declarations
for both. Zero runtime dependencies, no Node built-in imported. Two entry points: `@cosyte/fhir` and
`@cosyte/fhir/arbitraries` (fast-check generators, which need `fast-check` installed).

## Minimal example

The document is the README's synthetic Observation; every value in it is fabricated.

```ts
import { assertSafeToSummarize, FhirSafetyError, isList, parseResource } from "@cosyte/fhir";
import { readObservationValue, resolvePath, validateResource, type FhirNode } from "@cosyte/fhir";

const document = `{
  "resourceType": "Observation",
  "id": "syn-0001",
  "status": "final",
  "code": { "coding": [{ "system": "http://loinc.org", "code": "8480-6" }] },
  "subject": { "reference": "Patient/syn-0001" },
  "effectiveDateTime": "2026-01-05",
  "valueQuantity": {
    "value": 120.0,
    "unit": "mmHg",
    "system": "http://unitsofmeasure.org",
    "code": "mm[Hg]"
  }
}`;

const resource = parseResource(document);
console.log(resource.warnings.map((warning) => warning.code)); // the 120.0 was kept exactly, and says so

// Refuse rather than summarize something that cannot be summarized honestly.
try {
  assertSafeToSummarize(resource);
} catch (err) {
  if (err instanceof FhirSafetyError) console.error("not safe to summarize at", err.locations);
  else throw err;
}

// Branch on the value[x] type before touching a magnitude, and compare on the UCUM code.
const reading = readObservationValue(resource);
if (reading?.type === "Quantity") {
  // The magnitude is clinical data: compare it, do not log it.
  console.log(reading.quantity?.value?.raw === "120.0", reading.quantity?.code);
}

// resolvePath returns a repeating last segment as one list node: flatten it yourself.
const codings = resolvePath(resource, "code.coding").flatMap((node): readonly FhirNode[] =>
  isList(node) ? node.items : [node],
);
console.log(codings.map((node) => node.kind));

const result = validateResource(resource);
console.log(result.valid, result.issues.filter((issue) => issue.severity === "error").length);
```

Expected output, from running this snippet against the published package:

```text
[ 'FHIR_DECIMAL_PRECISION_AT_RISK' ]
true mm[Hg]
[ 'complex' ]
true 0
```

## Key API

- `parseResource` / `serializeResource` (JSON), `parseResourceXml` / `serializeResourceXml` (XML).
  Since 0.2.0 a reader returns the resource itself (`FhirResource`), deep-frozen, with what it
  tolerated on `resource.warnings` (`{ code, message, position: { expression } }`).
  `nodesEquivalent` compares JSON-read and XML-read models.
- `FhirDecimal`, `FhirInteger64`, `decimal()`, `integer64()`: exact-text numbers. A value factory
  refuses bad input with `FhirValueError` (`FHIR_VALUE_ERROR_CODES`). Since 0.2.1 `toBigInt()` on a
  decimal with a huge exponent throws it too (`FHIR_DECIMAL_NOT_INTEGER` or `FHIR_DECIMAL_TOO_LARGE`),
  never a native `RangeError`.
- `validateResource(resource, options?)`: `{ valid, issues, toOperationOutcome() }`, with `profiles`
  from `loadStructureDefinition` or `defineFhirProfile` and an optional `terminology` service
  (`FhirTerminologyService`, the shapes of `@cosyte/terminology`).
- `readSafety(resource)` (status, `negations`, `safeToSummarize`) and `assertSafeToSummarize`
  (throws `FhirSafetyError` with `locations` only).
- `readObservationValue`, `readQuantity`, `readMedicationDoses`; `readBundle`, `buildBundleIndex`,
  `resolveReference`; `streamNdjson`, `parseNdjsonLine`.
- Model helpers `getProperty`, `getAllProperties`, `isList`, `resolvePath`; build a changed tree with
  `complex`, `list` and `primitive`. Errors `FhirCodecError`, `FhirXmlError`, `FhirSerializeError`,
  `FhirValueError`, `FhirInvalidProfileError`, `FhirPathError`.
- Every code starts `FHIR_` since 0.2.0, in `FHIR_WARNING_CODES`, `FHIR_FATAL_CODES`,
  `FHIR_VALIDATION_CODES`, `FHIR_SERIALIZE_ERROR_CODES` and `FHIR_NDJSON_ERROR_CODES`.
- Deprecated in 0.2.0 and removed in the next minor release: `resource` and `issues` on a parse
  result, `ReadResult`, `NdjsonRecord.issues`, `ISSUE_CODES`, `FATAL_CODES`, `XML_FATAL_CODES`,
  `VALIDATION_CODES`, `SERIALIZE_ERROR_CODES`, `NDJSON_ERROR_CODES`, `TerminologyService`,
  `defineProfile`, `InvalidProfileError`, `UnsupportedFhirPathError`, `ParseOptions`,
  `ParseLimits`, and every `*_SYSTEM` constant (now `*_URI`, such as `LOINC_URI`).

## Limits and known defects

- **`resolvePath` does not flatten a repeating last segment.** It flattens repeating elements it
  walks through, but when the final segment repeats it returns the list node itself
  (`kind: "list"`, members on `.items`). This holds in 0.2.1, and its JSDoc says so. On a
  Patient with two names, `name` and `name.given` return list nodes while `name.family` returns two
  values. Flatten with `isList` as in the example. `pathExists` is unaffected.
- FHIR R4 (`4.0.1`) only. R5 and DSTU2 can be read but are not validated against their own
  definitions; an R4B document reads and validates as R4. No typed per-resource models.
- No bundled terminology or US Core content: pass your own `profiles` and `terminology` service.
- A slicing discriminator the validator cannot decide is reported `FHIR_PROFILE_SLICE_UNCHECKED`
  and its slices' own constraints are not checked; a slice whose sliced element declares no
  `slicing` is `FHIR_PROFILE_SLICE_NO_SLICING`; a profile constraint it does not check is
  `FHIR_PROFILE_CONSTRAINT_UNCHECKED`. FHIRPath outside the supported subset is
  `FHIR_INVARIANT_UNCHECKED`. Never report any of these as a pass. `valid` ignores warnings, so
  read `issues` too.
- Do not change a parsed model in place: it is deep-frozen since 0.2.0, so an assignment throws in
  strict-mode code. Build a new tree with `complex`, `list` and `primitive`.
- A warning carries no severity since 0.2.0, and `FHIR_DECIMAL_PRECISION_AT_RISK` is returned in
  strict mode too: it reports a number kept exactly.
- A parsed resource can keep the parsed text in memory while it lives: strings of 13 or more
  characters are slices of the input. Copy what you keep, for example with `structuredClone`, or let
  the parsed result go.
- No spec-clean JSON from a model read out of XML, no unit conversion, and a transaction Bundle is
  read, never executed.
- `readSafety` fields such as `status` and `retracted` describe the root resource only; branch on
  `negations`, which covers `contained` resources and Bundle entries. A resource of a type the
  safety readout does not model is never reported safe to summarize.
- Upgrading from 0.1 changes code strings and the parse result shape: the 0.2.0 entry of the
  [changelog](https://github.com/cosyte/fhir/blob/main/CHANGELOG.md) lists each change with the
  search that finds it in your code.

## PHI handling

The README says to treat every document you hand this library as PHI.

- It works in memory only: no socket, no disk, no fetch, no terminology call unless you pass one in.
- Diagnostics carry no values: an issue is a code and a FHIRPath location, though a location can
  repeat an element name from the document. `FhirXmlError` and `FhirCodecError` carry a code and an
  offset or location, never input text; NDJSON failures report the line number, never its content.
  `FhirValueError` no longer quotes the number text.
- You own transport, storage, retention, access control, audit logging and every log line your code
  writes. Log issue codes and locations, never the resource or its values.
- Use synthetic resources in tests and examples. Never paste real patient data into prompts,
  fixtures or logs.

## Docs

- https://docs.cosyte.com/fhir/intro
- https://www.npmjs.com/package/@cosyte/fhir
- https://github.com/cosyte/fhir
- [references/REFERENCE.md](references/REFERENCE.md): API map by task, the model, issue and error
  code lists, profiles, the safety readout, Bundles and NDJSON, with short recipes.
