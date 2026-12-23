// Application-defined type navigation, not Domain-owned data.
// Descriptions teach the intended role of each type, not editor availability.
// Content schemas, starter content and definition versions will be registered
// together when a type's actual revision editor is implemented.
const entries = [
    ["ontology", "Ontology", "Describes the conceptual world being interpreted: what kinds of things exist, how they are distinguished, the roles they play and how they relate or interact. It helps establish whether we are representing the right concepts in the first place, independently of their JSON property names or data types."],
    ["semantics", "Semantics", "Defines the intended meaning of properties and values: what information each represents, the boundaries of that meaning and what may legitimately be inferred. It helps the model interpret input in the intended sense. A structurally valid value can still be semantically wrong."],
    ["schema", "Schema", "Defines the shape of the JSON object expected from the model: its properties, nesting, data types, required members and permitted values or constraints. It establishes the formal contract for structured output and validation. Conforming to that contract does not, by itself, establish that the interpretation is correct."],
    ["standards", "Standards", "Expresses shared conventions and requirements for representing information, such as units, coordinate order, date and time formats or naming conventions. A standard can be authored once and adopted wherever relevant, helping different schemas and experiments follow consistent organisational or platform practice without redefining the same rules."],
    ["taxonomy", "Taxonomy", "Describes recognised Domain vocabulary, classifications, alternative terms and their significance in context. It helps distinguish the intended sense of familiar words, recognise relevant expressions and avoid applying a known term where its meaning is irrelevant. Unlike ontology, which describes the world, taxonomy helps interpret the language used to describe it."],
    ["guidance", "Guidance", "Provides explicit instructions for how the model should approach interpretation: what to consider, what can be inferred, how to handle ambiguity or missing information, and where its responsibilities end. It turns the intended meaning and requirements into practical direction without necessarily changing the output structure."],
    ["examples", "Examples", "Demonstrates intended interpretation through illustrative inputs and expected responses. Examples make abstract definitions and guidance concrete, especially where wording, context or ambiguity affects the desired result. They illustrate intended behaviour; they are not observations of what the model actually returned."]
];

export const assetTypes = Object.freeze(entries.map(([assetType, label, description]) => Object.freeze({
    assetType, label, description,
    icon: `./assets/icons/icon-concept-${assetType}.svg#glyph`
})));
