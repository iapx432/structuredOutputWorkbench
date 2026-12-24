# An address can still work after its subject has changed

[Initiative](README.md) · [Run the probe](address-probe.mjs) · [Experiment walkthrough](experiment-walkthrough.md)

**Question 1 · What commitment does a copied address carry when it becomes an instruction?**

Imagine I review a proposed edit to Journey Assist. Before I apply it, someone replaces the Domain with another of the same name. They even copy the old Purpose. I open the address again. Everything I can see agrees with my earlier review.

```mermaid
sequenceDiagram
    participant P as Researcher
    participant W as Workbench
    participant R as Registry
    P->>W: Preview change to journeyAssist.purpose
    W->>R: Resolve by name
    R-->>W: Domain A, Plan a journey
    W-->>P: Show proposed wording for A
    Note over R: A is replaced by B with the same name and text
    P->>W: Apply reviewed change
    W->>R: Check the reviewed target
    R-->>W: A missing, name now identifies B
    Note over P,W: Decision point — does the review cover B?
    W-->>P: Proposed response — stop and show both identities
```

The diagram combines an observed resolver behaviour with a proposed review process. The replacement is simulated. No Domain was deleted.

## What I checked

From the project root with Node 24, run `node docs/development/scripting-engine/address-probe.mjs`. It calls the existing [completion and resolution functions](../../../js/ui/workbenchAddress.js) with in-memory registry snapshots. It needs no browser, Neo4j connection or model. The five lines show status, selected address, form field and Domain ID. The final assertions also check missing and ambiguous names.

At [the initial baseline](https://github.com/iapx432/structuredOutputWorkbench/commit/697e280621bb343a2d99c42716202fa610a6c258e44f8b38420dc762767498de), all five continuations resolved. The last column below is my proposed interpretation for an assignment editor.

| Field under `domain.journeyAssist` | Observed navigation | What an assignment would need to explain |
|---|---|---|
| `purpose` on active A | Purpose on A | A proposed replacement must preserve mandatory content. |
| `domainName` on A | Domain name on A | The existing name is immutable. |
| `asset.schema.description` on A | Description in the Schema preview | No stored Schema revision has been identified. |
| `purpose` on inactive A | Same Purpose field on A | The Domain is read-only. |
| `purpose` on replacement B | Same address and field, different ID | A review of A cannot authorise a change to B. |

The [Domain repository](../../../js/domain/domainRepository.js) already checks mutability and lifecycle. Its current update accepts an ID and changes. The [integer ETag decision](../../a3.concurrency.md) is still a dependency for a protected scripted save. The probe tests navigation only.

## Two ways to use one address

My recommendation is to let a reusable example ask for a Domain and let a reviewed plan remember **which Domain answered**. On first use the recipient explicitly supplies a target. After review, loss of that identity invalidates the plan. Choosing another target creates a fresh preview.

There are two independent checks. B might have the same integer ETag as A. Conversely A might still exist, with its original wording restored after two intervening saves. Compare the identity and the expected ETag at the write boundary. A preview cannot close the interval between review and commit.

## What this would feel like while typing

After `[{ domain.journeyAssist.` the address bar can continue to offer every navigable child. In an assignment position, offer the writable continuations with their existing short explanations. If I paste the name field, keep my text, underline the field and explain *Domain name is fixed at creation*. Offer a way to inspect the Domain. Never rewrite my target.

If I have an unsaved Purpose on the form, the preview should label which value it used. For the first proof I would read the stored value, flag a known local edit and block application until the developer resolves it. A background run cannot assume it can see another window’s unsaved text.

**Test of the proposal.** Give a colleague the same sample twice. First ask them to use it on a new training Domain. Then change the target after they review it. Can they tell why choosing a Domain is helpful the first time and dangerous the second?
