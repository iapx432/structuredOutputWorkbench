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
    ["policy", "Policy", "Declares what a participant must, may or must not do under specified conditions. For example, the model may report a place type only when the input states it. The name Coventry alone does not authorise the model to add ‘city’."],
    ["guidance", "Guidance", "Describes how the model can approach interpretation, including how to handle ambiguity and check its answer. For example, look for words that explicitly identify a place type, such as ‘city’ in ‘the city of Coventry’."],
    ["examples", "Examples", "Demonstrates intended interpretation through illustrative inputs and expected responses. Examples make abstract definitions and guidance concrete, especially where wording, context or ambiguity affects the desired result. They illustrate intended behaviour; they are not observations of what the model actually returned."]
];

export const assetTypes = Object.freeze(entries.map(([assetType, label, description]) => Object.freeze({
    assetType, label, description,
    icon: `./assets/icons/icon-concept-${assetType}.svg#glyph`
})));
