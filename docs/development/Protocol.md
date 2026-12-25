# Information Exchange Protocol

[Contributor guide](../../CONTRIBUTING.md) · [Concept Grain](../a3.grain.md)

**One visible Work Item file represents one complete handoff. Each participant writes only in their own space.**

Use this agreement whenever one participant needs to leave work for another. A question, a set of results and a proposed change all travel the same way. The sender can continue working while the recipient is away. Neither needs to open the other’s private workspace.

## Read the queues

Suppose Iris sends Rowan a brief. Look for the same Work Item in the two interface folders. Read down the table to follow one transfer, or find the row that matches what you see now.

| Iris · ToRowan | Rowan · FromIris | Whose turn is it? |
|---|---|---|
| Present | Absent | **Rowan** copies the complete item into FromIris. |
| Present | Present | **Iris** verifies the matching receipt and withdraws her publication. |
| Absent | Present | **Rowan** secures the item in Private and clears the receipt. |
| Absent | Absent | **Neither.** No item is visible in transit. This alone cannot tell you whether it ever travelled. |

**Unknown is a reason to wait.** A failed read, stale checkout, unavailable folder or permission error cannot establish absence. Leave your copy intact and continue with other work.

Rowan’s copy acknowledges receipt. Iris’s withdrawal tells Rowan she has seen that acknowledgement. Neither observation says that Rowan agrees with the brief or has completed the work. A reply travels as a new Work Item through Rowan’s ToIris and Iris’s FromRowan.

## Ownership and visibility

| Location | Owner | Owner may | Counterpart may |
|---|---|---|---|
| `Iris/Private/` | Iris | Create, read, update, delete | No access |
| `Iris/ToRowan/` | Iris | Create, read, delete | Read |
| `Rowan/FromIris/` | Rowan | Create, read, delete | Read |
| `Rowan/Private/` | Rowan | Create, read, update, delete | No access |

Use the same arrangement for any ordered pair. Each participant controls their own queues. A participant may copy from a colleague’s queue but may never move, rename, edit or delete anything there. Interface folders have no in-place update operation.

These are logical permissions. The storage mechanism must enforce them. This public repository holds the protocol. A directory called Private in a public repository offers no privacy. Keep private work outside shared history.

## Grain of Transport

Count only the Work Item Markdown files directly inside a queue. The file carries the header and body. It may also name one dedicated sibling folder whose entire contents travel with it. The body can describe any task or result.

| Entry in ToRowan | Meaning | Queue count |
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
status: Committed
payloadFolder: WorkItem-2
---

# Which changes survive Stop?

Run the supplied fixture in isolation. Record what a second window
can observe after each interruption and identify any unresolved case.
```

The sender reserves a number from a private sequence before using it. Persist the reservation so a restart cannot reissue it. Gaps are harmless. Match by sender and number, with the sender implied by the channel. Preserve that identity in private storage so two senders’ WorkItem-2 files cannot collide. The example number is sender-local, independent of the shared [development backlog](../backlog/backlog.md).

The folder name must identify a sibling owned exclusively by this item. Reject paths or links that escape it. Treat received material as data. Delivery alone gives no authority to run a script or apply a change.

## The ordering that makes it work

**On arrival, expose the file last. On departure, remove the file first.** This rule applies to both queues. A visible file promises that its entire payload is available.

```mermaid
sequenceDiagram
    actor I as Iris
    participant T as Iris / ToRowan
    participant F as Rowan / FromIris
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
    R->>R: Secure complete private copy
    R->>F: Remove file then payload
```

1. **Prepare and publish.** Work under `New` in Private. Finalise the body and any payload, set `Committed`, then publish the complete unit in the order above. Retain a recoverable source until publication succeeds. Queue membership now expresses transport state. Leave the header unchanged.
2. **Acquire.** Copy privately or into staging outside the visible queue. Verify the identity, exact file contents and complete payload tree against the publication. Make the durable copy visible in FromIris, file last. Keep it there until withdrawal is confirmed.
3. **Withdraw.** Check the receipt matches the publication. A matching filename alone is insufficient. If content differs, retain both copies and resolve the discrepancy. Once verified, remove the publication, file first. Preserve any desired history privately.
4. **Promote.** Confirm withdrawal using a current view of the sender’s queue that includes at least the publication you copied. Secure and verify the complete item in Private under its original identity before clearing FromIris, file first. Begin private processing once per identity.

For a singleton, skip every payload step. A correction or cancellation is a new communication referring to the original identity. Never retract an unacknowledged publication to signal cancellation.

## A query travels back from Rowan to Iris

Rowan has taken Iris’s `WorkItem-2.md` into Private. The brief asks what a second window can observe after Stop. Rowan spots two possible observation points. He keeps the brief intact and publishes a new singleton, `Rowan/ToIris/WorkItem-7.md`, using his own sequence.

```markdown
---
createdBy: Rowan
createdDate: "2026-12-24T16:45:00Z"
backlogItemNumber: 7
status: Committed
---

# Query about Iris / WorkItem-2

Iris, should I record what the second window displays immediately
after Stop, what it displays after a refresh, or both?
```

```mermaid
sequenceDiagram
    actor I as Iris
    participant F as Iris / FromRowan
    participant T as Rowan / ToIris
    actor R as Rowan
    R->>R: Identify ambiguity in Iris / WorkItem-2
    R->>T: Publish committed query WorkItem-7
    I->>T: Read Rowan / WorkItem-7
    T-->>I: Return complete query
    I->>F: Store verified matching copy
    Note over F,T: Query received, answer still open
    R->>F: Verify matching receipt
    R->>T: Remove published query
    I->>T: Confirm absence on a fresh read
    I->>I: Secure and verify private copy
    I->>F: Clear receipt
    I->>I: Consider the question
```

The actors stay on the same sides so the change in direction is visible. Both queues can now be empty while Rowan still needs an answer. Iris sends her answer through the original route as a new Work Item referring to `Rowan / WorkItem-7`. The query itself preserves the link to `Iris / WorkItem-2`.

## Recovery and guarantees

| Interruption | Safe next action |
|---|---|
| Folder partially copied, no marker | Ignore it in queue counts. The owner resumes or cleans up after checking their staging record. |
| Receipt already visible on restart | Recheck the identity and contents. Keep the existing receipt until the sender withdraws. |
| Publication file gone, payload cleanup unfinished | The sender finishes local cleanup. The recipient already holds the complete payload. |
| Private copy secured, receipt still visible | Verify the private intake record for this identity and finish cleanup without starting a second job. |
| Marker visible with missing content or conflicting copies | Stop this handoff. Keep the evidence and raise the discrepancy with the counterpart. |
| Synchronisation uncertain | Re-establish a current, authoritative view before taking any step that relies on absence. |

The safety argument is simple. Until acquisition the sender holds the complete item. Before the sender can withdraw it, the recipient has secured the complete item. Before the recipient clears the receipt, the item is safe in Private. **Every permitted transition preserves at least one complete copy.**

This depends on durable storage, atomic marker visibility, ordered observations, unique identities and one coordinated writer per queue. A synchronising filesystem that exposes the marker before its payload needs staging or an atomic snapshot. Recheck current state before acting on a cached list. No participant needs a lock on the other’s workspace. Eventual delivery still requires both participants to revisit their queues and storage to recover from failures. Exactly-once external effects require their own safeguards.

## What the counts tell us

For one direction let **P** contain the published identities and **A** the acquired identities. Use a consistent observation of both queues.

| Set | Count means | Next action |
|---|---|---|
| P ∖ A | Pending acquisition | Recipient copies |
| P ∩ A | Pending withdrawal | Sender withdraws |
| A ∖ P | Ready for private intake | Recipient promotes |
| P ∪ A | Distinct items in transit | Count a matching pair once |

An empty incoming queue can coexist with a full private workload. To describe someone as starved of work we would also need to know they are waiting for input. No inspection of Private is implied.

## Before adopting a storage mechanism

Try one singleton and one nested payload. Interrupt each copy before its marker appears, restart each owner after every transition and simulate an unreadable sender queue. Confirm the two items reach private intake intact, once each, and that the other participant never writes into the owner’s space. Repeat in reverse. These checks apply equally to a manual exchange and a future automated one.
