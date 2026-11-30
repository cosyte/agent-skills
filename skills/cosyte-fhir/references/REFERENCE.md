# @cosyte/fhir reference (0.2.1)

Everything here comes from the published 0.2.1 README and type declarations and the 0.2.0 and
0.2.1 changelog entries. The package exports a few hundred names from its main entry point; this page
groups the ones most tasks need. Check `node_modules/@cosyte/fhir/dist/index.d.ts` for the rest.
Every code starts `FHIR_` since 0.2.0.

## The model

- `FhirNode` is one of three immutable kinds, discriminated on `kind`:
  - `FhirComplex` (`kind: "complex"`): `properties`, an insertion-ordered list of `{ name, value }`.
    A repeated property name in a non-conformant document keeps the first in `properties` and the
    rest in `duplicates`.
  - `FhirList` (`kind: "list"`): `items`, a repeating element.
  - `FhirPrimitive` (`kind: "primitive"`): `value` (`string`, `boolean`, `FhirDecimal`, or
    `undefined` when only metadata is present), plus `id` and `extension`.
- Type guards: `isComplex`, `isList`, `isPrimitive`. Constructors: `complex`, `list`, `primitive`.
  A parsed tree is deep-frozen since 0.2.0: build a changed tree with the constructors.
- `getProperty(node, name)` returns the first value for a name; `getAllProperties(node, name)`
  returns every value including shadowed duplicates. `resourceType(node)` reads the type.
- `codeOf(node, preferredSystem?)`, `codingsOf(node)`, `hasCoding(node, system, code)` read codes.
- `FhirDecimal` keeps `raw`; `equals` is precision-sensitive (`0.010` is not `0.01`), `equalsValue`
  compares quantity only, `toBigInt` is exact for integer values, `toNumber` is the explicit lossy
  escape. `FhirInteger64` keeps the full 64-bit range as text with a `toBigInt()` view. `decimal()`,
  `integer64()` and `toBigInt()` refuse bad input with `FhirValueError`, coded from
  `FHIR_VALUE_ERROR_CODES`, whose message does not quote the number text. Since 0.2.1 a decimal
  whose exponent leaves a fraction gives `FHIR_DECIMAL_NOT_INTEGER` and one too large to hold as a
  `bigint` gives `FHIR_DECIMAL_TOO_LARGE`, where a native `RangeError` was thrown before.
- `resolvePath(node, path)` and `pathExists(node, path)` walk dotted element paths with `[x]` choice
  suffixes (no functions, no filters). In 0.2.0 a repeating last segment comes back as the list node,
  not its items; flatten with `isList(node) ? node.items : [node]`.

## Read and write

- `parseResource(input: string | RawJson, options?)`: the resource itself, a `FhirResource`, with
  frozen `warnings`. Options (`FhirParseOptions`): `strict`, `limits`. Lenient: an unexpected shape
  is preserved and flagged. Throws `FhirCodecError` (`code`, `expression`, `offset`) for
  `FHIR_MALFORMED_JSON`, `FHIR_PRIMITIVE_EXTENSION_MISALIGNED` and `FHIR_MAX_DEPTH_EXCEEDED`
  (`FHIR_FATAL_CODES`).
- `parseResourceXml(input, options?)`: the same result. Accepts plain XML only and throws
  `FhirXmlError` (`code`, `offset`) for `FHIR_MALFORMED_XML`, `FHIR_DTD_FORBIDDEN`,
  `FHIR_UNDEFINED_ENTITY`, `FHIR_MAX_DEPTH_EXCEEDED` (also `FHIR_FATAL_CODES`). It performs no I/O
  and resolves no URI.
- The 0.1 shape `const { resource, issues } = parseResource(text)` still works in 0.2.0: `resource`
  and `issues` are deprecated, non-enumerable properties of the result.
- The `offset` on `FhirCodecError` and `FhirXmlError` is an index into the input string in UTF-16
  code units, not a byte offset; the two differ once a non-ASCII character precedes the failure.
- Read warnings (`FHIR_WARNING_CODES`): `FHIR_DECIMAL_PRECISION_AT_RISK`, `FHIR_UNKNOWN_PROPERTY`,
  `FHIR_UNEXPECTED_XML_CONTENT`, `FHIR_DUPLICATE_PROPERTY`, `FHIR_NESTED_ARRAY`,
  `FHIR_MISPLACED_PRIMITIVE_EXTENSION`, `FHIR_MIXED_XML_SPELLING`, `FHIR_UNDEFINED_JSON_NULL`. Each
  is `{ code, message, position: { expression } }`, with no severity.
- `serializeResource(node)` writes compact FHIR JSON; `serializeResourceXml(node)` writes XML. Both
  throw `FhirSerializeError` with a `FHIR_SERIALIZE_ERROR_CODES` code when a model cannot be written
  faithfully, including an element the XML reader read from another namespace. JSON written from a
  model read out of XML is not guaranteed spec-clean.
- `nodesEquivalent(a, b)` compares a JSON-read model with an XML-read one.

## Validate

- `validateResource(resource, options?)` returns `{ issues, valid, toOperationOutcome }`. `valid` is
  `true` when there is no `error` or `fatal` finding.
- `ValidateOptions`: `mode` (`"lenient"` default, `"strict"` makes unknown elements errors),
  `profiles` (`StructureDefinition[]`), `terminology` (`FhirTerminologyService`), `bindings`,
  `schemas`, `registry` (a schema registry built once with `buildRegistry(schemas)`), `resolveBase`
  (to snapshot a differential-only profile).
- `ValidationIssue`: `code`, `severity` (`fatal`, `error`, `warning`, `information`), `type` (the R4
  `IssueType`), `expression`, and `constraint` for invariant findings.
- `toOperationOutcome(issues)` builds a value-free `OperationOutcome`; with no findings it emits one
  `information` all-clear issue.
- Layers: structure, cardinality, value domains, R4 constraints on the modeled types (among them
  AllergyIntolerance, Condition, DiagnosticReport, Immunization, MedicationRequest,
  MedicationStatement, Observation and Patient, and the element tables of Encounter, Procedure and
  DocumentReference), the R4 narrative rules on `Narrative.div`, Quantity and UCUM shape, binding
  strength, and your profiles (fixed and pattern values, must-support, slicing, cardinality, type,
  reference target, length and value bounds, FHIRPath invariants).
- `FHIR_VALIDATION_CODES` (51 in 0.2.1): `FHIR_UNKNOWN_ELEMENT`, `FHIR_RESOURCE_TYPE_UNKNOWN`,
  `FHIR_RESOURCE_NOT_MODELED`, `FHIR_TYPE_MISMATCH`, `FHIR_CHOICE_AMBIGUOUS`,
  `FHIR_CARDINALITY_MIN`, `FHIR_CARDINALITY_MAX`, `FHIR_PRIMITIVE_INVALID`, `FHIR_CODE_INVALID`,
  `FHIR_UNHANDLED_MODIFIER_EXTENSION`, `FHIR_DUPLICATE_PROPERTY`, `FHIR_ARRAY_WRAPPED_SCALAR`,
  `FHIR_ARRAY_WRAPPED_CHOICE`, `FHIR_NESTED_ARRAY`, `FHIR_DROPPED_ELEMENT_TEXT`,
  `FHIR_ABSENCE_MARKER_CONFLICT`, `FHIR_ABSENCE_MARKER_UNREADABLE`, `FHIR_RETRACTED_RESOURCE`,
  `FHIR_INVARIANT_VIOLATED`, `FHIR_INVARIANT_UNCHECKED`, `FHIR_UCUM_UNIT_UNRECOGNIZED`,
  `FHIR_VITAL_SIGN_UNIT_NONCONFORMANT`, `FHIR_VALUE_TYPE_UNEXPECTED`, `FHIR_CODE_SYSTEM_UNKNOWN`,
  `FHIR_CODE_SYSTEM_UNEXPECTED`, `FHIR_CODE_NOT_IN_VALUESET`, `FHIR_PROFILE_SLICE_UNMATCHED`,
  `FHIR_PROFILE_SLICE_UNCHECKED`, `FHIR_PROFILE_SLICE_NO_SLICING`, `FHIR_MUST_SUPPORT_ABSENT`,
  `FHIR_PROFILE_VERSION_MISMATCH`, `FHIR_PROFILE_FIXED_MISMATCH`, `FHIR_PROFILE_PATTERN_MISMATCH`,
  `FHIR_PROFILE_TYPE_MISMATCH`, `FHIR_PROFILE_REFERENCE_TARGET_MISMATCH`, `FHIR_PROFILE_MAX_LENGTH`,
  `FHIR_PROFILE_MIN_VALUE`, `FHIR_PROFILE_MAX_VALUE`, `FHIR_PROFILE_CONSTRAINT_UNCHECKED`,
  `FHIR_REFERENCE_UNRESOLVED`, `FHIR_CONTAINED_CYCLE`, `FHIR_FULLURL_ID_MISMATCH`,
  `FHIR_CONTAINED_ID_DUPLICATE`, `FHIR_FULLURL_DUPLICATE`, and seven narrative codes
  (`FHIR_NARRATIVE_UNREADABLE`, `FHIR_NARRATIVE_ROOT_INVALID`, `FHIR_NARRATIVE_ELEMENT_ILLEGAL`,
  `FHIR_NARRATIVE_ATTRIBUTE_ILLEGAL`, `FHIR_NARRATIVE_ACTIVE_CONTENT`,
  `FHIR_NARRATIVE_BLOCK_IN_PARAGRAPH`, `FHIR_NARRATIVE_EMPTY`).
- `FHIR_INVARIANT_UNCHECKED`, `FHIR_PROFILE_SLICE_UNCHECKED`, `FHIR_PROFILE_SLICE_NO_SLICING` and
  `FHIR_PROFILE_CONSTRAINT_UNCHECKED` mean "not evaluated". Never report them as a pass.

### Profiles

- `loadStructureDefinition(resource)` reads a parsed `StructureDefinition` (for example a US Core
  profile you supply); it returns `undefined` when the resource is not one or lacks a `type`.
- `defineFhirProfile(spec)` authors one in code; it throws `FhirInvalidProfileError` (code
  `FHIR_PROFILE_SPEC_INVALID`) on a malformed spec. `defineProfile` and `InvalidProfileError` are
  deprecated aliases in 0.2.0.

```ts
import { defineFhirProfile, parseResource, primitive, validateResource } from "@cosyte/fhir";

const finalOnly = defineFhirProfile({
  url: "http://example.org/StructureDefinition/final-observation",
  type: "Observation",
  differential: [{ path: "Observation.status", fixed: { type: "Code", value: primitive("final") } }],
});

const resource = parseResource('{"resourceType":"Observation","status":"preliminary"}');
const result = validateResource(resource, { profiles: [finalOnly] });
console.log(result.issues.map((issue) => issue.code)); // includes "FHIR_PROFILE_FIXED_MISMATCH"
```

### A terminology service of your own

None is bundled. A `FhirTerminologyService` takes the shapes of `@cosyte/terminology`:
`validateCodeInValueSet({ system, code }, valueSet)` is synchronous and answers
`{ undetermined: false, result }` or `{ undetermined: true }`. The 0.1 `TerminologyService` shape
is still accepted in 0.2.0, deprecated.

```ts
import { parseResource, validateResource, type FhirTerminologyService } from "@cosyte/fhir";

// Stand-in for your own value-set content, keyed by value set URL.
const members = new Map<string, ReadonlySet<string>>([
  ["http://example.org/ValueSet/demo", new Set(["http://loinc.org|8480-6"])],
]);

const terminology: FhirTerminologyService = {
  validateCodeInValueSet: ({ system, code }, valueSet) => {
    const expansion = members.get(valueSet);
    if (expansion === undefined) return { undetermined: true };
    return { undetermined: false, result: expansion.has(`${system}|${code}`) };
  },
};

export function validateWithTerminology(json: string) {
  return validateResource(parseResource(json), { terminology });
}
```

## Safety readout

- `readSafety(resource)` never reports a resource of a type it does not model, or an element the
  FHIR definitions do not define, as safe to summarize. It returns a `SafetyReadout`:
  `resourceType`, `status`, `clinicalStatus`,
  `verificationStatus`, `doNotPerform`, `retracted`, `noKnownAllergy`, `negations`,
  `unhandledModifierExtensions`, `modifierElements`, `intents`, `datatypeUses`, location lists for
  unreadable or ambiguous shapes, and `safeToSummarize`.
- `negations` holds `NegationKind`s: `refuted`, `no-known-allergy`, `do-not-perform`, `not-taken`,
  `not-done`, `entered-in-error`. It covers the whole document, including `contained` resources and
  Bundle entries. The single-valued fields (`status`, `doNotPerform`, `retracted` and the rest) read
  the root resource only.
- `assertSafeToSummarize(resourceOrReadout)` throws `FhirSafetyError` (`locations` only) when the
  resource carries a `modifierExtension` it does not understand, a modifier element, a repeated
  property name, an array-wrapped single value, a nested array, dropped XML text, an unreadable
  boolean, negation code, intent or `use`, or a conflicting or unreadable absence marker.
- Constants for the codes it reads: `REFUTED`, `ENTERED_IN_ERROR`, `NOT_DONE`, `NOT_TAKEN`,
  `NO_KNOWN_ALLERGY`, `KNOWN_MODIFIER_EXTENSION_URLS`.

## Measured values

- `readObservationValue(node)` returns `{ type, property, node, quantity, ambiguous, encodingIssue }`
  or `undefined` when there is no `value[x]`. `type` is one of `OBSERVATION_VALUE_TYPES` (eleven
  variants); `quantity` is set only when `type === "Quantity"`. It works on a `component` too.
- `readQuantity(node)` returns `{ value, comparator, unit, system, code }`. Compare on `code` (UCUM),
  not on the display `unit`. `value` is `undefined` when no readable magnitude is found, including
  text outside the R4 decimal lexical space, and nothing is raised in that case.
- `readMedicationDoses(resource, resourceType(resource))` reads MedicationRequest and
  MedicationStatement dose quantities.
- `readReferenceRanges(observation)` and `readInterpretations(observation)` surface what the
  document says; no abnormal flag is ever computed.
- `validateUcumShape(code)` checks UCUM shape only, not that the unit exists. No unit is converted.

## Bundles and references

- `readBundle(bundle)` returns `{ type, processing, atomic, total, entries }`; `atomic` is `true`
  only for a `transaction`. `total` stays a string. Nothing is executed.
- `buildBundleIndex(bundle)` and `containedIndex(resource)` build closures;
  `resolveReference(reference, { bundle, contained })` answers `resolved` (with `target`),
  `unresolved` (a local miss, or an id or `fullUrl` that names more than one resource) or
  `external` (outside the closure, not a defect).
- `hasContainedCycle(resource)` detects `contained` reference cycles without following them.

```ts
import { buildBundleIndex, parseResource, readBundle, resolveReference } from "@cosyte/fhir";

const resource = parseResource(
  '{"resourceType":"Bundle","type":"transaction","entry":[' +
    '{"fullUrl":"urn:uuid:1","resource":{"resourceType":"Patient","id":"1"},' +
    '"request":{"method":"POST","url":"Patient"}}]}',
);

const bundle = readBundle(resource);
console.log(bundle.atomic, bundle.entries[0]?.requestMethod); // true "POST"
console.log(resolveReference("urn:uuid:1", { bundle: buildBundleIndex(resource) }).status);
```

## Bulk Data NDJSON

- `streamNdjson(source, { maxLineBytes? })` reads any async or sync iterable of `string` or
  `Uint8Array` chunks (a Node `Readable`, a web stream, a generator) and yields one `NdjsonRecord`
  per non-blank line without loading the whole file. `maxLineBytes` defaults to 16 MiB.
- A record has `line` and either `resource` (read its `warnings`; `issues` is deprecated) or
  `error` (`line`, `code`, `message`). `FHIR_NDJSON_ERROR_CODES`: `FHIR_NDJSON_MALFORMED_JSON`,
  `FHIR_NDJSON_NOT_A_RESOURCE`, `FHIR_NDJSON_LINE_TOO_LONG`. A bad line never stops the stream and
  its content is never reported.
- `parseNdjsonLine(line, lineNumber?)` does the same for one line and never throws.

```ts
import { streamNdjson } from "@cosyte/fhir";

// `chunks` can be a Node Readable such as fs.createReadStream(path).
export async function countResources(chunks: AsyncIterable<string | Uint8Array>): Promise<number> {
  let count = 0;
  for await (const record of streamNdjson(chunks)) {
    if (record.error) console.warn("bad line", record.error.line, record.error.code);
    else if (record.resource) count += 1;
  }
  return count;
}
```
