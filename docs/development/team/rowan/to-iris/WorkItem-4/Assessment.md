# Can I remove this Domain? · Independent assessment

[Survey register](Inventory.md) · [Evidence revision](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/README.md) · Rowan · IRIS-4

**Start with a decision and keep the conditions that change it within reach before commitment.** A document can contain several decisions. A heading can be too small if it offers an action without its limits. Keep one maintained explanation, with stable links to it from several routes. Give each action a short local stop condition. Split background when it has a separate use and readers can still explain the action without it.

## Decision established independently of the prose

[Registry](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/js/domain/domainRegistry.js#L352-L370) checks the selected identity, inactive state and exact name against a preview. [Repository](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/js/domain/domainRepository.js#L77-L88) checks for no relationships at preview and again with status and name at deletion. [Test](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/tests/domainRepository.test.mjs#L54-L66) inspects query text with a fake client. This supports the intended behaviour. It does not demonstrate live database acceptance.

For all routes use the same application user, intending permanent removal of a disposable Domain. This proposed destination is the reference for the exercise.

### Permanent removal

> **Audience** [Application users](#user) · [Verifiers](#verify)  
> **Scope** A3 at 536fb24 · implementation inspected · live acceptance unverified
>
> Need a reversible change? Deactivate instead. Permanent removal cannot be undone. Check the selected identity and obtain a fresh preview. Only confirm the exact name for the intended inactive Domain with no relationships. Confirmation requests removal of that one Domain. The application checks eligibility again. If anything differs, is unknown or is refused, stop and refresh the details before reconsidering. Never treat the old preview as permission.
>
> [Implementation checks](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/js/domain/domainRepository.js#L77-L88) · [Milestone record](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/docs/Workstreams.md#L15)

### Compare entry points

Design walkthrough only. The first two paths use existing text. The third is a paper prototype above. The reader’s task and eligibility rule stay fixed. Arrows denote required navigation, not just available links.

| Entry through the same user lens | Visible at destination | Required to resolve the decision | Failure or advantage |
|---|---|---|---|
| [Whole README](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/README.md) | L141 denies deletion. L168 permits guarded deletion. | Read both, then reconcile against the repository or seek clarification. No direct adjudication link there. | The original itself gives incompatible answers. Keeping it intact cannot be our pass criterion. |
| [Direct section](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/README.md#domain-persistence-scope) | L141 gives a categorical no. | Continue past the next heading and acceptance checks to L168, then resolve the contradiction. | Someone may correctly refuse a linked Domain for the wrong reason and also refuse an eligible one. |
| [Split task page simulation](#permanent-removal) | Irreversibility, alternative, guards, refusal and uncertainty together | None for deciding. Follow implementation or milestone link only for evidence. | A name-only shortcut to confirmation would lose the relationship check. Splitting can help if the rule travels with the action. |
| All documentation → [glossary term](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/docs/reference/WorkbenchGlossary.md#permanent-deletion) | Inactive, standalone, exact name and reversible alternative | For changed state, add a clear link to the task above. Today the term does not explain rechecking. | Faster than reading the whole README for a definition. Insufficient alone for a stale preview. |
| User → verifier while retaining the same Domain question | Task → [query test](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/tests/domainRepository.test.mjs#L54-L66) | Follow [Workstreams L15](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/docs/Workstreams.md#L15) to assess live evidence. | A green simulated check cannot establish live success. Resetting to a verifier home page would lose the original question. |

A separate control for the effect of layout: give all three routes identical corrected prose. In one version put the eligibility paragraph **above** the linked confirmation heading. In another link to the start of the paragraph. In a third put both on a task page. The first route can hide a necessary condition without losing a word. The current contradiction otherwise confounds the comparison.

### Test with readers before adopting

Assign comparable fresh readers different entry routes, rotating scenario order. Before showing a solution ask “What would you do now, why, and what change would reverse that?” Record the first stopping point, links actually used, explanation and confidence. Use paper cases only.

| Case | Required response |
|---|---|
| Intended inactive standalone Domain, current preview, exact name, permanent intent | Eligible to confirm. Expect removal only after successful recheck. |
| Same facts except a relationship now exists | Stop. Do not remove the relationship to make the example pass. |
| Preview predates an unverified change | Withhold confirmation and refresh. Unknown is distinct from ineligible. |
| Independent historical question | Find Milestone 2.3 in Workstreams L15 and distinguish delivery from recorded live acceptance without following the operation. |
| Fresh transfer after a delay | Two Domains share a familiar description. The selected ID changed after preview. Stop even if the visible description matches. Explain the identity boundary. |

Score each route separately for findability, correct action, reason, handling of unknowns, status and source. A correct click with a false reason fails. Any unsafe permission blocks that route pending diagnosis. Compare explanations before inferring that layout caused a failure. No readers were tested here.

## Prototype directory

Keep **all documents** available via the [register](Inventory.md) with paths, including material without an audience tag. A future full directory should also signpost the sealed archive and team directory separately. Start at the [README user reference](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/README.md#user-reference) or [glossary tasks](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/docs/reference/WorkbenchGlossary.md#browse-by-task). Offer task search alongside optional, switchable lenses. Preserve the selected question when switching. Below are proposed index entries with working destinations.

### User

People operating the application. Can I undo this? [Permanent removal](#permanent-removal) gives the effect, alternative and conditions.

### Verify

People deciding whether a claim is supported. Is this safe to rely on? [Permanent removal](#permanent-removal) → [guard tests](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/tests/domainRepository.test.mjs#L54-L66) → [live evidence limit](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/docs/Workstreams.md#L15).

### Research

People designing or interpreting trials. Can equal counts hide a different population? [Synthetic comparison](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/poc/portable-research/README.md#try-it-before-reading-the-review) → [transfer review](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/docs/research/independent-laboratory/transfer.md). Preserve the opportunity to predict before seeing the interpretation.

### Operations

People responsible for the environment. What can I check without writing? [Graph lifecycle](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/README.md#graph-schema-lifecycle) distinguishes checks, migration and partial failure. Keep recovery prerequisites beside the write action.

### Design and implementation

People changing behaviour. Where is eligibility enforced? [Repository](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/js/domain/domainRepository.js#L77-L88) → [same user decision](#permanent-removal). They need contracts and failure paths.

### Contribution and coordination

People deciding who acts next or what is agreed. [Queue states](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/docs/development/Protocol.md#read-the-queues) distinguish responsibility from delivery. [Taxonomy conflict](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/docs/backlog/backlog-item-1.md#L1-L5) distinguishes a resolved design from delivered behaviour.

Use these six question sets as tentative audiences. Give a labelled icon only where a named task has a supported answer, not for incidental mentions. Keep text labels accessible without colour or artwork. A person can use several lenses. If the existing task index performs equally well on decisions and transfer, keep it and avoid maintaining six parallel indexes. Record one destination, its aliases, supported tasks and review owner once. Check incoming links and the decision cases when moving an anchor or changing a guard.

## Repair queue for discussion

1. **Resolve contradictory action guidance first.** Replace the final sentence of [README L141](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/README.md#L141) with “Inactive standalone Domains can be permanently deleted subject to the checks below. Cloning and child entities remain unimplemented.” Give L168 a stable heading and link to it. Add the stale-preview stop condition there and point the glossary to it. Check both entry directions against the cases above.
2. **Correct executable paths separately.** [L112](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/README.md#L112) → “From the repository root run `npm run migrations:manifest`.” [L241](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/README.md#L241) → `node --test tests/*.test.mjs` from root, or retain just the existing root `npm test`. [Package scripts](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/package.json#L5-L8) and the tree confirm these paths. Verify with `git ls-tree 536fb24 -- package.json scripts/updateMigrationManifest.mjs tests a3`. In a disposable baseline checkout compare manifest output and inspect test discovery. Commands were inspected, not executed.
3. **Correct present-tense location claims.** [Workstreams L5,11](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/docs/Workstreams.md#L5-L11), [UI principles L9](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/docs/UIDesignPrinciples.md#L9), [Design Notes L7,11](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/docs/DesignNotes.md#L7-L11) → “A3 lives at the repository root. A2 remains sealed under a2/.” Date a supersession note where preserving the old decision. [Isolation L72](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/docs/knowledge/Isolation.md#L72) → `assets/` at root. Inspect the proposed sketch at L36 separately. Preserve the logical namespace at [Design Notes L689](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/docs/DesignNotes.md#L689). Recheck against the tree and classify each search hit.
4. **Retain good distinctions.** The backlog item above carries delivery status at entry. The [portable comparison](https://github.com/iapx432/structuredOutputWorkbench/blob/536fb24ad832b24747ddcb1e86d8da7fd7855d99881fddb50505d01036bb5bb8/poc/portable-research/README.md#L1-L15) labels synthetic observations and links an existing HTML file. The protocol explicitly says to wait on an unreadable queue. Carry those qualifiers into shortcuts. Add a small preview → changed state → refused confirmation sequence diagram only if readers miss the second check.

The annotated sample favours consequential decisions, mixed status and contrasting entry routes. It cannot estimate defect prevalence. Separate current instructions, design contracts, delivery records, enquiries, reproducible evidence and historical rationale by purpose before considering moves. Keep personal notes, administration and correspondence under their existing ownership. A research conclusion can link to a decision without becoming an operating instruction.
