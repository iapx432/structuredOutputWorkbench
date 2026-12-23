# Delivery and subscriptions

[Workbench Knowledge Backbone](WorkbenchKnowledgeBackbone.md) · A3 option for discussion

## When immediacy helps

An inspector is open on a Schema property while an analysis finishes elsewhere. A new result could be useful immediately. The user is typing, so the best response might be a small indication that evidence is available. A live instrument monitoring an execution batch might instead need an updated count. A comparison pinned to a frozen population must keep showing the same numbers.

**Who knows that something changed, who cares, and who decides what to refresh?** The producer knows what completed. The subscriber knows the purpose of its view. The application knows the current owner, access rights and selection. An event lets them cooperate without the producer reaching into the UI.

| Situation | Delivery worth considering | User-visible outcome |
| --- | --- | --- |
| Open a help topic or inspect an old result | Direct read | The requested version opens immediately |
| Wait for one specific Design Buddy request | Completion callback or job notification | A subtle bubble marks the requested answer ready |
| Several views care about the same new evidence | Scoped publish–subscribe | Each view can refresh, mark itself out of date or ignore the event |
| Monitor an active batch | Coalesced progress and occasional authoritative reads | Counts advance without rebuilding a chart for every observation |
| Review a fixed comparison | Keep the existing population pinned | Offer newer evidence as a separate choice |
| Reopen after disconnect | Reconcile against current authorised state | Recover missed completions without relying on a live connection |

For one caller waiting on one operation, a direct response is enough. The case for publish–subscribe grows when independently developed consumers need timely delivery and the producer should be unaware of them. A local event dispatch, polling a job record and a server stream have different lifetimes. The transport decision can wait for evidence about latency, concurrent views, disconnected sessions and server-side work.

## One example from publication to use

1. An analysis result R8 becomes durably available for population P7 on Schema S3. Publish an availability event only after the result can be read. If publishing fails, later reconciliation can still discover R8.
2. The application matches interested subscribers within the permitted owner and scope. It can use the relationship between R8 and S3 to discover a relevant design point. This relationship says nothing by itself about a new draft.
3. An instrument on P7 can offer R8 for inspection. A live summary can request a fresh aggregate. An editor on a draft derived from S3 can signal “New evidence for S3”. A sealed comparison retains its original inputs.
4. On opening the indication, reacquire the authorised result by identity. Show its revision, grain and basis. Preserve the user's draft and return position.
5. A Design Buddy answer already in progress keeps its captured inputs. Offer a fresh request if the user wants R8 considered. Never silently splice new facts into a request already issued.

A small illustrative notification might contain the following fields. This is a design example, with no commitment to a message broker or wire format.

~~~json
{
  "eventId": "event-41",
  "kind": "analysis.resultAvailable",
  "owner": "user-domain/D1",
  "producer": "availability-inspector",
  "subject": {"schemaRevision": "S3", "population": "P7"},
  "resultRef": "R8",
  "jobRef": "J12",
  "sequenceWithinJob": 4
}
~~~

Route the minimum permitted information. A notification can itself disclose sensitive facts. Enforce scope before delivery and check access again when reading the referenced content. A topic name, path or request identifier provides routing information only. A sequence within one job cannot order unrelated jobs.

## The reply arrives in the wrong moment

At request time bind the answer to its owner, tool and release, invocation, original task, selection, occurrence, exact draft snapshot or sealed revision, and chosen evidence. At delivery time compare those facts with the current UI. Use a distinct request identity even when two requests ask the same question.

| What changed while the user waited? | Proposed behaviour |
| --- | --- |
| Nothing relevant | Mark the collapsed panel ready. Leave focus where the user put it. |
| The same property was edited or saved | Retain the answer against the original snapshot. Label any mismatch and offer a fresh enquiry. |
| The user moved to another property or Domain | Keep it with the originating locality. Suppress cross-scope content and offer return only when permitted. |
| A second request overtook the first | Keep both histories. A late completion cannot replace the more recent selection. |
| Evidence grew after composition | Identify the evidence cut used and indicate that later material exists. |
| Permission was withdrawn or the connection changed | Invalidate affected subscriptions and cached views. Require fresh authorisation on recovery. |
| The user cancelled | Suppress later presentation for that invocation. Distinguish cancellation from a provider that still completed. |

## Operational safeguards and experimental value

Scope subscriptions to the lifetime of the view or explicit job. Unsubscribe on disposal and reset on owner changes. Deduplicate repeated events, tolerate reordering, reconcile after missed events and never let progress overwrite a terminal result. Coalesce bursts and bound queued work. A refresh failure should leave the last identified result visibly dated. Event delivery alone should never save an edit, change an Experiment, trigger another analysis or spend money on another model request.

A particularly useful test is to replay a recorded sequence of UI changes and notifications with model calls disabled. Send a duplicate completion, reverse two replies, disconnect, change owner, then reconnect. Verify the right answer appears once in its original context, access is respected and the pinned result stays fixed. Capture only the necessary routing and state transitions. This investigates the delivery behaviour independently of the quality of the generated answer.

The initial proof could use two in-process views and a fake producer. Establish whether timely notification helps before choosing cross-tab, multi-user or real-time infrastructure.
