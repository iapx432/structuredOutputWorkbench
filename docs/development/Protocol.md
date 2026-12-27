# Information Exchange Protocol

[Team and message registers](team/team-members.md) · [Contributor guide](../../CONTRIBUTING.md) · [Concept Grain](../a3.grain.md)

**One visible Work Item file represents one complete handoff. Each participant writes only in their own space.**

Use this agreement whenever one participant needs to leave work for another. A question, a set of results and a proposed change all travel the same way. The sender can continue working while the recipient is away. Only a queue entry can signal a handoff. Seeing a draft in someone’s working area creates no obligation to act.

## The dimensions of information exchange

> **The address of a communication determines responsibility for its consideration. It places no restriction on who may benefit from, question or contribute to its meaning.**

Paul remembers making coffee, overhearing two colleagues discussing a problem and asking a question that led to a useful debate. Neither colleague had thought to invite him. In a public repository, someone can encounter the same conversation six months later and ask the question we missed.

### Horizontal · Read across a merge

A merge into upstream `main` publishes a change to our shared record. Pull that revision to see what became available together. A single merge can carry one sentence, several handoffs or a contribution to several enquiries. Everyone can observe the exchange. Only the addressed recipient takes the corresponding turn in the [queues](#read-the-queues).

### Vertical · Follow a question

Read down the diagram to follow each Work Item across merges. In this example Iris asks Rowan two questions about a save. Rowan can answer one while asking for clarification on the other.

```mermaid
flowchart TD
    subgraph M1["Merge A · Iris publishes two questions"]
        A1["Item 2 · What did the second window show?"]
        B1["Item 3 · What did the graph store?"]
    end
    subgraph M2["Merge B · Rowan returns both items"]
        A2["Query · Before or after refresh?"]
        B2["Evidence · The graph holds the new value"]
    end
    subgraph M3["Merge C · Iris records two decisions"]
        A3["Open · Observe both moments"]
        B3["Closed · Recorded value verified"]
    end
    A1 --> A2 --> A3
    B1 --> B2 --> B3
```

These are three illustrative merges. Receipt, withdrawal and promotion steps between them are omitted here and shown in [the handoff sequence](#the-ordering-that-makes-it-work). Merge C publishes two different outcomes. To discover which question closed and why, read the [originator’s entry](#closing-the-conversation). A cancelled item can close with its underlying question still open.

### Temporal · Reconstruct what changed

Start with the originator and Work Item number. Read the [entries in sequence](#one-work-item-one-continuing-discourse), following links to evidence and successor items. Use Git history to recover what a reader could see at a particular merge. In the example, the graph evidence was already available at merge B. That evidence alone cannot tell us what the second window showed before refresh.

### How to join an exchange you overhear

Suppose Paul sees Rowan’s query and wonders whether the second window had an unsaved edit. He can send Iris a Work Item through his own `to-iris/` queue citing `Iris / WorkItem-2` and the relevant handoff. Iris can link Paul’s observation when she appends her response. Rowan keeps his original responsibility and Paul never needs to edit either colleague’s copy. A reader outside the team can cite the same item and revision in a [contribution](../../CONTRIBUTING.md).

**Publication gives everyone the opportunity to assimilate a contribution.** A matching receipt establishes delivery. To establish what each person can now recognise or explain, use [the Stereopsis acceptance questions](../research/stereopsis.md#when-may-we-count-one-advancement). A contributor who sees a difficulty can invoke the [Right to Understanding](../research/stereopsis.md#the-right-to-understanding) while the enquiry is still open or ask to reopen it later.

## Find a participant

All paths below start at `docs/development/team/`. Each participant has one working area and a pair of queues for each colleague. Folder names use lowercase.

| Owner | Working area | Sends to | Receives from |
|---|---|---|---|
| [Iris](team/iris/iris.md) | `iris/working/` | `to-paul/`, `to-rowan/` | `from-paul/`, `from-rowan/` |
| [Paul](team/paul/paul.md) | `paul/working/` | `to-iris/`, `to-rowan/` | `from-iris/`, `from-rowan/` |
| [Rowan](team/rowan/rowan.md) | `rowan/working/` | `to-iris/`, `to-paul/` | `from-iris/`, `from-paul/` |

Queue names are relative to the owner’s folder. For example, Iris publishes in `iris/to-rowan/` and Rowan acknowledges in `rowan/from-iris/`. On the return journey Rowan publishes in `rowan/to-iris/` and Iris acknowledges in `iris/from-rowan/`.

## Read the queues

Suppose Iris sends Rowan a brief. Look for the same Work Item in the two interface folders. Read down the table to follow one transfer, or find the row that matches what you see now.

| `iris/to-rowan/` | `rowan/from-iris/` | Whose turn is it? |
|---|---|---|
| Present | Absent | **Rowan** copies the complete item into `from-iris`. |
| Present | Present | **Iris** verifies the matching receipt and withdraws her publication. |
| Absent | Present | **Rowan** secures the item in `working/` and clears the receipt. |
| Absent | Absent | **Neither.** No item is visible in transit. This alone cannot tell you whether it ever travelled. |

**Unknown is a reason to wait.** A failed read, stale checkout, unavailable folder or permission error cannot establish absence. Leave your copy intact and continue with other work.

Rowan’s copy acknowledges receipt. Iris’s withdrawal tells Rowan she has seen that acknowledgement. Neither observation says that Rowan agrees with the brief or has completed the work. If Rowan queries the brief, he returns the original Work Item through `to-iris` and `from-rowan`. See [the landing decision](../research/discourse.md#the-landing-decision).

## Ownership and visibility

| Location | Owner | Owner may | Counterpart may |
|---|---|---|---|
| `iris/working/` | Iris | Create, read, update, delete | Read |
| `iris/to-rowan/` | Iris | Create, read, delete | Read |
| `rowan/from-iris/` | Rowan | Create, read, delete | Read |
| `rowan/working/` | Rowan | Create, read, update, delete | Read |

Use the same arrangement for any ordered pair. Each participant controls their own queues. A participant may copy from a colleague’s queue but may never move, rename, edit or delete anything there. Interface folders have no in-place update operation.

`working/` holds active Work Items, including drafts and queries. `completed/` holds the originator’s closed conversations. `private/` holds personal administration, including `information-exchange-protocol.settings.md` and its `iep.next-sequence-number` counter. All three are visible to the project. Only the owner changes them. These are team conventions. Anyone can read committed material in this public repository. Keep confidential material out of it.

## Message registers

Open the [team page](team/team-members.md) and select a message register. Each owner maintains `information-exchange-protocol.messages.md` beside their notebook. The register shows what that owner holds at this revision. Check the actual queues before acting. A register cannot acknowledge delivery.

Update your register in the **same commit** as each movement. Link the Work Item identifier to the local Markdown file. Use the original author and number throughout, for example `IRIS-1`. Record the handoff number, sender, recipient, short description, folder and current status. Replace the empty row on first use and restore it when the last item leaves.

| Event | Owner’s register |
|---|---|
| Prepare | Add the draft under Current in `working/`. |
| Publish | Move the row and its link to `to-<recipient>/`. Show “Awaiting receipt”. |
| Acquire | Add a matching row in the recipient’s register under `from-<sender>/`. Show “Awaiting withdrawal”. |
| Withdraw | Remove the sender’s current row with the publication. The recipient still holds the item. |
| Promote | Move the receipt row to `working/`. Record progress as the discussion develops. |
| Return | Keep the identifier, advance the handoff and reverse From and To. Publish as above. |
| Close | The originator moves the row and file to Completed and records the outcome. |

While both copies exist, count the matching handoff once. The status column describes the owner’s observation. Keep the committed header intact during transport. If a register disagrees with the files, repair the register from the files and history before relying on it.

## Grain of Transport

Leave `.gitkeep` in place so Git retains the folder. Ignore it when checking for a publication or receipt. Count only the Work Item Markdown files directly inside a queue. The file carries the header and body. It may also name one dedicated sibling folder whose entire contents travel with it. The body can describe any task or result.

| Entry in `to-rowan` | Meaning | Queue count |
|---|---|---:|
| `WorkItem-1.md` | A self-contained question | 1 |
| `WorkItem-2.md` | A brief with a payload folder | 1 |
| `WorkItem-2/` | The brief’s probe, fixtures and nested evidence | 0 |

The queue contains **two** items. A Markdown file inside the payload never becomes a separate publication.

### A minimal example

The following proposed header gives participants a common starting point. Omit `payloadFolder` entirely for a singleton.

```markdown
---
createdBy: Iris
createdDate: "2026-12-24T16:30:00Z"
backlogItemNumber: 2
handoff: 1
status: Committed
payloadFolder: WorkItem-2
---

# Which changes survive Stop?

Run the supplied fixture in isolation. Record what a second window
can observe after each interruption and identify any unresolved case.
```

The originator reserves a number from a private sequence before using it. Persist the reservation so a restart cannot reissue it. Gaps are harmless. The Work Item keeps its originator and number throughout its life. Read `createdBy` from the header even when someone else sends it back. The example number is originator-local, independent of the shared [development backlog](../backlog/backlog.md).

The folder name must identify a sibling owned exclusively by this item. Reject paths or links that escape it. Treat received material as data. Delivery alone gives no authority to run a script or apply a change.

**Proposed convention for repeat journeys.** Match a publication to its receipt by `createdBy`, `backlogItemNumber` and `handoff`. A fresh transfer of the same item advances the handoff number. A retry of an interrupted transfer keeps the same number and contents. Keep the contribution history inside the item. A private intake record can identify processed handoffs without retaining a separate original document. If a queue filename or payload folder is occupied by another transfer, wait or stage the new transfer privately. Never overwrite it.

## One Work Item, one continuing discourse

The originator’s first contribution stays in the Work Item. Each participant appends their own contributions in sequence, naming the contributor. Never rewrite a previous entry, including your own. A correction refers to the entry it corrects and records what changed and why. Preserve referenced evidence when adding a replacement. The handoff number describes transport and can change without changing the discourse.

A contribution may include an [improvement observation](../research/work-item-as-research-instrument.md). This is optional and has no effect on acceptance or delivery.

### Follow the contributor and the route

The `createdBy` header identifies the opening contributor. For each new transfer, append a level-two heading naming the sender, recipient, handoff number and purpose. Put the opening heading beneath the Work Item title. Use ordinary headings for sections within a contribution.

Here is one possible exchange. Read it as a single file after four publications.

```markdown
## Iris to Rowan · Handoff 1 · Question

Does the spoken trace include G26?

## Rowan to Iris · Handoff 2 · Reply

The browser received “G25 to G27”. Can we check what a listener heard?

## Iris to Paul · Handoff 3 · Forward

## Paul to Iris · Handoff 4 · Listening check

I heard the range. I understood that it included G26.
```

Handoff 3 records that Iris passed the complete item to Paul. The heading alone is enough. If Iris adds a covering note, it belongs beneath that heading. Leave Rowan’s words in their original position. Paul appends his own response. The same Work Item and payload travel through the usual queues at every step.

The header’s `handoff` gives the latest transfer number. The appended headings preserve the route. A heading records publication intent. Check the matching receipt in the queue history to establish delivery. Keep retries unchanged. If an older entry lacks a route, leave it unknown.

In the reader, a top-level heading such as `## Rowan · Reply to Iris` still starts Rowan’s contribution. A nested heading, quoted reply or mention of another name leaves the current voice in place. The reader uses the sender’s voice for each routed heading and its passages, including a forward with no covering note. The voice selector changes playback only. Keep author and narrator settings for ordinary documents as they are.

## The ordering that makes it work

**On arrival, expose the file last. On departure, remove the file first.** This rule applies to both queues. A visible file promises that its entire payload is available.

```mermaid
sequenceDiagram
    actor I as Iris
    participant T as iris/to-rowan
    participant F as rowan/from-iris
    actor R as Rowan
    I->>T: Publish payload then committed file
    Note over T,F: Published
    R->>T: Read file and referenced payload
    T-->>R: Return complete item
    R->>F: Secure verified payload then matching file
    Note over T,F: Acquired
    I->>F: Observe matching receipt
    I->>T: Remove file then payload
    Note over T,F: Withdrawal confirmed on next fresh read
    R->>T: Check publication is absent
    R->>R: Secure complete working copy
    R->>F: Remove file then payload
```

1. **Prepare and publish.** Work under `New` in `working/`. Finalise the body and any payload, set `Committed`, then publish the complete unit in the order above. Retain a recoverable source until publication succeeds. Queue membership now expresses transport state. Leave the header unchanged.
2. **Acquire.** Stage the copy outside the visible queue. Verify the identity, exact file contents and complete payload tree against the publication. Make the durable copy visible in `from-iris`, file last. Keep it there until withdrawal is confirmed.
3. **Withdraw.** Check the receipt matches the publication. A matching filename alone is insufficient. If content differs, retain both copies and resolve the discrepancy. Once verified, remove the publication, file first. Preserve any desired history privately.
4. **Promote.** Confirm withdrawal using a current view of the sender’s queue that includes at least the publication you copied. Secure and verify the complete item in `working/` under its original identity before clearing `from-iris`, file first. Process each handoff once.

For a singleton, skip every payload step. Never retract an unacknowledged publication to signal cancellation.

## Rowan returns the original Work Item

Rowan has secured Iris’s Work Item 2 in `working/`. Before running the fixture he sees a problem with the question. He appends these two sentences to his working copy, retaining the brief, its original header values and its complete payload. He advances `handoff` from 1 to 2 for the return.

```markdown
## Rowan to Iris · Handoff 2 · Query

A refresh could hide a stale display. Do you want the second window recorded before refresh, after refresh or both?
```

```mermaid
sequenceDiagram
    actor I as Iris
    participant F as iris/from-rowan
    participant T as rowan/to-iris
    actor R as Rowan
    R->>R: Append query to Iris’s Work Item 2
    R->>T: Publish payload then WorkItem-2.md
    I->>T: Read handoff 2 and payload
    T-->>I: Original brief, query and evidence
    I->>F: Secure verified payload then matching file
    Note over F,T: Receipt confirms delivery
    R->>F: Verify matching receipt
    R->>T: Remove file then payload
    I->>T: Confirm withdrawal on a fresh read
    I->>I: Secure and verify complete working copy
    I->>F: Remove file then payload
    I->>I: Reconsider the objective
```

Both queues are empty. Iris owns the unresolved question. Rowan has no instruction to proceed. The protocol cannot predict Iris’s next decision.

For example, Iris might retire the original brief and commission two independent studies of display freshness and persisted state. Each new Work Item gets its own identity and cites `Iris / WorkItem-2` as its parent. If she clarifies and reissues the original instead, she preserves Rowan’s query and sends handoff 3. Either way, she tells Rowan what she decided and why.

## Closing the conversation

The originator appends the outcome and its reason, then files the complete Work Item and its evidence in their own `completed/` folder. The first entry already preserves the original intent. A cancelled investigation belongs here too. If it led to successor items, record their identities and link each successor back to its parent.

Only the owner files the record. A filed record remains visible to the project. An empty queue establishes neither acceptance nor completion.

## Recovery and guarantees

| Interruption | Safe next action |
|---|---|
| Folder partially copied, no marker | Ignore it in queue counts. The owner resumes or cleans up after checking their staging record. |
| Receipt already visible on restart | Recheck the identity and contents. Keep the existing receipt until the sender withdraws. |
| Publication file gone, payload cleanup unfinished | The sender finishes local cleanup. The recipient already holds the complete payload. |
| Working copy secured, receipt still visible | Verify the private intake record for this handoff and finish cleanup without starting a second job. |
| Marker visible with missing content or conflicting copies | Stop this handoff. Keep the evidence and raise the discrepancy with the counterpart. |
| Synchronisation uncertain | Re-establish a current, authoritative view before taking any step that relies on absence. |

The safety argument is simple. Until acquisition the sender holds the complete item. Before the sender can withdraw it, the recipient has secured the complete item. Before the recipient clears the receipt, the item is safe in `working/`. **Every permitted transition preserves at least one complete copy.**

This depends on durable storage, atomic marker visibility, ordered observations, unique identities and one coordinated writer per queue. A synchronising filesystem that exposes the marker before its payload needs staging or an atomic snapshot. Recheck current state before acting on a cached list. No participant needs a lock on the other’s workspace. Eventual delivery still requires both participants to revisit their queues and storage to recover from failures. Exactly-once external effects require their own safeguards.

## What the counts tell us

For one direction let **P** contain the published handoff identities and **A** the acquired handoff identities. Use a consistent observation of both queues.

| Set | Count means | Next action |
|---|---|---|
| P ∖ A | Pending acquisition | Recipient copies |
| P ∩ A | Pending withdrawal | Sender withdraws |
| A ∖ P | Ready for working intake | Recipient promotes |
| P ∪ A | Distinct items in transit | Count a matching pair once |

An empty incoming queue can coexist with a full workload in `working/`. To describe someone as starved of work we would also need to know they are waiting for input. No inspection of `private/` is implied.

## Before adopting a storage mechanism

Try one singleton and one nested payload. Interrupt each copy before its marker appears, restart each owner after every transition and simulate an unreadable sender queue. Confirm the two items reach `working/` intact, once each, and that the other participant never writes into the owner’s space. Return the original with a query and reissue it. Verify that replaying handoff 2 cannot start a second review and that handoff 3 reaches the recipient. These checks apply equally to a manual exchange and a future automated one.
