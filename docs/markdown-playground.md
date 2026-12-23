
# Timeline
## journey-interpreter.standards.json

```mermaid
%%{init: {'theme':'base'}}%%
gitGraph
  commit id: "2026-12-10" tag: "Active"
  branch v1
  commit id: "2026-12-10 (draft)" tag: "+Draft"
  commit id: "2026-12-11" tag: "Sealed" type: HIGHLIGHT
  branch v2
  commit id: "2026-12-14" tag: "Draft"
  commit id: "2026-12-19" tag: "Sealed" type: HIGHLIGHT
  branch v3
  commit id: "2026-12-20" tag: "Draft"
  commit id: "2026-12-21" tag: "Sealed" type: HIGHLIGHT
  checkout main
  commit id: "2026-12-24" tag: "Inactive" type: REVERSE
```

**Reading the sketch**  
The `main` lane tracks the Asset. Creation also opens its first draft. On 24 December the whole Asset becomes inactive. All three sealed revisions remain available for historical inspection.

The revision lanes trace which sealed revision supplied the next draft. The labels `v1`, `v2` and `v3` identify those lanes in hindsight. Each revision receives its number when sealed.

**Mermaid notes**  
`branch` starts a lane at the current commit. `checkout main` returns to the Asset before recording the change in availability. The two labels on 10 December give the simultaneous creation events distinct commit IDs. Horizontal spacing shows event order only.
