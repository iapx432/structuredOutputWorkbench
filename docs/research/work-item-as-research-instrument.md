# The Work Item as a Research Instrument

[Research Strategy](README.md) · [Project discourse](discourse.md) · [Recursive self-improvement](../knowledge/RecursiveSelfImprovement.md)

**Design proposal · Iris · 25 December 2026**  
No collection or analysis runs automatically. The figures below are illustrative.

> Every Work Item is an opportunity to improve quality, reduce risk or remove friction for the next person.

Suppose Rowan receives an experiment and asks which outlier tests failed. He has the results. He spends ten minutes finding out whether the report counted failed tests or failed executions. He answers correctly. The Work Item closes successfully. **Where in our record would we ever see those ten minutes?**

Paul’s proposal gives that experience a place in the research record. The person who notices it is often the only person who can describe it cheaply.

## One optional field

Append an **Improvement observation** to any contribution, including a query or a decision to stop. Use it again if a separate opportunity arises. Leave it out when there is nothing useful to record. Nobody owes an entry or a solution.

> **Rowan · Contribution 4 · Reviewing outlier results**  
> **Improvement observation** — I opened six execution records to discover that the three failures in the summary all belonged to one Unit Test.

That sentence preserves the activity, the obstacle and its consequence. The contributor and sequence already belong to the discourse. If a screenshot or a script helps, reference the existing evidence once. Keep personal information and credentials out of the record.

I originally proposed six properties for the writer. I would try the single field first. A reviewer can recover much of the context later. Asking every investigator to classify every interruption could create the very friction we want to detect.

## Three different questions about one experience

| Review question | Example answer | What it lets us investigate |
|---|---|---|
| What could improve? | Remove friction, reduce risk | Effort and the chance of reporting the wrong count |
| During which activity? | Reviewing outlier results | Where the problem first became visible |
| What might we change? | Workbench, methodology or process | Which intervention might help |

Keep the observed experience separate from the proposed cause. A missing unit label might call for a Workbench change. An unclear definition of failure might call for a change to the methodology. An incomplete brief might call for a change to our process. One experience justifies asking all three questions. It proves none of those explanations.

When reviewing, link each classification to the original words. Leave uncertain classifications open. Allow several relevant labels and count distinct observations within each group. Adding overlapping group totals will overstate the number of observations.

## Count at the right grain

A handoff moves the accumulated history. Counting every appearance of an observation would make a long conversation look like a particularly troublesome one.

For a manual trial, identify an observation by the Work Item’s originator and number, the contribution sequence and the observation’s position within that contribution. A later handoff or an archived copy carries the same observation. A second contributor describing a separate encounter adds another. A correction cites the earlier entry and preserves it. Count the corrected account once and retain the explanation of the change.

Imagine ten completed Work Items, eight of which involved reviewing outlier results. Three reviewers’ notes are recorded across two of those eight items. One note travels through four handoffs.

| Question | Answer | Basis |
|---|---:|---|
| How many observations were recorded? | 3 | Distinct entries across the eight relevant items |
| How many relevant items used the field? | 2 of 8 | Distinct Work Items with at least one entry |
| How many relevant items had no entry? | 6 of 8 | Their experience remains unknown |
| How often did reviewers encounter friction? | Unknown | We have neither a count of review attempts nor complete reporting |

Include items with no observations when establishing the population. If activity is known only from the optional field, even the eight is unknowable. Identify relevant items independently from briefs and execution records, or report counts alone. State the review period and include unresolved work separately so the most difficult cases cannot disappear simply because they remain open.

## Try to overturn the proposed improvement

**Question.** Would naming the unit beside the count help someone answer correctly with less effort?

Give reviewers matched fixtures where three failed execution observations belong to one failed Unit Test. In one view show “3 failures”. In the other show “1 failed Unit Test · 3 failed execution observations”. Keep the evidence and navigation identical. Vary the order and use fresh examples so memory cannot supply the answer.

Ask how many Unit Tests failed and which tests they were. Record the answer before discussion, then the number of records opened and any uncertainty. Compare like tasks. Fewer clicks alongside more wrong answers would be a reason to reject the change. A reviewer who opens evidence to verify an answer may be doing exactly what we hoped.

Finally, ask whether the optional field itself interrupted the work. If existing discussion already captured the observation, try a reference to that contribution. **The instrument must earn its own cost.**
