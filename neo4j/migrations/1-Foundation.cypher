// Version 1 is the original A3 foundation checkpoint. Its physical
// schema is exactly the metadata infrastructure established by migration 0.
// No additional DDL or operational graph content is required.

// @verify
MATCH (metadata:A3GraphMetadata {key: "graph-schema"})
WHERE metadata.applicationId = "structuredOutputWorkbenchA3"
RETURN count(*) = 1 AS verified;
