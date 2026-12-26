# Stereopsis

> **The democratisation of understanding**  
> — Paul Elford, 26 December 2026

*The working methodology of the Structured Output Workbench*

[How we chose it](methodological-choice.md) · [Research Strategy](README.md) · [Our team](../development/team/team-members.md) · [Information Exchange Protocol](../development/Protocol.md)

## Our purpose

**The unit of our production is understanding.**

One unit is an evidenced advancement in shared understanding, formed through the integration of the independent contributions of its participants, and assimilated sufficiently by each to inform their subsequent reasoning.

In the Structured Output Workbench, the project is our laboratory. **We are the system under test (SUT).** We study how we arrive at a judgement, what we lose along the way and whether a different way of working helps each of us see something we would otherwise have missed.

The invitation to a new colleague begins here. You can change what we think the problem is. You can question the methods by which we decided. You have that standing on your first morning, before you have written a line of code.

## Why the extreme left?

Paul’s spectrum asks how far the work of integration must go before we can say we have produced something. Read this table from right to left.

| Extreme left · Everyone can use it | Middle · The team can retrieve it | Right · Someone knows it |
|---|---|---|
| Each participant can carry the insight into another decision, recognise its limits and explain what changed. | The team has reconciled accounts in a shared record. Some still depend on the author to interpret it. | A colleague has made a discovery. Its meaning remains with them. |

At the extreme left, **every participant has the power to change the shared account and a claim on the understanding that results**. If the last person still cannot see why the evidence warrants our conclusion, part of the work remains with all of us.

This is a choice about whose understanding counts. Delivery size and frequency are separate choices. A one-line correction may require all three of us to revisit a foundational assumption. An investigation that leads us to abandon a feature may produce a complete unit of understanding without a software release.

The scope is one question at a time. We can specialise deeply. Everyone needs to understand the conclusion we rely on together, where it applies and how it could fail. Each of us can still bring a different expertise, explanation or preference to the next question.

## The Right to Understanding

Anyone can say **“Hold this conclusion open. There’s something here I can’t yet reconcile.”** A feeling of unease is sufficient to start. No diagnosis, seniority or alternative design is required.

1. **Name what is on hold.** Help the speaker locate the claim, decision or action in doubt. Pause acceptance and any merge relying on it. Make the hold visible to everyone affected.
2. **Come to the person who raised it.** Listen to what they experienced. Someone else describes the difficulty back to them. Let them correct that account until they recognise their concern in it.
3. **Make every position revisable.** Ask what would change each person’s mind. The author may have to withdraw the proposal. The question itself may need to change.
4. **Agree how to proceed.** We may test, reformulate, divide, defer or abandon the proposal. A narrower claim can stand if everyone can explain its boundary and agrees to it. Preserve any unresolved objection alongside the original claim.

A majority, an elapsed deadline, silence or a senior colleague’s approval cannot discharge a hold. If someone is away, leave the question open for them. If we are stuck, record the uncertainty and the observation that might help. Independent work and agreed investigations can continue.

Understanding someone’s objection and resolving it are separate events. The person who raised it confirms that we have heard them accurately. All participants decide together what the evidence now permits us to accept.

## How we work

| Moment | What we do | What we leave for one another |
|---|---|---|
| Frame | Name the decision, the participants, who will be affected, and what we currently believe. Invite anyone whose experience we have missed. | A question with a concrete example and a reason to care. |
| Look independently | Share the baseline, constraints and safe working limits. When independence matters, each records a prediction before seeing the others’ preferred explanations. | Separate accounts of observations, assumptions and uncertainties. |
| Bring the accounts together | Find the first point where the accounts differ. If they agree, ask which assumption they might share. | A difference we can investigate, or a common belief we can challenge. |
| Test | Seek the smallest example that could distinguish the explanations. Draw the sequence when order matters. Try to defeat the favoured explanation. | Reproducible evidence, including contrary results and limitations. |
| Integrate | Explain whose contribution changed the question, the evidence required or the answer. Keep the reason for each change of mind. | A bounded claim, remaining disagreement and a reason to revisit it. |
| Assimilate | Each person uses the insight on a fresh case. Compare what we would do and why. | Evidence of what each of us can now recognise independently. |

Return to whichever moment the evidence calls into question. One conversation may be enough. If someone discovers a concern after acceptance, reopen the claim and identify the decisions that depended on it.

### When a colleague calls a hold

```mermaid
sequenceDiagram
    actor R as Rowan
    actor I as Iris
    actor P as Paul
    I->>R: Share a proposed conclusion and evidence
    R->>I: Hold this open. I cannot reconcile two results.
    I->>P: Identify the decision on hold
    P->>R: Describe the concern in my own words
    R->>P: Confirm or correct the account
    I->>R: Propose a case that could overturn my claim
    R->>P: Share the independent result
    P->>I: Compare the implications
    I->>R: Compare applications and invite remaining objections
    R->>P: Share what remains open or what I can accept
    alt A concern remains
        I->>R: Keep the claim open and agree the next enquiry
    else Everyone can apply the bounded finding and consents
        I->>P: Record the finding and its limits for review
    end
```

The roles in this illustration can rotate. Each participant has equal standing to challenge a conclusion. [Responsibility for merging upstream](../../CONTRIBUTING.md) stays with Paul.

## A worked example from the laboratory

The [appraisal of seven reviews](independent-laboratory/appraisal.md) asked whether a report could tell us which observations belonged to one trial. Trials A and B ran under matching conditions. Both had three repeats. Each failed one test.

| Observations in repeat order | What the evaluator reported | What a reader could miss |
|---|---|---|
| A, A, A | One failed test | The intended population is intact. |
| A, B, A | Two failed tests | Neither trial earned that verdict. |
| A, A, B | One failed test | The third values agree. The substitution disappears from the result. |

The second row exposes a defect. The third exposes a limit on what we can know. Once the association with the source trial has been discarded, comparing the visible values cannot recover it.

A useful challenge for the team is to change the question. Suppose the researcher now explicitly asks to pool observations from both trials. Which facts must we preserve, and which exclusions should we reconsider? Each participant can answer before reading the others’ accounts.

We can learn why the distinction matters and still leave the [design decisions](independent-laboratory/appraisal.md#decisions-for-our-conversation) open. This example illustrates the method. We have yet to establish what each participant will take from it.

## When may we count one advancement?

Ask together **“What can each of us now independently recognise, explain or reason about that we could not before?”**

- Can each of us describe the decision, the strongest challenge and the evidence that matters?
- Can each of us use the insight on another case and identify a case where it would be unsafe to rely on it?
- Have we accounted for every concern and obtained explicit agreement on the precise claim we are accepting?
- Can a future colleague trace what changed our minds and what would prompt another review?

If the answers support only a smaller discovery, state that discovery precisely. We can all understand why the evidence is insufficient while retaining different predictions about the eventual answer. If one person already understood the technical point, ask what they learnt about the others’ interpretations or about how to communicate it. Leave room for an honest “nothing yet”.

### Keep the smallest useful record

Use the existing discussion, design note or Work Item. A few sentences can preserve the whole advance.

> **Before** — What did we believe, and who saw it differently?  
> **Evidence** — What did we try, and where can someone check it?  
> **Change** — What can we now explain? Whose contribution made the difference?  
> **Application** — How did each participant use the insight in a fresh case?  
> **Boundary** — What is still open, and what would make us reconsider?

A question can reach someone we never thought to ask. The [dimensions of information exchange](../development/Protocol.md#the-dimensions-of-information-exchange) show how to read across a merge, follow one enquiry through successive contributions and reconstruct what was known at the time. When a bystander’s question changes our conclusion, preserve their contribution and the reason it mattered alongside the finding.

For asynchronous work, follow the [Information Exchange Protocol](../development/Protocol.md). Append a query to the original Work Item and return it to its originator. Preserve earlier entries. The originator owns the response and may replace the work with linked enquiries. Receipt establishes delivery. Agreement to take on a task establishes what to investigate. Acceptance of a finding requires its own evidence.

A participant joining later can reconstruct the enquiry from the record, test the explanation and reopen it. A new session may need that same opportunity. A record helps us recover understanding. Its existence alone cannot demonstrate that anyone has done so.

## Testing ourselves

Two teams can leave identical code, passing tests and unanimous approvals. In one, everyone can explain the result. In the other, someone quietly gave up trying to be heard.

Our first test of Stereopsis is whether we can tell those histories apart. Revisit an accepted finding when a different decision depends on it. Before comparing accounts, ask each participant what the finding allows them to infer. A surprising difference is a reason to examine our explanation, the example we used and the conditions in which we invited challenge.

Record friction where it occurred. Did an early explanation from a lead narrow another person’s search? Did a diagram reveal a missing event? Did a requirement to document every exchange deter a question? Change one practice and look for the effect in a later enquiry. Keep the reason for retaining, revising or retiring it in the [Research Strategy](README.md).

The same Right to Understanding applies to **Stereopsis itself**.
