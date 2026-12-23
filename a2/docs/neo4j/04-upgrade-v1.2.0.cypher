// Structured Output Analysis graph schema upgrade v1.1.0 -> v1.2.0.
// Run in Neo4j Browser with database `neo4j` selected.
// Additive only: creates the FindingPatternAssessment key constraint and advances
// the graph marker. Existing historical results do not gain fabricated assessments.

CREATE CONSTRAINT app_findingpatternassessment_key IF NOT EXISTS
FOR (n:FindingPatternAssessment)
REQUIRE n.findingPatternAssessmentId IS NODE KEY;

MATCH (version:GraphSchemaVersion {
    schemaName: 'structured-output-analysis',
    schemaVersion: '1.1.0',
    targetDatabase: 'neo4j'
})
SET version.schemaVersion = '1.2.0',
    version.updatedAt = datetime(),
    version.description = 'Persistence-first finding, typed pattern evidence assessment, relationship assessment and grouping graph'
RETURN version.schemaName AS schemaName,
       version.schemaVersion AS schemaVersion,
       version.targetDatabase AS targetDatabase,
       version.updatedAt AS upgradedAt;
