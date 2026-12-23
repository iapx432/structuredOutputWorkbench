# A3 model specifications

Start here to establish what an application concept means, what makes one instance complete and how it relates to other concepts. Each specification distinguishes agreed behaviour from examples, proposals and unresolved decisions.

| Specification | Concepts |
|---|---|
| [Taxonomy](taxonomy/taxonomy.application.object.md) | [TaxonomyRevision](taxonomy/taxonomy.application.object.md#taxonomyrevision), [TaxonomyTerm](taxonomy/taxonomy.application.object.md#taxonomyterm) and [TaxonomyDefinitionToSynonymAssignment](taxonomy/taxonomy.application.object.md#taxonomydefinitiontosynonymassignment) |

Use the [design questionnaire](../a3.conceptual-object-design-questionnaire.md) when introducing a concept. Record its [Grain](../a3.grain.md#the-grain-invariant), a complete instance, a counterexample and the relationships a consumer can rely on. Label physical storage examples separately so a graph redesign can leave the application contract intact.

Each model has a folder for its application objects, graph design and the correspondence between them. Keep worked examples and diagrams beside the specification. The planned operational declaration lives at the project root in `model/model.json`. It replaces the working name `graph.json`. A diagram can explain a design choice, but the connected graph still needs independent verification.
