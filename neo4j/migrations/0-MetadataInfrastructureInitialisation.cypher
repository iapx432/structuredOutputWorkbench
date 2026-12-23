// Only the migration runner may execute this against an empty graph.
// Each directive starts one Cypher statement, executed separately.

// @apply
CREATE CONSTRAINT a3_graph_metadata_key_unique IF NOT EXISTS
FOR (metadata:A3GraphMetadata)
REQUIRE metadata.key IS UNIQUE;

// @apply
MERGE (metadata:A3GraphMetadata {key: "graph-schema"})
ON CREATE SET
    metadata.applicationId = "structuredOutputWorkbenchA3",
    metadata.schemaVersion = 0,
    metadata.createdAt = datetime();

// @verify
SHOW CONSTRAINTS YIELD name, entityType, type, labelsOrTypes, properties
WHERE name = "a3_graph_metadata_key_unique"
  AND entityType = "NODE"
  AND type IN ["UNIQUENESS", "NODE_PROPERTY_UNIQUENESS"]
  AND labelsOrTypes = ["A3GraphMetadata"]
  AND properties = ["key"]
RETURN count(*) = 1 AS verified;
