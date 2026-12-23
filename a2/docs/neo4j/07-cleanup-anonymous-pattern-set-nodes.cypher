// ============================================================
// 07 - Optional cleanup of anonymous nodes from the old Cypher scope bug
// Run only AFTER 06-repair-pattern-set-snapshot-links.cypher has been
// executed and every run reports coverageComplete = true.
// This deletes only nodes with no labels, no properties, and no relationships
// other than CONTAINS_PATTERN_SNAPSHOT to FindingPatternSnapshot nodes.
// ============================================================

MATCH (source)-[badRelationship:CONTAINS_PATTERN_SNAPSHOT]->(:FindingPatternSnapshot)
WHERE size(labels(source)) = 0 AND size(keys(source)) = 0
WITH source, collect(badRelationship) AS badRelationships
OPTIONAL MATCH (source)-[anyRelationship]-()
WITH source, badRelationships, collect(anyRelationship) AS allRelationships
WHERE size(allRelationships) = size(badRelationships)
FOREACH (relationship IN badRelationships | DELETE relationship)
DELETE source
RETURN count(source) AS anonymousNodesRemoved;
