---
name: cosyte-dates
description: "Validates and converts the date parts that the @cosyte parsers return, with @cosyte/dates, without inventing precision or a timezone. Use when the user needs to turn an HL7 v2, X12, FHIR, C-CDA, NCPDP, ASTM or DICOM date or timestamp from a @cosyte parser into an ISO 8601 string, a Temporal value or an absolute instant; to validate a year, month, day, hour, minute, second, fraction and offsetMinutes object; to find a value's precision (a year-only date of birth stays a year); or to place a local time with no offset into a stated IANA zone. Not for parsing free-form or vendor date text, two-digit years, date arithmetic or locale formatting. To parse the message itself use the parser skill for its format, such as cosyte-hl7 or cosyte-x12."
license: MIT
metadata:
  package: "@cosyte/dates"
  version: "0.2.1"
  docs: "https://docs.cosyte.com/dates/intro"
---

# @cosyte/dates

Date and time utilities for the `@cosyte/*` healthcare parsers: precision-preserving conversion and
validation that never guesses a timezone. The parsers hand back spec-native date parts rather than
JavaScript `Date` objects; this package validates and converts those parts.

## When to use it

- "Convert this HL7 timestamp to ISO 8601 without losing precision."
- "Turn the parsed date of birth into a `Temporal.PlainDate`."
- "Is this date valid?", "February 29 in a non-leap year", "which component is wrong?"
- "Get an absolute instant from a timestamp that has no offset, in `America/New_York`."
- "What precision does this value have: year, day, minute?"

Use another skill when:

- You need to parse the message that carries the date: use the format's skill (cosyte-hl7,
  cosyte-x12, cosyte-fhir, cosyte-ccda, cosyte-ncpdp, cosyte-astm, cosyte-dicom). Since their
  0.2.0 releases `@cosyte/hl7`, `@cosyte/x12`, `@cosyte/ncpdp` and `@cosyte/astm` hand their date
  parts to this package and deprecate their own `toISO` and `toDate`; the format skill says how to
  get the parts.

## Install

```bash
npm install --save-exact @cosyte/dates
```

The README leads with `pnpm add --save-exact @cosyte/dates`: every release is a patch and a patch
can carry a breaking change, so pin the exact version. Node 22.0.0 or later. ESM only: there is no
CommonJS build, so `require()` will not load it. One runtime dependency, `temporal-polyfill`;
`Temporal` is re-exported from this package, so use that export rather than installing a second copy.

## Minimal example

Adapted from the README usage block (no real data; the dates are invented).

```ts
import {
  MissingZoneError,
  precisionOf,
  toISO,
  toInstant,
  toTemporal,
  validateParts,
} from "@cosyte/dates";

// A date that arrived as a year and nothing more. It stays a year. These dates are invented
// event dates; a date of birth or of service belongs to a person, so print its precision, not the
// date.
const reportYear = { year: 2024 };
console.log(toISO(reportYear), "| precision:", precisionOf(reportYear));

// A calendar date. No midnight is invented and no zone is attached.
const reportDate = { year: 2024, month: 5, day: 7 };
console.log(toISO(reportDate), "| Temporal:", toTemporal(reportDate).constructor.name);

// A timestamp whose sender stated its offset. The offset is kept exactly.
const collected = { year: 2024, month: 5, day: 7, hour: 13, minute: 45, offsetMinutes: 330 };
console.log(toISO(collected), "->", toInstant(collected).toString());

// The same timestamp with no offset. Nothing guesses one.
const unknownZone = { year: 2024, month: 5, day: 7, hour: 13, minute: 45 };
try {
  toInstant(unknownZone);
} catch (error) {
  if (error instanceof MissingZoneError) console.log(error.name);
}

// Supplying the zone is the caller's decision.
console.log(toInstant(unknownZone, { timeZone: "America/New_York" }).toString());

// A date that does not exist is refused, and says which rule it broke. Log the code.
const result = validateParts({ year: 2025, month: 2, day: 29 });
console.log(result.valid ? "valid" : result.issues[0]?.code);
```

The README shows lines like these for the year, date, offset, missing-zone and invalid-date cases,
identical under every host `TZ`. The dates here are invented event dates, not the README's; the
zoned line and the printed issue code are our additions. This is what the snippet prints, run
against the published package:

```text
2024 | precision: year
2024-05-07 | Temporal: PlainDate
2024-05-07T13:45+05:30 -> 2024-05-07T08:15:00Z
MissingZoneError
2024-05-07T17:45:00Z
DATES_NO_SUCH_CALENDAR_DATE
```

## Key API

- `validateParts(value)`: checks a value against the parts contract. Never throws; returns every
  fault (`{ valid, issues }`), frozen. Each issue has a `component`, a `message` and a `code` from
  `DATES_ISSUE_CODES`, UPPER_SNAKE with the `DATES_` prefix since 0.2.0 (`DATES_OUT_OF_RANGE`, not
  `out-of-range`); `DATES_LEGACY_ISSUE_CODES` maps each old value to its new code, deprecated.
- `isValidParts(value)`: the same check as a type guard. `assertValidParts(value)`: returns the
  parts or throws `DatePartsError`.
- `precisionOf(value)`: the least significant present component, `'year'` through `'fraction'`.
- `toISO(value)`: ISO 8601 at the value's own precision (`1988`, `1988-05`, `1988-05-07T13:45+05:30`).
- `toTemporal(value)`: the narrowest Temporal type that carries what the value states
  (`PlainYearMonth`, `PlainDate`, `PlainDateTime`, or `ZonedDateTime` when it has an offset).
- `toZonedDateTime(value, options?)` and `toInstant(value, options?)`: need a time of day and a
  zone. `options` is `{ timeZone?: string; offsetMinutes?: number }` and applies only when the value
  has no `offsetMinutes` of its own.
- `Temporal`: the re-exported Temporal implementation.
- Errors: `DatePartsError` (carries `issues`), `MissingZoneError`, `PrecisionError`,
  `AmbiguousLocalTimeError` (a local time that does not exist or exists twice in the named zone).
  Each carries a `code` from `DATES_ERROR_CODES` (`DATES_INVALID_PARTS`, `DATES_MISSING_ZONE`,
  `DATES_INSUFFICIENT_PRECISION`, `DATES_AMBIGUOUS_LOCAL_TIME`).

## Limits and known defects

From the README, deliberately not handled:

- No parsing of vendor date text: input is the parts object a `@cosyte/*` parser already produced.
- No two-digit years, ever, and no century window.
- No arithmetic, comparison or formatting helpers: convert with `toTemporal()` and use Temporal.
- No locale-aware output: `toISO()` renders ISO 8601 only.
- Years 1000 to 9999 only, proleptic Gregorian calendar, no leap seconds.
- `fraction` is whole nanoseconds; finer detail is refused with `DATES_FINER_THAN_NANOSECOND`, not
  rounded.
- Zone abbreviations such as `CST` are not accepted: pass an IANA identifier or a numeric offset.
- `toTemporal()` throws for a year-only value, because Temporal has no year-only type.
- `month` is 1 to 12 (spec-native), not JavaScript's 0 to 11.
- An absent `offsetMinutes` means unknown. It does not mean UTC and it does not mean the host zone.
  Do not "fix" a `MissingZoneError` by assuming UTC; ask where the data came from.

We have no known defects on record for this package.

## PHI handling

From the README: a date of birth is PHI. The package writes nothing anywhere (no logging, telemetry,
files or network, nothing to stdout or stderr), retains nothing between calls, and refuses rather
than guesses. No diagnostic quotes the value: a message names the component at fault, the rule it
broke and the range the contract gives it. An `AmbiguousLocalTimeError` names the zone you passed,
and an unknown `timeZone` option is quoted back only when it is printable ASCII text of at most 64
characters; any other value is withheld whole (since 0.2.1). Log the issue or error `code`.

Use invented dates in tests and examples. Never paste real patient data into prompts, fixtures or
logs.

## Docs

- Documentation: https://docs.cosyte.com/dates/intro
- npm: https://www.npmjs.com/package/@cosyte/dates
- Source: https://github.com/cosyte/dates
