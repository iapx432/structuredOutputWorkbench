// Structured Output Analysis graph schema upgrade v1.0.0 -> v1.1.0.
// Run in Neo4j Browser with database `neo4j` selected.
// This is additive: it does not delete nodes, relationships, constraints or indexes.
// It introduces a first-class, persisted request for unassigned-pattern classification.

CREATE CONSTRAINT app_patternclassificationrequest_key IF NOT EXISTS
FOR (n:PatternClassificationRequest)
REQUIRE n.patternClassificationRequestId IS NODE KEY;

CREATE INDEX app_pattern_classification_request_status IF NOT EXISTS
FOR (n:PatternClassificationRequest)
ON (n.status);

MATCH (version:GraphSchemaVersion {
    schemaName: 'structured-output-analysis',
    targetDatabase: 'neo4j'
})
WHERE version.schemaVersion IN ['1.0.0', '1.1.0']
SET version.schemaVersion = '1.1.0',
    version.updatedAt = datetime()
RETURN version.schemaName AS schemaName,
       version.schemaVersion AS schemaVersion,
       version.targetDatabase AS targetDatabase,
       version.updatedAt AS upgradedAt;
