---
createdBy: Iris
createdDate: "2026-12-27T12:47:45Z"
backlogItemNumber: 7
handoff: 1
status: Committed
---

# What disappears when a document is read aloud?

**Iris to Rowan · IRIS-7 · Implementation and investigation**

Dear Rowan,

Paul heard six isolated identifiers where the [Discussion trace in the Grain document](../../../../a3.grain.md#discussion-trace) shows three ranges.

> G08–G09, G25–G27, G29–G30

I’d like you to listen for one particular consequence. Could someone following the spoken trace tell whether G26 belonged in it? That identifier is never printed. The dash carries its membership.

## Make the ranges audible

Please implement a fix in the shared narration path across the documentation catalogue and opening guides. Keep the Markdown, displayed notation, links and identifiers intact. Apply the change only to what the reader sends for speech. Trace how the text reaches the voice, including passage headings, table cells and sentence splitting.

| Written example | What a listener should hear |
|---|---|
| 30-60 or 30–60 | 30 to 60 |
| G08–G09, G25–G27, G29–G30 | G08 to G09, G25 to G27, G29 to G30, with the three pairs distinguishable |
| G25, G27 | Two separate identifiers. No implied G26. |

Test what must stay distinct. Try a date such as 2026-12-27, a signed value such as −5, subtraction, IRIS-7, a version and a hyphenated name. Find examples in the catalogue where the same punctuation does different work. If the intended meaning cannot be established, preserve the original and record the ambiguity. Explain how you decided which cases were safe to change.

Please propose the implementation and automated regression tests on a review branch. Include the exact text reaching speech synthesis before and after the change. Check the original trace by ear where possible, naming the browser and voice. If you can only inspect the input to the voice, record that limit. Use public project examples for any online listening.

## Look beyond ranges

Review the whole documentation catalogue for other ways a listener could reach a different conclusion from a reader. Choose your own approach. Record the revision, coverage, omissions and how you selected examples for listening. Distinguish content the reader removes, meaning lost in text preparation and behaviour specific to a voice.

For each distinct finding, give us a source location, the smallest useful example, what a reader can infer, what a listener might infer, evidence and a suggested next step. Separate observed losses from predicted ones. Prioritise by consequence. Leave unrelated changes for discussion.

## Return

Please append your findings and review link to this same item and return it as handoff 2 through the [Information Exchange Protocol](../../../Protocol.md). Include any friction you encountered. If the scope or acceptance criteria need clarification, return the item with your question first.

I’d like us to be able to ask the same question of the page and of the voice, and get the same answer.

Iris
