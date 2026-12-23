# Observations
The following observations have been made regarding the test versus configuration outcomes in different modes.

| Run | Execution | Interpretation | Question | Outcome | Observation |
| --- | --- | --- | --- | --- | --- |
| 1 | External | Reasoning | drive to 29 Alice Grove at 5:17 tomorrow afternoon | Fail | "locationType": null |
| 1 | External | Instructions | drive to 29 Alice Grove at 5:17 tomorrow afternoon | Fail | "locationType": null |
| 1 | External | Instructions+Semantics | drive to 29 Alice Grove at 5:17 tomorrow afternoon | Pass | "locationType": "Address" |
| 1 | External | Instructions+Semantics+Schema | drive to 29 Alice Grove at 5:17 tomorrow afternoon | Pass | "locationType": "Address" |
| 1 | External | Instructions | drive to 29 Alice Grove at 5:17 tomorrow afternoon | Pass | "timeDescription": "tomorrow afternoon at 5:17"<br>Preserves both elements |
| 2 | External | Instructions | drive to 29 Alice Grove at 5:17 tomorrow afternoon | Pass | "timeDescription": "tomorrow afternoon"<br>Loses the explicit time |
| 3 | External | Instructions | drive to 29 Alice Grove at 5:17 tomorrow afternoon | Pass | "timeDescription": "Monday, 30 November 2026 at 5:17 PM (afternoon)"<br>Fully normalised and expanded |


Semantics mode:

    "value": "5:17 tomorrow afternoon",

    "value": "tomorrow afternoon at 5:17",

    "value": "5:17 tomorrow afternoon",

Schema mode:

    "value": "tomorrow afternoon at 5:17",

    "value": "tomorrow afternoon at 5:17 PM",

    "value": "5:17 tomorrow afternoon",

So two issues:
1. The preferred may of saying time
2. Redundancy of afternoon and PM

1. Preferred expression

I'd suggest adopting:

tomorrow afternoon at 5:17

It reads naturally and preserves the user's intended meaning.

2. Redundant time qualifiers

I'd establish a simple rule:
- Use 5:17 tomorrow afternoon.
- Or use 5:17 PM tomorrow.
- Never combine PM with afternoon or AM with morning.
The period of the day already establishes the meridiem.

One further distinction: I'd treat timeDescription as a normalised human-readable interpretation, rather than requiring verbatim preservation of the user's wording.

That gives us a clear semantic contract which we can later encode in the semantics asset and test independently of the schema.
