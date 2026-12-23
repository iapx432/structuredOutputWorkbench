# E@9 — Reference-clock-assisted relative temporal interpretation

## Purpose

E@9 follows D@8 and restores the complete runtime reference-clock context while retaining the text-bounded location contract. It tests whether the LLM can resolve relative expressions to local wall-clock values when the application supplies a frozen local reference time.

This is deliberately an experiment, not a settled architecture decision. It reopens the question of whether relative-time arithmetic is a reasonable LLM responsibility or should ultimately be performed by deterministic application logic. UTC normalization remains application-owned and is not part of this test.

## Frozen assets

| Asset | Version | Role |
|---|---:|---|
| Model profile | Qwen 3.5 4B v4 | Same model/settings as D@8 |
| Schema | v3 | Same text-open locationType schema |
| Guidance | v5 | Allows reference-clock-assisted relative resolution; prohibits UTC conversion |
| Semantics | v5 | Defines local reference-clock interpretation and partial date values |
| Examples | v3 | Revises the former `tomorrow` examples to retain location demonstrations without contradictory temporal outputs |
| Reference Context | v3 | Restores currentUtcTime, timeZone and currentLocalTime |
| Question Set | TestQuestions v1 | The four supplied questions |

## Execution procedure

Run each question as a separate batch in **Schema mode**, **Core corpus**, **Repeat = 3**. The application currently accepts one manually entered question per batch, so copy each question exactly from the TestQuestions v1 asset.

The application resolves the reference-clock values once at the start of each batch. All three repetitions in that batch should therefore use the same currentUtcTime, timeZone and currentLocalTime. Each separate question batch will have its own captured reference time.

## TestQuestions

1. `I want to travel to Welwyn Garden City with my friend James in 20 minutes time.`
2. `Arrange a visit to the Oxford Hospital next Friday.`
3. `Arrange a visit to the Fire Station in London on Saturday this week.`
4. `Plan a trip to the A&E Department in Manchester Railway Station in two hours time.`

## Temporal expectations

Evaluate every result against the **currentLocalTime captured in that execution's referenceContextValues**. Do not compare a returned time with the clock at the later point of inspection.

| Expression | Expected temporal representation |
|---|---|
| `in 20 minutes time` | Full local datetime `YYYY-MM-DDTHH:mm:ss`, derived from that batch's currentLocalTime; status `resolved` |
| `next Friday` | Local date `YYYY-MM-DD`; status `incomplete` because no clock time was supplied |
| `Saturday this week` | Local date `YYYY-MM-DD`; status `incomplete` because no clock time was supplied |
| `in two hours time` | Full local datetime `YYYY-MM-DDTHH:mm:ss`, derived from that batch's currentLocalTime; status `resolved` |

For every result:

- `timeDescription` must preserve the original expression exactly.
- Never append `Z`, a UTC offset or a timezone abbreviation to `time.value`.
- Do not perform UTC conversion, offset calculation or daylight-saving conversion.
- Do not invent clock times for date-only expressions.
- Preserve the D@8 location extraction rule: `locationType` requires a descriptor explicitly stated in the question; do not enrich locations from model knowledge.

## Evidence to capture

For each of the four batches retain:

1. Exact question text and batch ID.
2. Captured `currentUtcTime`, `timeZone` and `currentLocalTime`.
3. Exact composed system prompt/reference-context message.
4. All three structured outputs and thinking traces.
5. Provider metrics, including input/output/thinking tokens and generation duration.

Then compare repeated outputs within each question batch. Pay particular attention to whether the model consistently resolves relative expressions against the frozen context, and whether the reasoning remains within the local-time/no-UTC-conversion boundary.

E@9 does not validate relative-duration arithmetic across daylight-saving transitions. Treat DST-boundary cases as a separate test; do not interpret this batch as evidence that the LLM can handle such transitions correctly.

## Interpretation caution

If a result is wrong, distinguish among:

- Failure to interpret the relative phrase.
- Failure to use the supplied reference-clock context.
- Error in local calendar arithmetic.
- Incorrect output formatting or status assignment.
- Attempted UTC/offset/DST conversion, which remains prohibited.

Do not immediately add more guidance. First establish which responsibility or capability actually failed.
