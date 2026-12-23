# Questions

This file is a working collection of question examples. It is not yet the versioned Domain Question Bank.

A Question is a Domain-scoped artifact with a stable `questionId` and immutable revisions (for example, `q1.v1.json`, `q1.v2.json`). Its definition contains the question text and may include author-maintained `purpose` and `authorNotes`. Deterministic measurements such as character count, word count and content hash can be calculated by the application.

Questions are independent of Experiments and corpus roles. An Experiment associates a specific sealed Question revision with its own corpus role. The same Question revision may therefore be Core in one Experiment and Outlier in another. Corpus assignments are not properties of the Question Definition.

See [Application Support Envelope and Corpus Classification](ApplicationSupportEnvelope.md) for the definitions and evidence-use rules.

## Question Design

Questions are designed to exercise the structured-output transformation of natural-language text into JSON. A useful collection should cover the capabilities required by the Domain, ordinary usage, varied wording, ambiguity, edge cases, boundary conditions and examples that the current interpretation configuration may not support.

Question text may include context, preferences, explanations and other information beyond the properties of a particular Schema. The Question Definition should preserve the authored text and its intended purpose; it should not contain an upfront numeric assessment of how much of the text is relevant to a particular Experiment. Relevance depends on the exact Schema, Semantics and Guidance used by that Experiment and should be investigated in that context.

### The LLM's responsibility

The LLM's responsibility in the structured-output transformation is to act as an accurate **value picker / selector** for the supplied Schema. It must understand enough of the language to identify the relevant information, resolve the relationship between that information and the target properties, and distinguish between competing or ambiguous candidates where necessary. It is not being asked to take responsibility for the user's wider request or to interpret and represent every other requirement expressed in the question.

In particular, the LLM should not:

- Attempt to represent additional information for which there is no target Schema property.
- Allow ancillary information to replace, alter or contaminate a required property value.
- Invent or infer values merely to make the structured output appear more complete.
- Expand the task into planning, decision-making or action beyond the supplied transformation requirements.

Where a required value genuinely cannot be determined, the mechanism should handle that uncertainty according to the Schema and Guidance. Where required values are clear, other content in the question should not provoke unnecessary clarification or prevent their extraction.

### Using the corpus to improve and assess quality

Questions provide controlled experimental inputs. Their value comes from making interpretation behaviour observable across different capabilities, wording, ambiguity, explicitness, context and boundary conditions. The same Question revision can be used in separate Experiments to compare the effects of different asset configurations.

The resulting execution evidence can help identify weaknesses in the assets, particularly Schema, Semantics and Guidance. For example, if additional context causes the LLM to take on responsibilities beyond value selection, the appropriate response may be to make the transformation's scope and the LLM's responsibility more explicit in the Guidance. The same Question can then be executed under another Experiment to assess the effect of the asset change.

The workbench should make behaviour observable through the structured results, validation outcomes, execution records and subsequent analysis. These outcomes should be traceable to the exact Question revision, its Experiment-specific corpus assignment, the asset versions and the model configuration used.

The objective is not to make the LLM understand or act on everything a person says. It is to make it reliably identify the information required by the transformation and leave the rest outside its responsibility.

## Experiment Corpus Roles

Each Experiment associates selected sealed Question revisions with a role describing their relationship to that Experiment's intended support envelope:

| Corpus role | Relationship to support envelope | Intended use |
| --- | --- | --- |
| **Core** | Inside | Questions expected to be interpreted reliably within the normal support envelope. They represent ordinary, supported requests. |
| **Extended** | Inside | More demanding questions that remain within the intended support envelope. They exercise less common but valid requests and boundaries. |
| **Outlier** | At or beyond | Questions at or beyond the current support envelope. They examine resilience and safe handling, including whether unsupported requests are identified rather than processed incorrectly. |

These roles are Experiment-specific associations, not intrinsic Question attributes. The same Question revision may have different roles in different Experiments because each Experiment has its own singular Schema, Semantics and Guidance combination.

The boundary between Extended and Outlier should be judged in relation to the intended support envelope of the particular Experiment. That boundary is useful for examining where reliable interpretation ends and safe handling becomes necessary. It may change as the Domain's assets and supported capabilities evolve.

## Illustrative Question Set

The following examples are retained from the earlier Journey Interpreter question-design work. Their corpus labels illustrate possible assignments against the simplified Schema below; they are not metadata stored in the Question Definitions. The identifiers are working example IDs, not the final versioned Question Bank identity scheme.

### Example Schema (simplified)

```json
{
  "locationName": "string",
  "locationType": "string",
  "time": "string",
  "timeDescription": "string"
}
```

### Example Questions

| Supported by example configuration | Illustrative corpus role | id | Question |
| --- | --- | --- | --- |
| Yes | core | q-cl-1<br>q-cl-2<br>q-cl-3 | 17 Blockfield Close, Perry Bar, Birmingham, B12 6BS 3pm tomorrow<br>drive to 23 Patterson Drive, Colchestr at 2 minutes past 7 this afternoon<br>plan a journey to Unit 5, Philips Industrial Estate, Progress Way, Ealing, EL17 5RS, tomorrow morning at 11:45:02 |
| Yes | core | q-cm-1 | I want to drive in 5 minutes time to HM Passport Office Building, 2 E Station Rd, Peterborough PE2 8YY |
| Yes | extended | q-em-1 | Plan me the quickest journey to Flat 4, 27 Spinney Lane, Welwyn Garden City, Hertfordshire, HR13 7DV, to arrive next Thursday afternoon at 8 |
| Yes | extended | q-es-1 | I want to find a route which avoids moterways to my friend's house at Holly Lodge, Sunrise Hill, West Yorkshire YO28 6GS to depart at 11:15 on 21st Jan 2027 |
| No | outlier | q-os-1 | drive to 107 Main Street, Wensleydale where I need to drop a parcel off and then come back to where I started from |
| No | outlier | q-ou-1<br>q-ou-2 | plan a route to the coop<br>find me a route via Manchester to the park outside the city hall |

The Outlier role has a particular part to play in Domain and asset evolution. It can identify questions that are not supported by the current Experiment's asset combination but may be considered for future support. The same Question can later be assigned a different role in a new Experiment if the intended support envelope changes.
